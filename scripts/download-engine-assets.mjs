import fs from 'node:fs';
import path from 'node:path';

const MAN = JSON.parse(fs.readFileSync('docs/research/activetheory.net/asset-manifest.json', 'utf8'));
const BASE = 'https://activetheory.net/assets';
const SITE = 'mirror/activetheory.net/assets';

// candidate directory prefixes to try per file, by extension
function candidates(f) {
  const ext = f.split('.').pop().toLowerCase();
  const c = [];
  if (['bin', 'json', 'out', 'cube', 'drc'].includes(ext)) {
    c.push(`geometry/${f}`, `data/${f}`, `${f}`);
  }
  if (['ktx2', 'png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
    c.push(`images/${f}`, `${f}`, `geometry/${f}`);
  }
  if (['woff2', 'woff', 'ttf'].includes(ext)) c.push(`fonts/${f}`, `${f}`);
  if (['vs', 'fs', 'glsl'].includes(ext)) c.push(`shaders/${f}`, `${f}`);
  // always add raw fallbacks
  c.push(`images/${f}`, `geometry/${f}`, `data/${f}`, `${f}`);
  return [...new Set(c)];
}

let ok = 0, miss = 0, skip = 0, bytes = 0;
const misses = [];

async function handle(entry) {
  const f = entry.f;
  for (const rel of candidates(f)) {
    const dest = path.join(SITE, rel);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) { skip++; return; }
  }
  for (const rel of candidates(f)) {
    const url = `${BASE}/${rel}`;
    try {
      const r = await fetch(url);
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        const dest = path.join(SITE, rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
        ok++; bytes += buf.length;
        if (ok % 25 === 0) console.log(`  ${ok} ok, ${(bytes / 1e6).toFixed(1)}MB`);
        return;
      }
    } catch {}
  }
  miss++; misses.push(f);
}

const CONC = 8;
for (let i = 0; i < MAN.length; i += CONC) {
  await Promise.all(MAN.slice(i, i + CONC).map(handle));
}
console.log(`\nok=${ok} skip=${skip} miss=${miss} +${(bytes / 1e6).toFixed(1)}MB`);
if (misses.length) { console.log('MISSES:'); misses.forEach(m => console.log('  ' + m)); }
