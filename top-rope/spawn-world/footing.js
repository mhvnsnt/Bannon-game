import {styles,limp} from './selling.js'
// World-space contacts. A planted boot stays where it landed until it gets a swing phase.
const {cos,sin,hypot,atan2,acos,asin,min,max,abs}=Math
const feet=[]
const clip=x=>min(1,max(-1,x))
const legData=[
 [.0585,.5605,-.014,.0508,-.2461,-.0234,.0469,-.25,.045],
 [.055,.5763,-.013,.0206,-.2477,.005,.0167,-.2532,.033],
 [.056,.5764,0,0,-.2477,-.01,0,-.2532,.026]]
// Compose rotations in upright bind axes, then let the wrestler's own frame converter take over.
const rx=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)]
const rz=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1]
function mul(a,b){const c=[];for(let i=0;i<9;i++){
 const j=i-i%3,k=i%3;c.push(a[j]*b[k]+a[j+1]*b[k+3]+a[j+2]*b[k+6])
}return c}
const inv=a=>[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]]
function send(d,j,m,turn){turn(d,j,asin(clip(-m[5])),atan2(m[2],m[8]),atan2(m[3],m[4]))}
function straight(x,y,z){return inv(mul(rx(atan2(-z,-y)),rz(atan2(x,hypot(y,z)))))}
export function plant(d,b,dt,h,ground,knee,enable){
 if(!enable){feet[b.slot]=null;return null}
 const id=b.who,geo=legData[id<4?0:id-3],q=d.rotation.y,C=cos(q),S=sin(q),x=d.at.x,z=d.at.z
 const vx=b.vx,vz=b.vz,v=hypot(vx,vz),walking=v>.29
 const moving=b.action===0||b.action===16||b.action===3||b.catching>0
 const heavy=id===2||id===3||id===4,fast=min(1,v/6)
 const st=styles[id],separation=st[0]*h,lead=id===1?-1:1,drag=limp(b),bad=b.lameSide||1
 let state=feet[b.slot]
 if(!state||state.id!==id||state.round!==b.round||hypot(state.x-x,state.z-z)>1){state={id,round:b.round,next:lead,active:0,x,z};feet[b.slot]=state}
 state.x=x;state.z=z
 const list=[]
 for(const s of [1,-1]){
  const side=s*separation*(1-.37*fast),fore=-s*lead*h*st[1]*(1-fast)
  const ax=x+C*side+S*fore,az=z-S*side+C*fore
  const p=state[s]||(state[s]={x:ax,z:az,y:0})
  list.push({s,p,ax,az,d:hypot(ax-p.x,az-p.z)})
 }
 if(!state.active){
  const far=list[0].d>list[1].d?list[0]:list[1]
  if(far.d>.25&&(b.action!==6||b.catching>0)||moving&&walking||far.d>.06&&b.action===0){
   const s=far.d>.25||!walking?far.s:state.next,p=state[s]
   state.active=s;state.startX=p.x;state.startZ=p.z;state.progress=0;state.next=-s
  }
 }
 const favor=state.active===bad?drag:0
 const duration=walking?min(.204*st[8],.56/max(.1,v))*(1+.17*favor-.12*(drag-favor)):heavy?.18:.14
 const targets=[]
 let sink=.026+h*.5*(1-cos(max(knee,.52)*.5))
 for(const {s,p,ax,az} of list){
  if(state.active===s){
   const u=state.progress=min(1,state.progress+dt/duration),curve=u*u*(3-2*u)
   p.x=state.startX+(ax+vx*duration*(.47-.19*favor)-state.startX)*curve
   p.z=state.startZ+(az+vz*duration*(.47-.19*favor)-state.startZ)*curve
   p.y=sin(Math.PI*u)*(.06+.16*fast)*st[9]*(1-.67*favor)
   if(u===1)state.active=0
  }
  const dx=(p.x-x)/h,dz=(p.z-z)/h
  const X=C*dx-S*dz-s*geo[0],Z=S*dx+C*dz-geo[2]
  const A=hypot(geo[3],geo[4],geo[5]),B=hypot(geo[6],geo[7],geo[8])
  const reach=Math.sqrt(max(.084,(A+B-.004)**2-X*X-Z*Z))
  sink=max(sink,(-geo[4]-geo[7]-reach)*h-p.y)
  targets.push({s,X,Z,A,B,p})
 }
 d.at.y=ground+.008-min(.28,sink)
 return (j,s,turn)=>{
  const {X,Z,A,B,p}=targets[s>0?0:1]
  const Y=geo[4]+geo[7]+(p.y+ground+.008-d.at.y)/h
  const L=min(A+B-.0001,max(.001,hypot(X,Y,Z)))
  const alpha=acos(clip((A*A+L*L-B*B)/(2*A*L))),beta=acos(clip((B*B+L*L-A*A)/(2*B*L)))
  const base=inv(straight(X,Y,Z))
  const upper=mul(mul(base,rx(alpha)),straight(s*geo[3],geo[4],geo[5]))
  const lower=mul(mul(base,rx(-beta)),straight(s*geo[6],geo[7],geo[8]))
  send(d,j+'UpLeg',upper,turn);send(d,j+'Leg',mul(inv(upper),lower),turn);send(d,j+'Foot',inv(lower),turn)
 }
}
