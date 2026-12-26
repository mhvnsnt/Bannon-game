import {show76} from './player76.js'
import {sound} from 'lib/sound'
export const schema='bool'
export const local=true
let back=0,t=0, belt, lamp, broken=false, bits=[]
const gold=[.86,.167,85]
function make(x,y,z,s,life,stuff){return spawn({arrival:true,passable:true,ends:time.now+life,at:[1,x,y,z],rotation:[0,0,0],size:[s,s,s],color:gold,...stuff})}
export function step(dt){
 if(t>14)return
 if(show76.on){for(const m of having("arrival"))destroy(m);t=15;return}
 for(const f of having('bout'))if(f.bout.active&&(f.bout.ready||f.bout.pilot?.corner.editing||f.bout.pilot?.corner.clean||f.bout.pilot?.corner.parade)){
  for(const m of having('arrival'))destroy(m)
  t=15;return
 }
 t+=dt
 if(t>2.65&&!belt){
  sound('cdn/sfx-metallic-swoosh-with-a-stadium-crowd-swelling.mp3',undefined,{gain:.48})
  belt=make(0,0,-6,1.18,4,{champ:true,plate:0})
  lamp=make(0,4,-3,1,4,{'light/lamp':{intensity:0,range:14}})
 }
 if(!belt)return
 for(const f of having("bout"))if(f.bout.ready&&!f.bout.out&&!f.bout.winner){back=Math.min(1,back+dt*3);break}
 if(!broken){
  if(!belt.at||!lamp.at){t=15;return}
  const a=Math.min(1,(t-2.65)/2.65),u=1-(1-a)**3
  belt.at.y=-4+8*u+.48*Math.sin(a*3.14);belt.at.z=-6+5*a-6*back;belt.at.y+=1.6*back
  belt.rotation.y=(1-u)*5;belt.rotation.z=.23*(1-u);belt.rotation.x=-.22
  lamp.at.z=belt.at.z+3;lamp['light/lamp'].intensity=75*a*a
  if(a<1)return
  broken=true;destroy(belt)
  sound('cdn/sfx-explosive-bass-boom-and-cascade-of-shattering-gold-metal-tinkles.mp3',undefined,{gain:.58})
  for(let i=0;i<185;i++){
   const x=(Math.random()-.5)*13,y=(Math.random()-.5)*(5-.4*Math.abs(x)),s=.45+Math.random()*1.1
   const b=make(x,4+y+1.6*back,-1-6*back,s,6+Math.random()*2,{shard:true,color:i%4===0?[.65,.13,197]:gold})
   bits.push({b,x,y,s,speed:3+Math.random()*8,spin:Math.random()*10-5})
  }
 }
 const d=t-5.3
 if(d<1&&lamp.at)lamp['light/lamp'].intensity=440*(1-d)**4
 if(d>5.8)return
 for(const p of bits){
  const b=p.b;if(!b.at||!b.size)continue;const z=-1-6*back+p.speed*d, x=p.x*(1+.48*d)+Math.sin(d*2)*p.spin*.31
  b.at.x=x;b.at.z=z;b.at.y=Math.max(Math.abs(x)<5.5&&z<5.5?.04:-1.2,4+1.6*back+p.y+(p.y+3.3)*d-2.4*d*d)
  b.rotation.x=d*p.spin;b.rotation.z=p.y+d*3;b.rotation.y=p.x+d*2
  const s=p.s*Math.max(.01,1-d*.25);b.size.x=s;b.size.y=s;b.size.z=s
 }
}
