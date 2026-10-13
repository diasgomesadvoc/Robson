#!/usr/bin/env node
// Renderiza um carrossel a partir de um carrossel.json, com a identidade visual de identidade/identidade.json.
// Uso: node render.mjs <caminho/carrossel.json> [--slide N] [--sem-montagem] [--identidade <arquivo.json>]
// Saida (na pasta do JSON): slide-01.png ... slide-NN.png, montagem.png e legenda.txt.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mNotas, cssNotas } from './notas.mjs';
import { mKid, cssKid } from './ilustrado.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const W = 1080;
const H = 1350;

// Identidade visual: tudo o que é marca vem de identidade/identidade.json (ver docs/metodo-identidade.md).
const ARQ_ID = process.argv.includes('--identidade')
  ? path.resolve(process.argv[process.argv.indexOf('--identidade') + 1])
  : path.join(RAIZ, 'identidade', 'identidade.json');
const ID_DIR = path.dirname(ARQ_ID);
const ID = carregarIdentidade(ARQ_ID);
const CORES = ID.cores;
const TEXTO = ID.texto;
const DESTAQUE = ID.destaque_texto;
const DESTAQUE_CLARO = ID.destaque_claro;

function carregarIdentidade(arq) {
  let id;
  try {
    id = JSON.parse(fs.readFileSync(arq, 'utf8'));
  } catch (e) {
    falhar(`nao consegui ler a identidade (${arq}): ${e.message}`);
  }
  const faltando = [];
  for (const k of ['claro', 'destaque', 'medio', 'escuro', 'profundo']) if (!id.cores?.[k]) faltando.push('cores.' + k);
  for (const k of ['texto', 'texto_suave', 'destaque_texto', 'destaque_claro', 'papel', 'handle', 'usuario']) if (!id[k]) faltando.push(k);
  for (const k of ['titulo', 'texto', 'leve', 'serifada', 'serifada_italico']) if (!id.fontes?.[k]) faltando.push('fontes.' + k);
  if (faltando.length) falhar(`identidade incompleta (${arq}). Faltam: ${faltando.join(', ')}`);
  return id;
}
const MODELOS = ['comparacao', 'editorial', 'tweet', 'capa', 'marca', 'preto', 'noticia', 'x', 'notas', 'kid'];

// ---------- utilidades ----------
function falhar(msg) {
  console.error('ERRO: ' + msg);
  process.exit(1);
}

function cor(nome, padrao) {
  const v = nome ?? padrao;
  if (CORES[v]) return CORES[v];
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  falhar(`cor "${v}" invalida. Use: ${Object.keys(CORES).join(', ')} ou um hex #RRGGBB.`);
}

