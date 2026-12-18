import fs from 'fs';
import { NodeIO } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/core/dist/index.js';
import { ALL_EXTENSIONS } from '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules/@gltf-transform/extensions/dist/index.js';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc=await io.read(process.argv[2]); const r=doc.getRoot(); const sk=r.listSkins()[0]; const J=sk.listJoints();
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const aa=(ax,deg)=>{const h=deg*Math.PI/360,s=Math.sin(h);return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(h)];};
// pose: local-axis rotations (axis in the bone's own frame)
const POSE=JSON.parse(process.argv[4]);
for(const j of J){ const p=POSE[j.getName()]; if(p) j.setRotation(qmul(j.getRotation(), aa(p[0],p[1]))); }
const ibm=sk.getInverseBindMatrices().getArray();
const mm=(a,b)=>{const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let rr=0;rr<4;rr++)for(let k=0;k<4;k++)o[c*4+rr]+=a[k*4+rr]*b[c*4+k];return o;};
const S=J.map((j,i)=>mm(Array.from(j.getWorldMatrix()),Array.from(ibm.slice(i*16,i*16+16))));
const out=[];
for(const p of r.listMeshes()[0].listPrimitives()){ const P=p.getAttribute('POSITION'),Jt=p.getAttribute('JOINTS_0'); const pos=[],v=[],jj=[];
 for(let k=0;k<P.getCount();k++){P.getElement(k,v);Jt.getElement(k,jj);const m=S[jj[0]];pos.push(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]);}
 out.push({mat:'x',pos,idx:p.getIndices()?Array.from(p.getIndices().getArray()):[...Array(P.getCount()).keys()]});}
fs.writeFileSync(process.argv[3],JSON.stringify(out));
