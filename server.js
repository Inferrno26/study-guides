// Tiny zero-dependency static server for the hotel pages.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');

const PORT = process.env.PORT || 3000, ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };

// Load and compress every file once at startup. Only these files can be served.
const files = new Map();
(function walk(dir, url) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { walk(full, `${url}${e.name}/`); continue; }
    const body = fs.readFileSync(full);
    files.set(url + e.name, { body, gz: zlib.gzipSync(body), type: TYPES[path.extname(e.name)] || 'application/octet-stream', tag: `"${crypto.createHash('sha1').update(body).digest('hex').slice(0, 16)}"` });
  }
})(ROOT, '/');
files.set('/robots.txt', (b => ({ body: b, gz: zlib.gzipSync(b), type: 'text/plain; charset=utf-8', tag: '"robots"' }))(Buffer.from('User-agent: *\nDisallow: /\n'))); // people with the link, not search engines

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
  let name; try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (files.has(name + '/index.html')) { res.writeHead(302, { Location: name + '/' }); return res.end(); }
  const f = files.get(name.endsWith('/') ? name + 'index.html' : name);
  if (!f) { if (path.extname(name)) { res.writeHead(404); return res.end('Not found'); } res.writeHead(302, { Location: '/' }); return res.end(); } // old study-guide links land on the walkthrough
  const head = { 'Content-Type': f.type, 'Cache-Control': 'no-cache', ETag: f.tag, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow', Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); }
  const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || ''), body = gzip ? f.gz : f.body;
  if (gzip) head['Content-Encoding'] = 'gzip'; head['Content-Length'] = body.length;
  res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : body);
}).listen(PORT, () => console.log(`Hotel pages on port ${PORT}`));
