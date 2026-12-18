import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const want=/^(mixamorig[:_]?)?(Hips|LeftUpLeg|LeftLeg|LeftFoot|RightUpLeg|RightLeg|RightFoot|Spine|LeftArm|RightArm)$/;
function q2e(q){const [x,y,z,w]=q;const r=180/Math.PI;return [Math.atan2(2*(w*x+y*z),1-2*(x*x+y*y))*r,Math.asin(Math.max(-1,Math.min(1,2*(w*y-z*x))))*r,Math.atan2(2*(w*z+x*y),1-2*(y*y+z*z))*r].map(v=>v.toFixed(0));}
for (const f of process.argv.slice(2)) {
  try{
  const doc = await io.read(f); const root=doc.getRoot();
  const skins=root.listSkins();
  const anims=root.listAnimations().length;
  console.log('##',f.split('/').pop(),'skins',skins.length,'joints',skins.map(s=>s.listJoints().length).join(','),'anims',anims,'meshes',root.listMeshes().length);
  for (const s of skins.slice(0,1)) for (const j of s.listJoints()) {
    const n=j.getName(); if(!want.test(n)) continue;
    const w=j.getWorldTranslation().map(v=>v.toFixed(3));
    console.log('  ',n.padEnd(22),'localRot',q2e(j.getRotation()).join('/').padEnd(14),'scale',j.getScale().map(v=>v.toFixed(2)).join(','),'world',w.join(','));
  }
  // root node transforms above skeleton
  const scene=root.listScenes()[0];
  for (const c of scene.listChildren()) console.log('   sceneChild',c.getName(),'rot',q2e(c.getRotation()).join('/'),'scale',c.getScale().map(v=>v.toFixed(3)).join(','),'t',c.getTranslation().map(v=>v.toFixed(2)).join(','));
  }catch(e){console.log('ERR',f,e.message)}
}
