/**
 * sw.js — Service Worker do Portal Imobiliário
 * Estratégia: Cache First para assets estáticos, Network First para API/HTML
 */

const CACHE_NAME    = 'portal-imoveis-v1';
const STATIC_CACHE  = 'static-v1';
const DYNAMIC_CACHE = 'dynamic-v1';

/* Recursos pré-cacheados na instalação */
const PRECACHE_URLS = [
  '/',
  '/imoveis',
  '/css/app.css',
  '/js/app.js',
  '/js/search.js',
  '/js/pwa.js',
  '/manifest.json',
  '/offline.html',
];

/* -- Install ---------------------------------------------------- */
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS.map(url => new Request(url, { cache: 'reload' })));
    }).catch((err) => {
      console.warn('[SW] Pré-cache parcialmente falhou (arquivos ausentes ainda):', err.message);
    })
  );
});

/* -- Activate --------------------------------------------------- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(key => key !== STATIC_CACHE && key !== DYNAMIC_CACHE)
            .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* -- Fetch ------------------------------------------------------ */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignora requisições non-GET, cross-origin e do painel admin
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/api')
  ) {
    return;
  }

  // Assets estáticos (CSS, JS, imagens, fontes) — Cache First
  if (
    url.pathname.startsWith('/css/') ||
    url.pathname.startsWith('/js/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.match(/\.(woff2?|ttf|otf|eot|ico|webp|png|jpg|jpeg|svg)$/)
  ) {
    event.respondWith(cacheFirstStrategy(request));
    return;
  }

  // HTML e JSON — Network First com fallback offline
  event.respondWith(networkFirstStrategy(request));
});

/* -- Estratégia: Cache First ------------------------------------ */
async function cacheFirstStrategy(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Asset não disponível offline.', { status: 503 });
  }
}

/* -- Estratégia: Network First ---------------------------------- */
async function networkFirstStrategy(request) {
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    // Fallback para página offline
    const offlinePage = await caches.match('/offline.html');
    return offlinePage || new Response(
      '<h1>Sem conexão</h1><p>Verifique sua internet e tente novamente.</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' }, status: 503 }
    );
  }
}

/* -- Background Sync (futuro) ----------------------------------- */
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-leads') {
    event.waitUntil(syncPendingLeads());
  }
});

async function syncPendingLeads() {
  // Placeholder para sincronização de formulários enviados offline
  console.log('[SW] Background sync: leads pendentes sincronizados.');
}
