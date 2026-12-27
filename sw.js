// Mude VERSAO junto com o "v" do rodapé a cada publicação: é isso que dispara o aviso de atualização.
const VERSAO='jokenpo-v2.4.0';
const ARQUIVOS=['./','index.html','404.html','manifest.webmanifest','icon-192.png?v=2.4.0','icon-512.png?v=2.4.0','logo.webp?v=2.4.0','abertura.webp?v=2.4.0','jogo.js','mao3d.js','castigos.js','trilha.js','mao.glb','vendor/three.module.min.js','vendor/loaders/GLTFLoader.js','vendor/utils/BufferGeometryUtils.js','vendor/geometries/DecalGeometry.js'];
addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'}))))));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jokenpo-')&&n!==VERSAO).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('message',e=>{if(e.data==='pular')skipWaiting()});
addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const fonte=/fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname);
  if(!fonte&&!e.request.url.startsWith(registration.scope))return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(fonte){const c=n.clone();e.waitUntil(caches.open(VERSAO).then(k=>k.put(e.request,c)))}return n})));
});
