import*as T from'three';
import{GLTFLoader}from'./vendor/loaders/GLTFLoader.js';
import{criarMao,contornoMao,POSES}from'./mao3d.js';
import{criarCastigos,criarParticulas}from'./castigos.js';
import{compor}from'./trilha.js';
const $=i=>document.getElementById(i),fundo=$('fundo'),g=fundo.getContext('2d'),palco=$('stage');
const INK='#231815',PI=Math.PI,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clone=o=>JSON.parse(JSON.stringify(o));
const NOMES=['Pedra','Papel','Tesoura'],CHAVES=['pedra','papel','tesoura'];
// 1 = a vence, -1 = b vence, 0 = empate
const judge=(a,b)=>[0,1,-1][(a-b+3)%3];
console.assert(judge(0,2)===1&&judge(1,0)===1&&judge(2,1)===1&&judge(2,0)===-1&&judge(1,1)===0,'regra errada');

/* ---------- cena ---------- */
const r=new T.WebGLRenderer({canvas:$('cv'),antialias:true,alpha:true});
const s=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,40),mundo=new T.Group();s.add(mundo);
s.add(new T.HemisphereLight(0xffffff,0xc98a5a,1.9));const sol=new T.DirectionalLight(0xffffff,2.5);sol.position.set(-2.5,3,4);s.add(sol);
const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.65,...o});
const contorno=(m,k=.014)=>{m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normal*${k};`)};return m};
const tinta=()=>contorno(new T.MeshBasicMaterial({color:0x231815,side:T.BackSide})),bordaFixa=tinta();
const comBorda=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.add(new T.Mesh(geo,bordaFixa));return o};
let W=0,H=0,wide=false,homes=[],px=1;
function manchar(p){const q=p.p.clone().project(cam),R=p.r*px*1.3;g.fillStyle='#b80f17';g.beginPath();g.arc((q.x+1)*W/2,(1-q.y)*H/2,R,0,7);g.fill()}
const esfera=new T.SphereGeometry(1,8,6),sangue=criarParticulas(T,mundo,std(0xc4101a,{roughness:.3}),200,esfera,p=>{if(Math.random()<.55)manchar(p)}),lascas=criarParticulas(T,mundo,std(0x8d8a88,{flatShading:true}),40,new T.OctahedronGeometry(1));

const glb=await(await fetch('mao.glb')).arrayBuffer(),ler=()=>new GLTFLoader().parseAsync(glb.slice(0),'');
function pedra3d(){const G=new T.IcosahedronGeometry(.29,1),p=G.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().multiplyScalar(9);v.multiplyScalar(1+.13*Math.sin(n.x*2+1)*Math.cos(n.y*1.7)+.09*Math.sin(n.z*2.4+n.y));p.setXYZ(i,v.x*1.15,v.y*.95,v.z)}
  const lisa=G.clone();G.computeVertexNormals();const o=new T.Mesh(G,std(0xb3aeaa,{flatShading:true,roughness:.95}));for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();lisa.attributes.normal.setXYZ(i,v.x,v.y,v.z);lisa.attributes.position.setXYZ(i,p.getX(i),p.getY(i),p.getZ(i))}o.add(new T.Mesh(lisa,bordaFixa));return o}
function folha3d(){const c=document.createElement('canvas');c.width=384;c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,384,256);x.strokeStyle='#9cc3d8';x.lineWidth=5;for(let y=52;y<240;y+=38){x.beginPath();x.moveTo(24,y);x.lineTo(360,y);x.stroke()}x.strokeStyle='#e58a8a';x.beginPath();x.moveTo(62,0);x.lineTo(62,256);x.stroke();x.strokeStyle=INK;x.lineWidth=10;x.strokeRect(3,3,378,250);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const G=new T.PlaneGeometry(.66,.44,12,1),p=G.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.05*Math.cos(p.getX(i)*5));G.computeVertexNormals();return new T.Mesh(G,new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.9}))}
function lamina(d){const f=new T.Shape();f.moveTo(-.055*d,-.02);f.lineTo(.05*d,-.02);f.lineTo(.045*d,.6);f.quadraticCurveTo(-.05*d,.48,-.055*d,-.02);const G=new T.ExtrudeGeometry(f,{depth:.02,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1});G.translate(0,0,-.01);
  const o=comBorda(G,std(0xdfe7ea,{metalness:.35,roughness:.25}));o.rotation.y=PI/2;const e=new T.Group();e.add(o);return e}

async function hand(who){
  const raiz=(await ler()).scene,mao=criarMao(T,raiz);let malha;raiz.traverse(o=>{if(o.isSkinnedMesh)malha=o});
  malha.material.roughness=.62;malha.material.metalness=0;malha.material.color.setRGB(...(who?[1.5,1.75,1.9]:[.72,.64,.6]));
  const borda=new T.SkinnedMesh(malha.geometry,contornoMao(new T.MeshBasicMaterial({color:0x231815,side:T.BackSide}),.014));borda.morphTargetInfluences=malha.morphTargetInfluences;borda.bind(malha.skeleton,malha.bindMatrix);borda.frustumCulled=false;malha.parent.add(borda);
  mao.misturar(POSES.pedra,POSES.pedra,1);const cas=criarCastigos(T,mao,malha,borda,mundo,sangue);
  const manga=comBorda(new T.CylinderGeometry(.19,.27,2.4,32),std(who?0x3d5a98:0xe2574c)),punho=comBorda(new T.CylinderGeometry(.205,.205,.12,32),std(0xffffff));manga.position.set(-.1,-1.2,0);punho.position.set(-.1,.02,0);raiz.add(manga,punho);
  const pedra=pedra3d();pedra.position.set(.14,.62,.02);const folha=folha3d();folha.position.set(.13,.8,.02);folha.rotation.set(0,PI/2,0);raiz.add(pedra,folha);
  const L=['index1','middle1'].map((n,i)=>{const l=lamina(i?-1:1);l.position.x=.12;mao.osso[n].add(l);return l});
  const mira=new T.Object3D();mira.position.set(.09,.97,-.077);raiz.add(mira);
  const grupo=new T.Group(),lado=new T.Group();raiz.position.x=.07;lado.rotation.y=-PI/2;lado.add(raiz);const esp=new T.Group();esp.scale.x=who?1:-1;esp.add(lado);grupo.add(esp);mundo.add(grupo);
  const h={who,x:0,y:0,z:0,a:0,mao,cas,grupo,mira,machucado:false,malha,
    escala(q,k){for(const o of q==='lamina'?L:[q==='pedra'?pedra:folha]){o.visible=k>.02;o.scale.setScalar(Math.max(k,.02))}},
    por(dy=0){grupo.position.set(h.x,h.y+dy,h.z);grupo.rotation.z=h.a}};
  ['pedra','folha','lamina'].forEach(q=>h.escala(q,0));return h}
const me=await hand(0),op=await hand(1),hands=[me,op];

/* ---------- palco ---------- */
function campo(){
  g.fillStyle='#f6c445';g.fillRect(0,0,W,H);const z=[];
  if(wide)for(let i=0;i<=8;i++)z.push([W/2+(i%2?18:-18)+(4-i)*8,H*i/8]);else for(let i=0;i<=10;i++)z.push([W*i/10,H/2+(i%2?14:-14)+(5-i)*6]);
  const linha=()=>{g.beginPath();z.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q))};
  linha();if(wide){g.lineTo(W,H);g.lineTo(W,0)}else{g.lineTo(W,0);g.lineTo(0,0)}g.closePath();g.fillStyle='#6cc5bd';g.fill();
  g.save();g.globalAlpha=.09;g.fillStyle=INK;g.translate(W/2,H/2);for(let i=0;i<14;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,W+H,i*PI/7,i*PI/7+.2);g.fill()}g.restore();
  linha();g.lineWidth=6;g.lineJoin='miter';g.strokeStyle=INK;g.stroke()}
const home=h=>{[h.x,h.y,h.a]=homes[h.who];h.z=0};
function size(){const b=palco.getBoundingClientRect();if(!b.width)return;W=b.width;H=b.height;const d=Math.min(devicePixelRatio||1,2);
  fundo.width=W*d;fundo.height=H*d;g.setTransform(d,0,0,d,0,0);r.setPixelRatio(d);r.setSize(W,H,false);
  wide=W>H*1.25;const alto=wide?Math.max(1.5,2.9*H/W):Math.max(2.3,1.62*H/W);cam.aspect=W/H;cam.position.set(0,0,alto/2/Math.tan(cam.fov*PI/360));cam.updateProjectionMatrix();cam.updateMatrixWorld();px=H/alto;chao=-alto/2+.08;
  homes=wide?[[-1.13,0,-PI/2],[1.13,0,PI/2]]:[[0,-1.09,0],[0,1.09,PI]];campo();if(!busy)hands.forEach(home)}
let chao=-1,shake=0,last=0,busy=false,score=[0,0];
function frame(t){const dt=Math.min((t-last)/1000,.04);last=t;
  hands.forEach(h=>h.por(!busy&&!calm?Math.sin(t/420+h.who*2)*.014:0));
  mundo.position.set(0,0,0);if(shake>.002&&!calm){mundo.position.set((Math.random()-.5)*shake,(Math.random()-.5)*shake,0);shake*=.88}
  mundo.updateMatrixWorld(true);sangue.passo(dt);lascas.passo(dt);hands.forEach(h=>h.cas.passo(dt,chao));r.render(s,cam);requestAnimationFrame(frame)}
const boom=$('boom');
function say(txt,p,dx=0,dy=0){const q=p.clone().project(cam),X=Math.max(80,Math.min(W-80,(q.x+1)*W/2+dx)),Y=Math.max(70,Math.min(H-60,(1-q.y)*H/2+dy));boom.lastElementChild.textContent=txt;boom.style.left=X+'px';boom.style.top=Y+'px';boom.hidden=false;boom.classList.remove('pop');void boom.offsetWidth;boom.classList.add('pop');clearTimeout(say.t);say.t=setTimeout(()=>boom.hidden=true,750)}

/* ---------- som ---------- */
let ac,geral,musica,combate,on=true;try{on=localStorage.getItem('jokenpo-som')!=='0'}catch{}
// só depois de um toque o navegador libera som; cada toque também acorda o som que o iPhone parou
function abreSom(){
  if(!ac){try{ac=new AudioContext()}catch{return}
    const limite=ac.createDynamicsCompressor(),ganho=(v,para)=>{const k=ac.createGain();k.gain.value=v;k.connect(para);return k};limite.connect(ac.destination);
    geral=ganho(on?1:0,limite);musica=ganho(.75,geral);combate=ganho(0,musica);
    compor().then(({base,luta})=>{const t=ac.currentTime+.05;for(const[b,para]of[[base,musica],[luta,combate]]){const f=ac.createBufferSource();f.buffer=b;f.loop=true;f.connect(para);f.start(t)}}).catch(e=>console.warn('trilha:',e.message))}
  if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{})}
for(const e of['pointerdown','pointerup','keydown'])addEventListener(e,abreSom,{capture:true});
document.addEventListener('visibilitychange',()=>{if(ac)(document.hidden?ac.suspend():ac.resume()).catch(()=>{})});
const volume=(k,v,s=.08)=>k&&k.gain.setTargetAtTime(v,ac.currentTime,s);
function noise(ms,f,v,type='lowpass'){if(!on||!ac)return;const n=ac.sampleRate*ms/1000|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();s.buffer=b;q.type=type;q.frequency.value=f;k.gain.value=v;s.connect(q).connect(k).connect(geral);s.start()}
function tone(f,to,ms,v,type='triangle'){if(!on||!ac)return;const o=ac.createOscillator(),k=ac.createGain(),t=ac.currentTime,e=t+ms/1000;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,e);k.gain.setValueAtTime(v,t);k.gain.exponentialRampToValueAtTime(.001,e);o.connect(k).connect(geral);o.start();o.stop(e)}
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};

/* ---------- animação ---------- */
const wait=ms=>new Promise(f=>setTimeout(f,ms)),io=k=>k<.5?2*k*k:1-2*(1-k)**2,inn=k=>k*k*k,out=k=>1-(1-k)**3,mix=(a,b,k)=>a+(b-a)*k;
const tween=(ms,f,e=io)=>new Promise(fim=>{let t0;const q=t=>{t0??=t;const k=Math.min(1,(t-t0)/ms);f(e(k));k<1?requestAnimationFrame(q):fim()};requestAnimationFrame(q)});
function go(h,to,ms,e){const a={x:h.x,y:h.y,z:h.z,a:h.a},da=to.a===undefined?0:Math.atan2(Math.sin(to.a-a.a),Math.cos(to.a-a.a)),tz=to.z??0;return tween(ms,k=>{h.x=mix(a.x,to.x,k);h.y=mix(a.y,to.y,k);h.z=mix(a.z,tz,k);h.a=a.a+da*k},e)}
const pose=(h,p,ms)=>{const de=clone(h.mao.atual);return tween(ms,k=>h.mao.misturar(de,p,k),out)};
const grow=(h,q,to,ms)=>tween(ms,k=>h.escala(q,to?k:1-k));
// ponto à frente da casa da mão: f = para frente, l = para o lado, z = na direção de quem joga
const ahead=(h,f,l=0,z=0)=>{const[x,y,a]=homes[h.who];return{x:x-Math.sin(a)*f+Math.cos(a)*l,y:y+Math.cos(a)*f+Math.sin(a)*l,z,a}};
const back=(h,ms=380)=>go(h,ahead(h,0),ms),vao=()=>Math.hypot(homes[0][0]-homes[1][0],homes[0][1]-homes[1][1]);
async function tremble(h,ms,amp){const x=h.x,y=h.y;await tween(ms,k=>{const v=calm?0:amp*(1-k);h.x=x+(Math.random()-.5)*v;h.y=y+(Math.random()-.5)*v});h.x=x;h.y=y}

async function stone(w,l){
  await grow(w,'pedra',1,260);
  await go(w,ahead(w,-.12,0,.7),420);
  await go(w,ahead(w,vao()-1.42,0,.2),130,inn);
  const q=ahead(l,.8),p=V(q.x,q.y,.35);shake=.17;buzz([90,40,60]);noise(320,380,1);tone(130,38,300,.7);noise(90,2600,.35,'highpass');
  say('CRAC!',p,wide?0:W*.27,wide?-H*.3:l.who?H*.17:-H*.17);
  lascas.jorrar(p,V(0,1,.4),16,1.3,1.6);sangue.jorrar(p,V(0,1,.2),12,1.1);
  l.machucado=true;l.mao.misturar(POSES.papel,POSES.papel,1);l.mao.torto=1;
  const s2=ahead(l,-.14);l.x=s2.x;l.y=s2.y;
  await wait(170);
  await Promise.all([back(w,420),tremble(l,900,.08)]);
  await grow(w,'pedra',0,200)}

async function snip(w,l){
  await Promise.all([grow(w,'lamina',1,260),tone(1800,2600,260,.06,'sine')]);
  const d=l.cas.proximo();l.por();l.grupo.updateMatrixWorld(true);
  // a tesoura entra pelo lado do mindinho, atravessada no dedo
  const alvo=l.cas.centro(d),eixo=l.cas.rumo(d).setZ(0).normalize(),fora=V(-eixo.y,eixo.x),polegar=l.mao.osso.thumb2.getWorldPosition(V());if(fora.dot(polegar.sub(alvo))>0)fora.negate();
  const ang=Math.atan2(fora.x,-fora.y),spot=f=>{w.grupo.position.set(0,0,0);w.grupo.rotation.z=ang;w.grupo.updateMatrixWorld(true);const m=w.mira.getWorldPosition(V());w.por();return{x:alvo.x-m.x+fora.x*f,y:alvo.y-m.y+fora.y*f,z:alvo.z-m.z,a:ang}};
  const abre=clone(POSES.tesoura),lados=k=>{abre.index[3]=mix(7,-20,k);abre.middle[3]=mix(-4,19,k);w.mao.misturar(abre,abre,1)},mover=(a,b,ms)=>tween(ms,k=>lados(mix(a,b,k)),inn);
  const longe=spot(.42),perto=spot(0);
  await Promise.all([go(w,{...longe,z:.5},520),mover(.35,1,520)]);
  tremble(l,560,.03);
  await Promise.all([go(w,longe,160),mover(1,.1,110)]);noise(60,4200,.5,'highpass');await mover(.1,1,130);
  await go(w,perto,260);await wait(180);
  await mover(1,0,90);
  noise(110,3200,.9,'highpass');tone(900,240,120,.25,'square');buzz([40,30,140]);shake=.08;
  l.machucado=true;l.cas.cortar(d,fora.clone().negate());l.cas.esguichar(d,36,1.7);
  say('TCHAC!',alvo,wide?-W*.2:-W*.32,wide?-H*.1:l.who?H*.2:-H*.2);
  const volta=go(w,spot(.6),300).then(()=>back(w,460));
  for(let k=0;k<7;k++){await wait(130);l.cas.esguichar(d,13-k,1.5-k*.17);if(k%2)noise(70,900,.16)}
  await volta;await Promise.all([grow(w,'lamina',0,180),pose(w,POSES.tesoura,180)])}

async function papercuts(w,l){
  await grow(w,'folha',1,240);
  const f=vao()-1.25;await go(w,ahead(w,f,-.45,.42),300);l.machucado=true;const n=10,t=l.cas.total;let c=0;
  for(let k=0;k<n;k++){
    const d=k%2?-1:1;noise(110,2600+k*160,.4,'bandpass');
    const passa=go(w,{...ahead(w,f+(k%3)*.1,.45*d,.42),a:homes[w.who][2]-d*.35},k<2?190:120,out);
    await wait(k<2?70:45);while(c<Math.ceil((k+1)*t/n))l.cas.abrir(c++);buzz(14);shake=.025;await passa;
    if(k===4){const q=ahead(l,.5);say('ZÁS ZÁS!',V(q.x,q.y),wide?0:-W*.3,wide?-H*.32:0)}}
  await Promise.all([back(w),tremble(l,800,.05)]);
  await grow(w,'folha',0,180)}

/* ---------- partida ---------- */
const HIT=[['Pedra quebra tesoura',stone],['Papel embrulha pedra',papercuts],['Tesoura corta papel',snip]];
const msg=t=>$('msg').textContent=t,picks=[...document.querySelectorAll('#picks button')];
function show(){[['sMe',0],['sOp',1]].forEach(([id,k])=>document.querySelectorAll('#'+id+' i').forEach((e,i)=>e.classList.toggle('on',(k?1-i:i)<score[k])))}
async function play(mine){
  if(busy)return;busy=true;
  abreSom();volume(combate,.9);
  picks.forEach((b,i)=>{b.disabled=true;b.classList.toggle('sel',i===mine)});
  const his=Math.random()*3|0;hands.forEach(h=>h.cas.varrer());
  for(const n of['Pedra…','papel…','tesoura…']){msg(n);tone(300,180,90,.3);
    await Promise.all(hands.map(h=>go(h,ahead(h,-.16),150)));await Promise.all(hands.map(h=>go(h,ahead(h,.04),150,inn)));buzz(10)}
  msg('já!');tone(420,640,150,.35);volume(musica,.18,.03); // a trilha segura a respiração no resultado
  await Promise.all([pose(me,POSES[CHAVES[mine]],130),pose(op,POSES[CHAVES[his]],130),back(me,130),back(op,130)]);
  await wait(650);
  const v=judge(mine,his);
  if(!v){volume(musica,.75,.3);msg(`Empate: ${NOMES[mine].toLowerCase()} com ${NOMES[his].toLowerCase()}. De novo!`);await wait(1300)}
  else{
    const w=v>0?me:op,l=v>0?op:me,[t,hit]=HIT[v>0?mine:his];
    msg(`${t}!`);await wait(350);volume(musica,.4);await hit(w,l);volume(musica,.75,.3);score[w.who]++;show();
    if(score[w.who]===2){volume(combate,0,.3);volume(musica,.3);
      msg(v>0?`Você venceu por ${score[0]} a ${score[1]}!`:`A máquina venceu por ${score[1]} a ${score[0]}.`);
      [523,659,784].forEach((f,i)=>setTimeout(()=>v>0?tone(f,f,260,.3):tone(f/2,f/3,300,.25),i*150));
      pose(w,POSES.tesoura,200);for(let i=0;i<3;i++){await go(w,ahead(w,.14),170,out);await go(w,ahead(w,0),170)}
      $('picks').hidden=true;$('again').hidden=false;$('replay').focus({preventScroll:true});return}
    msg(v>0?'Ponto seu!':'Ponto da máquina.');await wait(1100)}
  // entre rodadas: curativos, e os dedos continuam meio tortos
  await Promise.all(hands.flatMap(h=>{if(h.machucado){h.machucado=false;h.cas.curar();h.mao.torto*=.3}return[pose(h,POSES.pedra,220),back(h,220)]}));
  volume(combate,0,.4);busy=false;picks.forEach(b=>{b.disabled=false;b.classList.remove('sel')});msg(v?'Próxima rodada: escolha':'Escolha de novo')}
function reset(){volume(musica,.75,.3);score=[0,0];show();hands.forEach(h=>{h.machucado=false;h.cas.limpar();h.mao.torto=0;h.mao.misturar(POSES.pedra,POSES.pedra,1);home(h)});sangue.limpar();campo();busy=false;$('picks').hidden=false;$('again').hidden=true;picks.forEach(b=>{b.disabled=false;b.classList.remove('sel')});msg('Escolha sua jogada')}

/* ---------- ícones dos botões: a própria mão 3D ---------- */
export function retrato(chave,n,k=1,ctx){
  r.setPixelRatio(1);r.setSize(n,n,false);const c=new T.PerspectiveCamera(20,1,.1,20),meio=chave==='pedra'?.36:.5,alto=(chave==='pedra'?.92:1.2)/k;c.position.set(0,meio,alto/2/Math.tan(PI/18));
  op.grupo.visible=false;me.x=me.y=me.a=me.z=0;me.por();me.mao.misturar(POSES[chave],POSES[chave],1);const m=me.grupo.children[0].children[0].children[0].children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry');m.forEach(o=>o.visible=false);
  r.render(s,c);ctx.drawImage(r.domElement,0,0);m.forEach(o=>o.visible=true);op.grupo.visible=true}
picks.forEach((b,i)=>{b.onclick=()=>play(i);retrato(CHAVES[i],156,1,b.firstChild.getContext('2d'))});
$('replay').onclick=reset;
try{if(!localStorage.getItem('jokenpo-aviso'))window.abertura.then(()=>{$('aviso').showModal();localStorage.setItem('jokenpo-aviso','1')})}catch{}
function perguntaSair(){if(!$('again').hidden||!busy&&!score[0]&&!score[1])return false;$('sair').showModal();return true}
$('sairSim').onclick=()=>{saindo=true;history.back()};
// Voltar do Android: fecha o que estiver aberto ou pergunta, em vez de sair do jogo no meio da partida.
// O navegador só respeita uma entrada do histórico criada depois de um toque, por isso ela é posta no clique.
let saindo = false, voltaPronta = history.state?.volta === 1;
addEventListener('click', () => { if (!voltaPronta) { voltaPronta = true; history.pushState({ volta: 1 }, ''); } }, true);
addEventListener('popstate', () => {
  voltaPronta = false;
  if (saindo) return history.back();
  const d = document.querySelector('dialog[open]');
  if (d) d.close(); else if (!perguntaSair()) history.back();
});
const rotuloSom=()=>{$('sound').textContent=on?'Som ligado':'Som mudo';$('sound').setAttribute('aria-pressed',on)};rotuloSom();
$('sound').onclick=()=>{on=!on;try{localStorage.setItem('jokenpo-som',on?'1':'0')}catch{}volume(geral,on?1:0,.01);rotuloSom()};
size();reset();new ResizeObserver(size).observe(palco);requestAnimationFrame(frame);
