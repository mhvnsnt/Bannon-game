import { NodeIO, getBounds } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read(process.argv[2]); const r=doc.getRoot();
const b=getBounds(r.listScenes()[0]); console.log('bounds',b.min.map(v=>v.toFixed(2)),b.max.map(v=>v.toFixed(2)),'skins',r.listSkins().length);
for(const n of r.listNodes()){ const m=n.getMesh(); console.log(n.getName(),'| mesh',m?m.getName():'-','| prims',m?m.listPrimitives().length:0,'| t',n.getTranslation().map(v=>v.toFixed(2)).join(','),'| s',n.getScale().map(v=>v.toFixed(2)).join(','),'| children',n.listChildren().length); }
for(const m of r.listMeshes()) for(const p of m.listPrimitives().slice(0,0)) ;
const mats=r.listMaterials().map(x=>x.getName()); console.log('materials',mats.length,mats.slice(0,90).join(' / '));
