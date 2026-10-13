// Modelo "kid": slide ilustrado, colorido e autoexplicativo (estilo livro infantil).
// Cartão vermelho de MITO no topo, cena desenhada no meio, cartão verde de VERDADE embaixo.
// Ou, sem mito/verdade: título grande + subtítulo + cena. Coordenadas da cena em 1080x1350.

const C = {
  tinta: '#1F1A17', creme: '#FFF6E5', vermelho: '#FF4B4B', verde: '#18A957', azul: '#2F6BFF',
  amarelo: '#FFC928', laranja: '#FF8A3D', cinza: '#B9B2A8', branco: '#FFFFFF', lilas: '#8B5CF6', ceu: '#BFE3FF',
};
const cor = (c, p) => C[c] ?? c ?? C[p];
const L = `stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (x, y, t, tam = 40, c = 'tinta', peso = 900, anc = 'middle') =>
  `<text x="${x}" y="${y}" font-family="F-Kid" font-weight="${peso}" font-size="${tam}" fill="${cor(c)}" text-anchor="${anc}">${esc(t)}</text>`;

const ICONES = {
  celular: ({ x, y, s = 1, tela = 'R$ 150', c = 'azul' }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="0" y="0" width="200" height="360" rx="34" fill="${cor(c)}" ${L}/>
    <rect x="20" y="40" width="160" height="270" rx="14" fill="#fff" ${L}/>
    <circle cx="100" cy="335" r="9" fill="${C.tinta}"/>
    ${txt(100, 140, 'PIX', 46, 'verde')}${txt(100, 210, tela, 38)}
    <path d="M60 255 L88 280 L140 228" fill="none" stroke="${C.verde}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  moeda: ({ x, y, r = 50, t = 'R$' }) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.amarelo}" ${L}/>
    <circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke="#E0A800" stroke-width="5"/>${txt(x, y + r * 0.3, t, r * 0.8)}`,
  nota: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="0" width="210" height="110" rx="12" fill="#7ED6A0" ${L}/>
    <circle cx="105" cy="55" r="30" fill="#BDEFD0" ${L}/>${txt(105, 66, '$', 36)}</g>`,
  cartao: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="0" width="210" height="135" rx="16" fill="${C.lilas}" ${L}/>
    <rect x="0" y="30" width="210" height="28" fill="${C.tinta}"/><rect x="22" y="80" width="46" height="34" rx="6" fill="${C.amarelo}" ${L}/></g>`,
  lupa: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <line x1="120" y1="120" x2="210" y2="210" stroke="${C.tinta}" stroke-width="34" stroke-linecap="round"/>
    <line x1="120" y1="120" x2="205" y2="205" stroke="${C.laranja}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="70" cy="70" r="88" fill="${C.ceu}" fill-opacity=".85" ${L}/>
    <path d="M28 50 Q40 25 70 20" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/></g>`,
  receita: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 80 L130 0 L260 80 Z" fill="${C.azul}" ${L}/>
    ${[30, 85, 140, 195].map((cx) => `<rect x="${cx}" y="95" width="34" height="130" fill="#fff" ${L}/>`).join('')}
    <rect x="-10" y="225" width="280" height="34" rx="6" fill="${C.azul}" ${L}/>
    <rect x="10" y="80" width="240" height="18" fill="${C.azul}" ${L}/>${txt(130, 300, 'RECEITA', 40)}</g>`,
  caixa: ({ x, y, w = 300, h = 140, t = '', t2 = '', c = 'amarelo', tam = 40 }) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="${cor(c)}" ${L}/>
    ${txt(x + w / 2, y + (t2 ? h / 2 - 6 : h / 2 + tam * 0.35), t, tam)}${t2 ? txt(x + w / 2, y + h / 2 + tam * 0.95, t2, tam * 0.9) : ''}`,
  seta: ({ de, para, c = 'tinta', w = 14 }) => {
    const [x0, y0] = de, [x1, y1] = para, a = Math.atan2(y1 - y0, x1 - x0), L2 = 38;
    const ex = x1 - Math.cos(a) * 20, ey = y1 - Math.sin(a) * 20;
    return `<line x1="${x0}" y1="${y0}" x2="${ex}" y2="${ey}" stroke="${cor(c)}" stroke-width="${w}" stroke-linecap="round"/>
      <path d="M${x1 - L2 * Math.cos(a - 0.5)} ${y1 - L2 * Math.sin(a - 0.5)} L${x1} ${y1} L${x1 - L2 * Math.cos(a + 0.5)} ${y1 - L2 * Math.sin(a + 0.5)}" fill="none" stroke="${cor(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  },
  sacola: ({ x, y, s = 1, t = 'VENDA' }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M60 70 Q60 0 120 0 Q180 0 180 70" fill="none" stroke="${C.tinta}" stroke-width="12"/>
    <path d="M10 60 L230 60 L210 260 L30 260 Z" fill="${C.laranja}" ${L}/>${txt(120, 175, t, 40, 'branco')}</g>`,
  etiqueta: ({ x, y, t = 'IMPOSTO', c = 'vermelho', w = 280, tam = 38, rot = -8 }) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path d="M0 40 L40 0 L${w} 0 L${w} 80 L40 80 Z" fill="${cor(c)}" ${L}/><circle cx="34" cy="40" r="10" fill="#fff" ${L}/>
    ${txt(40 + (w - 40) / 2, 40 + tam * 0.35, t, tam, 'branco')}</g>`,
  pergunta: ({ x, y, tam = 240, c = 'lilas' }) => `<text x="${x}" y="${y}" font-family="F-Kid" font-weight="900" font-size="${tam}" fill="${cor(c)}" stroke="${C.tinta}" stroke-width="7" paint-order="stroke" text-anchor="middle">?</text>`,
  pilha: ({ x, y, n = 3 }) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - i * 26}" rx="70" ry="24" fill="${C.amarelo}" ${L}/>`).join(''),
  barra: ({ x, y, w = 200, h = 200, c = 'verde', t = '', rot2 = '' }) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="18" fill="${cor(c)}" ${L}/>
    ${txt(x + w / 2, y - h + 70, t, 64, 'branco')}${rot2 ? txt(x + w / 2, y + 60, rot2, 36) : ''}`,
  casa: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 110 L130 0 L260 110 Z" fill="${C.vermelho}" ${L}/><rect x="25" y="105" width="210" height="160" fill="${C.amarelo}" ${L}/>
    <rect x="105" y="170" width="52" height="95" fill="${C.azul}" ${L}/>${txt(130, 320, 'SUA CASA', 40)}</g>`,
  loja: ({ x, y, s = 1 }) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="15" y="80" width="230" height="185" fill="#fff" ${L}/>
    <path d="M0 80 L20 10 L240 10 L260 80 Z" fill="${C.verde}" ${L}/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${20 + i * 55} 10 L${10 + i * 62} 80" ${L}/>`).join('')}
    <rect x="95" y="160" width="70" height="105" fill="${C.azul}" ${L}/>${txt(130, 320, 'SUA EMPRESA', 40)}</g>`,
  botao: ({ x, y, w = 380, h = 170, t = '', c = 'azul' }) => `<rect x="${x + 10}" y="${y + 14}" width="${w}" height="${h}" rx="40" fill="${C.tinta}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="40" fill="${cor(c)}" ${L}/>${txt(x + w / 2, y + h / 2 + 32, t, 92, 'branco')}`,
  xis: ({ x, y, r = 55 }) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.vermelho}" ${L}/><path d="M${x - r * .4} ${y - r * .4} L${x + r * .4} ${y + r * .4} M${x + r * .4} ${y - r * .4} L${x - r * .4} ${y + r * .4}" stroke="#fff" stroke-width="${r * .22}" stroke-linecap="round"/>`,
  check: ({ x, y, r = 55 }) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.verde}" ${L}/><path d="M${x - r * .45} ${y} L${x - r * .1} ${y + r * .35} L${x + r * .5} ${y - r * .35}" fill="none" stroke="#fff" stroke-width="${r * .22}" stroke-linecap="round" stroke-linejoin="round"/>`,
  texto: ({ x, y, t, tam = 40, c = 'tinta', anc = 'middle' }) => txt(x, y, t, tam, c, 900, anc),
};

