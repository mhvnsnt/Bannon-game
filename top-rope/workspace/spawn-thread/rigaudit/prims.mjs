import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptDecoder } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc=await io.read(process.argv[2]); const m=doc.getRoot().listMeshes()[0];
m.listPrimitives().forEach((p,i)=>{ const a=p.getAttribute('POSITION'); const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; const v=[];
 for(let k=0;k<a.getCount();k++){a.getElement(k,v); for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],v[j]);mx[j]=Math.max(mx[j],v[j]);}}
 const c=mn.map((x,j)=>((x+mx[j])/2).toFixed(0)), sz=mn.map((x,j)=>(mx[j]-x).toFixed(0));
 console.log(i,'mat',p.getMaterial()?.getName()||'-','verts',a.getCount(),'c',c.join(','),'size',sz.join(','), 'attrs',p.listSemantics().join(' '));});
