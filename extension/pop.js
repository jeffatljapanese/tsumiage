// Tsumiage extension: the reader popup, in a frame of its own over the page (pop.html). It runs the app's own code (core.js) on a copy of the
// student's cards (cards.js), and works out the word colors for the text on the page. The script on the page (pop-host.js) sends it the text and
// puts the frame in its place. The page itself can't see into the frame.
let xPort = null, xCopied = 0, xLooks = 0, xSaid = '';
const xPost = m => { try { if (xPort) xPort.postMessage(m); } catch (e) {} };
const xWide = document.documentElement;

// The app's files (dictionary, recordings) are asked for by their place on its site.
{ const b = document.createElement('base'); b.href = 'https://tsumiage.atljapanese.com/'; document.head.append(b); }

// ---------- the copy of the cards ----------
// Some browsers are set to keep a frame inside another site away from its storage. Then the background worker does it.
let xFar = false;
const xReach = XC.ready().catch(() => {
  xFar = true;
  for (const f of ['load', 'pref', 'put', 'takeBack', 'shadow', 'met']) XC[f] = (...a) => chrome.runtime.sendMessage({ k: 'xc', f, a }).then(r => { if (!r || r.error) throw new Error(r && r.error || 'gone'); return r.v; });
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.copyAt) xLoad().then(srsChanged); });
});
function xPref(p) {
  p = p || {};
  st = p.st || {};
  try { sApplyW(); } catch (e) {}
  xMet.clear(); for (const [id, n] of p.met || []) xMet.set(id, n);
  try { localStorage.setItem(STORE + WV_K, p.voice || 'mix'); } catch (e) {}
  xTheme.set = p.theme || 'auto'; xTheme();
  MN.kw = null;
}
// The theme that's on in the app, by the same rule as there (src/head.html). The two that follow the clock change at 6.
function xTheme() {
  const h = new Date().getHours(), d = h >= 6 && h < 18, c = xTheme.set;
  xWide.dataset.theme = c === 'auto' ? (d ? 'day' : 'night') : c === 'autopaper' ? (d ? 'paper' : 'pnight') : c === 'autoclassic' ? (d ? 'cday' : 'classic') : c;
}
async function xLoad() {
  try {
    await xReach;
    const o = await XC.load();
    SR.cards = new Map(o.cards.map(c => [c.id, c])); SR.revs = new Map(o.revs.map(r => [r.id, r]));
    xCopied = o.copied; xPref(o.pref);
  } catch (e) { xPref(null); }
}
SR.ready = xLoad().then(() => { WC.idx = null; });
if (tabCh) tabCh.onmessage = async e => {
  const { k, a } = e.data || {};
  await SR.ready;
  if (k === 'c') a.forEach(c => { const l = SR.cards.get(c.id); if (!l || !(l.u > c.u)) SR.cards.set(c.id, c); });
  else if (k === 'r') a.forEach(r => SR.revs.set(r.id, r));
  else if (k === 'x') a.forEach(i => SR.revs.delete(i));
  else if (k === 'y') a.forEach(i => SR.cards.delete(i));
  else if (k === 'all') await xLoad();
  else if (k === 'p') { const o = await XC.pref(); xCopied = o.copied; xPref(o.pref); }
  srsChanged();
};
// The shadowing mic. The list on this side changes at once, and the app's the next time it's open.
function xShadow(o) { const on = shToggleW(o); XC.shadow({ w: o.w, r: o.r !== o.w ? o.r : '', m: o.m, seq: o.seq || 0 }, on, st.shd).then(() => tabTell('p', [])).catch(() => {}); return on; }
const xAdd = o => srsAdd(o).then(c => { xPost({ k: 'added' }); return c; });
const xNote = t => shNote(t);

