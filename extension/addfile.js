// Tsumiage extension: Add subtitles, on Prime Video, Disney+, Hulu and HBO Max (netflix.js). The student picks a subtitle file they have, or drops it
// on the video, and its lines show as the tappable ones. The file is read here and kept in this browser, for that video only.
// tsFile(o) gives {cues, d, load(key), draw(on), open, el, btn}. btn goes in the clock at the top (netflix.js), and el, what it opens, drops down under it. d is how many seconds later the lines come than the file says.
// I hear it and I see it line the lines up with two clicks, like VLC's (subMark in src/immersion.js is the same for the app's players).
// o.root: the shadow root it goes in. o.now(): where the video is, in seconds. o.can(): a player is open. o.changed(): other lines or another timing. o.note(text): says something on the video. o.draw(): draws the clock again.
function tsFile(o) {
  const KEEP = 20, JA = /[ぁ-ゖァ-ヺ]/;
  const F = { cues: [], d: 0, open: false, el: null, btn: null, load, draw };
  let key = '', name = '', n = 0, mk = {};
  const get = k => chrome.storage.local.get(k).then(g => g[k]).catch(() => null);

  const el = F.el = document.createElement('div');
  el.className = 'sub';
  el.innerHTML = `<style>
.sub{position:fixed;left:50%;transform:translateX(-50%);top:66px;width:max-content;max-width:min(290px,92vw);font:500 13px/1.4 system-ui,sans-serif;color:#f3f0ea}
.sub [hidden],.drop[hidden]{display:none}
.sub button{all:unset;box-sizing:border-box;cursor:pointer;font:500 13px/1.2 system-ui,sans-serif;color:#f3f0ea;white-space:nowrap}
.sub button:hover{background:rgb(44,44,58)}
.sub button:focus-visible{outline:2px solid #f7c873;outline-offset:2px}
.sbx{pointer-events:auto;padding:12px 14px;border-radius:12px;background:rgba(20,20,28,.92)}
.sbx b{display:block;font-weight:600;overflow-wrap:anywhere}
.sbx span{color:#c9c4d6}
.sbr{display:flex;align-items:center;gap:6px;margin-top:10px}
.sbx button{background:#33384f;border-radius:8px;padding:8px 10px}
.sub .sbk button[aria-pressed=true]{background:#f7c873;color:#1b1b26}
.sbk button{flex:1;text-align:center}
.sbx p{margin:8px 0 0;color:#c9c4d6}
.sbx output{flex:1;text-align:center;font-variant-numeric:tabular-nums;min-width:74px}
.drop{position:fixed;inset:0;display:grid;place-items:center;font:600 20px/1.4 system-ui,sans-serif;color:#f3f0ea;background:rgba(20,20,28,.7);border:3px dashed #f7c873}
</style>
<div class="sbx" hidden><b></b><span></span>
<div class="sbr sbk" role="group" aria-label="Line up the subtitles"><button type="button" data-m="h" title="Click when you hear a line">I hear it</button><button type="button" data-m="s" title="Click when that same line shows">I see it</button></div><p></p>
<div class="sbr" role="group" aria-label="Timing"><button type="button" data-d="-1" aria-label="1 second earlier">−1</button><button type="button" data-d="-.1" aria-label="0.1 seconds earlier">−0.1</button><output></output><button type="button" data-d=".1" aria-label="0.1 seconds later">+0.1</button><button type="button" data-d="1" aria-label="1 second later">+1</button></div>
<div class="sbr"><button type="button" data-a="pick">Use another file</button><button type="button" data-a="gone">Remove</button></div></div>
<input type="file" accept=".srt,.vtt,.ass,.ssa" hidden>`;
  const drop = document.createElement('div');
  drop.className = 'drop'; drop.hidden = true; drop.textContent = 'Drop the subtitle file here';
  const $ = s => el.querySelector(s), box = $('.sbx'), inp = $('input');
  const btn = F.btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sbo'; btn.hidden = true;
  o.root.append(el, drop);

  const late = () => F.d ? Math.abs(F.d).toFixed(1) + ' s ' + (F.d > 0 ? 'later' : 'earlier') : 'File’s timing';
  function draw(on) {
    if (!on) F.open = false;
    btn.hidden = !on;
    btn.textContent = F.cues.length ? 'Subtitles & timing' : 'Add subtitles';
    btn.setAttribute('aria-expanded', F.cues.length ? F.open : 'false');
    box.hidden = !(F.open && F.cues.length);
    if (box.hidden) return;
    $('.sbx b').textContent = name;
    $('.sbx span').textContent = F.cues.length + (F.cues.length === 1 ? ' line' : ' lines');
    $('output').textContent = late();
    for (const b of el.querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', mk[b.dataset.m] != null);
    $('.sbx p').textContent = mk.h != null ? 'Now click “I see it” when that line shows.' : mk.s != null ? 'Now click “I hear it” when it’s spoken.' : 'Too early or late? Click both for the same line.';
  }

  // ---------- the file ----------
  // Older Japanese files aren't always UTF-8.
  function decode(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('shift_jis').decode(b); }
  }
  const set = c => {
    F.cues = c.map(x => ({ b: x[0], e: x[1], plain: x[2], lines: x[2].split('\n').map(l => [{ b: l }]) }));
    o.changed();
  };
  async function take(file) {
    if (!file || !key) return;
    const k = key;
    let c = [];
    try { if (file.size < 5e6) c = tsSubs(decode(await new Response(file).arrayBuffer())).map(x => [x.s, x.e, x.t.split('\n').map(l => l.trim()).filter(Boolean).join('\n')]).filter(x => x[2]); } catch (e) {}
    if (k !== key) return;
    if (!c.length) return o.note('That file has no subtitle lines Tsumiage can read. Use an .srt, .vtt or .ass file.');
    if (!c.some(x => JA.test(x[2]))) return o.note("There's no Japanese in that file.");
    name = file.name; F.d = 0; mk = {};
    set(c);
    o.note(`Added ${c.length} ${c.length === 1 ? 'line' : 'lines'} from ${name}. Too early or late? Press Subtitles & timing.`);
    if (!(await save(k, { n: name, d: 0, c }))) o.note("The lines are on, but there's no room to keep the file for next time.");
  }
  // Files are kept one by one, the last 20 used. subs lists them, oldest first.
  async function save(k, v) {
    try {
      const l = (await get('subs') || []).filter(x => x !== k).concat(k);
      await chrome.storage.local.set({ ['sub|' + k]: v, subs: l.slice(-KEEP) });
      if (l.length > KEEP) await chrome.storage.local.remove(l.slice(0, -KEEP).map(x => 'sub|' + x));
      return true;
    } catch (e) { return false; }
  }
  async function load(k) {
    if (k === key) return;
    key = k; name = ''; F.d = 0; mk = {}; F.open = false;
    if (F.cues.length) set([]);
    const v = k && await get('sub|' + k);
    if (!v || k !== key || F.cues.length) return;
    name = v.n; F.d = +v.d || 0;
    set(v.c);
  }
  async function gone() {
    const k = key;
    name = ''; F.d = 0; mk = {}; F.open = false;
    set([]);
    try { await chrome.storage.local.set({ subs: (await get('subs') || []).filter(x => x !== k) }); await chrome.storage.local.remove('sub|' + k); } catch (e) {}
  }
  let saveT = 0;
  // A line was heard (h) or seen (s). The lines move by the difference. s is kept as the time in the file, so a nudge in between doesn't matter.
  function mark(b) {
    mk[b] = b === 's' ? o.now() - F.d : o.now();
    if (mk.h == null || mk.s == null) return;
    const d = mk.h - mk.s;
    mk = {};
    shift(d - F.d);
  }
  function shift(d) {
    F.d = Math.round((F.d + d) * 10) / 10 || 0;
    o.changed();
    const k = key, v = F.d;
    clearTimeout(saveT);
    saveT = setTimeout(async () => { const x = await get('sub|' + k); if (x) { x.d = v; save(k, x); } }, 400);
  }

  // ---------- the button, the keys and dropping a file ----------
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    // The player's own keys, like Space, would press the button again.
    b.blur();
    if (b.dataset.a === 'pick') inp.click();
    else if (b.dataset.a === 'gone') gone();
    else if (b.dataset.m) mark(b.dataset.m);
    else if (b.dataset.d) shift(+b.dataset.d);
    o.draw();
  });
  btn.addEventListener('click', () => { btn.blur(); if (F.cues.length) F.open = !F.open; else inp.click(); o.draw(); });
  inp.addEventListener('change', () => { const f = inp.files[0]; inp.value = ''; take(f); });
  // Z and X move the lines, as in the app.
  window.addEventListener('keydown', e => {
    if (!F.cues.length || !o.can() || e.ctrlKey || e.metaKey || e.altKey || !/^[zx]$/i.test(e.key)) return;
    const t = e.composedPath()[0];
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ''))) return;
    e.stopImmediatePropagation(); e.preventDefault();
    shift(/x/i.test(e.key) ? .1 : -.1);
    o.note(F.d ? 'Subtitles ' + late() : 'Subtitles back on their own timing');
  }, true);
  const files = e => o.can() && key && e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  const over = on => { clearTimeout(n); drop.hidden = !on; if (on) { n = setTimeout(() => over(false), 600); } };
  for (const t of ['dragenter', 'dragover']) window.addEventListener(t, e => { if (files(e)) { e.preventDefault(); e.stopPropagation(); over(true); } }, true);
  window.addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); e.stopPropagation(); over(false); take(e.dataTransfer.files[0]); }, true);
  return F;
}
