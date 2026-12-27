// Padroniza as três mãos do Tripo (escala pelo punho, eixos do jogo), emagrece e põe ossos na mão aberta e nos dedos da tesoura.
// Eixos: +y dedos, +x palma, +z polegar. Punho em y=.06, dedo médio da mão aberta perto de y=1.
import {NodeIO} from '@gltf-transform/core';import {weld,simplify,prune} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';import sharp from 'sharp';
await MeshoptSimplifier.ready;fs.mkdirSync('../maos/pronto',{recursive:true});
const CFG={ // pontos medidos na foto de frente (450 px = 1.1 unidade)
 pedra:{punho:305,seg:{pinky:[[338,90],[314,155],30],ring:[[287,60],[262,150],33]}},
 tesoura:{punho:338,seg:{pinky:[[305,190],[276,240],25],ring:[[266,160],[242,228],28]},juntas:{index:[[168,190],[150,45]],middle:[[212,185],[251,32]]}},
 papel:{punho:338,juntas:{index:[[194,190],[187,130],[182,95],[176,45]],middle:[[238,183],[238,127],[239,92],[239,28]],ring:[[282,188],[287,135],[292,98],[297,48]],pinky:[[320,207],[331,158],[337,130],[344,96]],thumb:[[182,285],[152,235],[126,203],[98,176]]}}};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),nor=a=>a.map(v=>v/len(a)),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const seg=(v,a,b)=>{const u=sub(b,a),t=Math.min(1,Math.max(0,dot(sub(v,a),u)/dot(u,u)));return len(sub(v,add(a,u,t)))};
