// Tsumiage extension: background worker.
// - Passes the student's cards from the app to the popup's copy of them, and what was done in the popup back to the app (cards.js).
// - Keeps your watch time (Netflix, YouTube, Crunchyroll, Twitch, sites you add) until the
//   Tsumiage app is open, then hands them over.
//   It is the only part that changes the saved queue, so two tabs can't overwrite each other.
if (typeof XC === 'undefined') importScripts('cards.js', 'scripts.js'); // Firefox loads them from the manifest.

// ---- queue ----
// q.w: words saved before 1.5.0, not yet in the app (words are kept in cards.js now). q.t: watch seconds by "date|title" (older versions), not yet in the app.
// q.s: sessions by id {sid, d, start, end, sec, src, ch, t, cat}: seconds not yet in the app. cat 2 is reading time (read.js), and no cat is video.
// q.p: seconds waiting on an answer to "Is this channel in Japanese?", by channel. q.r: seconds under a minute
// left over from a finished session, by day, site, channel and front/background, added to the next one.
// q.hm: minutes the app has had so far from the last sittings, {session id: minutes}, for what Save says.
// While the app is adding a batch, it sits in q.out under a token; if no answer comes in 60 seconds it goes back.
const blank = () => ({ w: [], t: {}, s: {}, p: {}, r: {}, out: {}, last: 0, lastN: '' });
let chain = Promise.resolve();
function withQ(fn) {
  const run = chain.then(async () => {
    const got = await chrome.storage.local.get('q');
    const q = Object.assign(blank(), got.q || {});
    const before = JSON.stringify(q);
    delete q.known; // Not kept since 1.5.0.
    const res = await fn(q);
    // Only write when something changed, since every write wakes the Tsumiage tab's bridge.
    if (JSON.stringify(q) !== before) await chrome.storage.local.set({ q });
    return res;
  });
  chain = run.catch(() => {});
  return run;
}
const cut = (s, n) => String(s == null ? '' : s).slice(0, n);
function giveBack(q) {
  const now = Date.now();
  for (const [tok, b] of Object.entries(q.out)) {
    if (now - b.at < 60e3) continue;
    q.w.unshift(...b.w);
    for (const x of b.t) q.t[x.id] = (q.t[x.id] || 0) + x.m * 60;
    for (const x of b.s || []) { if (q.hm && q.hm[x.sid]) q.hm[x.sid] -= x.m; const o = q.s[x.sid]; if (o) o.sec += x.m * 60; else q.s[x.sid] = Object.assign({}, x, { sec: x.m * 60 }); }
    delete q.out[tok];
  }
}
function counts(q) {
  const words = q.w.length + Object.values(q.out).reduce((p, b) => p + b.w.length, 0);
  // Whole minutes only, the way they'll be added. Seconds under a minute wait for more time on the same show and day.
  const mins = Object.values(q.t).reduce((p, s) => p + Math.floor(s / 60), 0) + Object.values(q.s).reduce((p, x) => p + Math.floor(x.sec / 60), 0)
    + Object.values(q.out).reduce((p, b) => p + b.t.reduce((a, x) => a + x.m, 0) + (b.s || []).reduce((a, x) => a + x.m, 0), 0);
  const waiting = Object.values(q.p).reduce((p, a) => p + Math.floor(a.reduce((x, y) => x + y.sec, 0) / 60), 0);
  return { words, mins, waiting, last: q.last, lastN: q.lastN };
}

// ---- watch sessions ----
const tabMeta = new Map(); // tab id: what the page around a player frame says is playing (Crunchyroll)
const chKey = p => p.src + '|' + (p.ch || p.name || p.t || '?');
function addPiece(q, p) {
  const o = q.s[p.sid];
  if (o) { o.sec += p.sec; o.end = Math.max(o.end, p.end); if (p.t) o.t = p.t; }
  else q.s[p.sid] = p;
}
// Where a session's seconds under a minute go when it's over (q.r).
const group = p => [p.d, p.src, p.ch].join('|') + (p.cat === 2 ? '|r' : '');
function clean(p) {
  const d = String(p.d || '');
  const sec = Math.round(+p.sec || 0);
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || !(sec > 0 && sec <= 3600)) return null;
  return {
    sid: cut(p.sid, 30) || Date.now().toString(36), d, start: +p.start || 0, end: +p.end || Date.now(), sec,
    src: cut(p.src, 60), ch: cut(p.ch, 120), name: cut(p.name, 120), t: cut(p.t, 120), lang: cut(p.lang, 12), ...(p.cat === 2 ? { cat: 2 } : {})
  };
}
async function answers() { return (await chrome.storage.local.get('ans')).ans || {}; }
function askTab(sender, a) {
  try {
    const id = sender.tab && sender.tab.id;
    if (id == null) return;
    chrome.tabs.sendMessage(id, Object.assign({ k: 'ask' }, a), { frameId: tabMeta.has(id) ? 0 : (sender.frameId || 0) }).catch(() => {});
  } catch (e) {}
}

