import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import {dequantize,weld,flatten,join,textureCompress,prune,getBounds} from '@gltf-transform/functions';import sharp from 'sharp';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);
console.log(d.getRoot().listExtensionsUsed().map(e=>e.extensionName));
await d.transform(dequantize(),flatten(),join(),weld(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:82}),prune());
for(const e of d.getRoot().listExtensionsUsed())e.dispose();
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())console.log('verts',p.getAttribute('POSITION').getCount(),'tris',p.getIndices().getCount()/3,p.listSemantics());
console.log(getBounds(d.getRoot().listScenes()[0]),d.getRoot().listTextures().map(t=>[t.getName(),t.getSize(),t.getImage().length]),d.getRoot().listNodes().map(n=>[n.getName(),n.getMatrix()]));
await io.write(process.argv[3],d);
