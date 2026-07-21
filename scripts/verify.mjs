import { chromium } from 'playwright';
import fs from 'node:fs';

const LOCAL = 'http://localhost:8787/';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

await page.addInitScript(() => {
  const RENDERER = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Max, Unspecified Version)';
  for (const Proto of [WebGLRenderingContext.prototype, typeof WebGL2RenderingContext !== 'undefined' ? WebGL2RenderingContext.prototype : null]) {
    if (!Proto) continue;
    const orig = Proto.getParameter;
    Proto.getParameter = function (p) {
      if (p === 37446 || p === 7937) return RENDERER;
      if (p === 37445 || p === 7936) return 'Apple';
      return orig.call(this, p);
    };
  }
});

const failed = [];
page.on('requestfailed', r => failed.push(r.url()));
const bad = [];
page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
page.on('pageerror', e => errors.push('PAGEERR: ' + e.message.slice(0, 160)));

await page.goto(LOCAL, { waitUntil: 'load', timeout: 60000 }).catch(e => console.log('goto:', e.message));
await page.waitForTimeout(12000);

const state = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  return {
    title: document.title,
    canvas: !!c,
    canvasSize: c ? { w: c.width, h: c.height } : null,
    bodyText: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '),
    videos: [...document.querySelectorAll('video')].map(v => ({ src: (v.currentSrc || v.src || '').slice(-50), playing: !v.paused && v.readyState > 2 })),
  };
});

await page.screenshot({ path: 'docs/design-references/clone-initial.png' });

// scroll to trigger project grid / more scenes
for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(600); }
await page.screenshot({ path: 'docs/design-references/clone-scrolled.png' });

console.log('STATE:', JSON.stringify(state, null, 2));
console.log('bad responses (' + bad.length + '):', bad.slice(0, 15).join('\n  '));
console.log('failed requests (' + failed.length + '):', failed.slice(0, 15).join('\n  '));
console.log('console errors (' + errors.length + '):', errors.slice(0, 15).join('\n  '));

await browser.close();
