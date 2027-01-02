// Tsumiage extension: the toolbar popup. It shows what applies to the page the student is on. The rest is under
// All settings. What's waiting to go into the app shows only when something is.
const D = { look: true, log: true, furi: true, pause: true, hover: true, yt: true, cr: true, tw: true, read: true };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bare = h => h.replace(/^www\./, '');
const send = m => chrome.runtime.sendMessage(m).catch(() => null);
const get = async (k, d) => (await chrome.storage.local.get(k))[k] || d;

// Sites with a switch of their own for video time. log is Netflix's.
const VIDEO = [[/(^|\.)netflix\.com$/, 'log', 'Netflix'], [/(^|\.)youtube(-nocookie)?\.com$/, 'yt', 'YouTube'], [/(^|\.)crunchyroll\.com$/, 'cr', 'Crunchyroll'], [/(^|\.)twitch\.tv$/, 'tw', 'Twitch']];
const APP = /(^|\.)(atljapanese\.com|github\.io)$/;
// The websites in the app's Immersion tab, with lookups on from the start. The list is in scripts.js.
const LISTED = tsScripts.looks;
const READS = tsScripts.reads;
const listed = h => LISTED.find(d => h === d || h.endsWith('.' + d));
// Prime Video, Disney+, Hulu and HBO Max: tapping is on from the start, and time is counted show by show.
const PLAYS = [['primevideo.com', 'Prime Video'], ['amazon.com', 'Prime Video', /^\/gp\/video\//], ['disneyplus.com', 'Disney+'], ['hulu.com', 'Hulu'], ['hbomax.com', 'HBO Max'], ['play.hbomax.com', 'HBO Max']];
const NETFLIX = /(^|\.)netflix\.com$/, TADOKU = /(^|\.)tadoku\.org$/;

// The page the student is on. On Firefox for Android the toolbar popup can open as a tab of its own, so the page
// is then the last web page they had open.
async function pageTab() {
  let tab = null;
  try { [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); } catch (e) {}
  if (tab && /^https?:/.test(tab.url || '')) return tab;
  try { const all = (await chrome.tabs.query({})).filter(t => /^https?:/.test(t.url || '')); all.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0)); return all[0] || tab; } catch (e) { return tab; }
}

let u = null, tab = null, own = null, play = null, show = null; // the page's address, its tab, its entry in VIDEO or PLAYS, and what's playing
const tip = t => { $('tip').textContent = t; $('tip').hidden = !t; };

async function draw() {
  const s = Object.assign({}, D, await get('set', {})), sites = await get('sites', []), looks = await get('looks', []);
  document.querySelectorAll('[data-set]').forEach(el => { el.checked = !!s[el.dataset.set]; });
  const list = (a, kind) => a.map(x => `<div class="row"><span>${esc(bare(x.host))}</span><button class="lnk" data-kind="${kind}" data-host="${esc(x.host)}" aria-label="Remove ${esc(bare(x.host))}">Remove</button></div>`).join('');
  $('sites').innerHTML = list(sites, 'site');
  $('lkSites').innerHTML = list(looks, 'look');
  if (!u) return;
  const L = listed(u.hostname);
  $('lkHere').checked = L ? !(await get('lookOff', [])).includes(L) : looks.some(x => x.host === u.hostname);
  // On the reading websites, and on a site that lookups were turned on for.
  $('rdRow').hidden = !(READS.some(d => u.hostname === d || u.hostname.endsWith('.' + d)) || looks.some(x => x.host === u.hostname));
  $('ctHere').checked = own ? !!s[own[1]] : show ? !!((await get('ans', {}))[show.key] || {}).ja : sites.some(x => x.host === u.hostname);
}
async function put(k, v) { await chrome.storage.local.set({ set: Object.assign({}, D, await get('set', {}), { [k]: v }) }); draw(); }
document.querySelectorAll('[data-set]').forEach(el => { el.onchange = () => put(el.dataset.set, el.checked); });
document.querySelector('details').onclick = async e => {
  const { kind, host } = e.target.dataset;
  if (kind) { await send({ k: 'siteOff', kind, host }); draw(); }
};

// Turns this site on or off. The browser asks the student to allow the site, and that can close this popup, so the
// background worker knows what was asked for and finishes it (siteAsk). Nothing may come before request(), since the
// browser only takes it straight from the click.
function here(box, kind) {
  box.onchange = async () => {
    const m = { kind, host: u.hostname, origin: u.origin, tab: tab.id };
    tip('');
    if (!box.checked) { await send(Object.assign({ k: 'siteOff' }, m)); return draw(); }
    send(Object.assign({ k: 'siteAsk' }, m));
    let yes = false;
    try { yes = await chrome.permissions.request({ origins: [u.origin + '/*'] }); } catch (e) {}
    if (!yes) { send({ k: 'siteNo' }); return draw(); }
    const r = await send(Object.assign({ k: 'siteOn' }, m));
    await draw();
    if (!r || !r.ok) tip("That didn't work. Try again.");
    else if (!r.live) tip('Reload the page to start.');
  };
}