const ehClaro = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 > 0.6;
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Marcacao do texto: **negrito**, *destaque* (cor de destaque ou itálico na serifada), \n quebra linha.
function md(s) {
  if (s == null || s === '') return '';
  return esc(s)
    .replace(/~~([\s\S]+?)~~/g, '<s>$1</s>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

const dataUri = (arquivo, mime) => `data:${mime};base64,${fs.readFileSync(arquivo).toString('base64')}`;

function normalizarFoto(f) {
  if (!f) return {};
  return typeof f === 'string' ? { arquivo: f } : f;
}

// Foto ou, se faltar o arquivo, um bloco reservado com a descricao (para revisar o layout antes das fotos).
function foto(spec, base, classe = '') {
  const f = normalizarFoto(spec);
  if (!f.arquivo && f.cor) return `<div class="foto ${classe}" style="background:${cor(f.cor)}"></div>`;
  const pos = f.posicao ? `object-position:${esc(f.posicao)};` : '';
  if (f.arquivo) {
    const p = path.resolve(base, f.arquivo);
    if (fs.existsSync(p)) {
      const filtro = f.tratamento === false ? 'filter:none;' : '';
      return `<img class="foto ${classe}" src="${pathToFileURL(p).href}" style="${pos}${filtro}">`;
    }
    console.warn(`  aviso: foto nao encontrada (${p}); usando espaco reservado.`);
  }
  const desc = f.descricao || f.arquivo || '';
  return `<div class="foto ph ${classe}"><span>FOTO${desc ? '<br>' + esc(desc) : ''}</span></div>`;
}

// Pessoas recortadas (PNG com fundo transparente) que "saem" da moldura da foto.
function recorte(spec, base) {
  if (!spec) return '';
  const f = typeof spec === 'string' ? { arquivo: spec } : spec;
  const p = path.resolve(base, f.arquivo);
  if (!fs.existsSync(p)) {
    console.warn(`  aviso: recorte nao encontrado (${p}); ignorado.`);
    return '';
  }
  const altura = f.altura ?? 128;
  const lado = { esquerda: 'left:4%;transform:none;', direita: 'left:auto;right:4%;transform:none;' }[f.alinhar] ?? '';
  return `<img class="recorte" src="${pathToFileURL(p).href}" style="height:${altura}%;${lado}">`;
}

// Espaço extra acima da moldura para as cabeças do recorte não cobrirem o texto.
function folgaRecorte(spec, alturaMoldura) {
  if (!spec) return 0;
  const altura = (typeof spec === 'string' ? {} : spec).altura ?? 128;
  return Math.max(0, Math.round(((altura - 100) / 100) * alturaMoldura));
}

const rodape = () => `<div class="rodape"><span>${esc(ID.handle)}</span><i></i></div>`;

const SELO = `<svg viewBox="0 0 24 24" width="30" height="30"><path fill="#3897F0" d="M12 1l2.4 2.1 3.1-.6 1 3 3 1-.6 3.1L23 12l-2.1 2.4.6 3.1-3 1-1 3-3.1-.6L12 23l-2.4-2.1-3.1.6-1-3-3-1 .6-3.1L1 12l2.1-2.4-.6-3.1 3-1 1-3 3.1.6z"/><path d="M7.6 12.3l3 2.9 5.9-6.1" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- modelos ----------
// M1: comparacao dividida em duas fotos.
function mComparacao(s, base) {
  const lado = (l, rotPadrao, corPadrao) => {
    const d = s[l] || {};
    return `<div class="lado">
      ${foto(d.foto, base)}
      <div class="bloco">
        <div class="rot" style="background:${cor(d.cor, corPadrao)}">${md(d.rotulo ?? rotPadrao)}</div>
        <div class="txt">${md(d.texto)}</div>
      </div>
    </div>`;
  };
  return {
    fundo: CORES.profundo,
    html: `<div class="cp">${lado('esquerda', 'SIM', 'escuro')}${lado('direita', 'AINDA NÃO', 'medio')}</div>
      <div class="tag">${esc(ID.handle)}</div>`,
  };
}

// M2: editorial centralizado (titulo, faixa, foto, frase final, rodape).
function mEditorial(s, base) {
  const fundo = cor(s.fundo, 'claro');
  const claro = ehClaro(fundo);
  const faixa = s.faixa ? (typeof s.faixa === 'string' ? { texto: s.faixa } : s.faixa) : null;
  const final = s.final ? (typeof s.final === 'string' ? { texto: s.final } : s.final) : null;
  const caixa = (obj, padraoClaro, padraoEscuro) => {
    if (obj.cor === 'nenhuma') return { estilo: '', classe: '' };
    const bg = cor(obj.cor, claro ? padraoClaro : padraoEscuro);
    const txt = ehClaro(bg) ? TEXTO : CORES.claro;
    return { estilo: `background:${bg};color:${txt};`, classe: 'caixa' };
  };
  let faixaHtml = '';
  if (faixa) {
    const c = caixa(faixa, 'medio', 'claro');
    faixaHtml = `<div class="faixa ${c.classe}${faixa.sobrepor ? ' sobrepor' : ''}" style="${c.estilo}">${md(faixa.texto)}</div>`;
  }
  let finalHtml = '';
  if (final) {
    const c = final.cor ? caixa(final, 'escuro', 'claro') : { estilo: '', classe: '' };
    finalHtml = `<div class="final ${c.classe}" style="${c.estilo}">${md(final.texto)}</div>`;
  }
  const tam = s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : '';
  const temFoto = s.foto !== null && s.foto !== false;
  return {
    fundo,
    html: `<div class="ed">
      <h1 style="${tam}">${md(s.titulo)}</h1>
      ${faixaHtml}
      ${s.grafico ? grafico(s.grafico, claro) : ''}
      ${!s.grafico && temFoto ? `<div class="moldura" style="margin-top:${30 + folgaRecorte(s.recorte, 420)}px">${foto(s.foto, base)}${recorte(s.recorte, base)}</div>` : ''}
      ${finalHtml}
      ${s.rodape === false ? '' : rodape()}
    </div>`,
  };
}

// ---------- graficos (diagramas desenhados no estilo da marca) ----------
// Usados no modelo editorial no lugar da foto, pelo campo "grafico".
const PAPEL = ID.papel;
const TINTA2 = ID.texto_suave;
const SETA_DEF = `<defs><marker id="seta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M1 1 L8 5 L1 9" fill="none" stroke="${CORES.destaque}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;

const no = (n, x, y, w, h, forte) =>
  `<div class="no${forte ? ' forte' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${n.rotulo ? `<span class="nrot">${md(n.rotulo)}</span>` : ''}<span class="ntxt">${md(n.texto)}</span></div>`;

// Origem -> meio -> duas saídas (ex.: pagamento dividido entre governo e empresa).
function gDivisao(g) {
  const [a, b] = g.saidas || [];
  const linha = `stroke="${CORES.destaque}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  return {
    altura: 400,
    html: `<svg class="gf-svg" viewBox="0 0 840 400" width="840" height="400">${SETA_DEF}
        <path d="M234 200 H292" ${linha} marker-end="url(#seta)"/>
        <path d="M534 200 H570 V110 H602" ${linha} marker-end="url(#seta)"/>
        <path d="M570 200 V290 H602" ${linha} marker-end="url(#seta)"/>
      </svg>
      ${no(g.origem || {}, 36, 145, 198, 110)}
      ${no(g.meio || {}, 300, 130, 234, 140, true)}
      ${no(a || {}, 610, 50, 196, 120)}
      ${no(b || {}, 610, 230, 196, 120)}`,
  };
}

// Trilhas horizontais com marcos e um intervalo destacado (ex.: hoje x com split).
function gLinhaDoTempo(g) {
  const trilhas = g.trilhas || [];
  const H = 204, X0 = 64, X1 = 776, topo = 22;
  const px = (p) => Math.round(X0 + p * (X1 - X0));
  let svg = '', html = '';
  trilhas.forEach((t, i) => {
    const y0 = topo + i * H, eixo = y0 + 96;
    if (i > 0) svg += `<line x1="36" x2="804" y1="${y0 - 10}" y2="${y0 - 10}" stroke="${TEXTO}" stroke-opacity=".14" stroke-width="1.5"/>`;
    html += `<span class="trot" style="left:${X0 - 10}px;top:${y0 + 12}px">${md(t.rotulo)}</span>`;
    svg += `<line x1="${X0}" x2="${X1}" y1="${eixo}" y2="${eixo}" stroke="${TEXTO}" stroke-opacity="${t.intervalo ? '.85' : '.3'}" stroke-width="2"${t.intervalo ? '' : ' stroke-dasharray="2 9" stroke-linecap="round"'}/>`;
    if (t.intervalo) {
      const a = px(t.intervalo.de ?? 0), b = px(t.intervalo.ate ?? 1);
      svg += `<line x1="${a}" x2="${b}" y1="${eixo}" y2="${eixo}" stroke="${CORES.destaque}" stroke-width="6" stroke-linecap="round"/>`;
      svg += `<path d="M${a + 16} ${eixo - 26} V${eixo - 34} H${b - 16} V${eixo - 26}" stroke="${CORES.destaque}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      html += `<span class="tint" style="left:${a}px;width:${b - a}px;top:${eixo - 80}px">${md(t.intervalo.texto)}</span>`;
    }
    if (t.nota) html += `<span class="tint nota" style="right:${840 - X1}px;top:${eixo - 64}px">${md(t.nota)}</span>`;
    (t.marcos || []).forEach((m) => {
      const p = m.pos ?? 0, x = px(p);
      svg += `<circle cx="${x}" cy="${eixo}" r="10" fill="${m.destaque ? CORES.destaque : TEXTO}" stroke="${PAPEL}" stroke-width="4"/>`;
      const alinh = p <= 0.05 ? `left:${x - 10}px;text-align:left` : p >= 0.95 ? `right:${840 - x - 10}px;text-align:right` : `left:${x - 150}px;width:300px;text-align:center`;
      html += `<span class="tmar" style="${alinh};top:${eixo + 22}px"><b>${md(m.texto)}</b>${m.sub ? `<br><i>${md(m.sub)}</i>` : ''}</span>`;
    });
  });
  const altura = topo + trilhas.length * H - 4;
  return { altura, html: `<svg class="gf-svg" viewBox="0 0 840 ${altura}" width="840" height="${altura}">${svg}</svg>${html}` };
}