// ---------- text from the page ----------
// seg: [text, reading or nothing] in order. Put back together as text with furigana, so the app's code reads it like a page of a book.
function xPage(seg, i) {
  const blk = document.createElement('p'), all = [];
  let full = '';
  for (const [t, r] of seg) {
    const n = document.createTextNode(t);
    if (r) { const b = document.createElement('ruby'), rt = document.createElement('rt'); rt.textContent = r; b.append(n, rt); blk.append(b); } else blk.append(n);
    for (let k = 0; k < t.length; k++) all.push([n, k]);
    full += t;
  }
  return dCut({ full, all, blk }, i);
}
// The same steps as a tap in the app's readers (dGo in src/lookup.js).
async function xLook(m) {
  const my = ++xLooks, miss = dMiss;
  await SR.ready;
  xSource = m.src || '';
  let p = xPage(m.seg, m.i);
  const w = await dWord(p);
  if (w && w.i !== p.i) p = dCut(p, w.i);
  let res = await dLookup(p.txt).catch(() => null);
  if (my !== xLooks) return;
  if (w && w.no && res && res.len < w.len) res = null;
  if (!res && !(w && w.it && w.it.nm)) { xClear(); return xPost({ k: 'none', n: m.n, err: dMiss !== miss }); }
  if (w && w.it) jnPrinted(p, w);
  res = dPrefer(res, w && !w.no ? w : null);
  xClear();
  dShow(res, { sentence: m.sent || dSentence(p, res.len), src: m.src || '', f: p.txt.slice(0, res.len) });
  xLooked(res);
  xPost({ k: 'word', n: m.n, i: p.i, len: res.len });
  xSize(true);
}

// ---------- the popup, kanji pages, and words opened from them ----------
// They lie on top of each other in the order they were opened, and only the last one shows (pop.css).
function xClear() { dPk.length = 0; [...document.querySelectorAll('.lscrim')].reverse().forEach(s => s._close && s._close()); dClose(); document.body.querySelectorAll('.dlk,.lscrim').forEach(n => n.remove()); xSaid = ''; }
function dictEnd() { xLooks++; xClear(); xPost({ k: 'close' }); }
// A word on a kanji's page. ‹ goes back to the page.
async function dLookFor(w, sheet) {
  const my = ++xLooks, p = xPage([[w]], 0), ww = await dWord(p), res = await dLookup(w).catch(() => null);
  if (my !== xLooks || !res) { if (!res) xNote("The dictionary couldn't load. Check your connection and try again."); return; }
  xOut = () => { dClose(); if (sheet._again) sheet._again(); };
  dShow(dPrefer(res, ww && !ww.no && ww.i === 0 ? ww : null), null);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); dictEnd(); } });
// How tall it would like to be, and its corners and shadow, which the frame around it takes over.
function xSize(now) {
  const el = [...document.querySelectorAll('body>.dlk,body>.lscrim>.lsheet')].pop();
  if (!el) return;
  const s = getComputedStyle(el), b = (parseFloat(s.borderTopWidth) || 0) + (parseFloat(s.borderBottomWidth) || 0);
  const m = { k: 'size', h: Math.ceil(el.scrollHeight + b), scheme: getComputedStyle(xWide).colorScheme || 'normal' };
  const t = JSON.stringify(m);
  if (now || t !== xSaid) { xSaid = t; xPost(m); }
}
new MutationObserver(() => xSize()).observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
addEventListener('resize', () => xSize());

