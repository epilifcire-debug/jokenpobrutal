// Mão articulada. Eixos do modelo: +y dedos, +x palma, -z polegar.
export const DEDOS=['index','middle','ring','pinky'];
const G=Math.PI/180;
// por dedo: [dobra1, dobra2, dobra3, abertura]; polegar: [cruzar, deitar, dobra2, dobra3], negativo fecha sobre a palma
// cor: quanto entra da forma corretiva do polegar em [pedra, tesoura]
export const POSES={
  pedra:{index:[78,98,62,0],middle:[80,98,62,0],ring:[82,98,60,0],pinky:[84,96,58,-8],thumb:[-45,16,-55,-40],cor:[1,0]},
  papel:{index:[-8,2,2,-4],middle:[-8,2,2,0],ring:[-8,2,2,3],pinky:[-8,2,2,5],thumb:[8,-8,0,0],cor:[0,0]},
  tesoura:{index:[-4,2,2,-11],middle:[-4,2,2,11],ring:[80,98,60,0],pinky:[84,96,58,-8],thumb:[-20,22,-75,-55],cor:[0,1]}};
// desvio lateral por junta (graus): os dedos tortos
export const TORTOS={index:[-24,52,-64],middle:[-8,-40,62],ring:[14,44,-66],pinky:[26,-52,64],thumb:[0,-30,45]};
const junto=p=>p.thumb[2]<-30; // polegar fechado
export function criarMao(T,cena){
  let morfo=[];const raiz=cena,osso={},x=new T.Vector3(1,0,0),q=new T.Quaternion(),e=new T.Vector3();
  raiz.updateMatrixWorld(true);raiz.traverse(o=>{if(o.isBone)osso[o.name]=o;if(o.isMesh){o.frustumCulled=false;if(o.morphTargetInfluences)morfo=o.morphTargetInfluences}});
  const tips=osso.palm.userData.tips,p=n=>osso[n].getWorldPosition(new T.Vector3()),eixo={};
  for(const d of[...DEDOS,'thumb']){const J=[p(d+1),p(d+2),p(d+3),new T.Vector3(...tips[d])];
    for(let j=0;j<3;j++){const u=J[j+1].clone().sub(J[j]).normalize();eixo[d+(j+1)]=u.clone().cross(x).normalize()}}
  const atual=JSON.parse(JSON.stringify(POSES.papel));let torto=0;
  const gira=(o,ax,g)=>o.quaternion.premultiply(q.setFromAxisAngle(ax,g*G));
  function aplicar(){
    // formas corretivas gravadas no Blender: entram conforme o dedo dobra
    DEDOS.forEach((d,i)=>morfo[i]=Math.min(1,Math.max(0,(atual[d][1]-2)/94))**1.4);morfo[4]=atual.cor[0];morfo[5]=atual.cor[1];
    for(const d of DEDOS){const a=atual[d];for(let j=0;j<3;j++){const o=osso[d+(j+1)];o.quaternion.identity();gira(o,eixo[d+(j+1)],a[j]);gira(o,x,(j?0:a[3])+torto*TORTOS[d][j])}}
    const[c,f,b,k]=atual.thumb,o=osso.thumb1;o.quaternion.identity();gira(o,x,f);gira(o,e.set(0,1,0),c);
    osso.thumb2.quaternion.identity();gira(osso.thumb2,e.set(0,1,0),b);gira(osso.thumb2,x,torto*TORTOS.thumb[1]);osso.thumb3.quaternion.identity();gira(osso.thumb3,e.set(0,1,0),k);gira(osso.thumb3,x,torto*TORTOS.thumb[2])}
  return{raiz,osso,atual,aplicar,set torto(v){torto=v;aplicar()},get torto(){return torto},
    misturar(de,para,t){
      // fechando, os dedos dobram antes do polegar; abrindo, o polegar sai antes. Fechado nas duas poses, ele se afasta no meio do caminho
      const fecha=para.thumb[2]<de.thumb[2]-15,abre=para.thumb[2]>de.thumb[2]+15,cedo=Math.min(1,t/.7),tarde=Math.max(0,(t-.3)/.7),f=para===de?t:fecha&&!junto(de)?cedo:abre&&!junto(para)?tarde:t,p=para===de?t:fecha&&!junto(de)?tarde:abre&&!junto(para)?cedo:t;
      for(const d in atual){const k=d==='thumb'||d==='cor'?p:f;atual[d]=de[d].map((v,i)=>v+(para[d][i]-v)*k)}
      if(para!==de&&junto(de)&&junto(para))atual.thumb[0]+=80*t*(1-t);aplicar()}}}
// contorno de gibi: a malha inflada e do avesso; nas dobras ele se recolhe (atributo _fino, do Blender) para não virar rabisco
export const contornoMao=(mat,k)=>{mat.onBeforeCompile=q=>{q.vertexShader='attribute vec4 _fino;\n'+q.vertexShader.replace('#include <begin_vertex>',`float esp=_fino.x;
#ifdef USE_MORPHTARGETS
esp=min(esp,min(mix(1.,_fino.y,morphTargetInfluences[int(_fino.z+.5)]),mix(1.,_fino.w,min(1.,morphTargetInfluences[4]+morphTargetInfluences[5]))));
#endif
vec3 transformed=position+normal*${k}*esp;`)};return mat};
