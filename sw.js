/* Scroll Oracle's offline app shell. No network service or user data is sent anywhere. */
const CACHE_PREFIX = 'scroll-oracle-shell-';
const CACHE_VERSION = 'v4';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const SCOPE_URL = new URL(self.registration.scope);
const assetUrl = path => new URL(path, SCOPE_URL).href;
const ROOT_URL = assetUrl('./');
const INDEX_URL = assetUrl('index.html');
const HUB_URL = assetUrl('hub.html');
const HUB_CSS_URL = assetUrl('hub.css');
const HUB_JS_URL = assetUrl('hub.js');
const DUELS_URL = assetUrl('duels.html');
const DUELS_CSS_URL = assetUrl('duels.css');
const DUELS_JS_URL = assetUrl('duels.js');
const ORACLE_LIBRARY_URL = assetUrl('oracle-library.js');
const DUEL_CORE_URL = assetUrl('duel-core.js');
const DUEL_CONTENT_URL = assetUrl('duel-content.js');
const SHELL_URLS = [ROOT_URL, INDEX_URL, HUB_URL, HUB_CSS_URL, HUB_JS_URL, DUELS_URL, DUELS_CSS_URL, DUELS_JS_URL, ORACLE_LIBRARY_URL, DUEL_CORE_URL, DUEL_CONTENT_URL];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function offlineResponse() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Scroll Oracle</title><p style="font-family:system-ui;padding:2rem">Scroll Oracle is not cached yet. Reconnect once to install offline mode.</p>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

function navigationFallback(request) {
  return caches.match(request).then(response => {
    if (response) return response;
    const path = new URL(request.url).pathname;
    if (path.endsWith('/duels.html') || path.endsWith('/duels')) return caches.match(DUELS_URL);
    return caches.match(INDEX_URL);
  }).then(response => response || caches.match(ROOT_URL)).then(response => response || offlineResponse());
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.href.startsWith(SCOPE_URL.href)) return;

  if (request.mode === 'navigate') {
    /* Use the freshest page online; fall back to the correct cached app offline. */
    event.respondWith(
      fetch(request)
        .then(response => {
          if (!response.ok) return response;
          const update = caches.open(CACHE_NAME)
            .then(cache => cache.put(request, response.clone()))
            .catch(() => {});
          event.waitUntil(update);
          return response;
        })
        .catch(() => navigationFallback(request))
    );
    return;
  }

  /* The app has no runtime dependencies; this also supports local assets. */
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response.ok || response.type !== 'basic') return response;
        return caches.open(CACHE_NAME)
          .then(cache => cache.put(request, response.clone()))
          .then(() => response, () => response);
      });
    })
  );
});
