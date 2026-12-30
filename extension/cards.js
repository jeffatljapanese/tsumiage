// Tsumiage extension: the copy of the student's cards that the popup goes by, and what the popup changed, until the Tsumiage app is open.
// Used by the background worker and by the popup (pop.html).
// cards: the app's cards, without their sentences. A card with app: 1 has been in the app; one without was made here.
// revs: reviews from the last days, and the ones done here. out: what the app doesn't have yet, by key: c + card id, r + review id,
// x + the id of a review taken back, s + word for the shadowing list. n is new with each change, so an answer about an older one doesn't clear it.
// m + day|card: a card's first time met (m) and looked up (l) that day, in minutes, as the app's own Met records (src/met.js).
// Everything goes to the app as whole rows with their own ids, the way another device's would, so a row sent twice counts once.
const XC = (() => {
  let P = null;
  const db = () => P || (P = new Promise((ok, no) => {
    const r = indexedDB.open('tsumiage-ext', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('cards', { keyPath: 'id' }); d.createObjectStore('revs', { keyPath: 'id' }); d.createObjectStore('out'); d.createObjectStore('meta'); };
    r.onsuccess = () => { r.result.onclose = () => { P = null; }; ok(r.result); };
    r.onerror = () => { P = null; no(r.error); };
  }));
  // fn gets the stores by name and gives back a request, a value, or nothing.
  async function tx(names, mode, fn) {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(names, mode), v = fn(n => t.objectStore(n));
      t.oncomplete = () => ok(v instanceof IDBRequest ? v.result : v);
      t.onerror = t.onabort = () => no(t.error);
    });
  }
  const mark = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Wakes the bridge on an open Tsumiage page.
  const wake = () => { try { return chrome.storage.local.set({ outAt: mark() }); } catch (e) {} };
  const stamp = c => [c.u, c.q && c.q.due || 0, c.bur || 0].join('|');
  const all = (s, f) => { const o = {}; f.forEach(([n, store, keys]) => { const r = keys ? s(store).getAllKeys() : s(store).getAll(); r.onsuccess = () => { o[n] = r.result; }; }); return o; };

  return {
    stamp,
    ready: () => db().then(() => true),
    load: () => tx(['cards', 'revs', 'meta'], 'readonly', s => {
      const o = all(s, [['cards', 'cards'], ['revs', 'revs']]);
      s('meta').get('pref').onsuccess = e => { o.pref = e.target.result || null; };
      s('meta').get('copied').onsuccess = e => { o.copied = e.target.result || 0; };
      return o;
    }),
    pref: () => tx(['meta'], 'readonly', s => {
      const o = {};
      s('meta').get('pref').onsuccess = e => { o.pref = e.target.result || null; };
      s('meta').get('copied').onsuccess = e => { o.copied = e.target.result || 0; };
      return o;
    }),
    // ---- changes made in the popup ----
    put: (store, a) => tx([store, 'out'], 'readwrite', s => { for (const x of a) { s(store).put(x); s('out').put({ n: mark(), nw: store === 'cards' && !x.app && x.t !== 'k' ? 1 : 0 }, (store === 'cards' ? 'c' : 'r') + x.id); } }).then(wake),
    takeBack: id => tx(['revs', 'out'], 'readwrite', s => { s('revs').delete(id); s('out').delete('r' + id); s('out').put({ n: mark() }, 'x' + id); }).then(wake),
    shadow: (o, on, shd) => tx(['out', 'meta'], 'readwrite', s => {
      s('out').put({ n: mark(), o, on }, 's' + o.w + '|' + (o.r || ''));
      const m = s('meta'); m.get('pref').onsuccess = e => { const p = e.target.result || {}; p.st = Object.assign({}, p.st, { shd }); m.put(p, 'pref'); };
    }).then(wake),
    // Words met and looked up. The earlier time of each stays. It wakes nobody: the bridge looks every 15 seconds anyway.
    met: a => tx(['out'], 'readwrite', s => {
      const least = (x, y) => x && y ? Math.min(x, y) : x || y || 0;
      for (const r of a) s('out').get('m' + r.k).onsuccess = e => { const l = e.target.result || {}, v = { n: mark(), m: least(l.m, r.m), l: least(l.l, r.l) }; if (v.m !== l.m || v.l !== l.l) s('out').put(v, 'm' + r.k); };
    }),
    // ---- to the app ----
    // met: this version of the app takes words met. For an older one they wait. They go last, so they never hold up a card or a review.
    async out(met) {
      const o = await tx(['cards', 'revs', 'out'], 'readonly', s => {
        const g = { c: [], r: [], x: [], s: [], mt: [], k: {}, lost: [] }, out = s('out');
        // Cards first, so a review's card is there before it.
        out.getAllKeys().onsuccess = e => {
          const ks = e.target.result.sort(), isM = k => k[0] === 'm';
          for (const k of ks.filter(k => !isM(k)).concat(met ? ks.filter(isM) : []).slice(0, 1500)) {
            const id = k.slice(1);
            out.get(k).onsuccess = e1 => {
              const v = e1.target.result;
              if (!v) return;
              if (isM(k)) { g.mt.push([id, v.m, v.l]); g.k[k] = v.n; } else if (k[0] === 'x') { g.x.push(id); g.k[k] = v.n; } else if (k[0] === 's') { g.s.push(Object.assign({ on: v.on }, v.o)); g.k[k] = v.n; }
              else s(k[0] === 'c' ? 'cards' : 'revs').get(id).onsuccess = e2 => { if (e2.target.result) { g[k[0]].push(e2.target.result); g.k[k] = v.n; } else g.lost.push(k); };
            };
          }
        };
        return g;
      });
      if (o.lost.length) await tx(['out'], 'readwrite', s => { o.lost.forEach(k => s('out').delete(k)); });
      delete o.lost;
      return o;
    },
    // k: the keys the app has now, each with its n. gone: cards made here for a word that the app already has a card for.
    done: (k, gone) => tx(['cards', 'out'], 'readwrite', s => {
      for (const [key, n] of Object.entries(k || {})) s('out').get(key).onsuccess = e => { if (e.target.result && e.target.result.n === n) s('out').delete(key); };
      for (const id of gone || []) { s('cards').delete(id); s('out').delete('c' + id); }
    }),
    // ---- from the app ----
    have: () => tx(['cards'], 'readonly', s => s('cards').getAll()).then(a => { const h = {}; for (const c of a) if (c.app) h[c.id] = stamp(c); return h; }),
    copy: m => tx(['cards', 'revs', 'out', 'meta'], 'readwrite', s => {
      s('out').getAllKeys().onsuccess = e => {
        const wait = new Set(e.target.result), cards = s('cards');
        for (const c of m.c || []) {
          const row = Object.assign({}, c, { app: 1 });
          // One changed here since then stays, until the app has that change.
          if (wait.has('c' + c.id)) cards.get(c.id).onsuccess = e1 => { const l = e1.target.result; if (!l || !(l.u >= c.u)) cards.put(row); else if (!l.app) cards.put(Object.assign(l, { app: 1 })); };
          else cards.put(row);
        }
        for (const id of m.del || []) if (!wait.has('c' + id)) cards.delete(id);
        for (const r of m.r || []) if (!wait.has('x' + r.id) && !wait.has('r' + r.id)) s('revs').put(r);
        if (m.r) s('revs').getAll().onsuccess = e1 => { for (const r of e1.target.result) if (r.t < Date.now() - 3 * 864e5 && !wait.has('r' + r.id)) s('revs').delete(r.id); };
        if (m.pref) {
          const keep = [...wait].some(k => k[0] === 's'), meta = s('meta');
          meta.get('pref').onsuccess = e1 => { const l = e1.target.result; if (keep && l && l.st) m.pref.st.shd = l.st.shd; meta.put(m.pref, 'pref'); };
        }
        if (m.last) s('meta').put(Date.now(), 'copied');
      };
    }),
    counts: () => tx(['out'], 'readonly', s => all(s, [['v', 'out'], ['k', 'out', 1]])).then(o => ({ words: o.v.filter(v => v.nw).length, revs: o.k.filter(k => k[0] === 'r').length }))
  };
})();
