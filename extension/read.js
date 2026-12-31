// Tsumiage extension: counts reading time, on the reading websites in the app's Immersion tab (listed in scripts.js) and on
// sites the student turned lookups on for. It goes to Tsumiage as Reading, under the site's name.
// Time counts while the page is in front and has Japanese text on it, up to 2 minutes after the last scroll, tap, key or mouse
// move. It doesn't count while a video plays on the page, or while Tsumiage's own timer is in use, so nothing counts twice.
// The clock has Pause and Save, like the timers in Tsumiage. Pause holds on every page of the site until Resume. Save ends the sitting: this
// page counts again after Start, and the next page by itself. The time is handed over about once a minute either way, so nothing waits for Save.
(() => {
  if (window.__tsumiageRead || window.top !== window) return;
  window.__tsumiageRead = true;
  const IDLE = 120e3, GAP = 30 * 60e3, TIMER = 6 * 3600e3;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const H = location.hostname, bare = H.replace(/^www\./, '');
  const NAME = [[/(^|\.)(web\.nhk|nhk\.or\.jp)$/, /^\/news\/easy(\/|$)/.test(location.pathname) ? 'NHK News Web Easy' : 'NHK'], [/(^|\.)syosetu\.com$/, '小説家になろう'], [/(^|\.)kakuyomu\.jp$/, 'カクヨム'], [/(^|\.)jgrpg-sakura\.com$/, 'さくら多読ラボ'], [/(^|\.)note\.com$/, 'note']];
  const name = (NAME.find(n => n[0].test(H)) || [0, bare])[1];
  const LISTED = tsScripts.reads;
  const mine = LISTED.some(d => H === d || H.endsWith('.' + d));

  // ---------- the switch, and Tsumiage's own timer ----------
  // held: 'pause' after Pause, 'done' after Save.
  let on = false, busyAt = 0, held = '';
  const read = () => chrome.storage.local.get(['set', 'looks', 'tm', 'rp', 'rd']).then(g => {
    // Pause and Save on another page of the same site count here too. A pause that nobody has seen for 30 minutes is over, but not on a page that stayed open.
    const p = g.rp && g.rp.name === name;
    if (p && !held && Date.now() - g.rp.at < GAP) { flush(); held = 'pause'; } else if (!p && held === 'pause') held = '';
    if (R && R.sid && g.rd && g.rd.done === R.sid && !saving) { sec = 0; R = fresh(); }
    on = (g.set || {}).read !== false && (mine || (g.looks || []).some(x => x.host === H));
    busyAt = +g.tm || 0;
    if (!on) { flush(); draw(); }
  }).catch(() => {});
  try { chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && (c.set || c.looks || c.tm || c.rp || (c.rd && c.rd.newValue && c.rd.newValue.done))) read(); }); } catch (e) {}

  // ---------- the clock ----------
  const host = document.createElement('div');
  host.id = 'tsumiage-read';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483645';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>.pill{position:fixed;left:14px;bottom:14px;font:500 13px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#f3f0ea;background:rgba(20,20,28,.95);border-radius:999px}.pill{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;pointer-events:auto;user-select:none}.pill[hidden]{display:none}b{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;color:#f7c873}'
    + 'button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;min-height:34px;padding:0 12px;border-radius:999px;cursor:pointer;font-weight:600;white-space:nowrap}button[hidden]{display:none}button:focus-visible{outline:2px solid #fff;outline-offset:2px}'
    + '.rec{border:2px solid #e5484d}.rec i{width:9px;height:9px;border-radius:50%;background:#e5484d}.rec u{all:unset;font-weight:400;font-size:12px;opacity:.85;border-left:1px solid currentColor;padding-left:8px}.rec.off{border-color:#8a8794}.rec.off i{background:#8a8794}.save{background:#f7c873;color:#1b1b26}.msg{padding:9px 6px 9px 0}</style>'
    + '<div class="pill" role="group" aria-label="Tsumiage reading time" hidden><b>積</b><span class="msg" role="status"></span><button type="button" class="rec"><i></i><span class="t"></span><u></u></button><button type="button" class="save">Save</button></div>';
  const pill = root.querySelector('.pill'), msgEl = root.querySelector('.msg'), rec = root.querySelector('.rec'), txt = root.querySelector('.t'), verb = root.querySelector('u'), save = root.querySelector('.save');
  const p2 = n => String(n).padStart(2, '0');
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + p2(m) : m) + ':' + p2(Math.floor(s % 60)); };

  // ---------- counting ----------
  // R is this sitting. It goes on from page to page on the same site, and a break of more than 30 minutes starts a new one.
  const fresh = () => ({ name, sid: '', d: '', start: 0, last: Date.now(), total: 0 });
  let over = false, saving = false, msg = '', msgTo = 0;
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
  const counting = () => on && R && !held && !saving && free() && reading();
  function draw() {
    if (msg && Date.now() > msgTo) msg = '';
    // It stays while it's paused, while the mouse or the keyboard is on it, and while it says what was saved.
    const near = Date.now() - moved < 3000 || over || !!root.activeElement, show = on && R && ja && free() && (msg || held === 'pause' || (near && (R.total > 0 || held)));
    pill.hidden = !show;
    if (!show) return;
    if (!host.isConnected) (document.body || document.documentElement).append(host);
    msgEl.hidden = !msg; rec.hidden = !!msg; save.hidden = !!msg || held === 'done';
    if (msgEl.textContent !== msg) msgEl.textContent = msg;
    txt.textContent = (held === 'pause' ? 'Paused ' : 'Reading ') + clock(R.total);
    verb.textContent = held === 'pause' ? 'Resume' : held ? 'Start' : 'Pause';
    rec.classList.toggle('off', !!held);
  }
  const piece = n => ({ sid: R.sid, d: R.d, start: R.start, end: R.last, sec: n, src: bare, ch: bare, name, t: name, lang: 'ja', cat: 2 });
  function flush() {
    if (sec < 1 || !R || !alive()) return;
    const p = piece(sec);
    sec = 0;
    try { chrome.runtime.sendMessage({ k: 'watch', p, rd: Object.assign({}, R) }).catch(() => {}); } catch (e) {}
  }
  const put = o => { try { chrome.storage.local.set(o).catch(() => {}); } catch (e) {} };
  function press() {
    if (saving || !alive()) return;
    act = moved = Date.now();
    if (held) { if (held === 'pause') { put({ rp: 0 }); R.last = Date.now(); } held = ''; } else { flush(); held = 'pause'; put({ rp: { name, at: Date.now() } }); }
    draw();
  }
  const mins = m => m < 1 ? 'Under a minute, nothing added' : 'Saved ' + (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''));
  async function done() {
    if (saving || !R || !alive()) return;
    saving = true;
    const n = sec;
    sec = 0;
    let r = null;
    try { r = await chrome.runtime.sendMessage({ k: 'readDone', sid: R.sid, p: n > 0 ? piece(n) : null }); } catch (e) {}
    saving = false;
    // Saved only once the extension has it. If not, the time stays on the clock.
    if (r && r.ok) { msg = mins(r.m); if (held === 'pause') put({ rp: 0 }); held = 'done'; R = fresh(); } else { sec += n; msg = 'Not saved. Press Save again.'; }
    msgTo = Date.now() + 4000;
    draw();
  }
  rec.onclick = press; save.onclick = done;
  pill.onpointerenter = () => { over = true; }; pill.onpointerleave = () => { over = false; };
  // A press on the clock isn't a click on the page, and the mouse doesn't take the keyboard away from the page.
  pill.onmousedown = e => e.preventDefault();
  for (const t of ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick', 'keydown', 'keyup']) host.addEventListener(t, e => e.stopPropagation());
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
  window.addEventListener('pagehide', () => { flush(); if (held === 'pause' && alive()) put({ rp: { name, at: Date.now() } }); });
  const timer = setInterval(tick, 1000);
  chrome.storage.local.get('rd').then(g => { const r = g.rd; R = r && r.name === name && Date.now() - r.last < GAP ? r : fresh(); return read(); }).catch(() => {});
})();
