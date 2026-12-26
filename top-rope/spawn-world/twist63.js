import {under73} from './under73.js'
import {contact73} from './fit73.js'
import {yoke72} from './yoke72.js'
import {lap68,bill70} from "./lap68.js"
// Local bone pose is rest * delta. Read the rest axis from the actual sibling pair,
// not a universal skeleton or the world Y axis. See refit_fold/twist_spread.js.
import {morph} from 'lib/motion/stored'
import {pose,rigAt,lies} from 'lib/motion'
function mul([x,y,z,w],[a,b,c,d]){return [w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c]}
const inv=([x,y,z,w])=>[-x,-y,-z,w],I=[0,0,0,1]
const pairs=new Map()
function links(r){
 if(pairs.has(r))return pairs.get(r)
 const all=lies(r),out=[]
 for(const side of ['Left','Right'])for(const p of ['','mixamorig:','mixamorig']){
  const n=p+side,hand=n+'Hand',tw=n+'ForeArmTwist',h=all[r.bones[hand]],a=all[r.bones[n+'ForeArm']],t=all[r.bones[tw]]
  if(!h||!a||h.parent!==r.bones[n+'ForeArm'])continue
  const back=inv(a.turn),dir=mul(mul(back,[...h.at.map((x,i)=>x-a.at[i]),0]),a.turn).slice(0,3),length=Math.hypot(...dir)
  // In the forearm bind frame the incoming segment stays fixed and the
  // outgoing segment moves by the final local delta, including clip blending.
  const upper=all[r.bones[n+'Arm']],up=upper&&mul(mul(back,[...a.at.map((x,i)=>x-upper.at[i]),0]),a.turn).slice(0,3)
  if(length>1e-9)out.push({side,tw,up:up&&up.map(x=>x/(Math.hypot(...up)||1)),axis:dir.map(x=>x/length),rest:mul(back,h.turn),undo:t&&h.parent===t.parent?inv(mul(back,t.turn)):null})
  break
 }
 pairs.set(r,out);return out
}
export function write63(d,name,x,y,z){
 if(d.local114&&/(Arm|Hand|Shoulder|Spine[12]?)$/.test(name)){
  const memory=d.turn119||(d.turn119={}),prev=memory[name],v=[x,y,z]
  if(prev&&time.now-prev.time<.1){const u=v.map((n,i)=>Math.atan2(Math.sin(n-prev.v[i]),Math.cos(n-prev.v[i]))),gain=Math.min(1,(name.endsWith('Arm')?4.8:4)*Math.max(0,time.now-prev.time)/(Math.hypot(...u)||1));[x,y,z]=u.map((n,i)=>prev.v[i]+gain*n)}
  memory[name]={time:time.now,v:[x,y,z]}
 }
 if(d.local114)d.local114[name]=[x,y,z]
 pose(d,name,x,y,z,1,false,true)
 if(!name.endsWith('Hand')&&!name.endsWith('ForeArm'))return
 const {sin:s,cos:c}=Math
 d[(name.includes('Left')?'Left':'Right')+(name.endsWith('Hand')?'63':'Bend65')]=mul(mul([0,s(y/2),0,c(y/2)],[s(x/2),0,0,c(x/2)]),[0,0,s(z/2),c(z/2)])
}
export function spread63(d){
 under73(d,d.r43?.M)
 slide68(d)
 panels72(d,d.r43?.M)
 lap68(d,d.r43?.M)
 bill70(d,d.r43?.M)
 const r=rigAt(d.motion.body.rig);if(!r?.bones)return
 for(const {side,axis,tw,rest,undo,up} of links(r)){
  const target=side+'ElbowCorrective',cloth=d.drape64!==undefined
  if(up&&(cloth||d.skin65?.morphs?.includes(target))){
   const delta=d[side+'Bend65']||I
   const lower=mul(mul(delta,[...axis,0]),inv(delta))
   const degrees=Math.acos(Math.min(1,Math.max(-1,up.reduce((v,x,i)=>v+x*lower[i],0))))*180/Math.PI
   const t=Math.min(1,Math.max(0,degrees/100)),weight=t*t*(3-2*t)
   d[side+'Angle65']=degrees
   if(side==='Left')d.performer.left65=weight;else d.performer.right65=weight
   if(!cloth)morph(d,target,weight)
  }
  if(!undo)continue
  // Relative motion in the forearm frame: subtract hand bind orientation
  // before extracting roll. inspect63's explicit isolated roll is absolute.
  const local=mul(rest,d[side+'63']||I)
  const hand=d.fold63&&d.roll63?local:mul(local,inv(rest)),v=axis.reduce((a,b,i)=>a+b*hand[i],0),w0=hand[3],length=Math.hypot(v,w0)
  // At t=.5 the normalized midpoint on the short arc equals slerp(I,twist,.5).
  const f=length<1e-6?0:(w0<0?-1:1)/length
  const mid=[...axis.map(x=>x*v*f),1+w0*f],norm=Math.hypot(...mid)
  // Convert the midpoint *delta* into the helper bind frame, not an
  // absolute orientation. Identity in gives identity out even on rotated binds.
  const [x,y,z,w]=mul(mul(undo,mid.map(q=>q/norm)),inv(undo))
  pose(d,tw,Math.asin(Math.max(-1,Math.min(1,2*(w*x-y*z)))),Math.atan2(2*(w*y+x*z),1-2*(x*x+y*y)),Math.atan2(2*(w*z+x*y),1-2*(x*x+z*z)),1,false,true)
 }
}
// Evaluate native left/right shape channels from the resolved segments in torso/pelvis space.
function slide68(d){
 const M=d.r43?.M,shapes=d.skin65?.morphs;if(!M||!shapes)return
 for(const s of ['Left','Right'])for(const arm of [true,false]){
  const a=M[s+(arm?'Arm':'UpLeg')], b=M[s+(arm?'ForeArm':'Leg')],base=arm?M.Spine2:M.Hips
  if(!a||!b||!base?.R)continue
  const name=(a.n.includes('Left')?'Left':'Right')+(arm?'Shoulder':'Hip')+'Corrective'
  const lat=name.replace("ShoulderCorrective","Lat71")
  if(!shapes.includes(name)&&!shapes.includes(lat))continue
  const dir=b.at.map((v,i)=>v-a.at[i]),q=mul(inv(base.R),a.R),v=mul(mul(q,[...dir,0]),inv(q))
  const deg=Math.acos(Math.max(-1,Math.min(1,-v[1]/(Math.hypot(...dir)||1))))*180/Math.PI
  if(arm&&shapes.includes(lat)){let l=Math.min(1,Math.max(0,(deg-112)/46));morph(d,lat,l*l*(3-2*l))}
  if(!shapes.includes(name))continue
  let t=Math.max(0,Math.min(1,arm?(deg-15)/85:deg/80));d[name]=t*t*(3-2*t);morph(d,name,d[name])
 }
}
// Reduced cloth: two sprung panels, fixed yoke. Capsule penetration drives outward relief.
function panels72(d,M){
 const keys=d.skin65?.morphs;if(!keys||!M?.Spine2?.pos)return
 for(const side of ['Left','Right']){
 const arm=M[side+'Arm'],fore=M[side+'ForeArm'],hand=M[side+'Hand'];if(!hand?.pos||!fore?.R)continue
 const rotate=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0)
 if(keys.includes(side+'Wrist72')){
 const v=sub(hand.at,fore.at),a=rotate(hand.R,v),b=rotate(fore.R,v)
 morph(d,side+'Wrist72',Math.min(1,Math.hypot(...sub(a,b))/(.7*Math.hypot(...v))))}
 if(!keys.includes(side+'Vest72'))continue
 const s=d[side+'Panel72']||(d[side+'Panel72']={p:0,v:0,t:time.now}),dt=Math.min(.033,time.now-s.t);s.t=time.now
 const v=rotate(inv(M.Spine2.R),sub(fore.pos,arm.pos)),target=Math.min(1,Math.max(0,(v[1]/Math.hypot(...v)+.56)/1.5))
 s.v+=(130*(target-s.p)-18*s.v)*dt;s.p=Math.max(0,Math.min(1,s.p+s.v*dt))
 // Project the two free modes against the inset lining and capsules. Yoke has zero modal displacement.
 const center=M.Spine2,local=b=>rotate(inv(center.R),sub(b.pos,center.pos)),caps=[[local(M.Hips),[0,0,0],.143],[local(arm),local(fore),.099]]
 let press=0,drag=0
 for(const row of yoke72[side==='Left'?0:1]){
  const n=row.slice(3,6),lift=row.slice(6,9),push=row.slice(9,12),motion=lift.map(x=>x*s.p),pt=motion.map((x,i)=>row[i]+x+.002*n[i])
  const outward=dot(push,n),gap=.002+dot(motion,n)
  if(gap<.001){if(outward>.003)press=Math.max(press,(.001-gap)/outward);else drag=Math.max(drag,Math.min(.35,-gap/.035))}
  for(const [a,b,r] of caps){const ab=sub(b,a),ap=sub(pt,a),t=Math.max(0,Math.min(1,dot(ap,ab)/Math.max(1e-6,dot(ab,ab)))),v=ap.map((x,i)=>x-t*ab[i]),len=Math.hypot(...v),gain=dot(v,push)/Math.max(.001,len)
   if(len<r&&gain>.004)press=Math.max(press,(r-len)/gain)
  }
 }
 s.relief=Math.max(Math.min(1,press),(s.relief||0)*Math.exp(-12*dt))
 d[side+'Contact72']=[s.p,s.relief,drag]
 morph(d,side+'Vest72',s.p*(1-drag));morph(d,side+'Push72',contact73(d,M,4,side==='Left'?0:1,s.relief,s.p*(1-drag)))
 }
}
