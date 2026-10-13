// Modelo "notas": imita uma página do app Notas do iPad com escrita e rabiscos à mão (Apple Pencil).
// Todos os elementos usam coordenadas do slide (1080x1350). Traços levemente tremidos, com semente fixa.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TINTA = { preto: '#1D1D1F', vermelho: '#E0352B', azul: '#1E6FD9', verde: '#2E9E4F', cinza: '#8E8E93' };
const tinta = (c) => TINTA[c] ?? c ?? TINTA.preto;

// Gerador pseudoaleatório com semente, para o tremido sair igual a cada render.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Caminho tremido por pontos (curva suave passando perto dos pontos).
function tremido(pts, r, amp = 2.2) {
  const j = pts.map(([x, y]) => [x + (r() - 0.5) * amp * 2, y + (r() - 0.5) * amp * 2]);
  let d = `M${j[0][0].toFixed(1)} ${j[0][1].toFixed(1)}`;
  for (let i = 1; i < j.length; i++) {
    const [x0, y0] = j[i - 1], [x1, y1] = j[i];
    d += ` Q${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`;
  }
  const u = j[j.length - 1];
  return d + ` L${u[0].toFixed(1)} ${u[1].toFixed(1)}`;
}

const linha = (a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const traco = (d, cor, w = 6, extra = '') =>
  `<path d="${d}" fill="none" stroke="${tinta(cor)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

function seta(e, r) {
  const [x0, y0] = e.de, [x1, y1] = e.para;
  const cv = e.curva ?? 0;
  const mx = (x0 + x1) / 2 - (y1 - y0) * cv, my = (y0 + y1) / 2 + (x1 - x0) * cv;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push([(1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1]);
  }
  const [px, py] = pts[10];
  const ang = Math.atan2(y1 - py, x1 - px), L = 34;
  const p1 = [x1 - L * Math.cos(ang - 0.45), y1 - L * Math.sin(ang - 0.45)];
  const p2 = [x1 - L * Math.cos(ang + 0.45), y1 - L * Math.sin(ang + 0.45)];
  return traco(tremido(pts, r, 1.6), e.cor, e.espessura ?? 6) + traco(tremido([p1, [x1, y1], p2], r, 1.2), e.cor, e.espessura ?? 6);
}

function circulo(e, r) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, rx = e.w / 2, ry = e.h / 2;
  const pts = [];
  const ini = -0.4 + r() * 0.3, voltas = 1.12;
  for (let i = 0; i <= 40; i++) {
    const a = ini + (i / 40) * Math.PI * 2 * voltas;
    const k = 1 + (i / 40) * 0.05;
    pts.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]);
  }
  return traco(tremido(pts, r, 2.5), e.cor ?? 'vermelho', e.espessura ?? 6);
}

function sublinhado(e, r) {
  const pts = linha([e.x, e.y], [e.x + e.w, e.y + (e.inclina ?? 4)], 10);
  let s = traco(tremido(pts, r, 1.8), e.cor ?? 'vermelho', e.espessura ?? 6);
  if (e.duplo) s += traco(tremido(linha([e.x + 14, e.y + 16], [e.x + e.w - 10, e.y + 18], 10), r, 1.8), e.cor ?? 'vermelho', e.espessura ?? 5);
  return s;
}

function xis(e, r) {
  const t = e.tam ?? 120, x = e.x, y = e.y;
  return traco(tremido(linha([x, y], [x + t, y + t], 6), r, 2), e.cor ?? 'vermelho', 9) +
    traco(tremido(linha([x + t, y + 6], [x + 4, y + t], 6), r, 2), e.cor ?? 'vermelho', 9);
}

function check(e, r) {
  const t = e.tam ?? 60, x = e.x, y = e.y;
  return traco(tremido([[x, y + t * 0.55], [x + t * 0.35, y + t * 0.9], [x + t, y]], r, 1.5), e.cor ?? 'verde', 8);
}

// Bonequinho de palito (nunca rosto realista).
function boneco(e, r) {
  const s = e.esc ?? 1, x = e.x, y = e.y, c = e.cor;
  const cab = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2.08;
    cab.push([x + 34 * s * Math.cos(a), y + 34 * s * Math.sin(a)]);
  }
  let o = traco(tremido(cab, r, 1.5), c, 6);
  o += traco(tremido(linha([x, y + 34 * s], [x, y + 140 * s], 5), r, 1.5), c, 6);
  o += traco(tremido(linha([x - 55 * s, y + 70 * s], [x, y + 60 * s], 4).concat(linha([x, y + 60 * s], [x + 55 * s, y + 75 * s], 4).slice(1)), r, 1.5), c, 6);
  o += traco(tremido([[x - 45 * s, y + 215 * s], [x, y + 140 * s], [x + 45 * s, y + 215 * s]], r, 1.5), c, 6);
  if (e.mascara) o += traco(tremido(linha([x - 30 * s, y - 4 * s], [x + 30 * s, y - 4 * s], 4), r, 1), c, 10);
  return o;
}

function celular(e, r) {
  const s = e.esc ?? 1, x = e.x, y = e.y, w = 80 * s, h = 150 * s;
  const ret = [[x + 12, y], [x + w - 12, y], [x + w, y + 12], [x + w, y + h - 12], [x + w - 12, y + h], [x + 12, y + h], [x, y + h - 12], [x, y + 12], [x + 12, y]];
  return traco(tremido(ret, r, 1.4), e.cor, 6) + traco(tremido(linha([x + w * 0.35, y + h - 16 * s], [x + w * 0.65, y + h - 16 * s], 3), r, 1), e.cor, 5);
}

function loja(e, r) {
  const s = e.esc ?? 1, x = e.x, y = e.y, w = 260 * s, h = 200 * s;
  let o = traco(tremido([[x, y + 60 * s], [x, y + h], [x + w, y + h], [x + w, y + 60 * s]], r, 1.6), e.cor, 6);
  o += traco(tremido([[x - 16 * s, y + 60 * s], [x + 20 * s, y], [x + w - 20 * s, y], [x + w + 16 * s, y + 60 * s], [x - 16 * s, y + 60 * s]], r, 1.6), e.cor, 6);
  for (let i = 1; i < 5; i++) o += traco(tremido(linha([x + 20 * s + i * (w - 40 * s) / 5, y], [x - 16 * s + i * (w + 32 * s) / 5, y + 60 * s], 3), r, 1), e.cor, 4);
  o += traco(tremido([[x + w * 0.38, y + h], [x + w * 0.38, y + h * 0.55], [x + w * 0.62, y + h * 0.55], [x + w * 0.62, y + h]], r, 1.4), e.cor, 5);
  return o;
}

function pacote(e, r) {
  const s = e.esc ?? 1, x = e.x, y = e.y, w = 240 * s, h = 170 * s, d = 60 * s;
  const poli = (pts) => pts.slice(1).reduce((acc, p, i) => acc.concat(linha(pts[i], p, 6).slice(i ? 1 : 0)), []);
  let o = traco(tremido(poli([[x, y + d], [x + w, y + d], [x + w, y + d + h], [x, y + d + h], [x, y + d]]), r, 1.4), e.cor, 6);
  o += traco(tremido(poli([[x, y + d], [x + d, y], [x + w + d, y], [x + w, y + d]]), r, 1.4), e.cor, 6);
  o += traco(tremido(poli([[x + w + d, y], [x + w + d, y + h], [x + w, y + d + h]]), r, 1.4), e.cor, 6);
  o += traco(tremido(linha([x + w * 0.42, y + d], [x + w * 0.42 + d, y], 3), r, 1), e.cor, 5);
  o += traco(tremido(linha([x + w * 0.58, y + d], [x + w * 0.58 + d, y], 3), r, 1), e.cor, 5);
  return o;
}

function marca(e) {
  return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h ?? 60}" rx="10" fill="#FFD60A" fill-opacity=".55" transform="rotate(${e.rot ?? -0.8} ${e.x} ${e.y})"/>`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function textoHtml(s) {
  return esc(s)
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[v\](.+?)\[\/v\]/g, '<span class="v">$1</span>')
    .replace(/\n/g, '<br>');
}

