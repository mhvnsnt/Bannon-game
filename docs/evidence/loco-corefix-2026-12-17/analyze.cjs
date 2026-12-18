// Analyze loco-log-<tag>.json: per phase ground speed, clip mode/rate, planted-foot slide, step frequency, facing error.
const fs=require('fs'),path=require('path');
const tag=process.argv[2]||'main';
const d=JSON.parse(fs.readFileSync(path.join(__dirname,'loco-log-'+tag+'.json'),'utf8'));
const S=d.samples||[];
const med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:null;
const p90=a=>a.length?a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*0.9))]:null;
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const phases=[...new Set(S.map(s=>s.phase))];
console.log('version',d.version,'samples',S.length,'bones',d.bones,'pageErrs',d.pageErrs);
for(const ph of phases){
  const rows=S.filter(s=>s.phase===ph);
  if(rows.length<5)continue;
  // drop first 25% (transition)
  const r=rows.slice(Math.floor(rows.length*0.25));
  const dur=r[r.length-1].t-r[0].t;
  const speeds=[],slides={fL:[],fR:[]},faceErr=[],travelErr=[];
  let contacts={fL:0,fR:0},wasPlant={fL:false,fR:false};
  const footYs=[...r.map(s=>s.fL&&s.fL[1]),...r.map(s=>s.fR&&s.fR[1])].filter(v=>v!=null).sort((a,b)=>a-b);
  const restY=footYs.length?footYs[Math.floor(footYs.length*0.1)]:0;
  for(let i=1;i<r.length;i++){
    const dt=r[i].t-r[i-1].t; if(dt<=0||dt>0.5)continue;
    const vx=(r[i].x-r[i-1].x)/dt, vz=(r[i].z-r[i-1].z)/dt;
    speeds.push(Math.hypot(vx,vz));
    for(const f of ['fL','fR']){
      const a=r[i-1][f],b=r[i][f]; if(!a||!b)continue;
      const planted=b[1]<restY+0.04;
      if(planted&&!wasPlant[f])contacts[f]++;
      wasPlant[f]=planted;
      if(planted&&a[1]<restY+0.04)slides[f].push(Math.hypot(b[0]-a[0],b[2]-a[2])/dt);
    }
    if(r[i].ox!=null){
      const oppYaw=Math.atan2(r[i].ox-r[i].x,r[i].oz-r[i].z);
      // body facing from toes-ankles
      if(r[i].tL&&r[i].tR&&r[i].fL&&r[i].fR){
        const fx=(r[i].tL[0]+r[i].tR[0]-r[i].fL[0]-r[i].fR[0])/2, fz=(r[i].tL[2]+r[i].tR[2]-r[i].fL[2]-r[i].fR[2])/2;
        if(Math.hypot(fx,fz)>0.02){ const face=Math.atan2(fx,fz);
          faceErr.push(Math.abs(wrap(face-oppYaw))*180/Math.PI);
          if(Math.hypot(vx,vz)>0.3)travelErr.push(Math.abs(wrap(face-Math.atan2(vx,vz)))*180/Math.PI);
        }
      }
    }
  }
  const modes={}; r.forEach(s=>{const m=s.mode||s.mxRole||'none';modes[m]=(modes[m]||0)+1;});
  const rates=r.map(s=>s.rate!=null?s.rate:s.mxRate).filter(v=>v!=null);
  const states={}; r.forEach(s=>states[s.state]=(states[s.state]||0)+1);
  console.log(JSON.stringify({phase:ph,frames:r.length,dur:+dur.toFixed(2),
    speedMed:med(speeds)!=null?+med(speeds).toFixed(2):null,
    modes,rateMed:med(rates)!=null?+med(rates).toFixed(2):null,states,
    slideMed:+(med([...slides.fL,...slides.fR])||0).toFixed(3),
    slideP90:+(p90([...slides.fL,...slides.fR])||0).toFixed(3),
    stepsPerSec:dur>0?+((contacts.fL+contacts.fR)/dur).toFixed(2):null,
    faceVsOppDegMed:med(faceErr)!=null?Math.round(med(faceErr)):null,
    faceVsTravelDegMed:med(travelErr)!=null?Math.round(med(travelErr)):null,
    dist:+Math.hypot(r[r.length-1].x-r[0].x,r[r.length-1].z-r[0].z).toFixed(2)}));
}
console.log('stats',JSON.stringify(d.stats).slice(0,800));
