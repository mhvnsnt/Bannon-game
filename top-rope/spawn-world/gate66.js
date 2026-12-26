import {fall104} from './fall104.js'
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
export function frame66(state,c,side,t,dt,cause,gait,fade,attack=false,stance74=null){
 const p=c.performers[+side]||c.performers[0],raw={},log=state.log||(state.log=log66()),prev=state.prev
 const hip=rot([-1,0,0,0],sample(p._hipsLocal,t,'p')),root=sample(p._root,t,'p'),turn=sample(p._root,t)
 for(const {j} of tree)if(j.startsWith('mixamorig:')){const val=sample(p.tracks[j],t);raw[j]=fade&&state.from?.[j]?slerp(val,state.from[j],fade):val}
 // Only the live walk: use the same fighter's standing track to temper the high first step and deep bow before the limits.
 if(stance74){
  const neutral=stance74.performers[0].tracks
  for(const j of Object.keys(raw)){
   const w=j.endsWith(':Hips')?.34:j.includes('Spine')?.54:/UpLeg|Leg|Foot|ToeBase/.test(j)?.24:/Arm|Shoulder/.test(j)?.28:0
   if(w)raw[j]=slerp(raw[j],sample(neutral[j],t%(stance74.duration*stance74.fps)),w)
  }
 }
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
 // Active fall: damped angular springs around the retargeted take; impact torque is
 // carried across knockdown -> prone. Run the ordinary anatomical guard last.
 const hit=state.landing103
 if(hit&&hit.age>=.78)hit.age+=dt
 if(hit&&dt>0&&hit.age<.78){
  const steps=Math.min(16,Math.ceil(dt*120)),h=Math.min(dt,.12)/steps
  for(const key of Object.keys(raw)){
   const bone=key.slice(key.lastIndexOf(':')+1),l=bone.startsWith('Left')?1:-1
   const limb=bone.endsWith('ForeArm')?1:bone.endsWith('Arm')?2:bone.endsWith('UpLeg')?3:bone.endsWith('Leg')?4:bone==='Spine1'?5:0
   if(!limb)continue
   const w=[0,16,12,14,17,21][limb],axis=limb===2||limb===5?2:0
   const p=hit.joints[key]??(hit.joints[key]={x:0,v:hit.impact*[0,3.4,2.6,-2.2,3.3,1.25][limb]*(limb===2?l:1)*(1+Math.max(-.35,Math.min(.35,l*hit.spin*.045)))})
   for(let i=0;i<steps;i++){p.v-=h*(w*w*p.x+1.06*w*p.v);p.x+=h*p.v}
   const d=[0,0,0,Math.cos(p.x*.5)];d[axis]=Math.sin(p.x*.5);raw[key]=q(raw[key],d)
  }
  hit.age+=dt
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
 // Reconcile child frames after knee/plant corrections, including the first frame out of a hold.
 for(const m of S){const j='mixamorig:'+m.j;if(!LIMITS[j])continue
 const parent=m.parent?.R||I,u=U[m.j].axis,local=unit(q(inv(u),q(inv(parent),q(m.R,u)))),prev=state.final?.[j]
 let safe=clampJoint(j,local,{cause}).q
 if(prev&&dt>0){const cap=speed66(j)*dt*(cause?1.35:1);let t=Math.min(1,cap/Math.max(.00001,angleDeg(prev,safe)))
 for(let n=0;t<1&&n<8;n++,t*=.85){const next=clampJoint(j,slerp(prev,safe,t),{cause}).q;if(angleDeg(prev,next)<=cap+.00001){safe=next;break}}}
 m.R=unit(q(parent,q(u,q(safe,inv(u)))))
 }
 if(state.landing103&&prone&&dt>0){
  fk();const hit=state.landing103,ps=fall104(hit,S,dt,baseY-origin[1]),fade=Math.max(0,1-hit.age/1.15)*Math.min(1,hit.age*10)
  for(const m of S){const par=m.parent;if(!par?.parent||!fade||!/^(Left|Right)(Arm|ForeArm|Leg|Hand|Foot)$|^Spine[12]$|^Neck$/.test(m.j))continue
   const name='mixamorig:'+par.j;if(!LIMITS[name])continue
   const ray=sub(m.pos,par.pos),goal=sub(ps.get(m.j).p,ps.get(par.j).p);if(len(ray)<.01||len(goal)<.01)continue
   const turn=arc(ray,goal),delta=slerp(I,turn,Math.min(.68*fade,6/Math.max(.001,angleDeg(turn,I))))
   const descendants=new Set([par]);par.R=q(delta,par.R);for(const child of S)if(descendants.has(child.parent)){descendants.add(child);child.R=q(delta,child.R)}
   const u=U[par.j].axis,parent=par.parent.R,d=unit(q(inv(u),q(inv(parent),q(par.R,u))))
   let safe=clampJoint(name,d,{cause}).q;const old=state.final?.[name];if(old&&angleDeg(old,safe)>speed66(name)*dt)safe=old
   const back=q(q(parent,q(u,q(safe,inv(u)))),inv(par.R));for(const child of descendants)child.R=unit(q(back,child.R));fk()
  }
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
 state.final=final;fk()
 // Re-seat the lowest supporting sole after the last knee adjustment. Preserve airborne phases.
 if((fr.armBase104||!prone&&!fr.wind&&plant.every(Boolean))&&plant.some(Boolean)){
  const h0=soles(),low=Math.min(...h0)
  // No recentering of the paired horizontal root. Seat a positive gap where both feet are high.
  if(low>0){hip[1]-=low;fk()}
  for(let i=0;i<2;i++)if(plant[i]){
   const s=sides[i],A=M[s+'UpLeg'],B=M[s+'Leg'],F=M[s+'Foot'],T=M[s+'ToeBase']
   for(const m of (fr.armBase104?[B,A,F,B,A,F,B,A,F,B,A,F]:[B,A,F,B,A,F])){
    const gap=soles()[i];if(gap<.001)break
    const n='mixamorig:'+m.j,u=U[m.j].axis,ray=sub((m===F?T:F).pos,m.pos),turn=arc(ray,add(ray,[0,-gap,0])),old=final[n];if(!old)continue
    const goal=unit(q(inv(u),q(inv(m.parent.R),q(turn,q(m.R,u)))))
    const d=clampJoint(n,slerp(old,goal,Math.min(1,5/Math.max(.00001,angleDeg(old,goal)))),{cause}).q
    if(prev?.[n]&&angleDeg(d,prev[n])>speed66(n)*dt)continue
    const change=q(q(m.parent.R,q(u,q(d,inv(u)))),inv(m.R)),chain=[A,B,F,T].slice([A,B,F,T].indexOf(m)),saved=chain.map(j=>j.R)
    for(const child of chain)child.R=unit(q(change,child.R));fk()
    const next=soles()[i];if(next<-.001||next>=gap){chain.forEach((j,k)=>j.R=saved[k]);fk();continue}
    m.angles=yxz(unit(q(inv(m.axis),q(inv(m.parent.R),q(m.R,m.axis)))));final[n]=state.prev[n]=d
   }
  }
 }
 if(grounded&&!prone&&!fr.wind){hip[1]-=Math.min(...soles());fk()}
 if(state.landing103&&prone){
  // Seat back, wrists and shins on the same surface as boots as the fall settles.
  const offset=origin[1]-baseY
  // Resolve lower links against the support plane using a legal parent rotation.
  const land=state.landing103
  for(const side of ['Left','Right'])for(const [joint,end,radius] of [['ForeArm','Hand',.04],['Leg','Foot',.075],['Arm','ForeArm',.055],['UpLeg','Leg',.07]]){
   const m=M[side+joint],tip=M[side+end];if(!tip||!m?.parent||!U[m.j]||dt<=0)continue
   const depth=radius-tip.pos[1]-offset;if(depth<=0)continue
   const j='mixamorig:'+m.j,u=U[m.j].axis,v=sub(tip.pos,m.pos),correction=arc(v,add(v,[0,Math.min(depth,.085),0]))
   const goal=q(inv(u),q(inv(m.parent.R),q(correction,q(m.R,u)))),a=final[j];if(!a)continue
   const step=clampJoint(j,slerp(a,goal,Math.min(1,dt*14)),{cause}).q
   if(prev?.[j]&&angleDeg(step,prev[j])>speed66(j)*dt)continue
   const next=unit(q(m.parent.R,q(u,q(step,inv(u))))),delta=q(next,inv(m.R));if(rot(delta,v)[1]<=v[1])continue
   const changed=new Set([m]);m.R=next;for(const child of S)if(changed.has(child.parent)){changed.add(child);child.R=q(delta,child.R)}
   m.angles=yxz(unit(q(inv(m.axis),q(inv(m.parent.R),q(m.R,m.axis)))))
   final[j]=state.prev[j]=step;fk();if(land.joints[j])land.joints[j].v*=.45
  }
  const body=Math.min(...S.map(m=>m.pos[1]+offset-(/Spine|Hips/.test(m.j)?.122:m.j==='Head'?.102:m.j.endsWith('Hand')?.032:.05)))
  const shift=Math.min(body,...soles());hip[1]-=Math.max(-.16,Math.min(.16,shift));fk()
 }
 const heights=soles()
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

// Spread a submission lean across available spine links. Respect legal swing, twist and velocity.
export function tilt103(rig,h,fr,state,turn){
 const spine=rig.S.filter(m=>m.j.startsWith('Spine')&&m.parent&&U[m.j]);if(!spine.length)return
 const before=new Map(rig.S.map(m=>[m,m.R])),portion=slerp(I,turn,1/spine.length)
 for(const m of rig.S){if(!m.parent)continue
  const parent=m.parent,oldParent=before.get(parent),local=q(inv(oldParent),before.get(m)),u=U[m.j]?.axis
  m.pos=add(parent.pos,rot(parent.R,mul(m.offset66,h)));m.R=unit(q(parent.R,local))
  if(!spine.includes(m))continue
  const name='mixamorig:'+m.j,prior=fr.before102?.[name],want=unit(q(inv(u),q(inv(parent.R),q(portion,q(m.R,u)))))
  let d=clampJoint(name,want).q
  if(prior&&fr.dt>0)d=clampJoint(name,slerp(prior,d,Math.min(1,speed66(name)*fr.dt/Math.max(.00001,angleDeg(prior,d))))).q
  m.R=unit(q(parent.R,q(u,q(d,inv(u)))))
  m.angles=yxz(unit(q(inv(m.axis),q(inv(parent.R),q(m.R,m.axis)))))
  state.prev[name]=state.final[name]=d
 }
}
// Swing the complete arm towards the target, changing flex in its own
// captured plane. Search only legal forearm angles; no joint translation.
export function reach102(rig,side,goal,h,fr,state){
 const {M}=rig,A=M[side+'Arm'],B=M[side+'ForeArm'],W=M[side+'Hand'],target=sub(goal,A.pos),distance=len(target)
 const local=m=>unit(q(inv(U[m.j].axis),q(inv(m.parent.R),q(m.R,U[m.j].axis))))
 const guard=(m,d)=>{const name='mixamorig:'+m.j,prior=fr.before102?.[name];let out=clampJoint(name,d).q
 if(prior&&fr.dt>0){const u=speed66(name)*fr.dt/Math.max(.00001,angleDeg(out,prior));if(u<1)out=clampJoint(name,slerp(prior,out,u)).q}
 return out}
 function world(m,r,d){const u=U[m.j].axis;return unit(q(r,q(u,q(d,inv(u)))))}
 const hand=local(W),bend=local(B),upper=sub(B.pos,A.pos),fore=mul(W.offset66,h),toW=d=>add(upper,rot(world(B,A.R,d),fore))
 let lo=0,hi=2.8,chosen=bend,best=Math.abs(len(toW(bend))-distance)
 for(let n=0;n<12;n++){
 const mid=(lo+hi)/2,test=guard(B,slerp(I,bend,mid)),diff=len(toW(test))-distance
 if(diff>0)lo=mid;else hi=mid
 if(Math.abs(diff)<best){chosen=test;best=Math.abs(diff)}
 }
 const upperAxis=U[A.j].axis
 const aimUpper=r=>guard(A,unit(q(inv(upperAxis),q(inv(A.parent.R),q(r,upperAxis)))))
 // Try neighboring legal elbow planes where a clamped shoulder cannot reach by swing alone.
 const seed=A.R
 let winA,winB,err=Infinity
 function trial(b){
  const ray=toW(b),r=q(arc(ray,target),seed)
  const a=aimUpper(r),worldA=world(A,A.parent.R,a),achieved=rot(q(worldA,inv(seed)),ray)
  const diff=len(sub(target,achieved));if(diff<err){winA=a;winB=b;err=diff}
 }
 trial(guard(B,chosen))
 if(err>.0007){trial(guard(B,bend));for(const step of [.42,.2,.09,.04,.018]){const center=winB;for(let k=0;k<3;k++)for(const sign of [-1,1]){const delta=[0,0,0,Math.cos(step/2)];delta[k]=sign*Math.sin(step/2);trial(guard(B,q(delta,center)))}}}
 // Polish the joint pair together. Change the elbow plane about the shoulder-wrist ray;
 // the reach length alone can't choose a legal plane near the directional guard.
 if(err>.0005){
  const axis=unit(target),seedInv=inv(seed)
  function aim(b,roll){const ray=toW(b),s=Math.sin(roll/2),r=q([...mul(axis,s),Math.cos(roll/2)],q(arc(ray,target),seed)),a=aimUpper(r)
   const diff=len(sub(target,rot(q(world(A,A.parent.R,a),seedInv),ray)))
   if(diff<err){winA=a;winB=b;err=diff;bestRoll=roll}}
  let bestRoll=0
  for(let k=1;k<=4&&err>.0002;k++)for(const sign of [-1,1])aim(winB,sign*k*.25)
  for(const step of [.14,.05,.016,.004,.001]){
   if(err<.0002)break
   const b=winB,r=bestRoll;for(const sign of [-1,1]){aim(b,r+sign*step);for(let k=0;k<3;k++){const delta=[0,0,0,Math.cos(step*.5)];delta[k]=sign*Math.sin(step*.5);aim(guard(B,q(delta,b)),r)}}
  }
 }
 // At a shoulder sector boundary the analytic aim can stall. Minimize the actual
 // wrist error by adjusting both legal local rotations, with the same per-tick gate.
 if(err>.00065){
  const test=(a,b)=>{const r=world(A,A.parent.R,a),point=add(rot(r,mul(B.offset66,h)),rot(world(B,r,b),fore)),d=len(sub(point,target));if(d<err){err=d;winA=a;winB=b}}
  for(const step of [.21,.105,.052,.026,.013,.0065,.0032,.0016,.0008,.0004,.0002]){
   if(err<.0005)break
   for(const m of [A,B])for(let k=0;k<3;k++)for(const sign of [-1,1]){const delta=[0,0,0,Math.cos(step/2)];delta[k]=sign*Math.sin(step/2);if(m===A)test(guard(A,q(delta,winA)),winB);else test(winA,guard(B,q(delta,winB)))}
  }
 }
 for(const [m,d] of [[A,winA],[B,winB],[W,guard(W,hand)]]){
 m.pos=add(m.parent.pos,rot(m.parent.R,mul(m.offset66,h)));m.R=world(m,m.parent.R,d)
 m.angles=yxz(unit(q(inv(m.axis),q(inv(m.parent.R),q(m.R,m.axis)))))
 state.prev['mixamorig:'+m.j]=state.final['mixamorig:'+m.j]=d
 }
 return len(sub(W.pos,goal))
}
