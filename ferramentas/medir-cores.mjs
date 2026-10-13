#!/usr/bin/env node
// Mede as cores dos posts de referência: fundo provável (cantos) e cores dominantes de cada imagem,
// mais as cores que se repetem no conjunto. Gera também uma prancha com as amostras.
// Uso: node medir-cores.mjs <pasta-de-referencias> [saida.png]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [, , pasta, saidaArg] = process.argv;
if (!pasta) {
  console.error('Uso: node medir-cores.mjs <pasta-de-referencias> [saida.png]');
  process.exit(1);
}
const exts = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const listar = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? listar(p) : exts.has(path.extname(e.name).toLowerCase()) ? [p] : [];
});
const arquivos = listar(path.resolve(pasta)).sort();
if (!arquivos.length) {
  console.error('Nenhuma imagem encontrada.');
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const total = new Map();
const linhas = [];
try {
  for (const arq of arquivos) {
    const ext = path.extname(arq).slice(1).toLowerCase().replace('jpg', 'jpeg');
    const src = `data:image/${ext};base64,${fs.readFileSync(arq).toString('base64')}`;
    const r = await page.evaluate(async (src) => {
      const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
      const W = 270, H = Math.round((im.height / im.width) * 270);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data;
      const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      const media = (x0, y0) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y0 + 6; y++) for (let xx = x0; xx < x0 + 6; xx++) { const i = (y * W + xx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return hex(Math.round(r / n), Math.round(g / n), Math.round(b / n)); };
      const cantos = [media(4, 4), media(W - 10, 4), media(4, H - 10), media(W - 10, H - 10)];
      const caixas = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
        const c = caixas.get(k) || { n: 0, r: 0, g: 0, b: 0 };
        c.n++; c.r += d[i]; c.g += d[i + 1]; c.b += d[i + 2]; caixas.set(k, c);
      }
      const dom = [...caixas.values()].sort((a, b) => b.n - a.n).slice(0, 6)
        .map((c) => ({ hex: hex(Math.round(c.r / c.n), Math.round(c.g / c.n), Math.round(c.b / c.n)), pct: Math.round((c.n / (W * H)) * 1000) / 10 }));
      return { tamanho: `${im.width}x${im.height}`, cantos, dom };
    }, src);
    linhas.push({ arq: path.relative(path.resolve(pasta), arq), ...r });
    r.dom.forEach((c) => total.set(c.hex, (total.get(c.hex) || 0) + c.pct));
  }

  for (const l of linhas) {
    console.log(`${l.arq} (${l.tamanho})`);
    console.log(`  cantos: ${l.cantos.join(' ')}`);
    console.log(`  dominantes: ${l.dom.map((c) => `${c.hex} ${c.pct}%`).join(' | ')}`);
  }
  const top = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
  console.log('\nCores que mais se repetem no conjunto:');
  top.forEach(([h, v]) => console.log(`  ${h}  ${v.toFixed(1)}`));

  const saida = path.resolve(saidaArg || path.join(path.resolve(pasta), 'paleta-medida.png'));
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#222;color:#eee;font:14px monospace;width:max-content}.l{display:flex;gap:6px;align-items:center;margin:4px 0}.s{width:70px;height:40px;display:flex;align-items:flex-end;justify-content:center;font-size:10px;color:#000;text-shadow:0 0 2px #fff}.n{width:340px;overflow:hidden;white-space:nowrap}</style>
    <div class="l"><span class="n">CONJUNTO</span>${top.map(([h]) => `<div class="s" style="background:${h}">${h}</div>`).join('')}</div><hr>
    ${linhas.map((l) => `<div class="l"><span class="n">${l.arq}</span>${l.dom.map((c) => `<div class="s" style="background:${c.hex}">${c.hex}</div>`).join('')}</div>`).join('')}`;
  await page.setContent(html);
  await page.screenshot({ path: saida, fullPage: true });
  console.log(`\nPrancha de cores: ${saida}`);
} finally {
  await browser.close();
}
