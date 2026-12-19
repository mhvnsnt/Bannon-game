import {edge,clamp} from './rules.js'
export function deck(f){const p=f.at,b=f.bout,r=edge(p)
 if(b.room38)return 0
 let high=-5;if(r<1.71)for(const o of having("tear36"))if(o.tear36)high=(.049+.019*Math.max(0,1-Math.abs(b.speed-3.6)/3.6))*Math.min(1,(1.71-r)*6)
 for(const o of having('loot','at'))if(o.loot.kind===5&&(o.loot.mode===2||o.loot.mode===4)){const a=o.rotation.y,x=p.x-o.at.x,z=p.z-o.at.z;if(Math.abs(x*Math.cos(a)-z*Math.sin(a))<1.51&&Math.abs(x*Math.sin(a)+z*Math.cos(a))<.9)high=Math.max(high,o.at.y+(o.loot.mode===4?.188+Math.min(.067,b.speed*.012)+Math.abs(x*Math.cos(a)-z*Math.sin(a))*.29:.903))}
 if(high>-4)return high
 if(r<=5.5)return 0
 if(p.z<-6.7&&Math.abs(p.x)<3.1)return -.54
 if(!b.venue&&r>7.64&&r<=8.46)return -.24
 if(r>9&&!b.venue)return -1.30+(r-9)*.485
 for(const o of having('deskCard'))if(!o.deskCard.closed&&Math.abs(o.deskCard.x-p.x)<1.65&&Math.abs(o.deskCard.z-p.z)<.61)return -.39
 return -1.24
}
export function cross(f,out,roll=false){if(f.bout.room38)return;const b=f.bout,p=f.at,k=Math.abs(p.x)>Math.abs(p.z)?'x':'z';b.crossing=out?1:2;b.transit=.65;b.fromX=p.x;b.fromZ=p.z;b.toX=clamp(p.x,-4,4);b.toZ=clamp(p.z,-4,4);if(out){b.toX=p.x;b.toZ=p.z}b[k==='x'?'toX':'toZ']=Math.sign(p[k])*(out?6.65:3.95);b.guard=.55;b.lock=.66;b.vx=b.vz=0;b.apron=false;b.lowPass=roll}
export function transit(f,dt){const b=f.bout,p=f.at;b.lock=Math.max(0,b.lock-dt);b.guard=Math.max(0,b.guard-dt);b.transit=Math.max(0,b.transit-dt);let t=1-b.transit/.65;t=t*t*(3-2*t);p.x=b.fromX+(b.toX-b.fromX)*t;p.z=b.fromZ+(b.toZ-b.fromZ)*t;b.outside=edge(p)>5.5;b.count=0;b.floorY=-1.24*(b.crossing===1?t:1-t);p.y=b.floorY+1.1;f.rotation.y=Math.atan2(b.fromX-b.toX,b.fromZ-b.toZ);if(!b.transit){b.crossing=0;b.lock=0}}
