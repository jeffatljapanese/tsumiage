// Tsumiage extension: what netflix.js needs to know about the other players: Prime Video, Disney+, Hulu and HBO Max. On those sites netflix.js
// doesn't read a player's insides the way it does on Netflix. It copies the line the site draws, so it's always on time, also after an ad.
// Each site here says when its player is open, which video is playing, where its subtitles are drawn and what the show is called.
// players-page.js has the part that has to run inside the page (Prime Video's subtitle files, Disney+'s clock).
self.tsPlayer = (() => {
  const at = location.hostname, $ = (s, r) => (r || document).querySelector(s);
  const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  const area = el => { const r = el.getBoundingClientRect(); return r.width * r.height; };
  const site = (...d) => d.some(x => at === x || at.endsWith('.' + x));
  // Season and episode the short way, as on Netflix: S1E2 The name.
  const epOf = s => s.replace(/^(?:Season|S)\s*(\d+)\s*[,:·•]?\s*(?:Episode|Ep\.?|E)\s*(\d+)\s*[-–:·•.]?\s*/i, 'S$1E$2 ').trim().slice(0, 80);
  // The page's title without the site's name, for when the player doesn't say what's playing.
  const page = re => { const t = document.title.replace(re, '').replace(/^Watch\s+/i, '').replace(/\s+(?:Streaming Online|Online)$/i, '').trim(); return t.length > 1 ? t.slice(0, 120) : ''; };

  // Disney+ draws inside elements with a page of their own (shadow roots), so those are searched too.
  let deep = false, rs = [document], rsAt = 0;
  function roots() {
    if (!deep) return rs;
    const now = Date.now();
    if (now - rsAt < 2000) return rs;
    rsAt = now; rs = [document];
    for (let i = 0; i < rs.length && i < 60; i++) for (const el of rs[i].querySelectorAll('*')) if (el.shadowRoot && el.localName.includes('-')) rs.push(el.shadowRoot);
    return rs;
  }
  const all = sel => roots().flatMap(r => [...r.querySelectorAll(sel)]);

  const PV = '#dv-web-player,.webPlayerSDKContainer,.atvwebplayersdk-player-container';
  const S = site('amazon.com', 'primevideo.com') ? {
    id: 'pv', name: 'Prime Video', page: true,
    // The player opens over the show's own page, which has videos too (trailers), so the address doesn't say.
    on: () => [...document.querySelectorAll(PV)].some(e => area(e) > 40000),
    inside: v => !!v.closest(PV),
    // The text isn't always inside the overlay, so what's read is hidden itself too.
    lines: '.atvwebplayersdk-captions-text', hide: '.atvwebplayersdk-captions-text,.atvwebplayersdk-captions-overlay',
    show: () => ({ title: txt($('.atvwebplayersdk-title-text')), ep: epOf(txt($('.atvwebplayersdk-subtitle-text'))), sure: true })
  } : site('disneyplus.com') ? {
    id: 'dp', name: 'Disney+', page: true, deep: true,
    on: () => /\/(play|video)\//.test(location.pathname), vid: /\/(?:play|video)\/([\w-]+)/,
    lines: '[class*="subtitle-renderer-cue"]', hide: '[class*="subtitle-renderer-cue"]',
    show: () => ({ title: page(/\s*[|•-]\s*Disney\+.*$|^Disney\+\s*[|•-]\s*|^Disney\+$/i), ep: '' })
  } : site('hulu.com') ? {
    id: 'hu', name: 'Hulu',
    on: () => /^\/watch\//.test(location.pathname), vid: /^\/watch\/([\w-]+)/,
    inside: v => !/Preview/i.test(v.className),
    lines: '[class*="ClosedCaption"],.captions-layer,.caption-text-box', hide: '[class*="ClosedCaption"],.captions-layer,.caption-text-box',
    show() {
      const m = [...document.querySelectorAll('[data-testid="player-metadata"]')].find(e => !/^\s*UP NEXT/i.test(e.textContent));
      const title = m && txt($('span', m)), n = m && m.textContent.match(/S\d+\s*E\d+/);
      return title ? { title, ep: n ? n[0].replace(/\s+/g, '') : '', sure: true } : { title: page(/\s*[|•]\s*Hulu.*$|^Hulu\s*[|•-]\s*|^Hulu$/i), ep: '' };
    }
  } : site('hbomax.com') ? {
    id: 'hb', name: 'HBO Max',
    on: () => /\/(watch|play|player)(\/|$)/.test(location.pathname), vid: /\/(?:watch|play|player)\/([\w/-]+)/,
    lines: '[class*="CaptionWindow"],[class*="TextCue"],[data-testid="caption_renderer_overlay"]', hide: '[class*="CaptionWindow"],[class*="TextCue"],[data-testid="caption_renderer_overlay"]',
    // The page's title is the episode's name ("Gator"). The show's name stands over "S1 E1: Gator" in the player, while its buttons show.
    show() {
      const name = page(/\s*[|•-]\s*(?:HBO\s*)?Max.*$|^(?:HBO\s*)?Max\s*[|•-]\s*|^(?:HBO\s*)?Max$/i), EP = /^S\s*(\d+)\s*E\s*(\d+)\s*:?\s*(.*)$/i;
      if (name) for (const e of document.querySelectorAll('div,p,span,h1,h2,h3')) {
        if (e.childElementCount > 4 || e.textContent.length > 160) continue;
        const m = txt(e).match(EP);
        if (!m || m[3] !== name) continue;
        for (let p = e, i = 0; i < 4 && p; i++, p = p.parentElement) {
          const t = txt(p.previousElementSibling);
          if (t && t.length < 100 && !EP.test(t)) return { title: t, ep: 'S' + m[1] + 'E' + m[2] + ' ' + name, sure: true };
        }
      }
      return { title: name, ep: '' };
    }
  } : null;
  if (!S) return null;
  deep = !!S.deep;

  // The video that's playing: the biggest one in the player.
  function video() {
    let best = null, a = 0;
    for (const v of all('video')) { if (S.inside && !S.inside(v)) continue; const n = area(v); if (n > a) { a = n; best = v; } }
    return best;
  }

  // The line the site shows now, or null. Small letters over others are furigana, and are left out.
  function drawn() {
    const l = [], size = el => parseFloat(getComputedStyle(el).fontSize) || 0;
    const found = all(S.lines), boxes = found.filter(b => !found.some(o => o !== b && o.contains(b)));
    for (const b of boxes) {
      const bits = [], w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let block = b;
      while (w.nextNode()) {
        const n = w.currentNode;
        if (n.nodeType === 1) { if (n.localName === 'br') bits.push(null); continue; }
        const p = n.parentElement;
        if (!n.nodeValue.trim() || p.closest('rt,rp,style,script')) continue;
        // Lines in blocks of their own are lines too.
        const own = p.closest('div,p') || b;
        if (own !== block && b.contains(own)) { if (bits.length) bits.push(null); block = own; }
        bits.push([n.nodeValue, size(p)]);
      }
      const big = Math.max(0, ...bits.map(x => x ? x[1] : 0));
      let cur = '';
      for (const x of bits.concat(null)) { if (x) { if (!big || x[1] >= big * .62) cur += x[0]; } else { if (cur.trim()) l.push(cur.replace(/\s+/g, ' ').trim()); cur = ''; } }
    }
    const lines = l.filter((x, i) => l.indexOf(x) === i);
    return lines.length ? lines : null;
  }

  // Hides the site's own subtitles while ours show. A shadow root needs a style of its own.
  const styles = new Map();
  function hide(on) {
    if (!on) { for (const s of styles.values()) s.remove(); styles.clear(); return; }
    for (const r of roots()) {
      let s = styles.get(r);
      if (!s) { s = document.createElement('style'); s.textContent = S.hide + '{opacity:0!important}'; styles.set(r, s); }
      if (!s.isConnected) (r === document ? document.head || document.documentElement : r).append(s);
    }
  }
  // What's on the full screen shows only what's inside it, and an element with a shadow root shows only what's in there.
  const home = () => { const f = document.fullscreenElement; return f ? f.shadowRoot || f : document.body; };
  // Which video this is, for the subtitle file added to it.
  function key(title, ep) {
    const m = S.vid && location.pathname.match(S.vid);
    return m ? S.id + '|' + m[1] : title ? S.id + '|' + title + '|' + ep : '';
  }
  return { id: S.id, name: S.name, page: !!S.page, on: S.on, show: S.show, epOf, video, drawn, hide, home, key };
})();
