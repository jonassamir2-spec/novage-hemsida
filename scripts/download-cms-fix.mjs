import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MIRROR = 'mirror';
const cmsDir = path.join(MIRROR, 'storage.googleapis.com/activetheory-v6.appspot.com/cms');
const urls = new Set();

function walk(v) {
  if (typeof v === 'string') {
    if (/^https?:\/\/storage\.googleapis\.com/.test(v)) urls.add(v);
  } else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') Object.values(v).forEach(walk);
}
for (const f of fs.readdirSync(cmsDir)) {
  try { walk(JSON.parse(fs.readFileSync(path.join(cmsDir, f), 'utf8'))); } catch {}
}
console.log(`${urls.size} googleapis URLs via JSON parse`);

function localPathFor(u) {
  const url = new URL(u);
  let p = decodeURIComponent(url.pathname);
  if (url.search) {
    const h = crypto.createHash('md5').update(url.search).digest('hex').slice(0, 8);
    const ext = path.extname(p);
    p = ext ? p.slice(0, -ext.length) + `.q${h}` + ext : p + `.q${h}`;
  }
  return path.join(MIRROR, url.host, p);
}

let done = 0, skipped = 0, failed = 0, bytes = 0;
const list = [...urls];
async function one(u) {
  const fp = localPathFor(u);
  if (fs.existsSync(fp) && fs.statSync(fp).size > 0) { skipped++; return; }
  try {
    const r = await fetch(u);
    if (!r.ok) { failed++; console.log('  FAIL', r.status, u.slice(0, 100)); return; }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, buf); done++; bytes += buf.length;
  } catch (e) { failed++; console.log('  ERR', e.message, u.slice(0, 80)); }
}
for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(one));
console.log(`done=${done} skipped=${skipped} failed=${failed} +${(bytes / 1e6).toFixed(1)}MB`);
