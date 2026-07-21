import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'https://activetheory.net/';
const OUT = 'docs/research/activetheory.net';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync('docs/design-references', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const requests = [];
page.on('request', r => requests.push({ url: r.url(), type: r.resourceType() }));

await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => console.log('goto:', e.message));
await page.waitForTimeout(8000); // let preloader/WebGL settle

await page.screenshot({ path: 'docs/design-references/at-desktop-initial.png' });

const info = await page.evaluate(() => {
  const canvases = [...document.querySelectorAll('canvas')].map(c => ({
    w: c.width, h: c.height,
    classes: c.className?.toString(),
    parent: c.parentElement?.tagName + '.' + (c.parentElement?.className || ''),
    ctx2d: !!c.getContext && (() => { try { return null } catch { return null } })(),
  }));
  const allEls = [...document.querySelectorAll('body *')];
  const visibleText = allEls
    .filter(el => el.children.length === 0 && el.textContent.trim())
    .slice(0, 200)
    .map(el => ({ tag: el.tagName, cls: (el.className?.toString() || '').slice(0, 60), text: el.textContent.trim().slice(0, 120) }));
  return {
    title: document.title,
    canvasCount: canvases.length,
    canvases,
    divCount: document.querySelectorAll('div').length,
    imgCount: document.querySelectorAll('img').length,
    videoCount: document.querySelectorAll('video').length,
    svgCount: document.querySelectorAll('svg').length,
    bodyClasses: document.body.className,
    fonts: [...new Set(allEls.slice(0, 300).map(el => getComputedStyle(el).fontFamily))],
    bodyBg: getComputedStyle(document.body).backgroundColor,
    visibleText,
    scripts: [...document.querySelectorAll('script[src]')].map(s => s.src),
    stylesheets: [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.href),
    metaDesc: document.querySelector('meta[name="description"]')?.content,
    favicons: [...document.querySelectorAll('link[rel*="icon"]')].map(l => l.href),
  };
});

fs.writeFileSync(`${OUT}/recon-initial.json`, JSON.stringify(info, null, 2));

// summarize network by type
const byType = {};
for (const r of requests) (byType[r.type] ||= []).push(r.url);
fs.writeFileSync(`${OUT}/network.json`, JSON.stringify(byType, null, 2));

console.log(JSON.stringify({
  title: info.title,
  canvasCount: info.canvasCount,
  divCount: info.divCount,
  imgCount: info.imgCount,
  videoCount: info.videoCount,
  svgCount: info.svgCount,
  fonts: info.fonts,
  bodyBg: info.bodyBg,
  requestCounts: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, v.length])),
  textSample: info.visibleText.slice(0, 25),
}, null, 2));

await browser.close();
