# Jokenpô Brutal

Pedra, papel e tesoura contra a máquina, em melhor de 3. Site estático e PWA, sem banco e sem variáveis de ambiente.

- Publicar: envie a pasta inteira para qualquer hospedagem estática com HTTPS (GitHub Pages: Settings > Pages > branch `main`, pasta `/`).
- Nova versão: troque `v3.1.0` em `index.html`, `404.html` e `sw.js`.

Arquivos: `jogo.js` (partida e cena), `maos.js` (um modelo por jogada e a troca entre eles), `castigos.js` (dedo cortado, cortes, curativos), `trilha.js` (música composta por código), `maos/` (três mãos geradas no Tripo a partir de imagem do Gemini; `-escura.jpg` recolore a mão do jogador) e `vendor/` (three.js 0.170, licença MIT).

Refazer as mãos: `ferramentas/` tem os passos usados (`prep2.mjs` decodifica o GLB do Tripo, `textura.mjs` e `cores.py` fazem a versão escura, `assa.mjs` padroniza, emagrece e põe os ossos). Precisa de `@gltf-transform/*`, `meshoptimizer`, `sharp` e Pillow.

by: efcsys
