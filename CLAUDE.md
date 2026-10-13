# Perfil pessoal: conteúdo para o Instagram

Projeto para criar posts e carrosseis do **perfil pessoal** do usuário no Instagram: pautas,
roteiros, legendas e slides prontos (PNG 1080x1350). O usuário é advogado e produz vídeos
explicando temas jurídicos para empresários (exemplo: o vídeo sobre split payment).

Este projeto reaproveita o **método** criado para o perfil do escritório, mas **não a identidade
visual do escritório**. A identidade do perfil pessoal é definida aqui, a partir dos posts
pessoais do usuário.

- Não use a skill `carrossel-dias-gomes` (é do escritório) nem a `instagram-carousel` (genérica,
  com barra de progresso, setas e degradê). Tudo o que importa delas já está adaptado nesta pasta.
- Não use cores, fontes, logo, nome ou fotos da Dias Gomes Advocacia aqui, a menos que o usuário
  peça explicitamente.

## Estrutura

```
CLAUDE.md                  este arquivo
docs/
  metodo-conteudo.md       formatos, ângulo, voz, publicidade da advocacia (OAB), legenda, pautas
  metodo-identidade.md     como extrair a identidade visual dos posts de referência
  fotos-e-video.md         busca de fotos na internet, recortes da pessoa, vídeo virando texto
  formato-json.md          todos os campos do carrossel.json
  exemplo-carrossel.json   carrossel completo de exemplo (split payment), com fotos reservadas
identidade/
  identidade.json          cores, fontes, @, nome, avatar: o gerador lê daqui (PROVISÓRIO até a análise)
  identidade-visual.md     guia visual do perfil (criar na análise)
  voz.md                   tom, temas e público do perfil (criar na análise)
  fontes/  marca/          arquivos de fonte e avatar/logo pessoal
referencias/               posts do perfil pessoal que mais deram resultado (uma pasta por post)
fotos/pessoais/            fotos reais do usuário (inclusive recortes sem fundo)
fotos/banco/               fotos baixadas de bancos de imagem + creditos.txt
posts/AAAA-MM-DD-tema/     um post por pasta: carrossel.json, slide-NN.png, montagem.png, legenda.txt
ferramentas/               scripts (Node + Playwright, já instalados)
```

## Primeira conversa: definir a identidade (obrigatório antes do primeiro post)

O arquivo `identidade/identidade.json` está com valores neutros provisórios. Antes de criar posts:
1. Peça ao usuário os posts do perfil pessoal que mais deram resultado, uma pasta por post em
   `referencias/` (ou o caminho onde estiverem), e, se houver, os números de cada um.
2. Siga `docs/metodo-identidade.md`: analise slide a slide, meça as cores, compare fontes,
   catalogue os modelos de slide e a estrutura do conteúdo.
3. Escreva `identidade/identidade-visual.md` e `identidade/voz.md`, preencha `identidade.json`
   e baixe as fontes escolhidas para `identidade/fontes/`.
4. Gere um carrossel de teste (por exemplo, `docs/exemplo-carrossel.json`) com a nova identidade,
   compare lado a lado com as referências e ajuste até ficar fiel. Mostre ao usuário.
5. Se o estilo do perfil pessoal pedir um modelo de slide que o gerador não tem, adapte
   `ferramentas/render.mjs` (é uma cópia deste projeto, pode mudar à vontade) e documente em
   `docs/formato-json.md`.
6. Grave na memória os fatos que não estão nos arquivos (preferências, o que funcionou).

Se o usuário ainda não tiver posts de referência, proponha 2 ou 3 direções visuais em slides
de teste e deixe ele escolher.

## Fluxo de cada post

1. **Entender o pedido**: tema, formato (recomende um dos de `docs/metodo-conteudo.md`), fonte
   (vídeo, texto, caso real anonimizado), fotos disponíveis. Pergunte só o que faltar.
2. **Fonte em vídeo**: leia a fala pelas legendas na tela (`docs/fotos-e-video.md`).
3. **Checar os fatos jurídicos**: todo número, prazo, percentual e regra precisa estar correto e
   vigente. Confira com WebSearch em fonte oficial ou especializada, diga o que foi conferido e
   cite as fontes. O vídeo ou o rascunho pode simplificar demais: corrija e avise. Reforma
   tributária: confira cronograma e regra de transição na data de hoje.
4. **Roteiro e legenda para aprovação**: tabela com nº do slide, modelo, fundo, texto exato e
   foto ou gráfico; depois a legenda. Não gere imagens antes do ok.
5. **Gerar**: crie `posts/AAAA-MM-DD-slug/carrossel.json` (`docs/formato-json.md`) e rode
   `node ferramentas/render.mjs "posts/.../carrossel.json"`. Abra `montagem.png` e cada slide,
   compare com as referências, corrija e gere de novo até ficar no padrão.
6. **Entregar**: caminho da pasta, montagem (SendUserFile), legenda e pendências. **Nunca publique
   nem agende** nada: quem posta é o usuário.

Se o usuário pedir o conteúdo como **prompt ou briefing** para outra ferramenta (Canva, gerador de
imagem, editor de vídeo), entregue o roteiro nesse formato, com a identidade descrita em texto.

## Regras

- Português do Brasil, acentuação correta. Nunca use travessão nem meia-risca (U+2014, U+2013);
  use vírgula, dois-pontos ou ponto. O gerador recusa esses caracteres.
- Publicidade da advocacia vale também para o perfil pessoal de advogado (Provimento 205/2021
  da OAB): conteúdo informativo, sem promessa de resultado, sem preço, sem captação direta, sem
  identificar cliente. Detalhes em `docs/metodo-conteudo.md`.
- Pessoas reais só com fotos reais do usuário. Nunca gere, invente ou altere rosto.
- Fotos de banco: só com licença livre e com a escolha do usuário (a escolha autoriza o download).
- Evite citar políticos ou candidatos nos slides; tema político, de forma neutra na legenda.
- Dúvida de conteúdo ou de identidade: pergunte. Dúvida técnica com resposta padrão: decida e siga.

## Comandos

```bash
node ferramentas/render.mjs "<pasta do post>/carrossel.json"            # gera os slides
node ferramentas/render.mjs "<...>/carrossel.json" --slide 3            # só um slide
node ferramentas/medir-cores.mjs referencias                            # paleta dos posts de referência
node ferramentas/comparar-fontes.mjs --ref <img> --recorte x,y,w,h --texto "..." --fontes "A:500,B:500" --saida <png>
node ferramentas/prancha.mjs <candidatas.json> <prancha.png> [--retrato]  # opções de foto numeradas
node ferramentas/baixar-foto.mjs <base> fotos/banco/<nome>.jpg <pagina>   # baixa a foto escolhida
node ferramentas/aparar.mjs <recorte.png> fotos/pessoais/<nome>.png       # apara bordas transparentes
```
FFmpeg (vídeos): `C:/Users/Vinicius/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-8.1.1-full_build/bin/ffmpeg.exe`.
Arquivos temporários (pranchas de análise, recortes de teste) vão para o scratchpad, não para cá.
