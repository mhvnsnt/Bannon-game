import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4 } from 'gl-matrix';
const [inp,out,kStr]=process.argv.slice(2); const k=parseFloat(kStr);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc=await io.read(inp);
for (const skin of doc.getRoot().listSkins()) {
  const joints=skin.listJoints(); const set=new Set(joints);
  for (const j of joints) { const t=j.getTranslation(); j.setTranslation([t[0]*k,t[1]*k,t[2]*k]); }
  const acc=skin.getInverseBindMatrices(); const arr=new Float32Array(joints.length*16);
  joints.forEach((j,i)=>{ const w=j.getWorldMatrix(); const inv=mat4.create(); mat4.invert(inv,w); arr.set(inv,i*16); });
  acc.setArray(arr);
}
await io.write(out,doc);