// ---- sites the student turns on (Look up words, and counting video time) ----
// The popup asks the browser for the site, and the browser can close the popup while it asks. So the popup first
// leaves a note here of what was asked for (siteAsk), and onAdded finishes the job if the popup is gone.
const KIND = {
  look: { list: 'looks', id: 'look-', js: ['scripts.js', 'place.js', 'pop-host.js', 'look.js', 'read.js'], flag: '__tsumiageLook', all: false },
  site: { list: 'sites', id: 'site-', js: ['ask.js', 'watch.js'], flag: '__tsumiageWatch', all: true }
};
let siteChain = Promise.resolve();
const inTurn = fn => { const run = siteChain.then(fn); siteChain = run.catch(() => {}); return run; };
const siteList = async n => (await chrome.storage.local.get(n))[n] || [];
const allowed = o => chrome.permissions.contains({ origins: [o + '/*'] });
async function register(K, x) {
  try { await chrome.scripting.unregisterContentScripts({ ids: [K.id + x.host] }); } catch (e) {}
  await chrome.scripting.registerContentScripts([{ id: K.id + x.host, matches: [x.origin + '/*'], js: K.js, allFrames: K.all, runAt: 'document_idle', persistAcrossSessions: true }]);
}
// live: it also started on the page that's open now. If not, the page needs a reload.
async function siteOn(m) {
  const K = KIND[m.kind];
  if (!K || !m.host || !(await agreed()) || !(await allowed(m.origin))) return { ok: false };
  await register(K, m);
  await chrome.storage.local.set({ [K.list]: (await siteList(K.list)).filter(x => x.host !== m.host).concat({ host: m.host, origin: m.origin }) });
  await chrome.storage.local.remove('ask');
  let live = true;
  try {
    // Not twice on one page (onAdded and the popup can both get here).
    const [r] = await chrome.scripting.executeScript({ target: { tabId: m.tab }, func: f => !!window[f], args: [K.flag] });
    if (!r || !r.result) await chrome.scripting.executeScript({ target: { tabId: m.tab, allFrames: K.all }, files: K.js });
  } catch (e) { live = false; }
  return { ok: true, live };
}
async function siteOff(m) {
  const K = KIND[m.kind], other = m.kind === 'look' ? 'sites' : 'looks';
  if (!K) return { ok: false };
  const l = await siteList(K.list), gone = l.find(x => x.host === m.host);
  await chrome.storage.local.set({ [K.list]: l.filter(x => x.host !== m.host) });
  try { await chrome.scripting.unregisterContentScripts({ ids: [K.id + m.host] }); } catch (e) {}
  // Keep the site's permission while the other switch still uses it.
  try { if (gone && !(await siteList(other)).some(x => x.host === m.host)) await chrome.permissions.remove({ origins: [gone.origin + '/*'] }); } catch (e) {}
  return { ok: true };
}
chrome.permissions && chrome.permissions.onAdded && chrome.permissions.onAdded.addListener(() => inTurn(async () => {
  const a = (await chrome.storage.local.get('ask')).ask;
  if (a && Date.now() - a.at < 10 * 60e3) await siteOn(a);
}));
// ---- the student's yes ----
// Nothing is registered, so nothing runs on any site, until the student has pressed the button on welcome.html (agreed). Chrome's store asks for that.
const agreed = async () => !!(await chrome.storage.local.get('agreed')).agreed;
// Without offscreen pages (Firefox) there's no Tadoku text reader.
const LIST = tsScripts.list.filter(s => s.id !== 'tadoku' || chrome.offscreen);
const running = async () => (await chrome.scripting.getRegisteredContentScripts()).map(s => s.id);
async function turnOn() {
  const had = (await running()).filter(id => LIST.some(s => s.id === id));
  if (had.length) await chrome.scripting.unregisterContentScripts({ ids: had });
  await chrome.scripting.registerContentScripts(LIST.map(s => Object.assign({ runAt: 'document_idle', allFrames: false, persistAcrossSessions: true }, s)));
}
// Tsumiage may be open already when the extension is turned on or updated. Its page gets the bridge now, so the cards come over without a reload.
async function bridgeNow() {
  const B = LIST.find(s => s.id === 'bridge');
  let l = []; try { l = await chrome.tabs.query({ url: B.matches }); } catch (e) {}
  for (const x of l) try { await chrome.scripting.executeScript({ target: { tabId: x.id }, files: B.js }); } catch (e) {}
}
// Everything a yes turns on: the listed sites, an open Tsumiage page, and the sites the student added.
async function allOn() {
  await turnOn(); await bridgeNow();
  // A site that has since been listed in scripts.js needs no switch of its own.
  for (const x of await siteList('looks')) if (tsScripts.looks.some(d => x.host === d || x.host.endsWith('.' + d))) await siteOff({ kind: 'look', host: x.host });
  for (const K of Object.values(KIND)) for (const x of await siteList(K.list)) try { if (await allowed(x.origin)) await register(K, x); } catch (e) {}
  // Before 1.5.0 one switch (log) stopped the counting everywhere. Now it's Netflix's own.
  const g = await chrome.storage.local.get(['set', 'v15']);
  if (!g.v15) await chrome.storage.local.set(Object.assign({ v15: 1 }, g.set && g.set.log === false ? { set: Object.assign({}, g.set, { yt: false, cr: false, tw: false }) } : {}));
}
// The browser forgets the scripts each time the extension updates, so they're put back. Without a yes, nothing is left registered, and the page
// that asks for it opens by itself once. After that it's behind the toolbar button.
chrome.runtime.onInstalled && chrome.runtime.onInstalled.addListener(() => inTurn(async () => {
  if (await agreed()) return allOn();
  const had = await running();
  if (had.length) await chrome.scripting.unregisterContentScripts({ ids: had });
  if ((await chrome.storage.local.get('asked')).asked) return;
  await chrome.storage.local.set({ asked: Date.now() });
  await chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
}));
// If they went missing some other way, they're back the next time the browser starts.
chrome.runtime.onStartup && chrome.runtime.onStartup.addListener(() => inTurn(async () => {
  if (!(await agreed())) return;
  const had = await running();
  if (LIST.some(s => !had.includes(s.id))) await allOn();
}));

