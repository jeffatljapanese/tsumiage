// Tsumiage service worker. Bump VERSION on every release so phones pick up the update.
const VERSION = 'ts-2027-01-02-624';
const OPEN = ['manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
// These are only given to people who are signed in (cloudflare/site/worker.js). For anyone else the answer is 401: this still installs, without them,
// so the sign-in page comes up in place of an older saved copy.
const LOCKED = ['./', 'index.html',
  // The jingles (src/jingle.js)
  'sfx/level-up-02.mp3', 'sfx/success-02.mp3', 'sfx/win-02.mp3', 'sfx/intro-01.mp3', 'sfx/win-01.mp3'];
// cache:'reload' skips the browser's own short-term cache, so a new version never saves an older page.
const fresh = u => new Request(u, {cache: 'reload'});
// The app, and not the sign-in page.
const isApp = r => r.ok && r.headers.get('X-Tsumiage') !== 'door';
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(async c => {
  await c.addAll(OPEN.map(fresh));
  await Promise.all(LOCKED.map(async u => {
    const r = await fetch(fresh(u));
    if (isApp(r)) return c.put(u, r);
    // An answer that isn't read would hold its connection open, and the rest would wait for it.
    if (r.body) r.body.cancel().catch(() => {});
    if (r.status !== 401 && !r.ok) throw new Error(u + ' ' + r.status);
  }));
})));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && !/^(tsumiage-models|transformers-cache|ts-tatoeba|ts-tr-)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Signing in and the check of who's in always go to the site.
  if (u.pathname.startsWith('/auth/')) return;
  // The app itself opens from the saved copy at once, so a slow phone connection doesn't hold up the first screen.
  // The newest copy is fetched in the background for next time; a new release also brings a new service worker,
  // which shows the "New version ready" note.
  if (e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname)) {
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (isApp(r)) { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); } return r; });
    e.waitUntil(net.then(() => {}, () => {}));
    e.respondWith(caches.open(VERSION).then(x => x.match('index.html')).then(r => r || net).catch(() => net));
    return;
  }
  // Other pages (About, Privacy): network first, saved copy offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
