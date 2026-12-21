// Tsumiage extension: tap lookups on any site the student turns on from the toolbar button (Look up words).
// A tap on Japanese text shows the word in the dictionary, the same JMdict lookups as the app, with ▶ and + Add.
// Furigana (ruby text) is skipped, so a tap on 漢字 finds the word and not its reading. Links, buttons and fields
// work as usual. Nothing is copied off the page or sent anywhere: the lookup happens in this browser, and + Add keeps
// the word with its sentence until Tsumiage is open (the same as on Netflix).
(() => {
  if (window.__tsumiageLook || window.top !== window) return;
  window.__tsumiageLook = true;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(e => ({ error: String(e && e.message || e) })); } catch (e) { return Promise.resolve({ error: 'gone' }); } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JA = /[぀-ヿ㐀-鿿豈-﫿々〆ヶー]/;

  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.pop[hidden]{display:none}
.pop{position:fixed;width:min(420px,calc(100vw - 16px));max-height:60vh;overflow:auto;pointer-events:auto;
  font:15px/1.45 system-ui,"Noto Sans JP","Hiragino Sans",sans-serif;color:#f3f0ea;background:rgba(24,24,32,.98);
  border:1px solid rgba(255,255,255,.14);border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.45);padding:10px 12px 8px}
button.b{font:600 13px system-ui,sans-serif;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#f3f0ea;padding:5px 10px;cursor:pointer}
button.b.prim{background:#f2a65a;border-color:#f2a65a;color:#1c1408}
button.b:disabled{opacity:.7;cursor:default}
.x{position:absolute;top:4px;right:6px;background:none;border:0;color:#bbb;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}
.e+.e{border-top:1px solid rgba(255,255,255,.1);margin-top:8px;padding-top:8px}
.h{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding-right:26px}
.w{font-size:24px;font-weight:700}
.r{color:#d8cfc2}
.com{font-size:11px;color:#9fd6a5;border:1px solid #4e7d53;border-radius:6px;padding:0 5px}
.btns{margin-left:auto;display:flex;gap:6px}
.why{font-size:12px;color:#b9b2a8;margin-top:2px}
ol{margin:4px 0 0;padding-left:20px}
li{margin:2px 0}
i.p{color:#b9b2a8;font-size:12px}
em{color:#b9b2a8;font-size:12px}
.f{font-size:11px;color:#8d877f;margin-top:8px;text-align:right}
`;
  const host = document.createElement('div');
  host.id = 'tsumiage-look';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${CSS}</style><div class="pop" hidden lang="ja" role="dialog" aria-label="Dictionary"></div>`;
  (document.body || document.documentElement).append(host);
  const pop = root.querySelector('.pop');
  // The looked-up word is marked on the page itself, where the browser can (a highlight changes no page text).
  const HL = !!(window.CSS && CSS.highlights && window.Highlight);
  if (HL) { const s = document.createElement('style'); s.textContent = '::highlight(tsumiage-look){background-color:rgba(242,166,90,.55);color:inherit}'; (document.head || document.documentElement).append(s); }

  // ---------- the text from the tapped character onward, skipping furigana (the same way as the app's reader) ----------
  const BLK = 'p,div,li,dd,dt,h1,h2,h3,h4,h5,h6,blockquote,td,th,figcaption,article,section';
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
    return i0 < 0 ? null : { full, map, i: i0 };
  }
  // The sentence the word sits in, for its card.
  function sentence(p, len) {
    const f = p.full;
    let a = p.i; while (a > 0 && !/[。！？!?\n]/.test(f[a - 1])) a--;
    let b = p.i + len; while (b < f.length && !/[。！？!?\n]/.test(f[b])) b++;
    if (b < f.length) b++;
    return f.slice(a, b).replace(/\s+/g, ' ').trim().slice(0, 200);
  }

  // ---------- the popup ----------
  let lookT = 0;
  function mark(p, len) {
    if (!HL) return;
    try { const r = document.createRange(), e = p.map[Math.min(p.i + len, p.map.length) - 1]; r.setStart(p.map[p.i][0], p.map[p.i][1]); r.setEnd(e[0], e[1] + 1); CSS.highlights.set('tsumiage-look', new Highlight(r)); } catch (e) {}
  }
  function closePop() { lookT++; pop.hidden = true; pop.innerHTML = ''; if (HL) try { CSS.highlights.delete('tsumiage-look'); } catch (e) {} }
  function label(a, s) {
    if (!a) return;
    if (s === 'cards') { a.textContent = 'In your cards'; a.disabled = true; a.classList.remove('prim'); }
    else if (s === 'saved') { a.textContent = 'Saved'; a.disabled = true; a.classList.remove('prim'); a.title = 'It goes to your cards next time Tsumiage is open.'; }
    else if (s === 'error') { a.textContent = 'Try again'; a.disabled = false; }
  }
  function speak(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .9; speechSynthesis.speak(u); } catch (e) {} }
  function showPop(res, x, y, ctx) {
    const views = res.items.map(it => Object.assign(dView(it), { why: it.why, sv: it.sv }));
    pop.innerHTML = `<button type="button" class="x" aria-label="Close">×</button>` + views.map((v, n) => `<div class="e">
      <div class="h"><b class="w">${esc(v.w)}</b>${v.r !== v.w ? `<span class="r">${esc(v.r)}</span>` : ''}${v.com ? '<span class="com">common</span>' : ''}
        <span class="btns"><button type="button" class="b" data-say="${esc(v.r)}" aria-label="Say it">▶</button><button type="button" class="b prim" data-add="${n}">+ Add</button></span></div>
      ${v.why && v.why.length ? `<div class="why">${esc(v.why.join(' · '))}${v.sv ? ' · with する' : ''}</div>` : v.sv ? '<div class="why">with する</div>' : ''}
      <ol>${v.senses.slice(0, 5).map(s => { const pt = dPosTxt(s[0]), mt = s[1].split(',').map(z => DMISC[z]).filter(Boolean).join(', '); return `<li>${pt ? `<i class="p">${esc(pt)}</i> ` : ''}${esc(s[2])}${mt ? ` <em>${esc(mt)}</em>` : ''}</li>`; }).join('')}</ol>
      ${v.alt.length ? `<div class="why">Also ${esc(v.alt.join('、'))}</div>` : ''}</div>`).join('') + `<div class="f">JMdict, CC BY-SA 4.0</div>`;
    pop.hidden = false;
    views.forEach((v, n) => bg({ k: 'word', w: v.w, r: v.r }).then(r => label(pop.querySelector(`[data-add="${n}"]`), r && r.status)));
    // Below the tapped word when there's room, above it otherwise.
    const W = innerWidth, H = innerHeight, w = Math.min(420, W - 16);
    pop.style.left = Math.max(8, Math.min(W - w - 8, x - 24)) + 'px';
    pop.style.top = pop.style.bottom = 'auto';
    if (y < H * .55) { pop.style.top = (y + 22) + 'px'; pop.style.maxHeight = Math.max(160, H - y - 34) + 'px'; }
    else { pop.style.bottom = (H - y + 14) + 'px'; pop.style.maxHeight = Math.max(160, y - 26) + 'px'; }
    pop.scrollTop = 0;
    pop.onclick = e => {
      if (e.target.closest('.x')) return closePop();
      const s = e.target.closest('[data-say]');
      if (s) return speak(s.dataset.say);
      const a = e.target.closest('[data-add]');
      if (a && !a.disabled) {
        const v = views[+a.dataset.add];
        a.disabled = true;
        bg({ k: 'addWord', word: { w: v.w, r: v.r, m: dMeaning(v), s: ctx.s, f: ctx.f, src: (document.title || location.hostname).slice(0, 120), seq: v.seq } }).then(r => label(a, r && r.status || 'error'));
      }
    };
  }

  // ---------- taps ----------
  const SKIP = 'a,button,input,textarea,select,label,summary,[contenteditable=""],[contenteditable="true"],[role="button"],[role="link"]';
  document.addEventListener('click', async e => {
    if (!alive() || e.button !== 0 || e.defaultPrevented || e.composedPath().includes(host)) return;
    if (e.target.closest && e.target.closest(SKIP)) return;
    const sel = getSelection(); if (sel && !sel.isCollapsed) return;
    const p = point(e.clientX, e.clientY);
    if (!p || !JA.test(p.full[p.i])) { if (!pop.hidden) closePop(); return; }
    const my = ++lookT;
    let res = null;
    try { res = await dLookup(p.full.slice(p.i, p.i + 30)); } catch (err) { return; }
    if (my !== lookT) return;
    if (!res) { closePop(); return; }
    lookT = my;
    mark(p, res.len);
    showPop(res, e.clientX, e.clientY, { s: sentence(p, res.len), f: p.full.slice(p.i, p.i + res.len) });
  }, true);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden && alive()) { closePop(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('scroll', () => { if (!pop.hidden) closePop(); }, { passive: true });
})();
