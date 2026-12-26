import {rebound} from "./tower122.js"
export const states={"14": [90, 91, 92, 93], "19": [94, 95, 96], "23": [97, 98, 99], "24": [100, 101, 102], "25": [103, 104], "26": [105, 106], "47": [107, 108], "79": [109, 110]},heights={"54": 0.9, "59": 0.068, "70": 1.84, "79": 0.44, "80": 0.83, "83": 0.056, "84": 0.112, "85": 0.751, "86": 0.057, "87": 0.073, "88": 0.077, "89": 0.188, "90": 0.749511, "91": 0.749511, "92": 0.749511, "93": 0.749511, "94": 0.113098, "95": 0.113098, "96": 0.21494, "97": 0.046619, "98": 0.048231, "99": 0.048231, "100": 0.033893, "101": 0.033893, "102": 0.033893, "103": 0.011646, "104": 0.044439, "105": 0.2, "106": 0.2, "107": 0.388422, "108": 0.388422, "109": 0.93417143, "110": 0.781802}
export const contact={"13": [-1.7e-05, 0.023165, -0.31], "90": [0.300335, 0.69957, 0.000702], "91": [0.300335, 0.69957, 0.000702], "92": [0.297936, 0.699703, 0.002084], "93": [0.060548, 0.686145, 0.013748], "94": [-0.0, 0.082605, -0.291578], "95": [-0.0, 0.082605, -0.291578], "96": [-0.0, 0.082605, -0.291578], "21": [-0.003421, 0.016801, -0.274992], "97": [0.001526, 0.03084, -0.406181], "98": [0.004092, 0.022204, -0.406094], "99": [0.004092, 0.022204, -0.406094], "100": [-0.002186, 0.033605, -0.417], "101": [-0.002186, 0.033605, -0.417], "102": [-0.002186, 0.033605, -0.417], "103": [-0.0, 0.011646, -0.25], "104": [1e-06, 0.02066, -0.250034], "105": [-0.0, 0.2, -0.14], "106": [-0.0, 0.2, -0.14], "107": [-0.00053, 0.33937, -0.040915], "108": [0.00523, 0.338457, -0.048146], "54": [0.074985, 0.169822, 0.01534], "59": [0.34, 0.022729, 0.011271], "76": [0.004951, 1.482432, -0.11296], "12": [0.004545, 0.03624, -0.400257], "18": [-0.0, 0.038, -0.34], "83": [0.197477, 0.024263, -0.245], "84": [0.200919, 0.052582, -0.245182], "86": [0.195642, 0.023977, -0.244999], "87": [0.397, 0.038917, -0.149], "88": [0.396902, 0.041906, -0.149], "6": [0.28, 0.120113, -0.09], "109": [0.230739, 0.15, 0.001784], "70": [0.269622, 0.894763, 0.0], "80": [0.405563, 0.740359, -0.139864], "36": [0.449529, 0.980446, -0.18], "1": [7e-06, 0.048716, -0.16287], "78": [0.433528, 0.48, 0.01]}
// Game-selected contact points projected on the source faces, in metres about the model foot.
export function turn109([x,y,z],a,b,c){const X=x*Math.cos(c)-y*Math.sin(c),Y=x*Math.sin(c)+y*Math.cos(c),Z=Y*Math.sin(a)+z*Math.cos(a);return [X*Math.cos(b)+Z*Math.sin(b),Y*Math.cos(a)-z*Math.sin(a),Z*Math.cos(b)-X*Math.sin(b)]}
export function show109(t,i,put,F,catalog){
 const g=t.loot,q=t.at,r=t.rotation,m=g.mode,wear=g.dents109,held=m===1,fly=m===3,wedge=m===5
 if(i===111)i=wear>=2?134:133
 if(i===131&&fly)i=132
 if(i===6&&m===2)i=70
 if(i===2)i=m===2?85:wear>1?86:g.bent?84:83
 if(i===3)i=m===4?89:m===2?80:wear?88:87
 const variants=states[i];if(variants)i=variants[i===79?Number(m===2):Math.min(wear,variants.length-1)]
 const h=i===133?.0422:i===134?.16872:i>=131&&i<=132?.0799:heights[i]||catalog[i][1][1],p=held&&t.palm108,point=contact[i],grip=point?[-point[0],point[1],-point[2]]:[0,h/2,0]
 let a=0,b=r.y,c=0,X=q.x,Y=(g.outside?F:.008)+g.tier*.83+(g.live125?(g.age<.9?g.rise125:0):rebound(g.bounce122,g.age)),Z=q.z
 const flip118=i===112||i>=115&&i<=118||i===122||i===123
 if(flip118&&!held&&!fly&&!wedge){c=Math.PI;Y+=h}
 if(held){
  const swing=Math.max(0,Math.min(1,(-r.x-.2)/1.36));a=.45-swing*.53;c=.04
  if(i===133||i===134){a=.9-swing*1.4;c=0;grip[1]=i===133?.0211:.14875;grip[2]=.39}
  if(i===112){grip[1]=.67;grip[0]=-.096;a=.15;if(t.body116)b=Math.atan2(t.body116[1]-p[2],p[0]-t.body116[0])}
  if(i===113||i===114){c=1.15-swing;grip[0]=-.17}
  if(i>=139){a=.82-swing*1.55;grip[1]=i<141?.96:.17;grip[0]=i<141?0:.05}
  if(i===138){grip[1]=.619;a=.06}
  if(i===59)b+=Math.PI/2
  if(i===54)a+=Math.PI/2
  if(i===76)a-=Math.PI/2
  if([6,87,88,36,78,80,70].includes(i)){a=0;c=0}
  if(i===109){a=-.91-.55*swing;c=.08}
  if(i>=90&&i<=93||i===107||i===108)a=0
  if(flip118){c+=Math.PI;if(i===112)grip[1]=h-.67}
  // The handle's lower surface meets the lower edge of the fist, not its center.
  const offset=(i===13||i===18||i===21||i===12||i>=94&&i<=104)?.018:0
  const v=turn109(grip,a,b,c),target=p?[p[0],p[1]-offset,p[2]]:[q.x,q.y,q.z];if(t.skin115&&i!==133&&i!==134){
   const can=i>=90&&i<=93
   if(can&&t.body116){const [cx,cz]=t.body116;b=Math.atan2(cz-target[2],target[0]-cx);a=c=0
   if(t.arms118){let best=Infinity,turn=b;for(let k=-12;k<=12;k++){const r=b+k*.16,x=target[0]+.307*Math.cos(r),z=target[2]-.307*Math.sin(r);let cost=k*k*.0002+Math.max(0,.57-Math.hypot(x-cx,z-cz));for(const [u,y,v] of t.arms118)if(y<target[1]+.095&&y>target[1]-.82)cost+=Math.max(0,.39-Math.hypot(x-u,z-v));if(cost<best){turn=r;best=cost}}const prior=t.rim119;if(prior&&time.now-prior.time<.12){const delta=Math.atan2(Math.sin(turn-prior.b),Math.cos(turn-prior.b)),limit=3.8*Math.max(0,time.now-prior.time);turn=prior.b+Math.min(limit,Math.max(-limit,delta))}b=turn;t.rim119={time:time.now,b}}}
   const axis=turn109([1,0,0],a,b,0)
   let best=Infinity,hit
   for(const u of t.skin115){let dx=u[0]-target[0],dy=u[1]-target[1],dz=u[2]-target[2],score=can?-(dx*axis[0]+dy*axis[1]+dz*axis[2]):dx*dx+dy*dy+dz*dz;if(can){score+=11*(dx*dx+dy*dy+dz*dz);const old=t.pad112;if(old&&time.now-(t.point127||0)<.08)score+=14*((u[0]-old[0])**2+(u[1]-old[1])**2+(u[2]-old[2])**2)}if(score<best){best=score;hit=u}}
   for(let j=0;j<3;j++)target[j]=hit[j]
   if(can){a=0;c=0;v.splice(0,3,...turn109([-.307,.7495,0],a,b,c));grip[0]=-.307;grip[1]=.7495;grip[2]=0}
  }t.point127=time.now;t.pad112=target;X=target[0]-v[0];Y=target[1]-v[1];Z=target[2]-v[2]
 }else if(wedge||fly){a=r.x;c=r.z;const v=turn109([0,h/2,0],a,b,c);X-=v[0];Y=q.y-v[1];Z-=v[2]}
 else if(i>=139){a=Math.PI/2;X-=Math.sin(b)*h/2;Z-=Math.cos(b)*h/2;Y+=catalog[i][1][2]/2}
 else if(i===109){a=Math.PI/2;X-=Math.sin(b)*h/2;Z-=Math.cos(b)*h/2;Y+=.044}
 else if(m===4&&i!==89){c=1.56;Y+=catalog[i]?.[1][0]*.5||0}
 const o=put(t,i,X,Y,Z,b,h,a,c);t.display109=o;t.state109=i
 if(held){let v=turn109(grip,o.rotation.x,o.rotation.y,o.rotation.z);t.face114=[o.at.x+v[0],o.at.y+v[1],o.at.z+v[2]];t.gap109=p?Math.hypot(o.at.x+v[0]-t.pad112[0],o.at.y+v[1]-t.pad112[1],o.at.z+v[2]-t.pad112[2]):-1}
}