const selo = (tipo) =>
  `<svg width="104" height="104" viewBox="0 0 120 120">${tipo === 'x' ? ICONES.xis({ x: 60, y: 60, r: 52 }) : ICONES.check({ x: 60, y: 60, r: 52 })}</svg>`;
const quebra = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

export function mKid(s) {
  const cena = (s.cena || []).map((e) => {
    const f = ICONES[e.i];
    if (!f) throw new Error('icone invalido: ' + e.i);
    return f(e);
  }).join('');
  let html = '';
  if (s.mito) html += `<div class="kd-card kd-mito"><span class="kd-pill">MITO</span><div class="kd-t">${quebra(s.mito)}</div><span class="kd-selo">${selo('x')}</span></div>`;
  if (s.verdade) html += `<div class="kd-card kd-verdade"><span class="kd-pill">VERDADE</span><div class="kd-t">${quebra(s.verdade)}</div><span class="kd-selo">${selo('v')}</span></div>`;
  if (s.titulo) html += `<div class="kd-tit" style="${s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : ''}">${quebra(s.titulo)}</div>`;
  if (s.sub) html += `<div class="kd-sub" style="top:${s.sub_y ?? 390}px">${quebra(s.sub)}</div>`;
  if (s.rodape) html += `<div class="kd-rod">${quebra(s.rodape)}</div>`;
  if (s.numero) html += `<div class="kd-num">${esc(s.numero)}</div>`;
  return {
    fundo: cor(s.fundo, 'creme'),
    classe: 'sem-grao',
    html: `<div class="kd"><svg class="kd-svg" viewBox="0 0 1080 1350" width="1080" height="1350">${cena}</svg>${html}</div>`,
  };
}

