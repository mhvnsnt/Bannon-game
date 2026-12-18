import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read(process.argv[2]); const sk=doc.getRoot().listSkins()[0];
for(const j of sk.listJoints()){ const m=j.getWorldMatrix(); console.log(j.getName().padEnd(14), [m[12],m[13],m[14]].map(v=>v.toFixed(4)).join(','));}
console.log('skeleton root', sk.getSkeleton()?.getName());
const mesh=doc.getRoot().listNodes().find(n=>n.getSkin()); console.log('skinned node', mesh.getName(), 'world', Array.from(mesh.getWorldMatrix()).map(v=>+v.toFixed(3)).join(','));
