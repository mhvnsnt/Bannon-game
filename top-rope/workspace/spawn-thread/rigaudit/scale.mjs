import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
import { getBounds } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
for (const f of process.argv.slice(2)) { const doc=await io.read(f); const r=doc.getRoot();
  const b=getBounds(r.listScenes()[0]); const sk=r.listSkins()[0]; const js=sk.listJoints();
  const ys=js.map(j=>j.getWorldTranslation()[1]); const ibm=sk.getInverseBindMatrices().getElement(0,[]);
  const sx=Math.hypot(ibm[0],ibm[1],ibm[2]);
  const skinned=r.listNodes().filter(n=>n.getSkin()).map(n=>n.getName()+' s='+n.getScale().map(v=>v.toFixed(3)));
  console.log(f.padEnd(26),'meshH',(b.max[1]-b.min[1]).toFixed(3),'bonesY',Math.min(...ys).toFixed(3),'..',Math.max(...ys).toFixed(3),'ibm0 scale',sx.toFixed(3),'skinnedNodes',skinned.join(';'));
}
