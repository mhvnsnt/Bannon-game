// KinematicCore PD torque, fixed substeps for variable device delta. Unlocked reactions only.
export function settleJoint(d,b,j,next,last,dt){
 const motors=d.motors||(d.motors={}),vel=motors[j]||(motors[j]=[0,0,0])
 if(!last||b.link>=0||b.clip||![6,8,20].includes(b.action)||b.air||b.action===8&&b.down<b.riseSpan){vel.fill(0);return}
 const kp=(b.action===8&&b.hp>0?4:1)*280*Math.max(.15,b.gas/100),span=Math.min(dt,.07),n=Math.max(1,Math.ceil(span*120)),h=span/n
 for(let i=0;i<3;i++){
  let x=last[i];const goal=next[i]
  for(let s=0;s<n;s++){const diff=Math.atan2(Math.sin(goal-x),Math.cos(goal-x));vel[i]+=(kp*diff-24*vel[i])*h;x+=vel[i]*h}
  next[i]=x
 }
}
