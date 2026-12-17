/* CSCosmos service worker: offline shell + immutable asset caching.
 * No offline write queue and no caching of user/account data.
 */
'use strict';

const STATIC_CACHE = 'cscosmos-static-v1';
const PAGE_CACHE = 'cscosmos-pages-v1';
const OFFLINE_URL = '/offline';
const PRECACHE_URLS = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/icons/192.png',
  '/icons/512.png',
];
const MAX_PAGES = 30;
const MAX_STATIC_ENTRIES = 200;

// Immutable, content-hashed or static asset prefixes (cache-first).
const IMMUTABLE_PREFIXES = ['/_next/static/', '/monaco/', '/fonts/', '/solc/'];

// Routes that must never be served from or written to the cache.
const BYPASS_PATHS = [
  '/api',
  '/_next/data',
  '/progress',
  '/certificate',
  '/verify',
  '/login',
  '/embed',
  '/account',
  '/auth',
  '/leaderboard',
  '/review',
];

function matchesPathPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(prefix + '/');
}

function isBypassedPath(pathname) {
  if (pathname === '/sw.js') return true;
  return BYPASS_PATHS.some((prefix) => matchesPathPrefix(pathname, prefix));
}

function isImmutableAsset(pathname) {
  return IMMUTABLE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPrivateRequest(request) {
  if (request.headers.has('authorization')) return true;
  const cookie = request.headers.get('cookie') || '';
  return /(?:^|;\s*)cs_session=/.test(cookie);
}

function shouldBypass(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (isBypassedPath(url.pathname)) return true;
  if (isPrivateRequest(request)) return true;
  // RSC payloads / Next.js prefetches are handled by the browser network path.
  if (
    request.headers.has('RSC') ||
    request.headers.has('Next-Router-Prefetch') ||
    request.headers.has('Next-Router-State-Tree') ||
    request.headers.has('Next-Url') ||
    url.searchParams.has('_rsc')
  ) {
    return true;
  }
  return false;
}

function isCacheableResponse(response) {
  if (!response || !response.ok || response.status !== 200) return false;
  if (response.type !== 'basic') return false;
  if (response.redirected) return false;
  const cacheControl = (response.headers.get('cache-control') || '').toLowerCase();
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

function isHtmlResponse(response) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  return contentType.includes('text/html');
}

async function pruneCache(cache, maxEntries, keepPaths) {
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  let overflow = keys.length - maxEntries;
  for (const key of keys) {
    if (overflow <= 0) break;
    let pathname = '';
    try {
      pathname = new URL(key.url).pathname;
    } catch {
      pathname = '';
    }
    if (keepPaths.includes(pathname)) continue;
    await cache.delete(key);
    overflow -= 1;
  }
}

async function putInCache(cacheName, request, response, maxEntries, keepPaths) {
  const cache = await caches.open(cacheName);
  const copy = response.clone();
  // Re-insert so the most recently written entry sits at the end (FIFO pruning).
  try {
    const existing = await cache.keys();
    const requestUrl = typeof request === 'string' ? request : request.url;
    const stale = existing.find((key) => key.url === requestUrl);
    if (stale) await cache.delete(stale);
  } catch {
    // Ignore lookup failures; storing the response still works.
  }
  try {
    await cache.put(request, copy);
  } catch {
    return;
  }
  await pruneCache(cache, maxEntries, keepPaths);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {
            // A single missing precache entry must not abort the whole install.
          })
        )
      );
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const validCaches = new Set([STATIC_CACHE, PAGE_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !validCaches.has(key)).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function handleImmutableAsset(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (isCacheableResponse(response)) {
    await putInCache(
      STATIC_CACHE,
      request,
      response,
      MAX_STATIC_ENTRIES,
      PRECACHE_URLS
    );
  }
  return response;
}

async function handleNavigation(request) {
  const url = new URL(request.url);
  const pageCache = await caches.open(PAGE_CACHE);

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response) && isHtmlResponse(response)) {
      // Store navigations without query strings so cache keys stay canonical.
      const cacheKey = new Request(`${url.origin}${url.pathname}`, { method: 'GET' });
      await putInCache(PAGE_CACHE, cacheKey, response, MAX_PAGES, []);
      return response;
    }
    if (response && response.status >= 500) {
      const fallback = await offlineFallback(pageCache, url);
      if (fallback) return fallback;
    }
    return response;
  } catch {
    const fallback = await offlineFallback(pageCache, url);
    if (fallback) return fallback;
    return new Response(
      '<!doctype html><title>Offline</title><h1>You are offline</h1><p>Reconnect and try again.</p>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function offlineFallback(pageCache, url) {
  const canonical = new Request(`${url.origin}${url.pathname}`, { method: 'GET' });
  const cachedPage =
    (await pageCache.match(canonical)) || (await pageCache.match(canonical, { ignoreSearch: true }));
  if (cachedPage) return cachedPage;

  const offline =
    (await caches.match(OFFLINE_URL)) || (await caches.match(OFFLINE_URL, { ignoreSearch: true }));
  if (offline) return offline;
  return null;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (shouldBypass(request, url)) return;

  if (isImmutableAsset(url.pathname)) {
    event.respondWith(handleImmutableAsset(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  // Everything else (non-navigation GETs) stays on the default browser path.
});
