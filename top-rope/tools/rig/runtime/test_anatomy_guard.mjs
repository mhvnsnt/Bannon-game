// Self-test: poses inside the 2K26 limits come out (nearly) unchanged; poses 30 deg past a limit are pulled back to it.
import G from './anatomy_guard.js';

// pass test: in-limit poses unchanged
let maxChange=0, n=0;
for (const [name,L] of Object.entries(G.LIMITS)) for (let s=0;s<=0.9;s+=0.15) for (let t=-0.9;t<=0.9;t+=0.3) {
  const ax=L.axis; const perp=Math.abs(ax[1])<0.9?[0,1,0]:[1,0,0];
  let c=[ax[1]*perp[2]-ax[2]*perp[1],ax[2]*perp[0]-ax[0]*perp[2],ax[0]*perp[1]-ax[1]*perp[0]]; const cn=Math.hypot(...c); c=c.map(x=>x/cn);
  const sa=L.swing*s*Math.PI/180, ta=(t<0?L.twistLo*-t:L.twistHi*t)*Math.PI/180;
  const sw=[c[0]*Math.sin(sa/2),c[1]*Math.sin(sa/2),c[2]*Math.sin(sa/2),Math.cos(sa/2)], tw=[ax[0]*Math.sin(ta/2),ax[1]*Math.sin(ta/2),ax[2]*Math.sin(ta/2),Math.cos(ta/2)];
  const m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  const q=m(sw,tw); const out=G.clampJoint(name,q); maxChange=Math.max(maxChange,G.angleDeg(q,out.q)); n++;
  // beyond limit: must be clamped to the limit
  const sb=(L.swing+30)*Math.PI/180; const qb=[c[0]*Math.sin(sb/2),c[1]*Math.sin(sb/2),c[2]*Math.sin(sb/2),Math.cos(sb/2)];
  const ob=G.clampJoint(name,qb); const st=G.swingTwist(ob.q,ax); if (Math.abs(st.swingDeg-L.swing)>0.5) console.log('CLAMP MISS',name,st.swingDeg,L.swing);
}
// strike feet
{ const a=G.strikeFeetCheck(0.20,0.15,0,{}), b=G.strikeFeetCheck(0.20,0.01,0,{}), c=G.strikeFeetCheck(0.6,0.5,0,{jump:true});
  if (!a.bad || b.bad || c.bad) { console.log('STRIKE FEET FAIL', a, b, c); process.exit(1); } else console.log('strike feet check ok'); }
console.log('in-limit poses tested',n,'max change',maxChange.toFixed(4),'deg');
if (maxChange > 1) { console.log("FAIL"); process.exit(1); } else console.log("PASS");
