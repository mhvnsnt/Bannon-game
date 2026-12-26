import {limits127,thrown127} from "./joins126.js"
import {tier} from "./joins126.js"
import {bounce125} from "./live125.js"
import {lifts} from './lift123.js'
import {canvas52,deflect52} from './spring52.js'
import {book39,result39,record39} from './bracket39.js'
import {standalone} from "./chimera.js"
import {cast} from './cast.js'
import {cross,transit,deck} from './zones.js'
import {stageTour} from './promotion.js'
import {deskEdge,setShow} from './desk.js'
import {direct,observe,credit,reportFightResult} from './director.js'
import {momentum,knocked,matTick,headImpact,tauntPress,finishCard,record} from './evolution.js'
import {timing} from './paths.js'
import {cover,surprise,layOver,procedural,countTime,settleBack} from './covers.js'
import {reachBand,closure} from './reach.js'
import {masses,limit,wear,dist,clamp,edge,corner,kickout,limb,rope} from './rules.js'
import {site,mat,pads,cable,settle,family} from './positions.js'
import {duration as span,trace,pathAt} from './paths.js'
import {direction,tune,connect,target as strikePart} from './rhythm.js'
import {dress,steelCPU,steelAct,railHeight,railImpact} from './steel.js'
import {book,beat,ledger,showTick} from './show.js'
room.maxPlayers=4
const seats=[]
for(let i=0;i<4;i++)seats.push(spawn({matwork:{},wrestler:true,vinyl:0,bout:{slot:i},at:[1,0,-32,0],size:[1,1,1],rotation:[0,0,0],passable:true}))
const playing=f=>f.bout.active&&!f.bout.out
const ready=f=>playing(f)&&f.bout.ready
const speed=b=>Math.hypot(b.vx,b.vz)
const yaw=(f,t)=>Math.atan2(f.at.x-t.at.x,f.at.z-t.at.z)
function signal(b,n){b.cue=n;b.serial++}
function call(b,n,d=.82){b.call=n;b.callTime=d}
function cheer(n){for(const s of seats)if(playing(s))s.bout.hype=clamp(s.bout.hype+n,0,100)}
function score(b,n){b.heat=clamp(b.heat+momentum(b,n)*(1+b.hype*.0065),0,100)}
import {loadout} from './loadout.js'
import {library as motionTitles} from './reelIndex.js'
function act(b,a,d=0){b.pair102=0;b.setup61=false;if(a!==10)b.signature=false;b.passMove=0;b.place=b.path=b.grip=b.twirl=b.flip=b.switching=b.shiftDir=b.pivot=b.rising=b.clash=b.leverage=b.inputMove=b.track=b.neutral=b.boom=b.bend=b.yawLoad=b.release=b.heightAt=b.tug=b.result=b.strain=b.loaded=b.plane=0;b.groundHold=false;b.handed=false;b.alt=false;b.crane=false;b.cover=b.coverAge=b.reachLean=b.reachResult=0;b.autoFall=false;b.clip=b.partnerClip=b.phase=b.contact=0;b.card41=0;b.launch=0;b.spring=b.lowAim=false;b.action=a;b.hitting=0;b.air=0;b.elapsed=0;b.lock=d;b.hit=false;b.lift=0;b.move=0;b.height=0;b.power=false;b.fin=false;b.window=0;b.queue=0;b.commit=0;b.hold=0;b.bounce=0}
// Objects use shared rigid trajectories, then become loose, held, propped, or debris.
import {sides,wall,hasRope} from './ringside.js'
import {springs,relax,fling} from './tension.js'
const cords=[],backs=[]
for(const v of [Math.PI,0,-Math.PI/2,Math.PI/2])cords.push(spawn({at:[1,0,0,0],cord:0,tension:{},rotation:[0,v,0],passable:true,size:[1,1,1]}))
for(let i=0;i<2;i++)cords.push(spawn({at:[1,0,0,0],cord:1,tension:{},rotation:[0,0,0],passable:true,size:[1,1,1]}))
function form36(hex){for(const o of having('six36'))o.six36=hex;for(const f of seats)f.bout.hex36=hex
 for(let i=0;i<6;i++){const o=cords[i];o.rotation.y=hex?i*Math.PI/3:[Math.PI,0,-Math.PI/2,Math.PI/2,0,0][i];o.size=[hex?.57:1,1,hex?.98:1];o.cord=hex?0:i<4?seats[0].bout[sides[i]]:1}}
function vertex36(p){const a=Math.round(Math.atan2(p.z,p.x)*3/Math.PI)*Math.PI/3;return [5.17*Math.cos(a),5.17*Math.sin(a)]}
function hexContact(f){let b=f.bout,p=f.at;for(let i=0;i<6;i++){const x=Math.sin(i*Math.PI/3),z=Math.cos(i*Math.PI/3),q=x*p.x+z*p.z-4.47;if(q<=0)continue;p.x-=q*x;p.z-=q*z;const speed=b.vx*x+b.vz*z;if(speed<=0)continue;let chain=cords[i].tension;chain.awake=1.8;let j=Math.round(clamp(8+(p.x*z-p.z*x)*2.9,1,15));for(let n=0;n<3;n++)chain.speed[n*17+j]=Math.min(6,speed);let impulse=speed*(speed>3?1.91:1);b.vx-=impulse*x;b.vz-=impulse*z;if(b.action===16){act(b,0);b.bounce=.64;signal(b,6)}}}
const stairs=[[-4.48,6.25,0],[4.48,-6.25,Math.PI]]
for(const [x,z,y] of stairs)spawn({at:[1,x,-1.24,z],props:8,size:[1,1,1],rotation:[0,y,0],passable:true})
for(let i=0;i<4;i++)backs.push(spawn({at:[1,0,-32,0],props:14,size:[1,1,1],rotation:[0,0,0],passable:true}))
function place(k,x,z,out=false,mode=0){
 return spawn({loot:{kind:k,mode,outside:out},props:k,at:[1,x,out?-1.214:.037,z],passable:true,rotation:[0,0,0],size:[1,1,1]})
}
function setRing(){
 const a=seats[0].bout
 for(let i=0;i<4;i++){const k=sides[i];cords[i].cord=a[k];

 for(const ember of having('ember35'))if(ember.ember35===i)destroy(ember)
 if(a[k]===5)for(let j=-3;j<=3;j++)spawn({ember35:i,at:[1,i<2?j*1.28:i===2?-5:5,1.13,i>=2?j*1.28:i===0?-5:5],passable:true,'fx/emit':{fire:.5,smoke:.035,out:.47}});
 for(const s of seats)s.bout[k]=a[k]}
}
function board(k,active){
 for(const o of having('loot'))if(o.loot.kind===k){if(!active)destroy(o);return}
 if(active)place(k,k===6?-2.08:2.08,k===6?-1.55:1.55,false,2)
}
function configure(){
 const a=seats[0].bout,c=a.pilot?.corner
 if(!c||a.voted===c.vote)return
 a.voted=c.vote
 if(seats.some(f=>playing(f)&&f.bout.ready))return
 const id=c.config
 if(id===8||id===9){const key=id===8?"freeRopes":"longCount",value=!a[key];for(const f of seats)f.bout[key]=value}
 if(id===1||id>=120&&id<=126){
  const next=id>=120?id-120:((a.stip?3+a.stip:a.mode)+1)%7
  if(a.stip===2)for(const o of having('loot'))if(o.loot.kind===4)destroy(o)
  for(const s of seats){s.bout.stip=Math.max(0,next-3);s.bout.mode=next===5?2:next>3?1:next}
  dress(a,place)
 }
 if(id>=2&&id<=5){const k=sides[id-2];a[k]=[1,2,4,0,5,6,0][a[k]]||0;setRing()}
 if(id===11&&c.preset35){const plan=[[5,5,5,5],[4,2,5,6],[1,1,1,1]][c.preset35-1];for(let i=0;i<4;i++)a[sides[i]]=plan[i];setRing()}
 if(id===6||id===7){const k=id===6?'wire':'spiked';a[k]=!a[k];board(id,a[k])}
 signal(a,17)
}
function fresh(){
 for(const f of seats){f.bout.room38=0;f.bout.carry38=0;f.bout.target38=null}
 for(const v of having('pane38'))destroy(v)
 for(const o of having("tear36"))o.tear36=0
 for(const o of having('bin35'))destroy(o)
 for(const f of seats){f.bout.format35=0;f.bout.seq35=0;f.bout.seek35=0;for(let i=0;i<4;i++)f.bout.wear35[i]=0}
 for(const s of having("props"))if(s.props===19)destroy(s);seats[0].bout.stash34=0
 relax(cords);for(const r of having("buckles")){r.buckles.open=0;for(let i=0;i<4;i++)r.buckles.wear[i]=0}
 for(const o of having('wreck'))destroy(o)
 for(const o of having('loot'))destroy(o)
 for(const o of backs)if(o?.at)o.at.y=-32
 const b=seats[0].bout
 for(const k of sides)if(b[k]===3)b[k]=2;else if(b[k]>=7)b[k]=[0,4,5,6][b[k]-7]
 setRing()
 dress(b,place)
 if(b.wire)place(6,-2.08,-1.55,false,2)
 if(b.spiked)place(7,2.08,1.55,false,2)
}
function spot(b,id,d=1.12){b.spot=id;b.spotTime=d}
function cut(b,n){if(!b.cut)spot(b,20);b.cut=Math.min(100,b.cut+n);b.blood++}
function chain(b,value,tag){
 if(!b||!b.active||b.out)return
 if(b.chainTime<=0){b.chain=0;b.bonus=0;b.links=0}
 if(tag===4&&b.links===4)return
 b.chain=Math.min(99,b.chain+1);b.links=tag;b.chainTime=5.5
 const gain=Math.round(value*(1+.25*Math.min(8,b.chain-1)));b.bonus=Math.min(65000,b.bonus+gain);b.points+=gain
 if(b.chain>1)score(b,Math.min(11,b.chain*1.7))
 if(tag!==4)b.rev=Math.min(100,b.rev+5.2+Math.max(0,b.hype-45)*.05)
}
function nearestGear(f){
 if(f.bout.roof)return null
 let item=null,d=1.95
 for(const o of having('loot','at')){
  const g=o.loot;if(g.mode!==0&&g.mode!==2||g.kind>7&&g.kind<15||g.outside!==f.bout.outside)continue
  const actual=dist(o,f);if(actual>=1.95||!f.bout.pilot&&g.stock108&&g.from>=0&&g.age<1.15)continue
  // Prebell rack wins the opening reach; afterwards pick the nearest loose prop.
  if(g.stock108&&(g.from===-1||g.from===0&&g.age<2.4)&&actual<1.95&&f.bout.slot===0)return o
  const r=actual
  if(r<d){d=r;item=o}
 }return item
}
function drop(f,set=false){
 const b=f.bout,o=b.gear;if(!o?.loot){b.item=0;b.gear=null;return}
 const g=o.loot,k=g.kind,p=o.at,a=f.rotation.y,d=set?1.58:.76
 g.tier=0;g.holder=-1;g.mode=set||k>5?2:0;g.outside=b.outside;g.from=b.slot;g.age=0
 const r=b.outside?7.42:k>=5?3.36:4.3
 p.x=clamp(f.at.x-Math.sin(a)*d,-r,r);p.z=clamp(f.at.z-Math.cos(a)*d,-r,r)
 if(b.outside&&edge(p)<6){const axis=Math.abs(f.at.x)>Math.abs(f.at.z)?'x':'z';p[axis]=Math.sign(f.at[axis])*6.22}
 o.rotation=[0,a,0];o.props=set?(k===1?10:k===4?11:k===5?12:k):k
 b.item=0;b.gear=null
}
function get(f,o){
 const b=f.bout,g=o.loot;g.x=0;g.z=0;g.bounce122=0;g.live125=false;g.strike=false;g.holder=b.slot;g.mode=1;o.props=g.kind;b.gear=o;b.item=g.kind
 b.lock=.17;signal(b,17);if(b.item<6)spot(b,12+b.item,.62)
}
function equip(f,key){
 const b=f.bout
 if(b.stuck){b.stuck=false;b.lock=.59;spot(b,9);signal(b,17);return}
 if(b.item){drop(f);spot(b,19);signal(b,17);return}
 const o=nearestGear(f)
 if(key===11&&o){get(f,o);return}
 if(b.outside&&key>=12&&key<=16){
  let count=0,oldest=null
  for(const obj of having('loot'))if(obj.loot.kind<6){count++;if(obj.loot.mode===0&&(!oldest||oldest.loot.age<obj.loot.age))oldest=obj}
  if(count>=20){if(oldest)destroy(oldest);else return}
  get(f,place(key-11,f.at.x,f.at.z,true));return
 }
}
function send(o,f,x,z,crowd=false){
 const g=o.loot,p=o.at;g.mode=3;g.t=0;g.life=crowd?1.32:.59;g.start=p.y;g.from=crowd?-1:f.bout.slot;g.holder=-1;g.strike=!crowd
 g.x=(x-p.x)/g.life;g.z=(z-p.z)/g.life
 if(!crowd){f.bout.item=0;f.bout.gear=null}
}
function throwProp(f,t){
 const b=f.bout,o=b.gear;if(!o?.loot)return
 const p=f.at,a=f.rotation.y,d=6.42
 let x=p.x-Math.sin(a)*d,z=p.z-Math.cos(a)*d
 if(t&&dist(t,f)<7){x=t.at.x;z=t.at.z}
 if(b.outside&&!t){const scale=2.9/edge(p);x=p.x*scale;z=p.z*scale}
 send(o,f,clamp(x,-7.45,7.45),clamp(z,-7.45,7.45));signal(b,4)
}
import {apply58} from "./physics58.js"
function tune38(o,c){apply58(o.loot,c.path58);let v=c.tune38,s=[1,.8,1.2][v[1]];o.size=[s*[1,1.32,.72][v[0]],s,s];o.loot.mass38=v[2];o.loot.hit38=v[3];o.loot.sound38=v[4]}
function itemHit(f,t,k,thrown,source=null){
 const a=f.bout,b=t.bout
 if(a.mode===0){a.dq=true;spot(a,11);eliminate(a);return}
 const gear108=(source||a.gear)?.loot;if(gear108){gear108.dents109++;if(k===1)gear108.bent=true}
 if([25,49].includes(gear108?.stock108)){const x=-Math.sin(f.rotation.y),z=-Math.cos(f.rotation.y);spawn({at:[1,f.at.x+x*.53,f.at.y+1.14,f.at.z+z*.53],color:[.96,.01,210],passable:true,'fx/emit':{mist:1.5,push:[x*3,.25,z*3],out:.42,lasts:.49},ends:time.now+.38});for(const o of near(t,2,'loot'))if(o.loot.burning){o.loot.burning=false;delete o['fx/emit']}}
 const n=(gear108?.stock108?Math.min(8,Math.round(gear108.kg58)):0)+(thrown?17:13)+([0,5,2,3,7,7,8,9][k]??7);f.rotation.y=yaw(f,t)
 const settings=(source||a.gear)?.loot;hurt(f,t,n*(thrown&&source?thrown127(dist(source,t),source,t):1)*[1,.5,2][settings?.hit38||0],k===2?2:0,thrown?7:6.3,thrown?.41:0,thrown?.48:0)
 if(!thrown&&a.gear&&gear108.dents109>=limits127[gear108.stock108]){drop(f);gear108.mode=4}
 if(k===18){cut(b,38);trace34(t,2);if(!thrown&&a.gear){let piece=a.gear;drop(f);piece.loot.mode=4;piece.loot.dents109=2}else if(source)source.loot.dents109=2}
 if(b.cut||Math.random()<.64)cut(b,30)
 beat(seats,a,6);spot(a,k<6?12+k:k+1);a.sound40=k===18?16:k===5?15:[14,5,2][settings?.sound38||0];a.count40++;signal(a,a.sound40);cheer(10);chain(a,180,2)
}
import {roomContact} from './limits39.js'
function cascade(fx,dt){let j=fx.pilot?.corner.trap39||0
 if(!fx.hex36&&j>4)j=0;let angle=(j-1)*Math.PI/3,x0=fx.hex36?4.68*Math.cos(angle):j%2?-4.28:4.28,z0=fx.hex36?4.68*Math.sin(angle):j<3?-4.28:4.28;let present=false;for(const o of having('cascade39')){if(!fx.ready&&(!j||o.cascade39!==1||Math.hypot(o.at.x-x0,o.at.z-z0)>.1)){destroy(o);continue}present=true;if(fx.room38||o.cascade39===4)continue
 if(o.cascade39===1){for(const f of seats)if(ready(f)&&dist(o,f)<1.32&&(f.bout.action===16||f.bout.action===8||Math.hypot(f.bout.vx,f.bout.vz)>3.5)){o.cascade39=2;fx.link39=f.bout.slot;fx.delay39=.14;damage(f.bout,6,1,f.bout.last);signal(f.bout,5);break}}
 else if((fx.delay39-=dt)<=0){const f=seats[fx.link39],b=f.bout;o.cascade39++;fx.delay39=.23;signal(b,14);damage(b,o.cascade39===3?7:12,1,b.last);if(o.cascade39===3){unlink(b);fall(b,2,.28,.32);b.vx=-Math.sign(o.at.x)*2;b.vz=-Math.sign(o.at.z)*2}else{b.glass++;cheer(15)}}}
 if(j&&!present){let x=x0,z=z0;spawn({cascade39:1,at:[1,x,0,z],rotation:[0,Math.atan2(x,z),0],size:[1,1,1],passable:true})}}
function spot37(b,k){const c=b.pilot?.corner;if(!c)return;record39(c,k);if(c.tape37===[0,1,3,2][k])c.trophies37|=1<<c.tape37;const host=seats[0].bout;if(host.hype<30)return;for(let i=0;i<3;i++)if(!(host.bonus37&(1<<i))&&c.calls37[i]===k){host.bonus37|=1<<i;score(b,12);cheer(8);break}}
function handles(f,key){if(f.bout.room38)return false;
 const b=f.bout
 if(key>=11){equip(f,key);return true}
 if(!b.item)return false
 if(key===4&&!b.outside&&edge(f.at)>3.68&&b.gear?.loot){const o=b.gear,k=b.item,p=f.at,g=o.loot,corner37=Math.min(Math.abs(p.x),Math.abs(p.z))>3.65;drop(f);g.mode=5;g.socket37=corner37?2:1;o.at.x=Math.abs(p.x)>3.65?Math.sign(p.x)*4.65:p.x;o.at.z=Math.abs(p.z)>3.65?Math.sign(p.z)*4.65:p.z;o.at.y=1.05;o.rotation=[1.44,corner37?Math.atan2(p.x,p.z):Math.abs(p.x)>3.65?1.57:0,0];signal(b,17);return true}
 if(key===4){drop(f,true);b.lock=.23;signal(b,17);spot(b,18);return true}
 if(key===1||key===2){
  if(b.mode===0){drop(f);b.dq=true;spot(b,11);eliminate(b);return true}
  if(b.gas<12){signal(b,12);return true}
  act(b,key===1?1:2,key===1?.59:.74);b.hitting=key;b.target=-1;b.wind=(key===1?.245:.34)*[1,.83,1.21][b.gear?.loot?.mass38||0];b.gas=Math.max(0,b.gas-[12,8,17][b.gear?.loot?.mass38||0]);b.boost=0;signal(b,10);return true
 }
 if(key===3||key===5)drop(f)
 return false
}

