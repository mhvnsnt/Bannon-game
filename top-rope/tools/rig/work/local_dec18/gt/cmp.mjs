import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import crypto from 'crypto';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const d=await io.read(f); const r=d.getRoot();
  const h=crypto.createHash('md5'); let n=0;
  for (const m of r.listMeshes()) for (const p of m.listPrimitives()){const a=p.getAttribute('POSITION').getArray(); n+=a.length/3; h.update(Buffer.from(a.buffer));}
  console.log(f.split('__').pop(), n, h.digest('hex').slice(0,10), r.listMaterials().map(m=>m.getName()).join(','), r.listTextures().length,'tex', r.listMeshes().map(m=>m.getName()).join(','));
}
