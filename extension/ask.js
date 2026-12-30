// Tsumiage extension: the small question "Is this in Japanese?", asked once per channel or show. Used by watch.js and netflix.js.
// a: {key, name}. tsAsk() with nothing takes the question away.
self.tsAsk = self.tsAsk || (() => {
  let box = null;
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => null); } catch (e) { return Promise.resolve(null); } };
  return a => {
    if (!a) { if (box) box.remove(); box = null; return; }
    if (box) { if (box.dataset.ch === a.key) return; box.remove(); }
    box = document.createElement('div');
    box.dataset.ch = a.key;
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647';
    const sr = box.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>
      .p{font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:#1d2238;color:#fbf7f1;border-radius:14px;padding:12px 14px;max-width:290px;box-shadow:0 6px 24px rgba(0,0,0,.35)}
      b{font-weight:600}.n{display:block;font-size:12px;color:#c9c4d6;margin-top:4px}
      .r{display:flex;gap:8px;margin-top:10px}button{font:600 13px system-ui,sans-serif;border-radius:8px;border:0;padding:7px 14px;cursor:pointer;background:#2f3655;color:#fbf7f1}
      button.y{background:#e0705c;color:#fff}.x{margin-left:auto;background:none;padding:7px 6px;color:#c9c4d6}</style>
      <div class="p" role="dialog" aria-label="Tsumiage"><b></b><span class="n">Tsumiage counts time only for Japanese video. It asks once.</span>
      <div class="r"><button class="y" data-a="1">Yes</button><button data-a="0">No</button><button class="x" data-a="" aria-label="Ask me later">✕</button></div></div>`;
    sr.querySelector('b').textContent = `Is ${a.name || 'this'} in Japanese?`;
    sr.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.a !== '') bg({ k: 'answer', key: a.key, ja: t.dataset.a === '1' });
      box.remove(); box = null;
    });
    (a.home || document.body || document.documentElement).append(box);
  };
})();
