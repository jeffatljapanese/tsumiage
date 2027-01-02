// Tsumiage for Netflix: shows Japanese subtitles you can tap, looks words up in the same dictionary as the
// Tsumiage app, saves them for your cards, and counts the time you watch with Japanese audio.
// page.js (in the page) reads Netflix's player; background.js keeps what you save until Tsumiage is open.
// It also runs on Prime Video, Disney+, Hulu and HBO Max. There P (players.js) knows the site, players-page.js is in the page where one is needed,
// and the lines are the ones the site draws, or those of a subtitle file the student added (addfile.js).
(() => {
  if (window.__tsumiageNF) return;
  window.__tsumiageNF = true;

  const P = self.tsPlayer || null, NAME = P ? P.name : 'Netflix';

  // ---------- settings ----------
  const S = { look: true, log: true, furi: true, pause: true, hover: true };
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => ({ error: 'gone' })); } catch (e) { return Promise.resolve({ error: 'gone' }); } };
  chrome.storage.local.get('set').then(g => { Object.assign(S, g.set || {}); V.shown = null; });
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === 'local' && c.set) { Object.assign(S, c.set.newValue || {}); V.shown = null; if (!S.look) closePop(); }
  });

  // ---------- talking to page.js ----------
  let rid = 0;
  const waits = new Map();
  document.addEventListener('tsumiage:reply', e => {
    let m;
    try { m = JSON.parse(e.detail); } catch (x) { return; }
    const w = m && waits.get(m.id);
    if (w) { waits.delete(m.id); w(m); }
  });
  function ask(q, extra, ms = 4000) {
    return new Promise(ok => {
      const id = ++rid;
      waits.set(id, ok);
      setTimeout(() => { if (waits.delete(id)) ok({ error: 'timeout' }); }, ms);
      document.dispatchEvent(new CustomEvent('tsumiage:ask', { detail: JSON.stringify(Object.assign({ id, q }, extra || {})) }));
    });
  }

  // Pause and play. Netflix and Disney+ want it through their own player.
  async function go(q) {
    if (!P) return ask(q);
    const r = P.page ? await ask(q, null, 500) : null, v = video();
    if (!(r && r.ok) && v) try { await v[q](); } catch (e) {}
  }

  // ---------- subtitle files (TTML / IMSC, the format Netflix sends) ----------
  const JA = /[぀-ヿ㐀-鿿豈-﫿々〆ヶー]/;
  const JP = '぀-ヿ㐀-鿿豈-﫿々〆ヶー、。！？「」『』…・（）';
  const tight = s => s.replace(new RegExp('([' + JP + '])\\s+(?=[' + JP + '])', 'g'), '$1');
  function parseTTML(text) {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) return [];
    const tt = doc.documentElement;
    const A = (el, name) => { for (const a of el.attributes) if (a.localName === name) return a.value; return null; };
    let fr = +A(tt, 'frameRate') || 30;
    const fm = A(tt, 'frameRateMultiplier');
    if (fm) { const [a, b] = fm.trim().split(/\s+/).map(Number); if (a && b) fr = fr * a / b; }
    const tick = +A(tt, 'tickRate') || (A(tt, 'frameRate') ? fr * (+A(tt, 'subFrameRate') || 1) : 1);
    const tm = s => {
      if (!s) return null;
      s = s.trim();
      let m = s.match(/^([\d.]+)(h|ms|m|s|f|t)$/);
      if (m) { const v = +m[1]; return { h: v * 3600, m: v * 60, s: v, ms: v / 1000, f: v / fr, t: v / tick }[m[2]]; }
      m = s.match(/^(\d+):(\d\d):(\d\d)(\.\d+)?$/);
      if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +m[4] : 0);
      m = s.match(/^(\d+):(\d\d):(\d\d):(\d+)(\.\d+)?$/);
      if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / fr;
      return null;
    };
    const styles = {};
    for (const s of doc.getElementsByTagNameNS('*', 'style')) { const id = A(s, 'id'); if (id) styles[id] = s; }
    // A style value set on the element itself or on a style it refers to (styles can refer to other styles).
    const sty = (el, name, depth = 0) => {
      const v = A(el, name);
      if (v != null) return v;
      const ref = depth < 8 && A(el, 'style');
      if (ref) for (const id of ref.trim().split(/\s+/)) { const s = styles[id]; const x = s && sty(s, name, depth + 1); if (x != null) return x; }
      return null;
    };
    const rubyOf = el => sty(el, 'ruby');
    function walk(el, lines) {
      for (const n of el.childNodes) {
        const line = lines[lines.length - 1];
        if (n.nodeType === 3) { if (n.nodeValue) line.push({ b: n.nodeValue.replace(/\s+/g, ' ') }); continue; }
        if (n.nodeType !== 1) continue;
        const ln = n.localName;
        if (ln === 'br') { lines.push([]); continue; }
        const ru = ln === 'span' ? rubyOf(n) : null;
        if (ru === 'container') {
          let b = '', r = '';
          for (const d of n.getElementsByTagNameNS('*', 'span')) {
            const k = rubyOf(d);
            if (k === 'base') b += d.textContent;
            else if (k === 'text') r += d.textContent;
          }
          if (!b) b = n.textContent.replace(r, '');
          line.push({ b: b.replace(/\s+/g, ''), r: r.replace(/\s+/g, '') });
        } else if (ru === 'text') {
          const last = line[line.length - 1];
          if (last) last.r = (last.r || '') + n.textContent.replace(/\s+/g, '');
        } else if (ru === 'delimiter') {
          continue;
        } else walk(n, lines);
      }
    }
    const cues = [];
    for (const p of doc.getElementsByTagNameNS('*', 'p')) {
      let off = 0;
      for (let a = p.parentElement; a && a !== tt; a = a.parentElement) { const x = tm(A(a, 'begin')); if (x != null) off += x; }
      const b = tm(A(p, 'begin')), d = tm(A(p, 'dur'));
      let e = tm(A(p, 'end'));
      if (b == null) continue;
      if (e == null && d != null) e = b + d;
      if (e == null || e <= b) continue;
      const raw = [[]];
      walk(p, raw);
      const lines = raw.map(l => {
        const out = [];
        for (const s of l) {
          const prev = out[out.length - 1];
          if (!s.r && prev && !prev.r) prev.b += s.b; else out.push(Object.assign({}, s));
        }
        out.forEach(s => { if (!s.r) s.b = tight(s.b); });
        if (out.length) { out[0].b = out[0].b.replace(/^\s+/, ''); const z = out[out.length - 1]; z.b = z.b.replace(/\s+$/, ''); }
        return out.filter(s => s.b);
      }).filter(l => l.length);
      const plain = lines.map(l => l.map(s => s.b).join('')).join('\n');
      if (plain.trim()) cues.push({ b: b + off, e: e + off, lines, plain });
    }
    cues.sort((x, y) => x.b - y.b);
    return cues;
  }

  // When Netflix's player can't be read, mirror the subtitles Netflix draws on screen instead.
  // Small text in the same box is furigana, so it's left out.
  function domCue() {
    const box = document.querySelector('.player-timedtext');
    if (!box) return null;
    const spans = [...box.querySelectorAll('span')].filter(s => !s.querySelector('span') && s.textContent.trim());
    if (!spans.length) return null;
    const size = s => parseFloat(getComputedStyle(s).fontSize) || 0;
    const big = Math.max(...spans.map(size));
    const small = new Set(spans.filter(s => size(s) < big * 0.62));
    const lines = [];
    for (const c of (box.querySelectorAll('.player-timedtext-text-container').length ? box.querySelectorAll('.player-timedtext-text-container') : [box])) {
      let cur = '';
      const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      while (w.nextNode()) {
        const n = w.currentNode;
        if (n.nodeType === 1) { if (n.localName === 'br') { lines.push(cur); cur = ''; } continue; }
        if (small.has(n.parentElement) || n.parentElement.closest('rt,rp')) continue;
        cur += n.nodeValue;
      }
      lines.push(cur);
    }
    const ls = lines.map(l => tight(l.replace(/\s+/g, ' ').trim())).filter(Boolean);
    if (!ls.length) return null;
    const plain = ls.join('\n');
    return JA.test(plain) ? { lines: ls.map(l => [{ b: l }]), plain, dom: true } : null;
  }

  // ---------- state ----------
  const V = {
    key: '', mode: 'off', cues: [], offset: 0, title: '', ep: '', audio: '', act: [], shown: null,
    ja: false, en: [], drawn: '', cue: null, sec: 0, total: 0, words: 0, wePaused: false, note: '', noteT: 0, moveT: 0, topT: 0, top: false, apiMiss: 0
  };
  const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const onWatch = () => P ? P.on() : /^\/watch\//.test(location.pathname);
  const video = () => P ? P.video() : document.querySelector('video');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const note = t => { V.note = t; V.noteT = Date.now(); pillDraw(); };

  // ---------- overlay ----------
  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.box{position:fixed;left:50%;transform:translateX(-50%);bottom:var(--lift,9vh);max-width:min(92vw,1400px);text-align:center;pointer-events:auto;
  font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","Meiryo",sans-serif;font-weight:600;
  font-size:clamp(20px,3.1vw,46px);line-height:1.5;color:#fff;transition:bottom .2s;
  text-shadow:0 0 3px #000,0 0 3px #000,0 2px 4px #000,0 0 1px #000}
.box[hidden],.pill[hidden]{display:none}
.ln{white-space:pre-wrap}
.cue+.cue{margin-top:.25em}
.c{cursor:pointer;border-radius:.12em}
.c:hover{background:rgba(255,255,255,.18)}
.c.hl{background:rgba(157,178,255,.35)}
rt{font-size:.48em;font-weight:500;opacity:.92}
.en{position:absolute;left:0;right:0;top:100%;pointer-events:none;font-family:system-ui,sans-serif;font-size:.56em;font-weight:500;line-height:1.35;padding-top:.3em}
.en[hidden]{display:none}
.en span{display:inline-block;pointer-events:auto;cursor:default;padding:0 .4em;color:transparent;text-shadow:0 0 .4em rgba(255,255,255,.85)}
.en span:hover{color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 2px 4px #000}
.pill{position:fixed;top:14px;left:50%;transform:translateX(-50%);pointer-events:none;font:500 13px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;
  color:#f3f0ea;background:rgba(20,20,28,.78);padding:6px 12px;border-radius:999px;transition:opacity .4s}
.pill b{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;margin-right:6px;color:#f7c873}
.pill.on{display:flex;align-items:center;gap:8px;max-width:92vw;padding:6px 14px 6px 12px;pointer-events:auto;user-select:none;background:rgba(20,20,28,.9)}
.pill.on[hidden],.pill [hidden]{display:none}
.pill.on b{margin:0}
.pill .lab{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill button{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;gap:8px;min-height:34px;padding:0 12px;border-radius:999px;cursor:pointer;font-weight:600;white-space:nowrap}
.pill button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.pill .rec{border:2px solid #e5484d}.rec i{width:9px;height:9px;border-radius:50%;background:#e5484d}
.rec u{all:unset;font-weight:400;font-size:12px;opacity:.85;border-left:1px solid currentColor;padding-left:8px}
.pill .rec.off{border-color:#8a8794}.rec.off i{background:#8a8794}
.pill .save{background:#f7c873;color:#1b1b26}
.pill .sbo{background:rgba(255,255,255,.13)}.pill .sbo:hover{background:rgba(255,255,255,.24)}.pill .sbo[aria-expanded]::after{content:'▾';opacity:.7}
.c[data-k=nc]{color:#c8a2ff}.c[data-k=new]{color:#7fb6ff}.c[data-k=lrn]{color:#f6b24f}.c[data-k=due]{color:#ff8a80}
`;
  const host = document.createElement('div');
  host.id = 'tsumiage-nf';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${CSS}</style><div class="box" hidden lang="ja"></div><div class="pill" role="group" aria-label="Tsumiage listening time" hidden><b>積</b><button type="button" class="rec"><i></i><span class="t"></span><u></u></button><button type="button" class="save">Save</button><span class="lab" role="status"></span></div>`;
  const box = root.querySelector('.box'), pill = root.querySelector('.pill');
  // The line in English, under the Japanese, which stays where it is. It's blurred until the mouse is over it.
  // The blur is a shadow of the letters, not a CSS filter: a filter over protected video can make the picture flash on some computers.
  const en = document.createElement('div');
  en.className = 'en'; en.lang = 'en'; en.hidden = true;
  const hide = document.createElement('style');
  hide.textContent = '.player-timedtext{opacity:0!important}';
  function place() {
    const p = P ? P.home() : document.fullscreenElement || document.body;
    if (p && host.parentNode !== p) p.append(host);
  }
  document.addEventListener('fullscreenchange', place);
  // The app's reader popup, in a frame (pop-host.js). Opening it pauses the video, and closing it plays on.
  const pop = tsPop({
    root, onWord: marked, onClose: () => shut(true), onColors: paint,
    onNone(err) { shut(true); if (err) note("The dictionary couldn't load. Check your connection."); },
    onAdd() { V.words++; pillDraw(); }
  });
  // Keep taps on the subtitles and the popup from also pausing or playing the video.
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'contextmenu'])
    for (const el of [box, pop.el, pill]) el.addEventListener(t, e => e.stopPropagation());
  // A subtitle file the student adds, on the other players.
  const F = P && tsFile({ root, can: onWatch, now: () => { const v = video(); return v ? v.currentTime + V.offset : 0; }, note, draw: () => pillDraw(), changed() { V.shown = null; cols.clear(); tick(); } });
  if (F) pill.querySelector('.save').after(F.btn);
  if (F) for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend']) F.el.addEventListener(t, e => e.stopPropagation());

  function setHide(on) {
    if (P) return P.hide(on);
    if (on && !hide.isConnected) (document.head || document.documentElement).append(hide);
    if (!on && hide.isConnected) hide.remove();
  }

  function draw(act) {
    const k = act.map(c => c.plain).join('\u0001') + '|' + S.furi;
    if (k === V.shown) return;
    V.shown = k;
    V.act = act;
    if (!act.length) { box.hidden = true; box.innerHTML = ''; return; }
    const seen = new Set();
    box.innerHTML = act.map((c, ci) => {
      if (seen.has(c.plain)) return '';
      seen.add(c.plain);
      let i = 0;
      const ch = s => [...s].map(x => { const h = x === '\n' ? x : `<span class="c" data-c="${ci}" data-i="${i}">${esc(x)}</span>`; i += x.length; return h; }).join('');
      return `<div class="cue">` + c.lines.map((l, li) => {
        const html = l.map(s => s.r && S.furi ? `<ruby>${ch(s.b)}<rt>${esc(s.r)}</rt></ruby>` : ch(s.b)).join('');
        if (li < c.lines.length - 1) i += 1;
        return `<div class="ln">${html}</div>`;
      }).join('') + `</div>`;
    }).join('');
    box.append(en);
    enDraw();
    box.hidden = false;
    color();
    if (video() && !video().paused) pop.met(act.map(c => want(c).id));
  }

  // ---------- word colors ----------
  // A line's words by where they stand in the student's cards. The next lines are asked for ahead, so the colors are there when a line shows.
  const cols = new Map();
  let cid = 0;
  const segOf = c => { const out = []; c.lines.forEach((l, li) => { if (li) out.push(['\n']); l.forEach(s => out.push(s.r ? [s.b, s.r] : [s.b])); }); return out; };
  const srcOf = () => V.title ? V.title + (V.ep ? ' ' + V.ep : '') : NAME;
  function want(c) {
    let x = cols.get(c.plain);
    if (!x) {
      cols.set(c.plain, x = { id: ++cid, list: [] });
      pop.mark(x.id, segOf(c), srcOf());
      if (cols.size > 60) { const [k, o] = cols.entries().next().value; cols.delete(k); pop.drop([o.id]); }
    }
    return x;
  }
  function paint(id, list) { for (const x of cols.values()) if (x.id === id) x.list = list; color(); }
  function color() {
    V.act.forEach((c, ci) => {
      const by = new Map();
      for (const [i, len, k] of want(c).list) for (let j = i; j < i + len; j++) by.set(j, k);
      root.querySelectorAll(`.c[data-c="${ci}"]`).forEach(s => { const k = by.get(+s.dataset.i); if (k) s.dataset.k = k; else delete s.dataset.k; });
    });
  }

  // ---------- the line in English ----------
  // Netflix's own English subtitles, fetched once for each video.
  const EN = { movie: '', cues: [] };
  const movieOf = () => P ? V.key : V.key.split('|')[0];
  // The English lines that share enough time with the Japanese ones. The two are never cut in exactly the same places.
  function enOf(act) {
    const v = video(), t = (v ? v.currentTime : 0) + V.offset, timed = act.filter(c => c.b != null);
    const b = timed.length ? Math.min(...timed.map(c => c.b)) : t, e = timed.length ? Math.max(...timed.map(c => c.e)) : t;
    const by = c => Math.min(c.e, e) - Math.max(c.b, b);
    let l = EN.cues.filter(c => by(c) >= Math.min(.5, (c.e - c.b) / 2, (e - b) / 2));
    if (!l.length) l = EN.cues.filter(c => by(c) > (timed.length ? 0 : -1)).sort((x, y) => by(y) - by(x)).slice(0, 1);
    return [...new Set(l.flatMap(c => c.plain.split('\n')))];
  }
  function enDraw() {
    const l = !V.act.length ? [] : F && F.cues.length ? V.en : EN.cues.length && EN.movie === movieOf() ? enOf(V.act) : [];
    en.innerHTML = l.length ? `<span>${l.map(esc).join('<br>')}</span>` : '';
    en.hidden = !l.length;
  }
  // Captions also describe sounds in brackets. Only what's said is kept.
  const said = l => l.map(x => x.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()).filter(x => /[^\s\-–:]/.test(x));
  const enCues = text => (text ? parseTTML(text) : []).map(c => ({ b: c.b, e: c.e, plain: said(c.plain.split('\n')).join('\n') })).filter(c => c.plain);
  async function enLoad() {
    const movie = EN.movie = movieOf();
    EN.cues = [];
    const r = await ask('en', null, 20000);
    let text = r.text;
    if (!text && r.url) { const b = await bg({ k: 'fetchSub', url: r.url }); text = b && b.text; }
    if (movie !== movieOf()) return;
    EN.cues = enCues(text);
    if (EN.cues.length) enDraw(); else note(r.error === 'no-url' ? "Netflix didn't give the English subtitles for this one." : "The English subtitles didn't load.");
  }

  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), z = n => String(n).padStart(2, '0'); return (h ? h + ':' + z(m) : m) + ':' + z(s % 60); };
  const lab = root.querySelector('.lab');
  function pillDraw() {
    const now = Date.now(), some = V.total > 0 || !!held;
    const noteOn = V.note && now - V.noteT < 7000;
    const counting = P ? some && !!(N.ans[nKey()] || {}).ja : S.log && some;
    // It shows with the mouse near the top of the screen, and stays while the mouse is on it or what it opened is open.
    const near = now - V.topT < (V.top ? 3000 : 500) || onPill || !!F && F.open || !!root.activeElement && pill.contains(root.activeElement);
    // Subtitles & timing is there for a file, and Add subtitles while the site's own Japanese isn't on. With no lines at all, Add subtitles comes by
    // itself with any move of the mouse and while the video is paused, or nobody would find it.
    const file = !!F && S.look && onWatch() && (F.cues.length > 0 || !V.ja), v = file && !F.cues.length && video();
    const alone = !!v && !near && (now - V.moveT < 3000 || v.paused);
    const show = noteOn || (onWatch() && (near && (counting || V.words || file) || alone));
    if (F) F.draw(file);
    pill.hidden = !show;
    if (!show) { onPill = false; return; }
    const btns = !noteOn && !alone && counting, words = V.words ? V.words + (V.words === 1 ? ' word' : ' words') : '';
    pill.classList.toggle('on', btns || file);
    const rec = root.querySelector('.rec'), t = noteOn ? V.note : alone ? '' : (counting ? [V.title, words] : [words]).filter(Boolean).join(' · ');
    rec.hidden = !btns; root.querySelector('.save').hidden = !btns || held === 'done' || !V.sid;
    if (lab.textContent !== t) lab.textContent = t;
    lab.hidden = !t;
    if (!btns) return;
    if (held === 'pause') heldAt = now;
    rec.classList.toggle('off', !!held);
    rec.querySelector('.t').textContent = (held === 'pause' ? 'Paused ' : 'Listening ') + clock(V.total);
    rec.querySelector('u').textContent = held === 'pause' ? 'Resume' : held ? 'Start' : 'Pause';
    // The words say it's the clock, since the player has a pause of its own.
    rec.title = (held === 'pause' ? 'Resume' : held ? 'Start' : 'Pause') + ' the clock, not the video';
  }

  // ---------- Pause and Save on the clock ----------
  // The same two as on the reading clock (read.js), for the time and not the video. Pause holds on this site until Resume: with the next episode too, and
  // in its other tabs. The clock doesn't stay over the video meanwhile, it shows with the mouse as before. Save ends the sitting, and this video counts
  // again only after Start. The next video counts by itself.
  const GAP = 30 * 60e3, put = o => { try { chrome.storage.local.set(o).catch(() => {}); } catch (e) {} };
  let held = '', heldAt = 0, heldKey = '', saving = false, onPill = false;
  const vpRead = () => chrome.storage.local.get('vp').then(g => {
    const p = g.vp && g.vp.name === NAME;
    if (p && !held && Date.now() - g.vp.at < GAP) { flush(); held = 'pause'; heldAt = Date.now(); } else if (!p && held === 'pause') { held = ''; V.sLast = Date.now(); }
    pillDraw();
  }).catch(() => {});
  function press() {
    if (saving || !alive()) return;
    V.moveT = V.topT = heldAt = Date.now();
    if (held) { if (held === 'pause') { put({ vp: 0 }); V.sLast = Date.now(); } held = ''; } else { flush(); held = 'pause'; put({ vp: { name: NAME, at: Date.now() } }); }
    pillDraw();
  }
  async function done() {
    if (saving || !V.sid || !alive()) return;
    saving = true;
    const n = V.sec, sid = V.sid, k = V.key;
    V.sec = 0;
    const r = await bg({ k: 'readDone', video: 1, sid, p: n > 0 ? piece(n) : null });
    saving = false;
    // Saved only once the extension has it. If not, the time stays on the clock.
    if (!r || !r.ok) { if (V.sid === sid) V.sec += n; return note('Not saved. Press Save again.'); }
    if (held === 'pause') put({ vp: 0 });
    if (k === V.key) { held = 'done'; heldAt = Date.now(); heldKey = vidOf(k); } else held = '';
    if (V.sid === sid) { V.sid = ''; V.total = 0; V.sec = 0; }
    note(r.say);
  }
  // A video starts. Save was for the one before it, and a pause nobody has seen for 30 minutes is over, so no time is lost by forgetting it.
  const vidOf = k => P ? k : k.split('|')[0];
  function nextVideo(k) {
    if (!held || (Date.now() - heldAt <= GAP && (held === 'pause' || k === heldKey))) return;
    if (held === 'pause') put({ vp: 0 });
    held = '';
  }
  root.querySelector('.rec').onclick = press; root.querySelector('.save').onclick = done;
  pill.addEventListener('pointerenter', () => { onPill = true; }); pill.addEventListener('pointerleave', () => { onPill = false; });
  // The mouse leaves the keyboard to the player, and a key on the buttons isn't one for the player.
  pill.addEventListener('mousedown', e => e.preventDefault());
  for (const t of ['keydown', 'keyup']) pill.addEventListener(t, e => e.stopPropagation());
  try { chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.vp) vpRead(); }); } catch (e) {}

  // ---------- lookups ----------
  const sentenceOf = c => tight(c.plain.replace(/\n+/g, ' ')).slice(0, 200);
  let at = 0;
  const plainHl = () => root.querySelectorAll('.c.hl').forEach(x => x.classList.remove('hl'));
  function look(span, paused) {
    const cue = V.act[+span.dataset.c];
    if (!cue) return;
    const i = +span.dataset.i;
    if (!JA.test(cue.plain[i] || '')) return;
    plainHl();
    at = +span.dataset.c;
    // Pointing at the line paused it already: from here on it's the popup that holds it.
    if (paused && hov) { V.wePaused = true; hov = false; }
    if (paused && S.pause) {
      const v = video();
      if (v && !v.paused) { V.wePaused = true; go('pause'); }
    }
    // Clear of all the lines: above them, or wherever there's more room, as over the app's own subtitles.
    const b = box.getBoundingClientRect(), low = Math.max(b.bottom, en.hidden ? 0 : en.getBoundingClientRect().bottom), x = span.getBoundingClientRect().left;
    pop.look(segOf(cue), i, srcOf(), { x, y: b.top, avoid: { left: b.left, right: b.right, top: b.top, bottom: low, width: b.width, x } }, sentenceOf(cue));
    pillDraw();
  }
  function marked(i, len) { plainHl(); root.querySelectorAll(`.c[data-c="${at}"]`).forEach(x => { const k = +x.dataset.i; if (k >= i && k < i + len) x.classList.add('hl'); }); }
  function shut(resume) {
    plainHl();
    if (resume !== false && V.wePaused) { const v = video(); if (v && v.paused) go('play'); }
    V.wePaused = false;
  }
  function closePop(resume) { pop.close(); shut(resume); }

  box.addEventListener('click', e => {
    if (e.button !== 0) return;
    const sp = e.target.closest('.c');
    if (sp) look(sp, true);
  });
  // On a computer, holding Shift while pointing looks words up without pausing.
  let hovT = 0;
  box.addEventListener('mousemove', e => {
    if (!e.shiftKey) return;
    const now = Date.now();
    if (now - hovT < 120) return;
    hovT = now;
    const sp = e.target.closest('.c');
    if (sp) look(sp, false);
  });
  // Pointing at the lines, the Japanese or the English, pauses, and moving off them plays on, as in the app's players (Pause while I point at the
  // subtitles). Only a mouse that stops there counts, not one on its way to the player's buttons, or a line that comes up under a mouse at rest.
  let hov = false, hovIn = false, hovWas = false, hovW = 0;
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!hovIn) { hovIn = true; clearTimeout(hovW); }
    if (!V.moved || hovWas || e.shiftKey || !S.hover || pop.busy) return;
    hovWas = true;
    hovW = setTimeout(() => { const v = video(); if (hovIn && !pop.busy && v && !v.paused) { hov = true; go('pause'); } }, 150);
  });
  box.addEventListener('pointerleave', () => {
    hovIn = hovWas = false;
    clearTimeout(hovW);
    if (hov) hovW = setTimeout(() => { if (hov && !hovIn && !pop.busy) { hov = false; go('play'); } }, 250);
  });
  document.addEventListener('play', e => { if (e.target.localName === 'video') hov = false; }, true);
  // With the popup open, a tap anywhere else only closes it (and plays the video again if the tap paused it).
  let swallow = false;
  const inside = e => e.composedPath().includes(host);
  for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    window.addEventListener(t, e => {
      if (t === 'pointerdown') swallow = pop.busy && !inside(e);
      if (!swallow) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (t === 'click') { swallow = false; closePop(true); }
    }, true);
  }
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && pop.busy) { e.stopImmediatePropagation(); e.preventDefault(); closePop(true); }
  }, true);
  // over: the mouse rests on the subtitles, also in the pause between two lines.
  let over = false;
  // On window and before the page: some players keep the mouse's moves to themselves.
  for (const t of ['pointermove', 'mousemove']) window.addEventListener(t, e => {
    const was = V.top;
    V.moveT = Date.now(); over = e.target === host;
    V.moved = e.clientX !== V.x || e.clientY !== V.y; V.x = e.clientX; V.y = e.clientY;
    V.top = e.clientY < 100;
    if (V.top) V.topT = V.moveT;
    if (V.top !== was || V.top && pill.hidden) pillDraw();
  }, true);
  document.addEventListener('play', e => { if (e.target.localName === 'video' && pop.busy && !V.wePaused) closePop(false); }, true);

  // ---------- following the video ----------
  async function loadTrack(info, key) {
    const sub = info.sub;
    V.cues = [];
    if (!sub || sub.none || !/^ja\b/.test(sub.lang)) { V.mode = 'off'; return; }
    if (sub.image) {
      V.mode = 'off';
      note("These Japanese subtitles are pictures, so they can't be tapped.");
      return;
    }
    V.mode = 'loading';
    const r = await ask('sub', { track: sub.id }, 15000);
    if (V.key !== key) return;
    let text = r.text;
    if (!text && r.url) { const b = await bg({ k: 'fetchSub', url: r.url }); text = b && b.text; }
    if (V.key !== key) return;
    const cues = text ? parseTTML(text) : [];
    if (cues.length) { V.cues = cues; V.mode = 'ttml'; }
    else V.mode = 'dom';
  }

  // ---------- the other players ----------
  // The site's own Japanese is on when the lines it draws have Japanese in them. ja stays on through a line like "OK!" and goes off with a line
  // in another language, which means the student picked other subtitles.
  const KANA = /[ぁ-ゖァ-ヺ]/, other = l => /[A-Za-zÀ-ɏ]{2,}[^A-Za-zÀ-ɏ]+[A-Za-zÀ-ɏ]{2,}/.test(l.join(' '));
  async function pollP() {
    if (!P.on()) { if (V.key) { flush(); reset(''); F.load(''); pillDraw(); } return; }
    place();
    const info = P.page ? await ask('info', null, 1000) : {}, v = video();
    // Disney+'s video element has a time of its own, so the lines go by the player's.
    if (info.ms != null && v) V.offset = info.ms / 1000 - v.currentTime;
    X.vids = info.vids || X.vids;
    // Players take their title off the screen with their buttons, so the last one seen stays until there's another one or another video.
    let s = P.show();
    if (info.show && info.show.title) s = Object.assign({ sure: true }, info.show);
    if (P.id === 'pv' && !s.title) { if (V.key) return; if (++X.wait < 6) return; s = Object.assign({ sure: true }, X.vids[0]); }
    X.wait = 0;
    const key = P.key(s.title, s.ep || '');
    if (key !== V.key) { flush(); if (key) nextVideo(key); reset(key); }
    if (s.title && (s.sure || !V.title)) { V.title = s.title; V.ep = P.epOf(s.ep || ''); }
    F.load(key);
  }
  function reset(key) {
    Object.assign(V, { key, ja: false, no: 0, cue: null, en: [], drawn: '', words: 0, shown: null, title: '', ep: '' });
    if (P.id !== 'dp') V.offset = 0;
    Object.assign(X, { ja: [], en: [], id: '', busy: false, tries: 0 });
    EN.cues = []; EN.movie = key;
  }
  // Prime Video's own files for the video, for the line in English. Which of the loaded videos is the one playing is known by its lines.
  const X = { wait: 0, vids: [], ja: [], en: [], id: '', busy: false, tries: 0, read: new Map() };
  const flat = s => s.replace(/[\s\u200b]+/g, '');
  async function cuesOf(t) {
    if (!t) return [];
    if (!X.read.has(t.url)) { X.read.set(t.url, ask('file', { url: t.url }, 15000).then(r => r.text ? (/^en/.test(t.lang) ? enCues(r.text) : parseTTML(r.text)) : [])); if (X.read.size > 12) X.read.delete(X.read.keys().next().value); }
    return X.read.get(t.url);
  }
  async function whose(plain) {
    if (X.busy || X.id || X.tries >= 6) return;
    X.busy = true;
    const key = V.key;
    for (const c of X.vids) {
      const own = c.tracks.filter(t => /^ja/.test(t.lang)), en = c.tracks.filter(t => /^en/.test(t.lang));
      for (const t of own) {
        const l = await cuesOf(t);
        if (key !== V.key) return;
        if (!l.some(x => flat(x.plain) === flat(plain))) continue;
        const e = await cuesOf(en.find(x => !x.cc) || en[0]);
        if (key !== V.key) return;
        Object.assign(X, { id: c.id, ja: l, en: e, busy: false });
        EN.cues = e; EN.movie = key; V.shown = null;
        return;
      }
    }
    X.busy = false; X.tries++;
  }
  // The same line in the file, so the English goes by the file's own times. The one nearest to where the video is, if it's said more than once.
  function timed(c, v) {
    const same = X.ja.filter(x => flat(x.plain) === flat(c.plain)), t = v.currentTime + V.offset;
    if (!same.length) return c;
    const f = same.reduce((a, b) => Math.abs(b.b - t) < Math.abs(a.b - t) ? b : a);
    return Object.assign(c, { b: f.b, e: f.e });
  }
  function actP(v) {
    const l = P.drawn();
    if (F.cues.length) {
      const t = v.currentTime + V.offset - F.d, en = l && !JA.test(l.join('')) ? said(l) : [];
      for (const c of F.cues) if (c.b > t) { if (c.b < t + 12) want(c); else break; }
      if (en.join() !== V.en.join()) { V.en = en; enDraw(); }
      return F.cues.filter(c => c.b <= t && t < c.e);
    }
    if (!l) { V.drawn = ''; return []; }
    const lines = l.map(tight), plain = lines.join('\n'), fresh = plain !== V.drawn;
    // Chinese has no kana. A few lines in a row without any are another language too.
    if (KANA.test(plain)) { V.ja = true; V.no = 0; }
    else if (fresh && (other(l) || ++V.no > 4)) V.ja = false;
    V.drawn = plain;
    if (!V.ja) return [];
    if (fresh || !V.cue || V.cue.plain !== plain) {
      V.cue = { lines: lines.map(x => [{ b: x }]), plain };
      if (X.id) timed(V.cue, v); else if (X.vids.length) whose(plain);
    } else if (X.id && V.cue.b == null) timed(V.cue, v);
    return [V.cue];
  }

  async function poll() {
    if (!alive()) return stop();
    if (P) return pollP();
    if (!onWatch()) { if (V.key) { flush(); V.key = ''; V.mode = 'off'; V.words = 0; } return; }
    place();
    const info = await ask('info');
    if (!info.ok) {
      // Netflix's player isn't ready yet, or it changed in a way this extension doesn't know. Fall back to what's on screen.
      if (++V.apiMiss > 8 && V.mode !== 'dom') { V.mode = 'dom'; V.key = 'dom'; }
      return;
    }
    V.apiMiss = 0;
    if (Number.isFinite(info.offset) && Math.abs(info.offset) < 86400) V.offset = info.offset;
    V.audio = info.audio || '';
    const key = info.movie + '|' + (info.sub ? info.sub.id : '');
    if (info.movie !== (V.key || '').split('|')[0]) { flush(); nextVideo(String(info.movie)); V.words = 0; }
    V.title = info.title || V.title;
    V.ep = info.ep || '';
    if (key !== V.key) { V.key = key; V.shown = null; loadTrack(info, key); }
    else if (info.en && S.look && EN.movie !== movieOf() && (V.mode === 'ttml' || V.mode === 'dom')) enLoad();
  }

  function tick() {
    if (!alive()) return stop();
    const v = video();
    let act = [];
    if (P) { if (V.key && S.look && v) act = actP(v); }
    else if (onWatch() && S.look && v) {
      if (V.mode === 'ttml') {
        const t = v.currentTime + V.offset;
        act = V.cues.filter(c => c.b <= t && t < c.e);
        for (const c of V.cues) if (c.b > t) { if (c.b < t + 12) want(c); else break; }
      } else if (V.mode === 'dom') {
        const c = domCue();
        if (c) act = [c];
      }
    }
    const ours = P ? !!(V.key && S.look && (F.cues.length || V.ja)) : onWatch() && S.look && (V.mode === 'ttml' || (V.mode === 'dom' && act.length));
    setHide(ours);
    if (pop.busy && !act.length && v && v.paused) return;
    draw(ours ? act : []);
    if (!ours && pop.busy) closePop(false);
    const lift = Date.now() - V.moveT < 2500 || (v && v.paused);
    // Higher when there's English, so it has room under the line. Held while the mouse is over either, so the line doesn't slip away from it.
    const up = EN.cues.length || (V.en || []).length ? 4 : 0;
    box.style.setProperty('--lift', (lift || over ? 17 : 9) + up + 'vh');
    pillDraw();
  }

  // ---------- watch time ----------
  // Counts seconds while the video plays in a visible tab with Japanese audio (or, if the audio language
  // can't be read, with Japanese subtitles on). Saved every 30 seconds and when you leave.
  // The other players don't say which language is playing, so it goes by the student's answer for the show. They're asked once, when Japanese lines
  // are on, and can say so from the toolbar menu at any time. If they turned counting on for the whole site, watch.js counts it.
  const N = { ans: {}, sites: [], tm: 0 };
  const nRead = () => chrome.storage.local.get(['ans', 'sites', 'tm']).then(g => { N.ans = g.ans || {}; N.sites = g.sites || []; N.tm = +g.tm || 0; }).catch(() => {});
  const nKey = () => NAME + '|' + V.title;
  function countingP() {
    const v = video();
    if (!onWatch() || !V.title || !v || v.paused || v.ended || v.readyState < 3 || v.muted || document.hidden) return false;
    if (N.sites.some(x => x.host === location.hostname) || (N.tm && Date.now() - N.tm < 6 * 3600e3)) return false;
    const a = N.ans[nKey()];
    return a ? !!a.ja : V.ja || F.cues.length > 0;
  }
  if (P) {
    nRead();
    chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && (c.ans || c.sites || c.tm)) nRead(); });
    chrome.runtime.onMessage.addListener((m, s, send) => {
      if (m && m.k === 'ask' && m.key) tsAsk(Object.assign({}, m, { home: P.home() }));
      if (m && m.k === 'show') send(onWatch() && V.title ? { key: nKey(), name: V.title } : null);
    });
  }
  function counting() {
    if (P) return countingP();
    const v = video();
    if (!S.log || !onWatch() || !v || v.paused || v.ended || v.readyState < 3 || document.hidden) return false;
    if (V.audio) return /^ja\b/.test(V.audio);
    return V.mode === 'ttml' || V.mode === 'dom';
  }
  // Each stretch on one show is a session; a break over 30 minutes, or another show, starts a new one.
  function piece(sec) {
    const t = P ? V.sT : V.title || NAME, a = P && N.ans[NAME + '|' + t];
    return { sid: V.sid, d: V.sd, start: V.sStart, end: Date.now(), sec, src: NAME, ch: t, name: t, t, lang: !P || (a && a.ja) ? 'ja' : '' };
  }
  function flush() {
    if (V.sec < 1 || !alive()) return;
    const p = piece(V.sec);
    V.sec = 0;
    bg({ k: 'watch', p });
  }
  function logTick() {
    if (!alive()) return stop();
    if (!held && !saving && counting()) {
      const now = Date.now(), d = dateKey(new Date(now)), t = V.title || NAME;
      // The clock goes on through the next episode of the same show.
      if (V.sT !== t || now - V.sLast > 30 * 60e3) V.total = 0;
      if (!V.sid || V.sT !== t || V.sd !== d || now - V.sLast > 30 * 60e3) { flush(); V.sid = now.toString(36) + Math.random().toString(36).slice(2, 6); V.sT = t; V.sd = d; V.sStart = now - 1000; }
      V.sLast = now; V.sec++; V.total++;
    }
    if (V.sec >= (P && !N.ans[nKey()] ? 5 : 30)) flush();
    pillDraw();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', () => { flush(); if (held === 'pause' && alive()) put({ vp: { name: NAME, at: Date.now() } }); });

  const timers = [setInterval(poll, 1000), setInterval(tick, 100), setInterval(logTick, 1000)];
  function stop() { timers.forEach(clearInterval); setHide(false); host.remove(); if (P) tsAsk(); }
  place();
  vpRead();
  poll();
})();
