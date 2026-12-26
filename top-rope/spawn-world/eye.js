import {aim78} from './recovercam78.js'
import {show76} from './player76.js'
import {turnBack} from './wardrobe.js'
export const schema='bool';export const local=true
const tall104=canvas.width<canvas.height
spawn({eye:true,camera:tall104?1.13:.70,at:[1,0,tall104?3.05:3.15,tall104?10.6:7.95],rotation:[tall104?-.18:-.278,0,0]})
let shake=0
export function punch(v){if(!me?.reduceMotion)shake=v}
export function step(e,dt){
 if(e.inspect63===true)return
 if(me&&show76.on){
  const a=show76.t%16,wide=canvas.width>canvas.height
  if(!wide){const ratio=canvas.width/Math.max(1,canvas.height);e.rotation=[-.18,0,0];e.camera=1.13;const z=1.1+3.34/(ratio*Math.tan(.565));e.at=[1,0,1.01+z*Math.tan(.18),z];return}
  if(show76.general){e.at.x=1.56-.17*a;e.at.y=2.01;e.at.z=4.13;e.rotation=[-.195,Math.atan2(e.at.x,4.66),0];e.camera=wide?.79:1.31}
  else if(a<2.25){e.at.x=-1.7+.7*a;e.at.y=2.08;e.at.z=5.5;e.rotation=[-.173,Math.atan2(e.at.x,5.5),0];e.camera=wide?.67:1.23}
  else if(a<8.2){e.at.x=1.45-.33*(a-2.25);e.at.y=1.46;e.at.z=2.46;e.rotation=[-.075,Math.atan2(e.at.x,2.54),0];e.camera=wide?.51:.81}
  else if(a<11.6){let x=a<9.9?-1.93:1.93;e.at.x=x*.77;e.at.z=1.86;e.at.y=1.46;e.rotation=[-.08,Math.atan2(e.at.x-x,1.86),0];e.camera=wide?.53:.89}
  else {e.at.x=0;e.at.z=5.48;e.at.y=2.25;e.rotation=[-.215,0,0];e.camera=wide?.755:1.23}
  aim78(e,dt);e.onAir76=true;return
 }
 if(e.onAir76){e.onAir76=false;e.at.x=0;e.at.y=2.73;e.at.z=6;e.rotation=[-.282,0,0];e.dolly=.94}

 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.pilot.corner.clean&&f.bout.ready&&!f.bout.action&&!f.bout.room38&&Math.hypot(f.at.x,f.at.z)<1.65)for(const o of having('tear36'))if(o.tear36===2){e.at.x=f.at.x;e.at.y=.38;e.at.z=f.at.z+1.34;e.rotation=[-.14,0,0];e.camera=.49;e.previewing=true;return}
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.pilot.corner.clean&&f.bout.ready&&!f.bout.action&&!f.bout.room38)for(const o of having('loot','at'))if(o.loot.mode===4&&o.loot.kind===5&&Math.hypot(o.at.x-f.at.x,o.at.z-f.at.z)<2){e.at.x=f.at.x;e.at.y=.83;e.at.z=f.at.z+2.15;e.rotation=[-.13,0,0];e.camera=.62;e.previewing=true;return}
 for(const f of having('bout'))if(f.bout.pilot?.player===me&&f.bout.room38&&f.bout.room38!==4){e.at.x=200+40*f.bout.room38+f.at.x*.42;e.at.y=3.55;e.at.z=9.2+f.at.z*.36;e.rotation=[-.29,0,0];e.camera=.83;return}
 for(const q of having('bout','at'))if(q.bout.active&&(q.bout.action===13&&q.bout.perch37||q.bout.action===14&&q.bout.heightAt>4)){let y=q.at.y;e.at.x=5;e.at.y=y+2;e.at.z=q.at.z+7;e.rotation=[-.25,.62,0];e.camera=.78;return}
 for(const t of having('corner'))if([...having('bout')].some(v=>v.bout.active&&v.bout.room38===4)){let x=0,z=0,w=0;for(const f of having("bout"))if(f.bout.active){x+=f.at.x;z+=f.at.z;w++}e.at.x=130+x/Math.max(w,1);e.at.z=8.6+z/Math.max(w,1);e.at.y=3.1;e.rotation=[-.23,0,0];e.camera=.78;e.previewing=true;return}
 for(const p of having("corner"))if(p.player===me&&p.corner.panel===9){e.at.x=p.corner.gallery?0:-.75;e.at.z=3.2;e.at.y=4.2;e.rotation=[0,0,0];e.camera=.52;e.previewing=true;return}
 for(const f of having('bout','at'))if(f.bout.team&&f.bout.pilot?.player===me&&!f.bout.ready&&!f.bout.pilot.corner.editing&&f.bout.pilot.corner.clean){e.at.x=-2.7;e.at.y=1.65;e.at.z=1.1;e.rotation=[-.16,Math.PI-.12,0];e.camera=.73;e.previewing=true;return}
 for(const p of having('promotion'))if(p.player===me&&p.promotion.job===2){for(const f of having('bout'))if(f.bout.pilot?.player===me&&!f.bout.ready&&!f.bout.pilot.corner.editing&&!f.bout.pilot.corner.parade){e.at.x=0;e.at.y=2.25;e.at.z=5.7;e.rotation=[-.09,0,0];e.camera=.76;e.previewing=true;return}}
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.pilot.corner.clean&&!f.bout.ready&&!f.bout.pilot.corner.lens&&!f.bout.pilot.corner.parade){
  const a=f.rotation.y+Math.PI+.35;e.at.x=f.at.x+Math.sin(a)*2.55;e.at.z=f.at.z+Math.cos(a)*2.55;e.at.y=1.42;e.rotation=[-.052,a,0];e.camera=.65;e.previewing=true;return
 }
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.pilot.corner.editing){
  if(f.bout.pilot.corner.duet){e.at.x=f.at.x-.82;e.at.z=f.at.z+4.15;e.at.y=1.63;e.rotation=[-.13,0,0];e.camera=.78;e.previewing=true;return}
  const a=f.rotation.y+(turnBack?0:Math.PI),wide=canvas.width>canvas.height
  e.at.x=f.at.x+Math.sin(a)*3.15;e.at.z=f.at.z+Math.cos(a)*3.15;e.at.y=1.07
  e.rotation=[wide?-.025:-.32,a+(wide?(pointer.touch?.30:.195):0),0];e.camera=wide?.71:1.38;e.previewing=true;return
 }
 if(e.previewing){e.previewing=false;e.rotation.y=0;e.at.x=0;e.at.z=14.4;e.at.y=10.4}
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.pilot.corner.parade&&!f.bout.ready){
  const t=f.bout.pilot.corner.parade,a=Math.min(1,(6-t)/4),s=f.bout.slot%2?1:-1
  e.at.x=f.at.x+s*.6*(1-a);e.at.z=f.at.z-7.8*(1-a)+3.66;e.at.y=1.79-Math.min(1,Math.max(0,(.4-a)*6))*1.24
  e.rotation=[-.21,0,0];e.camera=.72;e.previewing=true;return
 }
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.passMove&&f.bout.pilot.corner.clean){
  const q=f.rotation.y-1.1;e.at.x=f.at.x+Math.sin(q)*4.6;e.at.z=f.at.z+Math.cos(q)*4.6;e.at.y=f.bout.floorY+1.52;e.rotation=[f.bout.passMove===2?-.014:-.18,q,0];e.camera=.79;return
 }
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.action===14&&f.bout.fin&&f.bout.pilot.corner.clean){
  const a=f.rotation.y+1.33;e.at.x=f.at.x+Math.sin(a)*4;e.at.z=f.at.z+Math.cos(a)*4;e.at.y=f.at.y+.95;e.rotation=[-.19,a,0];e.camera=.78;e.previewing=true;return
 }
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.action===7&&f.bout.pilot.corner.clean){
  const a=f.rotation.y+.82;e.at.x=f.at.x+Math.sin(a)*3;e.at.z=f.at.z+Math.cos(a)*3;e.at.y=f.at.y+2.15;e.rotation=[-.57,a,0];e.camera=.76;e.previewing=true;return
 }
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.action===3&&f.bout.pilot.corner.clean){const a=f.rotation.y-1.35;e.at.x=f.at.x+Math.sin(a)*4.8;e.at.z=f.at.z+Math.cos(a)*4.8;e.at.y=f.at.y+.99;e.rotation=[-.115,a,0];e.camera=.77;e.previewing=true;return}
 for(const f of having('bout','at'))if(f.bout.pilot?.player===me&&f.bout.action===13&&f.bout.pilot.corner.clean){const a=Math.atan2(f.at.x,f.at.z)+Math.PI+.55;e.at.x=f.at.x+Math.sin(a)*4.2;e.at.z=f.at.z+Math.cos(a)*4.2;e.at.y=3.24;e.rotation=[-.28,a,0];e.camera=.78;e.previewing=true;return}
 let action=false,lock=false,peak=false,mx=0,mz=0,total=0
 let near=-1e4,far=1e4,left=1e4,right=-1e4
 for(const f of having('bout','at'))if(f.bout.active&&!f.bout.out){total++;mx+=f.at.x;mz+=f.at.z
 if(f.bout.ready)action=true
 if([3,5,7,15].includes(f.bout.action))lock=true
 if(f.bout.air||f.bout.height||f.bout.roof||f.bout.ascend||f.bout.winner)peak=true
 left=Math.min(left,f.at.x);right=Math.max(right,f.at.x);near=Math.max(near,f.at.z);far=Math.min(far,f.at.z)}
 if(!total)return
 const aspect=canvas.width/canvas.height, w=Math.max(6.8,(right-left)*.5+1.9),fov=Math.max(.74,2*Math.atan(w/14.3/aspect)), ease=1-Math.exp(-dt*4)
 shake*=Math.exp(-dt*13)
 // Track shared action rather than cutting to every hit. Widen early for launches.
 
 const span=Math.max(right-left,near-far)
 // Hard camera: keep both heads, the mat contact and the receiving wrestler inside the frame.
 const two=total===2&&!peak&&aspect>1.16
 const target=two?Math.max(0,Math.min(action?(lock?1:.96):.87,1-Math.max(0,span-2.65)*.12)):0
 e.dolly=(e.dolly||0)+(target-(e.dolly||0))*(1-Math.exp(-dt*(peak?7:2.3)))
 const k=e.dolly
 const z=(near+far)*.28, dx=shake*Math.sin(time.now*135)
 e.at.x+=((left+right)*.24*(1-k)+mx/Math.max(1,total)*k-e.at.x)*ease+dx
 e.at.z+=(14.4-8.94*k+z*(1-k)+mz/Math.max(1,total)*k+Math.max(0,near-far-7)*.72-e.at.z)*ease
 e.at.y+=(10.4-7.92*k+Math.max(0,near-far-7)*.52-e.at.y)*ease
 e.rotation.x=-Math.atan2(e.at.y-.94,Math.max(1.7,e.at.z-(z*(1-k)+mz/Math.max(1,total)*k)))+dx*.012;e.camera=fov-.055*k
 for(const t of having('corner'))if(t.player===me){const c=t.corner;let mode=c.lens;if(mode===6)mode=peak?5:lock?4:1
 if(mode>=7&&total){const [x,y,z]=[[0,2,-3],[-2,1.5,2],[0,1,-4.5],[0,1.65,-5.75],[0,1.65,-4.5],[0,1.65,5.75],[0,1.65,4.5],[-1.75,1.65,4.5],[0,1.65,5.75],[-4,1.65,15],[0,2,3]][mode-7];e.at.x=mx/total+x;e.at.z=mz/total+z;e.at.y=y;e.rotation=[-Math.atan2(y-1,Math.hypot(x,z)),Math.atan2(x,z),0];e.camera=.88;return}
 if(mode&&total){const yaw=mode===5?.41*Math.sin(time.now*.21):mode===4?.46:0,span=Math.max(right-left,near-far),range=[0,5,16,8.3,4.6,10][mode]+(mode===3?0:Math.max(0,span-3)*.92),up=[0,2.45,14,3.5,1.38,10][mode]+(peak?1:0),tx=mode===3?0:mx/total,tz=mode===3?0:mz/total,blend=1-Math.exp(-dt*[15,7,32][c.pan]);e.at.x+=(tx+Math.sin(yaw)*range-e.at.x)*blend;e.at.z+=(tz+Math.cos(yaw)*range-e.at.z)*blend;e.at.y+=(up-e.at.y)*blend;e.rotation=[-Math.atan2(e.at.y-(peak?1.55:.92),Math.hypot(e.at.x-tx,e.at.z-tz)),Math.atan2(e.at.x-tx,e.at.z-tz),0]}
 else e.rotation.y=0;e.camera/=[1,1.15,1.3,.85][c.zoom]}

}
