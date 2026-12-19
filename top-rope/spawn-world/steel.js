import {edge,dist,clamp} from './rules.js'
// 1 cage, 2 ladder, 3 roof. Shared proxies stay in the same arena.
export function dress(b,place){
 for(const o of having('gridiron'))destroy(o)
 for(const o of having('titleLine'))destroy(o)
 if(b.stip===2){
  for(const [x,z] of [[0,.28],[-1.45,-1.25]])place(4,x,z,false,2).props=11
  spawn({titleLine:true,champ:true,plate:0,size:[.142,.142,.142],at:[1,0,4.16,0],passable:true})
 }else if(b.stip)spawn({gridiron:b.stip,size:[1,1,1],at:[1,0,0,0],passable:true})
}
function foe(f,list){let t=null
 for(const o of list)if(o!==f&&o.bout.active&&!o.bout.out&&o.bout.ascend&&(!t||dist(o,f)<dist(t,f)))t=o
 return t
}
function ladder(f){let t=null
 for(const o of having('loot','at'))if(o.loot.kind===4&&o.loot.mode===2&&!o.loot.outside&&Math.hypot(o.at.x,o.at.z)<1.6&&(!t||dist(o,f)<dist(t,f)))t=o
 return t
}
export function steelCPU(f,list){const b=f.bout
 if(b.ascend)return [0,0,b.ascent>=1?17:0]
 if(b.action||b.outside)return null
 const rival=foe(f,list),t=list[0],c=t.bout
 if(rival&&rival.bout.roof===b.roof)return [rival.at.x-f.at.x,rival.at.z-f.at.z,dist(f,rival)<2?17:0]
 if(b.stip===2){
  if(b.item)return [0,0,11]
  const l=ladder(f)
  if(!l)return [0,0,17]
  if(c.action===8||dist(t,f)>2.5||b.timer<-.8||!c.ready)return [l.at.x-f.at.x,l.at.z-f.at.z,dist(f,l)<1.42?17:0]
 }else if(b.stip===3?c.roof!==b.roof:b.hp<45&&c.action===8||c.action===8&&c.down>1.7){
  return edge(f.at)>3.65?[0,0,17]:[Math.sign(f.at.x)||1,0,0]
 }
 return null
}
export function steelAct(f,list,key,dt,act,fall,damage,signal,eliminate,place,drop,perch,x,z){
 const b=f.bout,p=f.at,lad=b.stip===2
 function spill(t){const a=t.bout
  if(a.rungs?.loot?.mode===2){a.rungs.loot.mode=0;a.rungs.props=4}
  damage(a,9+Math.floor(9*a.ascent),1,b.slot);a.ascend=false;a.rungs=null;fall(a,2,.56,.82);signal(a,14);a.vx=-Math.sin(t.rotation.y)*-3;a.vz=Math.cos(t.rotation.y)*3
 }
 if(!b.ascend){
  if(key!==17||b.action!==0||b.lock>0)return false
  const r=foe(f,list)
  if(r&&r.bout.roof===b.roof&&dist(f,r)<2.18&&r.bout.ascent<1.45){spill(r);act(b,4,.4);return true}
  if(lad){const l=ladder(f)
   if(!l){place(4,0,.28,false,2).props=11;signal(b,17);return true}
   if(dist(l,f)>1.65)return true
   b.rungs=l;b.wallDir=l.rotation.y+(Math.cos(l.rotation.y)*(p.z-l.at.z)+Math.sin(l.rotation.y)*(p.x-l.at.x)<0?Math.PI:0)
  }else{
   if(edge(p)<3.55)return true
   b.wallDir=Math.abs(p.x)>Math.abs(p.z)?Math.sign(p.x)*Math.PI/2:p.z>0?0:Math.PI
  }
  if(b.item)drop(f)
  act(b,13);b.apron=false;b.height=2;b.stepUp=0;b.ascend=true;b.ascent=0;b.vx=b.vz=b.railPull=0;signal(b,6);return true
 }
 if(b.action!==13){b.ascend=false;b.rungs=null;return false}
 if(lad&&b.rungs?.loot?.mode!==2){spill(f);return true}
 if(key===6&&b.ascent<=1){b.ascend=false;b.rungs=null;act(b,0,.21);return true}
 const a=b.wallDir,dx=Math.sin(a),dz=Math.cos(a)
 if(b.ascent<1){b.ascent=Math.min(1,b.ascent+dt*(lad?.81:.5)*(.8+.002*b.gas));b.gas=Math.max(0,b.gas-dt*6)}
 else if(b.stip===3){b.roof=!b.roof;b.ascend=false;act(b,0,.14);return true}
 else if([1,2,4,5].includes(key)&&b.ascent===1&&(key!==5||b.heat>=100)){b.ascend=false;b.rungs=null;perch(f,dt,key,x,z);return true}
 else if(lad){if(key===17)b.railPull=1;if(b.railPull)b.ascent+=dt*.76}
 else if(key===17||b.ascent>1)b.ascent+=dt*.68
 if(lad){const d=.96-.56*Math.min(b.ascent,1);p.x=b.rungs.at.x+d*dx;p.z=b.rungs.at.z+d*dz;f.rotation.y=a}
 else {const d=4.61+Math.max(0,b.ascent-1)*1.64;if(Math.abs(dx)>.5)p.x=dx*d;else p.z=dz*d;f.rotation.y=a+Math.PI}
 if(b.ascent>=2){
  b.ascend=false;b.claim=b.stip;b.outside=!lad;b.rungs=null
  if(lad)for(const o of having('titleLine'))destroy(o)
  for(const o of list)if(o!==f&&o.bout.active&&!o.bout.out)eliminate(o.bout)
  act(b,0);signal(b,13)
 }
 return true
}
export function railHeight(f){const b=f.bout,t=Math.min(1,b.ascent)
 if(b.ascend&&b.action===13)f.at.y=1.1+(b.stip===2?2.13*t:b.roof?3*(1-t):3*t-4.24*Math.max(0,b.ascent-1)**2)+.042*Math.sin(34*t)
 else if(b.roof)f.at.y+=3
}
// A sent body is arrested by steel, except when driven off the roof.
export function railImpact(f,fall,damage,signal,unlink){
 const b=f.bout,p=f.at,k=Math.abs(p.x)>Math.abs(p.z)?'x':'z',v=k==='x'?'vx':'vz',s=Math.sign(p[k]),sp=b[v]*s
 if(!b.roof&&b.action!==8&&b.action!==16&&b.action!==6)return false
 if(!b.roof&&b[k==='x'?s>0?'east':'west':s>0?'south':'north']===2)return false
 p[k]=s*4.53
 if(sp>2.4&&[6,8,16].includes(b.action)){
  const high=b.roof;b.roof=false;unlink(b);damage(b,high?31:11,1,b.last);fall(b,high?3:1.42,high?.79:.32,high?1.48:.29);signal(b,14);b[v]=-s*(high?3.75:2.85)
 }else if(sp>0)b[v]=0
 return true
}
