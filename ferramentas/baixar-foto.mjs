#!/usr/bin/env node
// Baixa uma foto do Unsplash (escolhida pelo usuário) em resolução para carrossel e registra o crédito.
// Uso: node baixar-foto.mjs <base images.unsplash.com/photo-...> <destino.jpg> <pagina da foto no unsplash>
// Grava a foto (2160 px de largura, JPEG) e acrescenta uma linha em creditos.txt na mesma pasta.
import fs from 'node:fs';
import path from 'node:path';

const [, , base, destino, pagina] = process.argv;
if (!base || !destino || !pagina) {
  console.error('Uso: node baixar-foto.mjs <base> <destino.jpg> <pagina>');
  process.exit(1);
}
if (!/^https:\/\/images\.unsplash\.com\/photo-[\w-]+$/.test(base)) {
  console.error('ERRO: a base precisa ser https://images.unsplash.com/photo-... (sem parâmetros). Unsplash+ (plus.unsplash.com) é pago e não é aceito.');
  process.exit(1);
}
const url = `${base}?w=2160&q=85&fm=jpg&fit=max`;
const resp = await fetch(url);
if (!resp.ok) {
  console.error(`ERRO: download falhou (HTTP ${resp.status}).`);
  process.exit(1);
}
const buf = Buffer.from(await resp.arrayBuffer());
const alvo = path.resolve(destino);
fs.mkdirSync(path.dirname(alvo), { recursive: true });
fs.writeFileSync(alvo, buf);
const linha = `${new Date().toISOString().slice(0, 10)}\t${path.basename(alvo)}\t${pagina}\tLicença Unsplash (uso comercial livre)\n`;
fs.appendFileSync(path.join(path.dirname(alvo), 'creditos.txt'), linha, 'utf8');
console.log(`Salvo ${alvo} (${(buf.length / 1024).toFixed(0)} KB). Crédito registrado em creditos.txt.`);
