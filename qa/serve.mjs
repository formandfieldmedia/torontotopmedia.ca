// GitHub Pages stand-in for local tests: static GET/HEAD, 301 to trailing slash for folders, 404.html for missing paths,
// 405 for POST (GitHub Pages runs no server code). Also a mock form endpoint (CORS, JSON) that records what it receives.
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
const ROOT = process.argv[2], PORT = +process.argv[3] || 8130, EP = +process.argv[4] || 8131, LOG = process.argv[5] || '/tmp/ep-log.jsonl';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const send = (req, res, code, file) => { const ext = path.extname(file); let body = fs.readFileSync(file); const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream' };
  if (/\.(html|css|js|json|xml|txt|svg|webmanifest)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); h['Content-Encoding'] = 'gzip'; }
  res.writeHead(code, h); res.end(req.method === 'HEAD' ? undefined : body); };
http.createServer((req, res) => { try {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { 'Content-Type': 'text/html' }); return res.end('<h1>405 Not Allowed</h1>'); }
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) { res.writeHead(400); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!u.endsWith('/')) { res.writeHead(301, { Location: u + '/' }); return res.end(); } if (fs.existsSync(path.join(f, 'index.html'))) return send(req, res, 200, path.join(f, 'index.html')); }
  else if (fs.existsSync(f)) return send(req, res, 200, f);
  else if (fs.existsSync(f + '.html')) return send(req, res, 200, f + '.html');
  return send(req, res, 404, path.join(ROOT, '404.html'));
  } catch (e) { try { res.writeHead(500); res.end(); } catch (e2) {} }
}).listen(PORT);
http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Accept, Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  let b = []; req.on('data', (c) => b.push(c)); req.on('end', () => { const raw = Buffer.concat(b).toString('utf8');
    fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), path: req.url, type: req.headers['content-type'], accept: req.headers.accept, origin: req.headers.origin, body: raw }) + '\n');
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); res.end('{"ok":true}'); });
}).listen(EP);
console.log('ghp', PORT, 'endpoint', EP);
