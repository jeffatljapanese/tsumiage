// Tsumiage's Tatoeba helper (Cloudflare Worker).
// Keeps copies of Tatoeba sentence lists and recordings so Tsumiage loads them fast and they keep playing when Tatoeba is slow or down.
//   GET /v1/sentences?...  the same search as https://api.tatoeba.org/v1/sentences, kept 7 days
//   GET /audio/ID?s=SID    recording ID as mp3, kept 30 days (SID, the sentence number, lets it use Tatoeba's older address too)
// Optional KV namespace bound as TB: keeps a lasting copy, used when Tatoeba doesn't answer. Without it, Cloudflare's cache alone is used.
// Only Tsumiage's own address (and ALLOW, a comma list, for testing) can read sentence lists.
// Sentences are CC BY 2.0 FR; each recording keeps its speaker's licence. Only recordings Tatoeba allows outside its site are served.

const TB = 'https://api.tatoeba.org';
const ORIGINS = ['https://tsumiage.atljapanese.com'];
const DAY = 86400;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const allowed = ORIGINS.concat(String(env.ALLOW || '').split(',').map(s => s.trim()).filter(Boolean));
    const cors = allowed.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Only GET', { status: 405 });

    if (url.pathname === '/v1/sentences') {
      if (!cors['Access-Control-Allow-Origin']) return new Response('Not allowed', { status: 403 });
      if (url.search.length > 600) return new Response('Too long', { status: 414 });
      return withCors(await sentences(url, env, ctx), cors);
    }
    const m = /^\/audio\/(\d{1,12})$/.exec(url.pathname);
    if (m) {
      const sid = /^\d{1,12}$/.test(url.searchParams.get('s') || '') ? url.searchParams.get('s') : '';
      return withCors(await audio(m[1], sid, req, env, ctx), cors);
    }
    if (url.pathname === '/') return new Response('Tsumiage Tatoeba helper', { headers: { 'Content-Type': 'text/plain' } });
    return new Response('Not found', { status: 404 });
  }
};

function withCors(r, cors) {
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(cors)) h.set(k, v);
  return new Response(r.body, { status: r.status, headers: h });
}

// The cache key is the search itself, so every student asking for the same word gets the same saved list.
async function sentences(url, env, ctx) {
  const key = new Request('https://tb-cache/v1/sentences' + url.search);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit;
  const kvKey = 'q:' + url.search;
  let body = null;
  try {
    const r = await fetch(TB + '/v1/sentences' + url.search, { headers: { 'Accept': 'application/json', 'User-Agent': 'Tsumiage-Tatoeba-helper' }, cf: { cacheTtl: 0 } });
    if (r.ok) body = await r.text();
  } catch (e) {}
  if (body !== null) {
    if (env.TB) ctx.waitUntil(env.TB.put(kvKey, body, { expirationTtl: 60 * DAY }).catch(() => {}));
  } else if (env.TB) {
    body = await env.TB.get(kvKey).catch(() => null);
  }
  if (body === null) return new Response('{"error":"Tatoeba did not answer"}', { status: 502, headers: { 'Content-Type': 'application/json' } });
  const out = new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=' + 7 * DAY } });
  ctx.waitUntil(cache.put(key, out.clone()));
  return out;
}

// Tatoeba serves recordings at /v1/audios/ID/file. Its older address, audio.tatoeba.org/sentences/jpn/SID.mp3, is tried second.
async function audio(id, sid, req, env, ctx) {
  const key = new Request('https://tb-cache/audio/' + id);
  const cache = caches.default;
  let buf = null;
  const hit = await cache.match(key);
  if (hit) buf = await hit.arrayBuffer();
  if (!buf && env.TB) buf = await env.TB.get('a:' + id, 'arrayBuffer').catch(() => null);
  if (!buf) {
    const tries = [TB + '/v1/audios/' + id + '/file'];
    if (sid) tries.push('https://audio.tatoeba.org/sentences/jpn/' + sid + '.mp3');
    for (const u of tries) {
      try {
        const r = await fetch(u, { headers: { 'User-Agent': 'Tsumiage-Tatoeba-helper' } });
        const t = r.headers.get('Content-Type') || '';
        if (r.ok && !/text|json/.test(t)) { buf = await r.arrayBuffer(); break; }
      } catch (e) {}
    }
    if (!buf || buf.byteLength < 100) return new Response('No recording', { status: 404, headers: { 'Cache-Control': 'public, max-age=3600' } });
    const save = new Response(buf, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=' + 30 * DAY } });
    ctx.waitUntil(cache.put(key, save));
    if (env.TB && buf.byteLength < 5e6) ctx.waitUntil(env.TB.put('a:' + id, buf).catch(() => {}));
  }
  // Safari asks for byte ranges before it plays, so answer them.
  const size = buf.byteLength;
  const head = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=' + 30 * DAY };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
  if (range && (range[1] || range[2])) {
    let start, end;
    if (range[1]) { start = +range[1]; end = range[2] ? Math.min(+range[2], size - 1) : size - 1; }
    else { start = Math.max(0, size - +range[2]); end = size - 1; }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { ...head, 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), { status: 206, headers: { ...head, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
  }
  return new Response(req.method === 'HEAD' ? null : buf, { headers: { ...head, 'Content-Length': String(size) } });
}
