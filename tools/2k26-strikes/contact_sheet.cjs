const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const out = process.argv[3];
  const html = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#111;color:#ddd;font:12px sans-serif"><canvas id=c></canvas><script>
  const D=${JSON.stringify(D)}; const W=150,Hh=170,cols=6; const c=document.getElementById('c'); c.width=W*cols+260; c.height=Hh*D.length; const g=c.getContext('2d');
  g.fillStyle='#111'; g.fillRect(0,0,c.width,c.height);
  D.forEach((d,ri)=>{ g.fillStyle='#eee'; g.font='bold 13px sans-serif'; g.fillText(d.bucket,8,ri*Hh+18); g.font='11px sans-serif'; g.fillStyle='#aaa';
    g.fillText(String(d.move).slice(0,32),8,ri*Hh+36); g.fillText(d.hash,8,ri*Hh+52); g.fillText('contact '+d.contactT+'s gain '+d.gain+' v '+d.vmax,8,ri*Hh+68); g.fillText('yaw '+d.yawDeg+' upright '+d.upright,8,ri*Hh+84);
    // forward axis = from hips to the striking limb at contact, flattened; side view: x = forward, y = up
    const f0=d.frames[0].P, fc=d.frames[3].P; const H0=f0.J_Hips; let fx=0,fz=1; const lim={hand_L:'J_Wrist_L',hand_R:'J_Wrist_R',elbow_L:'J_Elbow_L',elbow_R:'J_Elbow_R',foot_L:'J_Foot_L',foot_R:'J_Foot_R',knee_L:'J_Knee_L',knee_R:'J_Knee_R',head_:'J_Head'}[d.limb+'_'+(d.side==='-'?'':d.side)]||'J_Head';
    let best=0; d.frames.forEach(fr=>{ const p=fr.P[lim], h=fr.P.J_Hips; if(!p) return; const dx=p[0]-h[0], dz=p[2]-h[2], L=Math.hypot(dx,dz); if(L>best){best=L; fx=dx/L; fz=dz/L;} });
    d.frames.forEach((fr,ci)=>{ const ox=260+ci*W+W/2, oy=ri*Hh+Hh-14; g.strokeStyle='#333'; g.strokeRect(260+ci*W+2,ri*Hh+2,W-4,Hh-4);
      const pr=p=>[ox+((p[0]-H0[0])*fx+(p[2]-H0[2])*fz)*70, oy-p[1]*70];
      d.seg.forEach(([a,b])=>{ const A=fr.P[a],B=fr.P[b]; if(!A||!B) return; const pa=pr(A),pb=pr(B); const L=/_L$/.test(b)?'#5af':(/_R$/.test(b)?'#f85':'#ddd'); g.strokeStyle=(b===lim||a===lim)?'#ff0':L; g.lineWidth=(b===lim)?4:2.5; g.beginPath(); g.moveTo(pa[0],pa[1]); g.lineTo(pb[0],pb[1]); g.stroke(); });
      g.fillStyle='#888'; g.fillText('t '+fr.t+(ci===3?'  CONTACT':''),260+ci*W+6,ri*Hh+14); }); });
  </script>`;
  const b = await chromium.launch(); const p = await b.newPage(); await p.setContent(html); const el = await p.$('#c'); await el.screenshot({ path: out }); await b.close(); console.log('sheet', out); })();
