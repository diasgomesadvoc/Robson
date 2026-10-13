# Como extrair a identidade visual dos posts de referência

Foi assim que a identidade do perfil do escritório foi levantada. Repita para o perfil pessoal.
Use o scratchpad para os arquivos de análise; aqui ficam só os resultados.

## 1. Ver tudo
- Liste as pastas de `referencias/`. Em downloads do Instagram, o arquivo sem número costuma ser o
  slide 1, depois "(1)", "(2)"... Confirme a ordem lendo o conteúdo.
- Abra cada slide com Read. Para cada post anote: estrutura do texto slide a slide, onde fica cada
  elemento, fundos usados, tipo de foto, assinatura (@, nome, logo) e o que se repete.

## 2. Medir as cores (não estimar no olho)
```bash
node ferramentas/medir-cores.mjs referencias <scratchpad>/paleta.png
```
Mostra o fundo provável (cantos) e as cores dominantes de cada imagem, mais as que se repetem no
conjunto. Defina os tokens do `identidade.json`:
- `cores.claro` (fundo claro), `cores.destaque` (cor de marca principal), `cores.medio`,
  `cores.escuro`, `cores.profundo` (do mais claro ao mais escuro da família da marca);
- `texto` (texto sobre fundo claro), `texto_suave` (texto secundário), `destaque_texto` (palavra
  em destaque sobre fundo claro), `destaque_claro` (destaque sobre fundo escuro), `papel` (cartão
  dos gráficos, um pouco mais escuro que o fundo claro).
Se o perfil usar cores frias ou preto e branco, os nomes continuam os mesmos; muda só o valor.

## 3. Identificar as fontes
1. Recorte e amplie trechos de título, texto e destaque (o `--recorte` faz isso).
2. Observe: serifa ou não, "a" de um ou dois andares, "g", "t", largura, contraste, espaçamento.
   Pode haver mais de uma família (no escritório eram quatro).
3. Compare candidatas do Google Fonts:
   ```bash
   node ferramentas/comparar-fontes.mjs --ref "<slide.jpg>" --recorte 110,200,950,250 --texto "Mesmo texto do recorte" --fontes "Inter Tight:500,Geist:500,Hanken Grotesk:500" --tamanho 90 --espacamento -0.04 --saida <scratchpad>/fontes.png
   ```
   Repita até achar a mais parecida para cada papel: `titulo`, `texto`, `leve` (título fino com
   palavras em negrito, se houver) e `serifada` + `serifada_italico` (se houver serifa).
   Se o usuário souber o nome da fonte original (Canva etc.), use a original.
4. Baixe os arquivos (fontes livres, repositório oficial do Google Fonts):
   ```bash
   curl -sSL -o identidade/fontes/Nome.ttf "https://github.com/google/fonts/raw/main/ofl/<pasta>/<Arquivo>%5Bwght%5D.ttf"
   ```
   (a pasta é o nome da família em minúsculas sem espaço; confira o nome exato do arquivo no
   repositório). Aponte cada papel em `identidade.json > fontes`.

## 4. Catalogar os modelos de slide
Compare o que se repete com os modelos do gerador (`docs/formato-json.md`): `editorial`,
`tweet`, `capa`, `marca`, `comparacao` e os gráficos. Para cada um, anote se o perfil usa, com que
fundo e com que hierarquia. Se o perfil tiver um layout que nenhum modelo cobre, adapte
`ferramentas/render.mjs` e documente.

## 5. Registrar
- `identidade/identidade.json`: tokens, fontes, `handle`, `usuario`, `subtitulo_perfil`,
  `verificado`, `cabecalho` (texto do topo do modelo `marca`), `avatar` (foto de perfil em
  `identidade/marca/`), `granulacao` (0 desliga) e `tratamento_foto` (filtro CSS das fotos, ou "none").
- `identidade/identidade-visual.md`: paleta com hex e uso, fontes, modelos usados e quando, regras
  de foto, assinatura, sequência típica de fundos, o que nunca fazer.
- `identidade/voz.md`: público, temas, formatos que funcionaram, tom, exemplos de ganchos e de
  fechamentos, uso de primeira pessoa, hashtags.
- Remova a chave `_status` do `identidade.json` quando estiver definitivo.

## 6. Validar
Gere `docs/exemplo-carrossel.json` (ou um post real) com a nova identidade, monte uma prancha
lado a lado com 6 a 10 slides originais e ajuste tamanhos de fonte, espaçamentos e cores até a
diferença ficar pequena. Só então comece a produzir posts.
