import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mat4 } from 'gl-matrix';
const [inp,out,kStr]=process.argv.slice(2); const k=parseFloat(kStr);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc=await io.read(inp); const r=doc.getRoot();
const done=new Set();
for (const m of r.listMeshes()) for (const p of m.listPrimitives()) {
  const a=p.getAttribute('POSITION'); if(done.has(a)) continue; done.add(a);
  const arr=a.getArray().slice(); for(let i=0;i<arr.length;i++) arr[i]*=k; a.setArray(arr);
  for (const t of p.listTargets()){const ta=t.getAttribute('POSITION'); if(ta&&!done.has(ta)){done.add(ta);const x=ta.getArray().slice();for(let i=0;i<x.length;i++)x[i]*=k;ta.setArray(x);}}
}
const joints=new Set(); for (const s of r.listSkins()) s.listJoints().forEach(j=>joints.add(j));
for (const j of joints){const t=j.getTranslation(); j.setTranslation([t[0]*k,t[1]*k,t[2]*k]);}
for (const an of r.listAnimations()) for (const c of an.listChannels()) if(c.getTargetPath()==='translation'&&joints.has(c.getTargetNode())){const o=c.getSampler().getOutput();const x=o.getArray().slice();for(let i=0;i<x.length;i++)x[i]*=k;o.setArray(x);}
for (const s of r.listSkins()){const js=s.listJoints();const arr=new Float32Array(js.length*16);js.forEach((j,i)=>{const inv=mat4.create();mat4.invert(inv,j.getWorldMatrix());arr.set(inv,i*16);});s.getInverseBindMatrices().setArray(arr);}
await io.write(out,doc);