let ch = null;
const tell = (k, a) => { try { (ch || (ch = new BroadcastChannel('tsumiage-cards'))).postMessage({ k, a }); } catch (e) {} };
const handlers = {
  // The button on welcome.html.
  agree() { return inTurn(async () => { await allOn(); await chrome.storage.local.set({ agreed: Date.now() }); return { ok: true }; }); },
  siteAsk(m) { return inTurn(async () => { await chrome.storage.local.set({ ask: { kind: m.kind, host: m.host, origin: m.origin, tab: m.tab, at: Date.now() } }); return { ok: true }; }); },
  siteNo() { return inTurn(async () => { await chrome.storage.local.remove('ask'); return { ok: true }; }); },
  siteOn(m) { return inTurn(() => siteOn(m)); },
  siteOff(m) { return inTurn(() => siteOff(m)); },
  // For a popup that may not open this browser's storage itself (a browser set to block it inside other sites).
  async xc(m) { if (!['load', 'pref', 'put', 'takeBack', 'shadow', 'met'].includes(m.f)) return { error: 'no' }; return { v: await XC[m.f](...m.a) }; },
  // The bridge on the Tsumiage page asks for these. Words and reviews from the popup go to the app first, then the app's cards come here.
  async rows(m) { return XC.out(!!m.met); },
  async rowsDone(m) { await XC.done(m.keys, m.gone); if ((m.gone || []).length) tell('y', m.gone); return { ok: true }; },
  // Tsumiage's own timer is in use (read.js doesn't count meanwhile). The app says so again every minute.
  async timer(m) { await chrome.storage.local.set({ tm: m.on ? Date.now() : 0 }); return { ok: true }; },
  async have() { return { have: await XC.have() }; },
  async copy(m) {
    await XC.copy(m);
    // Open popups hear about it. After a big copy they read it all again.
    if (m.big) { if (m.last) tell('all', []); } else { if (m.last) tell('p', []); if ((m.c || []).length) tell('c', m.c.map(c => Object.assign({}, c, { app: 1 }))); if ((m.del || []).length) tell('y', m.del); if ((m.r || []).length) tell('r', m.r); }
    if (m.last) await chrome.storage.local.set({ copyAt: Date.now() });
    return { ok: true };
  },
  // The text reader (ocr.html) runs in an offscreen page, since a service worker can't hold the model.
  // tadoku.js asks for it here, then sends each picture straight to it with {to:'ocr'}.
  async ocrUp() {
    if (await chrome.offscreen.hasDocument()) return { ok: 1 };
    try { await chrome.offscreen.createDocument({ url: 'ocr.html', reasons: ['WORKERS'], justification: 'Reads the Japanese text in a box the student draws on a book page.' }); }
    catch (e) { if (!/single offscreen|already/i.test(String(e && e.message))) throw e; }
    return { ok: 1 };
  },
  addTime(m) {
    const sec = Math.round(+m.sec || 0);
    if (!(sec > 0 && sec <= 3600) || !/^\d{4}-\d\d-\d\d$/.test(m.d)) return { error: 'bad time' };
    return withQ(q => { const id = m.d + '|' + cut(m.t, 120); q.t[id] = (q.t[id] || 0) + sec; return { ok: true }; });
  },
  // Seconds of video from watch.js. Japanese video counts; other languages don't; unknown waits for an answer.
  async watch(m, sender) {
    let p = clean(m.p || {});
    if (!p) return { error: 'bad time' };
    const tabId = sender && sender.tab && sender.tab.id;
    if (!p.ch && tabMeta.has(tabId)) { const x = tabMeta.get(tabId); p = Object.assign(p, { ch: x.ch, name: x.name, t: x.t, lang: p.lang || x.lang }); }
    if (!p.ch && !p.t) return { ok: false };
    const key = chKey(p), ans = await answers();
    let ja = p.lang ? p.lang === 'ja' : (key in ans ? !!ans[key].ja : null);
    if (ja === false) return { ok: false };
    const res = await withQ(q => {
      if (ja) { addPiece(q, p); return { ok: true }; }
      const a = q.p[key] = q.p[key] || [];
      const o = a.find(x => x.sid === p.sid);
      if (o) { o.sec += p.sec; o.end = p.end; } else a.push(p);
      // Keep up to 6 hours waiting per channel, newest first.
      let tot = a.reduce((x, y) => x + y.sec, 0);
      while (tot > 6 * 3600 && a.length > 1) tot -= a.shift().sec;
      return { ask: true };
    });
    // Where a reading sitting stands, so the clock goes on from page to page.
    if (p.cat === 2 && m.rd) await chrome.storage.local.set({ rd: { name: cut(m.rd.name, 120), sid: p.sid, d: p.d, start: p.start, last: p.end, total: Math.max(0, +m.rd.total || 0) } });
    if (res.ask) askTab(sender || {}, { key, name: p.name || p.t, src: p.src });
    return res;
  },
  // Save on the reading clock (read.js) and the video clock (netflix.js): the last seconds go in, and the sitting is over, so its minutes go to the app now.
  async readDone(m) {
    const sid = cut(m.sid, 30), p = m.p ? clean(m.p) : null;
    const r = await withQ(q => {
      if (p) addPiece(q, p);
      const o = q.s[sid];
      let n = q.hm && q.hm[sid] || 0;
      // The same sum as take makes.
      if (o) { o.fin = 1; const s = o.sec + (q.r[group(o)] || 0); n += Math.floor(s / 60) + (s % 60 >= 30 ? 1 : 0); }
      return { ok: true, say: n < 1 ? 'Under a minute, nothing added' : 'Saved ' + (n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + n % 60 + ' min' : '')) };
    });
    if (!m.video) await chrome.storage.local.set({ rd: { done: sid } });
    return r;
  },
  meta(m, sender) {
    const id = sender && sender.tab && sender.tab.id, x = m.meta || {};
    if (id == null || !(sender.frameId === 0 || sender.frameId == null)) return { ok: false };
    tabMeta.set(id, { ch: cut(x.ch, 120), name: cut(x.name, 120), t: cut(x.t, 120), lang: cut(x.lang, 12) });
    if (tabMeta.size > 50) tabMeta.delete(tabMeta.keys().next().value);
    return { ok: true };
  },
  async answer(m) {
    const key = cut(m.key, 200);
    if (!key) return { ok: false };
    const ans = await answers();
    const src = key.split('|')[0];
    return withQ(async q => {
      const waiting = q.p[key] || [];
      ans[key] = { ja: m.ja ? 1 : 0, name: cut(m.name, 120) || (ans[key] && ans[key].name) || (waiting[0] && (waiting[0].name || waiting[0].t)) || key.slice(src.length + 1), src, at: Date.now() };
      const keys = Object.keys(ans);
      if (keys.length > 500) delete ans[keys.sort((a, b) => ans[a].at - ans[b].at)[0]];
      await chrome.storage.local.set({ ans });
      if (m.ja) for (const p of waiting) addPiece(q, p);
      delete q.p[key];
      return { ok: true };
    });
  },
  // The toolbar popup lists the answers, so a wrong one can be changed.
  async chans() { return { ans: await answers() }; },
  // rd: this version of the app knows reading time. An older one would add it as Listening, so it waits.
  take(m) {
    return withQ(q => {
      giveBack(q);
      const w = q.w.splice(0, 200), t = [], ss = [], now = Date.now();
      // Whole minutes go to the app. A session that Save ended (fin), or over for 6 minutes, rounds 30 seconds or more up to a minute;
      // less carries over to the next session on the same day, site and channel.
      for (const [sid, p] of Object.entries(q.s)) {
        if (p.cat === 2 && !m.rd) continue;
        const g = group(p);
        let sec = p.sec + (q.r[g] || 0);
        delete q.r[g];
        let mins = Math.floor(sec / 60), rem = sec - mins * 60;
        const done = p.fin || now - p.end > 6 * 60e3;
        if (done && rem >= 30) { mins++; rem = 0; }
        // The last 10, newest last. (1.10.4 kept one, as {sid, m}.)
        if (mins) { const h = q.hm && !q.hm.sid ? q.hm : {}, n = (h[sid] || 0) + mins; delete h[sid]; h[sid] = n; for (const k of Object.keys(h).slice(0, -10)) delete h[k]; q.hm = h; }
        if (mins >= 1) ss.push({ sid, d: p.d, start: p.start, end: p.end, m: mins, src: p.src, t: p.t || p.name, ...(p.cat === 2 ? { cat: 2 } : {}) });
        if (done) { delete q.s[sid]; if (rem > 0) q.r[g] = rem; }
        else p.sec = rem;
      }
      for (const [g] of Object.entries(q.r)) if (g.slice(0, 10) < new Date(now - 2 * 864e5).toISOString().slice(0, 10)) delete q.r[g];
      for (const [id, s] of Object.entries(q.t)) {
        const mins = Math.floor(s / 60);
        if (mins < 1) continue;
        const [d, ...rest] = id.split('|');
        t.push({ id, d, t: rest.join('|'), m: mins });
        q.t[id] = s - mins * 60;
        if (q.t[id] <= 0) delete q.t[id];
      }
      if (!w.length && !t.length && !ss.length) return { tok: '' };
      const tok = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      q.out[tok] = { at: Date.now(), w, t, s: ss };
      return { tok, w, t, s: ss };
    });
  },
  ack(m) {
    return withQ(q => {
      const b = q.out[m.tok];
      if (!b) return { ok: false };
      delete q.out[m.tok];
      const nw = b.w.length, nm = b.t.reduce((p, x) => p + x.m, 0) + (b.s || []).reduce((p, x) => p + x.m, 0);
      q.last = Date.now();
      q.lastN = [nw ? nw + (nw === 1 ? ' word' : ' words') : '', nm ? nm + ' min' : ''].filter(Boolean).join(' and ');
      return { ok: true };
    });
  },
  // A second way to get a subtitle file, if the page couldn't fetch it itself. Netflix's file servers only.
  async fetchSub(m) {
    let u;
    try { u = new URL(m.url); } catch (e) { return { error: 'url' }; }
    if (u.protocol !== 'https:' || !/(^|\.)nflxvideo\.net$/.test(u.hostname)) return { error: 'host' };
    const r = await fetch(u.href);
    if (!r.ok) return { error: 'http-' + r.status };
    return { text: await r.text() };
  },
  async state() {
    const x = await XC.counts().catch(() => ({ words: 0, revs: 0 }));
    return withQ(q => { giveBack(q); const c = counts(q); c.words += x.words; c.revs = x.revs; return c; });
  }
};

chrome.tabs && chrome.tabs.onRemoved && chrome.tabs.onRemoved.addListener(id => tabMeta.delete(id));
chrome.runtime.onMessage.addListener((m, sender, send) => {
  // Only this extension's own pages and content scripts send messages here.
  if (sender.id !== chrome.runtime.id || !m || !handlers[m.k]) return false;
  Promise.resolve().then(() => handlers[m.k](m, sender)).then(send, e => send({ error: String(e && e.message || e) }));
  return true;
});