// Etapas em sequência (ex.: cronograma). "destaque" = índice do item em destaque.
function gEtapas(g) {
  const itens = g.itens || [];
  const n = itens.length || 1, y = 118;
  const xs = itens.map((_, i) => Math.round((840 * (2 * i + 1)) / (2 * n)));
  let svg = `<line x1="${xs[0]}" x2="${xs[n - 1]}" y1="${y}" y2="${y}" stroke="${TEXTO}" stroke-opacity=".35" stroke-width="2"/>`;
  let html = '';
  itens.forEach((it, i) => {
    const d = g.destaque === i;
    svg += `<circle cx="${xs[i]}" cy="${y}" r="11" fill="${d ? CORES.destaque : PAPEL}" stroke="${d ? CORES.destaque : TEXTO}" stroke-width="2.5"/>`;
    html += `<span class="etit${d ? ' d' : ''}" style="left:${xs[i] - 140}px;top:${y - 92}px">${md(it.titulo)}</span>`;
    html += `<span class="etx" style="left:${xs[i] - 130}px;top:${y + 30}px">${md(it.texto)}</span>`;
  });
  return { altura: 270, html: `<svg class="gf-svg" viewBox="0 0 840 270" width="840" height="270">${svg}</svg>${html}` };
}

// Número em destaque (mesma sans do resto, nunca serifada).
function gNumero(g) {
  return `<div class="regua"></div>
      ${g.rotulo ? `<div class="nrot">${md(g.rotulo)}</div>` : ''}
      <div class="valor">${g.prefixo ? `<span class="pre">${md(g.prefixo)}</span>` : ''}${md(g.valor)}</div>
      ${g.legenda ? `<div class="leg">${md(g.legenda)}</div>` : ''}
      ${g.fonte ? `<div class="fonte">${md(g.fonte)}</div>` : ''}
      <div class="regua"></div>`;
}

function grafico(g, claro) {
  if (g.tipo === 'numero') return `<div class="gf gf-numero">${gNumero(g)}</div>`;
  const f = { divisao: gDivisao, linha_do_tempo: gLinhaDoTempo, etapas: gEtapas }[g.tipo];
  if (!f) falhar(`grafico "${g.tipo}" invalido. Use: divisao, linha_do_tempo, etapas, numero.`);
  const r = f(g);
  const papel = claro ? PAPEL : CORES.claro;
  return `<div class="gf cartao gf-${g.tipo}" style="height:${r.altura}px;background:${papel}">${r.html}</div>`;
}

