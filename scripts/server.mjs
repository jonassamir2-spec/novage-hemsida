import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const MIRROR = path.join(ROOT, 'mirror');
const SITE = path.join(MIRROR, 'activetheory.net');
const PORT = process.env.PORT || 8787;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.ktx2': 'image/ktx2', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.vs': 'text/plain',
  '.fs': 'text/plain', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon',
};
const mime = (p) => MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';

// rewrite absolute external hosts in text assets to local /__ext/<host>/ prefix
function rewrite(buf) {
  let s = buf.toString('utf8');
  s = s.replaceAll('https://storage.googleapis.com/', '/__ext/storage.googleapis.com/');
  s = s.replaceAll('https://us-central1-at-services.cloudfunctions.net/', '/__ext/us-central1-at-services.cloudfunctions.net/');
  s = s.replaceAll('https://backend-dot-activetheory-v6.uc.r.appspot.com/', '/__ext/backend/');
  return Buffer.from(s, 'utf8');
}

// resolve a request pathname (no query) to a file on disk, with .q<hash> fallback
function resolveFile(baseDir, pathname) {
  let rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const direct = path.join(baseDir, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  // fallback: match <base>.q<hash><ext> (query-string cache-busted files)
  const dir = path.dirname(direct);
  const ext = path.extname(direct);
  const base = path.basename(direct, ext);
  if (fs.existsSync(dir)) {
    const hit = fs.readdirSync(dir).find(f => f.startsWith(base + '.q') && f.endsWith(ext));
    if (hit) return path.join(dir, hit);
    // also: file saved WITH a query hash but requested plain, or vice versa
    const any = fs.readdirSync(dir).find(f => f === base + ext);
    if (any) return path.join(dir, any);
    // image format fallback: requested .jpg but we have .ktx2/.png/.webp sibling
    if (['.jpg', '.jpeg', '.png', '.webp', '.ktx2'].includes(ext.toLowerCase())) {
      const sib = fs.readdirSync(dir).find(f => {
        const fe = path.extname(f).toLowerCase();
        return path.basename(f, fe) === base && ['.ktx2', '.png', '.jpg', '.jpeg', '.webp'].includes(fe);
      });
      if (sib) return path.join(dir, sib);
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  // parse from raw req.url — new URL() mis-reads leading "//" as protocol-relative host
  let raw = req.url.split('?')[0];
  raw = raw.replace(/\/{2,}/g, '/'); // collapse double slashes
  let pathname = decodeURI(raw);

  // stub google analytics to avoid external calls
  if (pathname.includes('googletagmanager.com') || pathname === '/gtag/js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    return res.end('window.dataLayer=window.dataLayer||[];window.gtag=function(){};');
  }

  let baseDir = SITE, lookupPath = pathname;
  if (pathname.startsWith('/__ext/')) {
    const rest = pathname.slice('/__ext/'.length); // <host>/<path>
    const slash = rest.indexOf('/');
    const host = rest.slice(0, slash);
    lookupPath = '/' + rest.slice(slash + 1);
    baseDir = path.join(MIRROR, host === 'backend' ? 'backend' : host);
  }

  // everyone gets the lightweight reel (54KB still-frame) — full 18MB video never ships
  if (lookupPath === '/assets/video/reel.mp4') {
    lookupPath = '/assets/video/reel-novage.mp4';
  }
  let file = resolveFile(baseDir, lookupPath);
  // SPA fallback: extensionless route (e.g. /work, /contact) -> index.html
  if (!file && baseDir === SITE && !path.extname(lookupPath)) {
    file = path.join(SITE, 'index.html');
  }
  if (!file) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('404 ' + pathname);
  }

  const ext = path.extname(file).toLowerCase();
  const rewritable = ['.js', '.mjs', '.html', '.json', '.css'].includes(ext);
  let body = fs.readFileSync(file);
  if (rewritable) body = rewrite(body);

  // range support for video
  const range = req.headers.range;
  if (range && (ext === '.mp4' || ext === '.webm')) {
    const size = body.length;
    const m = /bytes=(\d+)-(\d*)/.exec(range);
    const start = parseInt(m[1], 10);
    const end = m[2] ? parseInt(m[2], 10) : size - 1;
    res.writeHead(206, {
      'content-type': mime(file), 'accept-ranges': 'bytes',
      'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1,
    });
    return res.end(body.subarray(start, end + 1));
  }

  res.writeHead(200, {
    'content-type': mime(file), 'content-length': body.length,
    'access-control-allow-origin': '*', 'cache-control': 'no-cache',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(PORT, () => console.log(`clone serving on http://localhost:${PORT}`));