async function start() {
  tab = await pageTab();
  // Nothing runs until the student has read what it reads and pressed Turn on (welcome.html).
  if (!(await get('agreed', 0))) {
    $('wait').innerHTML = 'The extension is off.<br><button id="open">Turn on</button>'; $('wait').hidden = false; $('all').hidden = true;
    $('open').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
    return;
  }
  chansDraw(); wait();
  try { u = new URL(tab.url); } catch (e) {}
  if (!u || !/^https?:$/.test(u.protocol) || APP.test(u.hostname)) { u = null; tip('Open a page with Japanese text or video, then click here again.'); return draw(); }
  own = VIDEO.find(v => v[0].test(u.hostname)) || null;
  play = PLAYS.find(p => (u.hostname === p[0] || u.hostname === 'www.' + p[0]) && (!p[2] || p[2].test(u.pathname))) || null;
  $('here').textContent = own ? own[2] : play ? play[1] : bare(u.hostname);
  const nf = NETFLIX.test(u.hostname), td = TADOKU.test(u.hostname);
  $('nf').hidden = !nf && !play;
  $('lkRow').hidden = nf || td || !!play;
  $('ctRow').hidden = false;
  if (nf) tip('Turn on Japanese subtitles first. Point at the top of the video for the timer. Hold Shift and point to look up without pausing.');
  if (play) {
    // A site the student had already added by hand keeps its switch, which counts everything there.
    const old = (await get('sites', [])).some(x => x.host === u.hostname);
    if (!old) try { show = await chrome.tabs.sendMessage(tab.id, { k: 'show' }, { frameId: 0 }); } catch (e) {}
    $('ctRow').hidden = !old && !show;
    if (show) document.querySelector('label[for=ctHere]').textContent = 'Count ' + show.name + ' as Listening';
    tip("Turn on Japanese subtitles, or move the mouse over the video and press Add subtitles for a file you have. Point at the top of the video for the timer. Hold Shift and point to look up without pausing.");
  }
  if (td) tip("To look up a word, press Read text on a book's page.");
  const L = listed(u.hostname);
  if (L) $('lkHere').onchange = async () => { const off = (await get('lookOff', [])).filter(x => x !== L); await chrome.storage.local.set({ lookOff: $('lkHere').checked ? off : off.concat(L) }); draw(); };
  else here($('lkHere'), 'look');
  if (own) $('ctHere').onchange = () => put(own[1], $('ctHere').checked);
  else if (show) $('ctHere').onchange = async () => { await send({ k: 'answer', key: show.key, name: show.name, ja: $('ctHere').checked }); draw(); chansDraw(); };
  else here($('ctHere'), 'site');
  draw();
}

// Channels and series the student said are or aren't in Japanese, so a wrong answer can be changed.
async function chansDraw() {
  const r = await chrome.runtime.sendMessage({ k: 'chans' });
  const ans = (r && r.ans) || {};
  const keys = Object.keys(ans).sort((a, b) => ans[b].at - ans[a].at);
  $('chans').hidden = !keys.length;
  $('chlist').innerHTML = keys.map(k => `<div class="row"><span title="${esc(ans[k].src)}">${esc(ans[k].name || k)} <span class="mute">${esc(ans[k].src)}</span></span><select data-k="${esc(k)}"><option value="1"${ans[k].ja ? ' selected' : ''}>Japanese</option><option value="0"${ans[k].ja ? '' : ' selected'}>Not Japanese</option></select></div>`).join('');
}
$('chlist').onchange = e => {
  const k = e.target.dataset.k;
  if (k) chrome.runtime.sendMessage({ k: 'answer', key: k, ja: e.target.value === '1' });
};

// Words and minutes that haven't reached the app yet.
async function wait() {
  const r = await send({ k: 'state' }), el = $('wait');
  if (!r || r.error) return;
  const parts = [r.words ? r.words + (r.words === 1 ? ' word' : ' words') : '', r.revs ? r.revs + (r.revs === 1 ? ' review' : ' reviews') : '', r.mins ? r.mins + ' min' : ''].filter(Boolean);
  // Without a copy of the student's cards, every word looks new and nothing gets a color.
  const none = !parts.length && !(await get('copyAt', 0));
  el.innerHTML = (none ? "Your cards aren't here yet. Open Tsumiage in this browser to bring them in.<br><button id=\"open\">Open Tsumiage</button>" : '') + (parts.length ? `<b>${parts.join(' and ')}</b> will go in when you open Tsumiage.<br><button id="open">Open Tsumiage</button>` : '')
    + (r.waiting ? `<p class="mute">${r.waiting} min waits for you to say whether a channel is in Japanese.</p>` : '');
  el.hidden = !el.innerHTML;
  const b = $('open');
  if (b) b.onclick = () => chrome.tabs.create({ url: 'https://tsumiage.atljapanese.com/' });
}
start();