// M3: post estilo tweet (cabecalho com avatar e selo, texto alinhado a esquerda).
function mTweet(s, base, avatar) {
  const fundo = cor(s.fundo, 'claro');
  const lista = s.lista
    ? `<ul class="lista">${s.lista.map((i) => `<li><span class="mk">•</span><span>${md(i)}</span></li>`).join('')}</ul>`
    : '';
  const numerada = s.numerada
    ? `<ol class="lista">${s.numerada.map((i, n) => `<li><span class="mk">${n + 1}.</span><span>${md(i)}</span></li>`).join('')}</ol>`
    : '';
  const tam = s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : '';
  return {
    fundo,
    html: `<div class="tw">
      <div class="cab">${avatar}<div><div class="nome">${esc(ID.usuario)} ${ID.verificado ? SELO : ''}</div>${ID.subtitulo_perfil ? `<div class="sub">${esc(ID.subtitulo_perfil)}</div>` : ''}</div></div>
      <h1 style="${tam}">${md(s.titulo)}</h1>
      ${s.texto ? `<p>${md(s.texto)}</p>` : ''}
      ${lista}${numerada}
      ${s.fecho ? `<p class="fecho">${md(s.fecho)}</p>` : ''}
      ${s.foto || s.recorte ? `<div class="moldura" style="margin-top:${22 + folgaRecorte(s.recorte, 400)}px">${s.foto ? foto(s.foto, base) : ''}${recorte(s.recorte, base)}</div>` : ''}
    </div>`,
  };
}

// M4: capa ou fechamento com foto inteira e titulo serifado em caixas recortadas.
function mCapa(s, base) {
  const linhas = Array.isArray(s.linhas) ? s.linhas : String(s.linhas ?? s.titulo ?? '').split('\n');
  const posicao = s.posicao ?? 'base';
  const tam = s.titulo_tamanho ?? 150;
  const etq = s.etiqueta ? `<div class="etq" style="background:${cor(s.etiqueta_cor, 'medio')}">${md(s.etiqueta)}</div>` : '';
  const sub = s.subtitulo ? `<div class="sub">${md(s.subtitulo)}</div>` : '';
  const arroba = `<div class="arroba">${esc(ID.handle)}</div>`;
  const bloco = `${posicao === 'topo' ? arroba : ''}${etq}
      <div class="linhas" style="font-size:${tam}px">${linhas.map((l) => `<span class="linha">${md(l)}</span>`).join('')}</div>
      ${sub}${posicao === 'topo' ? '' : arroba}`;
  return {
    fundo: CORES.profundo,
    html: `${foto(s.foto, base, 'cheia')}
      <div class="veu" style="background:color-mix(in srgb, ${CORES.profundo} ${Math.round((s.escurecer ?? 0) * 100)}%, transparent)"></div>
      <div class="cf pos-${posicao}">${bloco}</div>`,
  };
}

// M5: cabeçalho com o nome (identidade.cabecalho), título realçado em faixas, foto sangrando na base.
function mMarca(s, base) {
  const fundo = cor(s.fundo, 'profundo');
  const realce = s.realce !== false;
  const estilo = s.estilo_titulo ?? 'leve';
  const realceCor = cor(s.realce_cor, 'destaque');
  const tam = s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : '';
  const titulo = realce
    ? `<span class="ln" style="background:${realceCor}">${md(s.titulo)}</span>`
    : md(s.titulo);
  const temFoto = !!s.foto || !!s.recorte;
  return {
    fundo,
    html: `<div class="mc ${temFoto ? 'com-foto' : 'so-texto'}${s.nota ? ' com-nota' : ''}">
      <div class="topo"><b>${esc(ID.cabecalho?.forte ?? '')}</b>${ID.cabecalho?.leve ? ' | ' + esc(ID.cabecalho.leve) : ''}</div>
      <div class="corpo">
        <h1 class="${estilo}${realce ? ' realce' : ''}" style="${tam}">${titulo}</h1>
        ${s.texto ? `<p class="sub">${md(s.texto)}</p>` : ''}
      </div>
      ${temFoto ? `<div class="banda" style="${s.banda?.altura ? `height:${s.banda.altura}px;flex-basis:${s.banda.altura}px;` : ''}${s.banda?.base != null && !s.nota ? `margin-bottom:${s.banda.base}px;` : ''}">${s.foto ? foto(s.foto, base) : ''}${recorte(s.recorte, base)}</div>` : ''}
      ${s.nota ? `<p class="nota">${md(s.nota)}</p>` : ''}
    </div>`,
  };
}

// Selo pequeno do perfil (foto, nome e @) no topo dos modelos preto e noticia.
const seloPerfil = (s) => (s.perfil === false || ID.selo_perfil === false ? '' :
  ID.selo_perfil === 'arroba' ? `<div class="pf-selo pf-arroba">${esc(ID.handle)}</div>` :
  ID.selo_perfil === 'arroba-fim' ? '' :
  `<div class="pf-selo">${avatar}<div><b>${esc(ID.subtitulo_perfil || ID.usuario)}</b><span>${esc(ID.handle)}</span></div></div>`);

// M6: texto puro, branco bold sobre preto, alinhado à esquerda (sem logo, sem @, sem grão).
function mPreto(s) {
  const tam = s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : '';
  const blocos = Array.isArray(s.blocos) ? s.blocos : [s.texto ?? ''];
  return {
    fundo: '#000000',
    classe: 'sem-grao',
    html: `${seloPerfil(s)}<div class="pt" style="${tam}">${blocos.map((b) => `<p>${md(b)}</p>`).join('')}${s.nota ? `<div class="nota">${md(s.nota)}</div>` : ''}${ID.selo_perfil === 'arroba-fim' && s.perfil !== false ? `<div class="pf-fim">${esc(ID.handle)}</div>` : ''}</div>`,
  };
}

