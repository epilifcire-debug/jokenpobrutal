import {NodeIO} from '@gltf-transform/core';import fs from 'fs';
const d=await new NodeIO().read('mao-rig.glb'),r=d.getRoot(),p=r.listMeshes()[0].listPrimitives()[0],w=(n,a)=>fs.writeFileSync(n,Buffer.from(a.buffer,a.byteOffset,a.byteLength));
w('d_pos.f32',new Float32Array(p.getAttribute('POSITION').getArray()));w('d_idx.u32',new Uint32Array(p.getIndices().getArray()));w('d_j.u8',new Uint8Array(p.getAttribute('JOINTS_0').getArray()));w('d_w.f32',new Float32Array(p.getAttribute('WEIGHTS_0').getArray()));
const J=r.listSkins()[0].listJoints();fs.writeFileSync('d.json',JSON.stringify({nomes:J.map(j=>j.getName()),pos:J.map(j=>j.getTranslation()),pais:J.map(j=>J.findIndex(k=>k.listChildren().includes(j))),tips:J[0].getExtras().tips}));
