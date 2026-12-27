// Castigos sobre a mesma mão: dedo cortado (recorte no shader + toco + pedaço solto), cortes de papel (decalques) e curativos.
import{DecalGeometry}from'./vendor/geometries/DecalGeometry.js';
export function criarParticulas(T,cena,mat,N,g0,aoMorrer){
  const im=new T.InstancedMesh(g0,mat,N),G=[],M=new T.Matrix4();im.frustumCulled=false;im.count=0;cena.add(im);
  return{limpar(){G.length=0},
    jorrar(p,d,n,f,r=1){for(let i=0;i<n&&G.length<N;i++)G.push({p:p.clone(),v:d.clone().multiplyScalar(f*(.5+Math.random()*.7)).add(new T.Vector3().randomDirection().multiplyScalar(f*.28)),r:(.007+Math.random()*.014)*r,t:.5+Math.random()*.7})},
    passo(dt){for(let i=G.length;i--;){const g=G[i];g.t-=dt;g.v.y-=4*dt;g.p.addScaledVector(g.v,dt);if(g.t<0){aoMorrer?.(g);G.splice(i,1)}}
      G.forEach((g,i)=>im.setMatrixAt(i,M.makeScale(g.r,g.r,g.r).setPosition(g.p)));im.count=G.length;im.instanceMatrix.needsUpdate=true}}}
