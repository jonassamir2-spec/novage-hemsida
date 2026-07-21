import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const URL_TARGET = 'https://activetheory.net/';
const MIRROR = 'mirror';
const MANIFEST = [];

fs.mkdirSync(MIRROR, { recursive: true });

function localPathFor(u) {
  const url = new URL(u);
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  // query strings matter for some CDNs — hash them into filename
  if (url.search) {
    const h = crypto.createHash('md5').update(url.search).digest('hex').slice(0, 8);
    const ext = path.extname(p);
    p = ext ? p.slice(0, -ext.length) + `.q${h}` + ext : p + `.q${h}`;
  }
  return path.join(MIRROR, url.host, p);
}

const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
});
const page = await ctx.newPage();

// activetheory blocklists 'swiftshader' via WEBGL_debug_renderer_info — spoof a real GPU
await page.addInitScript(() => {
  const RENDERER = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Max, Unspecified Version)';
  const VENDOR = 'Apple';
  for (const Proto of [WebGLRenderingContext.prototype, typeof WebGL2RenderingContext !== 'undefined' ? WebGL2RenderingContext.prototype : null]) {
    if (!Proto) continue;
    const orig = Proto.getParameter;
    Proto.getParameter = function (p) {
      if (p === 37446 || p === 7937) return RENDERER; // UNMASKED_RENDERER_WEBGL / RENDERER
      if (p === 37445 || p === 7936) return VENDOR;   // UNMASKED_VENDOR_WEBGL / VENDOR
      return orig.call(this, p);
    };
  }
});

const seen = new Set();
page.on('response', async (res) => {
  const u = res.url();
  if (!u.startsWith('http') || seen.has(u)) return;
  seen.add(u);
  try {
    const status = res.status();
    if (status >= 300 && status < 400) return;
    const body = await res.body().catch(() => null);
    if (!body) return;
    const fp = localPathFor(u);
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, body);
    MANIFEST.push({ url: u, file: fp, status, type: res.request().resourceType(), ct: res.headers()['content-type'] || '', size: body.length });
  } catch (e) { /* ignore */ }
});

console.log('navigating...');
await page.goto(URL_TARGET, { waitUntil: 'networkidle', timeout: 90000 }).catch(e => console.log('goto:', e.message));
await page.waitForTimeout(10000);

const state = await page.evaluate(() => ({
  title: document.title,
  canvas: document.querySelectorAll('canvas').length,
  bodyText: document.body.innerText.slice(0, 500),
}));
console.log('initial state:', JSON.stringify(state));

await page.screenshot({ path: 'docs/design-references/at-capture-initial.png' });

// interaction sweep: mouse movement triggers WebGL scenes to load/animate
console.log('mouse sweep...');
for (let i = 0; i < 12; i++) {
  await page.mouse.move(200 + i * 100, 300 + Math.sin(i) * 200, { steps: 10 });
  await page.waitForTimeout(400);
}

// scroll sweep — SPA may load projects on scroll/wheel
console.log('scroll sweep...');
for (let i = 0; i < 15; i++) {
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(800);
}
await page.screenshot({ path: 'docs/design-references/at-capture-scrolled.png' });

// let lazy assets settle
await page.waitForTimeout(8000);

fs.writeFileSync('docs/research/activetheory.net/manifest-initial.json', JSON.stringify(MANIFEST, null, 2));
console.log(`captured ${MANIFEST.length} responses, ${(MANIFEST.reduce((a, m) => a + m.size, 0) / 1e6).toFixed(1)} MB`);
const hosts = {};
for (const m of MANIFEST) { const h = new URL(m.url).host; hosts[h] = (hosts[h] || 0) + 1; }
console.log('hosts:', JSON.stringify(hosts, null, 2));

await browser.close();
