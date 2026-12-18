const fs=require('fs'),zlib=require('zlib');
const d=process.argv[2];
for(const h of process.argv.slice(3)){
 const c=JSON.parse(zlib.gunzipSync(fs.readFileSync(d+'/'+h+'.json.jgz')));
 let maxv=0,moving=0;
 for(const b of c.bones){ if(!b.q||b.q.length<2)continue; let m=0; const q0=b.q[0];
  for(const q of b.q){ const dot=Math.abs(q[0]*q0[0]+q[1]*q0[1]+q[2]*q0[2]+q[3]*q0[3]); m=Math.max(m,2*Math.acos(Math.min(1,dot))*57.3);} if(m>5)moving++; maxv=Math.max(maxv,m);}
 console.log(h,'frames',c.frames,'fps',c.fps,'bones',c.bones.length,'bones moving>5deg',moving,'max deg',maxv.toFixed(1));
}