export function criarCastigos(T,mao,malha,borda,cena,sangue){
  const geo=malha.geometry,pos=geo.attributes.position,JI=geo.attributes.skinIndex,JW=geo.attributes.skinWeight,ossos=malha.skeleton.bones,v=new T.Vector3();
  const rep=n=>{const s=new T.Vector3();for(let o=mao.osso[n];o&&o.isBone;o=o.parent)s.add(o.position);return s};
  const verm=new T.MeshStandardMaterial({color:0xc4101a,roughness:.3}),branco=new T.MeshStandardMaterial({color:0xfff4e0,roughness:.6});
  // distância de cada vértice ao plano de corte: x = mindinho, y = anelar
  const NOMES=['pinky','ring'],corte=new Float32Array(pos.count*2).fill(-1),liga={value:new T.Vector2()};
  const dedos=NOMES.map((n,f)=>{
    const j2=rep(n+2),j3=rep(n+3),ponta=new T.Vector3(...mao.osso.palm.userData.tips[n]),C=j2.clone().lerp(j3,.5),dir=ponta.clone().sub(j2).normalize(),meus=new Set(ossos.map((b,i)=>b.name.startsWith(n)?i:-1)),anel=[];
    for(let i=0;i<pos.count;i++){let w=0;for(let k=0;k<4;k++)if(meus.has(JI.getComponent(i,k)))w+=JW.getComponent(i,k);if(w<.5)continue;v.fromBufferAttribute(pos,i).sub(C);const a=corte[i*2+f]=v.dot(dir);if(Math.abs(a)<.014)anel.push(v.clone().addScaledVector(dir,-a))}
    const meio=anel.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(anel.length),raio=anel.reduce((s,p)=>s+p.distanceTo(meio),0)/anel.length;meio.add(C);
    return{n,f,j2,ponta,C,dir,meio,raio}});
  geo.setAttribute('corte',new T.BufferAttribute(corte,2));
  function recorte(m,teste,chave){const antes=m.onBeforeCompile;m.onBeforeCompile=(q,r)=>{antes?.(q,r);q.uniforms.uCorte=liga;q.vertexShader='attribute vec2 corte;varying vec2 vCorte;\n'+q.vertexShader.replace('void main() {','void main() {vCorte=corte;');
    q.fragmentShader='uniform vec2 uCorte;varying vec2 vCorte;\n'+q.fragmentShader.replace('void main() {',`void main() {if(${teste})discard;`)};m.customProgramCacheKey=()=>chave+m.type;m.needsUpdate=true;return m}
  const inflar=borda.material.onBeforeCompile,idx=geo.index;
  for(const d of dedos){
    const tri=[];for(let i=0;i<idx.count;i+=3){const t=[0,1,2].map(k=>idx.getX(i+k));if(t.some(k=>corte[k*2+d.f]>0))tri.push(...t)}
    const g2=new T.BufferGeometry();for(const n of['position','normal','uv','corte','_fino'])g2.setAttribute(n,geo.attributes[n]);g2.setIndex(tri);
    d.pivo=d.C.clone().lerp(d.ponta,.5);d.solto=new T.Group();d.solto.matrixAutoUpdate=false;const eixo='xy'[d.f];
    d.pele=recorte(malha.material.clone(),`vCorte.${eixo}<0.`,'solto'+eixo);const b=borda.material.clone();b.onBeforeCompile=inflar;recorte(b,`vCorte.${eixo}<0.`,'solto'+eixo);
    for(const m of[d.pele,b]){const o=new T.Mesh(g2,m);o.position.copy(d.pivo).negate();o.frustumCulled=false;d.solto.add(o)}
    const tampa=s=>{const g=new T.Group(),c=new T.Mesh(new T.SphereGeometry(d.raio*1.04,24,12),verm),o=new T.Mesh(new T.SphereGeometry(d.raio*.42,16,10),branco);c.scale.y=.3;o.scale.y=.7;o.position.y=d.raio*.16;g.add(c,o);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.dir.clone().multiplyScalar(s));return g};
    d.toco=tampa(1);d.toco.position.copy(d.meio).sub(d.j2);mao.osso[d.n+2].add(d.toco);
    const t2=tampa(-1);t2.position.copy(d.meio).sub(d.pivo);d.solto.add(t2);cena.add(d.solto);
    d.faixa=new T.Group();const f=new T.Mesh(new T.CapsuleGeometry(d.raio*1.12,.03,8,20),branco),p=new T.Mesh(new T.SphereGeometry(d.raio*.5,16,10),verm);p.position.y=d.raio*.85+.01;p.scale.y=.5;d.faixa.add(f,p);d.faixa.quaternion.copy(d.toco.quaternion);d.faixa.position.copy(d.toco.position).addScaledVector(d.dir,-.012);mao.osso[d.n+2].add(d.faixa);
    d.toco.visible=d.solto.visible=d.faixa.visible=false;d.vel=new T.Vector3();d.p=new T.Vector3();d.ang=0;d.w=0;d.base=new T.Matrix4()}
  recorte(malha.material,'(uCorte.x>.5&&vCorte.x>0.)||(uCorte.y>.5&&vCorte.y>0.)','mao');recorte(borda.material,'(uCorte.x>.5&&vCorte.x>0.)||(uCorte.y>.5&&vCorte.y>0.)','mao');
  // texturas dos cortes e do curativo
  const tela=f=>{const c=document.createElement('canvas');c.width=256;c.height=128;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,roughness:.45})};
  const tx=[0,1,2].map(k=>tela(x=>{const lente=(e,cor)=>{x.fillStyle=cor;x.beginPath();x.moveTo(12-e,44);x.quadraticCurveTo(128,24-e,244+e,44);x.quadraticCurveTo(128,64+e,12-e,44);x.fill()};
    lente(4,'#5e0509');x.fillStyle='#c4101a';[[70,30+k*14],[132,64-k*12],[180,26+k*18]].forEach(([X,L],i)=>{x.beginPath();x.roundRect(X,44,9-i,L,5);x.arc(X+4.5-i/2,44+L,6.5-i,0,7);x.fill()});lente(0,'#d4141c');x.fillStyle='#7d0a10';x.beginPath();x.moveTo(36,44);x.quadraticCurveTo(128,37,220,44);x.quadraticCurveTo(128,51,36,44);x.fill()}));
  const band=tela(x=>{x.fillStyle='#fff1d6';x.strokeStyle='#231815';x.lineWidth=8;x.beginPath();x.roundRect(14,30,228,68,34);x.fill();x.stroke();x.fillStyle='#e0a878';x.fillRect(92,36,72,56);x.fillStyle='#b97a4c';for(const X of[110,128,146])for(const Y of[52,76])x.fillRect(X-3,Y-3,6,6)});
  const cortes=[],mundo=new T.Vector3(),dm=new T.Vector3();
  { // com a mão fechada e a raiz na origem. DecalGeometry ignora o esqueleto: usa uma cópia da malha já dobrada
    mao.raiz.updateMatrixWorld(true);const R=new T.Raycaster(),o=new T.Object3D(),gp=new T.BufferGeometry(),pp=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)malha.localToWorld(malha.getVertexPosition(i,v)).toArray(pp,i*3);gp.setAttribute('position',new T.BufferAttribute(pp,3));gp.setIndex(idx);gp.computeVertexNormals();const fixa=new T.Mesh(gp);
    [[.55,-.08,.4],[.36,.08,.55],[.56,.05,-.35],[.42,-.06,-.3],[.5,.02,.5],[.52,.14,-.5],[.31,-.06,-.5],[.46,-.1,-.6],[.47,.17,-.6],[.27,.09,.2],[.5,-.12,.5],[.41,.16,.15],[.22,0,-.25],[.5,.1,.35]].forEach(([y,z,g],i)=>{
      R.set(new T.Vector3(2,y,z),new T.Vector3(-1,0,0));const h=R.intersectObject(fixa,false)[0];if(!h)return;
      const n=h.face.normal.clone();n.x=Math.abs(n.x);n.lerp(new T.Vector3(1,0,0),.6).normalize();o.position.copy(h.point);o.lookAt(h.point.clone().add(n));o.rotateZ(g);
      const d=new T.Mesh(new DecalGeometry(fixa,h.point,o.rotation,new T.Vector3(.15+i%3*.02,.08,.1)),tx[i%3]);d.visible=false;d.renderOrder=2;d.userData={tx:tx[i%3],c:h.point.clone()};
      let b=0,bw=-1;for(let k=0;k<4;k++)if(JW.getComponent(h.face.a,k)>bw){bw=JW.getComponent(h.face.a,k);b=JI.getComponent(h.face.a,k)}
      ossos[b].attach(d);cortes.push(d)})}
  const centro=d=>d.toco.getWorldPosition(new T.Vector3()),rumo=d=>d.dir.clone().transformDirection(mao.osso[d.n+2].matrixWorld),R4=new T.Matrix4();
  const proximo=()=>dedos.find(d=>!liga.value.getComponent(d.f))||dedos[1];
  return{total:cortes.length,proximo,centro,rumo,
    limpar(){liga.value.set(0,0);dedos.forEach(d=>d.toco.visible=d.solto.visible=d.faixa.visible=false);cortes.forEach(c=>c.visible=false)},
    varrer(){dedos.forEach(d=>d.solto.visible=false)},
    curar(){dedos.forEach(d=>{if(d.toco.visible){d.toco.visible=false;d.faixa.visible=true}});cortes.forEach((c,i)=>{if(c.visible){c.material=band;c.visible=i%3===0}})},
    cortar(d,lado){liga.value.setComponent(d.f,1);d.toco.visible=true;const b=mao.osso[d.n+2];b.updateWorldMatrix(true,true);d.p.copy(b.localToWorld(d.pivo.clone().sub(d.j2)));d.base.copy(b.matrixWorld).setPosition(0,0,0);d.pele.color.copy(malha.material.color);d.ang=0;d.w=9;d.vel.copy(lado).multiplyScalar(.45).add(new T.Vector3(0,1.5,.3));d.solto.visible=true},
    esguichar(d,n,f){sangue.jorrar(centro(d),rumo(d),n,f)},
    abrir(i){const c=cortes[i];if(!c)return;c.material=c.userData.tx;c.visible=true;c.updateWorldMatrix(true,false);c.localToWorld(mundo.copy(c.userData.c));sangue.jorrar(mundo,dm.set((Math.random()-.5)*1.6,.9,.6),5,.7)},
    passo(dt,chao){for(const d of dedos)if(d.solto.visible){d.vel.y-=4.5*dt;d.p.addScaledVector(d.vel,dt);d.ang+=d.w*dt;if(d.p.y<chao){d.p.y=chao;d.vel.y*=-.35;if(Math.abs(d.vel.y)<.2)d.vel.y=0;d.vel.x*=.5;d.vel.z*=.5;d.w*=.35}
      d.solto.matrix.copy(R4.makeRotationZ(d.ang)).multiply(d.base).setPosition(d.p)}}}}
