// Tsumiage extension: runs on the Tsumiage site. While the app is open, it hands over the words, reviews and watch time the extension has been
// keeping, and brings the popup's copy of the student's cards up to date.
// The app answers only messages from this same window (see src/ext.js).
(() => {
  // One that is left over from before the extension updated has lost its line to it (no id), so this one takes over.
  if (window.__tsumiageBridge && window.__tsumiageBridge.id) return;
  window.__tsumiageBridge = chrome.runtime;
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => null); } catch (e) { return Promise.resolve(null); } };
  const post = o => window.postMessage(Object.assign({ from: 'tsumiage-ext' }, o), location.origin);
  let ready = false, busy = false, again = false, both = false, reads = false, mets = false, had = false, rowsAt = 0, chain = Promise.resolve();

  async function deliver() {
    if (!ready) return;
    if (busy) { again = true; return; }
    busy = true; again = false;
    try {
      const q = await bg({ k: 'take', rd: reads });
      if (q && q.tok) post({ type: 'items', tok: q.tok, w: q.w, t: q.t, s: q.s || [] });
      if (both) await rows();
    } finally { busy = false; }
    if (again) deliver();
  }
  // What was done in the popup goes over first, so the app's copy, which comes next, has it in it.
  async function rows() {
    if (Date.now() - rowsAt < 20000) return;
    const o = await bg({ k: 'rows', met: mets });
    if (o && o.k && Object.keys(o.k).length) { rowsAt = Date.now(); post(Object.assign({ type: 'rows' }, o)); }
    else if (o && !had) { const h = await bg({ k: 'have' }); if (h && h.have) { had = true; post({ type: 'have', have: h.have }); } }
  }

  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin) return;
    const m = e.data;
    if (!m || m.from !== 'tsumiage-app') return;
    if (m.type === 'hello') { ready = true; both = m.v >= 2; reads = m.v >= 3; mets = m.v >= 4; deliver(); }
    else if (m.type === 'ack' && typeof m.tok === 'string') bg({ k: 'ack', tok: m.tok }).then(() => deliver());
    else if (m.type === 'rowsOk') bg({ k: 'rowsDone', keys: m.keys, gone: m.gone }).then(() => { rowsAt = 0; deliver(); });
    else if (m.type === 'timer') bg({ k: 'timer', on: !!m.on });
    else if (m.type === 'copy') chain = chain.then(() => bg({ k: 'copy', c: m.c, del: m.del, r: m.r, pref: m.pref, big: m.big, last: m.last }));
  });

  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.q || c.outAt)) deliver(); });
  // Ask the app to say hello (it may have loaded before this script did).
  post({ type: 'ping', v: 2 });
  setInterval(() => { if (!ready) post({ type: 'ping', v: 2 }); else deliver(); }, 15000);
})();
