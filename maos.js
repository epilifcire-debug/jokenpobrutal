// As mãos do jogo: um modelo próprio por jogada (nada dobra para virar pedra ou tesoura), trocado com um estalo.
// Eixos dos modelos: +y dedos, +x palma, +z polegar. Só a mão aberta e os dois dedos da tesoura têm ossos.
import{criarDedos,criarCortes}from'./castigos.js';
export const CHAVES=['pedra','papel','tesoura'];
const G=Math.PI/180;
// desvio lateral por junta (graus) depois da pedrada
const TORTOS={index:[24,-52,64],middle:[8,40,-62],ring:[-14,-44,66],pinky:[-26,52,-64],thumb:[0,30,-45]};
// onde o papel corta a mão fechada: altura, lado, giro
const CORTES=[[.6,.08,.4],[.34,-.08,.55],[.6,-.08,-.35],[.42,.1,-.3],[.52,-.02,.5],[.5,-.17,-.5],[.28,.06,-.5],[.45,.16,-.6],[.42,-.2,-.6],[.24,-.09,.2],[.56,.15,.5],[.36,.17,.15],[.18,0,-.25],[.48,-.1,.35]];
const CURATIVOS={papel:[[.38,.03,.5],[.26,-.1,-.4],[.3,.12,-.2]],tesoura:[[.27,.04,.4],[.4,.1,-.5],[.2,-.1,-.2]]};
export async function criarMaos(T,ler,who,{contorno,cena,sangue}){
  const raiz=new T.Group(),M={},mapas=who?null:await Promise.all(CHAVES.map(k=>new T.TextureLoader().loadAsync(`maos/${k}-escura.jpg`)));
  for(const[i,k]of CHAVES.entries()){
    const g=(await ler(k)).scene,osso={};let malha;g.traverse(o=>{if(o.isMesh)malha=o;if(o.isBone)osso[o.name]=o});
    const mat=malha.material;mat.roughness=.55;mat.metalness=0;if(mapas){mapas[i].flipY=false;mapas[i].colorSpace=T.SRGBColorSpace;mat.map=mapas[i]}
    const tinta=contorno(new T.MeshBasicMaterial({color:0x231815,side:T.BackSide}),.011),borda=malha.isSkinnedMesh?new T.SkinnedMesh(malha.geometry,tinta):new T.Mesh(malha.geometry,tinta);
    if(malha.isSkinnedMesh)borda.bind(malha.skeleton,malha.bindMatrix);malha.frustumCulled=borda.frustumCulled=false;malha.parent.add(borda);
    M[k]={g,malha,borda,osso,ext:osso.palm?.userData??malha.userData,base:osso.palm??g};raiz.add(g)}
  const{papel,tesoura,pedra}=M,q=new T.Quaternion(),x=new T.Vector3(1,0,0),v=a=>new T.Vector3(...a);
  // mão fechada e tesoura: faixa no dedo que já foi cortado
  const branco=new T.MeshStandardMaterial({color:0xfff4e0,roughness:.6}),faixas={pinky:[],ring:[]};
  for(const m of[pedra,tesoura])for(const n in faixas){const[a,b,R]=m.ext.seg[n],p=v(a),z=v(b),f=new T.Mesh(new T.CapsuleGeometry(R*1.12,p.distanceTo(z)*.55,8,20),branco),c=new T.Mesh(f.geometry,contorno(new T.MeshBasicMaterial({color:0x231815,side:T.BackSide}),.008));f.add(c);f.position.copy(p).lerp(z,.5);f.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),z.sub(p).normalize());f.visible=false;m.g.add(f);faixas[n].push(f)}
  const dedos=criarDedos(T,papel,cena,sangue),cortes=criarCortes(T,pedra,CORTES,sangue),cur={papel:criarCortes(T,papel,CURATIVOS.papel,sangue),tesoura:criarCortes(T,tesoura,CURATIVOS.tesoura,sangue)};
  let torto=0,ferida=false,atual='pedra';
  const entorta=t=>{torto=t;for(const d in TORTOS)TORTOS[d].forEach((g,j)=>papel.osso[d+(j+1)].quaternion.setFromAxisAngle(x,g*G*t))};
  // tesoura: 0 = lâminas fechadas, 1 = abertas
  const J=tesoura.ext.juntas,ang=d=>Math.atan2(J[d][1][2]-J[d][0][2],J[d][1][1]-J[d][0][1]),ai=ang('index'),am=ang('middle'),meio=(ai+am)/2;
  const abrir=k=>{tesoura.osso.index1.quaternion.setFromAxisAngle(x,(meio-ai)*(1-k)*.92+k*5*G);tesoura.osso.middle1.quaternion.setFromAxisAngle(x,(meio-am)*(1-k)*.92-k*5*G)};
  const parada=()=>{for(const d of['index1','middle1'])tesoura.osso[d].quaternion.identity()};
  const mira=new T.Object3D(),b=v(J.index[0]).lerp(v(J.middle[0]),.5);mira.position.set(b.x+.1,b.y+Math.cos(meio)*.44,b.z+Math.sin(meio)*.44);raiz.add(mira);
  const mao={raiz,papel,tesoura,mira,dedos,cortes,abrir,parada,angulos:{index1:ai,middle1:am},
    ver(k){atual=k;for(const c of CHAVES)M[c].g.visible=c===k},get atual(){return atual},
    // estalo: a mão murcha, troca de modelo e estufa
    estalo(k,t){const f=t<.35?1-t/.35*.22:1+.16*Math.sin((t-.35)/.65*Math.PI)*(1-(t-.35)/.65*.4);if(t>=.35&&atual!==k)mao.ver(k);raiz.scale.set(f,t<.35?f:2-f<.9?1.06:f,f);if(t>=1)raiz.scale.set(1,1,1)},
    entorta,feriu(){ferida=true},
    curar(){if(torto)entorta(.25);dedos.curar();cortes.curar();if(ferida&&!dedos.algum())for(const c of Object.values(cur))c.mostrarCurativo();if(ferida&&torto)cortes.mostrarCurativo();for(const n in faixas)faixas[n].forEach(f=>f.visible=dedos.cortado(n))},
    limpar(){ferida=false;entorta(0);parada();dedos.limpar();cortes.limpar();for(const c of Object.values(cur))c.limpar();for(const n in faixas)faixas[n].forEach(f=>f.visible=false);mao.ver('pedra')}};
  mao.limpar();return mao}
