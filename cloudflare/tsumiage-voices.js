// Serves Tsumiage's word recordings from the voices bucket at /<voice>/<reading>.mp3, for example /nemo-f1/たべる.mp3,
// and the Tadoku books at /tadoku/<page id>.zip (Tadoku's pages, unchanged, with their text beside them; CC BY-NC-ND 4.0, NPO多言語多読).
// Deployed with its R2 bucket binding VOICES by .github/workflows/workers.yml (or by hand: paste this file into a Worker, then
// Settings > Bindings > R2 bucket VOICES). The app reads the Worker's address from audio/voices.json ("base").
// Only reads are possible here; recordings are uploaded by the Word audio workflow (tools/voicevox_make.py).
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': '*' };
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Not allowed', { status: 405, headers: cors });
    const key = decodeURIComponent(new URL(req.url).pathname.slice(1));
    const book = /^tadoku\/\d+\.zip$/.test(key);
    if (!book && !/^[a-z0-9-]+\/[^/]+\.mp3$/.test(key)) return new Response('Not found', { status: 404, headers: cors });
    // Phones ask for audio in byte ranges (Safari needs this), and browsers revalidate with If-None-Match.
    const obj = await env.VOICES.get(key, { range: req.headers, onlyIf: req.headers });
    if (!obj) return new Response('Not found', { status: 404, headers: cors });
    const h = new Headers(cors);
    obj.writeHttpMetadata(h);
    h.set('Content-Type', book ? 'application/zip' : 'audio/mpeg');
    // A book can be made again with corrected text, so it isn't kept as long. The app saves the copy it opened.
    h.set('Cache-Control', book ? 'public, max-age=86400' : 'public, max-age=31536000, immutable');
    h.set('ETag', obj.httpEtag);
    h.set('Accept-Ranges', 'bytes');
    if (!('body' in obj)) return new Response(null, { status: 304, headers: h });
    let status = 200;
    if (req.headers.has('range') && obj.range) {
      // R2 can hand back a range with suffix present but undefined, so test the values, not the keys (a 'suffix' in r test
      // gave "bytes NaN-..." and phones then refused to play the file).
      const r = obj.range, size = obj.size;
      const start = r.suffix != null ? Math.max(0, size - r.suffix) : (r.offset || 0);
      const end = r.suffix != null ? size - 1 : (r.length != null ? Math.min(size, start + r.length) - 1 : size - 1);
      h.set('Content-Range', `bytes ${start}-${end}/${size}`);
      h.set('Content-Length', String(end - start + 1));
      status = 206;
    } else h.set('Content-Length', String(obj.size));
    return new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
  },
};
