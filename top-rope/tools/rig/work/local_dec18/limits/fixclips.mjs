import G from '/home/user/bg/top-rope/tools/rig/runtime/anatomy_guard.js';
import fs from 'fs'; import { execSync } from 'child_process';
const r=JSON.parse(fs.readFileSync('/home/user/work/lim/CLIP_ANATOMY_REPORT.json'));
const keys=fs.readdirSync('/tmp/gv_src');
let n=0;
for (const k of keys){ 
  const txt=fs.readFileSync('/tmp/gv_src/'+k,'utf8');
  const c=JSON.parse(txt); const fps=c.fps||30;
  for (const p of c.performers||[]) for (const [t,tr] of Object.entries(p.tracks||{})) { if(!G.LIMITS[t]||!tr.q) continue;
    const out=[]; let prev=null, pt=null;
    for (let i=0;i<tr.t.length;i++){ const q=tr.q.slice(i*4,i*4+4).map(x=>x/1000);
      const res=G.clampPose({[t]:q},{dt:prev?(tr.t[i]-pt)/fps:0, prev:prev?{[t]:prev}:null}); const o=res.deltas[t];
      out.push(...o.map(x=>Math.round(x*1000))); prev=o; pt=tr.t[i]; }
    tr.q=out; }
  fs.writeFileSync('/tmp/gv/'+k, JSON.stringify(c)); n++; }
console.log('written',n);