// M7: print de notícia sobre o preto, com texto acima e/ou abaixo.
function mNoticia(s, base) {
  const p = path.resolve(base, s.print);
  if (!fs.existsSync(p)) falhar(`print nao encontrado: ${p}`);
  return {
    fundo: '#000000',
    classe: 'sem-grao',
    html: `${seloPerfil(s)}<div class="pt nc">${s.antes ? `<p>${md(s.antes)}</p>` : ''}<img class="print" src="${pathToFileURL(p).href}">${s.depois ? `<p>${md(s.depois)}</p>` : ''}${s.fonte ? `<div class="nota">${md(s.fonte)}</div>` : ''}${ID.selo_perfil === 'arroba-fim' && s.perfil !== false ? `<div class="pf-fim">${esc(ID.handle)}</div>` : ''}</div>`,
  };
}

// M8: print fiel de post do X (fundo branco, avatar, nome truncado, @, texto, hora e data).
function mX(s, base, avatar) {
  const x = ID.x || {};
  const blocos = Array.isArray(s.blocos) ? s.blocos : [s.texto ?? ''];
  const tam = s.titulo_tamanho ? `font-size:${s.titulo_tamanho}px;` : '';
  const img = s.imagem ? `<img class="ximg" src="${pathToFileURL(path.resolve(base, s.imagem)).href}">` : '';
  return {
    fundo: '#FFFFFF',
    classe: 'sem-grao',
    html: `<div class="xp">
      <div class="xcab">${avatar}<div><div class="xnome">${esc(x.nome ?? ID.subtitulo_perfil)}</div><div class="xarroba">${esc(x.arroba ?? ID.handle)}</div></div></div>
      <div class="xtxt" style="${tam}">${blocos.map((b) => `<p>${md(b)}</p>`).join('')}</div>
      ${img}
      ${s.data ? `<div class="xdata">${esc(s.data)}</div>` : ''}
    </div>`,
  };
}

