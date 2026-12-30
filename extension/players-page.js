// Tsumiage extension: the part for Prime Video and Disney+ that has to run inside the page. It listens to what the site's own player downloads
// and asks for nothing itself, except a subtitle file the player was given the address of. netflix.js asks it questions, as it asks page.js on Netflix.
(() => {
  if (window.__tsumiagePage) return;
  window.__tsumiagePage = true;
  const disney = /(^|\.)disneyplus\.com$/.test(location.hostname);
  // Prime Video: the videos the player has loaded, newest first, with the subtitle files each one has. Disney+: what's playing.
  const vids = [];
  let show = null;
  const WANT = disney ? /\/playerExperience\b/i : /PlaybackResources/i;

  // The list of subtitle files sits somewhere in the answer under subtitleUrls, so this looks for that name, not for a fixed path.
  function find(o, name, d = 0) {
    if (!o || typeof o !== 'object' || d > 7) return null;
    if (o[name] && typeof o[name] === 'object') return o[name];
    for (const k of Object.keys(o)) { const r = find(o[k], name, d + 1); if (r) return r; }
    return null;
  }
  const S = x => typeof x === 'string' ? x.slice(0, 200) : '';
  function take(url, text) {
    let j;
    try { j = JSON.parse(text); } catch (e) { return; }
    if (disney) { const p = find(j, 'playerExperience'); if (p && typeof p.title === 'string') show = { title: S(p.title), ep: S(p.subtitle) }; return; }
    const l = find(j, 'subtitleUrls');
    if (!Array.isArray(l)) return;
    let id = '';
    try { id = new URL(url, location.href).searchParams.get('titleId') || ''; } catch (e) {}
    const c = find(j, 'catalog') || {};
    const v = {
      id: id || String(Date.now()), title: S(c.seriesTitle) || S(c.title), ep: c.seriesTitle && c.episodeNumber != null ? 'S' + (c.seasonNumber || 1) + 'E' + c.episodeNumber + (c.title ? ' ' + S(c.title) : '') : '',
      tracks: l.filter(t => t && typeof t.url === 'string' && /^https:/.test(t.url)).map(t => ({ url: t.url, lang: S(t.languageCode).toLowerCase(), cc: /sdh|caption/i.test(S(t.type) + ' ' + S(t.displayName)) })).filter(t => /^(ja|en)\b/.test(t.lang))
    };
    const i = vids.findIndex(x => x.id === v.id);
    if (i >= 0) vids.splice(i, 1);
    vids.unshift(v);
    vids.length = Math.min(vids.length, 5);
  }

  // Only a copy of the answer is read, and only of those addresses. If anything goes wrong here, the site's own call goes on as it was.
  const fetch0 = window.fetch;
  window.fetch = function (...a) {
    const r = fetch0.apply(this, a);
    try {
      const u = String(a[0] && a[0].url || a[0]);
      if (WANT.test(u)) r.then(x => x.clone().text()).then(t => take(u, t)).catch(() => {});
    } catch (e) {}
    return r;
  };
  const open0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...a) {
    try {
      const u = String(a[1]);
      if (WANT.test(u)) this.addEventListener('load', () => {
        try { take(u, this.responseType === '' || this.responseType === 'text' ? this.responseText : this.responseType === 'json' ? JSON.stringify(this.response) : ''); } catch (e) {}
      }, { once: true });
    } catch (e) {}
    return open0.apply(this, a);
  };

  // Disney+'s own player: the time in the show, which isn't the video element's time, and pause and play.
  function player() {
    for (const n of ['disney-web-player-ui', 'disney-web-player']) {
      const el = document.querySelector(n), p = el && (el.mediaPlayerApi || el.mediaPlayer);
      if (p && p.timeline) return p;
    }
    return null;
  }

  const reply = (id, o) => document.dispatchEvent(new CustomEvent('tsumiage:reply', { detail: JSON.stringify(Object.assign({ id }, o)) }));
  document.addEventListener('tsumiage:ask', async e => {
    let m;
    try { m = JSON.parse(e.detail); } catch (x) { return; }
    if (!m || typeof m !== 'object') return;
    try {
      if (m.q === 'info') {
        const p = disney && player(), ms = p && p.timeline.info && p.timeline.info.playheadPositionMs;
        return reply(m.id, { ok: true, vids, show, ms: typeof ms === 'number' && isFinite(ms) ? ms : null });
      }
      if (m.q === 'file') {
        if (!vids.some(v => v.tracks.some(t => t.url === m.url))) return reply(m.id, { error: 'url' });
        const r = await fetch0.call(window, m.url);
        return reply(m.id, r.ok ? { text: await r.text() } : { error: 'http-' + r.status });
      }
      if (m.q === 'pause' || m.q === 'play') {
        const p = disney && player();
        if (p && typeof p[m.q] === 'function') { p[m.q](); return reply(m.id, { ok: true }); }
        return reply(m.id, { ok: false });
      }
    } catch (x) {
      reply(m.id, { error: String(x && x.message || x) });
    }
  });
})();
