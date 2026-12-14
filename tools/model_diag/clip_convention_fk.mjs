// Offline check: pose a rig with one library clip both ways (absolute, rest*clip) and print where the feet and head end up,
// as a fraction of leg length below/above the hips (-1 = straight leg under the hips). No browser needed.
// usage (repo root): node tools/model_diag/clip_convention_fk.mjs assets/models/RONIN_rigged.glb BOX_IDLE 0 0.5
const GT = process.env.GLTF_TRANSFORM_DIR || '/opt/node22/lib/node_modules/@gltf-transform/cli/node_modules';
const { NodeIO } = await import(GT + '/@gltf-transform/core/dist/index.js');
const { ALL_EXTENSIONS } = await import(GT + '/@gltf-transform/extensions/dist/index.js');
const { MeshoptDecoder } = await import(GT + '/meshoptimizer/index.js');
import zlib from 'zlib'; import fs from 'fs';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
// quaternion math [x,y,z,w]
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot=(q,v)=>{const p=qmul(qmul(q,[v[0],v[1],v[2],0]),[-q[0],-q[1],-q[2],q[3]]);return [p[0],p[1],p[2]];};
const euler=(x,y,z)=>{ // three.js XYZ order
  const c1=Math.cos(x/2),c2=Math.cos(y/2),c3=Math.cos(z/2),s1=Math.sin(x/2),s2=Math.sin(y/2),s3=Math.sin(z/2);
  return [s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3];};
const norm=n=>n.toLowerCase().replace(/mixamorig[:_]?/,'').replace(/[^a-z0-9]/g,'');
const [glb, clipName, ...phases] = process.argv.slice(2);
const doc=await io.read(glb); const joints=doc.getRoot().listSkins()[0].listJoints();
const clip=JSON.parse(zlib.gunzipSync(fs.readFileSync(`${process.env.CLIPS_DIR || 'assets/moves/clips'}/${clipName}.json.jgz`)));
function sample(t){const K=clip.keys;let i=0;while(i<K.length-1&&K[i+1].t<=t)i++;return K[i].bones;}
const set=new Set(joints);
function worldOf(mode,bones){
  const W=new Map();
  function w(j){ if(W.has(j))return W.get(j);
    let lq=j.getRotation(); const c=bones[Object.keys(bones).find(k=>norm(k)===norm(j.getName()))];
    if(c && mode!=='rest'){ const q=euler(c.rx||0,c.ry||0,c.rz||0); lq = mode==='abs'?q:qmul(lq,q); }
    const p=j.getParentNode && j.getParentNode(); let P=null; for(const k of joints){ if(k.listChildren().includes(j)) P=k; }
    let r; if(!P) r={q:lq,p:j.getTranslation()}; else { const pw=w(P); const t=qrot(pw.q,j.getTranslation()); r={q:qmul(pw.q,lq),p:[pw.p[0]+t[0],pw.p[1]+t[1],pw.p[2]+t[2]]}; }
    W.set(j,r); return r; }
  const out={}; for(const j of joints){ const n=norm(j.getName()); if(['hips','leftfoot','rightfoot','head'].includes(n)) out[n]=w(j).p; }
  return out;
}
for (const ph of (phases.length?phases:['0','0.5'])) {
  const bones=sample(parseFloat(ph)*clip.dur);
  for (const mode of ['rest','abs','offset']) {
    const o=worldOf(mode,bones); const H=o.hips, legLen=Math.hypot(...worldOf('rest',{}).hips.map((v,i)=>v-worldOf('rest',{}).leftfoot[i]));
    const rel=f=>((f[1]-H[1])/legLen).toFixed(2);
    console.log(glb.split('/').pop().padEnd(22),clipName,'ph',ph,mode.padEnd(6),'footY-hipsY / legLen  L',rel(o.leftfoot),' R',rel(o.rightfoot),' head',rel(o.head));
  }
}