// ---------- CSS ----------
function css() {
  const f = (papel) => {
    const p = path.resolve(ID_DIR, ID.fontes[papel]);
    if (!fs.existsSync(p)) falhar(`fonte "${papel}" nao encontrada: ${p}`);
    const ext = path.extname(p).slice(1).toLowerCase();
    return dataUri(p, ext === 'otf' ? 'font/otf' : ext === 'woff2' ? 'font/woff2' : 'font/ttf');
  };
  const grao = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
  return `
${ID.fontes.x ? `@font-face{font-family:'F-X';src:url(${f('x')});font-weight:400}` : ''}
${ID.fontes.x_negrito ? `@font-face{font-family:'F-X';src:url(${f('x_negrito')});font-weight:700}` : ''}
${ID.fontes.preto ? `@font-face{font-family:'F-Preto';src:url(${f('preto')});font-weight:700}` : ''}
@font-face{font-family:'F-Titulo';src:url(${f('titulo')});font-weight:100 900}
@font-face{font-family:'F-Texto';src:url(${f('texto')});font-weight:100 900}
@font-face{font-family:'F-Leve';src:url(${f('leve')});font-weight:100 900}
@font-face{font-family:'F-Serif';src:url(${f('serifada')});font-style:normal}
@font-face{font-family:'F-Serif';src:url(${f('serifada_italico')});font-style:italic}
*{margin:0;padding:0;box-sizing:border-box}
body{background:#1a1a1a}
b{font-weight:700}
.slide{position:relative;width:${W}px;height:${H}px;overflow:hidden;color:${TEXTO};font-family:'F-Titulo',sans-serif;margin-bottom:40px}
.slide.escuro{color:${CORES.claro}}
.slide::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:50;background-image:${grao};opacity:${ID.granulacao ?? 0.16};mix-blend-mode:overlay}
.slide em{font-style:normal;color:${DESTAQUE}}
.slide.escuro em{color:${DESTAQUE_CLARO}}
.foto{display:block;width:100%;height:100%;object-fit:cover;filter:${ID.tratamento_foto || 'none'}}
.ph{display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:repeating-linear-gradient(135deg,rgba(0,0,0,.07) 0 22px,rgba(0,0,0,.02) 22px 44px),color-mix(in srgb, ${TEXTO} 22%, ${PAPEL});color:${TEXTO};font:500 24px/1.3 'F-Titulo';letter-spacing:.02em}
.moldura,.banda{position:relative}
.recorte{position:absolute;left:50%;bottom:0;transform:translateX(-50%);z-index:3;pointer-events:none}

/* M6 preto / M7 noticia */
.pf-selo{position:absolute;left:97px;top:84px;display:flex;align-items:center;gap:20px;z-index:5;color:#fff;font-family:'F-X','F-Preto',sans-serif}
.pf-selo img,.pf-selo .avatar-ini{width:78px;height:78px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.85)}
.pf-arroba{font:600 32px/1 'F-X','F-Preto',sans-serif;color:#bdbdbd;letter-spacing:.01em}
.pf-fim{margin-top:64px;font:600 32px/1 'F-X','F-Preto',sans-serif;color:#bdbdbd;letter-spacing:.01em}
.pf-selo b{display:block;font:700 30px/1.15 'F-X','F-Preto',sans-serif}
.pf-selo span{display:block;font:400 26px/1.2 'F-X',sans-serif;color:#9a9a9a}
.slide.sem-grao::after{display:none}
.pt{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 90px 0 97px;color:#fff;font:700 80px/1.13 'F-Preto','F-Titulo',sans-serif;letter-spacing:-.012em}
.pt p+p{margin-top:1.13em}
.pt em{font-style:normal;color:#fff;text-decoration:underline;text-decoration-thickness:.07em;text-underline-offset:.12em}
.pt s{color:#7a7a7a;text-decoration-thickness:.08em;text-decoration-color:#E0352B}
.pt .nota{margin-top:56px;font:700 26px/1.3 'F-Preto','F-Titulo',sans-serif;color:#8a8a8a;letter-spacing:0}
.pt.nc{font-size:58px;padding:0 97px}
.pt .print{display:block;width:100%;border-radius:14px;margin:44px 0}
.pt.nc p+.print{margin-top:36px}
.pt.nc .print+p{margin-top:40px}
.pt.nc .print{margin:36px 0 40px}

${ID.fontes.mao ? cssNotas(f('mao')) : ''}
${ID.fontes.kid ? cssKid(f('kid')) : ''}
/* M8 x */
.xp{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 30px;color:#0F1419;font-family:'F-X','F-Titulo',sans-serif}
.xcab{display:flex;align-items:center;gap:22px;margin-bottom:44px}
.xcab img,.xcab .avatar-ini{width:118px;height:118px;border-radius:50%;object-fit:cover;flex:none}
.xnome{font:700 36px/1.2 'F-X';max-width:560px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xarroba{font:400 34px/1.25 'F-X';color:#536471}
.xtxt{font:400 39px/1.33 'F-X';letter-spacing:-.005em}
.xtxt p+p{margin-top:1.33em}
.xtxt b{font-weight:700}
.ximg{display:block;width:100%;border:1.5px solid #CFD9DE;border-radius:24px;margin-top:40px}
.xdata{margin-top:44px;font:400 34px/1 'F-X';color:#536471}

/* M1 comparacao */
.cp{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr}
.cp .lado{position:relative;overflow:hidden}
.cp .lado>.foto{position:absolute;inset:0}
.cp .bloco{position:absolute;left:34px;right:34px;bottom:168px;display:flex;flex-direction:column;align-items:center}
.cp .rot{font:400 36px/1 'F-Titulo';letter-spacing:-.025em;color:${CORES.claro};padding:12px 24px 13px;min-width:300px;text-align:center}
.cp .txt{margin-top:22px;background:${CORES.claro};color:${TEXTO};font:400 37px/1.16 'F-Texto';letter-spacing:-.035em;padding:20px 22px 24px;text-align:center;width:100%}
.tag{position:absolute;top:128px;left:50%;transform:translateX(-50%);background:${CORES.claro};color:${TEXTO};font:400 27px/1 'F-Texto';letter-spacing:-.01em;padding:11px 14px 12px;z-index:5}

/* M2 editorial */
.ed{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:60px 60px}
.ed h1{font:500 102px/.98 'F-Titulo';letter-spacing:-.052em;margin-bottom:30px;max-width:960px}
.ed .faixa,.ed .final{font:400 35px/1.22 'F-Titulo';letter-spacing:-.03em;max-width:780px}
.ed .faixa b,.ed .final b{font-weight:600}
.ed .faixa.caixa,.ed .final.caixa{padding:13px 22px 16px}
.ed .faixa.sobrepor{position:relative;z-index:4;margin-bottom:-38px}
.ed .moldura{width:840px;height:420px;margin:30px 0 26px;flex:0 1 420px;min-height:300px}
.ed .moldura>.foto{border-radius:10px}
.rodape{width:840px;display:flex;align-items:center;gap:16px;margin-top:40px;font:400 23px/1 'F-Titulo';letter-spacing:-.01em}
.rodape i{flex:1;height:2px;background:currentColor}

/* graficos */
.gf{position:relative;width:840px;flex:none;margin:30px 0 26px;text-align:left;color:${TEXTO}}
.gf.cartao{border-radius:10px}
.gf-svg{position:absolute;inset:0}
.gf .no{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:9px;padding:14px 20px;border:1.5px solid color-mix(in srgb, ${TEXTO} 45%, transparent);border-radius:8px;background:${CORES.claro}}
.gf .no.forte{background:${CORES.escuro};border-color:${CORES.escuro};color:${CORES.claro}}
.gf .nrot{font:600 14px/1.1 'F-Titulo';letter-spacing:.14em;text-transform:uppercase;color:${DESTAQUE}}
.gf .no.forte .nrot{color:${DESTAQUE_CLARO}}
.gf .ntxt{font:500 25px/1.16 'F-Texto';letter-spacing:-.02em}
.gf .trot{position:absolute;font:600 15px/1 'F-Titulo';letter-spacing:.14em;text-transform:uppercase;color:${DESTAQUE}}
.gf .tint{position:absolute;text-align:center;font:italic 400 36px/1 'F-Serif';color:${CORES.destaque};-webkit-text-stroke:.012em currentColor}
.gf .tint.nota{text-align:right;color:${TINTA2}}
.gf .tmar{position:absolute;font:400 21px/1.28 'F-Texto';letter-spacing:-.015em;color:${TINTA2}}
.gf .tmar b{font:600 24px/1.28 'F-Texto';color:${TEXTO};letter-spacing:-.02em}
.gf .tmar i{font-style:normal}
.gf .etit{position:absolute;width:280px;text-align:center;font:500 58px/1 'F-Titulo';letter-spacing:-.045em}
.gf .etit.d{color:${CORES.destaque}}
.gf .etx{position:absolute;width:260px;text-align:center;font:400 25px/1.22 'F-Texto';letter-spacing:-.02em;color:${TINTA2}}
.gf-numero{display:flex;flex-direction:column;align-items:center;text-align:center;color:inherit;margin:34px 0 30px}
.gf-numero .regua{width:840px;height:2px;background:currentColor;opacity:.3}
.gf-numero .nrot{margin-top:34px;font:600 17px/1 'F-Titulo';letter-spacing:.16em;text-transform:uppercase;color:${DESTAQUE}}
.slide.escuro .gf-numero .nrot,.slide.escuro .gf-numero .fonte{color:${DESTAQUE_CLARO}}
.gf-numero .valor{margin-top:18px;font:500 200px/.92 'F-Titulo';letter-spacing:-.055em}
.gf-numero .pre{font-size:72px;letter-spacing:-.03em;vertical-align:.95em;margin-right:16px}
.gf-numero .leg{margin-top:22px;font:400 32px/1.25 'F-Texto';letter-spacing:-.025em}
.gf-numero .fonte{margin:16px 0 34px;font:500 15px/1 'F-Titulo';letter-spacing:.14em;text-transform:uppercase;color:${TINTA2}}

/* M3 tweet */
.tw{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:60px 122px}
.tw .cab{display:flex;align-items:center;gap:18px;margin-bottom:34px}
.tw .cab img{width:88px;height:88px;border-radius:50%;object-fit:cover}
.tw .cab .avatar-ini{width:88px;height:88px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;background:${CORES.escuro};color:${CORES.claro};font:600 32px/1 'F-Titulo';letter-spacing:-.02em}
.tw .nome{display:flex;align-items:center;gap:6px;font:600 31px/1 'F-Texto';letter-spacing:-.03em}
.tw .sub{margin-top:8px;font:400 17px/1 'F-Titulo';letter-spacing:.01em;text-transform:uppercase;opacity:.72}
.tw h1{font:700 76px/1.08 'F-Texto';letter-spacing:-.045em;margin-bottom:22px}
.tw p{font:400 35px/1.3 'F-Texto';letter-spacing:-.03em;margin-bottom:22px}
.tw p.fecho{font-weight:700}
.tw .lista{list-style:none;margin:6px 0 22px}
.tw .lista li{display:flex;gap:14px;font:400 37px/1.24 'F-Texto';letter-spacing:-.03em;margin-bottom:22px}
.tw .lista .mk{flex:none;min-width:22px}
.tw ol.lista .mk{min-width:40px;font-weight:700}
.tw .moldura{width:100%;height:400px;margin-top:22px;flex:0 1 400px;min-height:260px}
.tw .moldura>.foto{border-radius:30px}

/* M4 capa */
.foto.cheia{position:absolute;inset:0}
.ph.cheia{align-items:flex-start;justify-content:flex-start;padding:56px 60px;text-align:left}
.veu{position:absolute;inset:0}
.cf{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 40px}
.cf.pos-centro{top:50%;transform:translateY(-50%)}
.cf.pos-topo{top:150px}
.cf.pos-base{bottom:140px}
.cf .etq{color:${CORES.claro};font:400 36px/1 'F-Titulo';letter-spacing:-.025em;padding:13px 18px 14px;margin-bottom:12px}
.cf .linhas{display:flex;flex-direction:column;align-items:center;font-family:'F-Serif';letter-spacing:-.025em;line-height:1}
.cf .linha{display:block;background:${CORES.claro};color:${TEXTO};padding:2px 18px 10px;margin-top:12px;-webkit-text-stroke:.018em currentColor;white-space:nowrap}
.cf .linha em{font-style:italic;color:${DESTAQUE}}
.cf .sub{margin-top:22px;background:${CORES.claro};color:${TEXTO};font:400 32px/1.24 'F-Titulo';letter-spacing:-.03em;padding:14px 22px 17px;max-width:840px}
.cf .sub b{font-weight:600}
.cf .arroba{color:${CORES.claro};font:400 25px/1 'F-Titulo';letter-spacing:-.01em;margin:22px 0}

/* M5 marca */
.mc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center}
.mc .topo{margin-top:148px;font:400 24px/1 'F-Texto';letter-spacing:.005em}
.mc .topo b{font-weight:700}
.mc .corpo{padding:0 60px;margin-top:70px}
.mc.so-texto .corpo{margin:auto 0;padding-bottom:150px}
.mc h1{font-weight:300;font-size:84px;line-height:1.2;letter-spacing:-.025em}
.mc h1.leve{font-family:'F-Leve'}
.mc h1.leve b{font-weight:700}
.mc h1.forte{font:600 70px/1.12 'F-Texto';letter-spacing:-.04em}
.mc h1.realce{line-height:1.27}
.mc h1 .ln{color:${CORES.claro};padding:0 14px 5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.mc .sub{margin-top:26px;font:400 39px/1.25 'F-Texto';letter-spacing:-.03em;padding:0 40px}
.mc .banda{width:${W}px;height:430px;margin-top:auto;margin-bottom:240px;flex:0 1 430px;min-height:280px}
.mc.com-nota .banda{margin-bottom:0}
.mc .nota{margin:34px 0 118px;padding:0 140px;font:400 38px/1.22 'F-Texto';letter-spacing:-.03em;opacity:.55}
`;
}

