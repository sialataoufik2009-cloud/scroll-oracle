/* Scroll Oracle's offline app shell. No network service or user data is sent anywhere. */
const CACHE_PREFIX = 'scroll-oracle-shell-';
const CACHE_VERSION = 'v2';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const SCOPE_URL = new URL(self.registration.scope);
const ROOT_URL = new URL('./', SCOPE_URL).href;
const INDEX_URL = new URL('index.html', SCOPE_URL).href;
const HUB_URL = new URL('hub.html', SCOPE_URL).href;
const HUB_CSS_URL = new URL('hub.css', SCOPE_URL).href;
const HUB_JS_URL = new URL('hub.js', SCOPE_URL).href;
const SHELL_URLS = [ROOT_URL, INDEX_URL, HUB_URL, HUB_CSS_URL, HUB_JS_URL];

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

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.href.startsWith(SCOPE_URL.href)) return;

  if (request.mode === 'navigate') {
    /* Use the freshest page online; fall back to the cached shell offline. */
    event.respondWith(
      fetch(request)
        .then(response => {
          if (!response.ok) return response;
          /* Keep each navigation's cache current without delaying the page response. */
          const update = caches.open(CACHE_NAME)
            .then(cache => cache.put(request, response.clone()))
            .catch(() => {});
          event.waitUntil(update);
          return response;
        })
        .catch(() => caches.match(request)
          .then(response => response || caches.match(INDEX_URL))
          .then(response => response || caches.match(ROOT_URL))
          .then(response => response || offlineResponse()))
    );
    return;
  }

  /* The app has no runtime dependencies; this also supports any future local assets. */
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
