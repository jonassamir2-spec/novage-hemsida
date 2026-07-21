import fs from 'node:fs';
import { chromium } from 'playwright';

const FDIR = 'mirror/activetheory.net/assets/fonts';
const jsonFp = `${FDIR}/NBArchitektStd-Regular.json`;
const pngFp = `${FDIR}/NBArchitektStd-Regular.png`;
const woffFp = `${FDIR}/NBArchitektStd-Regular-export/NBArchitektStd-Regular.woff2`;

const font = JSON.parse(fs.readFileSync(jsonFp, 'utf8'));
const pngB64 = fs.readFileSync(pngFp).toString('base64');
const woffB64 = fs.readFileSync(woffFp).toString('base64');

const NEW = ['å', 'ä', 'ö', 'Å', 'Ä', 'Ö', 'é', 'ü', '–', '—'];
const SIZE = font.info.size;       // 42
const BASE = font.common.base;     // 35
const OLD_W = font.common.scaleW;  // 512
const OLD_H = font.common.scaleH;  // 256
const NEW_H = 384;                 // expand vertically

const browser = await chromium.launch();
const page = await browser.newPage();

const result = await page.evaluate(
  async ({ pngB64, woffB64, NEW, SIZE, BASE, OLD_W, OLD_H, NEW_H }) => {
    // load webfont
    const ff = new FontFace('NBA', `url(data:font/woff2;base64,${woffB64})`);
    await ff.load();
    document.fonts.add(ff);

    const canvas = document.createElement('canvas');
    canvas.width = OLD_W;
    canvas.height = NEW_H;
    const ctx = canvas.getContext('2d');

    // draw existing atlas
    const img = new Image();
    await new Promise((res) => { img.onload = res; img.src = 'data:image/png;base64,' + pngB64; });
    ctx.drawImage(img, 0, 0);

    ctx.font = `${SIZE}px NBA`;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'alphabetic';

    const chars = [];
    let penX = 2;
    const bandTop = OLD_H + 4;           // start below old atlas
    const baseline = bandTop + BASE;     // baseline for the new row

    for (const ch of NEW) {
      const m = ctx.measureText(ch);
      const asc = Math.ceil(m.actualBoundingBoxAscent);
      const desc = Math.ceil(m.actualBoundingBoxDescent);
      const left = Math.ceil(m.actualBoundingBoxLeft);
      const right = Math.ceil(m.actualBoundingBoxRight);
      const w = left + right + 2;
      const h = asc + desc + 2;
      // draw glyph so its left edge ~ penX, baseline at `baseline`
      ctx.fillText(ch, penX + left, baseline);
      chars.push({
        char: ch,
        id: ch.codePointAt(0),
        x: penX,
        y: baseline - asc - 1,
        width: w,
        height: h,
        xoffset: 1,
        yoffset: BASE - asc - 1,
        xadvance: Math.round(m.width),
        chnl: 15,
        page: 0,
      });
      penX += w + 3;
    }

    return { png: canvas.toDataURL('image/png'), chars };
  },
  { pngB64, woffB64, NEW, SIZE, BASE, OLD_W, OLD_H, NEW_H }
);

// write new PNG
const buf = Buffer.from(result.png.split(',')[1], 'base64');
fs.writeFileSync(pngFp, buf);

// update json: expand scaleH, add chars, bump count
font.common.scaleH = NEW_H;
const existing = new Set(font.chars.map((c) => c.char));
let added = 0;
for (const c of result.chars) {
  if (!existing.has(c.char)) { font.chars.push(c); added++; }
  if (font.info.charset) font.info.charset.push(c.char);
}
if (font.count !== undefined) font.count = font.chars.length;
fs.writeFileSync(jsonFp, JSON.stringify(font));

console.log(`atlas expanded to ${OLD_W}x${NEW_H}, added ${added} glyphs:`, result.chars.map((c) => c.char).join(''));
await browser.close();
