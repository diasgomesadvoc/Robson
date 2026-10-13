#!/usr/bin/env node
// Apara as bordas transparentes de um PNG/WebP recortado (pessoas sem fundo) e salva em PNG.
// Uso: node aparar.mjs <entrada.png|webp> <saida.png> [margem_px=4]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [, , entrada, saida, margemArg] = process.argv;
if (!entrada || !saida) {
  console.error('Uso: node aparar.mjs <entrada> <saida.png> [margem_px]');
  process.exit(1);
}
const margem = Number(margemArg ?? 4);
const ext = path.extname(entrada).slice(1).toLowerCase().replace('jpg', 'jpeg');
const src = `data:image/${ext};base64,${fs.readFileSync(path.resolve(entrada)).toString('base64')}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const r = await page.evaluate(async ([src, margem]) => {
    const im = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
    const cv = document.createElement('canvas');
    cv.width = im.width; cv.height = im.height;
    const x = cv.getContext('2d');
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
    for (let y = 0; y < cv.height; y++) for (let xx = 0; xx < cv.width; xx++) {
      if (d[(y * cv.width + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return { erro: 'imagem totalmente transparente' };
    x0 = Math.max(0, x0 - margem); y0 = Math.max(0, y0 - margem);
    x1 = Math.min(cv.width - 1, x1 + margem); y1 = Math.min(cv.height - 1, y1 + margem);
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return { url: out.toDataURL('image/png'), antes: `${cv.width}x${cv.height}`, depois: `${out.width}x${out.height}` };
  }, [src, margem]);
  if (r.erro) throw new Error(r.erro);
  fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
  fs.writeFileSync(path.resolve(saida), Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(`${path.basename(entrada)}: ${r.antes} -> ${r.depois} em ${saida}`);
} finally {
  await browser.close();
}
