import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read(process.argv[2]); const root=doc.getRoot();
const joints=new Set(root.listSkins()[0].listJoints());
function walk(n,d){ const isJ=joints.has(n); const t=n.getTranslation().map(v=>v.toFixed(3)).join(','); const r=n.getRotation().map(v=>v.toFixed(3)).join(','); const s=n.getScale().map(v=>v.toFixed(2)).join(',');
 console.log(' '.repeat(d*2)+(isJ?'':'[node] ')+n.getName()+'  t='+t+'  q='+r+(s!=='1.00,1.00,1.00'?'  s='+s:''));
 for(const c of n.listChildren()) walk(c,d+1);}
for(const c of root.listScenes()[0].listChildren()) walk(c,0);
