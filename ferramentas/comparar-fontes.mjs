#!/usr/bin/env node
// Compara fontes do Google Fonts com um trecho de um post de referência, para escolher a mais parecida.
// Uso:
//   node comparar-fontes.mjs --ref <imagem> [--recorte x,y,largura,altura] --texto "Frase do post"
//        --fontes "Figtree:700,Plus Jakarta Sans:700,Outfit:300" [--tamanho 64] [--espacamento -0.02] [--italico] --saida <prancha.png>
// Precisa de internet (carrega as fontes do Google Fonts). Abra a prancha e compare letra a letra:
// "a" de um ou dois andares, "g", "t", largura, contraste e espaçamento.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const arg = (k, padrao) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : padrao);
const ref = arg('--ref');
const texto = arg('--texto', 'Exemplo de título do post');
const fontes = (arg('--fontes', '') || '').split(',').map((x) => x.trim()).filter(Boolean);
const tamanho = Number(arg('--tamanho', 64));
const italico = process.argv.includes('--italico');
const espacamento = Number(arg('--espacamento', -0.02));
const saida = arg('--saida');
const recorte = arg('--recorte');
if (!fontes.length || !saida) {
  console.error('Uso: node comparar-fontes.mjs --ref <imagem> --texto "..." --fontes "Familia:peso,..." --saida <png>');
  process.exit(1);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const familias = fontes.map((f) => { const [nome, peso = '400'] = f.split(':'); return { nome, peso }; });
const link = 'https://fonts.googleapis.com/css2?' + [...new Set(familias.map((f) => f.nome))]
  .map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:ital,wght@0,100..900;1,100..900`).join('&') + '&display=block';
// Algumas famílias não têm eixo variável; o Google ignora a família inteira se a faixa for inválida.
// Por isso carregamos também uma versão simples de cada uma.
const linkSimples = 'https://fonts.googleapis.com/css2?' + [...new Set(familias.map((f) => f.nome))]
  .map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:ital@0;1`).join('&') + '&display=block';

let refHtml = '';
if (ref) {
  const ext = path.extname(ref).slice(1).toLowerCase().replace('jpg', 'jpeg');
  refHtml = `<div class="ref"><span class="l">REFERÊNCIA</span><canvas id="ref"></canvas></div>
    <script>(async()=>{const i=new Image();i.src="data:image/${ext};base64,${fs.readFileSync(path.resolve(ref)).toString('base64')}";await i.decode();
    const [x,y,w,h]=${JSON.stringify(recorte ? recorte.split(',').map(Number) : null)}||[0,0,i.width,i.height];
    const c=document.getElementById('ref');c.width=w;c.height=h;c.getContext('2d').drawImage(i,x,y,w,h,0,0,w,h);c.style.maxWidth='1300px';document.body.dataset.ok=1})()</script>`;
}
const linhas = familias.map((f) => `<div class="r"><span class="l">${esc(f.nome)} ${f.peso}${italico ? ' itálico' : ''}</span><span style="font-family:'${f.nome}';font-weight:${f.peso};font-size:${tamanho}px;letter-spacing:${espacamento}em;${italico ? 'font-style:italic' : ''}">${esc(texto)}</span></div>`).join('');
const html = `<!doctype html><meta charset="utf-8"><link href="${link}" rel="stylesheet"><link href="${linkSimples}" rel="stylesheet">
<style>body{margin:16px;background:#f4f2ee;color:#222;width:max-content;max-width:1400px}.r{display:flex;align-items:baseline;gap:18px;border-bottom:1px solid #ccc;padding:6px 0}.l{font:12px monospace;width:190px;flex:none}.ref{margin-bottom:12px}</style>
${refHtml}${linhas}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 800 } });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (ref) await page.waitForFunction(() => document.body.dataset.ok === '1');
  await page.screenshot({ path: path.resolve(saida), fullPage: true });
  console.log(`Prancha de fontes: ${saida}`);
} finally {
  await browser.close();
}
