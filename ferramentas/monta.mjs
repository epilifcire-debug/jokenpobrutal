import {NodeIO} from '@gltf-transform/core';import fs from 'fs';import sharp from 'sharp';
const rd=(n,T)=>{const b=fs.readFileSync(n);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const io=new NodeIO(),d=await io.read('mao-rig.glb'),r=d.getRoot(),m=r.listMeshes()[0],p=m.listPrimitives()[0],buf=r.listBuffers()[0],N=p.getAttribute('POSITION').getCount();
p.getAttribute('JOINTS_0').setArray(rd('b_j.u8',Uint8Array));p.getAttribute('WEIGHTS_0').setArray(rd('b_w.f32',Float32Array));
p.setAttribute('_FINO',d.createAccessor().setType('VEC4').setArray(rd('b_fino.f32',Float32Array)).setBuffer(buf));
const M=rd('b_morfo.f32',Float32Array),nomes=['index','middle','ring','pinky','polegarPedra','polegarTesoura'];
nomes.forEach((n,i)=>{const t=d.createPrimitiveTarget(n);['POSITION','NORMAL'].forEach((s,k)=>t.setAttribute(s,d.createAccessor().setType('VEC3').setArray(M.slice((i*2+k)*N*3,(i*2+k+1)*N*3)).setSparse(true).setBuffer(buf)));p.addTarget(t)});
// a textura do Tripo traz sombra pintada (parecia um buraco na base do polegar): aproxima tudo da cor média
const t=r.listTextures()[0],img=sharp(Buffer.from(fs.readFileSync('tex0.jpg'))),md=(await img.stats()).channels.map(c=>c.mean);
t.setImage(await sharp(fs.readFileSync('tex0.jpg')).blur(6).linear([.15,.15,.15],md.map(v=>v*.85+6)).jpeg({quality:88}).toBuffer());
m.setExtras({targetNames:nomes}).setWeights(nomes.map(()=>0));await io.write('mao2.glb',d);console.log(fs.statSync('mao2.glb').size);
