// Tsumiage extension: tap lookups on the websites in the app's Immersion tab (listed in manifest.json, on from the
// start) and on any site the student turns on from the toolbar button.
// A tap on Japanese text opens the app's reader popup (pop-host.js, pop.html), and words are colored by where they stand in the student's cards.
// Furigana (ruby text) is skipped, so a tap on 漢字 finds the word and not its reading. Links, buttons and fields
// work as usual, except a word in a sentence whose link goes nowhere (NHK Easy's own word notes), which is looked up
// too. Nothing is copied off the page or sent anywhere: the lookup happens in this browser, and what's
// done in the popup is kept until Tsumiage is open (the same as on Netflix).
(() => {
  if (window.__tsumiageLook || window.top !== window) return;
  window.__tsumiageLook = true;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  // Turned off from the toolbar while this page is open: stop here too.
  // lookOff holds the listed sites that were turned off, looks the other sites that were turned on.
  let on = false, ready = false;
  const LISTED = chrome.runtime.getManifest().content_scripts.find(c => c.js.includes('look.js')).matches.map(m => m.replace(/^https:\/\/(\*\.)?/, '').replace(/\/.*$/, ''));
  const mine = LISTED.find(d => location.hostname === d || location.hostname.endsWith('.' + d));
  const read = () => chrome.storage.local.get(['looks', 'lookOff']).then(g => { on = mine ? !(g.lookOff || []).includes(mine) : (g.looks || []).some(x => x.host === location.hostname); if (ready) { if (!on) closePop(); colors(); } }).catch(() => {});
  read();
  try { chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && (c.looks || c.lookOff)) read(); }); } catch (e) {}
  const JA = /[぀-ヿ㐀-鿿豈-﫿々〆ヶー]/;

  const host = document.createElement('div');
  host.id = 'tsumiage-look';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>.note{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;max-width:calc(100vw - 32px);font:15px/1.45 system-ui,sans-serif;color:#f3f0ea;background:rgba(24,24,32,.98);border-radius:12px;padding:10px 14px}.note[hidden]{display:none}</style><div class="note" role="status" hidden></div>';
  // Some pages redraw themselves after they load and drop what was added, so it goes back in when it's needed.
  const back = () => { if (!host.isConnected) (document.body || document.documentElement).append(host); };
  back();
  // The looked-up word and the word colors are drawn on the page's text where it stands (a highlight changes no page text).
  // Two sets, as in the app: one for text on a dark background, one (-l) for a light one.
  const HL = !!(window.CSS && CSS.highlights && window.Highlight);
  const KIND = { nc: ['#c8a2ff', '#7a3dc8'], new: ['#7fb6ff', '#1c64c8'], lrn: ['#f6b24f', '#a85d00'], due: ['#ff8a80', '#c62828'] };
  const ink = document.createElement('style');
  ink.textContent = Object.entries(KIND).map(([k, c]) => ['', '-l'].map((x, i) => `::highlight(tsumiage-${k}${x}){color:${c[i]};-webkit-text-fill-color:${c[i]}}`).join('')).join('')
    + '::highlight(tsumiage-look){background-color:rgba(157,178,255,.35)}';
  // As a sheet of its own where the browser takes one, which the page can't block or drop. Otherwise as a style element.
  let sheet = false;
  if (HL) try { const s = new CSSStyleSheet(); s.replaceSync(ink.textContent); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; sheet = document.adoptedStyleSheets.includes(s); } catch (e) {}
  const inked = () => { if (HL && !sheet && !ink.isConnected) (document.head || document.documentElement).append(ink); };
  inked();

  // ---------- the text from the tapped character onward, skipping furigana (the same way as the app's reader) ----------
  const BLK = 'p,div,li,dd,dt,h1,h2,h3,h4,h5,h6,blockquote,td,th,figcaption,article,section';
  // The text for the popup, as [text, its furigana if it has some].
  function segs(map) {
    const out = [];
    let was = null;
    for (const [n] of map) {
      if (n === was) continue;
      was = n;
      const r = n.parentElement.closest('ruby');
      const rt = r && r.querySelectorAll('rt').length === 1 ? r.querySelector('rt').textContent.trim() : '';
      out.push(rt ? [n.nodeValue, rt] : [n.nodeValue]);
    }
    return out;
  }
  function point(x, y) {
    let n, o;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (!p) return null; n = p.offsetNode; o = p.offset; }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (!r) return null; n = r.startContainer; o = r.startOffset; }
    else return null;
    if (!n || n.nodeType !== 3 || !n.parentElement || n.parentElement.closest('rt,rp')) return null;
    if (o >= n.nodeValue.length) o = n.nodeValue.length - 1;
    if (o < 0) return null;
    // The caret lands between characters; use the character under the finger.
    try {
      const r = document.createRange(); r.setStart(n, o); r.setEnd(n, o + 1); const b = r.getBoundingClientRect();
      const inside = q => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2;
      if (b.width && !inside(b)) { if (o > 0) { r.setStart(n, o - 1); r.setEnd(n, o); if (inside(r.getBoundingClientRect())) o--; else return null; } else return null; }
    } catch (e) {}
    const blk = n.parentElement.closest(BLK) || n.parentElement;
    const map = []; let full = '', i0 = -1;
    const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, { acceptNode: t => t.parentElement && t.parentElement.closest('rt,rp,script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    while (w.nextNode()) { const t = w.currentNode; if (t === n) i0 = full.length + o; for (let i = 0; i < t.nodeValue.length; i++) { map.push([t, i]); full += t.nodeValue[i]; } if (full.length > 4000 && i0 >= 0) break; }
    return i0 < 0 ? null : { full, map, i: i0, seg: segs(map) };
  }
  // ---------- the popup ----------
  let P = null, noteT = 0;
  const range = (map, i, len) => { const r = document.createRange(), a = map[i], b = map[Math.min(i + len, map.length) - 1]; r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1); return r; };
  function mark(i, len) { if (HL && P) try { inked(); CSS.highlights.set('tsumiage-look', Object.assign(new Highlight(range(P.map, i, len)), { priority: 1 })); } catch (e) {} }
  function unmark() { if (HL) try { CSS.highlights.delete('tsumiage-look'); } catch (e) {} }
  const pop = tsPop({
    root, back, onWord: mark, onClose: unmark, onColors: paint,
    onNone(err) { unmark(); if (err) showNote("The dictionary didn't load. Check your connection and tap again."); }
  });
  function closePop() { pop.close(); unmark(); }
  function showNote(t) { back(); const n = root.querySelector('.note'); n.textContent = t; n.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { n.hidden = true; }, 6000); }
  const title = () => (document.title || location.hostname).slice(0, 120);

  // ---------- taps ----------
  const SKIP = 'a,button,input,textarea,select,label,summary,[contenteditable=""],[contenteditable="true"],[role="button"],[role="link"]';
  // A link that goes nowhere, on a word inside a sentence. A button made from such a link has no sentence around it.
  function wordLink(a) {
    if (a.tagName !== 'A' || a.getAttribute('role') === 'button' || !/^\s*(#|javascript:.*)?\s*$/i.test(a.getAttribute('href') || '')) return false;
    const blk = a.closest(BLK);
    if (!blk) return false;
    const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const t = w.currentNode; if (JA.test(t.nodeValue) && !t.parentElement.closest('rt,rp,script,style,' + SKIP)) return true; }
    return false;
  }
  // On window, so it runs before the page's own scripts and other reading extensions that stop the click.
  window.addEventListener('click', e => {
    if (!alive() || !on || e.button !== 0 || e.defaultPrevented || e.composedPath().includes(host)) return;
    const skip = e.target.closest && e.target.closest(SKIP);
    if (skip && !wordLink(skip)) return;
    const sel = getSelection(); if (sel && !sel.isCollapsed) return;
    const p = point(e.clientX, e.clientY);
    if (!p || !JA.test(p.full[p.i])) { closePop(); return; }
    unmark();
    P = p;
    pop.look(p.seg, p.i, title(), { x: e.clientX, y: e.clientY });
  }, true);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && pop.busy && alive()) { closePop(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('scroll', () => { if (pop.busy) closePop(); }, { passive: true });

  // ---------- word colors ----------
  // Each piece of Japanese text near the screen goes to the popup's frame, which says which of its words are what in the student's cards.
  // Menus, buttons and links keep their own colors, and so does text with only a word or two.
  const blocks = new Map(), marks = new Map(), known = new WeakMap();
  let bid = 0, scanT = 0, seen = null;
  function textOf(blk) {
    const map = [];
    let t = '';
    const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, a = n.parentElement;
      if (a.closest(BLK) !== blk || a.closest('rt,rp,script,style,noscript,textarea,[contenteditable=""],[contenteditable="true"]')) continue;
      const s = a.closest(SKIP);
      if (s && blk.contains(s) && s !== blk && !wordLink(s)) continue;
      for (let i = 0; i < n.nodeValue.length; i++) { map.push([n, i]); t += n.nodeValue[i]; }
    }
    return { map, t };
  }
  const light = el => { const m = getComputedStyle(el).color.match(/[\d.]+/g) || [0, 0, 0]; return m[0] * .3 + m[1] * .59 + m[2] * .11 < 140; };
  function wipe(id) { const m = marks.get(id); if (m) for (const [r, k] of m.on) { const h = CSS.highlights.get(k); if (h) h.delete(r); } if (m) m.on = []; }
  function paint(id, list) {
    const m = marks.get(id);
    if (!m) return;
    wipe(id); inked();
    const tone = light(m.blk) ? '-l' : '';
    for (const [i, len, k] of list) try {
      if (!KIND[k] || !m.map[i]) continue;
      const name = 'tsumiage-' + k + tone, r = range(m.map, i, len);
      if (!CSS.highlights.has(name)) CSS.highlights.set(name, new Highlight());
      CSS.highlights.get(name).add(r); m.on.push([r, name]);
    } catch (e) {}
  }
  function forget(blk) { const id = blocks.get(blk); if (id == null) return; wipe(id); blocks.delete(blk); marks.delete(id); known.delete(blk); pop.drop([id]); }
  function show(blk) {
    if (!on || !alive()) return;
    const { map, t } = textOf(blk);
    if (known.get(blk) === t && blocks.has(blk) && marks.get(blocks.get(blk)).map[0][0].isConnected) return;
    forget(blk);
    if ((t.match(new RegExp(JA, 'g')) || []).length < 8 || !/[ぁ-ゖ]/.test(t)) return;
    const id = ++bid;
    met.delete(blk); known.set(blk, t); blocks.set(blk, id); marks.set(id, { blk, map, on: [] });
    pop.mark(id, segs(map), title());
  }
  function scan() {
    if (!on || !alive()) return;
    for (const blk of [...blocks.keys()]) if (!blk.isConnected) forget(blk);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), had = new Set();
    while (w.nextNode()) {
      const n = w.currentNode;
      if (!JA.test(n.nodeValue) || !n.parentElement) continue;
      const blk = n.parentElement.closest(BLK);
      if (blk && !had.has(blk)) { had.add(blk); if (blocks.has(blk)) show(blk); else seen.observe(blk); }
    }
  }
  function colors() {
    if (!HL || !window.IntersectionObserver) return;
    if (!on) { if (seen) seen.disconnect(); for (const blk of [...blocks.keys()]) forget(blk); return; }
    if (!seen) {
      seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); show(e.target); } }), { rootMargin: '400px' });
      // Not put off by the next change: some pages change something all the time.
      new MutationObserver(l => { if (on && l.some(m => m.target !== ink && !(m.addedNodes.length === 1 && [host, ink].includes(m.addedNodes[0])))) scanT = scanT || setTimeout(() => { scanT = 0; scan(); }, 400); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    }
    scan();
  }
  // ---------- words met ----------
  // While the student is reading (read.js says so), the paragraphs on the screen count from the top down, each once it has been there long enough
  // to read: a second for every 10 characters. One that's scrolled past sooner doesn't count.
  const met = new WeakMap();
  setInterval(() => {
    const busy = window.__tsumiageReading;
    if (!on || !alive() || !busy || !busy()) return;
    const l = [...marks].filter(([, m]) => m.blk.isConnected && met.get(m.blk) !== true).map(([id, m]) => [id, m, m.blk.getBoundingClientRect()]).filter(([, , b]) => b.height > 0 && b.bottom > 0 && b.top < innerHeight).sort((a, b) => a[2].top - b[2].top)[0];
    if (!l) return;
    const [id, m] = l, n = (met.get(m.blk) || 0) + 10;
    met.set(m.blk, n >= m.map.length || n);
    if (n >= m.map.length) pop.met([id]);
  }, 1000);
  ready = true;
  if (on) colors();
})();