// Confere se algum texto saiu da area segura do slide.
async function conferirLimites(page) {
  return page.evaluate(({ W, H }) => {
    const sel = '.kd-card,.kd-tit,.kd-sub,.kd-rod,.nt-t,.nt-img,.print,h1,p,li,.faixa,.final,.rodape,.sub,.txt,.rot,.linha,.etq,.topo,.tag,.arroba,.nome';
    return [...document.querySelectorAll('.slide')].map((sl, i) => {
      const r0 = sl.getBoundingClientRect();
      const fora = [];
      sl.querySelectorAll(sel).forEach((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left - r0.left, y = r.top - r0.top;
        if (x < 24 || y < 24 || x + r.width > W - 24 || y + r.height > H - 24) {
          fora.push(`${el.tagName.toLowerCase()}.${el.className || ''} "${el.textContent.trim().slice(0, 40)}"`);
        }
      });
      return { slide: i + 1, fora };
    }).filter((x) => x.fora.length);
  }, { W, H });
}

// ---------- principal ----------
const args = process.argv.slice(2);
const jsonPath = args.find((a) => !a.startsWith('--'));
if (!jsonPath) falhar('informe o caminho do carrossel.json');
const so = args.includes('--slide') ? Number(args[args.indexOf('--slide') + 1]) : null;
const semMontagem = args.includes('--sem-montagem');

