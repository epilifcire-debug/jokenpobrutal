// Mude VERSAO junto com o "v" do rodapé a cada publicação: é isso que dispara o aviso de atualização.
const VERSAO='jokenpo-v3.1.0';
const ARQUIVOS=['./','index.html','404.html','manifest.webmanifest','icon-192.png?v=3.1.0','icon-512.png?v=3.1.0','logo.webp?v=3.1.0','abertura.webp?v=3.1.0','jogo.js','maos.js','castigos.js','trilha.js','ajustes.js','fontes/bowlby-one-400.woff2','fontes/figtree-500.woff2','fontes/figtree-700.woff2','maos/pedra.glb','maos/papel.glb','maos/tesoura.glb','maos/pedra-escura.jpg','maos/papel-escura.jpg','maos/tesoura-escura.jpg','vendor/three.module.min.js','vendor/loaders/GLTFLoader.js','vendor/utils/BufferGeometryUtils.js','vendor/geometries/DecalGeometry.js'];
addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jokenpo-')&&n!==VERSAO).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('message',e=>{if(e.data==='pular')skipWaiting()});
addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(!e.request.url.startsWith(registration.scope))return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
