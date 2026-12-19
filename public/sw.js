/**
 * MedCanna Competencies – Service Worker
 *
 * Strategy: network-first with an offline fallback from our own cache.
 *
 * Isolation rules (the GitHub Pages origin is shared with other projects):
 *  - Only caches whose name starts with CACHE_PREFIX are ever deleted.
 *  - Only same-origin GET requests below BASE are handled; everything else
 *    (other apps, cross-origin APIs such as the Gemini API) passes through
 *    untouched and is never cached.
 *  - Lookups use our own cache only (never caches.match across all caches).
 *  - The HTML app shell is a fallback for navigations only; missing JS/CSS/
 *    other assets fail instead of receiving HTML.
 */

const CACHE_PREFIX = 'medcanna-';
const CACHE_VERSION = 'medcanna-v2';
const BASE = '/MedCanna-Competencies/';
const SHELL = BASE + 'index.html';

const PRECACHE_URLS = [BASE, SHELL, BASE + 'favicon.svg', BASE + 'manifest.json'];

const isOwnCacheName = (name) => name.startsWith(CACHE_PREFIX);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => isOwnCacheName(key) && key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isHandled(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (!url.pathname.startsWith(BASE)) return false;
  if (url.pathname === BASE + 'sw.js') return false;
  return true;
}

function isCacheable(response) {
  if (!response || !response.ok || response.type !== 'basic') return false;
  const cc = response.headers.get('Cache-Control') || '';
  return !/no-store|private/i.test(cc);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!isHandled(request)) return;

  const isNavigation = request.mode === 'navigate';

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (isCacheable(response)) {
          const clone = response.clone();
          // Navigations are stored under the app shell key; assets under their URL.
          // Only HTML navigations may replace the app shell; other documents
          // (e.g. manifest.json opened directly) are stored under their own URL.
          const isHtml = /text\/html/i.test(response.headers.get('Content-Type') || '');
          const key = isNavigation && isHtml ? SHELL : request;
          event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.put(key, clone)));
        }
        return response;
      })
      .catch(() =>
        caches.open(CACHE_VERSION).then(async (cache) => {
          // Navigations always resolve to the freshest shell (stored under SHELL),
          // never to a stale precached entry for the bare BASE URL.
          if (isNavigation) {
            const shell = await cache.match(SHELL);
            if (shell) return shell;
          }
          const cached = await cache.match(request);
          if (cached) return cached;
          return Response.error();
        })
      )
  );
});
