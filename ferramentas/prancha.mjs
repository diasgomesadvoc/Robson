#!/usr/bin/env node
// Monta uma prancha numerada com fotos candidatas encontradas na busca (Unsplash).
// Uso: node prancha.mjs <candidatas.json> <saida.png> [--retrato]   (--retrato para fotos verticais, ex.: capa)
// candidatas.json: [{ "pagina": "https://unsplash.com/...", "base": "https://images.unsplash.com/photo-..." }, ...]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , json, saida] = process.argv;
const retrato = process.argv.includes('--retrato');
const [cw, ch] = retrato ? [240, 300] : [320, 222];
if (!json || !saida) {
  console.error('Uso: node prancha.mjs <candidatas.json> <saida.png>');
  process.exit(1);
}
const lista = JSON.parse(fs.readFileSync(path.resolve(json), 'utf8'));
const cels = lista
  .map((c, i) => `<figure><img src="${c.base}?w=${cw * 2}&h=${ch * 2}&fit=crop&q=70&auto=format"><figcaption>${i + 1}</figcaption></figure>`)
  .join('');
const html = path.resolve(path.dirname(path.resolve(saida)), '_prancha.html');
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:14px;background:#2a211b;display:grid;grid-template-columns:repeat(${retrato ? 6 : 4},${cw}px);gap:12px;width:max-content}figure{margin:0;position:relative}img{width:${cw}px;height:${ch}px;object-fit:cover;display:block}figcaption{position:absolute;left:8px;top:8px;background:#F8F7F3;color:#35261C;font:700 22px sans-serif;padding:2px 10px}</style>${cels}`, 'utf8');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 700 } });
  await page.goto(pathToFileURL(html).href, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.resolve(saida), fullPage: true });
  console.log(`Prancha com ${lista.length} fotos: ${saida}`);
} finally {
  await browser.close();
  fs.rmSync(html, { force: true });
}
