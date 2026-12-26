import {contact73} from './fit73.js'
import {morph} from 'lib/motion/stored'
const keys=['Lap0Front','Lap0Back','Lap1Front','Lap1Back','HemX','HemY']
// Pendulum columns, joined by shear springs, expressed as horizontal and
// vertical components of the free fall from the pinned waistband.
export function lap68(d,M){
 if(d.sourceChoice!==62||!M?.Hips?.R||!M.LeftLeg?.pos||!M.RightLeg?.pos)return
 const [a,b,c,w]=M.Hips.R,fy=2*(b*c-a*w),up=1-2*(a*a+c*c)
 const cloth=d.cloth69||(d.cloth69={t:time.now,p:[.12,.06,.12],v:[0,0,0],stop:[0,0,0]})
 const {p,v,stop}=cloth
 stop.fill(-.14)
 // Sample each capsule in pelvis space. At each cross-section the
 // tangent to the forward edge of the sphere limits backward swing.
 for(const side of ['Left','Right']){
  const hip=M[side+'UpLeg'],knee=M[side+'Leg']
  const x=knee.pos[0]-hip.pos[0],y=knee.pos[1]-hip.pos[1],z=knee.pos[2]-hip.pos[2]
  const f=x*2*(a*c+b*w)+y*fy+z*(1-2*(a*a+b*b))
  const h=x*2*(a*b-c*w)+y*up+z*2*(b*c+a*w)
  const l=x*(1-2*(b*b+c*c))+y*2*(a*b+c*w)+z*2*(a*c-b*w)
  for(let j=1;j<=8;j++){
   const t=j*.097,rad=.145-.032*t
   const lateral=(hip.n.includes('Left')?.106:-.114)-l*t
   for(let i=0;i<3;i++){
    const gap=lateral-(i-1)*.132,r2=rad*rad-gap*gap
    if(r2<=0)continue
    const dx=.026+f*t-(i===1?.202:.175),dy=-.002-h*t,r=Math.hypot(dx,dy)
    if(dy<0||r>.34+Math.sqrt(r2))continue
    const limit=Math.atan2(dx,dy)+Math.asin(Math.min(1,Math.sqrt(r2)/Math.max(.001,r)))
    stop[i]=Math.min(1.49,Math.max(stop[i],limit))
   }
  }
 }
 const dt=Math.max(0,Math.min(.065,time.now-cloth.t)),steps=Math.ceil(dt*100),h=dt/(steps||1);cloth.t=time.now
 for(let k=0;k<steps;k++){
  for(let i=0;i<3;i++){
   const bend=(p[i-1]??p[i])+(p[i+1]??p[i])-2*p[i]
   v[i]+=h*(132*bend-44*(fy*Math.cos(p[i])+up*Math.sin(p[i]))-19*(p[i]-.07)-8*v[i])
  }
  for(let i=0;i<3;i++)p[i]+=v[i]*h
 }
 for(let i=0;i<3;i++){
  const floor=Math.max(stop[i],stop[1]-.46,Math.max(...stop)-.46*(i===1?1:2))
  if(p[i]<floor){p[i]=floor;v[i]=Math.max(0,v[i])}
  if(p[i]>1.49){p[i]=1.49;v[i]=Math.min(v[i],0)}
  morph(d,keys[2*i],contact73(d,M,14,i,Math.sin(p[i])/1.08,(1-Math.cos(p[i]))/1.08));morph(d,keys[2*i+1],(1-Math.cos(p[i]))/1.08)
 }
}
// Bill: two swinging hem lobes constrained by the thighs, trunk follows spine as skinned.
export function bill70(d,M){
 if(d.sourceChoice!==5||!M?.Hips?.R)return
 const b=d.bill70||(d.bill70={p:[0,0],v:[0,0],t:time.now}),dt=Math.min(.033,time.now-b.t);b.t=time.now
 const [x,y,z,w]=M.Hips.R
 for(let i=0;i<2;i++){
  const s=i?'Left':'Right',a=M[s+'UpLeg'].pos,k=M[s+'Leg'].pos
  if(!k||!a)continue
  const dz=(k[0]-a[0])*2*(x*z+y*w)+(k[1]-a[1])*2*(y*z-x*w)+(k[2]-a[2])*(1-2*(x*x+y*y))
  let stop=0
  for(let n=1;n<=8;n++){const u=n/8;stop=Math.max(stop,(u*dz+.115-.028*u-.146)/(.06+.395*u))}
  b.v[i]+=dt*(48*(b.p[1-i]-b.p[i])-36*(b.p[i]+2*(y*z-x*w))-9*b.v[i]);b.p[i]+=dt*b.v[i]
  if(b.p[i]<stop){b.p[i]=stop;b.v[i]=Math.max(0,b.v[i])}
  morph(d,i?'Robe2':'Robe0',contact73(d,M,19,i,Math.min(1,b.p[i]/.77),0))
 }
}