export function mNotas(s, base, seed) {
  const r = rng(seed * 7919 + 17);
  let svg = '', html = '';
  (s.itens || []).forEach((e) => {
    switch (e.t) {
      case 'texto':
        html += `<div class="nt-t" style="left:${e.x}px;top:${e.y}px;${e.larg ? `width:${e.larg}px;` : ''}font-size:${e.tam ?? 66}px;color:${tinta(e.cor)};transform:rotate(${e.rot ?? 0}deg);${e.centro ? 'text-align:center;' : ''}">${textoHtml(e.texto)}</div>`;
        break;
      case 'imagem': {
        const p = path.resolve(base, e.arquivo);
        if (!fs.existsSync(p)) throw new Error('imagem nao encontrada: ' + p);
        html += `<img class="nt-img" src="${pathToFileURL(p).href}" style="left:${e.x}px;top:${e.y}px;width:${e.w}px;transform:rotate(${e.rot ?? 0}deg)">`;
        break;
      }
      case 'seta': svg += seta(e, r); break;
      case 'circulo': svg += circulo(e, r); break;
      case 'sub': svg += sublinhado(e, r); break;
      case 'xis': svg += xis(e, r); break;
      case 'check': svg += check(e, r); break;
      case 'boneco': svg += boneco(e, r); break;
      case 'celular': svg += celular(e, r); break;
      case 'loja': svg += loja(e, r); break;
      case 'pacote': svg += pacote(e, r); break;
      case 'marca': svg = marca(e) + svg; break;
      default: throw new Error('elemento de notas invalido: ' + e.t);
    }
  });
  const topo = `<div class="nt-bar"><span class="nt-voltar">&#8249; Notas</span><span class="nt-icones"><i></i><i></i><i></i></span></div>
    <div class="nt-data">${esc(s.data ?? '')}</div>`;
  return {
    fundo: '#FFFFFF',
    classe: 'sem-grao',
    html: `<div class="nt">${topo}<svg class="nt-svg" viewBox="0 0 1080 1350" width="1080" height="1350">${svg}</svg>${html}</div>`,
  };
}

