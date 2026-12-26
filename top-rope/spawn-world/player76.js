import {countTime} from './covers.js'
import {base90,add90,relabel90} from "./reach90.js"
import {foot85,start85} from './cast83.js'
import {deflect52} from './spring52.js'
import {starts84,floor84} from './cast83.js'
let mat84
import {service81,dock81,play81} from "./companion81.js"
import {mesh83,tiles83,tex83,offsets,pages} from './cast83.js'
import {grip79} from "./grip81.js"
import {companion81,face79,cues} from './manifest81.js'
export const local=true
export const schema={left89:"vec3f",right89:"vec3f",plane98:'f32',sole87:'vec2f',lift86:'vec2f',tone:'u8',look:'u8',first:'u32',row:'u16',kind:'u8',count:'u32',high:'u8',grasp:'bool'}
export const bounds=5
export const vertexCount=3,instances='player76_count'
export const pointerEvents='none'
const high79=new Map(face79.map((s,i)=>[s,i]))
const data=new Uint32Array(mesh83[1]/4),bones=new Float32Array(cues.length*176)
import {seed86} from './seed86.js'
function bytes86(text){const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',out=new Uint8Array(Math.floor(text.replace(/=+$/,'').length*3/4));let bits=0,value=0,i=0;for(let j=0;j<text.length;j++){const ch=chars.indexOf(text[j]);if(ch<0)break;value=value*64+ch;bits+=6;if(bits>=8){bits-=8;out[i++]=value>>bits;value&=(1<<bits)-1}}return out}
for(let i=0;i<3;i++)new Uint8Array(data.buffer).set(bytes86(seed86[i]),[0,4215820*4,5983384*4][i]);const startBones86=new Int16Array(bytes86(seed86[3]).buffer),low86=new Int16Array(bytes86(seed86[4]).buffer);for(let i=0;i<bones.length;i++)bones[i]=startBones86[i]/8192
const extra90=new Int16Array(bytes86(add90).buffer)
function tag90(){for(const f of relabel90)data[5983384+f]=26}
tag90()
function extend90(id,f){for(let j=0;j<6;j++)bones[id*176+(j<3?76:105)+j]+=extra90[6*(base90[id]+f)+j]/8192}
for(let i=0;i<cues.length;i++)extend90(i,0)
export const textures={castArt83:{source:tex83}}
import {preview87} from './preview87.js'
export const buffers={mini87:new Uint32Array(bytes86(preview87).buffer),skinData76:data,skinPose76:bones}
import {lens78} from './recovercam78.js'
const seat78=k=>k!==8&&k!==9&&k!==19
const ready=new Map(),retry=new Map(),cast=[],played=new Map(),seen=new Set(),faults=new Map()
const host={t:0,round:-1,index:0,live:false},official={t:0,index:0},tracks=Array.from({length:30},()=>[])
for(let i=0;i<cues.length;i++)tracks[cues[i][2]].push(i)
export const show76={on:false,t:0}
let built=false,watch=0,beat=-1,needs76=false
function fetch76(id){
 if(ready.has(id)||watch<(retry.get(id)||0))return
 ready.set(id,null)
 const [path,size]=id==='mesh'?mesh83:id==='both'?foot85:id==='floor'?floor84:pages[id]
 files.bytes(path).then(v=>{
  if(!v||v.byteLength<size+36||v[0]!==80||v[1]!==75)throw Error('Incomplete stored ZIP')
  const start=30+v[26]+256*v[27]+v[28]+256*v[29];if(v.length<start+size)throw Error('Short data entry')
  const bytes=v.slice(start,start+size);if(id==='mesh'){new Uint8Array(data.buffer).set(bytes);tag90();gpu.writeBuffer(data);built=true;ready.set(id,true)}else ready.set(id,new Int16Array(bytes.buffer,bytes.byteOffset,size/2))
  faults.delete(id)
 }).catch(e=>{ready.delete(id);retry.set(id,watch+.5);faults.set(id,String(e))})
}
function sample(id,age){
 let [hash,src,k,,,n,rate]=cues[id],[page,start]=offsets[id],a=ready.get(page);if(!a)return false
 play81(hash,age,companion81[hash])
 const frame=Math.min(n-1,Math.max(0,Math.floor(age*rate+1e-6))),p=start+176*frame,off=start+n*176,base=off+2*(n+1),loc=(f)=>(a[off+2*f]&65535)+65536*(a[off+2*f+1]&65535)
 if(played.get(id)===frame&&(seat78(k)||(k===9?host:official).d?.player76.row===id))return true
 if(played.has(id)&&played.get(id)!==frame){
  seen.add(hash)
  // Signal the actor only; raw companion clocks are independently observed.
 }
 played.set(id,frame);needs76=true
 let ix=176*id
 for(let i=p;i<p+176;i+=8){for(let j=0;j<7;j++)bones[ix++]=a[i+j]/8192;bones[ix++]=0}
 extend90(id,frame)
 return true
}
function person(id,x,y,z,yaw,scale,look,tone=0){let k=cues[id][2];return spawn({player76:{row:id,kind:k,look,tone,first:tiles83[look][0],count:tiles83[look][1]},passable:true,at:[1,x,y,z],size:[scale,scale,scale],rotation:[0,yaw,0]})}
function hide(a){if(a===host)drop79();if(a.d){destroy(a.d);a.d=null}}
function duration(i){return cues[i][5]/cues[i][6]}
function seats(club){
 for(let v of cast)hide(v);cast.length=0
 let seed=1776;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let rows=cues.map((r,i)=>i).filter(i=>seat78(cues[i][2]));for(let i=rows.length-1;i;i--){let j=Math.floor(rand()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
 // Keep neighboring seats different using only actual rig choices, never palette changes.
 let front=3
 for(const k of [22,17,25,18,20,14,16,28,27,29]){const close=rows.findIndex((id,i)=>i>front&&cues[id][2]===k);if(close>0){[rows[close],rows[front]]=[rows[front],rows[close]];front+=3}}
 const sourcePerson=[0,1,2,3,4,5,6,7,1,11,10,11,12,13,1,0,1,17,18,19,3,3,3,3,12,13,6,4,28,29]
 let n=0,previous=-1,prior=-1
 for(let j=0;j<(club?1:17);j++)for(let side of [2,1,3,0]){
  const a=side*Math.PI/2,c=Math.cos(a),s=Math.sin(a),z=club?7.52:8.95+j*.74
  for(let i=-(club?6.3:z-.52)+rand()*.35;i<(club?6.55:z-.5);i+=.79+rand()*.07){
   if(!club&&Math.abs(Math.abs(i)-z*.46)<.62)continue
   const x=i+rand()*.055,h=club?-1.245:-1.245+.359*j,u=z+rand()*.06
   let ix=n%rows.length
   const distinct=q=>sourcePerson[q]!==sourcePerson[previous]&&sourcePerson[q]!==sourcePerson[prior];if(!distinct(cues[rows[ix]][2])){for(let next=ix+1;next<rows.length;next++)if(distinct(cues[rows[next]][2])){let old=rows[ix];rows[ix]=rows[next];rows[next]=old;break}}
   let id=rows[ix];if(cues[id][2]===14&&n>=rows.length)id=rows[(ix+1)%rows.length];n++;prior=previous;previous=cues[id][2];cast.push({tier:j,seat:n-1,id,only:n<=rows.length?id:-1,x:c*x-s*u,y:h,z:s*x+c*u,a:Math.atan2(s*u-c*x,-s*x-c*u),scale:(previous>=17&&previous<20?.89:1)*(.865+.155*rand()),rank:rand()})
  }
 }
 // Physical seat numbers form a permutation; preserve each number once.
 for(let v of cast)v.adj=[]
 for(let i=0;i<cast.length;i++)for(let j=i+1;j<cast.length;j++){
 const v=cast[i],q=cast[j];if((v.x-q.x)**2+(v.z-q.z)**2<2.25){v.adj.push(q);q.adj.push(v)}}
 const ok=(a,b)=>!a.adj.some(q=>q!==b&&q.seat%32===b.seat%32)
 for(let v of cast)if(!ok(v,v))for(let q of cast)if(q!==v&&q.seat%32!==v.seat%32&&ok(v,q)&&ok(q,v)){let n=v.seat;v.seat=q.seat;q.seat=n;break}
 for(let v of cast){v.near89=v.adj.filter(q=>q.seat>v.seat);v.adj=null}
}
function sole84(d){const {row,look}=d.player76,l=look<32?0:look<47?32:47,w=l===0?32:l===32?15:5
 return ready.get('floor')[starts84[row]+played.get(row)*w+look-l]/20000*d.size.y}
let mic79
function drop79(){if(mic79){destroy(mic79);mic79=null}}
function point83(id,b,x,y,z){
 const i=id*176+b*8,u=bones[i],v=bones[i+1],w=bones[i+2],r=bones[i+3],a=v*z-w*y+x*r,c=w*x-u*z+y*r,d=u*y-v*x+z*r
 return [x+2*(v*d-w*c)+bones[i+4],y+2*(w*a-u*d)+bones[i+5],z+2*(u*c-v*a)+bones[i+6]]
}
function handle79(){
 if(!host.d){drop79();return}
 const d=host.d,id=d.player76.row,grip=grip79[cues[id][0]]
 if(!grip||d.player76.look===51||host.t<.36){drop79();return}
 // Announcer presentation only. Replay the unassigned base orientation relative to the hand,
 // not as extra wrist bend. Its object ID is unknown. Separate clock: 451 records at 60 Hz.
 const fine=cues[id][0]==='3964293EC54B3A84'
 const index=fine?Math.min(450,Math.floor(host.t*60+1e-6)):played.get(id)||0
 if(fine){host.micFrame=index}
 else host.micFrame=undefined
 const i=index*6,turn=d.rotation.y,co=Math.cos(turn),si=Math.sin(turn)
 if(!mic79)mic79=spawn({passable:true,handheld79:true,size:[.214,.214,.214],at:[1,0,0,0],rotation:[0,0,0]})
 const [x,y,z]=point83(id,13,-.80314,1.33448,.13),h=d.size.y
 const [a,b,c]=point83(id,13,-.76161,1.36750,1.13),len=Math.hypot(a-x,b-y,c-z),u=(a-x)/len,v=(b-y)/len,w=(c-z)/len
 const frame86=played.get(id)||0,slot86=d.player76.look
 const glide=(lo,hi,mm)=>mm*.001*Math.max(0,Math.min(1,(frame86-lo)/8,(hi-frame86)/8))
 const shift=id===742?(slot86===50?glide(0,25,98):slot86===49?glide(3,23,65):0):id===757?glide(38,55,48):id===762&&slot86===50?glide(2,24,65):0
 const grip86=.092+shift
 const X=x*h-u*grip86,Y=y*h-v*grip86,Z=z*h-w*grip86
 mic79.at.x=d.at.x+co*X+si*Z;mic79.at.y=d.at.y+Y;mic79.at.z=d.at.z-si*X+co*Z
 mic79.rotation.y=turn+Math.atan2(u,w);mic79.rotation.x=Math.acos(v)
}
let last=-1,begin=-1,roll=0
function actor(a,id,x,z,yaw){
 if(!sample(id,a.t))return
 const look=a===official?32+(a.round83||0)%15:47+(a.index+3)%5
 if(a.d&&a.d.player76.look!==look)hide(a)
 if(!a.d)a.d=person(id,x,.002,z,yaw,a===official?.91:.94,look)
 else if(a.d.player76.row!==id){a.d.player76.row=id;a.d.player76.grasp=!!grip79[cues[id][0]]}
 a.d.at.x=x;a.d.at.z=z
 const row=a.d.player76.row,lo=a===official?32:47,arr=ready.get('both'),start=start85[row]+6*(played.get(row)*(lo===32?15:5)+look-lo),sc=a.d.size.y,si=Math.sin(a.d.rotation.y),co=Math.cos(a.d.rotation.y)
 const delta=yaw-a.d.rotation.y;a.d.rotation.y+=Math.max(-.085,Math.min(.085,Math.atan2(Math.sin(delta),Math.cos(delta))))
 const ca=Math.cos(a.d.rotation.y),sa=Math.sin(a.d.rotation.y),support=[]
 for(let j=start;j<start+6;j+=3){const dx=sc*arr[j]/10000,dz=sc*arr[j+2]/10000,p={x:x+ca*dx+sa*dz,z:z-sa*dx+ca*dz};support.push(a.d.player76.plane98+(mat84&&!a.d.player76.plane98?deflect52(mat84,p):0)-sc*arr[j+1]/20000)}
 a.d.player76.sole87.x=arr[start+1]/20000;a.d.player76.sole87.y=arr[start+4]/20000
 const root=Math.max(...support);a.d.at.y=root
 a.d.player76.lift86.x=(support[0]-root)/sc;a.d.player76.lift86.y=(support[1]-root)/sc
}
// Count: use the active official's baked distal vertices, not the nominal palm thickness.
// Cache indices per appearance. Only two adjacent joint IDs influence these vertices.
const digits109=new Map(), floats109=new Float32Array(data.buffer)
function contact109(d,row,ca,sa){
 const {first,count,look}=d.player76,sc=d.size.y
 let points=digits109.get(look)
 if(!points){
  const set=new Set()
  for(let i=4215820+first,end=i+count*3;i<end;i++){
   const k=data[i]*10
   if(Math.abs(floats109[k])>=.68&&floats109[k+1]>1.22)set.add(k)
  }
  points=Array.from(set);digits109.set(look,points)
 }
 const low=[Infinity,Infinity],at=d.at,ox=at.x,oy=at.y,oz=at.z,point={x:0,z:0}
 for(const k of points){
  const X=floats109[k],Y=floats109[k+1],Z=floats109[k+2],side=X>0?0:1
  let x=0,y=0,z=0,w=0,u=0,v=0,r=0,t=0,joints=data[k+3],weights=data[k+7]
  const ref=row*176+(joints&255)*8
  for(let j=0;j<4&&weights;j++,weights>>>=8,joints>>>=8){
   const b=row*176+(joints&255)*8,A=bones[b],B=bones[b+1],C=bones[b+2],D=bones[b+3],a=bones[b+4],e=bones[b+5],f=bones[b+6]
   const h=(weights&255)*(A*bones[ref]+B*bones[ref+1]+C*bones[ref+2]+D*bones[ref+3]<0?-1:1)
   x+=A*h;y+=B*h;z+=C*h;w+=D*h
   u+=(a*D+e*C-f*B)*h;v+=(e*D+f*A-a*C)*h;r+=(f*D+a*B-e*A)*h;t-=(a*A+e*B+f*C)*h
  }
  const div=1/Math.max(.0001,x*x+y*y+z*z+w*w),a=y*Z-z*Y+w*X,b=z*X-x*Z+w*Y,c=x*Y-y*X+w*Z
  const height=oy+sc*(Y+(2*(z*a-x*c)+v*w-y*t+z*u-x*r)*div)
  if(height-.08>=low[side])continue
  const dx=sc*(X+(2*(y*c-z*b)+u*w-x*t+y*r-z*v)*div),dz=sc*(Z+(2*(x*b-y*a)+r*w-z*t+x*v-y*u)*div)
  point.x=ox+ca*dx+sa*dz;point.z=oz+ca*dz-sa*dx
  low[side]=Math.min(low[side],height-(mat84?deflect52(mat84,point):0))
 }
 return low
}
export function step(dt){
 watch+=dt
 if(!built)fetch76('mesh');fetch76('floor');fetch76('both');for(let page of Object.keys(pages))fetch76(page)
 let fighters=[],home=null,c,venue=0,enabled=false
 for(let f of having('bout','at'))if(f.bout.active){fighters.push(f);if(!f.bout.slot)home=f;if(f.bout.pilot?.player===me)c=f.bout.pilot.corner}
 if(!home||!c)return
 const b=home.bout;venue=b.venue;enabled=venue===1||(!venue&&!home.bout.pilot?.corner.sets[9]);const main=venue===0&&!b.room38,live=fighters.some(f=>f.bout.ready||f.bout.winner)


 // Cycle the exact banks in order. Keep first-shot assets ahead of the rest of the broadcast.
 for(let k of Object.keys(pages))if(watch>Number(k.slice(1))*.045)fetch76(k)
 fetch76('both');fetch76('floor');const loaded86=!!(ready.get('both')&&built&&ready.get('floor'))
 for(let t of having('spring52'))mat84=t.spring52
 if(venue!==last){seats(venue===1);last=venue}
 if(begin<0)begin=watch
 const fans=enabled&&!b.room38&&!(b.pilot?.corner.dojoBout&&!b.pilot.corner.venue&&!b.pilot.corner.kit[0])
 service81(watch,dt,fans)
 if(loaded86&&fans&&beat!==Math.floor(watch*60)){
  // Spread the 20 Hz seat streams across the three 60 Hz phases, but catch up on a slow frame.
  const tick=Math.floor(watch*60),skip=beat<0?3:tick-beat
  for(let k=0;k<tracks.length;k++)if(seat78(k))for(let id of tracks[k])if((tick+id)%3<skip)sample(id,(watch+id*.837)%duration(id))
  beat=tick
 }
 for(let v of cast){
  const id=v.id
  if(!fans||mainCamera?.guard95?.light&&v.rank>.53&&v.id!==v.only||v.rank>Math.min(1,(pointer.touch?.24:.34)+detail*(pointer.touch?.29/Math.max(.01,detail):.58))&&v.id!==v.only ){hide(v);continue}
  if(!v.d)v.d=person(id,v.x,v.y,v.z,v.a,.84*v.scale,v.seat*7%32,(v.seat+Math.floor(v.seat/32)*3)%9)
  v.d.at.y=v.y-(played.has(id)?sole84(v.d):low86[id*32+v.d.player76.look]/20000*v.d.size.y)
 }
 if(fans)palms89()
 if(mainCamera)mainCamera.pool95=loaded86
 if(!loaded86)return
 // Separate staging by exact source, never promote an unlabeled pre-match shot to a named role.
 const pre=tracks[9],refs=tracks[19],upright103=[503,504,505,506,507,508,509,510,635,640,642,644,645,647,650,651,652,653,656,658,659,662,666,667,676,677,678,679,680,682,683,684,692,697,698,700,701,702,703,705,707,708,709,712,721,725,728,729]
 if(host.round!==b.round){official.round83=(official.round83??-1)+1;if(host.round>=0)host.index=(host.index+1)%pre.length;host.round=b.round;host.t=0;host.live=false;official.t=0;official.index=(official.index+(official.d?1:0))%refs.length;hide(official);hide(host)}
 if(live)host.live=true
 const expose=main&&!c.parade&&!c.clean&&!c.editing&&!c.panel&&!c.casting&&!c.lens
 let pi=pre[host.index]
 show76.on=!!(expose&&!host.live&&ready.get(offsets[pi][0]))
 if(show76.on){
  host.t+=dt;if(host.t>=duration(pi)){play81(cues[pi][0],duration(pi),companion81[cues[pi][0]]);host.t=0;host.index=(host.index+1)%pre.length;pi=pre[host.index];if(!ready.get(offsets[pi][0])){hide(host);show76.on=false}}
  show76.t+=dt
  show76.general=cues[pi][1]===3
  if(show76.on){
   if(show76.general)actor(host,pi,-.08,-1.06,.24)
   else actor(host,pi,0,-.08,0)
  }
 }else{hide(host);show76.t=0}
 if(main&&(live||show76.on)&&!c.editing&&!b.winner){
  // Preserve all rehearsal streams. Keep floor reactions off the feet of a standing official.
  const standing=true // Only the explicit cover branch plays floor work. Keep rehearsal tracks in the source bank.
  const refAt=i=>standing&&!upright103.includes(refs[i])?upright103[i%upright103.length]:refs[i]
  let id=refAt(official.index);if(ready.get(offsets[id][0])){official.t+=dt;if(official.t>duration(id)){play81(cues[id][0],duration(id));official.index=(official.index+1)%refs.length;id=refAt(official.index);official.t=0}
  if(!official.z){official.z=-2.28;official.x=1.27}
  let x=0,z=0
  for(let f of fighters){x+=f.at.x;z+=f.at.z}x/=fighters.length;z/=fighters.length
  let want=live?Math.max(-2.65,Math.min(2.65,x*.66+.3)):1.27
  for(let f of fighters)if(Math.abs(f.at.z-official.z)<1.38&&Math.abs(f.at.x-want)<1.18)want=f.at.x+(f.at.x>official.x?-1.45:1.45)
  const cover=fighters.find(f=>f.bout.action===7&&f.bout.link>=0&&!f.bout.outside),under=cover&&fighters.find(f=>f.bout.slot===cover.bout.link)
  if(under&&ready.get(offsets[643][0])&&ready.get(offsets[648][0])){
   const h=cover.bout,age=h.coverAge,period=countTime(h),cycles=Math.max(0,(age-(h.cover>=13?.36:.18))/period)
   // 16949F86984E9B42: measured downswing to the canvas at frame 20. Replay the swing, not a second official.
   // Hold the knee down for the repeated strokes with the sampled 2027BAEAF44CC7E8 swing.
   const stroke=cycles<=1?643:648,frame=cycles<=1?20*cycles:18-16*Math.sin(Math.PI*(cycles%1))**2
   if(!official.atFall||age<dt*1.5){official.atFall=true;official.side=under.at.z < -3?1:-1;official.offset=under.at.x>2?-1:1}
   x=under.at.x;z=under.at.z
   const ease=1-Math.exp(-dt*9),tx=x+official.offset*.87,tz=z+official.side*1.04
   official.x+=(tx-official.x)*ease;official.z+=(tz-official.z)*ease
   const resume=official.t;official.t=frame/cues[stroke][6];actor(official,stroke,official.x,official.z,Math.atan2(x-official.x,z-official.z));official.t=resume
   if(official.d){const d=official.d,sc=d.size.y,ca=Math.cos(d.rotation.y),sa=Math.sin(d.rotation.y)
    const a=[9,13].map(j=>{const [X,Y,Z]=point83(stroke,j,j===9?.789:-.789,1.368,.125),p={x:d.at.x+sc*(ca*X+sa*Z),z:d.at.z+sc*(ca*Z-sa*X)};return d.at.y+sc*Y-.035-(mat84?deflect52(mat84,p):0)})
    const skin109=contact109(d,stroke,ca,sa)
    const corrected=a.map((proxy,i)=>{const gap=Number.isFinite(skin109[i])?skin109[i]:proxy,hand=i?d.player76.right89:d.player76.left89,atBeat=cycles>.9&&Math.abs(cycles-Math.round(cycles))<.07&&gap===Math.min(...skin109),shift=Math.max(atBeat?-.04:0,Math.min(.075,-gap));hand.y=shift/sc;return gap+hand.y*sc})
    d.count104=[cycles,stroke,played.get(stroke),...corrected]}

  }else{
   if(official.d){official.d.player76.left89.y=0;official.d.player76.right89.y=0}
   official.atFall=false;official.z+=Math.max(-2.2*dt,Math.min(2.2*dt,-2.28-official.z));want=Math.max(-2.8,Math.min(2.8,want));official.x+=Math.max(-1.9*dt,Math.min(1.9*dt,want-official.x));actor(official,id,official.x,official.z,Math.atan2(x-official.x,z-official.z))}}
 }else hide(official)
 handle79()
 if(needs76){gpu.writeBuffer(bones);needs76=false}
 home.live76={start85,tiles83,dock81,lens78,seen,played,cues,faults,cast,host,official,tracks,ready,companion81,mic79}
}
export const canvas87=having('spring52')
export const shader=`
var<storage,read> mini87:array<u32>;
fn height87(k:Thing,x:vec2f)->f32{var d=spring52_deck(k);for(var j=0u;j<4u;j++){let v=x-vec2f(spring52_x(k,j),spring52_z(k,j));d+=spring52_sink(k,j)*exp(-1.65*dot(v,v));}return clamp(d,-.08,.08);}
struct Person76 {p:vec3f,joints:u32,n:vec3f,w:u32}
struct Joint76 {q:vec4f,t:vec4f}
var<storage,read> skinData76:array<u32>;
var<storage,read> skinPose76:array<Joint76>;
struct VertexOutput{at:vec3f,normal:vec3f,uv:vec2f,code:f32,bind85:vec3f}
fn vertex(v:VertexInput,k:Thing,ix:u32)->VertexOutput{
 let slot=u32(player76_row(k));let index=skinData76[4215820u+u32(player76_first(k))+ix*3u+v.vertexIndex%3u]*10u;
 let u=Person76(bitcast<vec3f>(vec3u(skinData76[index],skinData76[index+1u],skinData76[index+2u])),skinData76[index+3u],bitcast<vec3f>(vec3u(skinData76[index+4u],skinData76[index+5u],skinData76[index+6u])),skinData76[index+7u]);let weight=unpack4x8unorm(u.w);
 let root=slot*22u;let id=(vec4u(u.joints)>>vec4u(0,8,16,24))&vec4u(255u);
 let ref=skinPose76[root+id.x].q;
 var a=vec4f(0.);var b=vec4f(0.);
 for(var j=0u;j<4u;j++){
 let m=skinPose76[root+id[j]];let h=select(-weight[j],weight[j],dot(m.q,ref)>=0.);
 a+=m.q*h;b+=vec4f(m.t.xyz*m.q.w+cross(m.t.xyz,m.q.xyz),-dot(m.t.xyz,m.q.xyz))*h;
 }
 let div=1./max(.0001,dot(a,a));
 var p=u.p+(2.*cross(a.xyz,cross(a.xyz,u.p)+u.p*a.w)+b.xyz*a.w-a.xyz*b.w+cross(a.xyz,b.xyz))*div;
 if(player76_look(k)<32.){if(u.p.y>1.48 && abs(u.p.x)<.17 && u.p.y<1.69){let seam=1.-smoothstep(.055,.115,abs(u.p.y-1.575));p+=.003*seam*(u.n+2.*cross(a.xyz,cross(a.xyz,u.n)+u.n*a.w)*div);}
 // Keep full reach. Bring tucked arms around the chest in its own moving frame.
 if(abs(u.p.x)>.234 && u.p.y>1.22){
 let chest88=skinPose76[root+3u];let q88=normalize(chest88.q);let z88=vec3f(0.,0.,1.);let front88=z88+2.*cross(q88.xyz,cross(q88.xyz,z88)+q88.w*z88);
 let axis88=vec3f(1.,0.,0.);let side88=axis88+2.*cross(q88.xyz,cross(q88.xyz,axis88)+q88.w*axis88);
 let origin88=vec3f(0.,1.42,-.019);let mid88=origin88+2.*cross(q88.xyz,cross(q88.xyz,origin88)+q88.w*origin88)+chest88.t.xyz;
 let arm88=smoothstep(.234,.5,abs(u.p.x));let tucked88=1.-smoothstep(.18,.42,abs(dot(p-mid88,side88)));
 // Keep wrist reach; offset only the tucked elbow, not the hand.
 let elbow89=1.-smoothstep(.50,.64,abs(u.p.x));
 p+=arm88*tucked88*elbow89*(front88*.04+side88*sign(u.p.x)*.037);
 p+=smoothstep(.35,.64,abs(u.p.x))*select(player76_right89(k),player76_left89(k),u.p.x>0.);
 }}
 if(player76_look(k)==1. && abs(u.p.x)>.30 && abs(u.p.x)<.44 && u.p.y>1.37){let coord89=bitcast<vec2f>(vec2u(skinData76[index+8u],skinData76[index+9u]));if(coord89.x<.21){p+=.003*(u.n+2.*cross(a.xyz,cross(a.xyz,u.n)+u.n*a.w)*div);}}
 if(player76_look(k)==1.){
 let st90=bitcast<vec2f>(vec2u(skinData76[index+8u],skinData76[index+9u]));
 if(st90.x>.5 && u.p.y<1.634 && abs(u.p.x)<.16){let bias90=1.-smoothstep(1.575,1.634,u.p.y);let local90=vec3f(-.19*u.p.x,0.,-.22*u.p.z)*bias90;p+=local90+2.*cross(a.xyz,cross(a.xyz,local90)+local90*a.w)*div;}
 }
 if(player76_look(k)<32. && u.p.y>.85 && u.p.y<1.18){let pelvis91=skinPose76[root];let q=pelvis91.q;let hip91=u.p+2.*cross(q.xyz,cross(q.xyz,u.p)+q.w*u.p)+pelvis91.t.xyz;let hem91=smoothstep(.85,.938,u.p.y)*(1.-smoothstep(1.,1.18,u.p.y));p.y=mix(p.y,hip91.y,hem91*.62);}
 if(abs(u.p.x)<.285 && u.p.y>1.48 && u.p.y<1.705){
 let chest93=skinPose76[root+3u];let r93=normalize(chest93.q);let y93=vec3f(0.,1.,0.);let up93=y93+2.*cross(r93.xyz,cross(r93.xyz,y93)+r93.w*y93);
 let f93=smoothstep(1.48,1.612,u.p.y)*(1.-smoothstep(1.66,1.705,u.p.y))*smoothstep(.03,.09,abs(u.p.x))*(1.-smoothstep(.207,.285,abs(u.p.x)));
 if(player76_look(k)==40. || player76_look(k)==42.){let axis=vec3f(1.,0.,0.);let right=axis+2.*cross(r93.xyz,cross(r93.xyz,axis)+r93.w*axis);let x=dot(right,p-chest93.t.xyz);p+=right*.024*sign(x)*smoothstep(.12,.18,abs(x))*(1.-smoothstep(.22,.3,abs(x)))*(1.-smoothstep(1.52,1.60,dot(up93,p-chest93.t.xyz)));}
 let cap106=select(1.,1.-smoothstep(.121,.225,abs(u.p.x)),player76_look(k)>=47.);
 p+=up93*f93*max(0.,1.691-dot(up93,p-chest93.t.xyz))*.94*cap106;
 if(player76_look(k)==36. || player76_look(k)==49. || player76_look(k)==50.){
  let label112=skinData76[5983384u+u32(player76_first(k))/3u+ix]&7u;
  let tuck112=smoothstep(.083,.135,abs(u.p.x))*(1.-smoothstep(.215,.28,abs(u.p.x)))*smoothstep(1.5,1.595,u.p.y)*(1.-smoothstep(1.666,1.70,u.p.y));
  if(label112==1u){p-=up93*select(.034,.064,player76_look(k)==36.)*tuck112;}
 }
 }
 if(player76_look(k)>=23. && player76_look(k)<=25.){p.y+=.038*(1.-smoothstep(0.,.104,abs(u.p.x)))*smoothstep(.82,.91,u.p.y)*(1.-smoothstep(1.,1.13,u.p.y));}
 if(player76_look(k)>=32. && player76_look(k)<47. && u.p.y>1.22){p.y+=smoothstep(.49,.68,abs(u.p.x))*select(player76_right89(k).y,player76_left89(k).y,u.p.x>0.);}
 var pos87=toWorld(p,k);
 if(player76_look(k)>=32. && u.p.y<.95 && canvas87_count()>0u){let deck=canvas87_k(0u);let shift=player76_sole87(k);let uv=pos87.xz/.2275;let xy=floor(uv)*.2275;let f=fract(uv);let h=height87(deck,xy)*(1.-max(f.x,f.y))+height87(deck,xy+vec2f(.2275))*min(f.x,f.y)+height87(deck,xy+select(vec2f(0.,.2275),vec2f(.2275,0.),f.x>f.y))*abs(f.x-f.y);let gap=max(0.,size_y(k)*(p.y-select(shift.x,shift.y,u.p.x>0.))-.00004);let plane98=player76_plane98(k);let surface98=select(plane98,h,plane98==0.);let target98=surface98+gap;let correction96=target98-pos87.y;
 if(u.p.y<=.4 && abs(correction96)<=.045){pos87.y=target98;}else{pos87.y+=clamp(correction96,-.045,.045)*(1.-smoothstep(.045,.105,abs(correction96)))*(1.-smoothstep(.4,.95,u.p.y));}}
 let normal=u.n+2.*cross(a.xyz,cross(a.xyz,u.n)+u.n*a.w)*div;
 let uv=bitcast<vec2f>(vec2u(skinData76[index+8u],skinData76[index+9u]));
 return VertexOutput(pos87,worldNormal(normal,k),uv,f32(skinData76[5983384u+u32(player76_first(k))/3u+ix]),u.p);
}
fn fragment(c:VertexOutput)->vec4f{
 let code=u32(round(c.code));let uv=fract(c.uv*2.);let layer=i32((code>>4u)&1u)*4+i32(c.uv.x*2.)+2*i32(c.uv.y*2.);
 let dx=dpdx(c.uv)*2.;let dy=dpdy(c.uv)*2.;let axis=select(dx,dy,dot(dy,dy)>dot(dx,dx));
 let basePic90=(textureSampleGrad(castArt83,linearSampler,uv+.22*axis,layer,dx*.75,dy*.75)+textureSampleGrad(castArt83,linearSampler,uv-.22*axis,layer,dx*.75,dy*.75))*.5;
 let sharp90=textureSampleGrad(castArt83,linearSampler,uv,layer,dx*.52,dy*.52);
 let pic=basePic90*.58+sharp90*.42;
 var b=select(vec3f(c.uv,f32(code>>8u)/65535.),pic.rgb,(code&8u)!=0u);
 if((code&8u)!=0u && (textureDimensions(castArt83).x<1024u || dot(pic.rgb,pic.rgb)<.002 || all(abs(pic.rgb-vec3f(.01))<vec3f(.012)))){let pt=vec2u(uv*256.);let low=unpack4x8unorm(mini87[u32(layer)*65536u+pt.y*256u+pt.x]);b=pow(low.rgb,vec3f(2.2));}
 // Native atlas, four taps on the projected long axis. Plain leather and skin islands.
 let variant91=player76_look(c.thing)-32.;let tileOffset91=vec2f(variant91-5.*floor(variant91/5.),floor(variant91/5.));let leg89=vec2f(.135,.718)+(tileOffset91+fract(uv*1.8))*vec2f(.00545,.0085);
 let arm89=vec2f(.427,.263)+(tileOffset91+fract(uv*1.8))*vec2f(.0105,.0099);
 var cloth89=vec3f(0.);var skin89=vec3f(0.);
 if(player76_look(c.thing)>=32. && player76_look(c.thing)<47.){
 for(var tap89=0;tap89<4;tap89++){let off89=axis*(f32(tap89)-1.5)*.05;
 cloth89+=.25*textureSampleGrad(castArt83,linearSampler,leg89+off89,3,dx*.15,dy*.15).rgb;
 skin89+=.25*textureSampleGrad(castArt83,linearSampler,arm89+off89,4,dx*.13,dy*.13).rgb;}
 if(c.bind85.y<1.115){b=cloth89;}
 if(player76_look(c.thing)==36. && c.bind85.y>1.45 && c.bind85.y<1.72 && abs(c.bind85.x)<.285){let chroma=max(b.r,max(b.g,b.b))-min(b.r,min(b.g,b.b));if((chroma>.005 && ((code&7u)!=1u || b.g>b.r || b.b>b.r) && abs(c.bind85.x)<.172) || (abs(c.bind85.x)>.092 && b.r>b.b*1.32)){b=cloth89;}}
 if(abs(c.bind85.x)>.402 && c.bind85.y>1.22){b=mix(b,skin89,smoothstep(.402,.423,abs(c.bind85.x)));}
 }
 if(player76_look(c.thing)==36. && abs(c.bind85.x)<.175 && c.bind85.y>1.45 && c.bind85.y<1.79 && ((code&7u)!=1u || b.g>b.r || b.b>b.g || b.r>3.*b.g)){b=mix(cloth89,vec3f(clamp(dot(b,vec3f(.2126,.7152,.0722)),.009,.028)),.3);}
 if(player76_look(c.thing)==47. && abs(c.bind85.x)>.28 && abs(c.bind85.x)<.66 && c.bind85.y>1.33 && layer==3 && uv.x>.153 && uv.x<.233 && uv.y>.671 && uv.y<.731){b=textureSampleGrad(castArt83,linearSampler,uv-vec2f(.0,.068),3,dx,dy).rgb;}
 if((code&32u)!=0u && pic.a<.45){discard;}
 if((player76_look(c.thing)==51. || player76_look(c.thing)==48.) && c.bind85.y>1.44 && c.bind85.y<1.69 && abs(c.bind85.x)<.36 && (abs(c.bind85.x)>.072 || c.bind85.z<.01)){b=min(b,vec3f(.01));}
 if((code&64u)!=0u && (c.bind85.y<1.27 || abs(c.bind85.x)>.104 || c.bind85.z<.052)){b=min(b,vec3f(.009,.012,.022));}
 if(player76_look(c.thing)<32. && (code&7u)==6u){let sat83=max(b.r,max(b.g,b.b))-min(b.r,min(b.g,b.b));if(sat83<.025&&b.r>.095){let colors=array<vec3f,9>(vec3f(.12,.26,.56),vec3f(.66,.12,.08),vec3f(.14,.39,.28),vec3f(.93),vec3f(.17,.14,.24),vec3f(.73,.43,.12),vec3f(.10),vec3f(.18,.46,.62),vec3f(.43,.19,.31));b*=mix(vec3f(1.),colors[u32(player76_tone(c.thing))],smoothstep(1.02,1.16,c.bind85.y)*(1.-smoothstep(1.28,1.47,c.bind85.y)));}
 }
 return vec4f(pbr(b,c.at,normalize(c.normal),.74,0.,vec3f(0.)),1.);
}`
// Rebuild a palm proxy from the current packed wrist pose. Resolve only intersecting neighbor proxies.
const edges113=[],moved113=[]
function palms89(){
 for(const v of cast)if(v.d){const d=v.d,sc=d.size.y,co=Math.cos(v.a),si=Math.sin(v.a);v.palms??=[{},{}];for(let j=0;j<2;j++){
 let i=v.id*176+(j?13:9)*8,x=bones[i],y=bones[i+1],z=bones[i+2],w=bones[i+3],a=j?-.789:.789,b=1.368,c=.125,u=y*c-z*b+w*a,r=z*a-x*c+w*b,t=x*b-y*a+w*c
 let X=a+2*(y*t-z*r)+bones[i+4],Y=b+2*(z*u-x*t)+bones[i+5],Z=c+2*(x*r-y*u)+bones[i+6],p=v.palms[j];p.x=p.a=v.x+sc*(co*X+si*Z);p.y=p.b=d.at.y+sc*Y;p.z=p.c=v.z+sc*(co*Z-si*X);p.r=.21*sc
 let h=i-16,A=bones[h],B=bones[h+1],C=bones[h+2],D=bones[h+3],S=j?-.199981:.199981,T=1.551924,U=.00001,F=B*U-C*T+D*S,G=C*S-A*U+D*T,H=A*T-B*S+D*U
 let rx=X-S-2*(B*H-C*G)-bones[h+4],ry=Y-T-2*(C*F-A*H)-bones[h+5],rz=Z-U-2*(A*G-B*F)-bones[h+6]
 let wx=j?-.727347:.727347,wy=1.411729,wz=.098215,du=wx-a,dv=wy-b,dw=wz-c,tu=y*dw-z*dv+w*du,tr=z*du-x*dw+w*dv,tt=x*dv-y*du+w*dw
 rx+=du+2*(y*tt-z*tr);ry+=dv+2*(z*tu-x*tt);rz+=dw+2*(x*tr-y*tu)
 p.u=co*rx+si*rz;p.v=ry;p.w=co*rz-si*rx
 p.s=sc;p.l2=p.u*p.u+p.v*p.v+p.w*p.w;p.limit=p.r+sc*Math.sqrt(p.l2)
 p.cx=p.a-p.u*sc;p.cy=p.b-p.v*sc;p.cz=p.c-p.w*sc
 }}
 // Conservative broad phase. A projected palm never leaves its shoulder sphere.
 // Cache the four possible edges separately. Solve in the same seat/hand order;
 // only palms displaced in this iteration need projecting back to reach.
 const pairs=edges113,dirty=moved113
 pairs.length=0
 for(const v of cast)if(v.d)for(const q of v.near89)if(q.d){
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const a=v.palms[i],b=q.palms[j],x=a.cx-b.cx,y=a.cy-b.cy,z=a.cz-b.cz,r=a.limit+b.limit+.001
   if(x*x+y*y+z*z<r*r)pairs.push(a,b)
  }
 }
 let hits=0,left=0
 for(let n=0;n<90;n++){
  let moved=0
  for(let i=0;i<pairs.length;i+=2){
   const a=pairs[i],b=pairs[i+1]
   let x=a.x-b.x,y=a.y-b.y,z=a.z-b.z,r=a.r+b.r,l=x*x+y*y+z*z
   if(l>=r*r)continue
   moved++;if(n===89)continue
   l=Math.sqrt(l)||.00001;let f=.5*((r+.003)/l-1)
   a.x+=x*f;a.y+=y*f;a.z+=z*f;b.x-=x*f;b.y-=y*f;b.z-=z*f
   if(!a.dirty){a.dirty=true;dirty.push(a)}
   if(!b.dirty){b.dirty=true;dirty.push(b)}
  }
  for(let i=0;i<dirty.length;i++){
   const p=dirty[i],scale=p.s,l2=p.l2,dx=p.x-p.a,dy=p.y-p.b,dz=p.z-p.c,f=dx*p.u+dy*p.v+dz*p.w
   p.dirty=false
   const ratio=Math.sqrt(l2/Math.max(.00001,l2+2*f/scale+(dx*dx+dy*dy+dz*dz)/(scale*scale)))
   p.x=p.a+(dx+p.u*scale)*ratio-p.u*scale;p.y=p.b+(dy+p.v*scale)*ratio-p.v*scale;p.z=p.c+(dz+p.w*scale)*ratio-p.w*scale
  }
  dirty.length=0
 if(!n)hits=moved;left=moved;if(!moved)break}
 for(const v of cast)if(v.d){let d=v.d,sc=d.size.y,co=Math.cos(v.a)/sc,si=Math.sin(v.a)/sc;for(let j=0;j<2;j++){let p=v.palms[j],x=p.x-p.a,z=p.z-p.c,k=j?d.player76.right89:d.player76.left89;if(x||z||p.y!==p.b||k.x||k.y||k.z){k.x=co*x-si*z;k.y=(p.y-p.b)/sc;k.z=si*x+co*z}}}
 if(cast[0]?.d){cast[0].d.contacts89=hits;cast[0].d.remaining89=left}
}
