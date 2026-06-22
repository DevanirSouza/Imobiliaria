/**
 * search.js — Motor de busca e filtros do catálogo de imóveis
 * Gestão de URL params, debounce, histórico de navegação
 */
(function () {
  'use strict';

  /* -- Configuração -------------------------------------------- */
  const DEBOUNCE_MS = 420;
  const CATALOG_SELECTOR = '#catalog-results';
  const LOADING_SELECTOR = '#catalog-loading';
  const COUNT_SELECTOR   = '#catalog-count';
  const PAGINATION_SEL   = '#catalog-pagination';

  /* -- Estado -------------------------------------------------- */
  let debounceTimer = null;
  let currentController = null; // AbortController para cancelar fetches em andamento

  /* -- Helpers -------------------------------------------------- */
  function getForm() {
    return document.getElementById('search-form');
  }

  function buildParams(form) {
    const fd = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of fd.entries()) {
      if (value && value.trim() !== '') params.set(key, value.trim());
    }
    return params;
  }

  function setLoading(isLoading) {
    const loading = document.querySelector(LOADING_SELECTOR);
    const results = document.querySelector(CATALOG_SELECTOR);
    if (loading) loading.style.display = isLoading ? 'flex' : 'none';
    if (results) results.style.opacity  = isLoading ? '0.4' : '1';
  }

  function showToast(msg, type = 'danger') {
    if (window.showToast) window.showToast(msg, type);
  }

  /* -- Renderização de cards (HTML retornado pelo servidor) ----- */
  async function fetchResults(params) {
    // Cancela requisição anterior se houver
    if (currentController) currentController.abort();
    currentController = new AbortController();

    setLoading(true);

    try {
      const res = await fetch(`/imoveis?${params.toString()}&partial=1`, {
        signal: currentController.signal,
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();

      // Atualiza lista de cards
      const catalog = document.querySelector(CATALOG_SELECTOR);
      if (catalog) {
        catalog.innerHTML = data.html || '<p class="col-span-full text-center text-muted py-12">Nenhum imóvel encontrado com esses filtros.</p>';
        catalog.classList.add('fade-in');
        setTimeout(() => catalog.classList.remove('fade-in'), 500);
      }

      // Atualiza contagem
      const countEl = document.querySelector(COUNT_SELECTOR);
      if (countEl) countEl.textContent = data.total ?? 0;

      // Atualiza paginação
      const paginEl = document.querySelector(PAGINATION_SEL);
      if (paginEl && data.pagination) paginEl.innerHTML = data.pagination;

    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('[search.js] Fetch error:', err);
        showToast('Erro ao buscar imóveis. Tente novamente.', 'danger');
      }
    } finally {
      setLoading(false);
      currentController = null;
    }
  }

  /* -- Atualiza URL sem recarregar a página ---------------------- */
  function pushState(params) {
    const url = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ params: params.toString() }, '', url);
  }

  /* -- Handler principal de busca ------------------------------- */
  function handleSearch() {
    const form = getForm();
    if (!form) return;

    const params = buildParams(form);
    params.delete('page'); // Volta para página 1 a cada nova busca

    pushState(params);
    fetchResults(params);
  }

  /* -- Filtros com debounce ------------------------------------- */
  function attachFilters() {
    const form = getForm();
    if (!form) return;

    // Input de texto — debounce
    const textInput = form.querySelector('#search-query');
    if (textInput) {
      textInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleSearch, DEBOUNCE_MS);
      });
    }

    // Selects — imediato
    const selects = form.querySelectorAll('select');
    selects.forEach(sel => {
      sel.addEventListener('change', () => {
        clearTimeout(debounceTimer);
        handleSearch();
      });
    });

    // Inputs numéricos (preço, área) — debounce
    const numInputs = form.querySelectorAll('input[type="number"]');
    numInputs.forEach(inp => {
      inp.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleSearch, DEBOUNCE_MS);
      });
    });

    // Botão limpar filtros
    const clearBtn = document.getElementById('clear-filters');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        form.reset();
        handleSearch();
      });
    }

    // Submit explícito do formulário
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearTimeout(debounceTimer);
      handleSearch();
    });
  }

  /* -- Paginação dinâmica --------------------------------------- */
  function attachPagination() {
    document.addEventListener('click', (e) => {
      const pageBtn = e.target.closest('[data-page]');
      if (!pageBtn) return;

      e.preventDefault();
      const page = pageBtn.dataset.page;
      const form = getForm();
      if (!form) return;

      const params = buildParams(form);
      params.set('page', page);

      pushState(params);
      fetchResults(params);

      // Scroll suave para o topo do catálogo
      const catalog = document.querySelector(CATALOG_SELECTOR);
      if (catalog) {
        catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* -- Popstate (botão voltar do browser) ----------------------- */
  function attachPopState() {
    window.addEventListener('popstate', () => {
      const searchParams = new URLSearchParams(window.location.search);
      // Restaura os valores nos campos do formulário
      const form = getForm();
      if (form) {
        for (const [key, value] of searchParams.entries()) {
          const field = form.querySelector(`[name="${key}"]`);
          if (field) field.value = value;
        }
      }
      fetchResults(searchParams);
    });
  }

  /* -- Mini mapa de filtros ativos ------------------------------- */
  function updateActiveFiltersUI() {
    const form = getForm();
    if (!form) return;

    const activeBadgeContainer = document.getElementById('active-filters');
    if (!activeBadgeContainer) return;

    const params = buildParams(form);
    params.delete('page');

    const badges = [];
    const labelMap = {
      q: 'Busca',
      type: 'Tipo',
      operation: 'Operação',
      state: 'Estado',
      city: 'Cidade',
      min_price: 'Preço Mín.',
      max_price: 'Preço Máx.',
      bedrooms: 'Quartos',
      bathrooms: 'Banheiros',
      garages: 'Vagas',
      min_area: 'Área Mín.',
      max_area: 'Área Máx.',
    };

    for (const [key, value] of params.entries()) {
      const label = labelMap[key] || key;
      badges.push(`
        <button onclick="removeFilter('${key}')" class="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 bg-accent/10 text-amber-800 rounded-full border border-accent/20 hover:bg-accent/20 transition">
          ${label}: ${value} <span class="material-symbols-outlined" style="font-size:14px">close</span>
        </button>
      `);
    }

    activeBadgeContainer.innerHTML = badges.join('');
  }

  /* -- Remove filtro individual ---------------------------------- */
  window.removeFilter = function (key) {
    const form = getForm();
    if (!form) return;
    const field = form.querySelector(`[name="${key}"]`);
    if (field) field.value = '';
    handleSearch();
  };

  /* -- Init ----------------------------------------------------- */
  function init() {
    attachFilters();
    attachPagination();
    attachPopState();

    // Observa mudanças no form para atualizar badges de filtro ativo
    const form = getForm();
    if (form) {
      form.addEventListener('change', updateActiveFiltersUI);
      form.addEventListener('input', updateActiveFiltersUI);
      form.addEventListener('reset', () => setTimeout(updateActiveFiltersUI, 0));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