export const cssNotas = (fonte) => `
@font-face{font-family:'F-Mao';src:url(${fonte});font-weight:400 700}
.nt{position:absolute;inset:0;background-color:#fff;background-image:radial-gradient(circle,#DADADF 1.6px,transparent 1.8px);background-size:40px 40px;background-position:20px 150px}
.nt-bar{position:absolute;left:0;right:0;top:0;height:96px;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 40px;border-bottom:1px solid #EFEFF2;font:500 34px/1 -apple-system,'Segoe UI',sans-serif;color:#E2A400}
.nt-voltar{letter-spacing:-.01em}
.nt-icones{display:flex;gap:34px}
.nt-icones i{display:block;width:34px;height:34px;border:3.5px solid #E2A400;border-radius:9px}
.nt-icones i:nth-child(2){border-radius:50%}
.nt-data{position:absolute;top:112px;left:0;right:0;text-align:center;font:400 22px/1 -apple-system,'Segoe UI',sans-serif;color:#9A9AA0}
.nt-svg{position:absolute;inset:0;z-index:2}
.nt-t{position:absolute;z-index:3;font-family:'F-Mao',cursive;font-weight:600;line-height:1.08;letter-spacing:.005em;white-space:nowrap}
.nt-t b{font-weight:700}
.nt-t mark{background:linear-gradient(transparent 38%,rgba(255,214,10,.6) 38%,rgba(255,214,10,.6) 92%,transparent 92%);color:inherit;padding:0 6px;margin:0 -6px;-webkit-box-decoration-break:clone}
.nt-t .v{color:${TINTA.vermelho}}
.nt-img{position:absolute;z-index:1;border-radius:12px;box-shadow:0 6px 22px rgba(0,0,0,.14)}
`;
