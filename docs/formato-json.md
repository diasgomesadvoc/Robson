# Formato do carrossel.json

```json
{
  "legenda": "texto da legenda (vira legenda.txt)",
  "slides": [ { "modelo": "...", ... }, ... ]
}
```
Exemplo completo: `docs/exemplo-carrossel.json`. O visual (cores, fontes, @, nome, avatar,
granulação, filtro das fotos) vem de `identidade/identidade.json`; o JSON do post só escolhe
modelo, fundo e conteúdo. Os modelos abaixo são uma base: ajuste ou crie modelos em
`ferramentas/render.mjs` se a identidade do perfil pedir, e atualize este arquivo.

## Marcação de texto (vale em todos os campos de texto)
- `**negrito**`
- `~~riscado~~`: no modelo `preto`, cinza com risco vermelho (rótulo MITO)
- `*destaque*`: cor de destaque nos títulos sans; itálico na cor de destaque na serifada da `capa`
- `\n`: quebra de linha onde você quiser (use para controlar a quebra dos títulos)
- Proibido travessão e meia-risca: o script recusa.

## Cores (`fundo`, `cor`, `realce_cor`, `etiqueta_cor`)
Tokens da identidade: `claro`, `destaque`, `medio`, `escuro`, `profundo` (ou um hex `#RRGGBB`,
evite). O texto fica escuro sobre fundo claro e claro sobre fundo escuro automaticamente.

## Fotos (`foto`, `esquerda.foto`, `direita.foto`)
- `"foto": "../../fotos/banco/calculadora.jpg"`: caminho relativo à pasta do JSON
- `"foto": { "arquivo": "...", "posicao": "50% 30%", "tratamento": false }`
  - `posicao` = enquadramento (object-position); `tratamento: false` desliga o filtro da identidade
- `"foto": { "descricao": "mãos com calculadora" }`: sem arquivo, sai um espaço reservado
- `"foto": { "cor": "medio" }`: moldura de cor sólida (fundo para um recorte)
- `"recorte": { "arquivo": "../../fotos/pessoais/eu-celular.png", "altura": 125, "alinhar": "centro" }`:
  PNG transparente sobre a moldura, alinhado na base. `altura` em % da moldura (acima de 100 a
  cabeça sai da moldura e a moldura desce sozinha); `alinhar`: `centro`, `esquerda` ou `direita`.
  Funciona em `editorial`, `tweet` e `marca` (no `marca`, a `banda` aparece mesmo sem `foto`).

## Campos por modelo

### comparacao (duas fotos lado a lado)
| Campo | Uso |
|---|---|
| `esquerda`, `direita` | `{ "rotulo": "FAÇA AGORA", "texto": "...", "foto": ..., "cor": "escuro" }` |
Padrões: rótulo esquerdo em `escuro`, direito em `medio`. Texto com 2 a 4 linhas curtas.

### editorial (título centralizado, faixa, foto ou gráfico, frase final, rodapé com o @)
| Campo | Uso |
|---|---|
| `fundo` | padrão `claro` |
| `titulo`, `titulo_tamanho` | título (padrão 102 px) |
| `faixa` | string ou `{ "texto", "cor", "sobrepor": true }`. Cor padrão: `medio` no fundo claro, `claro` no escuro. `"cor": "nenhuma"` tira a caixa |
| `foto` | foto; `false` para não ter foto |
| `grafico` | gráfico no lugar da foto (abaixo) |
| `recorte` | opcional |
| `final` | string (texto solto) ou `{ "texto", "cor" }` (texto em caixa) |
| `rodape` | `false` esconde o rodapé |

#### Gráficos (campo `grafico` do editorial)
Linhas finas na cor de destaque, cartão na cor `papel`, mesmas fontes. No máximo 3 por carrossel.
- `divisao`: `{ "tipo": "divisao", "origem": {"rotulo","texto"}, "meio": {"rotulo","texto"}, "saidas": [{"rotulo","texto"}, {"rotulo","texto"}] }`
  (o meio sai em destaque na cor `escuro`; textos curtos)
- `linha_do_tempo`: `{ "tipo": "linha_do_tempo", "trilhas": [{ "rotulo", "marcos": [{"pos": 0..1, "texto", "sub", "destaque"}], "intervalo": {"de", "ate", "texto"}, "nota" }] }`
  (até 2 trilhas; o intervalo vira colchete com texto em itálico serifado)
- `etapas`: `{ "tipo": "etapas", "itens": [{"titulo": "2026", "texto": "testes"}, ...], "destaque": 2 }` (3 ou 4 itens)
- `numero`: `{ "tipo": "numero", "rotulo", "prefixo": "R$", "valor": "5.741", "legenda", "fonte" }`
  (sem cartão, entre réguas; sempre cite a fonte)

### tweet (post estilo tweet: avatar, @, texto à esquerda)
| Campo | Uso |
|---|---|
| `fundo` | padrão `claro` |
| `titulo`, `titulo_tamanho` | título (padrão 76 px). `*Texto*` deixa na cor de destaque |
| `texto` | parágrafo de apoio |
| `lista` | marcadores: `["...", "..."]` |
| `numerada` | lista numerada: `["**Mapear:** ...", ...]` |
| `fecho` | linha final em negrito |
| `foto`, `recorte` | opcionais |
O cabeçalho usa `usuario`, `subtitulo_perfil`, `verificado` e `avatar` da identidade (sem avatar,
aparecem as iniciais num círculo).