const arquivoJson = path.resolve(jsonPath);
const base = path.dirname(arquivoJson);
let spec;
try {
  spec = JSON.parse(fs.readFileSync(arquivoJson, 'utf8'));
} catch (e) {
  falhar(`nao consegui ler ${arquivoJson}: ${e.message}`);
}
if (!Array.isArray(spec.slides) || !spec.slides.length) falhar('o JSON precisa de "slides": [ ... ]');

const textoTodo = JSON.stringify(spec);
if (/[–—]/.test(textoTodo)) falhar('o texto tem travessao ou meia-risca (U+2014/U+2013). Troque por virgula, dois-pontos ou ponto.');

// Avatar do cabeçalho tipo tweet: imagem da identidade ou, sem ela, as iniciais num círculo.
const avatar = (() => {
  const p = ID.avatar ? path.resolve(ID_DIR, ID.avatar) : null;
  if (p && fs.existsSync(p)) return `<img src="${dataUri(p, p.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg')}">`;
  const ini = String(ID.subtitulo_perfil || ID.usuario).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return `<span class="avatar-ini">${esc(ini)}</span>`;
})();
const secoes = spec.slides.map((s, i) => {
  if (!MODELOS.includes(s.modelo)) falhar(`slide ${i + 1}: modelo "${s.modelo}" invalido. Use: ${MODELOS.join(', ')}.`);
  const r = {
    comparacao: mComparacao,
    editorial: mEditorial,
    tweet: mTweet,
    capa: mCapa,
    marca: mMarca,
    preto: mPreto,
    noticia: mNoticia,
    x: mX,
    notas: (sl, b) => mNotas(sl, b, i + 1),
    kid: mKid,
  }[s.modelo](s, base, avatar);
  const tom = ehClaro(r.fundo) ? 'claro' : 'escuro';
  return `<section class="slide ${tom} ${r.classe ?? ''}" style="background:${r.fundo}">${r.html}</section>`;
});

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css()}</style></head><body>${secoes.join('\n')}</body></html>`;
const htmlPath = path.join(base, '_render.html');
fs.writeFileSync(htmlPath, html, 'utf8');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));

  const problemas = await conferirLimites(page);
  const slides = await page.$$('.slide');
  const gerados = [];
  for (let i = 0; i < slides.length; i++) {
    if (so && so !== i + 1) continue;
    const nome = `slide-${String(i + 1).padStart(2, '0')}.png`;
    await slides[i].screenshot({ path: path.join(base, nome) });
    gerados.push(nome);
  }
  console.log(`Gerados ${gerados.length} slide(s) em ${base}`);

  if (!so && !semMontagem) {
    const thumbs = gerados
      .map((n, i) => `<figure><img src="${pathToFileURL(path.join(base, n)).href}"><figcaption>${i + 1}</figcaption></figure>`)
      .join('');
    const montHtml = path.join(base, '_montagem.html');
    fs.writeFileSync(montHtml, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#2a211b;display:grid;grid-template-columns:repeat(${Math.min(4, gerados.length)},360px);gap:20px;width:max-content}figure{margin:0;color:#ddd;font:16px sans-serif;text-align:center}img{width:360px;height:450px;display:block;margin-bottom:6px}</style>${thumbs}`, 'utf8');
    const p2 = await browser.newPage({ viewport: { width: 1600, height: 600 } });
    await p2.goto(pathToFileURL(montHtml).href, { waitUntil: 'load' });
    await p2.screenshot({ path: path.join(base, 'montagem.png'), fullPage: true });
    fs.unlinkSync(montHtml);
    console.log('Montagem: montagem.png');
  }

  if (spec.legenda) {
    fs.writeFileSync(path.join(base, 'legenda.txt'), spec.legenda.trim() + '\n', 'utf8');
    console.log('Legenda: legenda.txt');
  }

  if (problemas.length) {
    console.log('\nATENCAO: texto fora da area segura:');
    problemas.forEach((p) => console.log(`  slide ${p.slide}: ${p.fora.join(' | ')}`));
    process.exitCode = 2;
  }
} finally {
  await browser.close();
  fs.rmSync(htmlPath, { force: true });
}
