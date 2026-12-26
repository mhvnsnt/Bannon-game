// Three transverse chains per side, endpoints clamped at the sleeves.
import {clamp} from './rules.js'
export const schema={bow:'f32[51]',speed:'f32[51]',awake:'f32'}
function side(k,s){return k==='x'?s>0?3:2:s>0?1:0}
function node(p,k,s){return clamp(8+8*(k==='x'?-s*p.z:s*p.x)/4.31,1,15)}
// Sustained pressure is a force, not a second impact at frame start.
// Scratch rows reset every tick; direct fling impulses still go into speed.
function load(t,j,power,y,row=-1,forces=null){
 t.awake=1.9
 for(let l=0;l<3;l++){
  const push=power*clamp(1.18-Math.abs(.52+.48*l-y)*1.04,.28,1)
  for(let i=Math.max(1,Math.floor(j)-2);i<=Math.min(15,Math.ceil(j)+2);i++){
   const n=l*17+i,q=push*Math.max(0,1-Math.abs(i-j)/2.9)
   if(row<0)t.speed[n]=clamp(t.speed[n]+q,-8,8)
   else forces[row*51+n]+=q
  }
 }
}
export function fling(cords,f,k,s,sp){
 const o=cords[side(k,s)],t=o.tension;if(o.cord!==0&&o.cord<4||!t)return 1
 const j=node(f.at,k,s),i=17+Math.round(j)
 const gain=clamp(1-.25*clamp(t.bow[i]/.173,0,1),.75,1)
 if(sp>0)load(t,j,Math.min(4.86,sp*.486*f.bout.mass/100),1)
 return gain
}
export function relax(cords){for(const o of cords)if(o.tension){const t=o.tension;t.awake=0;for(let n=0;n<51;n++)t.bow[n]=t.speed[n]=0}}
export function springs(cords,seats,dt){
 if(!(dt>0))return
 const forces=new Float32Array(6*51),prior=new Float32Array(17)
 dt=Math.min(.05,dt)
 for(const f of seats){
  const b=f.bout,p=f.at;if(b.room38||!b.active||b.out||b.outside&&!b.crossing||b.ascend||b.roof||p.y>1.68)continue
  if(b.hex36){
   if(b.action!==16&&b.bounce<=0)for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.sin(a),z=Math.cos(a),u=p.x*x+p.z*z,v=p.x*z-p.z*x
    const reach=b.action===8&&!b.air?.46*Math.abs(Math.cos(f.rotation.y-a)):0
    const press=clamp((u+reach+.099-4.10)/.34,0,1)*clamp((2.74-Math.abs(v))/.25,0,1)
    if(press&&cords[i]?.tension)load(cords[i].tension,clamp(8+v*2.9,1,15),press*(32+Math.min(12,Math.max(0,b.vx*x+b.vz*z)*2))*b.mass/100,b.action===8?.52:b.air?1.48:1,i,forces)
   }
   continue
  }
  for(const k of ['x','z']){
   const reach=b.action===8&&!b.air?.46*Math.abs(k==='x'?Math.sin(f.rotation.y):Math.cos(f.rotation.y)):0,s=Math.sign(p[k]),press=clamp((s*p[k]+reach+.099-4.2)/.32,0,1)*clamp((5.62-s*p[k])/.34,0,1)
   if(!press||b.action===16||b.bounce>0)continue
   const o=cords[side(k,s)];if((o.cord===0||o.cord>=4&&o.cord<=6)&&o.tension)load(o.tension,node(p,k,s),(b.action===18?1.4+.6*Math.sin(b.elapsed*21):1)*press*(32+Math.min(12,Math.max(0,(b.apron?-s:s)*(k==='x'?b.vx:b.vz))*2))*b.mass/100*(b.apron?-.56:1),b.action===8?.52:b.air||b.action===13?1.48:1,side(k,s),forces)
  }
 }
 const steps=Math.ceil(dt*240),h=dt/steps
 const span=seats[0].bout.hex36?5.48:8.62,rest=span/16
 const tension=900*(8.62/span)**2
 for(let row=0;row<cords.length;row++){
  const o=cords[row],t=o.tension;if(!t||t.awake<=0)continue
  t.awake-=dt
  if(o.cord&&!(o.cord>=4&&o.cord<=6)||t.awake<=0){t.awake=0;for(let n=0;n<51;n++)t.bow[n]=t.speed[n]=0;continue}
  for(let a=0;a<steps;a++)for(let l=0;l<3;l++){
   const start=17*l
   for(let n=start+1;n<start+16;n++){
    const d=t.bow[n],v=t.speed[n];prior[n-start]=d
    t.speed[n]=clamp(v+h*(forces[row*51+n]+(t.bow[n-1]+t.bow[n+1]-2*d)*tension-(70+8*l)*d-5*v),-8,8)
   }
   for(let n=start+1;n<start+16;n++)t.bow[n]+=h*t.speed[n]
   for(let i=0;i<16;i++){const n=start+i,d=t.bow[n]-t.bow[n+1],len=Math.hypot(rest,d),w=i?1:0,r=i===15?0:1
    const delta=-(len-rest)*d/(len*(w+r+1/(900*h*h)));t.bow[n]+=delta*w;t.bow[n+1]-=delta*r}
   for(let i=1;i<16;i++){let n=start+i;t.bow[n]=clamp(t.bow[n],-.32,.48);t.speed[n]=clamp((t.bow[n]-prior[i])/h,-8,8)}
  }
 }
}
