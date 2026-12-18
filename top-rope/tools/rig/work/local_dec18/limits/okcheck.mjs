import G from '/home/user/bg/top-rope/tools/rig/runtime/anatomy_guard.js'; import fs from 'fs';
let maxd=0, sum=0, n=0, changed=0, tot=0;
for (const k of fs.readdirSync('/tmp/ok_src')) { const c=JSON.parse(fs.readFileSync('/tmp/ok_src/'+k)); const fps=c.fps||30;
  for (const p of c.performers||[]) for (const [t,tr] of Object.entries(p.tracks||{})) { if(!G.LIMITS[t]||!tr.q) continue; let prev=null,pt=null;
    for (let i=0;i<tr.t.length;i++){ const q=tr.q.slice(i*4,i*4+4).map(x=>x/1000); const o=G.clampPose({[t]:q},{dt:prev?(tr.t[i]-pt)/fps:0,prev:prev?{[t]:prev}:null}).deltas[t];
      const d=G.angleDeg(q.map(x=>x/Math.hypot(...q)),o); maxd=Math.max(maxd,d); sum+=d; n++; if(d>1)changed++; tot++; prev=o; pt=tr.t[i]; } } }
console.log('passing clips keys',n,'mean change',(sum/n).toFixed(4),'deg; keys moved >1deg',changed,'of',tot,'; max',maxd.toFixed(2));
