import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MIRROR = 'mirror';

// gather every storage.googleapis.com / cloudfunctions URL from captured CMS jsons
const cmsFiles = fs.readdirSync(path.join(MIRROR, 'storage.googleapis.com/activetheory-v6.appspot.com/cms'))
  .map(f => path.join(MIRROR, 'storage.googleapis.com/activetheory-v6.appspot.com/cms', f));

const urls = new Set();
for (const f of cmsFiles) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/https?:\/\/[^"'\\ )]+/g)) {
    const u = m[0].replace(/\\u002F/g, '/');
    if (/storage\.googleapis\.com/.test(u)) urls.add(u);
  }
}
console.log(`found ${urls.size} unique googleapis asset URLs`);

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

const list = [...urls];
let done = 0, skipped = 0, failed = 0, bytes = 0;
const CONC = 6;

async function fetchOne(u) {
  const fp = localPathFor(u);
  if (fs.existsSync(fp) && fs.statSync(fp).size > 0) { skipped++; return; }
  try {
    const r = await fetch(u);
    if (!r.ok) { failed++; console.log('  FAIL', r.status, u.slice(0, 90)); return; }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, buf);
    done++; bytes += buf.length;
    if (done % 10 === 0) console.log(`  ${done} downloaded, ${(bytes / 1e6).toFixed(1)} MB`);
  } catch (e) { failed++; console.log('  ERR', u.slice(0, 80), e.message); }
}

for (let i = 0; i < list.length; i += CONC) {
  await Promise.all(list.slice(i, i + CONC).map(fetchOne));
}
console.log(`\ndone=${done} skipped=${skipped} failed=${failed} total=${(bytes / 1e6).toFixed(1)}MB`);