### capa (foto inteira com título serifado em caixas)
| Campo | Uso |
|---|---|
| `foto` | foto de fundo inteira (vertical) |
| `escurecer` | 0 a 0.6, véu escuro sobre a foto (padrão 0) |
| `etiqueta`, `etiqueta_cor` | caixa pequena acima do título (padrão `medio`) |
| `linhas` | `["O imposto", "sai *na hora*", "*do pagamento.*"]`: cada item é uma caixa |
| `titulo_tamanho` | padrão 150 px; reduza se a linha mais longa não couber |
| `subtitulo` | caixa clara abaixo do título |
| `posicao` | `base` (padrão), `centro`, `topo` |

### marca (cabeçalho com o nome, título realçado, foto sangrando embaixo)
| Campo | Uso |
|---|---|
| `fundo` | padrão `profundo` |
| `titulo`, `titulo_tamanho` | padrão 84 px (leve) ou 70 px (forte) |
| `realce`, `realce_cor` | faixa atrás de cada linha do título (padrão ligado, `destaque`) |
| `estilo_titulo` | `leve` (fonte `leve` fina com negrito, padrão) ou `forte` (fonte `texto` semibold) |
| `texto` | subtítulo |
| `foto`, `recorte` | foto sangrando na metade de baixo; sem foto vira slide só de texto centralizado |
| `banda` | `{ "altura": 430, "base": 240 }`: altura da foto e distância até a base do slide |
| `nota` | frase discreta abaixo da foto |
O topo usa `cabecalho.forte` e `cabecalho.leve` da identidade ("SEU NOME | ADVOGADO").

## Saída
Na pasta do JSON: `slide-01.png` ... (1080x1350), `montagem.png` (prancha para revisar) e
`legenda.txt`. Código de saída 2 = algum texto passou da área segura (a mensagem diz qual).
Para testar outra identidade sem mexer na oficial: `--identidade <arquivo.json>`.

## Modelos do perfil pessoal (referências em `referencias/ANALISE.md`)

### preto (texto branco bold sobre preto puro, alinhado à esquerda)
| Campo | Uso |
|---|---|
| `blocos` | `["linha\nlinha", "outro bloco"]`: cada item é um parágrafo, com uma linha vazia entre eles |
| `titulo_tamanho` | padrão 80 px; 66 a 72 para slides com mais texto |
| `nota` | linha pequena cinza no fim (fonte, ressalva) |
Sem logo, sem @, sem grão. Fonte `fontes.preto` da identidade (Arial Bold). Quebre as linhas à mão.

### noticia (print de manchete sobre o preto)
| Campo | Uso |
|---|---|
| `print` | caminho do PNG do print, relativo ao JSON |
| `antes`, `depois` | texto acima e abaixo do print (58 px) |
| `fonte` | veículo e data, em cinza |

### x (print fiel de post do X, fundo branco)
| Campo | Uso |
|---|---|
| `blocos` | parágrafos do post |
| `imagem` | opcional: print ou foto embutida no post (borda arredondada) |
| `data` | `"09:12 · 08/10/2026"` |
| `titulo_tamanho` | padrão 39 px |
Nome, @ e avatar vêm de `identidade.x` e `identidade.avatar`. Fonte `fontes.x` e `fontes.x_negrito` (Segoe UI). Referência: `referencias/estaticos-tweet-robson/`.

### notas (página do app Notas do iPad, escrita e rabiscos à mão)
Código em `ferramentas/notas.mjs`. Fundo branco pontilhado, barra "‹ Notas" no topo, fonte `fontes.mao` (Caveat).
| Campo | Uso |
|---|---|
| `data` | linha cinza sob a barra ("8 de outubro de 2026 às 09:12") |
| `itens` | lista de elementos em coordenadas do slide (1080x1350) |
Elementos (`t`): `texto` {x,y,texto,tam,cor,rot,centro} (no texto: `==marca-texto==`, `**negrito**`, `[v]vermelho[/v]`, `\n`);
`imagem` {arquivo,x,y,w,rot}; `seta` {de:[x,y],para:[x,y],curva,cor}; `circulo` {x,y,w,h,cor}; `sub` {x,y,w,duplo,cor};
`xis` {x,y,tam}; `check` {x,y,tam}; `boneco` {x,y,esc,mascara} (palito, nunca rosto); `celular` {x,y,esc}; `loja` {x,y,esc}; `pacote` {x,y,esc}; `marca` {x,y,w,h}.
Cores: `preto`, `vermelho`, `azul`, `verde`, `cinza` ou hex.

### kid (ilustrado, colorido, "para criança entender")
Código em `ferramentas/ilustrado.mjs`. Fonte `fontes.kid` (Nunito). Contorno preto grosso, sombra chapada, cores vivas.
| Campo | Uso |
|---|---|
| `mito`, `verdade` | cartão vermelho (topo, com X) e verde (base, com check). `**texto**` fica amarelo |
| `titulo`, `sub`, `sub_y` | para capa e slides sem mito/verdade (`**texto**` em vermelho no título, marca-texto no sub) |
| `fundo` | `creme` (padrão), `amarelo`, `ceu`, `vermelho`... ou hex |
| `rodape` | fonte em letra pequena |
| `cena` | ícones em 1080x1350: `celular`{x,y,s,tela}, `moeda`{x,y,r}, `nota`, `cartao`, `lupa`, `receita`, `caixa`{x,y,w,h,t,t2,c,tam}, `seta`{de,para,c,w}, `sacola`{t}, `etiqueta`{t,c,w,tam,rot}, `pergunta`, `pilha`{n}, `barra`{x,y(base),w,h,c,t,rot2}, `casa`, `loja`, `botao`{t,c,w}, `xis`, `check`, `texto`{t,tam,c,anc} |

### Assinatura do @ (modelos `preto` e `noticia`)
`identidade.selo_perfil`: `"arroba-fim"` (padrão atual: @ em cinza logo abaixo do texto), `"arroba"` (@ fixo no topo), `true` (foto + nome + @ no topo) ou `false` (nada). Em um slide específico, `"perfil": false` tira.
