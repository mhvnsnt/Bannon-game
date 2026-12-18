import fs from 'fs';
import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read(process.argv[2]); const out=[];
for(const m of doc.getRoot().listMeshes()) for(const p of m.listPrimitives()){
 const a=p.getAttribute('POSITION'); const ix=p.getIndices();
 out.push({mat:p.getMaterial()?.getName()||'-', pos:Array.from(a.getArray()), idx: ix?Array.from(ix.getArray()):[...Array(a.getCount()).keys()]});}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