function stockKit(b){const c=b.pilot?.corner;if(!c||b.ready||b.stash34===c.kit34+1)return
 const stock34=c.kit34;b.stash34=stock34+1
 for(const o of having('loot'))if(o.loot.reserved34)destroy(o)
 if(b.base34?.props)destroy(b.base34)
 if(!stock34)return
 if(stock34>=7){for(let j=0;j<6;j++){const pyramid=stock34===7,row=pyramid?j<3?0:j<5?1:2:Math.floor(j/2),col=pyramid?j<3?j-1:j<5?j-3.5:0:j%2-.5;const piece=place(5,-6.72,col*2.72,true,2);piece.rotation.y=Math.PI/2;piece.props=12;piece.loot.reserved34=true;piece.loot.tier=row}return}
 const k=stock34>=5?5:14+stock34,x=-6.75,z=-2.6,o=place(k,x,z,true,2);o.loot.reserved34=true
 if(k===17){o.loot.tier=1;b.base34=spawn({at:[1,x,-1.21,z],size:[1,1,1],rotation:[0,0,0],props:19,passable:true})}
 if(k===5){o.props=12;if(stock34===5){const top=place(5,x,z,true,2);top.loot.reserved34=true;top.loot.tier=1;top.props=12}else{o.loot.burning=true;o['fx/emit']={fire:.6,smoke:.12}}}
}
import {kinds,source} from './catalog108.js'
function propsTick(dt){
 const first108=seats[0],pilot108=first108.bout.pilot?.corner
 if(pilot108&&!first108.bout.ready){let pick=pilot108.rack108,stock=[...having('loot')].find(o=>o.loot.stock108);if(stock&&stock.loot.stock108!==pick){destroy(stock);stock=null}if(!stock&&pick){const o=place(kinds[pick],first108.at.x,first108.at.z+.78,false,0);o.loot.stock108=pick;o.loot.kg58=({1:4.08,3:20,4:10,5:10,6:10,7:5,8:10,9:10,10:10,11:10,24:10})[pick]??[0,3.5,0,0,4,2,3,1.1,.5,.5,1.5,8,0,1.4,1,0,2.2,3.5,0,1.2,1.5,6,.5,0,10][pick]??0}}

 const pad52=[...having('spring52')][0]?.spring52
 const host=seats[0].bout
 host.gift-=dt
 if(host.ready&&host.hype>58&&host.gift<=0){
  host.gift=4+Math.random()*3
  if(Math.random()<.77){
   const x=Math.random()<.5?-10:10,z=Math.random()*8-4,o=place(1+Math.floor(Math.random()*4),x,z)
   o.at.y=2.24;send(o,null,(Math.random()-.5)*6,(Math.random()-.5)*6,true);spot(host,10);signal(host,18);host.gift=11
  }
 }
 for(const f of seats){
  const b=f.bout,back=backs[b.slot]
  if(!playing(f)){if(back?.at)back.at.y=-32;continue}
  b.available=!!nearestGear(f);if(!back?.at)continue
  if(b.stuck){const a=f.rotation.y;back.at.x=f.at.x+Math.sin(a)*.31;back.at.z=f.at.z+Math.cos(a)*.31;back.at.y=f.at.y+.15;back.rotation=[f.rotation.x,a,0]}
  else back.at.y=-32
 }
 for(const o of having('loot','at')){
  const g=o.loot,p=o.at,r=o.rotation,k=g.kind;g.age+=dt
  // Roll movable loose props away from a grounded body. Leave set furniture in place.
  if((g.mode===0||g.mode===2&&k===3)&&!g.tier&&k<=5)for(const f of seats){const b=f.bout;if(!ready(f)||b.action!==8||g.outside!==b.outside||b.room38)continue
   const reach=k===3?1.62:1.48,d=dist(f,o);if(d>=reach)continue
   const angle=Math.atan2(p.z-f.at.z,p.x-f.at.x),bound=g.outside?10.25:4.35
   for(const offset of [0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4,Math.PI]){const x=f.at.x+reach*Math.cos(angle+offset),z=f.at.z+reach*Math.sin(angle+offset),e=Math.max(Math.abs(x),Math.abs(z));if(e>bound||g.outside&&e<6.1)continue;p.x=x;p.z=z;break}
  }
  if(g.mode===5){for(const f of seats)if(ready(f)&&!f.bout.outside&&dist(f,o)<1.13&&([16,8,6,20,18].includes(f.bout.action)||Math.hypot(f.bout.vx,f.bout.vz)>3.6)&&g.age>.22){const b=f.bout;damage(b,g.socket37===2?14:8,1,g.from);signal(b,14);cheer(9);if(g.socket37===2){trace34(f,2);for(const v of having('loot','at'))if(v!==o&&v.loot.mode===5&&dist(v,o)<3){v.loot.mode=0;v.rotation=[0,0,0];v.at.y=.03;damage(b,5,1,g.from)}}g.dents109++;if(k===1)g.bent=true;g.mode=k===5?4:0;o.props=k===5?13:k;o.rotation=[0,0,0];p.y=.04;g.socket37=0;break}continue}
  if(g.mode===4)continue
  if(k===16&&(g.mode===0||g.mode===2)){
   for(const f of seats)if(ready(f)&&f.bout.outside===g.outside&&dist(f,o)<1.23){const b=f.bout;if(b.action===16&&g.age>.7){damage(b,11,1,b.last);fall(b,1.55,.3,.23);signal(b,5);g.age=0}if(Math.hypot(b.vx,b.vz)>1){g.x=b.vx*.83;g.z=b.vz*.83}}
   p.x=clamp(p.x+dt*g.x,-7.5,7.5);p.z=clamp(p.z+dt*g.z,-7.5,7.5);if(g.outside&&edge(p)<6.15)p[Math.abs(p.x)>Math.abs(p.z)?'x':'z']*=6.15/Math.max(.01,edge(p));g.x*=Math.exp(-1.6*dt);g.z*=Math.exp(-1.6*dt)
  }
  if(g.mode===1){
   const f=seats[g.holder];if(!f||f.bout.gear!==o){g.mode=0;g.holder=-1;continue}const b=f.bout,a=f.rotation.y
   if(!playing(f)||[5,6,8,17,18].includes(b.action)){drop(f);continue}
   const stroke=b.hitting?Math.sin(Math.min(1,b.elapsed/(b.wind*1.85))*Math.PI):0
   const side=.69-stroke*.58,reach=.52+stroke*.59
   p.x=f.at.x+Math.cos(a)*side-Math.sin(a)*reach;p.z=f.at.z-Math.sin(a)*side-Math.cos(a)*reach
   p.y=f.at.y+(k===3?-.36:k>=5?.16:-.09)+stroke*.27
   r.y=a;r.z=k>=5?1.24:.15+stroke*.2;r.x=k>=5?.4:-.2-stroke*1.36;continue
  }
  if(g.mode===3){
   g.t=Math.min(g.life,g.t+dt);p.x+=g.x*dt;p.z+=g.z*dt
   const u=g.t/g.life,out=edge(p)>5.28
   p.y=g.start*(1-u)+u*(out?-1.13:.12)+4*u*(1-u)*(g.from<0?3:1.24);const spin119=g.stock108?pack.angular/Math.hypot(10,7):1;r.x+=dt*10*spin119;r.y+=dt*7*spin119
   if(g.strike&&u>.23){for(const t of seats){
    if(!ready(t)||t.bout.slot===g.from||t.bout.guard>0||dist(o,t)>1.22||!thrown127(dist(o,t),o,t)||Math.abs(t.at.y-p.y)>1.34)continue
    const from=seats[g.from];if(playing(from)){const old=from.rotation.y;itemHit(from,t,k,true,o);from.rotation.y=old}g.strike=false;g.x*=.13;g.z*=.13;g.t=g.life;break
   }}
   if(g.t>=g.life){g.mode=(k===18&&g.dents109>=2||g.dents109>=limits127[g.stock108])?4:k>5?2:0;g.outside=out;g.age=0;g.bounce122=g.stock108?(g.from<0?3:g.strike?2:1):0;g.live125=false;g.rise125=0;g.speed125=-[0,3,5,7][g.bounce122];g.x=0;g.z=0;r.x=0;signal(seats[g.from<0?0:g.from].bout,17)}
   continue
  }
  
  if(g.mode===0&&k<5&&!g.tier){for(const f of seats){const b=f.bout;if(!ready(f)||b.air||b.room38||b.outside!==g.outside||b.action||dist(f,o)>.57||b.speed<.35)continue
 const dx=p.x-f.at.x,dz=p.z-f.at.z,D=Math.hypot(dx,dz)||.001,v=(dx*b.vx+dz*b.vz)/D;if(v>0){const push=Math.min(.15,.57-D);p.x+=dx/D*push;p.z+=dz/D*push;const transfer=g.kg58>0?b.mass/(b.mass+g.kg58):.72;g.x=dx/D*v*transfer;g.z=dz/D*v*transfer}}
 const lim=g.outside?10:4.45;p.x=clamp(p.x+g.x*dt,-lim,lim);p.z=clamp(p.z+g.z*dt,-lim,lim);g.x*=Math.exp(-6*dt);g.z*=Math.exp(-6*dt)}
  const laid=g.mode===0&&k<=4&&k!==3||k===2
  bounce125(o,dt);p.y=(g.outside?-1.208:.044+(pad52?deflect52(pad52,p):0))+(laid?.117:0)+g.tier*.83+(g.live125?(g.age<.9?g.rise125:0):rebound(g.bounce122,g.age));r.x=laid?1.57:0;r.z=0
 }
}
function trace34(f,k){const p=f.at;spawn({wreck:k,at:[1,p.x,f.bout.outside?-1.19:.012,p.z],size:[1,1,1],passable:true})}
function surfaceHit(f,diver=false){if(f.bout.room38)return;
 const b=f.bout
 if(b.roof)return
 if(edge(f.at)<1.48&&!b.outside)for(const o of having('tear36'))if(o.tear36){damage(b,o.tear36*3,1,b.last);b.down+=o.tear36*.18}
 if(b.outside)damage(b,4,1,b.last)
 if(b.cut>0)trace34(f,1)
 for(const o of having('loot','at')){
  const g=o.loot,k=g.kind
  if((g.mode!==2&&g.mode!==0)||b.outside!==g.outside)continue
  const a=o.rotation.y,dx=f.at.x-o.at.x,dz=f.at.z-o.at.z
  if(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))>(k>=5?1.8:1)||Math.abs(dx*Math.sin(a)+dz*Math.cos(a))>(k>=5?1.29:1))continue
  const owner=diver?b:seats[b.last]?.bout||seats[g.from]?.bout
  if(g.mode===0||k>=15){damage(b,k===15?16:10,1,b.last);cut(b,22);b.wounds34|=k===15?1:k===18?2:4;b.down+=.42;trace34(f,1);if(k===18){trace34(f,2);destroy(o)}signal(b,14);return}
  if(k===1||k===4||k===5){
   // Velocity at the end of the flight parabola; hold the earlier descent for paired paths.
   const vy=diver?(b.boost===2?11.5:9.9):Math.max(b.descent,b.flight>0?(4*b.amplitude+.53)/b.flight:0)
   const load=Math.min(1,vy/12)+(b.path&&b.path!==10?.35:0),need=k===5?.42:k===1?.62:.85
   g.force=load*b.mass/100
   if(load<need||g.force<need){signal(b,14);spot(b,22);return}
   if(k!==5){g.bent=true;g.dents109++;g.age=0}
  }
  if(k===5&&o.pane38===1){trace34(f,2);destroy(o);signal(b,14);return}
  if(k===5){o.at.y=g.outside?-1.208:.044;if(g.burning){damage(b,8,1,b.last);delete o['fx/emit'];g.burning=false}for(const v of having('loot','at'))if(v!==o&&v.loot.kind===5&&v.loot.mode===2&&dist(o,v)<.6){v.props=13;v.loot.mode=4;v.at.y=o.at.y+.055;damage(b,7,1,b.last)}g.mode=4;g.age=0;o.props=13;if(b.last>=0&&b.last!==b.slot){beat(seats,seats[b.last].bout,3);spot37(seats[b.last].bout,3)};b.crash++;damage(b,Math.round(16*Math.min(1.6,g.force/.42)),1,b.last);signal(b,15);spot(b,6);cheer(28)}
  else if(k>=6){damage(b,k===6?14:11,1,b.last);cut(b,40);spot(b,k+1);signal(b,14);if(k===7){b.stuck=true;b.pain=1.15}}
  else{g.mode=0;o.props=k;damage(b,g.bent?Math.round((k===4?11:8)*Math.min(1.6,g.force/(k===4?.85:.62))):8,1,b.last);signal(b,14);spot(b,22)}
  if(owner){owner.ghoul34=Math.min(100,owner.ghoul34+25);chain(owner,k===5?450:230,2);score(owner,12)}b.down+=.53;return
 }
}
function smash(f,id){
 const b=f.bout;if(b.collision>0)return
 const a=seats[b.last]?.bout
 b.collision=1.4;damage(b,id===3?18:14,1,b.last);if(Math.random()<.5)cut(b,26)
 if(a){chain(a,210,2);score(a,12)}cheer(14);spot(b,id);signal(b,14);fall(b,1.9);b.vx*=-.26;b.vz*=-.26
}
function floorCrash(f){
 const p=f.at,b=f.bout
 if(b.air>.22||b.collision>0||speed(b)<3.2||![16,6,8].includes(b.action))return
 for(const [x,z] of stairs)if(Math.abs(p.x-x)<1.39&&Math.abs(p.z-z)<1.17){smash(f,4);return}
 if(Math.abs(Math.abs(p.x)-5)<1.22&&Math.abs(Math.abs(p.z)-5)<1.22){smash(f,3);return}
 if(!b.venue&&edge(p)>=7.43&&edge(p)<8&&!b.air)smash(f,5)
}
function breach(f,k){
 const b=f.bout,p=f.at,v=k==='x'?'vx':'vz',s=Math.sign(p[k]),sp=s*b[v],id=k==='x'?s>0?'east':'west':s>0?'south':'north'
 const style=b[id],ix=sides.indexOf(id),owner=seats[0].bout
 if(sp>3.4&&style>=4&&style<=6&&b.burn35<=0){damage(b,style===6?19:10,1,b.last);b.burn35=1.15;signal(b,5);cheer(12)}
 if((style===0||style>=4&&style<=6)&&b.format35!==2&&sp>7&&++owner.wear35[ix]>=(style===6?1:style?3:6)){
 owner[id]=style===0?7:style+4;setRing();signal(b,16);cheer(18);if(style===6)spawn({at:[1,p.x,1,p.z],ends:time.now+.52,passable:true,'fx/emit':{fire:2.8,smoke:1.3,out:2}})
 }
 if(b[id]===2&&sp>1.6){
  const host=seats[0].bout;host[id]=3;setRing();b.glass++;unlink(b);damage(b,18,2,b.last);cut(b,36);spot(b,1);signal(b,16);cheer(27);chain(seats[b.last]?.bout,320,2);fall(b,2.1,.43,.5);b[v]=s*Math.max(4.9,sp*.72)
 }
 if(!hasRope(b,id)&&b.stip!==1&&b.stip!==3&&![13,14,3,5,7,15].includes(b.action)){
  b.outside=true;b.count=0;p[k]=s*5.68
  if(b.action!==8&&sp>4){fall(b,1.55,.31,.3);b[v]=s*4.5}
  else if(b.action===0){p[k]=s*6.15;b.lock=.24}
  return true
 }
 if((b[id]===0||b[id]===4)&&b.action===16&&b.route!==2&&(b[id]===4||b.arms>=32||Math.random()<.22)){
  fling(cords,f,k,s,sp);p[k]=s*4.55;act(b,18,2.85);b.place=14;b.vx=b.vz=0;b.snare=clamp(2.1+b.mass*.0075,2.45,3.4);b.lock=b.snare;spot(b,2);signal(b,6);damage(b,7,2,b.last);chain(seats[b.last]?.bout,140,2);return true
 }
 return false
}