for(const[nome,c]of Object.entries(CFG)){
  const d=await new NodeIO().read(`../maos/${nome}_p.glb`);await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.62,error:.0015}),prune());
  const r=d.getRoot(),p=r.listMeshes()[0].listPrimitives()[0],A=p.getAttribute('POSITION'),P=new Float32Array(A.getArray()),N=P.length/3;
  const m=[];for(let i=0;i<N;i++)if(P[i*3+1]<.09)m.push([P[i*3],P[i*3+2]]);const ex=k=>{const v=m.map(q=>q[k]);return[Math.min(...v),Math.max(...v)]},[x0,x1]=ex(0),[z0,z1]=ex(1),cx=(x0+x1)/2,cz=(z0+z1)/2,E=.243/((z1-z0)/2),yp=.5+(225-c.punho)/409.09;
  for(let i=0;i<N;i++){P[i*3]=(P[i*3]-cx)*E;P[i*3+1]=(P[i*3+1]-yp)*E+.06;P[i*3+2]=(P[i*3+2]-cz)*E}A.setArray(P);
  const V=i=>[P[i*3],P[i*3+1],P[i*3+2]],pt=(q,rr=.035)=>{const y=(.5+(225-q[1])/409.09-yp)*E+.06,z=(-(q[0]-225)/409.09-cz)*E,xs=[];for(let i=0;i<N;i++)if(Math.hypot(P[i*3+1]-y,P[i*3+2]-z)<rr)xs.push(P[i*3]);xs.sort((a,b)=>a-b);return[xs.length?(xs[0]+xs.at(-1))/2:0,y,z,xs.at(-1)??0]};
  const ext={},raiz=r.listNodes().find(n=>n.getMesh());raiz.setName('malha');
  if(c.seg)ext.seg=Object.fromEntries(Object.entries(c.seg).map(([k,[a,b,w]])=>{const R=w/409.09*E,f=q=>{const v=pt(q);return[v[3]-R*.9,v[1],v[2]]};return[k,[f(a),f(b),R]]}));
  if(c.juntas){
    const J=Object.fromEntries(Object.entries(c.juntas).map(([k,l])=>[k,l.map(q=>pt(q).slice(0,3))])),keys=Object.keys(J),nomes=['palm'],pos=[[0,.06,0]],pai=[-1];
    for(const k of keys)for(let j=0;j<J[k].length-1;j++){nomes.push(k+(j+1));pos.push(J[k][j]);pai.push(j?nomes.length-2:0)}
    const B=nomes.length;let W=new Float32Array(N*B);
    for(let i=0;i<N;i++){const v=V(i);let best=0,bd=9;keys.forEach((k,f)=>{for(let j=0;j<J[k].length-1;j++){const D=seg(v,J[k][j],J[k][j+1]);if(D<bd){bd=D;best=f}}});
      const k=keys[best],q=J[k],n=q.length-1,th=k==='thumb',u=[...Array(n).keys()].map(j=>nor(sub(q[j+1],q[j]))),s=u.map((x,j)=>{const w=th?[.07,.035,.03][j]:[.04,.026,.022][j];return ss(-w,w,dot(sub(v,q[j]),j?nor(add(u[j-1],u[j])):u[0]))});
      s[0]*=ss(th?.17:.12,th?.09:.07,bd);const b0=nomes.indexOf(k+'1');let ac=1;W[i*B]=1-s[0];for(let j=0;j<n;j++){ac*=s[j];W[i*B+b0+j]=ac*(1-(s[j+1]??0))}}
    const I=p.getIndices().getArray(),id=new Map,w=new Int32Array(N);for(let i=0;i<N;i++){const k=V(i).map(x=>Math.round(x*1e5)).join();if(!id.has(k))id.set(k,i);w[i]=id.get(k)}
    const nb=Array.from({length:N},()=>new Set);for(let t=0;t<I.length;t+=3)for(const[a,b]of[[0,1],[1,2],[2,0]]){const x=w[I[t+a]],y=w[I[t+b]];nb[x].add(y);nb[y].add(x)}
    for(let it=0;it<3;it++){const Q=W.slice();for(let i=0;i<N;i++)if(w[i]==i&&nb[i].size)for(let b=0;b<B;b++){let s=0;for(const n of nb[i])s+=W[n*B+b];Q[i*B+b]=.5*W[i*B+b]+.5*s/nb[i].size}for(let i=0;i<N;i++)for(let b=0;b<B;b++)Q[i*B+b]=Q[w[i]*B+b];W=Q}
    const JI=new Uint8Array(N*4),JW=new Float32Array(N*4);for(let i=0;i<N;i++){const q=[...Array(B).keys()].sort((a,b)=>W[i*B+b]-W[i*B+a]).slice(0,4),s=q.reduce((a,b)=>a+W[i*B+b],0);q.forEach((b,k)=>{JI[i*4+k]=W[i*B+b]>0?b:0;JW[i*4+k]=W[i*B+b]/s})}
    const buf=r.listBuffers()[0],ac=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf);p.setAttribute('JOINTS_0',ac('VEC4',JI)).setAttribute('WEIGHTS_0',ac('VEC4',JW));
    const skin=d.createSkin(nome),ibm=new Float32Array(B*16),nos=nomes.map((n,i)=>{const o=d.createNode(n).setTranslation(pai[i]<0?pos[i]:sub(pos[i],pos[pai[i]]));if(pai[i]>=0)skin.listJoints()[pai[i]].addChild(o);skin.addJoint(o);ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,...pos[i].map(x=>-x),1],i*16);return o});
    skin.setInverseBindMatrices(ac('MAT4',ibm)).setSkeleton(nos[0]);raiz.setSkin(skin);r.listScenes()[0].addChild(nos[0]);ext.juntas=J;nos[0].setExtras(ext)}
  raiz.setExtras(ext);
  await d.transform(prune());await new NodeIO().write(`../maos/pronto/${nome}.glb`,d);fs.copyFileSync(`../maos/${nome}_escura.jpg`,`../maos/pronto/${nome}-escura.jpg`);
  let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,P[i*3+1]);console.log(nome,'escala',E.toFixed(3),'verts',N,'tris',p.getIndices().getCount()/3,'topo',mx.toFixed(3),fs.statSync(`../maos/pronto/${nome}.glb`).size,JSON.stringify(ext).slice(0,260))}
