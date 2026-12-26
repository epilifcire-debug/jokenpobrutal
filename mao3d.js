// Mão articulada. Eixos do modelo: +y dedos, +x palma, -z polegar.
export const DEDOS=['index','middle','ring','pinky'];
const G=Math.PI/180;
// por dedo: [dobra1, dobra2, dobra3, abertura]; polegar: [cruzar, deitar, dobra2, dobra3], negativo fecha sobre a palma
export const POSES={
  pedra:{index:[78,98,62,0],middle:[80,98,62,0],ring:[82,98,60,0],pinky:[84,96,58,-8],thumb:[-45,16,-55,-40]},
  papel:{index:[-8,2,2,-4],middle:[-8,2,2,0],ring:[-8,2,2,3],pinky:[-8,2,2,5],thumb:[8,-8,0,0]},
  tesoura:{index:[-4,2,2,-11],middle:[-4,2,2,11],ring:[80,98,60,0],pinky:[84,96,58,-8],thumb:[-20,22,-75,-55]}};
// desvio lateral por junta (graus): os dedos tortos
export const TORTOS={index:[-24,52,-64],middle:[-8,-40,62],ring:[14,44,-66],pinky:[26,-52,64],thumb:[0,-30,45]};
export function criarMao(T,cena){
  const raiz=cena,osso={},x=new T.Vector3(1,0,0),q=new T.Quaternion(),e=new T.Vector3();
  raiz.updateMatrixWorld(true);raiz.traverse(o=>{if(o.isBone)osso[o.name]=o;if(o.isMesh)o.frustumCulled=false});
  const tips=osso.palm.userData.tips,p=n=>osso[n].getWorldPosition(new T.Vector3()),eixo={};
  for(const d of[...DEDOS,'thumb']){const J=[p(d+1),p(d+2),p(d+3),new T.Vector3(...tips[d])];
    for(let j=0;j<3;j++){const u=J[j+1].clone().sub(J[j]).normalize();eixo[d+(j+1)]=u.clone().cross(x).normalize()}}
  const atual=JSON.parse(JSON.stringify(POSES.papel));let torto=0;
  const gira=(o,ax,g)=>o.quaternion.premultiply(q.setFromAxisAngle(ax,g*G));
  function aplicar(){
    for(const d of DEDOS){const a=atual[d];for(let j=0;j<3;j++){const o=osso[d+(j+1)];o.quaternion.identity();gira(o,eixo[d+(j+1)],a[j]);gira(o,x,(j?0:a[3])+torto*TORTOS[d][j])}}
    const[c,f,b,k]=atual.thumb,o=osso.thumb1;o.quaternion.identity();gira(o,x,f);gira(o,e.set(0,1,0),c);
    osso.thumb2.quaternion.identity();gira(osso.thumb2,e.set(0,1,0),b);gira(osso.thumb2,x,torto*TORTOS.thumb[1]);osso.thumb3.quaternion.identity();gira(osso.thumb3,e.set(0,1,0),k);gira(osso.thumb3,x,torto*TORTOS.thumb[2])}
  return{raiz,osso,atual,aplicar,set torto(v){torto=v;aplicar()},get torto(){return torto},
    misturar(de,para,t){for(const d in atual)atual[d]=de[d].map((v,i)=>v+(para[d][i]-v)*t);aplicar()}}}