// Identity follows the player, not the corner. A solo CPU takes the next free style.
function identity(b,who){b.who=who;b.mass=masses[who]}
function reset(i,t,n,round){
 const f=seats[i],serial=f.bout.serial
 const old=seats[0].bout
 f.matwork={}
 f.bout={freeRopes:old.freeRopes,longCount:old.longCount,team:0,reserve:0,rescue:false,exchange:0,standingOnly:false,restCount:0,spring:false,launch:0,lowAim:false,flatDive:false,stip:old.stip,ascend:false,ascent:0,railPull:0,wallDir:0,rungs:null,roof:false,claim:0,mode:old.version?old.mode:1,north:old.north,south:old.south,east:old.east,west:old.west,wire:old.wire,spiked:old.spiked,voted:t?t.corner.vote:0,reachLean:0,reachResult:0,cover:0,coverAge:0,autoFall:false,shoulders:0,coverLock:0,rollLock:0,lookAt:-1,dwell:0,place:0,path:0,grip:0,twirl:0,flip:0,switching:0,shiftDir:0,pivot:0,rising:0,clash:0,leverage:0,inputMove:0,track:0,clock:0,flow:0,lameSide:0,weakSide:0,ribSide:0,backWear:0,riseSpan:0,riseKind:0,blow:0,dir:0,deadline:0,tapped:0,groundHold:false,handed:false,apron:false,alt:false,tether:0,startX:0,startZ:0,baseAngle:0,neutral:0,rock:0,stun:0,chin:0,balance:0,flop:0,catching:0,fatigue:0,boom:0,bend:0,yawLoad:0,crane:false,release:0,heightAt:0,tug:0,result:0,ratio:0,strain:0,loaded:0,angleAt:0,plane:0,readTime:0,version:3,who:i,roll:0,beast:0,spent:false,blood:0,cut:0,glass:0,crash:0,stuck:false,pain:0,gear:null,item:0,snare:0,collision:0,bonus:0,chain:0,points:0,chainTime:0,links:0,gift:2,dq:false,available:false,threat:false,armed:0,spot:0,spotTime:0,hitting:0,stars:50,dealt:0,flashT:0,announceT:0,reboundT:0,venomT:0,blindT:0,leftT:0,rallyT:0,majorId:0,card:[0,0,0],reps:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],usedMajor:false,fireNow:false,rally:false,rallyAt:0,markSlot:0,notice:0,venom:0,sprayer:0,showSeen:t?t.corner.showSeq:0,contract:0,verdict:0,chaos:0,bookAt:0,bank:0,pageAt:0,clip:0,phase:0,contact:0,partnerClip:0,slot:i,active:i<n,pilot:t,round,seen:t?t.corner.seq:0,timer:2.45,hp:100,gas:100,link:-1,last:-1,serial,action:0,elapsed:0,speed:0,stride:0,heat:0,vx:0,vz:0,lock:0,outside:false,count:0,mash:0,out:false,air:0,flight:0,spin:0,down:0,hit:false,cue:0,guard:0,buffer:0,queue:0,fin:false,pop:0,impact:0,winner:false,ready:false,beat:0,pause:0,part:0,head:0,ribs:0,arms:0,legs:0,mass:masses[i],rev:100,window:0,hold:0,move:0,height:0,lift:0,rush:0,source:-1,hype:0,limb:0,pressure:0,cost:0,commit:0,wind:0,power:false,amplitude:0,torque:0,descent:0,bounce:0,route:0,combo:0,target:-1,stepUp:0,tap:false,next:0,stored:0,avoid:false,boost:0,call:0,callTime:0}
 identity(f.bout,t?(t.corner.pick?t.corner.pick-1:i):i===1?(old.who+1)%masses.length:i)
 f.at.x=(i%2?1:-1)*(n>2?2.8:1.93);f.at.z=n===2?0:i<2?1.85:-1.85
 f.at.y=i<n?1.1:-32;f.rotation=[0,Math.atan2(f.at.x,f.at.z),0]
}
function closest(f,kind=0){
 let q=null,d=100
 for(const t of seats){if(t===f||!ready(t)||t.bout.roof!==f.bout.roof||t.bout.outside!==f.bout.outside)continue
  const b=t.bout
  if(kind===1&&(b.action===8||b.guard>0||b.height||b.action===11))continue
  if(kind===2&&(b.action!==8||b.air>0||b.link>=0))continue
  const l=dist(f,t);if(l<d){q=t;d=l}
 }return q
}
function unlink(b){
 const k=b.link;b.link=-1;if(k<0)return
 const c=seats[k].bout;if(c.link!==b.slot)return
 c.link=-1;c.cover=b.cover=0;c.mash=0;c.lift=0;c.window=0;c.pressure=0;if(c.action===15)c.beat=0
 if(c.action===5&&mat(c.place)){const plane=c.plane;fall(c,.95);c.plane=plane}
 else if([5,7,3,15].includes(c.action))act(c,0)
 if(c.action===8)c.down=Math.max(c.down,c.riseSpan+.1)
}
function exchange(b){
 const id=b.who,hp=b.hp,gas=b.gas;const prev=b.persona;b.persona=b.reservePersona;b.reservePersona=prev;unlink(b);act(b,0,.34);identity(b,b.reserve);b.reserve=id;b.hp=b.freshHP;b.gas=b.freshGas;b.freshHP=hp;b.freshGas=gas;b.guard=.74;b.exchange=1.35;if(b.team===1){const f=seats[b.slot];f.at.x=b.slot?3.93:-3.93;f.at.z=4.14;f.rotation.y=Math.atan2(f.at.x,f.at.z)};b.vx=b.vz=b.heat=0;b.head=b.ribs=b.legs=b.arms=0;b.ready=true;signal(b,13);cheer(7)
}
function eliminate(b){if(b.team===2&&b.rescue){b.rescue=false;exchange(b);const f=seats[b.slot];b.outside=false;b.count=0;b.mash=0;b.pressure=0;b.apron=false;b.roof=false;f.at.x=b.slot?3.7:-3.7;f.at.z=3.55;f.at.y=1.1;f.rotation.y=Math.atan2(f.at.x,f.at.z);return}unlink(b);b.out=true;signal(b,9);act(b,8);b.down=40;b.elapsed=1;b.air=0;b.vx=b.vz=0}
function damage(b,n,part,from){
 if(b.wounds34&&n>0)n+=((b.wounds34&1)+((b.wounds34>>1)&1)+((b.wounds34>>2)&1));b.shock34=clamp(b.shock34+5*b.mass/100,0,11);
 const atk=cast[seats[from]?.bout.persona-1],def=cast[b.persona-1];if(atk)n*=clamp(atk[4]/100,.62,1.4);if(def)n*=clamp(10000/def[3],.6,1.4)*clamp(1.17-def[6]*.002,.84,1.2)
 credit(seats,from,b,n)
 if(seats[from]&&from!==b.slot)record(seats[from])
 if(!part&&headImpact(seats[b.slot],n*12))cut(b,15)
 b.clock=b.flow=b.deadline=0;b.part=part;b.last=from;b.hp=Math.max(0,b.hp-n*(seats[from]?.bout.fin?.85:.53));b.pop=n;b.impact=.44
 
 if(b.who===0&&!b.spent&&b.hp<=30){b.spent=true;b.beast=12;b.gas=100;b.rev=Math.min(100,b.rev+40);score(b,42);cheer(28)}
 const k=['head','ribs','arms','legs'][part];b[k]=Math.min(100,b[k]+n*1.45)
 if(part>0){
  const side=from>=0&&seats[from]?.bout?(seats[from].bout.dir===3?-1:seats[from].bout.dir===4?1:(from+b.slot)%2?1:-1):1
  if(part===3&&!b.lameSide)b.lameSide=side
  if(part===2&&!b.weakSide)b.weakSide=side
  if(part===1&&!b.ribSide)b.ribSide=side
 }
}
function fall(b,time,flight=0,apex=0){
 knocked(seats[b.slot])
 b.originY=b.floorY;b.apron=false;act(b,8);b.rock=b.stun=b.balance=b.catching=b.flop=0;
 if(flight>0)b.backWear=Math.min(100,b.backWear+Math.min(34,10+apex*12))
 const tired124=(1-b.gas/100)*.65+(1-b.hp/100)*.35>=.55;const rest=(tired124?1.08:1)*(1-.35*b.gas/100)*(1+.3*(1-b.hp/100))
 b.riseKind=(b.hp<32||b.gas<23||b.legs>68||b.backWear>74)?0:[1,1,3,3,3,2][b.who]
 b.riseSpan=[1.52,.89,1.21,1.32][b.riseKind]*(.72+rest*.43)
 b.down=Math.max(b.riseSpan+.53,time*rest*1.18+.3+(1-b.hp/100)*(1-b.gas/100)*.85)
 b.boost=0;b.air=b.flight=flight;b.amplitude=apex;b.spin=(Math.random()<.5?-1:1)*(2+Math.random()*6.4);b.guard=.16;b.mash=0
}
import {impact} from './impact.js'
function hurt(f,t,n,part,force,flight=0,apex=0,fin=false,clean=false){
 const a=f.bout,b=t.bout,angle=f.rotation.y,run=Math.max(0,-a.vx*Math.sin(angle)-a.vz*Math.cos(angle))+a.stored
 if(a.beast>0){if(a.room38===4){n*=pack.form.damage_multiplier;force*=pack.form.force_multiplier;a.hp=Math.max(1,a.hp-1)}else{n+=5;force*=1.17}}
 const hand=[1,2,10].includes(a.action)&&!a.hitting
 const hit=impact(a,b,angle,n,part,hand)
 if(!flight&&!clean)n=hit.damage;n*=[1,.75,1.25,1.5][seats[0].bout.pilot?.corner.damage||0]
 const scale=clamp(100/b.mass,.7,1.3),push=force*scale*(part===0?1.06:part===3?.83:1)+run*(flight?.225:.22)
 const twist=(part===2?.28:part===3?.18:flight?.16:.05)*(Math.random()*2-1)
 b.balance33=clamp(b.balance33+push*.042+Math.max(0,b.vx*Math.sin(angle)+b.vz*Math.cos(angle))*.055,0,1);b.pitch33=push*.23
 if(!flight&&b.balance33>.88&&hand)b.pitch33*=1.1
 const oldx=b.vx,oldz=b.vz
 ledger(seats,a,n,clean);unlink(b);damage(b,n,part,a.slot);chain(a,flight?145:n>=15?95:60,1);if(n>=18&&Math.random()<(fin?.92:.35))cut(b,25);b.mash=0;b.torque=(part===2?.65:part===3?.4:.22)*(twist<0?-1:1)
 b.vx=-Math.sin(angle+twist)*push+.17*oldx;b.vz=-Math.cos(angle+twist)*push+.17*oldz
 if(n>=15||flight)cheer(fin?38:Math.min(27,n*.84))
 if(fin)a.heat=0;else score(a,Math.min(30,5+n*1.1))
 a.pause=flight?0:.032;b.pause=a.pause
 if(flight||b.action===8){
  fall(b,fin?4.4:b.hp<=24?3.6:flight?2.7:1.4,flight,apex);b.fin=fin
 }else if(clean||b.rock>0){
  const side=Math.sign(Math.sin(t.rotation.y-angle+.19))*(a.combo%2?1:-1)
  const spread=clamp(hit.velocity/10,.33,1.3)
  fall(b,clean?1.84:b.hp<=24?3.5:2.12)
  b.flop=side*(.18+Math.random()*.54)*spread;b.plane=part===3||part===1&&Math.random()<.36?1:0
  b.torque+=(Math.random()-.5)*.54;b.spin=side*spread*(1+Math.random()*3.4)
  b.vx*=.58;b.vz*=.58;b.boost=spread;signal(b,5);cheer(17)
 }else{
  const threshold=Math.max(48,100-b.chin)
  b.stun+=hit.shock;b.balance+=hit.shock*scale
  const rocked=b.stun>=threshold&&a.clip!==1
  if(rocked){b.window=0;b.rock=1.68;b.stun=0;b.chin=Math.min(52,b.chin+10);cheer(12);signal(b,12)}
  act(b,6,rocked?1.68:n<11?.22:.43);b.guard=.10
  b.catching=b.balance>73&&a.clip!==1?.27:0
  if(!b.catching)b.vx=b.vz=0
  else{b.balance=0;b.vx=-Math.sin(angle)*2.14;b.vz=-Math.cos(angle)*2.14}
 }
 signal(a,fin?11:flight?4:n<11?1:2)
}
function expose(f,t,time){
 if(!t||t.bout.rock>0||t.bout.rev<20||t.bout.guard>0)return
 const b=t.bout;b.source=f.bout.slot;b.window=time+(b.who===1?.065:b.who===5?.085:0);b.avoid=!b.pilot&&Math.random()<(b.hp>35?.15:.06)
}
function counter(f){
 const b=f.bout,t=seats[b.source];if(!t||!playing(t)||dist(f,t)>2.95)return false
 const c=t.bout;if(![1,2,3,10,14].includes(c.action)||c.hit||c.action===3&&c.link!==b.slot)return false
 b.gas-=10;b.rev-=20;b.window=0;unlink(b);act(b,0);b.reverseUntil=time.now+.44;b.guard=.6;f.rotation.y=yaw(f,t)
 if(b.who===1){b.roll=.56;b.vx=-Math.cos(f.rotation.y)*2.1;b.vz=Math.sin(f.rotation.y)*2.1;hurt(f,t,14,0,5,0,0,false,true);b.lock=.38;score(b,9)}
 else if(b.who===5){
  // Punish a tell with a short arm check. A read converts to extra damage and meter.
  const read=b.readTime>0;b.readTime=0;hurt(f,t,read?22:14,2,2.5,0,0,false,true);score(b,read?19:7);act(b,1,.32);b.wind=.11;b.hit=true;b.guard=.43
 }else hurt(f,t,9,2,6,0,0,false,true);c.lock=.72;call(b,1);signal(b,8);cheer(12);return true
}
function escape(f,c,breaks=false){
 const b=f.bout;unlink(b);act(b,0);b.beat=c.beat=0;b.guard=.9;b.mash=0;b.down=0;b.pressure=0;b.timer=1.3
 c.vx=-2;c.vz=2;act(c,6,.46);signal(b,8);call(b,breaks?2:3,1.15);call(c,breaks?2:4,1.15);cheer(10)
}
function floorHold(f,t,sub,pin=1,auto=false){
 const b=f.bout,c=t.bout,part=b.who===5&&b.fin?2:limb(f,t)
 beat(seats,b,sub?14:13);act(b,sub?15:7);b.link=c.slot;c.link=b.slot;c.mash=0;c.bridge54=0;c.timer=.22;b.beat=0;b.tap=false;c.pressure=.24
 b.ref35=.28+Math.max(0,50-c.gas)*.022+(Math.random()<.14?2.95:0);b.limb=c.limb=part;b.callTime=0;c.callTime=0
 const r=b.outside?7.6:4.74,a=t.rotation.y+(c.plane?Math.PI:0),d=part===3?.91:-.17,s=part===3?.1:.78
 f.at.x=clamp(t.at.x+(sub?-Math.sin(a)*d+Math.cos(a)*s:0),-r,r);f.at.z=clamp(t.at.z+(sub?-Math.cos(a)*d-Math.sin(a)*s:.32),-r,r);f.rotation.y=sub?yaw(f,t):a+1.57
 c.clip=0;if(!sub)layOver(f,t,pin,auto)
 b.vx=b.vz=c.vx=c.vz=0;signal(b,3)
}
function ground(f,dt,held){
 const b=f.bout,sub=b.action===15
 if(b.link<0||sub&&!held&&!(b.who===5&&b.fin)){b.beat=0;unlink(b);act(b,0);return}
 const t=seats[b.link],c=t.bout
 if(!sub){b.coverAge+=dt;c.coverAge=b.coverAge;if(b.cover>=13&&b.coverAge>2.35){escape(t,b);return}}
 if(b.format35&&!sub){escape(t,b);return}
 if(!b.room38&&!b.freeRopes&&b.stip!==3&&rope(t)&&b.elapsed>b.ref35){if(sub)beat(seats,b,5);escape(t,b,true);return}
 if(sub&&b.format35>1&&b.elapsed>1){escape(t,b);return}
 if(sub){
  b.gas=Math.max(0,b.gas-6*dt)
  const strain=c.limb===3?c.legs:c.arms
  c.pressure=clamp(c.pressure+dt*clamp(1.38-dist(f,t)*.52,.3,1)*((b.who===5?b.fin?.44:.385:.31)+strain*.0017+(100-c.hp)*.0012),0,1)
  const n=Math.floor(b.elapsed/.67)
  if(n>b.beat){b.beat=n;damage(c,3,c.limb,b.slot);score(b,3);signal(b,3)}
  if(c.pressure>=1){b.beat=0;eliminate(c);act(b,0,.4);b.tap=true;call(b,5);cheer(32);signal(b,9)}
  else if(b.gas<=0)escape(t,b)
 }else if(dist(f,t)>1.46||c.air){escape(t,b);return}else if(b.coverAge>=(b.cover>=13?.36:.18)+(b.beat+1)*countTime(b)){b.beat++;if(b.beat===2)beat(seats,b,4);signal(b,7);if(b.beat===3){eliminate(c);act(b,0,.4);b.tap=false}}
}
import {towers,rebound} from './tower122.js'
import {pack} from './bank119.js'
function cpu(f,dt){
 const b=f.bout;if(!b.ready||b.crossing)return [0,0,0];b.timer-=dt*[1,.7,1.3,1.6][seats[0].bout.pilot?.corner.level||0]
 if(b.team===1&&b.action===0&&!b.outside&&b.hp<b.freshHP-22&&b.exchange<=0){return [4-f.at.x,4-f.at.z,f.at.x>3.25&&f.at.z>3.25?8:0]}
 if(b.stuck&&(b.action===0||b.action===8&&b.link<0&&b.elapsed>2.1))return [0,0,11]
 if(b.stip){const choice=steelCPU(f,seats);if(choice)return choice}
 if(b.outside&&!closest(f)&&b.action===0)return b.count<(b.mode===3?3.4+.065*(100-b.hp)+.048*(100-b.gas):3.4)&&b.mode!==2?[0,0,0]:[-f.at.x,-f.at.z,edge(f.at)<=6.72?8:0]
 const t=closest(f),d=t?dist(f,t):10
 const seq=seats[0].bout.pilot?.corner.cpu35;if(seq&&t&&d<1.55&&!b.action&&!b.item&&b.timer<=0&&t.bout.action!==8){const k=seq[b.seq35];b.seq35=(b.seq35+1)%3;if(k){b.timer=.64;return [0,0,k===5?9:k]}}
 if(!t){
  const rival=seats[0];if(b.action===0&&!b.outside&&rival.bout.outside&&b.mode===2){
   const x=Math.abs(rival.at.x)>Math.abs(rival.at.z)
   return edge(f.at)>3.65&&!corner(f.at)?[0,0,8]:[x?rival.at.x:-f.at.x,x?-f.at.z:rival.at.z,0]
  }
  return [0,0,0]
 }
 const c=t.bout,x=(t.at.x-f.at.x)/Math.max(.01,d),z=(t.at.z-f.at.z)/Math.max(.01,d)
 if(b.window>0&&b.window<.105&&b.avoid){b.avoid=false;return [0,0,6]}
 if(b.action===8||b.action===5){let key=0;if(b.link>=0&&b.timer<=0){key=1;b.timer=b.action===5?.52:b.hp>52?countTime(seats[b.link].bout)/3:b.hp>28?.5:.83}return [0,0,key]}
 if(b.action===15||b.action===7)return [0,0,0,true]
 if(b.action===3){
  if(mat(b.place))return [0,0,b.elapsed>.52?1:0]
  if(pads(b.place)||cable(b.place))return [0,0,b.elapsed>.61?2:0]
  if(!b.crane&&(b.heat>=100||b.next!==2))return [x,z,b.elapsed>.84?b.heat>=100?5:b.next||2:0,false,b.mode===3&&b.elapsed>.77]
  // Same two axes and neutral release for CPU. Approach a set table if present.
  let dx=-f.at.x,dz=-f.at.z
  for(const o of having('loot','at'))if(o.loot.mode===2&&o.loot.kind===5&&o.loot.outside===b.outside){dx=o.at.x-f.at.x;dz=o.at.z-f.at.z;break}
  const go=b.boom>.45?1/Math.max(.9,Math.hypot(dx,dz)):0,end=b.loaded>.48||b.elapsed>2.45
  const path=(b.who+b.round)%3
  if(b.loaded>.74||b.elapsed>2.7)return [0,0,0]
  return [dx*go,dz*go,0,false,false,false,end&&path===2?.96:0,b.elapsed<.25?0:end&&path===1?.95:-1]
 }
 if(b.action===4&&b.tether>0&&b.next===8&&b.who%2)return [0,0,8]
 if(b.action!==0)return [0,0,0]
 if(c.action===0&&b.heat>=100&&b.gas>=25&&!b.item&&!c.guard&&!b.stip)return d<=closure(b,c)?[0,0,5]:[x*.7,z*.7,0]
 if(surprise(f,t,x,z,false)&&Math.random()<dt*6*(.1+.35*(1-b.hp*.01)))return [x,z,8]
 if(b.flow>0&&b.flow<3&&b.clock<.16&&b.clock>.08&&d<1.8&&b.gas>33&&b.hp<62&&c.action===0)return [0,-.6,1]
 if(c.action===20&&d<2&&b.timer<2.6&&b.gas>=10){b.timer=2.1;return [0,0,c.place===14?4:c.place===11?2:3]}
 if(c.action===8&&!c.air&&c.link<0&&d<1.64&&c.hp>60&&b.gas>25&&b.timer<=0){b.timer=2.5;return [0,0,1]}
 if(b.stip!==2&&b.mode!==0&&b.available&&!b.item&&b.timer>1&&nearestGear(f)?.loot.mode===0)return [0,0,11]
 if(b.item&&d<=3.2&&b.timer<.74){b.timer=2.4;return [0,0,Math.random()>.6?2:1]}
 if(b.mode!==2&&b.outside&&b.count>5)return [-f.at.x,-f.at.z,edge(f.at)<6.8?8:0]
 if((b.mode===3||b.stip===2)&&c.action===8)return [0,0,0]
 if(c.action===8&&!c.air&&c.link<0&&(!b.outside||b.mode===2))return d<=1.55?[0,0,b.gas>28&&(b.who===5||c.arms>50||c.legs>50)?0:8,true]:[x*.83,z*.83,0]
 if(c.rock>0&&b.gas>9&&b.timer<2.1&&d<1.86){b.timer=2.58;return [0,0,1]}
 if(d>1.57)return [x*.62,z*.62,0]
 if(b.timer<=0&&b.gas>21&&!c.height){const v=Math.random();b.next=b.mode===3?8:[1,2,2,4,8][Math.floor(Math.random()*5)];b.timer=(2.25+Math.random()*1.45)*([1.28,1,.78][seats[0].bout.pilot?.corner.level122??1]||1);const profile=pack.cpu[(seats[0].bout.pilot?.corner.logic119||0)-1];if(profile){let w=v*100;for(const row of profile.rows[b.hp<50?1:0].options){w-=row.weight;if(w<0){const k=row.decision;if(k==='ACT_GoAround')return [z,-x,0];if(k==='ACT_AdjustDistance')return [-x,-z,0];return [0,0,k==='ACT_Grapple'?3:k==='sig_1'&&b.heat>=100?5:k.includes('light')?1:2]}}}return [0,0,v<.3?3:v<.6?2:v<.8?4:1]}
 return [0,0,0]
}
function human(t,b){const c=t.corner,pressed=c.seq!==b.seen;b.seen=c.seq;return [c.x,c.z,pressed?c.key:0,c.held,c.power,c.run,c.rx,c.rz]}
function station(t,p,ttl=3.8){
 const b=t.bout;unlink(b);act(b,20,ttl);b.apron=false;b.place=p;b.vx=b.vz=b.rock=0;b.guard=.085;settle(t,p);signal(b,3)
}
function tie(f,t,fin){
 const b=f.bout,c=t.bout
 b.stall37=0;b.feed36=t.bout.action===18;const p=site(f,t),plane=c.plane,angle=t.rotation.y
 c.tug=0;f.rotation.y=yaw(f,t);b.stored=clamp(speed(b)*.8+speed(c)*.22,0,9);act(b,3);act(c,5);c.rock=0;b.angleAt=f.rotation.y;b.fin=fin;b.link=c.slot;c.link=b.slot;c.mash=0;c.timer=.23;b.vx=b.vz=c.vx=c.vz=0;b.gas=Math.max(0,b.gas-5);signal(b,3);b.place=c.place=p;c.plane=plane;b.baseAngle=angle
 b.hold=c.hold=p===1||p===9?1:p===20?2:0
 b.startX=t.at.x;b.startZ=t.at.z
 if(p===0&&!fin){b.clash=.39;b.leverage=.12}
 if(mat(p)){b.groundHold=true;b.handed=true;c.down=Math.max(.62,c.down)}
 else expose(f,t,.22)
 if(p===17){c.apron=false;b.apron=false}

}
function position(f,t){
 const a=f.bout,b=t.bout,q=f.rotation.y,l=b.lift,d=a.move===7&&a.who===4?.99-.54*l:a.move===7&&a.who===5?.89:(a.hold===1?.325:.54)*(1-l)+l*(.12-.28*a.bend)
 if(a.groundHold||!a.move&&!a.crane&&(pads(a.place)||cable(a.place))&&Math.hypot(a.vx,a.vz)<.2){if(!a.groundHold){settle(t,a.place)
    const range=a.place===14?.81:.68,dx=t.at.x+Math.sin(q)*range-f.at.x,dz=t.at.z+Math.cos(q)*range-f.at.z
    f.at.x+=dx*.31;f.at.z+=dz*.31
   }return}
 const r=a.outside?7.53:4.59;t.at.x=clamp(f.at.x-Math.sin(q)*d,-r,r);t.at.z=clamp(f.at.z-Math.cos(q)*d,-r,r)
 if(a.outside&&edge(t.at)<5.83){const k=Math.abs(f.at.x)>Math.abs(f.at.z)?'x':'z';t.at[k]=Math.sign(f.at[k])*5.88}
 t.rotation.y=q+(a.hold===1?0:a.hold>=2?1.57:Math.PI)+a.yawLoad*.85+(a.crane?.53*l:0)
 const dx=t.at.x-f.at.x,dz=t.at.z-f.at.z
 if(l<.2&&Math.hypot(dx,dz)<.29){f.at.x=t.at.x+Math.sin(q)*.86;f.at.z=t.at.z+Math.cos(q)*.86}
}
function whip(f,t){beat(seats,f.bout,10)
 const b=f.bout,c=t.bout,a=f.rotation.y,dx=-Math.sin(a),dz=-Math.cos(a)
 const sx=(4.57-Math.sign(dx)*t.at.x)/Math.max(.001,Math.abs(dx)),sz=(4.57-Math.sign(dz)*t.at.z)/Math.max(.001,Math.abs(dz)),l=Math.min(sx,sz)
 const post=Math.min(Math.abs(t.at.x+l*dx),Math.abs(t.at.z+l*dz))>3.32
 if(b.room38||b.outside){unlink(c);act(c,16,.88);c.route=4;c.last=b.slot;c.vx=dx*10;c.vz=dz*10;t.rotation.y=a;signal(b,4);act(b,4,.38);return}
 if(b.power&&l<2&&!post&&!b.stip){b.branch35=5;unlink(c);fall(c,2);cross(t,true,false);act(b,4,.45);signal(b,6);return}
 if(b.power||l<1.05&&!post){hurt(f,t,16,1,Math.max(5.5,(l+1.9)*c.mass/90),.96,2.28);b.route=3}
 else{
  unlink(c);act(c,16,1.85);b.route=c.route=post?2:1;b.target=c.slot;b.tether=.47;c.vx=dx*10.8;c.vz=dz*10.8;c.last=b.slot;t.rotation.y=a;score(b,9);signal(b,4)
 }
 call(b,5+b.route);act(b,4,.36)
}
import {capacity,resolution} from './exert.js'
function failLoad(f,t,result){
 const b=f.bout,c=t.bout,l=c.lift
 unlink(b);b.vx=b.vz=0;c.guard=.35
 if(result===3||result===5){
  hurt(f,t,result===5?14:5,1,2,.32+.12*l,.25+l*.36);c.heightAt=l
  act(b,17,.81)
 }else if(result===4){
  damage(b,9,1,c.slot);fall(b,1.65);b.gas=0;c.vx=-Math.sin(f.rotation.y)*2;c.vz=-Math.cos(f.rotation.y)*2
 }else{act(b,17,.65);b.gas=Math.max(0,b.gas-4)}
 if(result===5){damage(b,7,1,c.slot);fall(b,1.23);b.vx=-c.vx;b.vz=-c.vz}
 b.result=result;call(b,30+result,1.15);signal(b,result===4||result===5?5:12)
}
import {tracks,contacts} from './keyTiming.js'
function cueCombo(f,t){
 const b=f.bout
 act(b,2,tracks[1][0]);b.clip=1;b.wind=tracks[1][0]*contacts[1][0].t;b.target=t.bout.slot;b.gas-=23;b.vx=b.vz=0;b.blow=4
 f.rotation.y=yaw(f,t);expose(f,t,b.wind*.72);signal(b,10)
}
function comboTick(f,dt){
 const b=f.bout,t=seats[b.target],c=t.bout
 b.phase=clamp(b.elapsed/tracks[1][0],0,1)
 // The body works in behind the cross. A lost target still breaks the chain.
 if(c.last===b.slot&&b.contact&&c.action===6&&dist(f,t)<1.63){
  const d=Math.min(Math.max(0,dist(f,t)-.71),dt*1.42)
  f.at.x-=d*Math.sin(f.rotation.y);f.at.z-=d*Math.cos(f.rotation.y)
 }
 const event=contacts[1][b.contact]
 if(event&&b.phase>=event.t){
  b.contact++
  const band=reachBand(b,c,dist(f,t))
  if(playing(t)&&!c.air&&c.link<0&&!c.guard&&b.roof===c.roof&&b.outside===c.outside&&band.power&&[0,1,2,6,10,12,19,20].includes(c.action)){
   if(event.type==='grapple'){
    tie(f,t,false);b.clip=1;b.phase=event.t;b.clash=0;b.elapsed=0;b.move=21;b.contact=3;b.wind=tracks[1][0]*(1-event.t);return
   }
   b.blow=b.contact===1?4:3;beat(seats,b,9);hurt(f,t,Math.round(event.power*.136*band.power),0,1.1);if(c.action===6)c.lock=Math.max(c.lock,.5)
  }
 }
 if(b.phase>=1)act(b,0)
}
function clipHold(f,t,dt){
 const b=f.bout,c=t.bout,k=b.clip
 if(k===1){b.phase=Math.min(1,contacts[1][2].t+b.elapsed/tracks[1][0]);position(f,t);if(b.phase>=1){b.move=0;b.clip=0;b.elapsed=0;b.wind=0}return}
 b.phase=c.phase=Math.min(1,b.elapsed/b.wind)
 const u=b.phase,row=contacts[k],v=row[1].t,a=f.rotation.y
 const z=clamp((u-row[0].t)/(v-row[0].t),0,1),q=z*z*(3-2*z)
 const side=k===4?-.29*Math.sin(q*Math.PI):.18*q,d=(k===4?.52:.51)+q*(k===4?.17:.21)
 const r=b.outside?7.45:4.54
 t.at.x=clamp(f.at.x-Math.sin(a)*d+Math.cos(a)*side,-r,r);t.at.z=clamp(f.at.z-Math.cos(a)*d-Math.sin(a)*side,-r,r)
 t.rotation.y=a+Math.PI+(k===4?-.74:.27)*q
 if(!b.contact&&u>=row[0].t){b.contact=1;damage(c,Math.round(row[0].power*.16),0,b.slot);signal(b,1);cheer(5)}
 if(u<v)return
 if(b.result>2){failLoad(f,t,b.result);return}
 hurt(f,t,Math.round(row[1].power*.27),k===4?0:1,.58,.105,.025);c.plane=k===4?1:0;c.spin=0;c.path=k===4?12:9
 act(b,4,(1-v)*tracks[k][0]+.22);b.clip=k;b.phase=v;b.wind=(1-v)*tracks[k][0];b.hit=true;signal(b,5)
}
function grapple(f,dt,x,z,key,power,rx,rz){
 const b=f.bout,t=seats[b.link];if(!t){act(b,0);return}
 if(b.pair102){
  const c=t.bout
  if(c.action!==5||c.link!==b.slot){unlink(b);act(b,0);return}
  b.commit=Math.max(0,b.commit-dt);c.commit=b.commit
  const u=1-b.commit/b.wind
  b.vx=b.vz=c.vx=c.vz=0
  if(b.commit>0){position(f,t);return}
  const id=b.pair102,angle=f.rotation.y
  unlink(b);act(b,4,.39);fall(c,3.6);c.vx=c.vz=0;c.spin=0;c.plane=0;c.impact=.35
  damage(c,[0,24,18,20,21][Math.min(4,id)],id===1?1:0,b.slot);score(b,17);signal(b,5);cheer(11)
  return
 }
 if(b.clip){clipHold(f,t,dt);return}
 const c=t.bout,stick=Math.hypot(rx,rz)>.21
 if(!b.move){
  // The initial collar lock is contested by pressure, not button presses.
  if(b.clash>0){
   if(key)b.inputMove=key
   const force=capacity(b,c,.95,power)-1+.37*(-Math.sin(f.rotation.y)*x-Math.cos(f.rotation.y)*z)-.36*c.tug
   b.leverage=clamp(b.leverage+dt*force,-1,1);b.clash=Math.max(0,b.clash-dt)
   b.vx=-Math.sin(f.rotation.y)*b.leverage;b.vz=-Math.cos(f.rotation.y)*b.leverage
   if(b.clash<=0&&b.leverage<-.235&&!stick){escape(t,b);return}
   if(!stick&&b.clash>0){position(f,t);return}
   b.clash=0;key=b.inputMove;b.inputMove=0
  }
  if(b.rising>0){
   b.rising=Math.max(0,b.rising-dt);c.rising=b.rising
   if(!b.rising){b.place=c.place=20;b.hold=c.hold=2;b.groundHold=false;b.twirl=0;c.plane=0;position(f,t)}return
  }
  if(b.flip>0){b.flip=Math.max(0,b.flip-dt);c.flip=b.flip;return}
  if(b.switching>0){
   b.switching=Math.max(0,b.switching-dt);const k=1-b.switching/.32
   f.rotation.y=b.pivot+b.shiftDir*Math.PI*k*k*(3-2*k)
   f.at.x=clamp(t.at.x+Math.sin(f.rotation.y)*.62,b.outside?-7.55:-4.55,b.outside?7.55:4.55);f.at.z=clamp(t.at.z+Math.cos(f.rotation.y)*.62,b.outside?-7.55:-4.55,b.outside?7.55:4.55)
   if(key)b.inputMove=key
   return
  }
  if(b.inputMove){key=key||b.inputMove;b.inputMove=0}
  if(key>=18&&key<=21&&!b.place&&!b.fin&&!b.crane&&!b.groundHold&&b.gas>=10){
   // Duration is the actual two-person reel. Costs & damage are our tuning.
   const id=key-17;b.setup61=false;b.pair102=c.pair102=id+(id===4?(b.pilot?.corner.lift123||0):0);b.move=3;b.hold=c.hold=0
   b.commit=b.wind=c.commit=c.wind=(id===4?lifts[b.pair102-4][1]:[0,14.1667,9.1333,9.1833][id])
   b.elapsed=c.elapsed=0;b.gas-=10;b.vx=b.vz=c.vx=c.vz=0;c.window=0;signal(b,3);position(f,t);return
  }
  if(b.groundHold){
   const d=dist(f,t)
   if(d>.62){const u=Math.min(.22,(d-.62)/d);f.at.x+=(t.at.x-f.at.x)*u;f.at.z+=(t.at.z-f.at.z)*u}
   if(b.fin||key===5&&b.heat>=100){b.rising=c.rising=.49;b.handed=false;b.fin=true;signal(b,3);return}
   if(rz<-.54){
    b.ratio=capacity(b,c,.57,power);b.result=resolution(b,c,b.ratio,false)
    if(b.result>2){failLoad(f,t,b.result);return}
    b.rising=c.rising=.49;b.handed=false;b.gas=Math.max(0,b.gas-7);signal(b,3);return
   }
   if(Math.abs(rx)>.5&&b.twirl===0){b.twirl=1;b.handed=false;b.flip=c.flip=.39;t.rotation.y+=Math.PI;c.plane=c.plane?0:1;b.place=c.place=b.place+(c.plane?3:-3);signal(b,6);return}
   if(!stick)b.twirl=0
   if(b.elapsed>4||key===8){unlink(b);act(b,0);return}
  }
  if(!b.crane&&!b.groundHold&&b.boom<.12&&pads(b.place)&&Math.abs(rz)>.57){
   const up=rz<0;b.ratio=capacity(b,c,up?.78:.68,power);b.result=resolution(b,c,b.ratio,false)
   if(b.result>2){failLoad(f,t,b.result);return}
   b.gas=Math.max(0,b.gas-(up?15:10));station(t,up?12:11,4.7);b.lock=.21;cheer(9);return
  }
  if(!b.crane&&!b.groundHold&&b.boom<.12&&((Math.abs(rx)>.48&&Math.abs(rz)<.5)||b.twirl)){
   if(!b.twirl)b.shiftDir=Math.sign(rx)
   b.twirl+=dt
   if(!stick){
    b.twirl=0;signal(b,3)
    if(pads(b.place)){b.place=c.place=b.place===9?8:9;b.hold=c.hold=b.place===9?1:0;settle(t,b.place);return}
    b.hold=c.hold=b.hold===1?0:1;b.place=c.place=b.hold===1?1:0;b.switching=.32;b.pivot=f.rotation.y;return
   }
   if(b.twirl<.235){b.vx=b.vz=0;return}
   b.twirl=0
  }
  if(b.groundHold&&key===4)key=1
  if(!b.crane&&key===4&&(pads(b.place)||cable(b.place))){
   const kind=pads(b.place)?10:14;damage(c,kind===10?padImpact(t,6):7,1,b.slot);station(t,kind);score(b,10);signal(b,2);b.lock=.26;return
  }
  if(!b.groundHold&&stick){
   b.crane=true;b.neutral=0
   b.release=Math.abs(rx)>Math.abs(rz)*.88?(rx<0?-3:3):rz<0?1:2
   b.bend+=(-rz-b.bend)*(1-Math.exp(-dt*11))
   b.yawLoad=clamp(b.yawLoad+rx*dt*2.7,-1,1);f.rotation.y+=rx*dt*1.65
  }else if(!b.groundHold&&!b.crane&&Math.hypot(x,z)>.25)f.rotation.y=Math.atan2(-x,-z)
  if(key===7&&!b.crane&&!b.groundHold){b.hold=c.hold=(b.hold+1)%4;if(b.place<2)b.place=c.place=b.hold===1?1:0;signal(b,3)}
  if(key===3&&(b.place===0||b.place===20)&&!b.crane&&b.hold!==3&&!b.groundHold&&b.gas>=10){
   const k=x>.35||b.hold===2?4:2
   b.clip=c.partnerClip=k;b.move=20+k;b.elapsed=b.phase=c.phase=b.contact=0;b.vx=b.vz=0
   b.ratio=capacity(b,c,.67,power);b.result=resolution(b,c,b.ratio,false);b.strain=clamp((1-b.ratio)*2,0,1)
   b.wind=tracks[k][0]*(1+.45*b.strain);b.gas=Math.max(0,b.gas-14);expose(f,t,.21);return
  }
  if(b.feed36&&cable(b.place)&&!b.crane&&!key){const along=Math.abs(t.at.x)>Math.abs(t.at.z)?'z':'x',rate=along==='x'?x:z;t.at[along]=clamp(t.at[along]+rate*dt*1.8,-4.4,4.4);f.at[along]=t.at[along];b.vx=b.vz=0;c.snare=Math.max(0,c.snare-dt*.45);if(c.snare===0){escape(t,b);return}}
  if(cable(b.place)&&!b.crane&&!b.groundHold&&b[wall(t.at)]===4&&Math.hypot(x,z)>.3){b.drag35+=dt;if(b.drag35>.46){damage(c,4,1,b.slot);signal(c,5);b.drag35=0;b.ghoul34=Math.min(100,b.ghoul34+6)}}
  const lifting=b.crane||b.hold===3
  const rate=(lifting?1.55:2.25)*clamp(b.mass/c.mass,.57,1.2)*(1-.32*b.strain)
  b.vx=b.groundHold?x*.83:x*rate;b.vz=b.groundHold?z*.83:z*rate;if(b.groundHold){t.at.x+=b.vx*dt;t.at.z+=b.vz*dt}
  if(!b.crane&&!b.groundHold&&b.hold!==3&&!b.outside&&Math.hypot(x,z)>.18&&!key){
   if(corner(t.at)&&!pads(b.place))b.place=c.place=b.hold===1?9:8
   else if(rope(t)&&!pads(b.place)&&!cable(b.place))b.place=c.place=13
   else if((pads(b.place)||cable(b.place))&&!corner(t.at)&&!rope(t))b.place=c.place=b.hold===1?1:0
  }
  b.stored*=Math.exp(-dt*.67)
  if(lifting){
   b.ratio=capacity(b,c,1,power)
   const old=b.boom,drive=b.crane?-rz:1,turn=Math.abs(rx)
   const pace=clamp((b.ratio-.35)*1.48,.13,1.73)
   b.boom=clamp(old+dt*(drive>0?drive*pace:drive*1.12)+(turn>.55&&old<.54?dt*pace*.52:0),0,1)
   if(b.boom>.94||b.loaded>0)b.loaded+=dt
   b.strain=clamp((1.15-b.ratio)*2.35,0,1);b.result=b.strain>.22?2:1
   if(old<.28&&b.boom>=.28||old<.92&&b.boom>=.92)signal(b,b.result===2?12:3)
   b.gas=Math.max(0,b.gas-dt*(3.4+4*b.strain+4*b.boom+2*Math.hypot(x,z))*c.mass/110)
   f.rotation.y+=dt*Math.sin(b.elapsed*12)*b.strain*.89;b.fatigue=Math.min(1,b.fatigue+.019*dt)
   if(b.ratio<.49&&b.elapsed>.66||b.elapsed>7.5||b.gas<=0){failLoad(f,t,resolution(b,c,b.ratio,true));return}
  }else{b.boom=Math.max(0,b.boom-dt*2);b.strain=0;b.result=0}
  if(b.ghoul34>=100&&power&&key===5){b.ghoul34=0;b.heat=100;b.hold=2;cheer(19)}
  if(b.fin&&b.elapsed>.18)key=5
  if(b.crane&&corner(f.at)&&!b.outside&&b.boom>.55&&key===3){
   station(t,rz>.3?11:12,4.7);b.lock=.21;cheer(9);return
  }
  if(b.crane&&!stick&&!b.pilot?.corner.tracking)b.neutral+=dt
  if(lifting&&b.pilot?.corner.held&&b.boom>.45&&!key&&b.stall37<2.4){b.stall37+=dt;b.gas=Math.max(0,b.gas-dt*6);b.neutral=0;return}
  const release=b.crane&&b.neutral>.065&&!stick&&!key
  const m=release?b.release===1?3:4:key===1?b.hold%2?2:1:key===2?b.hold>=2?4:3:key===4?b.hold%2?6:5:key===5&&b.heat>=100?7:key===8?8:0
  if(m){
   if(!release)b.release=0
   const heavy=m===3||m===4||m===7
   b.path=b.boom>.21&&m!==7&&!release?0:family(b,m);b.move=m;b.fin=m===7;b.power=power;const delivery=loadout(b)?.[5];if(b.feed36&&b.place===14&&key===2)b.path=4;else if(b.path&&delivery&&!b.release)b.path=delivery;c.path=b.path
   if(b.release)c.path=0
   if(m===7)b.groundHold=false
   if(b.path&&!b.release)b.grip=c.grip=mat(b.place)?(b.place-2)%3+4:b.hold===1?1:b.path===6||b.path===4||b.path===11?2:b.path===7||b.path===13?3:b.path===2?2:1
   const cost=m===7&&b.who===5?11:heavy?Math.round(20*c.mass/100):m===8?14:10
   b.ratio=capacity(b,c,b.groundHold?.45:m===7&&b.who===5?.48:heavy?1:m===8?.64:.59,power)
   b.result=resolution(b,c,b.ratio,false);b.strain=clamp((1.14-b.ratio)*2.35,0,1)
   b.cost=b.gas;b.gas=Math.max(0,b.gas-cost*(1-.42*b.boom)-(power?29:0));b.power=power;b.move=m;b.fin=m===7
   b.fatigue=Math.min(1,b.fatigue+cost*.0021)
   const duration=m===7?[.66,.45,.57,.83,1.23,.64][b.who]:heavy?.56:m===8?.31:b.who===1||b.who===5?.22:.27
   b.lock=b.wind=duration*clamp(1.07+(1-b.ratio)*1.92,.62,2.48)*(1-.46*b.boom)
   if(b.path&&!b.release){
    b.wind=b.lock=(mat(b.place)?.63:span[b.path])*clamp(1.16+(1-b.ratio)*1.26,.78,2.13)*(b.who===5?.89:b.who===4?1.14:1)
    if(b.path<14&&!mat(b.place))b.wind=b.lock=timing(b,b.wind/span[b.path])
   }
   b.startX=t.at.x;b.startZ=t.at.z;b.baseAngle=t.rotation.y
   const recipe=loadout(b);if(recipe)b.lock=b.wind=b.wind*100/recipe[2]
   b.commit=b.wind;b.vx=b.vz=0;b.heightAt=b.boom
   expose(f,t,Math.min(.31,b.wind-.015));signal(b,b.result===1?10:12)
  }else if(!lifting&&b.elapsed>5){unlink(b);act(b,0);return}
 }else{
  b.commit-=dt
  if(power&&!b.power){b.gas=Math.max(0,b.gas-29);b.power=true;b.ratio+=.2;b.result=resolution(b,c,b.ratio,false)}
 }
 const m=b.move,heavy=m===3||m===4||m===7
 if(m){
  const progress=clamp(1-b.commit/b.wind,0,1)
  b.boom=heavy?b.heightAt+(1-b.heightAt)*progress*(b.result>2?.58:b.release===2?.28:1):b.heightAt*(1-progress)
  if(Math.abs(b.release)===3)f.rotation.y+=Math.sign(b.release)*dt*2.4/b.wind
 }
 c.lift=b.boom
 if(m&&b.path&&!b.release){trace(f,t);if(edge(t.at)>4.57&&b.stip!==1&&b.stip!==3){
 const k=Math.abs(t.at.x)>Math.abs(t.at.z)?'x':'z';if(!b.outside&&(pathAt(b,b.track).y>1.69||!hasRope(b,wall(t.at))))c.cleared=true
 if(!b.outside&&!c.cleared)t.at[k]=Math.sign(t.at[k])*4.57
 }}else position(f,t)
 if(m===7&&b.who===4){
  const pct=clamp(1-b.commit/b.wind,0,1)
  c.lift=clamp((pct-.06)/.52,0,1);t.rotation.y=f.rotation.y+Math.PI
 }else if(m===7&&b.who===5){c.lift=0;t.rotation.y=f.rotation.y+Math.PI}
 if(!m||b.commit>0)return
 if(b.result>2){failLoad(f,t,b.result);return}
 if(m===8){whip(f,t);return}
 const release=b.release,angle=f.rotation.y,lift=c.lift,r=b.ratio
 const fin=m===7,quick=m<=2,strike=m===5||m===6
 const id=b.who
 const n=(fin?[49,43,47,55,54,23][id]:[0,12,13,24,26,12,13][m]+(strike&&id===2?5:heavy&&id===0?4:quick&&id===1?3:id===3?3:id===4?heavy?6:3:id===5&&quick?2:0))+(b.power?5:0),part=fin?[1,2,0,1,0,2][id]:[0,2,0,1,1,0,1][m]
 const rnd=.9+Math.random()*.21,force=(strike?4:quick?2.78:fin?[3.35,4.1,3.1,2.25,2.1,1][id]:m===3?2.74:1.91)*rnd*(b.power?1.2:1)
 const apex=release?(release===1?.58:release===2?.22:.49):(fin?[2.78,1.45,1.84,3.68,.12,.28][id]:quick?id===3?1.43:.92:m===3?2.15:1.54)*rnd*clamp(b.mass/c.mass,.82,1.18)
 const flight=strike?0:release?.55:Math.sqrt(8*apex/26)
 if(b.path&&!release){
  const p=b.place,g=b.path,down=mat(p),plane=c.plane,back=[2,6,11].includes(g),travel=g===3?.31:.15
  const partHit=down?[0,1,3][(p-2)%3]:fin?part:g===3||g===4||g===12?0:g===7?2:1
  const gain=g===11?12:p===15||p===16?6:p===17?5:p===12?8:p>=18?4:p===11?6:g===6?5:0
  const power=down&&!fin?Math.round(n*.69)+(p>=5?2:0)+(g===9?1:0):n+gain
  hurt(f,t,Math.round(power*clamp(.81+r*.17,.86,1.13)),partHit,force*.32,travel,g===3?.15:.04,fin)
  c.path=g;c.place=p;c.plane=down?(g===10?1-plane:plane):g===12?1:0;c.spin=0
  if(g===10)t.rotation.y+=Math.PI
  if(back){
   // A bridging arc follows the landing instead of rebounding clear of the opponent.
   const bridge=g===2&&b.hold===1
   if(bridge){f.at.x=clamp(f.at.x+.41*Math.sin(angle),-4.55,4.55);f.at.z=clamp(f.at.z+.41*Math.cos(angle),-4.55,4.55)}
   c.vx=Math.sin(angle)*(bridge?.15:1.16);c.vz=Math.cos(angle)*(bridge?.15:1.16)
  }
  if(c.cleared&&!b.outside){const k=Math.abs(t.at.x)>Math.abs(t.at.z)?'x':'z';c.air=c.flight=.55;c.amplitude=.52;c[k==='x'?'vx':'vz']=Math.sign(t.at[k])*4.6}
  else if(p===17||p===14&&!b.outside&&g===12){side(t,true);c.guard=.1}
  if(fin&&id===1)c.arms=Math.min(100,c.arms+15)
  if(!down&&!fin)c.down+=g===11?.71:.18
  if(down&&!fin)c.down=Math.max(c.riseSpan+.23,Math.min(c.down,1.19+g*.025))
  const bridged=g===2&&b.hold===1;act(b,4,back?.86:.56);b.hold=bridged?1:0;b.move=m;b.path=g;b.place=p;b.stored=0;return
 }
 if(m===3||m===2||fin&&id===0){f.rotation.y+=Math.PI;t.at.x=f.at.x-.24*Math.sin(f.rotation.y);t.at.z=f.at.z-.24*Math.cos(f.rotation.y)}
 hurt(f,t,Math.round(n*clamp(.81+r*.17,.86,1.13)*(release?.64+.36*lift:1)),part,force,flight,apex,fin)
 if(release){
  f.rotation.y=angle;c.release=release;c.heightAt=lift
  c.spin=release===1?0:release===2?0:Math.sign(release)*10.6
  c.plane=release===2?1:0
  const dir=release===1?-.41:1
  c.vx=-Math.sin(angle)*dir*3.22;c.vz=-Math.cos(angle)*dir*3.22
 }
 if(fin&&id===5){
  // A non-lifting arm capture. No tap outside legal submission zones or in count-only.
  c.arms=Math.min(100,c.arms+21);b.stored=0
  if(b.stip!==2&&b.mode!==3&&(!b.outside||b.mode===2)){
   if(b.standingOnly){unlink(b);fall(c,3);act(b,4,.5);return}c.air=c.flight=0;c.fin=false;b.fin=true;floorHold(f,t,true);b.fin=true;c.pressure=.44;call(b,17);signal(b,11);return
  }
 }
 if(fin){c.spin*=[.63,2.4,1.13,.42,0,.22][id];if(id===1)c.arms=Math.min(100,c.arms+15)}
 if(flight&&!(fin&&id>=4)){for(const o of having('loot','at')){
   const g=o.loot;if(g.mode!==2||g.outside!==c.outside||g.kind<5)continue
   const dx=o.at.x-t.at.x,dz=o.at.z-t.at.z
   if(Math.hypot(dx,dz)<(release?2.55:3.7)&&(release?dx*c.vx+dz*c.vz>0:Math.hypot(dx,dz)<1.42||dx*c.vx+dz*c.vz>0)){
    c.vx=dx/flight+(Math.random()-.5)*.8;c.vz=dz/flight+(Math.random()-.5)*.8;break
   }
  }}
 act(b,4,release?.94:fin&&id===4?.78:strike?.31:.48);b.move=m;b.release=release;b.stored=0;call(b,release?Math.abs(release)+36:10+m)
}
function side(f,out){
 if(out&&(f.bout.stip===1||f.bout.stip===3))return
 const b=f.bout,p=f.at,k=Math.abs(p.x)>Math.abs(p.z)?'x':'z',r=out?6.24:4.02
 if(b.action===0){cross(f,out,true);return}
 p[k]=Math.sign(p[k])*r;p.x=clamp(p.x,-r,r);p.z=clamp(p.z,-r,r)
 b.apron=false;b.outside=out;b.count=0;b.vx=b.vz=0;b.lock=.2;b.guard=.46;signal(b,3)
 if(out&&!b.pilot)b.timer=1.6
 if(!out)for(const s of seats)if(playing(s)&&!s.bout.pilot)s.bout.timer=Math.max(1.15,s.bout.timer)
}
function climb(f,h,back=false){if(h===1){beat(seats,f.bout,11);spot37(f.bout,2)}
 const p=f.at,b=f.bout;act(b,13);b.backClimb=back;b.height=h;b.stepUp=h===1?0:1;b.vx=b.vz=0;b.guard=0
 if(b.hex36){const v=vertex36(p);p.x=v[0];p.z=v[1]}else{p.x=Math.sign(p.x)*4.57;p.z=Math.sign(p.z)*4.57;}f.rotation.y=Math.atan2(p.x,p.z);signal(b,6);cheer(4)
}
import {styles} from './flight41.js'
function perch(f,dt,key,x,z){
 const b=f.bout,h=b.height;b.stepUp=Math.min(h,b.stepUp+dt*1.65)
 if((key===8||b.pilot?.corner.zoneHeld&&b.elapsed>.44)&&h===1){climb(f,2,b.backClimb);return}
 if(key===6||key===8){act(b,0,.16);f.at.x*=.85;f.at.z*=.85;signal(b,3);return}
 let t=closest(f),aim=Math.hypot(x,z)>.28
 if(aim)f.rotation.y=Math.atan2(-x,-z);else if(t)f.rotation.y=yaw(f,t)
 if(b.backClimb&&b.action===13&&![1,2,4,5].includes(key))f.rotation.y+=Math.PI
 const finisher=key===5&&b.heat>=100
 if(![1,2,4].includes(key)&&!finisher)return
 if(finisher){let victim=null,range=Infinity;for(const o of seats){const c=o.bout;if(o===f||!ready(o)||c.air||c.link>=0||c.roof!==b.roof)continue;const gap=dist(o,f);if(gap>(h===2?7.9:5.45))continue;const priority=gap+(c.action===8?0:10);if(priority<range){victim=o;range=priority}}
 if(!victim){if(b.spring){b.spring=false;b.height=0}return}t=victim;aim=false;f.rotation.y=yaw(f,victim)}
 const launchHeight=b.perch37|| (b.ascent>=1&&b.stip?(b.stip===2?2.13:3):h===2?1.53:1);b.ascent=0
 let focus=t
 if(!finisher&&!aim&&!focus){let gap=h===2?7.9:5.45;for(const o of seats)if(o!==f&&ready(o)&&o.bout.link<0&&!o.bout.air&&dist(o,f)<gap){focus=o;gap=dist(o,f);f.rotation.y=yaw(f,o)}}
 if(!focus&&!aim&&!finisher)for(const o of having('loot','at'))if(o.loot.kind===5&&o.loot.mode===2&&dist(f,o)<(h===2?8.5:6.25)){focus=o;f.rotation.y=yaw(f,o);break}
 if(!focus&&!aim&&!finisher&&f.at.z>2.5)for(const table of having('deskCard')){const desk=table.deskCard;if(!desk.closed&&Math.hypot(f.at.x-desk.x,f.at.z-desk.z)<(h===2?7.9:5.45)){focus={at:{x:desk.x,z:desk.z}};f.rotation.y=yaw(f,focus)}}
 const a=f.rotation.y,d=clamp(focus&&!aim?dist(f,focus):h===2?6:4,1.24,h===2?7.9:5.45)
 const origin=launchHeight>2?b.stip===2?3:4:b.spring?b.floorY>.65?6:b.outside?edge(f.at)>7.6&&!b.venue?8:7:5:h
 act(b,14);b.launch=origin;b.spring=origin===5;b.lowAim=t?.bout.action===8;b.power=key===2;b.height=h;b.flight=b.air=h===2?.86:.64;b.amplitude=h===2?1.98:1.24
 if(b.spring&&!finisher){b.amplitude=corner(f.at)?1.62:1.3;b.air=b.flight=b.speed>=3.6? .53:key===2?.76:.64}
 if(b.spring&&!finisher&&b.pilot?.corner.card41){b.card41=b.pilot.corner.card41;b.land41=0;b.flight=b.air=styles[b.card41].air;b.amplitude=b.flight*2.13}
 if(finisher||h===2&&key!==1){
  b.fin=finisher;if(finisher)b.heat=0
  const diveName=motionTitles[(loadout(b)?.[1]||0)-1]||'';b.flatDive=/SPLASH|HEADBUTT/.test(diveName)&&!diveName.includes('450');b.clip=/SPLASH|HEADBUTT|450/.test(diveName)?5:/SENTON|SWANTON/.test(diveName)?3:finisher?([3,5,3,3,3,5][b.who]):key===2?3:5;b.phase=0;b.flight=b.air=tracks[b.clip][0]*contacts[b.clip][0].t
  const diveCard=loadout(b);if(diveCard?.[1])b.flight=b.air=b.flight*100/diveCard[2];b.startX=f.at.x;b.startZ=f.at.z;b.heightAt=launchHeight;b.amplitude=b.clip===5?2.14:1.94
 }
 if(b.perch37){if(!b.clip){b.clip=5;b.startX=f.at.x;b.startZ=f.at.z;b.phase=0}b.flight=b.air=Math.sqrt(2*b.perch37/9.81)+.35;b.heightAt=b.perch37;b.perch37=0}b.aim37=aim?-1:focus?.bout?.slot??-1;
 b.vx=-Math.sin(a)*d/b.flight;b.vz=-Math.cos(a)*d/b.flight;b.gas=Math.max(0,b.gas-14);signal(b,4);b.target=-1
}
function dive(f,dt){
 const b=f.bout,h=b.height;b.air=Math.max(0,b.air-dt)
 if(b.clip)b.phase=clamp((1-b.air/b.flight)*contacts[b.clip][0].t,0,1)
 const t=closest(f)
 if(b.air>0&&b.clip&&b.aim37>=0&&b.air>.11){const o=seats[b.aim37];if(o&&ready(o)&&o.bout.action!==11){const dx=o.at.x-b.startX-b.vx*b.flight,dz=o.at.z-b.startZ-b.vz*b.flight;if(Math.hypot(dx,dz)<1.7){b.vx+=dx*dt*3/b.flight;b.vz+=dz*dt*3/b.flight}}}
 if(b.air>0){if(!b.clip&&t&&b.air<.39&&b.air>.08&&dist(f,t)<2.55){const weight=Math.min(1,dt*4);b.vx+=clamp((t.at.x-f.at.x)/b.air-b.vx,-3,3)*weight;b.vz+=clamp((t.at.z-f.at.z)/b.air-b.vz,-3,3)*weight}if(t&&b.air<.34&&b.target===-1&&dist(f,t)<2.9&&t.bout.action===0){expose(f,t,.22);b.target=t.bout.slot}return}
 const hit=t&&dist(f,t)<1.92&&!t.bout.guard&&![11,13,14].includes(t.bout.action)
 if(hit){b.land41=b.card41;spot37(b,1);f.rotation.y=yaw(f,t);beat(seats,b,2);hurt(f,t,b.card41?styles[b.card41].force:b.clip?Math.round(contacts[b.clip][0].power*(b.fin?.45:.31)):h===2?33:21,1,3.8,.29,.28);cheer(h*10)}
 const k=b.clip
 damage(b,(h===2?10:5)*(hit?1:2),1,b.slot);b.vx*=.32;b.vz*=.32;fall(b,hit?.68:1.6);b.boost=h;signal(b,5);call(b,hit?20+h:23);surfaceHit(f,true);if(k){b.clip=k;b.phase=contacts[k][0].t;b.plane=k===5?1:0;b.down+=k===5?.42:.3}
}
function strike(f,dt){
 const b=f.bout,t=b.hitting?closest(f,1):seats[b.target],heavy=b.action===2,plus=b.action===10,band=reachBand(b,t?.bout,t?dist(f,t):100),reach=b.gear?.loot?.stock108?(.84+([0,.75,1.1,1.2,.9,.7,.9,.85,.95,.9,.9,.6,.5,.85,.85,1.2,1,.75,1.1,.9,.6,1.05,.95,1.1][b.gear.loot.stock108]??[.12,.10,.12,.64,1.08,1.08,.52,.87,1.18][b.gear.loot.stock108-46]??.68)):band.max
 if(b.hit)return
 b.reachLean=band.lean
 if(t&&ready(t)&&dist(f,t)<reach+.4&&b.elapsed<b.wind*.66){
  f.rotation.y=yaw(f,t)
  // Commit through torso and shoulder only: no automatic root slide.
 }
 if(b.elapsed<b.wind){
  if(t&&ready(t)&&!b.alt&&dist(f,t)<reach+.18&&b.wind-b.elapsed<.255&&t.bout.action!==8){expose(f,t,b.wind-b.elapsed);b.alt=true}return
 }
 b.hit=true
 if(b.hitting===2&&b.item){throwProp(f,t);return}
 if(!t||!ready(t)||t.bout.roof!==b.roof||t.bout.outside!==b.outside||dist(f,t)>reach||t.bout.action===11||t.bout.guard>0||t.bout.air>0||(!b.hitting&&mat(b.place)!==(t.bout.action===8))){b.flow=b.clock=0;b.reachResult=3;return}
 if(b.hitting&&b.item){itemHit(f,t,b.item,false);return}
 f.rotation.y=yaw(f,t)
 const n=(heavy?[20,16,24,23,25,15][b.who]:plus?[15,15,15,17,18,13][b.who]:[8,7,11,9,10,7][b.who])+(b.power?5:0)+Math.floor(b.boost*.62)
 if(t.bout.pilot?.corner.blocking&&!t.bout.action&&t.bout.gas>=7&&!b.power){t.bout.gas-=7;t.bout.guard=.14;signal(t.bout,3);return}
 if(b.signature){b.signature=false;b.heat=100;b.power=true}
 const part=strikePart(b),p=b.place,g=t.bout,plane=g.plane,apron=g.apron
 connect(b);beat(seats,b,9);if(b.flow>=6)beat(seats,b,7);if(b.reboundT>0){beat(seats,b,1);b.reboundT=0}
 const extra=[0,2,1,2,2,1,1,2,4,5,5,6,6,3,5,7,6,4,4,5,4,3][p]
 b.reachResult=band.power<.999?2:1
 const force=Math.round(tier(heavy,pads(p),band.over)*band.power*(n+extra+[0,1,2,1,0][b.blow%5])*(mat(p)?.7:1)*(1+.065*(b.flow-1)))
 if(p===14&&plus){hurt(f,t,force+6,0,6,.57,.64);side(t,true);g.vx=g.vz=0;fall(b,.45);cheer(14);return}
 hurt(f,t,force,part,(heavy?8:plus?5.8:2.6)*[1,.78,.94,1.26,1.16,.65][b.who]+b.boost*.43)
 if(mat(p)){g.plane=plane;g.vx*=.12;g.vz*=.12;g.down=Math.max(g.riseSpan+.28,g.down-.37)}
 else if(apron){side(t,true);fall(g,1.5,.36,.26)}
 else if(!g.rock&&g.action===6){
  if(p===8||p===9||p===19)station(t,heavy?10:19,2.5)
  else if(p===13||p===18)station(t,heavy?14:18,2.3)
  else if(p===10||p===11||p===12||p===14)fall(g,1.55,.3,.35)
  else if(part===1&&heavy)station(t,20,.71)
 }
}
function fight(f,dt){
 const w=f.bout;w.burn35=Math.max(0,w.burn35-dt);w.wind34=Math.max(0,w.wind34-dt);if(w.gas<4)w.wind34=1.3
 if(!w.ready&&w.pilot?.corner.bell34){w.heat=w.pilot.corner.bell34===1?100:0;w.gas=w.pilot.corner.bell34===2?25:100}
 const b=f.bout
 book(seats,b)
 let [x,z,key,held=false,power=false,run=false,rx=0,rz=0]=direct(f,seats,b.pilot?human(b.pilot,b):cpu(f,dt))
 const size=Math.hypot(x,z);if(size>1){x/=size;z/=size}
 if(b.room38===4&&!b.ready&&!b.pilot&&!seats[0].bout.ready)return
 if(size>.1||key||held||run||power)b.ready=true
 if(!b.ready||b.crossing)return
 if(b.room38&&key===8&&!(Math.abs(f.at.x)<1.65&&f.at.z< -3.53))key=0
 if(b.room38!==4&&seats[0].bout.pilot?.corner.doors38&&Math.abs(f.at.x)<1.65&&f.at.z< -3.53&&(b.action===16||!b.action&&key===8)){
 const room=(b.room38+1)%4;for(const s of seats)if(playing(s)){const v=s.bout;unlink(v);act(v,0,.42);if(v.item)drop(s);v.room38=room;v.outside=v.apron=false;v.air=v.height=v.vx=v.vz=0;v.crossing=0;s.at.x=(v.slot%2?1:-1)*1.34;s.at.z=v.slot>1?2:0;signal(v,6)}return}
 if(b.action===3&&b.link>=0&&!b.move&&b.pilot?.corner.carry38&&key===9){b.carry38=b.pilot.corner.carry38;b.hold=3;b.boom=.8;b.crane=false;signal(b,3);return}
 if(b.action!==3)b.carry38=0
 if(!b.room38&&b.action===3&&b.carry38&&b.link>=0&&key===2&&b.boom>.45){const v=seats[b.link],q=v.bout;let goal=null,range=3.75;for(const o of having('loot','at'))if(o.loot.kind===5&&o.loot.mode===2&&o.loot.outside===b.outside&&dist(f,o)<range){goal=o;range=dist(f,o)}
 if(goal){const style=b.carry38;unlink(b);act(b,4,.81);b.gas=Math.max(0,b.gas-18);fall(q,2.4,style===1?.5:.61,.48);q.last=b.slot;q.target38=goal;q.release=style===1?2:1;q.heightAt=.95;q.vx=(goal.at.x-v.at.x)/q.flight;q.vz=(goal.at.z-v.at.z)/q.flight;signal(b,4);return}}

 if(b.action!==13)b.perch37=0
 if(!b.action&&key===8&&!b.outside)for(const o of having('tower37','at'))if(o.tower37&&dist(f,o)<1.68){act(b,13);b.height=2;b.stepUp=0;b.perch37=o.tower37===1?6.096:4.15;f.at.x=o.at.x;f.at.z=o.at.z;b.vx=b.vz=0;spot37(b,2);return}
 if(!b.action&&key===3&&b.gas>=20){const o=closest(f);if(o?.bout.action===14&&dist(f,o)<2.05&&o.bout.air<.36){o.bout.air=0;act(o.bout,0);tie(f,o,false);b.boom=.84;b.hold=3;b.gas-=18;return}}
 if(!b.room38&&b.action===0&&key===9&&power&&!corner(f.at)&&!b.outside&&edge(f.at)<1.43){for(const o of having('tear36'))o.tear36=Math.min(3,o.tear36+1);act(b,12,.82);signal(b,3);return}
 if(b.action===3&&!b.move&&!b.groundHold&&key===8&&(b.crane||b.boom>.3||!power)&&edge(f.at)>3.15&&edge(f.at)<7&&b.link>=0&&!b.stip){const o=seats[b.link],c=o.bout;unlink(b);act(b,4,.51);fall(c,2);cross(o,!b.outside,!power);fling(cords,f,Math.abs(f.at.x)>Math.abs(f.at.z)?'x':'z',Math.sign(Math.abs(f.at.x)>Math.abs(f.at.z)?f.at.x:f.at.z),6);signal(b,6);return}
 if(key===8&&b.apron&&!b.action){b.queue=0;cross(f,!power,true);return}
 if(b.action===8&&!b.air&&b.link<0&&size>.2){b.vx=x*.85;b.vz=z*.85}
 if(b.tether>0&&![0,4].includes(b.action))b.tether=0
 if(b.action===0&&size<.4)b.fatigue=Math.max(0,b.fatigue-dt*.016)
 if(b.clock>0){b.clock=Math.max(0,b.clock-dt);if(!b.clock)b.flow=0}
 b.tapped-=dt
 if([1,2,4].includes(key)){
  if(b.tapped>0||[1,2,10].includes(b.action)&&b.lock>.03){b.flow=b.clock=b.deadline=0}
  b.tapped=.2;b.dir=direction(x,z)
 }
 if(b.team){b.exchange=Math.max(0,b.exchange-dt);b.freshGas=Math.min(100,b.freshGas+2*dt);if(b.team===1&&!b.action&&!b.exchange&&!b.outside&&(key===8&&corner(f.at)&&f.at.z>0&&f.at.x*(b.slot?1:-1)>0)){exchange(b);return}}
 if(b.pause>0){b.pause-=dt;return}
 if(b.standingOnly){if(b.action===8&&!b.air&&b.link<0){const old=b.restCount;b.restCount+=dt;if(Math.floor(old)!==Math.floor(b.restCount))signal(b,7);if(b.restCount>=10){eliminate(b);return}}else b.restCount=0}
 if(b.action!==6)b.rock=0
 b.rock=Math.max(0,b.rock-dt);b.catching=Math.max(0,b.catching-dt)
 if(b.action===6&&!b.catching)b.vx=b.vz=0
 if(!b.impact){b.stun=Math.max(0,b.stun-22*dt);b.balance=Math.max(0,b.balance-31*dt)}
 b.elapsed+=dt;b.guard=Math.max(0,b.guard-dt);b.lock-=dt;b.impact=Math.max(0,b.impact-dt);b.queue-=dt;b.callTime-=dt;b.bounce-=dt;b.hype=Math.max(0,b.hype-dt*2.15)
 b.readTime=Math.max(0,b.readTime-dt);b.beast=Math.max(0,b.beast-dt);b.roll=Math.max(0,b.roll-dt);b.spotTime-=dt;b.chainTime-=dt;b.collision-=dt
 if(b.stuck){b.pain-=dt;if(b.pain<=0){damage(b,3,1,b.last);b.pain=1.65;b.blood++}}
 b.rev=Math.min(100,b.rev+dt*([1,2,3,4,10,14].includes(b.action)?10:3.3));b.window=Math.max(0,b.window-dt)
 if(b.action===0&&b.elapsed>.74){b.beat=0;b.tap=false}
 if((b.action===0&&(!run||size<.2))||b.action===6||b.action===8&&b.link<0)b.gas=Math.min(100,b.gas+dt*(17-b.ribs*.046))
 if(!b.standingOnly&&b.outside&&b.mode!==2){b.count+=dt;if(b.count>=(b.longCount?20:10)){b.count=b.longCount?20:10;eliminate(b);return}}
 if(b.stip&&(b.ascend||key===17)&&steelAct(f,seats,key,dt,act,fall,damage,signal,eliminate,place,drop,perch,x,z))return
 if(showTick(seats,f,dt,act,hurt,yaw,signal,damage,cut,eliminate))return
 if(b.venomT>0&&b.venom===5)b.window=Math.max(0,b.window-dt*1.4)
 if(key===6&&power&&b.action===16&&b.last>=0&&b.gas>=18&&b.rev>=20&&!b.wind34){b.branch35=2;const o=seats[b.last];b.gas-=18;b.rev-=20;act(b,0);b.guard=.3;const a=yaw(f,o);b.vx=-Math.sin(a)*9;b.vz=-Math.cos(a)*9;b.bounce=.5;signal(b,6);return}
 if(b.action===18){b.place=14;const effort=key&&b.gas>=4?key===6?.64:.32:0;if(effort){b.gas-=4;fling(cords,f,Math.abs(f.at.x)>Math.abs(f.at.z)?'x':'z',Math.sign(Math.abs(f.at.x)>Math.abs(f.at.z)?f.at.x:f.at.z),3)}b.snare-=dt*(size>.36?1.33:.8)+effort;if(b.snare<=0){act(b,0);b.guard=.3;spot(b,21)}return}
 if(key===6&&!power&&b.action===16&&b.rev>=20&&b.gas>=12&&!b.wind34){b.branch35=1;b.rev-=20;b.gas-=12;act(b,11,.39);b.guard=.42;b.vx*=.23;b.vz*=.23;signal(b,8);return}
 if(key===6&&!power&&b.rev>=20&&b.gas>=12&&!b.wind34&&b.action!==3&&b.action!==7&&b.action!==15){
 const enemy=b.link>=0?seats[b.link]:closest(f),e=enemy?.bout
 if(e&&b.action===0&&b.lock<=0&&(e.action===16||e.speed>=3.6)&&dist(f,enemy)<3.45&&b.gas>=9){const q=yaw(f,enemy);act(b,11,.58);b.passMove=power?2:1;b.guard=.61;b.gas-=9;b.rev-=20;b.gas=Math.max(0,b.gas-7);b.vx=b.vz=0;f.rotation.y=q;signal(b,10);return}
 if(b.action===8&&b.link>=0&&(e.action===15?b.pressure<.48:e.elapsed%1>.64)){b.rev-=20;b.gas=Math.max(0,b.gas-7);escape(f,e);return}
 if(b.action===8&&b.air>0&&b.air<.24){b.rev-=20;b.gas=Math.max(0,b.gas-7);b.air=0;b.vx=x*5;b.vz=z*5;act(b,11,.46);b.guard=.55;return}
 if(e&&[1,2,10].includes(e.action)&&!e.hit&&e.wind-e.elapsed<.24&&e.wind>e.elapsed&&dist(f,enemy)<2.35&&size<.18&&!held&&!power&&b.action===0){b.rev-=20;b.gas=Math.max(0,b.gas-7);b.gas=Math.max(0,b.gas-5);b.guard=.36;b.lock=.29;b.vx=b.vz=0;f.rotation.y=yaw(f,enemy);call(b,1,.32);signal(b,8);return}
 if(b.action===5&&e?.action===3&&e.move&&e.commit>0&&e.commit<.14&&b.gas>=22){const a=enemy.rotation.y;unlink(b);act(e,4,.52);act(b,11,.46);b.guard=.54;b.gas-=22;b.rev-=20;b.gas=Math.max(0,b.gas-7);b.air=0;b.vx=size?x*5.1:Math.cos(a)*5.1;b.vz=size?z*5.1:-Math.sin(a)*5.1;signal(b,8);return}
 if(e&&(b.action===5||b.action===18||b.action===20||b.action===16||e.action===14&&dist(f,enemy)<2.65||b.window>0&&dist(f,enemy)<2.6)&&(!e.move||e.commit/e.wind>.18)){
 const a=yaw(f,enemy),near=dist(f,enemy)<1.95;b.rev-=20;b.gas=Math.max(0,b.gas-7);b.window=0;unlink(b);act(b,0);b.guard=.55;b.down=b.air=0;f.rotation.y=a
 if(near&&held&&e.action!==14){tie(f,enemy,false);b.clash=0;b.leverage=.8}
 else if(near&&(power||b.mass>=e.mass||b.heat>50)){hurt(f,enemy,9,1,7,.32,.34,false,true)}
 else{act(b,11,.42);b.vx=size?x*6:Math.cos(a)*5;b.vz=size?z*6:-Math.sin(a)*5}
 signal(b,8);return
 }
 }
 if(key===6&&b.window>0&&b.gas>=12&&!b.wind34&&b.rev>=20&&counter(f))return
 if(b.action===20){
  if(b.lock<=0){if([10,11,12,14].includes(b.place))fall(b,1.23);else act(b,0)}return
 }
 if(b.action===16&&b.route===5&&b.last>=0){const o=seats[b.last],a=o.bout;if(a.seek35&&a.action===4&&(dist(f,o)<1.45||b.lock<=0)){let grab=a.seek35===3;a.seek35=0;b.vx=b.vz=0;act(b,0);act(a,0);o.rotation.y=yaw(o,f);if(grab){tie(o,f,false);a.clash=0}else{hurt(o,f,11,1,5,.26,.23,false,true);act(a,4,.31);signal(a,2)}return}}
 if(b.action===16&&b.route===5&&b.lock<=0){station(f,16,1.28);return}
 if(b.tether>0&&[0,4].includes(b.action)){b.tether-=dt
  const mark=seats[b.target]
  if([1,2,3,8].includes(key)&&mark?.bout.action===16&&mark.bout.last===b.slot&&b.tether>0){
   b.branch35=key===3?4:3;const g=mark.bout,q=yaw(mark,f);g.vx=-Math.sin(q)*8;g.vz=-Math.cos(q)*8;g.route=5;g.lock=Math.max(.05,(dist(f,mark)-1.18)/8);mark.rotation.y=q;b.tether=0;act(b,4,g.lock+.17);b.seek35=key===8?0:key;b.queue=0;signal(b,3);return
  }
 }
 
 if(b.action===8){
  if(b.clip){b.phase=Math.min(1,b.phase+dt/tracks[b.clip][0]);if(b.phase>=1)b.clip=0}
  if(key===11&&b.link<0&&!b.air&&b.stuck){equip(f,11);return}
  if(b.link>=0){
   const c=seats[b.link].bout,sub=c.action===15
   if(key){b.mash+=key===6&&c.elapsed%1>.65?3:1;if(sub)b.pressure=Math.max(0,b.pressure-.142+b[b.limb===3?'legs':'arms']*.00034)}
   if(size>.25&&!b.outside){f.at.x=clamp(f.at.x+x*dt*.48,-4.55,4.55);f.at.z=clamp(f.at.z+z*dt*.48,-4.55,4.55);seats[b.link].at.x+=x*dt*.48;seats[b.link].at.z+=z*dt*.48}
   // Once per count: remaining leg drive against the covering mass, with spring support.
   if(!sub&&key&&c.beat>0&&b.bridge54<c.beat){b.bridge54=c.beat
    let spring=0
    if(!b.outside&&!b.room38)for(const ring of having('spring52'))spring=clamp(-ring.spring52.deck*220000/(9.81*(b.mass+c.mass)),0,1)
    const drive=clamp((b.hp+b.gas)/200,0,1)*b.mass/(b.mass+c.mass)
    b.mash+=drive*(1+spring);b.gas=Math.max(0,b.gas-2*drive)}
   if(sub?b.pressure<=0:b.mash>=kickout(b))escape(f,c);return
  }
  if(b.flop&&b.elapsed<.39){f.rotation.y+=dt*b.spin*(1-b.elapsed/.39);if(b.elapsed+dt>=.39)surfaceHit(f)}
  if(b.air>0){
   b.air=Math.max(0,b.air-dt);f.rotation.y+=b.spin*dt
   if(!b.air){signal(b,5);const v=b.target38;b.target38=null;if(v?.loot?.mode===2){f.at.x=v.at.x;f.at.z=v.at.z;damage(b,23,1,b.last);b.descent=11;if(v.pane38===1){trace34(f,2);destroy(v);signal(b,14);cheer(19);b.glass++}else{v.loot.mode=4;v.props=13;v.at.y=v.loot.outside?-1.208:.044;spot37(seats[b.last].bout,3);signal(b,15);cheer(22);b.crash++}}else surfaceHit(f);b.vx*=.23;b.vz*=.23;b.impact=.42;b.boost=clamp(b.amplitude*b.mass/100,0,3.6)}
  }else if(b.standingOnly&&b.hp<=0&&b.restCount<10){if(key){b.mash++;if(b.mash>=14){b.hp=1;b.down=.55;b.mash=0}}}else if(matTick(f,dt,key,x,z,closest,hurt)){act(b,0);b.guard=.58;if(f.matwork?.groggy){act(b,6,1.05);b.rock=1.05;b.guard=.22}}
  return
 }
 if(b.action===5){
  b.tug=Math.min(1,size)+(b.pilot?0:.37)*Math.abs(Math.sin(b.elapsed*6))
  if(b.link>=0&&(seats[b.link].bout.crane||seats[b.link].bout.move||seats[b.link].bout.hold===3))return
  if(key)b.mash++;if(b.link>=0&&b.mash>=7)escape(f,seats[b.link].bout);return}
 if(b.action===7||b.action===15){ground(f,dt,held);return}
 if(b.action===3){
  const o=seats[b.link]
  if(!b.standingOnly&&o&&b.groundHold&&b.handed&&held&&b.elapsed>.20&&(!b.outside||b.mode===2)&&b.mode!==3&&b.stip!==2){o.bout.action=8;floorHold(f,o,true);return}
  if(!held)b.handed=false
  grapple(f,dt,x,z,key,power,rx,rz);return}
 if(b.action===13){perch(f,dt,key,x,z);return}
 if(b.action===14){dive(f,dt);return}
 if(key&&key!==7&&key!==10){b.buffer=key;b.queue=.19}
 if(b.who===5&&b.action===2&&!b.hitting&&!b.hit&&key===7&&b.elapsed<.44){
  const rival=closest(f,1);act(b,19,.27);b.gas=Math.min(100,b.gas+12);signal(b,10);call(b,28,.52)
  if(rival&&dist(f,rival)<2.65){
   const c=rival.bout;if(c.source===b.slot)c.window=0
   b.readTime=3.2;score(b,7);c.gas=Math.max(0,c.gas-7)
  }return
 }
 if(b.clip===1&&b.action===2){comboTick(f,dt);return}
 if(b.clip&&b.action===4){const end=contacts[b.clip][1].t;b.phase=Math.min(1,end+b.elapsed/tracks[b.clip][0]);if(b.phase>=1)b.clip=0}
 if([1,2,10].includes(b.action))strike(f,dt)
 if(b.action===12&&b.elapsed>=.8&&!b.hit){beat(seats,b,8);score(b,9);chain(b,55,4);cheer(9);signal(b,13);b.hit=true
  if(b.who===5){const r=closest(f,1);if(r&&dist(f,r)<4.25){r.bout.gas=Math.max(0,r.bout.gas-15);b.readTime=5;score(b,11);call(b,29)}}}
 if(b.lock<=0&&b.action!==0){const buf=b.queue;act(b,0);b.queue=buf}
 if(b.action!==0||b.lock>0)return
 const floor=closest(f,2),foe=closest(f,1),t=floor&&dist(f,floor)<1.95&&(!foe||dist(f,floor)<dist(f,foe))?floor:foe,p=f.at
 b.stored=0
 // Combat targeting stays separate from the travel controller.
 b.back53=false
 if(b.queue>0&&!(b.venomT>0&&b.venom===6)&&t&&dist(f,t)<3.6)f.rotation.y=yaw(f,t)
 key=b.queue>0?b.buffer:0;b.queue=0
 if(!b.standingOnly&&key===8&&foe&&foe===t&&!corner(p)&&edge(p)<3.65){
  const scramble=surprise(f,foe,x,z,power)
  if(scramble){if(b.item)drop(f);fall(foe.bout,1.27);floorHold(f,foe,false,scramble);cheer(10);return}
 }
 if(!b.standingOnly&&(!b.outside||b.mode===2)&&b.mode!==3&&b.stip!==2&&(held&&key!==3||key===8)){
  const target=closest(f,2)
  if(target&&dist(f,target)<1.95){if(b.item)drop(f);floorHold(f,target,key!==8,cover(b,x,z,power));return}
 }
 if(key===9&&power&&corner(p)&&!b.outside){padImpact(f,0,true);act(b,12,.85);signal(b,3);return}
 if(handles(f,key))return
 if(key===8&&b.room38===4)return
 if(key===8){
  if(b.hex36&&!b.outside&&!b.apron){const v=vertex36(p);if(Math.hypot(v[0]-p.x,v[1]-p.z)<1.38){climb(f,1,power);return}}
  if(b.apron){side(f,!power);return}
  if((b.stip===1||b.stip===3)&&edge(p)>3.65&&!corner(p))return
  if((power||!b.outside)&&edge(p)>3.65&&!corner(p)&&hasRope(b,wall(p))){
   if(b.outside)side(f,false)
   b.apron=true;b.lock=.22;b.vx=b.vz=0;signal(b,3);return
  }
  if(b.outside){if(edge(p)<=6.8){side(f,false);return}call(b,24)}
  else if(corner(p)){climb(f,1,power);return}
  else if(edge(p)>3.65){side(f,true);return}
  else call(b,25)
 }
 if(key===6&&power&&b.hp<=50&&!b.spent){b.beast=10;b.spent=true;b.gas=100;b.rev=100;signal(b,8);return}
 if(key===5&&power&&b.heat>=67&&!b.item){if(b.gas<Math.ceil(30*(b.beast>0?.6:1))){signal(b,12);return}b.signature=true;b.heat-=67;key=4;power=true}
 if(key===6){
  if(b.gas<10){signal(b,12);return}
  if(b.who===1){
   const a=size>.1?Math.atan2(-x,-z):f.rotation.y+1.97
   act(b,11,.42);b.roll=.46;b.guard=.46;b.gas-=8;b.vx=-Math.sin(a)*6.05;b.vz=-Math.cos(a)*6.05;signal(b,10);return
  }
  const a=size>.1?Math.atan2(-x,-z):f.rotation.y+Math.PI
  f.rotation.y=a;act(b,11,.46);b.vx=-Math.sin(a)*7.65;b.vz=-Math.cos(a)*7.65;b.guard=.38;b.gas-=10;signal(b,10);return
 }
 if(!b.room38&&power&&[1,2,4].includes(key)&&(b.apron||!b.roof&&(rope(f)||b.hex36&&Math.hypot(p.x,p.z)>4.1||!b.outside&&edge(p)>3.32&&size>.25&&x*p.x+z*p.z>1))){b.spring=true;b.apron=false;b.height=1;b.ascent=0;if(x*p.x+z*p.z>1&&!b.outside)perch(f,dt,key,0,0);else perch(f,dt,key,x,z);return}
 if(key===9){tauntPress(f,x,z,run);act(b,12,1.07);b.power=power;b.vx=b.vz=0;signal(b,8);return}
 if((key===5&&b.heat>=100||power&&[1,2,4].includes(key))&&(b.floorY>.65||b.outside&&(b.floorY> -1.1||edge(p)>7.6&&!b.venue))){b.height=1;b.spring=true;perch(f,dt,key,x,z);return}
 if(key===2&&power&&t&&t.bout.action!==8&&b.gas>=23&&!b.item&&size<.3){cueCombo(f,t);return}
 if(key===1||key===2||key===4){
  const cost=Math.ceil(((key===1?8:key===2?19:13)+(power?17:0))*(b.beast>0?.6:1))
  if(b.gas<cost){signal(b,12);return}
  const moving=speed(b);act(b,key===4?10:key,key===1?[.37,.31,.34,.46,.5,.30][b.who]:key===2?[.88,.8,.88,1.04,1.12,.8][b.who]:.64);b.gas-=cost;b.fatigue=Math.min(1,b.fatigue+.00094*cost);b.combo=(b.combo+1)%6;b.target=-1;b.power=power;b.boost=moving>5.7?moving:0
  b.wind=key===1?[.14,.115,.135,.18,.21,.12][b.who]:key===2?b.who===4?.61:.5:.3
  b.target=t?t.bout.slot:-1;b.place=t?site(f,t):0;tune(b,key,b.dir);const recipe=loadout(b);if(recipe){b.lock*=100/recipe[2];b.wind=b.lock*recipe[6]/100}
  if(!b.dir&&key===4&&!power&&(run||b.boost>0)){b.blow=13;b.move=10}
  b.stored=Math.max(0,-b.vx*Math.sin(f.rotation.y)-b.vz*Math.cos(f.rotation.y));b.vx=b.vz=0;signal(b,10);return
 }
 if(key===5&&b.heat>=100&&b.roof&&edge(f.at)>3.55){
  const mark=seats.find(o=>o!==f&&ready(o)&&!o.bout.roof&&!o.bout.outside&&!o.bout.air&&o.bout.link<0&&dist(f,o)<7.8)
  if(mark){b.roof=false;b.ascent=1;b.height=2;perch(f,dt,5,0,0);return}
 }
 if(key===5&&b.heat>=100&&(b.apron||run&&rope(f)&&!b.outside&&!b.roof)){b.spring=true;b.apron=false;b.ascent=0;b.height=1;perch(f,dt,5,x,z);return}
 if(key===3||key===5){
  if(key===5&&b.heat<100){call(b,26);return}
  if(b.gas<5&&!power){signal(b,12);return}
  if(t&&dist(f,t)<=closure(b,t.bout)&&t.bout.link<0){tie(f,t,key===5);b.setup61=key===3&&b.place===0;return}
  act(b,4,.58);b.guard=0;b.gas=Math.max(0,b.gas-5);signal(b,10);return
 }
 const sprint=run&&size>.18&&b.gas>1
 b.rush=sprint?.17:Math.max(0,b.rush-dt)
 if(sprint)b.gas=Math.max(0,b.gas-dt*(b.room38===4&&b.pilot?.corner.path46[b.pilot.corner.arc]===2?4.2:8.4))
 if(b.bounce>0)return
 const ease=1-Math.exp(-dt*(size<.12?28:sprint?8:12)*[1,1.22,.84,.68,.64,1.18][b.who]),rate=(b.venomT>0&&b.venom===3?.48:b.blindT>0?.85:1)*(sprint?4.86:b.pilot&&!b.pilot.corner.jog102?1.58:2.85)*clamp((cast[b.persona-1]?.[5]||100)/100,.6,1.35)*[1,1.11,.88,.78,.74,1.065][b.who]*(1-wear(b)*(b.beast>0?.4:1))
 const favor=1-Math.max(0,(b.legs-35)/65)*(.085+.085*Math.sin(b.stride)*(b.lameSide||1))
 const driveRate=rate*favor/Math.max(1,Math.hypot(x,z))
 b.vx+=(x*driveRate-b.vx)*ease;b.vz+=(z*driveRate-b.vz)*ease
 const v=Math.hypot(b.vx,b.vz),opp=t&&!(b.venomT>0&&b.venom===6)?t:null
 let goal=f.rotation.y
 if(v>=.25){
  // Round 76: free locomotion faces actual horizontal travel, including retreat.
  goal=Math.atan2(-b.vx,-b.vz)
 }else if(opp)goal=yaw(f,opp)
 const diff=goal-f.rotation.y,wrapped=Math.atan2(Math.sin(diff),Math.cos(diff))
 f.rotation.y+=clamp(v>=.25?wrapped:wrapped*Math.min(1,9*dt),-7*dt,7*dt)
}
function padImpact(f,v,strip=false){
 const i=f.at.x>0?(f.at.z>0?0:1):(f.at.z>0?3:2)
 for(const r of having('buckles')){
 const u=r.buckles,steel=u.open&(1<<i);u.wear[i]=Math.min(1,u.wear[i]+.08*v);if(strip||u.wear[i]>=.8)u.open|=1<<i
 return Math.min(120,Math.round(v*(.5+f.bout.mass/100)*2*(steel?2.2:.45)))}return 10
}
function ropes(f,k){
 const b=f.bout,p=f.at,v=k==='x'?'vx':'vz',s=Math.sign(p[k]),sp=b[v]*s
 const elastic=fling(cords,f,k,s,sp)*.3984
 p[k]=s*4.55
 if(b.action===16){
  const post=b.route===2,att=seats[b.last]
  if(post){damage(b,padImpact(f,Math.hypot(b.vx,b.vz)),1,b.last);cheer(13);score(att.bout,18);station(f,19,3.65);signal(b,5);call(b,27);spot(b,12);chain(att.bout,205,2);return}
  act(b,0);b.bounce=.64;f.rotation.y+=Math.PI;b[v]=-s*Math.max(0,sp)*1.25*elastic;b.rush=.56;signal(b,6);return
 }
 if(sp>2.25&&b.action!==14&&b.action!==8){b[v]=-s*sp*elastic;b.bounce=.35;b.reboundT=1.4;signal(b,6)}else if(sp>0)b[v]=0
}
function travel(f,dt){
 const body=f.bout;const h=Math.min(.035,dt);body.shock34+=h*(-89*body.sway34-13*body.shock34);body.sway34=clamp(body.sway34+h*body.shock34,-.55,.55);body.balance33=Math.max(0,body.balance33-dt*(body.air?.11:.69));body.pitch33*=Math.exp(-dt*6)
 if(body.action===6&&body.balance33>.65)body.lock=Math.max(body.lock,.1)
 if(f.bout.crossing){transit(f,dt);return}
 const prevY=f.at.y
 const b=f.bout,p=f.at,r=f.rotation,a=b.action
 if(![5,7,15,13].includes(a)&&b.pause<=0){
  if(a===14&&b.clip){
   const v=contacts[b.clip][0].t,launch=tracks[b.clip][1][1][0],portion=clamp((b.phase-launch)/(v-launch),0,1)
   p.x=b.startX+b.vx*b.flight*portion;p.z=b.startZ+b.vz*b.flight*portion
  }else{p.x+=b.vx*dt;p.z+=b.vz*dt}
  if(!b.air&&a&&a!==16&&a!==3){const dec=Math.exp(-dt*(a===11?2.6:a===6?4.25:5.7));b.vx*=dec;b.vz*=dec}
  if(b.apron){const k=Math.abs(p.x)>Math.abs(p.z)?'x':'z',o=k==='x'?'z':'x';p[o]=clamp(p[o],-4.42,4.42);p[k]=Math.sign(p[k])*5.17;b[k==='x'?'vx':'vz']=0}
  if(b.room38){}else if(b.hex36&&!b.outside&&!b.apron&&a!==20&&!b.air)hexContact(f)
  else if(!b.outside&&!b.apron&&a!==20&&edge(p)>4.57){
   if((b.stip===1||b.stip===3)&&railImpact(f,fall,damage,signal,unlink)){}
   else if((b.cleared||b.air>0&&prevY>1.71||b.venue>0&&b.venue!==2)&&b[wall(p)]!==2){if(!b.cleared&&b.air&&a===8&&edge(p)<5.5){const k=Math.abs(p.x)>Math.abs(p.z)?'x':'z',v=k==='x'?'vx':'vz';b[v]=Math.sign(p[k])*Math.max(Math.abs(b[v]),1.3/Math.max(.12,b.air))}b.cleared=true;b.outside=edge(p)>5.5;if(!b.air&&b.venue!==2&&b.venue)b.cleared=false;b.count=0}
   else for(const k of ['x','z'])if(Math.abs(p[k])>4.57&&!breach(f,k))ropes(f,k)
  }
  if(b.outside){
   if(edge(p)<5.52&&(prevY>.35&&b.air||b.cleared)){b.outside=false;b.count=0}
   else if(edge(p)<5.69&&!b.air){const k=Math.abs(p.x)>Math.abs(p.z)?'x':'z';p[k]=Math.sign(p[k])*5.71;if(!a&&(!b.pilot||Math.hypot(b.pilot.corner.x,b.pilot.corner.z)>.28))cross(f,false,true)}
   floorCrash(f);const limit=b.venue===1?6.65:b.pilot?.corner.run||edge(p)>8.12||b.air&&prevY>.04?10.6:7.93
   p.x=clamp(p.x,-limit,limit);p.z=clamp(p.z,-limit,limit)
  }
 }
 if(!b.air&&a!==5)b.cleared=false;if(a===14&&b.air)b.outside=edge(p)>5.5
 if(b.room38){let speed=roomContact(f);if(speed>6&&!b.air){unlink(b);fall(b,1.5);damage(b,Math.round(speed),1,b.last);signal(b,5)}}
 b.floorY=deck(f)+(a===13&&b.perch37?(b.perch37-1.53)*Math.min(1,b.stepUp*.5):0)
 const u=b.air?clamp(1-b.air/b.flight,0,1):1,wave=Math.sin(u*Math.PI),base=b.floorY
 r.x=0;r.z=0;p.y=base+1.1
 if(a===8){
  const flop=b.link>=0?.07:.036
  const ricochet=b.air||b.link>=0?0:Math.max(0,b.impact-.14)*Math.sin((.42-Math.min(.42,b.impact))*11.2)*b.boost
  r.x=-1.55*u+(b.air&&b.amplitude>1?6.283*(1-u):0)+Math.sin(b.elapsed*14)*flop
  r.z=wave*1.23+b.torque*(1-u)+Math.sin(b.elapsed*8)*flop+ricochet*b.torque
  p.y=base+(b.originY-base)*(1-u)+.57+ricochet*.39+.53*(1-u)+4*u*(1-u)*b.amplitude+flop*Math.abs(Math.sin(b.elapsed*10))
 }else if(a===6){r.x=r.z=0}
 else if(a===7){r.x=1.13;p.y=base+1.38}
 else if(a===15){p.y=base+1.06;r.x=-.42}
 else if(a===5){const src=seats[b.link]?.bout;r.z=1.48*b.lift;p.y+=1.02*b.lift
  if(b.path&&src)p.y=base+pathAt(src,b.track).y
 }
 else if(a===11&&b.who!==1){const t=clamp(b.elapsed/.46,0,1);r.x=-6.283*t;p.y-=.39*Math.sin(t*Math.PI)}
 else if(a===13){p.y+=b.stepUp<=1?b.stepUp:1+(b.stepUp-1)*.53}
 else if(a===14){p.y=base+.7+(b.height===2?1.94:1.4)*(1-u)+4*u*(1-u)*b.amplitude;r.x=-1.53*Math.min(1,u*2.3)}
 else if(a===18){r.z=.47+.14*Math.sin(b.elapsed*21);r.x=.22;p.y-=.15;f.rotation.y=Math.atan2(-p.x,-p.z)}
 else if(a===17){p.y-=.38;r.x=-.34}
 if(b.clip&&(a===14||a===8)){
  const row=tracks[b.clip][1],t=b.phase
  let i=1;while(i<row.length-1&&t>row[i][0])i++
  const l=row[i-1],r=row[i],u=clamp((t-l[0])/(r[0]-l[0]),0,1),v=contacts[b.clip][0].t,step=clamp((t-.14)/(v-.14),0,1)
  p.y=base+.2+l[2]+(r[2]-l[2])*u+(b.heightAt||1.53)*(1-step*step)
 }
 if(a===14&&b.air&&hasRope(b,wall(p))){const q=Math.max(0,1-Math.abs(edge(p)-5)/1.15);p.y+=Math.max(0,2.53-p.y)*q*q*(3-2*q)*Math.min(1,b.air*9)}
 b.descent=Math.max(0,b.descent-6*dt,(a===5||a===8||a===14)&&!b.outside?(prevY-p.y)/dt:0)
 b.speed=speed(b);b.stride+=[1,.85,1.15][seats[0].bout.pilot?.corner.pace||0]*dt*b.speed*(b.who===3||b.who===4?1.92:2.25)
}
import {floorContacts} from './ground102.js'
function limit102(s){
 const b=s.bout
 if(b.room38){roomContact(s);return}
 if(b.outside&&!b.air&&!b.crossing){for(const [x,z,w,l] of [[0,6.6,1.56,.56],[7.45,-3.55,.6,1.24],[6.75,1.8,.56,.56],[-6.75,1.8,.56,.56]]){let dx=s.at.x-x,dz=s.at.z-z,px=w+.24-Math.abs(dx),pz=l+.24-Math.abs(dz);if(px>0&&pz>0){if(px<pz){s.at.x+=Math.sign(dx||1)*px;b.vx*=-.18}else{s.at.z+=Math.sign(dz||1)*pz;b.vz*=-.18}}}}
 if(b.outside){const cap=b.venue===1?6.65:b.pilot?.corner.run||edge(s.at)>8.12?10.6:7.93
 for(const k of ['x','z'])if(Math.abs(s.at[k])>cap){s.at[k]=Math.sign(s.at[k])*cap;if(b['v'+k]*s.at[k]>0)b['v'+k]*=-.14}
 if(edge(s.at)<5.69){const k=Math.abs(s.at.x)>Math.abs(s.at.z)?'x':'z';s.at[k]=Math.sign(s.at[k])*5.7}return}
 if(b.hex36){hexContact(s);return}
 for(const k of ['x','z'])if(Math.abs(s.at[k])>4.57&&hasRope(b,k==='x'?(s.at.x>0?'east':'west'):(s.at.z>0?'south':'north')))s.at[k]=Math.sign(s.at[k])*4.57
}
export function step(dt){
 standalone.frame(time.now)
 if(!dt)return
 const people=[]
 for(const p of having('player','corner'))if(p.player)people.push(p)
 if(!people.length)return
 // preserve occupied corner order even if the room's iteration order changes
 const seated=[];for(const s of seats)if(people.includes(s.bout.pilot))seated.push(s.bout.pilot)
 for(const p of people)if(!seated.includes(p))seated.push(p)
 const first=seats[0].bout,n=Math.max(2,seated.length)+(first.raid36&&seated.length<3?1:0)
 let restart=false,w=null
 for(let i=0;i<4;i++){
  const b=seats[i].bout
  if(!b)continue // reset supplies initial rating
  if(b.version!==3||b.mass!==masses[b.who]||b.active!==(i<n)||b.pilot!==(seated[i]||null))restart=true
  if(b.winner)w=b
 }
 if(w){w.elapsed+=dt;if(w.elapsed>4.8||w.elapsed>(seated.length>2?1.7:.4)&&seated.some(t=>t.corner.again102===w.round&&w.round>0))restart=true;else if(!restart)return}
 if(restart){for(const f of seats){f.bout.series36=false;f.bout.raid36=false;f.bout.falls36=0;f.bout.clock36=0}const round=first.round+1;for(let i=0;i<4;i++)reset(i,seated[i]||null,n,round);fresh();return}
 for(const f of seats){
  const b=f.bout,c=b.pilot?.corner
  if(!b.ready&&b.active&&!c?.castId&&c?.pick&&b.who!==c.pick-1){
   identity(b,c.pick-1);signal(b,17)
   if(!seats[1].bout.pilot&&!first.ready)identity(seats[1].bout,(b.who+1)%masses.length)
  }
 }
 if(!first.ready&&first.pilot){const v=first.pilot.corner.venue
 for(const obj of having('venue'))if(obj.venue!==v||first.venue!==v){obj.venue=v;obj.arena=!v;obj.arenaFans=!v;for(const t of seats){const b=t.bout;b.venue=v;b.mode=v?2:1;b.stip=0;b.north=b.south=b.east=b.west=v===1||v===3?1:0};setRing()}}
 for(const f of seats){const b=f.bout,c=b.pilot?.corner;if(!b.ready&&c){b.persona=c.castId;if(c.castId)identity(b,cast[c.castId-1][9])}}
 stockKit(first);configure();if(!first.ready&&first.pilot&&!first.pilot.corner.hex36&&cords[0].rotation.y===0)form36(false)
 if(!first.ready&&first.pilot){const c=first.pilot.corner;for(const o of having('door38'))o.door38=c.doors38
 let placed=false;for(const v of having('pane38')){if(v.pane38!==c.land38||!c.land38)destroy(v);else placed=true}
 if(!placed&&c.land38){const v=place(5,0,-1.9,false,2);v.props=c.land38===1?0:12;v.pane38=c.land38}
 for(const o of having('tower37'))o.tower37=c.high37
 for(const f of seats)f.bout.bonus37=0
 if(!c.base37){for(const o of having('loot'))if(o.loot.from===-3)destroy(o)}
 if(c.base37){let got=false;for(const o of having('loot'))if(o.loot.from===-3){got=true;o.props=o.loot.kind=[0,1,4,5][c.base37];tune38(o,c);o.loot.skin37=c.custom37}if(!got){const o=place([0,1,4,5][c.base37],-1.7,1);o.loot.from=-3;tune38(o,c);o.loot.skin37=c.custom37}}
 if(first.hex36!==c.hex36||cords[4].cord!==(c.hex36?0:1)||c.hex36&&cords[0].rotation.y!==0)form36(c.hex36)
 if(!first.series36&&c.series36){first.series36=true;for(const s of seats){s.bout.mode=0;s.bout.stip=0}}else if(!c.series36)first.series36=false}
 if(first.ready&&!first.series36&&!first.raid36&&first.pilot?.corner.raid36&&seated.length<3&&!first.out){first.clock36+=dt;if(first.clock36>12){first.raid36=true;reset(2,null,3,first.round);const guest=seats[2];guest.bout.ready=true;guest.at.x=4;guest.at.z=-3.4;signal(guest.bout,13);cheer(22)}}
 if(!first.ready&&first.pilot&&first.format35!==(first.series36?0:first.pilot.corner.format35)){const mode=first.series36?0:first.pilot.corner.format35;for(const t of seats)t.bout.format35=mode
 for(const o of having('bin35'))destroy(o)
 if(mode===3)spawn({at:[1,6.75,-1.24,0],size:[1,1,1],bin35:true,passable:true})
 for(const k of sides)first[k]=mode===2?5:0;setRing()
 }
 if(!first.ready&&first.hex36&&cords[0].cord!==0)form36(true)
 stageTour(seats,place);book39(seats,identity)
 if(!first.ready&&first.pilot){const c=first.pilot.corner
 for(const s of seats)if(s.bout.active){const b=s.bout;if(c.isle){b.room38=4;if(b.pilot&&c.path46[c.arc]===1)b.heat=Math.max(20,b.heat);b.stip=b.format35=0;b.mode=1;b.outside=b.apron=false
 if(!b.pilot&&c.climb122){b.persona=0;identity(b,(first.who+1+(c.tower122+c.wins122[c.tower122])%5)%6)}else if(!b.pilot){const j=c.arc,stage=c.chapters[j];b.persona=j===0&&stage>=4?1328:j===4&&stage===3?3:0;identity(b,b.persona===1328?4:b.persona===3?3:(first.who+1+stage+c.wins46[j])%6)}
 }else if(b.room38===4){b.room38=0;if(!b.pilot)b.persona=0}}}
 if(!seats[1].bout.pilot&&(first.ready||first.pilot?.corner.seq!==first.seen))seats[1].bout.ready=true
 for(const f of seats)if(playing(f)){fight(f,dt);observe(f)}
 let count=0,last=null
 for(const f of seats){if(!playing(f))continue
  count++;last=f;const b=f.bout
    travel(f,dt);if(b.room38)continue;deskEdge(f)
  if(b.stip)railHeight(f)
  if(b.format35===2&&b.burn35>0&&b.hp<35){eliminate(b);count--}
  if(b.format35===3&&b.outside&&b.action===8&&Math.hypot(f.at.x-6.75,f.at.z)<1.6){eliminate(b);count--}
 }
 // Iterated mass-weighted projection after integration. Linked and aerial poses own their spacing.
 for(let pass=0;pass<5;pass++)for(let i=0;i<4;i++){const f=seats[i],b=f.bout;if(!playing(f)||!b.ready||b.air||b.link>=0||b.crossing||b.passMove||![0,1,2,4,6,10,12,19].includes(b.action))continue
 for(let j=i+1;j<4;j++){const o=seats[j],q=o.bout;if(!playing(o)||q.air||q.link>=0||q.crossing||q.passMove||q.roof!==b.roof||q.outside!==b.outside||q.room38!==b.room38||![0,1,2,4,6,10,12,19].includes(q.action))continue
 const d=dist(o,f),gap=b.action===0&&q.action===0?1.22:.83;if(d>=gap)continue
 const x=d?(o.at.x-f.at.x)/d:1,z=d?(o.at.z-f.at.z)/d:0,push=(gap-d)*.5,v=Math.max(0,(b.vx-q.vx)*x+(b.vz-q.vz)*z)*.5
 for(const s of [f,o]){const dir=2*(s===o?b.mass:-q.mass)/(b.mass+q.mass);s.at.x+=dir*x*push;s.at.z+=dir*z*push;s.bout.vx+=dir*x*v;s.bout.vz+=dir*z*v;if(b.room38)roomContact(s)
 else if(!s.bout.outside&&!s.bout.apron&&!s.bout.roof&&!s.bout.cleared){if(s.bout.hex36)hexContact(s);else for(const k of ['x','z'])if(Math.abs(s.at[k])>4.57&&hasRope(s.bout,k==='x'?(s.at.x>0?'east':'west'):(s.at.z>0?'south':'north'))){const sign=Math.sign(s.at[k]),axis=k==='x'?'vx':'vz',outward=s.bout[axis]*sign;s.at[k]=sign*4.57;if(outward>0){if(pass===0)fling(cords,s,k,sign,outward);s.bout[axis]=0}}}}
 }}
 for(let k=0;k<6;k++)floorContacts(seats,limit102)
 for(const f of seats)if(ready(f)){if(!f.bout.action&&!f.bout.air)f.bout.speed=Math.hypot(f.bout.vx,f.bout.vz);if(f.bout.venue===1&&f.bout.hp<=0)eliminate(f.bout);else settleBack(f,dt)}
 for(const f of seats)if(ready(f)){
  const t=closest(f,2),pin=procedural(f,t,dt)
  if(pin&&!f.bout.standingOnly){floorHold(f,t,false,pin,true);cheer(8)}
 }
 canvas52(seats,dt)
 cascade(first,dt)
 if(!first.room38){springs(cords,seats,dt);propsTick(dt)}
 if(count===0){const round=first.round+1;for(let i=0;i<4;i++)reset(i,seated[i]||null,n,round);fresh();return}
 if(count===1){const chief=first.pilot?.corner;if(chief?.series119===2){chief.show119=(chief.show119+1)%pack.shows.length;chief.series119=0}last=seats.find(playing)||last;const b=last.bout;
 if(first.series36&&n===2&&++b.falls36<2){let scores=seats.map(f=>f.bout.falls36),round=first.round+1,mode=scores[0]+scores[1]===1?1:2;for(let i=0;i<4;i++){reset(i,seated[i]||null,n,round);let a=seats[i].bout;a.falls36=scores[i];a.mode=mode;a.series36=true;a.stip=0}fresh();return}if(first.series36&&chief?.series119===1&&b.slot===0)chief.seriesWins122++;if(first.room38===4)for(const s of seats){const q=s.bout.pilot?.corner;if(q&&s.bout.active){const won=s.bout.slot===b.slot;if(won&&q.climb122){const i=q.tower122;if(++q.wins122[i]>=towers[i].nodes)q.climb122=q.isle=false}q.xp120+=won?50:15;q.mom120+=won?8:-8;q.life120+=won?5:15}}
 if(b.gear)drop(seats[b.slot]);b.winner=true;for(const s of seats)if(s!==last&&s.bout.active&&s.bout.out&&dist(s,last)<1.3){const p=last.at;p.x=s.at.x+(s.at.x>0?-1.42:1.42)}result39(seats,b);reportFightResult(seats,b);finishCard(seats,last);act(b,9);signal(b,13);last.rotation=[0,3.14,0];last.at.y=b.roof?4.1:deck(last)+1.1}
}
