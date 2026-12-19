import {clamp} from './rules.js'
import {mat} from './positions.js'
const {PI,sin,cos,atan2}=Math
const ramp=(u,a=0,b=1)=>{const n=clamp((u-a)/(b-a),0,1);return n*n*(3-2*n)}
const mix=(a,b,t)=>a+(b-a)*t
// BANNON GRAPPLE_POSITIONS liftDur + poseDeliver's .66 active window.
// A separate carry beat holds Skyfall before its delivery. No captured curves.
const hoist=[0,.70,.85,.72,.55,.90,.68,.55,.55,.55,.55,.68,.55,.55]
export const duration=hoist.map((s,i)=>i?s+.66+(i===6||i===11?.42:0):0)
export function timing(b,load){
 const p=b.path
 if(!p||p>13)return duration[p]*load
 // Exertion stretches the hoist rather than slowing gravity on the way down.
 return duration[p]+hoist[p]*Math.max(0,load-1)
}
// Normalized liftPoses times and pelvis/head, sagittal plane. The slave skeleton
// is in metres; convert its head vector to the posed performer's pitch.
const german=[[0,-.04,.92,-.10,1.48],[.45,-.02,.90,-.18,1.38],[1,0,.90,-.34,1.22]]
const gut=[[0,.06,.90,.14,1.46],[.45,.10,.86,.30,1.22],[1,.02,.94,.20,1.50]]
const vertical=[[0,.10,.86,.34,1.30],[.45,.04,1.04,.05,.66],[1,0,1.18,0,.46]]
const brain=[vertical[0],[.50,.03,1.06,.04,.68],[1,0,1.22,0,.50]]
const cradle=[[0,.18,.92,.48,1.04],[.50,.12,1.05,.20,1.12],[1,.12,1.12,.16,1.15]]
const breaker=[[0,.04,.78,.10,1.26],[.55,0,1.02,.12,1.4],[1,0,1.06,.16,1.44]]
const over=p=>p===2||p===6||p===11
function phases(b,u){
 const p=b.path,hold=p===6||p===11?.42:0,total=b.wind||duration[p],t=u*total
 const act=Math.min(.66,total*.57),lift=Math.max(.1,total-act-hold)
 return [clamp(t/lift,0,1),clamp(1-(total-t)/act,0,1)]
}
// Attacker on the identical clock: sit into the lock, drive off knees, arch
// with the throw or fold into the drop, hold the finish before recovering.
export function drive(b,u,tail,shake){
 const m=b.path,[l,d]=phases(b,u),a=ramp(d),w=tail<0?1:1-ramp(tail,.12,over(m)?.81:.54)
 const load=sin(PI*l),arch=over(m),twist=m===7||m===13,drop=a*w
 const pitch=m===2?.23:.13
 return {x:arch?1.22*drop:0,pitch:mix(-.18-.4*load+.2*shake,arch?pitch:-.86,a)*w-.16*(1-w),
 spin:(twist?(m===7?1:-1)*1.2:.04)*drop,lean:arch?0:.19*drop,
 knee:.46+.84*load+.23*Math.abs(shake)+(arch?.48:m===5||m===3?1.42:.75)*drop,
 y:.92-.19*load-(arch?.54:m===5||m===3?.39:.23)*drop,
 shift:arch?(-.18-.42)*drop+(tail>=0&&b.hold===1?.41*w:0):0}
}
export function pathAt(b,u){
 const m=b.path,p=b.place,rear=b.hold===1||p===1
 if(mat(p)){
  const press=sin(PI*ramp(u)),face=p>=5?-1:1
  return {reach:0,side:0,y:.24+press*(m===9?.04:m===8?.12:.19),x:face*1.54,z:m===10?PI*ramp(u):0,yaw:0,fold:press*.34}
 }
 const [l,d]=phases(b,u),a=ramp(d),e=ramp(l),entry=ramp(l,0,.22),wave=sin(PI*d)
 const inv=m===6||m===11||m===3,back=m===2&&rear,arc=over(m),drag=m===7||m===13
 const keys=back?german:m===2?gut:m===3?brain:inv?vertical:m===1?cradle:breaker
 const j=l<keys[1][0]?0:1,A=keys[j],B=keys[j+1],k=ramp(l,A[0],B[0])
 const hip=mix(A[2],B[2],k),tilt=mix(atan2(A[3]-A[1],A[4]-A[2]),atan2(B[3]-B[1],B[4]-B[2]),k)
 // GRAP carryY + arc (up to .70), flush chest gap + position off.
 const gap=back?.30:inv?.44:m===2?.36:m===5?.42:.38
 let reach=mix(.54,gap,e),side=0,y=hip,x=0,z=0,yaw=rear?0:PI,fold=.20*e
 if(inv){
  // Head clears the shoulder on the way up. Preserve inversion through
  // delivery: unwrap to -3π/2, not back through standing to +π/2.
  x=-tilt*entry;side=.29*ramp(l,0,.39)*(1-a)
  y+=.70*ramp(l,0,.55);yaw=mix(yaw,PI,entry)
  if(m===11)y+=.74*(1-e)
  if(m===3){reach+=.42*a;y=mix(y,1.03,a)}
  else{x=mix(x,1.54-2*PI,a);reach-=1.96*a;y=mix(y,.24,a)+.16*wave}
  fold=.15*(1-e)
 }else if(m===2){
  // BACK_SUPLEX (waist reach, gable, arch) or GUTWRENCH_SUPLEX.
  const cl=back?.5:.35,up=.22+cos(cl*1.65)*.48
  y=mix(y+up*ramp(l,.45,1),.24,a)+(.38+.28*cl)*wave
  reach-=((back?1.38:1.60)+.48)*a
  x=back?mix(-tilt,1.54,a):mix(-tilt,-2*PI+1.54,a)
  if(!back){x-=1.16*ramp(l,.45,1)*(1-a);side=.28*wave}
  fold=back?ramp(l,.45,1)*.94:.46*e
 }else if(m===1||m===5){
  // Across the chest belly up, then through the knee / driven down.
  const lift=ramp(l,0,keys[1][0]),knee=m===5
  yaw+=(rear?-1:1)*PI*.5*lift;x=1.54*lift
  const top=knee?hip:hip+.30*e
  y=knee?mix(mix(top,.63,ramp(d,0,.56)),.24,ramp(d,.68,1)):mix(top,.24,a)
  reach+=.50*a;fold=.39*lift
 }else{
  // No named slave poses for neck/rope/short arm in the supplied catalog.
  // Use drop and thrust delivery profiles with position-specific contacts.
  const rope=m===12,dir=m===13?-1:1
  y=mix(mix(.92,drag?1.02:1.10,e),.24,a)
  reach+=(drag?-.8:rope?.50:.28)*a
  side=dir*(drag?.96:rope?0:-.46)*a
  yaw+=dir*(rope?0:PI*.5)*a;x=(rope?-1.54:1.54)*a
  z=drag?dir*wave*.85:0;fold=.64*e
 }
 if(m!==3)fold*=1-a
 if(p===10||p===11||p===12||p===14){
  const start=1-ramp(l,0,.45)
  y=mix(y,p===10?.29:p===12?1.60:p===11?.96:.86,start)
  if(p===11)z+=PI*start
  if(p===14)x-=.26*start
 }
 return {reach,side,y,x,z,yaw,fold}
}
export function trace(f,t){
 const b=f.bout,c=t.bout,q=f.rotation.y,u=clamp(1-b.commit/b.wind,0,1)*(b.result>2?.26:1),v=pathAt(b,u),lerp=ramp(u*b.wind,0,.2)
 b.track=c.track=u;c.lift=clamp((v.y-.9)/1.12,0,1)
 if(!mat(b.place)){
  const R=10.6
  t.at.x=clamp(b.startX*(1-lerp)+(f.at.x-sin(q)*v.reach+cos(q)*v.side)*lerp,-R,R)
  t.at.z=clamp(b.startZ*(1-lerp)+(f.at.z-cos(q)*v.reach-sin(q)*v.side)*lerp,-R,R)
  const delta=q+v.yaw-b.baseAngle
  t.rotation.y=q+v.yaw-(1-lerp)*atan2(sin(delta),cos(delta))
 }
}