export const cssKid = (fonte) => `
@font-face{font-family:'F-Kid';src:url(${fonte});font-weight:200 1000}
.kd{position:absolute;inset:0;font-family:'F-Kid',sans-serif;color:${C.tinta}}
.kd-svg{position:absolute;inset:0}
.kd-card{position:absolute;left:56px;right:56px;border:7px solid ${C.tinta};border-radius:44px;padding:58px 150px 38px 46px;color:#fff;box-shadow:12px 14px 0 ${C.tinta}}
.kd-mito{top:64px;background:${C.vermelho}}
.kd-verdade{bottom:72px;background:${C.verde}}
.kd-pill{position:absolute;top:-30px;left:40px;background:#fff;color:${C.tinta};border:7px solid ${C.tinta};border-radius:999px;padding:6px 26px 8px;font:900 34px/1 'F-Kid';letter-spacing:.06em}
.kd-t{font:900 56px/1.12 'F-Kid';letter-spacing:-.01em}
.kd-card b{color:#FFE45C}
.kd-verdade .kd-t{font-size:50px;font-weight:800}
.kd-selo{position:absolute;right:26px;top:50%;transform:translateY(-50%)}
.kd-tit{position:absolute;left:70px;right:70px;top:90px;text-align:center;font:1000 92px/1.02 'F-Kid';letter-spacing:-.02em}
.kd-tit b{color:${C.vermelho}}
.kd-sub{position:absolute;left:90px;right:90px;text-align:center;font:800 46px/1.2 'F-Kid'}
.kd-sub b{background:${C.amarelo};padding:0 10px;border-radius:10px}
.kd-rod{position:absolute;left:60px;right:60px;bottom:26px;text-align:center;font:700 22px/1.2 'F-Kid';color:#7A7068}
.kd-num{position:absolute;right:34px;top:26px;width:58px;height:58px;border-radius:50%;background:${C.tinta};color:#fff;font:900 30px/58px 'F-Kid';text-align:center}
`;
