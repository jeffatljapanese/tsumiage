// Tsumiage extension: puts the reader popup (pop.html, in a frame) on a page, next to the word that was tapped. Used by look.js, netflix.js and
// tadoku.js. tsPop(o) gives {look, close, mark, met, drop, open, el}.
// o.root: the element or shadow root the frame goes in. o.back(): called before it's needed, puts that back if the page dropped it.
// o.onWord(i, len): the word it found, to mark on the page. o.onNone(err): nothing found, or the dictionary didn't load.
// o.onClose(): it was closed from inside. o.onAdd(): a word was added. o.onColors(id, [[start, length, kind]]): word colors for a text.
function tsPop(o) {
  const el = document.createElement('iframe');
  el.className = 'tspop';
  el.title = 'Tsumiage dictionary';
  el.allow = 'autoplay';
  // The same measures as the app's popup (.dlk, .sheet and .tight in src/head.html).
  const css = document.createElement('style');
  css.textContent = `
.tspop{all:initial;position:fixed;display:block;box-sizing:border-box;border:0;border-radius:12px;width:min(420px,calc(100vw - 16px));height:120px;max-height:min(70vh,520px);
  box-shadow:0 10px 30px rgba(0,0,0,.5);pointer-events:auto;background:transparent;z-index:2}
.tspop.off{visibility:hidden!important;pointer-events:none!important;box-shadow:none}
.tspop.tight{border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.45)}
.tspop.sheet{left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100vw!important;max-height:60vh!important;border-radius:16px 16px 0 0}`;
  el.classList.add('off');
  let key = '', port = null, up = false, ctx = null, last = null, n = 0, wait = 0, placed = false;
  const marks = new Map();
  const send = m => { if (port) try { port.postMessage(m); return; } catch (e) { port = null; } if (m.k === 'look') last = m; };
  function start() {
    if (key && !el.isConnected) port = null;
    o.back && o.back();
    if (el.isConnected && key) return;
    key = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    el.src = chrome.runtime.getURL('pop.html') + '#' + key;
    if (!css.isConnected) o.root.append(css);
    o.root.append(el);
  }
  // The frame calls back here with the key it was given, so no other frame can pass for it. It does so again if the page made it load again.
  chrome.runtime.onConnect.addListener(p => {
    if (!key || p.name !== 'tsumiage-pop:' + key) return;
    port = p; clearTimeout(wait);
    p.onDisconnect.addListener(() => { if (port === p) port = null; });
    p.onMessage.addListener(m => { if (port === p) got(m); });
    for (const m of marks.values()) send(m);
    if (last) { const m = last; last = null; send(m); }
    else if (up) hide();
  });
  function got(m) {
    if (m.k === 'colors') return o.onColors && marks.has(m.id) && o.onColors(m.id, m.t);
    if (m.k === 'word') { if (m.n === n) o.onWord && o.onWord(m.i, m.len); }
    else if (m.k === 'none') { if (m.n === n) { hide(); o.onNone && o.onNone(m.err); } }
    else if (m.k === 'size') { if (ctx) fit(m); }
    else if (m.k === 'close') { if (up) { hide(); o.onClose && o.onClose(); } }
    else if (m.k === 'added') o.onAdd && o.onAdd();
  }
  // Placed once when it opens. When it gets taller later (More, a grade, a kanji's page) it grows away from the word, as in the app.
  function fit(m) {
    el.style.height = m.h + 'px'; el.style.colorScheme = m.scheme;
    const was = el.className;
    if (!placed) { el.classList.remove('sheet', 'tight', 'off'); tsPlace.dPlace(el, ctx); placed = up = true; } else tsPlace.dRoom(el, ctx);
    if (el.className !== was) send({ k: 'shape', tight: el.classList.contains('tight'), sheet: el.classList.contains('sheet') });
  }
  function hide() {
    ctx = null; up = placed = false; last = null; el.classList.add('off');
    // Keys go to the page again.
    try { if (el.getRootNode().activeElement === el || document.activeElement === el) { el.blur(); window.focus(); } } catch (e) {}
  }
  addEventListener('resize', () => { if (up && ctx) el.classList.remove('sheet', 'tight'), tsPlace.dPlace(el, ctx); });
  return {
    el,
    get open() { return up; },
    get busy() { return !!ctx; },
    // seg: the text as [text, reading]. i: the tapped character. where: {x, y, avoid}, as the app's popup takes them.
    look(seg, i, src, where, sent) {
      start(); ctx = where; placed = false;
      const m = { k: 'look', n: ++n, seg, i, src, sent }, my = n;
      send(m);
      if (!port) { clearTimeout(wait); wait = setTimeout(() => { if (!port && my === n && ctx) { hide(); key = ''; el.remove(); o.onNone && o.onNone(true); } }, 8000); }
    },
    close() { n++; last = null; if (ctx || up) { hide(); send({ k: 'close' }); } },
    mark(id, seg, src) { const m = { k: 'mark', id, seg, src }; marks.set(id, m); start(); send(m); },
    // The texts that were read or shown: their words count as met.
    met(ids) { send({ k: 'met', ids }); },
    drop(ids) { ids.forEach(i => marks.delete(i)); send({ k: 'drop', ids }); }
  };
}
