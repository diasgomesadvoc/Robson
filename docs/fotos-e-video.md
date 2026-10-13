# Fotos e vídeo

## Ordem de preferência das fotos
1. Fotos reais do usuário (`fotos/pessoais`), inclusive recortes sem fundo.
2. Fotos já baixadas (`fotos/banco`).
3. Busca nova na internet.
4. Gráfico desenhado (diagrama, linha do tempo, etapas, número) quando explicar for melhor que mostrar.

## Recortes da pessoa (PNG sem fundo)
- Antes de usar: `node ferramentas/aparar.mjs <entrada.png|webp> fotos/pessoais/<nome>.png`.
- No `carrossel.json`, use no campo `recorte` sobre uma moldura de cor (`"foto": {"cor": "medio"}`)
  ou sobre uma foto. Com `altura` acima de 100, a cabeça sai da moldura; a moldura desce sozinha
  para não cobrir o texto. `alinhar`: `centro`, `esquerda` ou `direita`.
- Nunca gere, invente ou altere rosto.

## Busca na internet (uma foto por vez)
Unsplash e Pexels bloqueiam scripts; não tente contornar. Use o navegador embutido:
1. Abra `https://unsplash.com/s/photos/<termos-em-ingles>?orientation=landscape&license=free`
   (`orientation=portrait` para capa).
2. Extraia os resultados com `javascript_tool`:
   ```js
   window.scrollTo(0, 3000); await new Promise(r => setTimeout(r, 2000));
   const vistos = new Set(), out = [];
   document.querySelectorAll('img').forEach(i => {
     const a = i.closest('a')?.getAttribute('href') || '', src = i.currentSrc || i.src;
     if (!/\/fotografias\/|\/photos\//.test(a) || !src.includes('images.unsplash.com/photo-') || vistos.has(a)) return;
     vistos.add(a); out.push({ pagina: new URL(a, location.origin).href, base: src.split('?')[0], alt: i.alt });
   });
   JSON.stringify(out.slice(0, 12))
   ```
   (já descarta Unsplash+, que é pago, e anúncios do iStock).
3. Salve como `candidatas.json` (no scratchpad) e rode `node ferramentas/prancha.mjs <candidatas.json> <prancha.png> [--retrato]`.
4. Veja a prancha. Descarte foto com rosto reconhecível em destaque, marca ou app visível, texto
   em inglês ou clima que não combina com a paleta. Recomende 1 ou 2.
5. Mostre a prancha ao usuário (SendUserFile) e peça a escolha. A escolha autoriza o download:
   diga nome do arquivo, origem e tamanho aproximado (cerca de 0,5 a 1 MB).
6. `node ferramentas/baixar-foto.mjs <base> fotos/banco/<nome-descritivo>.jpg <pagina>`: grava
   em 2160 px e registra o crédito em `fotos/banco/creditos.txt`.

Licença Unsplash: uso comercial livre, sem crédito obrigatório. O banco não garante autorização
de imagem das pessoas, por isso prefira mãos e detalhes a rostos.

## Vídeo virando texto
Os vídeos do usuário costumam vir com legenda na tela; dá para ler a fala sem transcrição:
```bash
FF="C:/Users/Vinicius/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-8.1.1-full_build/bin"
"$FF/ffprobe.exe" -v error -show_entries format=duration -of default=nw=1 video.mp4
"$FF/ffmpeg.exe" -v error -y -i video.mp4 -vf "fps=1/4,scale=200:-1,tile=8x4:padding=4" -frames:v 1 quadros.png
"$FF/ffmpeg.exe" -v error -y -i video.mp4 -vf "fps=2,crop=720:170:0:870,scale=480:-1,tile=3x12:padding=6:color=red" legendas-%02d.png
"$FF/ffmpeg.exe" -v error -y -ss 33 -i video.mp4 -frames:v 1 quadro-33.png
```
1. `quadros.png` mostra o vídeo a cada 4 s: veja onde fica a legenda e o que aparece na tela
   (manchete, dado, diagrama).
2. Ajuste o `crop` (largura:altura:x:y) à faixa da legenda e gere as pranchas de legenda.
3. Leia as pranchas em ordem e reconstrua a fala (legendas repetidas são o mesmo trecho).
4. Extraia em tamanho cheio os quadros com informação na tela (`-ss <segundos>`).
5. Confira cada afirmação do vídeo antes de virar slide: fala informal simplifica.
Se o vídeo não tiver legenda, avise o usuário: será preciso instalar uma ferramenta de transcrição.
