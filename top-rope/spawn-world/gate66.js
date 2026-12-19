import {soles68} from "./soles68.js"
import {LIMITS,clampPose,clampJoint,retargetDrift,footCheck,speed66,angleDeg,slerp} from './anatomy66.js'
import {extended67} from "./soles67.js"
import {boots} from './soles66.js'
import {rest} from './bank43.js'
const I=[0,0,0,1],zero=[0,0,0],sides=['Left','Right']
function q([a,b,c,d],[x,y,z,w]){return [d*x+a*w+b*z-c*y,d*y+b*w+c*x-a*z,d*z+c*w+a*y-b*x,d*w-a*x-b*y-c*z]}
const inv=([x,y,z,w])=>[-x,-y,-z,w],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>a.map(x=>x*s),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),sat=x=>Math.min(1,Math.max(0,x)),yaw=t=>[0,Math.sin(t/2),0,Math.cos(t/2)]
function rot(r,p){return q(q(r,[...p,0]),inv(r)).slice(0,3)}
function arc(a,b){let [x,y,z]=unit(a),[u,v,w]=unit(b);return unit([y*w-z*v,z*u-x*w,x*v-y*u,1+x*u+y*v+z*w])}
function sample(o,t,k='q'){
 if(!o?.[k])return k==='q'?I:zero
 let l=0,h=o.t.length-1;while(h-l>1){let m=l+h>>1;if(o.t[m]<=t)l=m;else h=m}
 const u=sat((t-o.t[l])/(o.t[h]-o.t[l]||1)),n=k==='q'?4:3,a=o[k].slice(l*n,l*n+n),b=o[k].slice(h*n,h*n+n)
 return n===4?slerp(unit(a),unit(b),u):mul(add(mul(a,1-u),mul(b,u)),.0001)
}
const bind={},U={},tree=[],keys=Object.keys(LIMITS)
for(let [name,parent,j,r,v] of rest){
 const axis=unit(q(bind[parent]||I,r));bind[name]=axis
 const joint=j.replace('mixamorig:','');U[joint]={axis,at:v}
 tree.push({name,parent,j,joint,r:unit(r),axis})
}
const legs=sides.map(s=>[s+'UpLeg',s+'Leg',s+'Foot',s+'ToeBase'])
function toe66(v,hip,root,turn,leg){
 let at=add(root,rot(turn,add(hip,U.Hips.at))),p='Hips'
 for(const name of leg){at=add(at,rot(q(turn,v[p]),sub(U[name].at,U[p].at)));p=name}return at
}
function tally(log,j,what){const row=log.counts[j]||(log.counts[j]={});row[what]=(row[what]||0)+1}
export function log66(){const counts={};for(let k of keys)counts[k]={bend:0,twist:0,sector:0,spin:0,flip:0};return {frames:0,counts,drift:0,worst:'',badDrift:0,limit:0,plants:[0,0],high:-99,low:99,float:0,sink:0,cause:0,strikes:0,airMiss:0,missLead:0,maxGap:-99,windLead:-99,rear:-99,spine:0}}
export function frame66(state,c,side,t,dt,cause,gait,fade,attack=false){
 const p=c.performers[+side]||c.performers[0],raw={},log=state.log||(state.log=log66()),prev=state.prev
 const hip=rot([-1,0,0,0],sample(p._hipsLocal,t,'p')),root=sample(p._root,t,'p'),turn=sample(p._root,t)
 for(const {j} of tree)if(j.startsWith('mixamorig:')){const val=sample(p.tracks[j],t);raw[j]=fade&&state.from?.[j]?slerp(val,state.from[j],fade):val}
 // Standing version of the supplied punch. Replace the high step with
 // the same take's support stance; keep upper-body timing and arm keys.
 const wind=!side&&(c.move==='2k26_wind_up_punch'||c._retarget?.attacker_clip==='E0A70F220171DA8A')
 const strike=!side&&(wind||attack||c.move==='2k26_monstrous_punch'||c._retarget?.attacker_clip==='638A66FCFFD82F74')
 if(wind){
  const ease=x=>sat(x)**2*(3-2*sat(x)),w=ease((t-5)/15)*ease((117-t)/30)
  if(w>0)for(const j of Object.keys(raw)){
   if(/(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)$/.test(j)){
    const setup=sample(p.tracks[j],6),finish=sample(p.tracks[j],101)
    raw[j]=slerp(raw[j],slerp(setup,finish,ease((t-47)/30)),w)
   }else if(j.includes('Spine'))raw[j]=slerp(raw[j],I,.45*w)
  }
 }
 const {deltas,events}=clampPose(raw,{cause,prev,dt});log.frames++;if(cause)log.cause++
 for(const e of events)tally(log,e.joint,e.what)
 const a={},v={},source={},vRaw={}
 for(const {name,parent,j,joint,r,axis} of tree){
  const tr=deltas[j]||I
  a[name]=unit(q(a[parent]||I,q(r,tr)));v[joint]=q(a[name],inv(axis))
  if(joint==='Hips'||joint.endsWith('Leg')||joint.endsWith('Foot')||joint==='J_Root'){
   source[name]=unit(q(source[parent]||I,q(r,fade||wind?sample(p.tracks[j],t):raw[j]||I)));vRaw[joint]=q(source[name],inv(axis))
  }
 }
 const sourceFeet=legs.map(leg=>toe66(vRaw,hip,root,turn,leg)),span=Math.abs(t-state.t)/c.fps
 const plant=sourceFeet.map((pt,i)=>pt[1]<.03&&span>1e-7&&span<.2&&len(sub(pt,state.feet[i]))/span<.15)
 state.feet=sourceFeet;state.t=t;state.prev=deltas
 return {strike,wind,t,v,hip,root,turn:gait?I:turn,plant,sourceFeet,log,prev,deltas,cause,dt}
}
function sole66(M,s,h,points){
 const chain=[M[s+'Foot'],M[s+'ToeBase'],M[s+'Leg']]
 if(!points||!chain[1])return Math.min(chain[0].pos[1]-.105,(chain[1]||chain[0]).pos[1]-.028)
 const mat=chain.map(m=>{const [x,y,z,w]=m.R;return [h*2*(x*y+w*z),h*(1-2*(x*x+z*z)),h*2*(y*z-w*x),m.pos[1]]})
 let min=1e5
 for(const point of points){let height=0;for(let k=0;k<point.length;k+=5){const r=mat[point[k]];height+=r[0]*point[k+1]+r[1]*point[k+2]+r[2]*point[k+3]+r[3]*point[k+4]}min=Math.min(min,height)}return min
}
function yxz([x,y,z,w]){let s=2*(w*x-y*z);return Math.abs(s)>.9999999999?[Math.sign(s)*Math.PI/2,Math.atan2(2*(w*y-x*z),1-2*(y*y+z*z)),0]:[Math.asin(s),Math.atan2(2*(w*y+x*z),1-2*(x*x+y*y)),Math.atan2(2*(w*z+x*y),1-2*(x*x+z*z))]}
function quat([x,y,z]){return q(q(yaw(y),[Math.sin(x/2),0,0,Math.cos(x/2)]),[0,0,Math.sin(z/2),Math.cos(z/2)])}
// Gate the actual YXZ output: reconstruct down the target hierarchy, including skipped bind-only helpers.
export function solve66(state,rig,h,id,hip,origin,angle,baseY,fr,grounded,prone){
 const {M,S}=rig,{log,plant,turn,v,dt,prev,cause}=fr,root=yaw(angle),samples=soles68[id]||(id>=7?extended67[id-7]:boots[id])
 function fk(){for(const m of S)m.pos=m.parent?add(m.parent.pos,rot(m.parent.R,mul(m.offset66,h))):hip}
 for(const m of S){if(!m.offset66&&m.parent)m.offset66=sub(m.at,m.parent.at);m.want=unit(q(turn,v[m.j]||I));m.R=m.want}
 fk()
 const soles=()=>sides.map((s,i)=>sole66(M,s,h,samples?.[i])+origin[1]-baseY)
 const lower=()=>{let y=soles(),f=Math.min(...y);if(prone&&!plant.some(Boolean))f=Math.min(f,...S.map(m=>m.pos[1]-.035+origin[1]-baseY));if(fr.strike||grounded||prone||plant.some(Boolean)||f<0){hip[1]-=f;fk()}}
 lower()
 // Bound the two-link reach by the world-delta gate. Preserve knee plane and all hinge limits.
 for(let i=0;i<2;i++){
  const s=sides[i],A=M[s+'UpLeg'],B=M[s+'Leg'],F=M[s+'Foot'],T=M[s+'ToeBase']||F
  if(!plant[i]){A.pin=null;continue}
  const foot=add(origin,rot(root,T.pos)),floor=soles()[i]
  if(!A.pin)A.pin=foot
  const move=rot(inv(root),[A.pin[0]-foot[0],-floor,A.pin[2]-foot[2]])
  const reach=sub(F.pos,A.pos),goal=add(reach,move),ra=len(sub(B.pos,A.pos)),rb=len(sub(F.pos,B.pos)),l=Math.max(.001,Math.min(ra+rb-.000001,len(goal)))
  const D=unit(goal),r=(ra*ra+l*l-rb*rb)/(2*l),pole=sub(B.pos,A.pos),perp=sub(pole,mul(D,pole[0]*D[0]+pole[1]*D[1]+pole[2]*D[2]))
  const knee=add(mul(D,r),mul(unit(perp),Math.sqrt(Math.max(0,ra*ra-r*r))))
  let aa=arc(pole,knee),bb=arc(sub(F.pos,B.pos),sub(mul(D,l),knee)),t=Math.min(1,7.85/Math.max(.001,angleDeg(I,aa),angleDeg(I,bb)))
  for(let iter=0;iter<9;iter++,t*=.5){
   const left=slerp(I,aa,t),right=slerp(I,bb,t)
   A.R=q(left,A.want);B.R=q(right,B.want);F.R=q(right,F.want);T.R=q(right,T.want)
   if([A,B].every(m=>{
    const name='mixamorig:'+m.j,axis=U[m.j].axis,d=unit(q(inv(axis),q(inv(m.parent.R),q(m.R,axis))))
    return !clampJoint(name,d,{cause}).events.length&&(!state.final?.[name]||dt<=0||angleDeg(d,state.final[name])<=speed66(name)*dt*(cause?1.35:1)+1e-5)
   }))break
   for(let m of [A,B,F,T])m.R=m.want
  }
  fk()
 }
 lower()
 // Distribute any residual step across the two compliant soles, not just the higher foot.
 // On short 22-bone rigs the rear leg sometimes reaches the floor first.
 // Open the rear hip slightly, carrying knee and ankle together. Keep the
 // guarded hinge angles intact and reject any out-of-budget rotation.
 if(fr.wind&&id>=8&&id<=12&&fr.t>=11&&fr.t<100){
  const ease=x=>sat(x)**2*(3-2*sat(x)),u=ease((fr.t-11)/10)*ease((100-fr.t)/13)
  const A=M.RightUpLeg,B=M.RightLeg,F=M.RightFoot,T=M.RightToeBase
  const [l,r]=soles(),reach=sub(F.pos,A.pos),radius=Math.hypot(reach[0],reach[2])
  const delta=Math.min(.085,Math.max(0,(l-r+.007)/Math.max(.12,radius)))*u
  if(delta>0&&radius>.001){
   const R=[-reach[2]/radius*Math.sin(delta/2),0,reach[0]/radius*Math.sin(delta/2),Math.cos(delta/2)]
   const test=q(R,A.R),axis=U.RightUpLeg.axis,d=unit(q(inv(axis),q(inv(A.parent.R),q(test,axis)))),name='mixamorig:RightUpLeg'
   if(!clampJoint(name,d,{cause}).events.length&&(!state.final?.[name]||dt<=0||angleDeg(d,state.final[name])<=speed66(name)*dt)&&[A,B,F,T].every(m=>angleDeg(q(R,m.R),m.want)<7.95)){
    for(const m of [A,B,F,T])m.R=q(R,m.R)
    fk();lower()
   }
  }
 }
 // During the wind-up shift support onto the forward (left) sole,
 // within the same two-boot compliance budget. Never bury the rear boot.
 if(fr.wind&&fr.t>=11&&fr.t<100){
  const ease=x=>sat(x)**2*(3-2*sat(x))
  hip[1]-=Math.min(.0185,Math.max(0,soles()[0]))*ease((fr.t-11)/10)*ease((100-fr.t)/13);fk()
 }else if(plant.some(Boolean)){
  const heights=soles(),rise=Math.max(...heights.map((y,i)=>plant[i]?y:0))
  hip[1]-=Math.min(.0185,rise*.45);fk()
 }
 const final={}
 for(const m of S){
  m.angles=yxz(unit(q(inv(m.axis),q(inv(m.parent?.R||I),q(m.R,m.axis)))))
  m.R=unit(q(m.parent?.R||I,q(m.axis,q(quat(m.angles),inv(m.axis)))))
  const u=U[m.j],drift=retargetDrift(q(m.R,m.axis),m.axis,q(m.want,u.axis),u.axis)
  if(drift.deg>log.drift){log.drift=drift.deg;log.worst=m.j}if(drift.bad)log.badDrift++
  const j='mixamorig:'+m.j;if(!LIMITS[j])continue
  // For targets missing intermediate universal bones, compare the local delta in universal parent space.
  const parent=m.parent?.R||I,rel=unit(q(inv(u.axis),q(inv(parent),q(m.R,u.axis))))
  final[j]=rel
  const violation=clampJoint(j,rel,{cause}).events.some(e=>Math.abs(e.value-e.limit)>.0001)
  if(violation){log.limit++;tally(log,j,'outside')}
  if(state.final?.[j]&&dt>0&&angleDeg(state.final[j],rel)>speed66(j)*dt*(cause?1.35:1)+.0001){log.limit++;tally(log,j,'fast')}
 }
 state.final=final;fk();const heights=soles()
 for(let i=0;i<2;i++)if(plant[i]){let result=footCheck(heights[i],0,true);log.plants[i]++;log.high=Math.max(log.high,result.heightM);log.low=Math.min(log.low,result.heightM);if(result.bad)log[result.what==='sunk'?'sink':'float']++}
 // Contact gate independent of the velocity mask. Recheck after FK, including
 // frames where neither source toe qualified as still. Allow 1 mm quantization.
 if(fr.strike){
  log.strikes++;const gap=Math.min(...heights);log.maxGap=Math.max(log.maxGap,gap)
  if(!heights.some(y=>y<=.001&&y>=-.020))log.airMiss++
  if(fr.wind&&fr.t>=21&&fr.t<=87){if(heights[0]>.001||heights[0]<-.020)log.missLead++;log.windLead=Math.max(log.windLead,heights[0]);log.rear=Math.max(log.rear,heights[1])}
  for(const j of ['Spine','Spine1','Spine2'])if(final['mixamorig:'+j])log.spine=Math.max(log.spine,angleDeg(I,final['mixamorig:'+j]))
 }
 state.heights=heights;state.plant=plant
}
