/**
 * app.js — Lógica principal do frontend do Portal Imobiliário
 * Toast, favoritos, mobile menu, navbar scroll, lightbox, cookies, misc
 */
(function () {
  'use strict';

  /* --------------------------------------------------------------
     TOAST NOTIFICATIONS
  -------------------------------------------------------------- */
  let toastContainer = null;

  function ensureToastContainer() {
    if (!toastContainer) {
      toastContainer = document.getElementById('toast-container');
      if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
      }
    }
    return toastContainer;
  }

  window.showToast = function (message, type = 'default', duration = 3500) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;

    const iconMap = { success: 'check_circle', danger: 'error', warning: 'warning', default: 'info' };
    const icon = iconMap[type] || 'info';

    toast.innerHTML = `
      <span class="material-symbols-outlined" style="font-size:1.125rem;flex-shrink:0">${icon}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toast-out 0.25s ease forwards';
      setTimeout(() => toast.remove(), 280);
    }, duration);
  };

  /* -- Flash messages do servidor ------------------------------- */
  function processFlashMessages() {
    const flashEl = document.getElementById('flash-data');
    if (!flashEl) return;
    try {
      const data = JSON.parse(flashEl.textContent);
      if (data.success) window.showToast(data.success, 'success');
      if (data.error)   window.showToast(data.error,   'danger');
      if (data.warning) window.showToast(data.warning,  'warning');
    } catch (_) {}
  }

  /* --------------------------------------------------------------
     NAVBAR COMPORTAMENTO
  -------------------------------------------------------------- */
  function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    // Scroll shadow
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mobile menu toggle
    const menuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (menuBtn && mobileMenu) {
      menuBtn.addEventListener('click', () => {
        const isOpen = mobileMenu.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', isOpen);
        const icon = menuBtn.querySelector('.material-symbols-outlined');
        if (icon) icon.textContent = isOpen ? 'close' : 'menu';
      });

      // Fecha ao clicar fora
      document.addEventListener('click', (e) => {
        if (!navbar.contains(e.target)) {
          mobileMenu.classList.remove('open');
          const icon = menuBtn.querySelector('.material-symbols-outlined');
          if (icon) icon.textContent = 'menu';
        }
      });
    }

    // Marca link ativo com base na URL
    const currentPath = window.location.pathname;
    const navLinks = navbar.querySelectorAll('.navbar__link, .mobile-menu__link');
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href && href !== '/' && currentPath.startsWith(href)) {
        link.classList.add('active');
      } else if (href === '/' && currentPath === '/') {
        link.classList.add('active');
      }
    });
  }

  /* --------------------------------------------------------------
     FAVORITOS (localStorage + API sync)
  -------------------------------------------------------------- */
  const FAV_KEY = 'pi_favorites';

  function getFavorites() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }
    catch { return []; }
  }

  function saveFavorites(favs) {
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
    updateFavCounter();
  }

  function updateFavCounter() {
    const favs = getFavorites();
    const counters = document.querySelectorAll('[data-fav-count]');
    counters.forEach(el => {
      el.textContent = favs.length;
      el.style.display = favs.length > 0 ? 'inline-flex' : 'none';
    });
  }

  window.toggleFavorite = async function (propertyId, btn) {
    let favs = getFavorites();
    const idx = favs.indexOf(propertyId);
    const isAdding = idx === -1;

    if (isAdding) {
      favs.push(propertyId);
    } else {
      favs.splice(idx, 1);
    }

    saveFavorites(favs);

    // Atualiza visual do botão
    if (btn) {
      btn.classList.toggle('active', isAdding);
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) {
        icon.style.fontVariationSettings = isAdding ? "'FILL' 1" : "'FILL' 0";
      }
    }

    window.showToast(
      isAdding ? 'Adicionado aos favoritos!' : 'Removido dos favoritos.',
      isAdding ? 'success' : 'default'
    );

    // Sincroniza com o backend (sem bloquear a UI)
    try {
      await fetch(`/favoritos/${propertyId}`, {
        method: isAdding ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (_) {}
  };

  function initFavoriteButtons() {
    const favs = getFavorites();
    document.querySelectorAll('[data-fav-btn]').forEach(btn => {
      const id = Number(btn.dataset.favBtn);
      const isFav = favs.includes(id);
      btn.classList.toggle('active', isFav);
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) {
        icon.style.fontVariationSettings = isFav ? "'FILL' 1" : "'FILL' 0";
      }
    });
    updateFavCounter();
  }

  /* --------------------------------------------------------------
     LIGHTBOX
  -------------------------------------------------------------- */
  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;

    const imgEl = lightbox.querySelector('img');
    const closeBtn = lightbox.querySelector('[data-lightbox-close]');
    let allImages = [];
    let currentIndex = 0;

    // Abre ao clicar em miniaturas
    document.querySelectorAll('[data-lightbox-src]').forEach((thumb, i) => {
      thumb.addEventListener('click', () => {
        allImages = Array.from(document.querySelectorAll('[data-lightbox-src]'));
        currentIndex = i;
        openLightbox(thumb.dataset.lightboxSrc);
      });
    });

    function openLightbox(src) {
      if (imgEl) imgEl.src = src;
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
    }

    function navigate(dir) {
      currentIndex = (currentIndex + dir + allImages.length) % allImages.length;
      if (imgEl) {
        imgEl.style.opacity = '0';
        setTimeout(() => {
          imgEl.src = allImages[currentIndex].dataset.lightboxSrc;
          imgEl.style.opacity = '1';
        }, 150);
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape')      closeLightbox();
      if (e.key === 'ArrowRight')  navigate(1);
      if (e.key === 'ArrowLeft')   navigate(-1);
    });

    // Botões prev/next no lightbox
    const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
    const nextBtn = lightbox.querySelector('[data-lightbox-next]');
    if (prevBtn) prevBtn.addEventListener('click', () => navigate(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => navigate(1));
  }

  /* --------------------------------------------------------------
     COOKIE BANNER
  -------------------------------------------------------------- */
  function initCookieBanner() {
    const banner = document.getElementById('cookie-banner');
    if (!banner) return;

    if (localStorage.getItem('cookie_accepted')) {
      banner.remove();
      return;
    }

    const acceptBtn = document.getElementById('cookie-accept');
    const declineBtn = document.getElementById('cookie-decline');

    if (acceptBtn) {
      acceptBtn.addEventListener('click', () => {
        localStorage.setItem('cookie_accepted', '1');
        banner.style.animation = 'slide-up 0.3s ease reverse forwards';
        setTimeout(() => banner.remove(), 320);
      });
    }

    if (declineBtn) {
      declineBtn.addEventListener('click', () => {
        banner.remove();
      });
    }
  }

  /* --------------------------------------------------------------
     FORMULÁRIOS — Máscara de telefone, moeda, validação inline
  -------------------------------------------------------------- */
  function maskPhone(input) {
    input.addEventListener('input', () => {
      let v = input.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 10) {
        v = v.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
      } else {
        v = v.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
      }
      input.value = v;
    });
  }

  function maskCurrency(input) {
    input.addEventListener('input', () => {
      let v = input.value.replace(/\D/g, '');
      if (!v) { input.value = ''; return; }
      v = (parseInt(v, 10) / 100).toFixed(2);
      input.value = parseFloat(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    });
  }

  function initForms() {
    document.querySelectorAll('input[data-mask="phone"]').forEach(maskPhone);
    document.querySelectorAll('input[data-mask="currency"]').forEach(maskCurrency);

    // Prevenção de duplo submit
    document.querySelectorAll('form[data-single-submit]').forEach(form => {
      form.addEventListener('submit', () => {
        const submitBtn = form.querySelector('[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span class="material-symbols-outlined animate-spin" style="animation:spin .7s linear infinite">progress_activity</span> Aguarde...`;
        }
      });
    });
  }

  /* --------------------------------------------------------------
     SMOOTH SCROLL para âncoras internas
  -------------------------------------------------------------- */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* --------------------------------------------------------------
     INTERSECTION OBSERVER — Fade-in ao scrollar
  -------------------------------------------------------------- */
  function initScrollAnimations() {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('fade-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('[data-animate]').forEach(el => {
      observer.observe(el);
    });
  }

  /* --------------------------------------------------------------
     MODAL GENÉRICO
  -------------------------------------------------------------- */
  window.openModal = function (id) {
    const overlay = document.getElementById(id);
    if (overlay) {
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  };

  window.closeModal = function (id) {
    const overlay = document.getElementById(id);
    if (overlay) {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  };

  function initModals() {
    // Fecha ao clicar no overlay
    document.querySelectorAll('.overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    });

    // Botões de fechar
    document.querySelectorAll('[data-modal-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.overlay');
        if (overlay) {
          overlay.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    });

    // Botões de abrir
    document.querySelectorAll('[data-modal-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.openModal(btn.dataset.modalOpen);
      });
    });
  }

  /* --------------------------------------------------------------
     COMPARTILHAR IMÓVEL
  -------------------------------------------------------------- */
  window.shareProperty = async function (title) {
    const url = window.location.href;
    const text = `Encontrei este imóvel: ${title}`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch (_) {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        window.showToast('Link copiado para a área de transferência!', 'success');
      } catch (_) {
        window.showToast('Copie o link manualmente: ' + url, 'default', 6000);
      }
    }
  };

  /* --------------------------------------------------------------
     IMAGENS — Lazy load nativo + fallback
  -------------------------------------------------------------- */
  function initImages() {
    // Adiciona loading="lazy" onde não há
    document.querySelectorAll('img:not([loading])').forEach(img => {
      img.setAttribute('loading', 'lazy');
    });

    // Fallback para imagem quebrada
    document.querySelectorAll('img[data-fallback]').forEach(img => {
      img.addEventListener('error', () => {
        img.src = img.dataset.fallback;
      }, { once: true });
    });
  }

  /* --------------------------------------------------------------
     CONTADOR ANIMADO (estatísticas na Home)
  -------------------------------------------------------------- */
  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    const duration = 1800;
    const step = target / (duration / 16);
    let current = 0;

    const tick = () => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current).toLocaleString('pt-BR');
      if (current < target) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  function initCounters() {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-target]').forEach(el => observer.observe(el));
  }

  /* --------------------------------------------------------------
     INIT
  -------------------------------------------------------------- */
  function init() {
    processFlashMessages();
    initNavbar();
    initFavoriteButtons();
    initLightbox();
    initCookieBanner();
    initForms();
    initSmoothScroll();
    initScrollAnimations();
    initModals();
    initImages();
    initCounters();

    // Spinner global em keyframes para CSS
    if (!document.getElementById('spin-style')) {
      const style = document.createElement('style');
      style.id = 'spin-style';
      style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
      document.head.appendChild(style);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