// ---------- word colors ----------
// id: {seg, src, t: [[start, length, JMdict id, word, a piece of a longer name or word]], k: the colors last sent}
const xMarks = new Map();
let xQ = Promise.resolve();
async function xTokens(m) {
  xSource = m.src || '';
  const p = xPage(m.seg, 0), out = [], ruby = m.seg.some(s => s[1]);
  for (const [at, s] of mnSentences(p.full)) {
    let T = await mnTok(s);
    if (ruby) { jnSee(p.all, at, s, T); T = await mnTok(s); }
    for (const [j, [i, len, it]] of T.entries()) { const w = dView(it).w; if (mnClass(it.e, w) !== 'g') out.push([at + i, len, it.e[0], w, mnPiece(s, T, j)]); }
  }
  return out;
}
// Nothing is colored until the cards have come over once: every word would look new.
const xColored = () => !!xCopied && wcOn();
function xSend(id, m) {
  const now = Date.now(), l = !m.t || !xColored() ? [] : m.t.map(([i, len, s, w]) => [i, len, wcKind({ s, w }, now)]).filter(x => x[2]), t = JSON.stringify(l);
  if (t !== m.k) { m.k = t; xPost({ k: 'colors', id, t: l }); }
}
function xRead(id) { xQ = xQ.then(async () => { const m = xMarks.get(id); if (!m || m.t || !xColored()) return; await SR.ready; const miss = dMiss; const t = await xTokens(m); if (dMiss === miss || t.length) m.t = t; if (xMarks.get(id) === m) xSend(id, m); }).catch(() => {}); }
let xCT = 0;
function xChanged() { clearTimeout(xCT); xCT = setTimeout(() => { for (const [id, m] of xMarks) if (m.t) xSend(id, m); else xRead(id); }, 30); }
// Words due later turn due while the page is open.
setInterval(() => { xTheme(); if (xMarks.size) xChanged(); }, 60000);

// ---------- words met and looked up ----------
// As in the app (src/met.js): for each day, the cards from the student's reviews that came up in text they read, and the ones they looked up.
// It goes to the app the next time that's open, and changes no card or review.
const xHad = new Set();
function xKeep(cs, look) {
  const now = Date.now(), d = new Date(now), p2 = n => String(n).padStart(2, '0'), day = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), t = Math.floor(now / 6e4);
  const a = [...new Set(cs.filter(c => c && ['lrn', 'due', 'kn'].includes(wcStat(c))).map(c => day + '|' + c.id))].filter(k => look || !xHad.has(k));
  if (a.length) XC.met(a.map(k => ({ k, m: look ? 0 : t, l: look ? t : 0 }))).then(() => { if (!look) a.forEach(k => xHad.add(k)); }).catch(() => {});
}
function xMetIn(id) {
  const m = xMarks.get(id);
  if (m) xQ = xQ.then(async () => { await SR.ready; if (!xCopied) return; if (!m.t) { const miss = dMiss, t = await xTokens(m); if (dMiss === miss || t.length) m.t = t; } xKeep((m.t || []).filter(x => !x[4]).map(x => wcCard(x[2], x[3]))); }).catch(() => {});
}
// The word the popup opens on.
function xLooked(res) { try { const it = res.items[0]; if (!it || it.nm) return; const v = (it.sn ? dPartV : dView)(it), c = wcCard(v.seq, v.w) || srsFind(v.w, v.r); if (c && !(c.seq && jnIs(it.e) !== c.seq >= JNQ)) xKeep([c], true); } catch (e) {} }

// ---------- the page's script ----------
const xDo = {
  look: xLook,
  close() { xLooks++; xClear(); },
  shape(m) { const el = document.querySelector('body>.dlk:last-of-type'); xWide.classList.toggle('tight', !!m.tight); if (el) { el.classList.toggle('tight', !!m.tight); el.classList.toggle('sheet', !!m.sheet); } },
  mark(m) { xMarks.set(m.id, { seg: m.seg, src: m.src, t: null, k: '[]' }); SR.ready.then(() => xRead(m.id)); },
  met(m) { m.ids.forEach(xMetIn); },
  drop(m) { m.ids.forEach(i => xMarks.delete(i)); }
};
chrome.tabs.getCurrent().then(t => {
  if (!t) return;
  xPort = chrome.tabs.connect(t.id, { name: 'tsumiage-pop:' + location.hash.slice(1), frameId: 0 });
  xPort.onMessage.addListener(m => { if (m && Object.hasOwn(xDo, m.k)) Promise.resolve(xDo[m.k](m)).catch(() => { if (m.k === 'look') xPost({ k: 'none', n: m.n, err: true }); }); });
  xPort.onDisconnect.addListener(() => { xPort = null; });
}).catch(() => {});

// The app's typeface, brought in after the rest so the popup never waits for it.
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Shippori+Mincho:wght@600;800&display=swap'; document.head.append(l); }
