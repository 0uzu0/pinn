// pb_hooks/pinn-sw.js
// The service worker, kept as a real JavaScript module instead of a template string inside sw.pb.js:
// this way the syntax check and the lint actually see the worker code, and a lost escape shows up as a
// parse error instead of a broken worker on the phone.
//
// sw.pb.js does require(`pinn-sw.js`) and serves the string at /sw.js with the correct type,
// "Service-Worker-Allowed: /" and no caching. String.raw keeps every backslash as it is – only ` and
// ${ in the worker code are escaped here, and .github/scripts/check-syntax.js parses the result.
// What the worker does is described in the header of pb_hooks/sw.pb.js.

module.exports = String.raw`// pinn. service worker (served by pb_hooks/sw.pb.js)
const META_CACHE = 'pinn-push-meta';
const META_URL = '/__pinn-push-endpoint';

// ---------- Offline start ----------
const SHELL_CACHE = 'pinn-app-v9'; // v9: lazy script groups (dist/lazy-*.js) belong to the shell cache; v8: forced ?_r= reloads never serve a cached shell while the server answers
const IMG_CACHE = 'pinn-images-v1'; // until 2.0.0 'pinn-bilder-v1' (dropped on activation, the pictures load again)
// 'pinn-data': calendar file for offline use (js/offline.js); 'pinn-daten' = its name until 2.0.0, kept until the app has taken it over
const OWN_CACHES = [SHELL_CACHE, IMG_CACHE, META_CACHE, 'pinn-data', 'pinn-daten'];
const SHELL_URL = '/';
const STATIC_FILES = ['/manifest.json', '/apple-touch-icon.png', '/favicon-32x32.png', '/favicon-16x16.png', '/pinn-logo.png', '/pinn-logo-dark.png', '/pinn-symbol.png', '/pinn-symbol-dark.png', '/pinn-badge.png'];
// Self-hosted libraries (pb_public/vendor/) - cached at installation
const VENDOR_FILES = ['/vendor/pinn.css', '/vendor/pocketbase/pocketbase.umd.js'];
const MAX_IMAGES = 400;

async function precache() {
  const cache = await openCache(SHELL_CACHE);
  if (!cache) return;
  const own = [SHELL_URL].concat(STATIC_FILES, VENDOR_FILES).map(u => fetch(u, { cache: 'no-store', credentials: 'same-origin' })
    .then(r => (r && r.ok ? cache.put(u, r) : null)).catch(() => null));
  await Promise.all(own);
  const shell = await fromCache(cache, SHELL_URL);
  if (shell) await cacheAppScripts(shell);
}

// App file (/js/) or app style (/css/) - managed by cacheAppScripts
function isAppAsset(u) {
  const p = new URL(u).pathname;
  return p.indexOf('/js/') === 0 || p.indexOf('/css/') === 0 || p.indexOf('/dist/') === 0;
}

// Only real <script src="…"> and <link href="…"> tags count, plus the lazy chunks announced in window.PINN_LAZY
// (since 2.9.10.0, fetched on demand by js/lazyload.js). A plain split on 'src="js/' also matched the text
// "<script src="js/…">" inside HTML comments and requested /js/%E2%80%A6 (HTTP 404).
function pageAssetUrls(html) {
  const source = String(html);
  const clean = source.replace(/<!--[\s\S]*?-->/g, ''); // comments may contain example tags like src="js/…"
  const out = [];
  const add = (raw) => {
    // Whitelist real file paths under js/, css/, dist/ only (never placeholders, spaces or parent traversal)
    if (!/^(?:\/)?(?:js|css|dist)\/[A-Za-z0-9._-]+(?:\?v=[A-Za-z0-9._-]+)?$/.test(raw)) return;
    try {
      const u = new URL(raw, self.location.origin + '/');
      if (u.origin === self.location.origin && isAppAsset(u.href) && out.indexOf(u.href) === -1) out.push(u.href);
    } catch (e) { /* ignore malformed url */ }
  };
  const re = /<(?:script|link)\b[^>]*?(?:\bsrc|\bhref)=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(clean))) {
    add(m[1].split('#')[0]);
  }
  // Lazy chunks: { group: { src: "dist/lazy-<group>.js?v=<hash>", … } } – written by src/bundle.js, never in comments.
  const lazy = source.match(/var PINN_LAZY = (\{[^\n]*\});/);
  if (lazy) {
    try {
      const cfg = JSON.parse(lazy[1]);
      Object.keys(cfg).forEach(k => { if (cfg[k] && typeof cfg[k].src === 'string') add(cfg[k].src); });
    } catch (e) { /* no lazy chunks in an old or broken page */ }
  }
  return out;
}

// For /dist/ chunks built by src/bundle.js, ?v= is the first 10 hex digits of the content's sha256.
// PocketBase ignores ?v= and serves the current file on disk, so after an update a request for an old
// ?v= hash would return the NEW file. Never store such a file under the old hash key.
async function assetHashOk(u, res) {
  try {
    const url = new URL(u);
    const v = url.searchParams.get('v') || '';
    if (url.pathname.indexOf('/dist/') !== 0 || !/^[0-9a-f]{10}$/i.test(v)) return true;
    if (!self.crypto || !self.crypto.subtle || !res || !res.arrayBuffer) return true;
    const digest = await self.crypto.subtle.digest('SHA-256', await res.arrayBuffer());
    const bytes = Array.from(new Uint8Array(digest).slice(0, 5));
    const hex = bytes.map(b => ('0' + b.toString(16)).slice(-2)).join('');
    return hex === v.toLowerCase();
  } catch (e) { return true; }
}

// App files under /js/ and /dist/ and app styles under /css/ named by a freshly loaded page:
// cache them all so pinn. also starts completely offline, and drop versions the page no longer names.
async function cacheAppScripts(res) {
  try {
    const html = await res.text();
    const urls = pageAssetUrls(html);
    if (!urls.length) return;
    const cache = await openCache(SHELL_CACHE);
    if (!cache) return;
    await Promise.all(urls.map(async (u) => {
      if (await fromCache(cache, u)) return;
      const r = await fetch(u, { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
      if (r && r.ok && await assetHashOk(u, r.clone())) intoCache(cache, u, r);
    }));
    const keys = await withTimeout(cache.keys(), CACHE_WAIT).catch(() => []);
    await Promise.all(keys.filter(k => isAppAsset(k.url) && urls.indexOf(k.url) === -1).map(k => withTimeout(cache.delete(k), CACHE_WAIT).catch(() => null)));
  } catch (e) { /* again on the next load */ }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache().catch(() => { /* again on the next start */ }));
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('pinn-') === 0 && OWN_CACHES.indexOf(k) === -1).map(k => caches.delete(k)));
  } catch (e) { /* ignore */ }
  await self.clients.claim();
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) await rememberEndpoint(sub.endpoint);
  } catch (e) { /* ignore */ }
})()));

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

// The storage of the browser may stay without an answer (seen in Safari): then pinn. works without it
// instead of leaving the page or an app file waiting forever (since v2.10.1)
const CACHE_WAIT = 1500;
function openCache(name) { return withTimeout(caches.open(name), CACHE_WAIT).catch(() => null); }
function fromCache(cache, key) { return cache ? withTimeout(cache.match(key), CACHE_WAIT).catch(() => null) : Promise.resolve(null); }
function intoCache(cache, key, res) { return cache ? cache.put(key, res).catch(() => { /* ignore */ }) : Promise.resolve(); }

// App page: network first with a short timeout and cache fallback. Serving a cached page first meant a NAS
// update kept the home-screen app on the old HTML (and its old chunk list) for 60-90 s on every start, or
// mixed an old HTML with new /dist/ files. Online the browser now always gets the fresh page right away;
// offline or when the server does not answer within 3.5 s it gets the cached page and its matching chunks.
// Background caching runs inside event.waitUntil so iOS cannot suspend the worker before chunks are saved.
async function appShell(event, req) {
  const opened = openCache(SHELL_CACHE);
  const forced = /[?&]_r=/.test(req.url);
  const network = fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then(res => {
    if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0));
    const copy = res.clone();
    const jobs = opened.then(cache => intoCache(cache, SHELL_URL, copy)).then(() => cacheAppScripts(res.clone())).catch(() => { /* ignore */ });
    if (event && event.waitUntil) event.waitUntil(jobs);
    return res;
  });
  network.catch(() => { /* handled below */ });
  if (!forced) {
    try {
      const fresh = await withTimeout(network, 3500);
      if (fresh) return fresh;
    } catch (e) { /* slow or offline: fall back to the last cached page below */ }
  } else {
    // Cache-busting reloads (?_r=, retry buttons, chunk guard) must not receive the cached shell when the
    // server answers: serving it again would repeat the exact broken HTML/chunk-hash mismatch loop.
    try {
      const fresh = await withTimeout(network, 8000);
      if (fresh) return fresh;
    } catch (e) { /* offline even on a forced reload: fall back to the cached shell below */ }
  }
  const cached = await fromCache(await opened, SHELL_URL);
  if (cached) {
    if (event && event.waitUntil) event.waitUntil(network.catch(() => null));
    return cached;
  }
  try {
    return await withTimeout(network, 8000);
  } catch (e) {
    try { return await network; } catch (e2) { /* nothing available */ }
    return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>pinn.</title>' +
      '<body style="font-family:system-ui,-apple-system,sans-serif;padding:2rem;text-align:center;color:#25231F;background:#FFFBFB">' +
      '<h2 style="margin:0 0 8px">pinn. 暂时连不上服务器</h2><p style="color:#6b6760">请检查网络连接，或确认 NAS 上的 pinn. 已开机，然后刷新重试。</p></body>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

// Icons, fonts, scripts, styles: right away from the cache, refreshed in the background
async function staleWhileRevalidate(event, key) {
  const cache = await openCache(SHELL_CACHE);
  const cached = await fromCache(cache, key);
  const network = fetch(event.request).then(res => {
    if (res && (res.ok || res.type === 'opaque')) intoCache(cache, key, res.clone());
    return res;
  }).catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const res = await network;
  return res || new Response('', { status: 504 });
}

// Versioned app files (?v=…) never change under the same address: answer from the cache first,
// only go to the server when the file is not stored yet. New /dist/ chunks are hash-checked before caching.
async function cacheFirstAsset(event, key) {
  const cache = await openCache(SHELL_CACHE);
  const cached = await fromCache(cache, key);
  if (cached) return cached;
  let res = null;
  try { res = await fetch(event.request); } catch (e) { res = null; }
  if (res && res.ok) {
    const hashOk = await assetHashOk(key, res.clone());
    if (!hashOk) {
      // Server now serves a different build under the requested old ?v= hash (PocketBase ignores ?v=).
      // Never execute a wrong-version chunk: answer 503 so the page's chunk guard reloads fresh HTML.
      const lateMatch = await fromCache(cache, key);
      if (lateMatch) return lateMatch;
      return new Response('stale chunk hash', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    const store = intoCache(cache, key, res.clone());
    if (event && event.waitUntil) event.waitUntil(store);
    return res;
  }
  if (res && res.type === 'opaque') return res;
  const late = await fromCache(cache, key);
  return late || new Response('', { status: 504 });
}

// Recipe images never change under the same address - once loaded, they stay visible offline
async function cacheFirstImage(event) {
  const cache = await openCache(IMG_CACHE);
  const cached = await fromCache(cache, event.request.url);
  if (cached) return cached;
  const res = await fetch(event.request);
  if (cache && res && res.ok) {
    event.waitUntil((async () => {
      await cache.put(event.request.url, res.clone());
      const keys = await withTimeout(cache.keys(), CACHE_WAIT).catch(() => []);
      if (keys.length > MAX_IMAGES) await Promise.all(keys.slice(0, keys.length - MAX_IMAGES).map(k => withTimeout(cache.delete(k), CACHE_WAIT).catch(() => null)));
    })().catch(() => { /* ignore */ }));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      if (url.pathname === '/' || url.pathname === '/index.html') event.respondWith(appShell(event, req));
      return;
    }
    if (url.pathname.indexOf('/api/files/') === 0) { event.respondWith(cacheFirstImage(event)); return; }
    if (STATIC_FILES.indexOf(url.pathname) !== -1) { event.respondWith(staleWhileRevalidate(event, url.pathname)); return; }
    // Self-hosted libraries (pb_public/vendor/…): right away from the cache, refreshed in the
    // background. Stored under the path without version suffix (matches the precaching).
    if (url.pathname.indexOf('/vendor/') === 0) { event.respondWith(staleWhileRevalidate(event, url.search ? req.url : url.pathname)); return; }
    // Versioned app files (?v=…): immutable under that address, so cache first and no extra request on every load.
    const asset = url.searchParams.has('v') ? cacheFirstAsset : staleWhileRevalidate;
    // Language files (pb_public/lang/… and pb_public/i18n/…): loaded once per version (?v=…), then also available offline
    if (url.pathname.indexOf('/lang/') === 0 || url.pathname.indexOf('/i18n/') === 0) { event.respondWith(asset(event, req.url)); return; }
    // App scripts: both loose files (/js/…) and bundled chunks (/dist/app-*.js) are cached per version
    if (url.pathname.indexOf('/js/') === 0 || url.pathname.indexOf('/dist/') === 0) { event.respondWith(asset(event, req.url)); return; }
    // App styles (pb_public/css/…, since 1.96): same as the app files
    if (url.pathname.indexOf('/css/') === 0) { event.respondWith(asset(event, req.url)); return; }
    return; // everything else (mainly /api/...) goes straight to the server
  }
});

// ---------- Push notifications ----------

// Remember the most recently known push address - so the server can match it later
// when the browser replaces the address.
async function rememberEndpoint(endpoint) {
  if (!endpoint) return;
  try {
    const c = await caches.open(META_CACHE);
    await c.put(META_URL, new Response(endpoint));
  } catch (e) { /* ignore */ }
}
async function lastEndpoint() {
  try {
    const c = await caches.open(META_CACHE);
    const r = await c.match(META_URL);
    return r ? await r.text() : '';
  } catch (e) { return ''; }
}
function fetchWithTimeout(url, options, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, Object.assign({}, options, { signal: ctrl.signal })).finally(() => clearTimeout(timer));
}
function b64ToBytes(b64) {
  const padded = (b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function fetchPendingMessage() {
  const sub = await self.registration.pushManager.getSubscription();
  if (!sub) return null;
  rememberEndpoint(sub.endpoint);
  // Short time limit: if the server is restarting right now, a notification is still shown right
  // away. Otherwise iOS unsubscribes the device when nothing appears after a wake-up call.
  const res = await fetchWithTimeout('/api/pinn/push/fetch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
    cache: 'no-store',
  }, 8000);
  if (!res.ok) return null;
  const data = await res.json();
  if (data && typeof data.badge === 'number') await applyBadge(data.badge);
  if (data && data.fallback && data.fallback.text) await rememberFallback(data.fallback);
  return data && data.notification ? data.notification : null;
}

// General note when no message can be fetched - in the profile's language (from the server, last
// known), otherwise in the device language.
const FALLBACK_URL = '/__pinn-push-ersatz';
const FALLBACK_TEXT = {
  de: 'Es gibt Neuigkeiten in pinn.',
  en: 'There’s something new in pinn.',
  fr: 'Il y a du nouveau dans pinn.',
  es: 'Hay novedades en pinn.',
};
async function rememberFallback(msg) {
  try {
    const c = await caches.open(META_CACHE);
    await c.put(FALLBACK_URL, new Response(JSON.stringify({ title: String(msg.title || msg.titel || 'pinn.'), text: String(msg.text || '') })));
  } catch (e) { /* ignore */ }
}
async function fallbackMessage() {
  let m = null;
  try {
    const c = await caches.open(META_CACHE);
    const r = await c.match(FALLBACK_URL);
    if (r) m = JSON.parse(await r.text());
  } catch (e) { m = null; }
  if (!m || !m.text) {
    const code = String((self.navigator && self.navigator.language) || 'de').slice(0, 2).toLowerCase();
    m = { title: 'pinn.', text: FALLBACK_TEXT[code] || FALLBACK_TEXT.de };
  }
  return { title: m.title || m.titel || 'pinn.', text: m.text, tag: 'pinn-allgemein', url: '/' };
}

// ---------- App badge (number on the app icon) ----------
async function applyBadge(n) {
  try {
    const nav = self.navigator;
    if (!nav || !('setAppBadge' in nav)) return;
    const v = Math.max(0, Math.floor(Number(n) || 0));
    if (v > 0) await nav.setAppBadge(v);
    else await nav.clearAppBadge();
  } catch (e) { /* ignore */ }
}

// iOS (and Safari) cancel the push subscription of a device when a wake-up call does not show a
// notification in time - after an update the server is often still starting. So the message is fetched
// with an overall time limit (including reading the answer), and a notification is shown in every case
// (since 1.160.2).
function withDeadline(promise, ms) {
  let timer = null;
  return Promise.race([promise, new Promise(res => { timer = setTimeout(() => res(null), ms); })])
    .finally(() => clearTimeout(timer));
}
async function showNextNotification(event) {
  try {
    await showNextNotificationInner(event);
  } catch (e) {
    // Last resort: a plain note, so the device keeps its registration
    try { await self.registration.showNotification('pinn.', { body: FALLBACK_TEXT.de, tag: 'pinn-allgemein', icon: '/apple-touch-icon.png', data: { url: '/' } }); } catch (e2) { /* nothing left to do */ }
  }
}
async function showNextNotificationInner(event) {
  let msg = null;
  try { if (event.data) msg = event.data.json(); } catch (e) { msg = null; }
  if (!msg) {
    try { msg = await withDeadline(fetchPendingMessage().catch(() => null), 7000); } catch (e) { msg = null; }
  }
  if (!msg) {
    try { msg = await withDeadline(fallbackMessage(), 1500); } catch (e) { msg = null; }
  }
  if (!msg) msg = { title: 'pinn.', text: FALLBACK_TEXT.de, tag: 'pinn-allgemein', url: '/' };
  const sos = String(msg.tag || '').indexOf('sos-') === 0;
  const opts = {
    body: msg.text || '',
    tag: msg.tag || undefined,
    icon: '/apple-touch-icon.png',
    badge: '/pinn-badge.png', // single-colour icon for the Android status bar
    data: { url: msg.url || '/' },
  };
  // Picture preview (chat photo, only when the family chat is not end-to-end encrypted); only Android shows it
  const picture = msg.image || msg.bild;   // "bild" until 2.0.0
  // Chat preview and, since 2.2.0, the door picture of the add-on "homeassistant" (both with a short-lived key in the address)
  if (picture && (String(picture).indexOf('/api/pinn/chat/vorschau?') === 0 || String(picture).indexOf('/api/pinn/homeassistant/picture?') === 0)) opts.image = picture;
  if (sos) {
    // Emergency call: stays until someone reacts, vibrates long and alerts again
    opts.requireInteraction = true;
    opts.renotify = true;
    opts.silent = false;
    opts.vibrate = [600, 200, 600, 200, 600, 200, 1200, 300, 600, 200, 600];
    opts.timestamp = Date.now();
  }
  try {
    await self.registration.showNotification(msg.title || msg.titel || 'pinn.', opts);
  } catch (e) {
    // e.g. an option the device does not support: show it once more without extras
    await self.registration.showNotification(msg.title || msg.titel || 'pinn.', { body: opts.body, tag: opts.tag, icon: opts.icon, data: opts.data });
  }
  if (sos) await tellWindows({ type: 'pinn-sos', url: msg.url || '/' });
  // Open pinn. windows: reload the bell right away (the message is there now as well)
  await tellWindows({ type: 'pinn-push', url: msg.url || '/' });
}

// Tell open pinn. windows (e.g. show the SOS popup right away)
async function tellWindows(data) {
  try {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    windows.forEach(w => { try { w.postMessage(data); } catch (e) { /* ignore */ } });
  } catch (e) { /* ignore */ }
}

self.addEventListener('push', (event) => {
  event.waitUntil(showNextNotification(event));
});

// The app reports the current push address as soon as it registers the device with the server
self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'pinn-endpoint' && d.endpoint) event.waitUntil(rememberEndpoint(String(d.endpoint)));
  if (d.type === 'pinn-badge' && typeof d.count === 'number') event.waitUntil(applyBadge(d.count));
});

// The browser replaced (or dropped) the push address: subscribe again by itself and report the new
// address to the server - without anyone having to open the app or enable it again.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const oldSub = event.oldSubscription || null;
    const alt = (oldSub && oldSub.endpoint) || await lastEndpoint();
    let neu = event.newSubscription || null;
    if (!neu) {
      try { neu = await self.registration.pushManager.getSubscription(); } catch (e) { neu = null; }
    }
    if (!neu) {
      let key = oldSub && oldSub.options ? oldSub.options.applicationServerKey : null;
      if (!key) {
        const r = await fetchWithTimeout('/api/pinn/push/key', { cache: 'no-store' }, 10000);
        const d = r.ok ? await r.json() : null;
        if (d && d.publicKey) key = b64ToBytes(d.publicKey);
      }
      if (!key) return;
      neu = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    if (!neu) return;
    if (alt && alt !== neu.endpoint) {
      await fetchWithTimeout('/api/pinn/push/subscription-renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ old: alt, new: neu.endpoint }),
        cache: 'no-store',
      }, 10000);
    }
    await rememberEndpoint(neu.endpoint);
  })().catch(() => { /* the device is matched again on the next app start */ }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of windows) {
      if (w.url.indexOf(self.location.origin) === 0 && 'focus' in w) {
        // Window is already open: pass on the target (e.g. ?sos=… opens the SOS popup)
        try { w.postMessage({ type: 'pinn-open', url: target }); } catch (e) { /* ignore */ }
        return w.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
`;
