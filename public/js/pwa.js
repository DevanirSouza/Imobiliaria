/**
 * pwa.js — Registro do Service Worker e instalação PWA
 */
(function () {
  'use strict';

  /* -- Registro do Service Worker ------------------------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        console.log('[PWA] Service Worker registrado com sucesso. Scope:', reg.scope);

        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              // Nova versão disponível
              if (window.showToast) {
                window.showToast(
                  'Nova versão disponível! Recarregue para atualizar.',
                  'warning',
                  8000
                );
              }
            }
          });
        });
      } catch (err) {
        console.warn('[PWA] Falha ao registrar Service Worker:', err);
      }
    });
  }

  /* -- Prompt de instalação (A2HS) ------------------------------ */
  let deferredPrompt = null;
  const installBtn = document.getElementById('pwa-install-btn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;

    if (installBtn) {
      installBtn.style.display = 'flex';
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted' && window.showToast) {
          window.showToast('App instalado com sucesso!', 'success');
        }
        deferredPrompt = null;
        installBtn.style.display = 'none';
      });
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (installBtn) installBtn.style.display = 'none';
    console.log('[PWA] App instalado pelo usuário.');
  });
})();
