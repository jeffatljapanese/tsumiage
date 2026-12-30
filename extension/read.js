// Tsumiage extension: counts reading time, on the reading websites in the app's Immersion tab (listed in manifest.json) and on
// sites the student turned lookups on for. It goes to Tsumiage as Reading, under the site's name.
// Time counts while the page is in front and has Japanese text on it, up to 2 minutes after the last scroll, tap, key or mouse
// move. It doesn't count while a video plays on the page, or while Tsumiage's own timer is in use, so nothing counts twice.
(() => {
  if (window.__tsumiageRead || window.top !== window) return;
  window.__tsumiageRead = true;
  const IDLE = 120e3, GAP = 30 * 60e3, TIMER = 6 * 3600e3;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const H = location.hostname, bare = H.replace(/^www\./, '');
  const NAME = [[/(^|\.)(web\.nhk|nhk\.or\.jp)$/, /^\/news\/easy(\/|$)/.test(location.pathname) ? 'NHK News Web Easy' : 'NHK'], [/(^|\.)syosetu\.com$/, '小説家になろう'], [/(^|\.)kakuyomu\.jp$/, 'カクヨム'], [/(^|\.)jgrpg-sakura\.com$/, 'さくら多読ラボ'], [/(^|\.)note\.com$/, 'note']];
  const name = (NAME.find(n => n[0].test(H)) || [0, bare])[1];
  const LISTED = chrome.runtime.getManifest().content_scripts.find(c => c.js.includes('read.js')).matches.map(m => m.replace(/^https:\/\/(\*\.)?/, '').replace(/\/.*$/, ''));
  const mine = LISTED.some(d => H === d || H.endsWith('.' + d));

  // ---------- the switch, and Tsumiage's own timer ----------
  let on = false, busyAt = 0;
  const read = () => chrome.storage.local.get(['set', 'looks', 'tm']).then(g => {
    on = (g.set || {}).read !== false && (mine || (g.looks || []).some(x => x.host === H));
    busyAt = +g.tm || 0;
    if (!on) { flush(); draw(); }
  }).catch(() => {});
  try { chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && (c.set || c.looks || c.tm)) read(); }); } catch (e) {}

  // ---------- the clock ----------
  const host = document.createElement('div');
  host.id = 'tsumiage-read';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483645';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>.pill{position:fixed;left:14px;bottom:14px;font:500 13px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#f3f0ea;background:rgba(20,20,28,.78);padding:6px 12px;border-radius:999px}.pill[hidden]{display:none}b{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;margin-right:6px;color:#f7c873}</style><div class="pill" hidden><b>積</b><span></span></div>';
  const pill = root.querySelector('.pill'), txt = root.querySelector('span');
  const p2 = n => String(n).padStart(2, '0');
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + p2(m) : m) + ':' + p2(Math.floor(s % 60)); };

  // ---------- counting ----------
  // R is this sitting. It goes on from page to page on the same site, and a break of more than 30 minutes starts a new one.
  let R = null, sec = 0, act = Date.now(), moved = Date.now(), ja = false, look = 0;
  const day = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  // Enough Japanese to read: 100 kana or more outside of furigana.
  function text() {
    let n = 0;
    const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const a = w.currentNode.parentElement; if (a && !a.closest('rt,rp,script,style,noscript,template')) n += (w.currentNode.nodeValue.match(/[ぁ-ゖァ-ヺ]/g) || []).length; if (n >= 100) return true; }
    return false;
  }
  const playing = () => [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended && !v.muted && v.readyState > 2);
  const free = () => !busyAt || Date.now() - busyAt > TIMER;
  const reading = () => ja && !document.hidden && document.hasFocus() && Date.now() - act < IDLE && !playing();
  // For look.js, which keeps the words met. They count with Tsumiage's own timer running too.
  window.__tsumiageReading = reading;
  const counting = () => on && R && free() && reading();
  function draw() {
    const show = on && R && ja && free() && R.total > 0 && Date.now() - moved < 3000;
    pill.hidden = !show;
    if (!show) return;
    if (!host.isConnected) (document.body || document.documentElement).append(host);
    txt.textContent = 'Reading ' + clock(R.total);
  }
  function flush() {
    if (sec < 1 || !R || !alive()) return;
    const n = sec;
    sec = 0;
    const p = { sid: R.sid, d: R.d, start: R.start, end: R.last, sec: n, src: bare, ch: bare, name, t: name, lang: 'ja', cat: 2 };
    try { chrome.runtime.sendMessage({ k: 'watch', p, rd: Object.assign({}, R) }).catch(() => {}); } catch (e) {}
  }
  function tick() {
    if (!alive()) { clearInterval(timer); host.remove(); return; }
    if (!ja && Date.now() > look) { ja = text(); look = Date.now() + 5000; }
    if (counting()) {
      const now = Date.now(), d = day(new Date(now)), old = now - R.last > GAP;
      if (!R.sid || old || R.d !== d) { flush(); R = { name, sid: 'r' + now.toString(36) + Math.random().toString(36).slice(2, 6), d, start: now - 1000, last: now, total: old || !R.sid ? 0 : R.total }; }
      R.last = now; R.total++; sec++;
      if (sec >= 30) flush();
    }
    draw();
  }
  for (const t of ['scroll', 'wheel', 'pointerdown', 'mousemove', 'keydown', 'touchstart']) window.addEventListener(t, () => { act = moved = Date.now(); }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);
  const timer = setInterval(tick, 1000);
  chrome.storage.local.get('rd').then(g => { const r = g.rd; R = r && r.name === name && Date.now() - r.last < GAP ? r : { name, sid: '', d: '', start: 0, last: Date.now(), total: 0 }; return read(); }).catch(() => {});
})();
