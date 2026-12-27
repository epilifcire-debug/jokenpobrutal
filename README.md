# Jokenpô Brutal

Pedra, papel e tesoura contra a máquina, em melhor de 3. Site estático e PWA, sem banco e sem variáveis de ambiente.

- Publicar: envie a pasta inteira para qualquer hospedagem estática com HTTPS (GitHub Pages: Settings > Pages > branch `main`, pasta `/`).
- Nova versão: troque `v2.3.1` em `index.html`, `404.html` e `sw.js`.

Arquivos: `jogo.js` (partida e cena), `mao3d.js` (ossos e poses), `castigos.js` (dedo cortado, cortes, curativos), `trilha.js` (música composta por código), `mao.glb` (mão gerada no Tripo, com esqueleto e formas corretivas do Blender) e `vendor/` (three.js 0.170, licença MIT).

Refazer a deformação da mão: em `ferramentas/`, com `bpy`, `numpy`, `scipy`, `sharp` e `@gltf-transform/core` instalados, rode `node dump.mjs`, `python3 mao_blender.py` e `node monta.mjs`; copie `mao2.glb` para `mao.glb`. Mudou pose em `mao3d.js`? Atualize `poses.json` antes.

by: efcsys
