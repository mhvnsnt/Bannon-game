import {lifts} from './lift123.js'
import {deck,tick82} from './cae82.js'
import {rows82,source82} from './bank82.js'
import {record70} from './gate70.js'
import {fit67} from './route67.js'
import {frame66,solve66,reach102,tilt103} from './gate66.js'
import {write63} from './twist63.js'
import {pages74,index74,last74} from './bank74.js'
import {pages60,index60} from './bank60.js'
import {pages59,index59} from './bank59.js'
import {pages51,index51} from './bank51.js'
import {loadout} from './loadout.js'
import {dock121} from './rail121.js'
import {movement,tracks,thresholds} from './action45.js'
import {index as prior,pages as old,rest} from './bank43.js'
import {pose,lies,rigAt} from 'lib/motion'
import {pages44,index44,roles,actions as A} from './bank44.js'
const pages=old.concat(pages44),index={...prior}
for(const [key,[i,o,n]] of Object.entries(index44)) index[key]=[i+old.length,o,n]
for(const [key,[i,o,n]] of Object.entries(index51))index[key]=[pages.length+i,o,n]
pages.push(...pages51)
for(const [k,[i,o,n]] of Object.entries(index59))index[k]=[pages.length+i,o,n]
pages.push(...pages59)
for(const [k,[i,o,n]] of Object.entries(index60))index[k]=[pages.length+i,o,n]
pages.push(...pages60)
for(const [k,[i,o,n]] of Object.entries(index74))index[k]=[pages.length+i,o,n]
pages.push(...pages74)
const guard106=new Set(["2FFD717F8449B5FD","0F2C5735744FA097","02DA2F9804E702D5","74B749C82A759F52","387225E37A38F10C","8C3F4E55310050B6","0B23CE8C20DC2680"])
const setup61='659A617CE030AEC5'
const cache=new Map(),clips=new Map(),I=[0,0,0,1],Y=[0,1,0,0],zero=[0,0,0],ratios=[1.038,1.038,1.038,1.104,1.032,.993]
const retry75=new Map()
function incomplete75(i){cache.delete(i);retry75.set(i,time.now+.25)}
export function read66(key){if(clips.has(key))return clips.get(key);if(!index[key])return
 const [i,s,n]=index[key]
 if(!cache.has(i)){
  if((retry75.get(i)||0)>time.now)return
  cache.set(i,null)
  files.bytes(pages[i]).then(x=>{
   if(!x||x.byteLength<s+n){incomplete75(i);return}
   retry75.delete(i);cache.set(i,new Uint8Array(x))
   if(cache.size>9)for(const k of cache.keys())if(k!==0&&k!==i&&cache.get(k)&&!warm74.has(k)){cache.delete(k);break}
  }).catch(()=>incomplete75(i))
 }
 const data=cache.get(i);if(!data)return
 if(data.length<s+n){incomplete75(i);return}
 let raw='';for(let j=s;j<s+n;j+=4096)raw+=String.fromCharCode(...data.subarray(j,Math.min(j+4096,s+n)))
 let c;try{c=JSON.parse(raw)}catch{incomplete75(i);return}
 clips.set(key,c);if(clips.size>36)clips.delete(clips.keys().next().value);return c}
const warm74=new Set([index[setup61][0]])
read66(setup61)
const specials102=['','SUPLEX_CITY','TEXAS_PILEDRIVER','PACKAGE_PILEDRIVER',...lifts.map(r=>r[0])]
const lock102='CLINCH_KNEE_STRIKES',press102='ROLLING_PIN',arm102='ARM_WRINGER_ARM_STOMP',leg102='DRAGON_SCREW_ANKLE_BREAKER'
for(const k of [lock102,press102,arm102,leg102,...specials102.slice(1)])read66(k)
for(const [name,[src]] of Object.entries(tracks)){index[name]=index[src];warm74.add(index[src][0]);read66(name)}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),inv=([x,y,z,w])=>[-x,-y,-z,w],yaw=t=>[0,Math.sin(t/2),0,Math.cos(t/2)],sat=x=>Math.min(1,Math.max(0,x))
function q([a,b,c,d],[x,y,z,w]){return [d*x+a*w+b*z-c*y,d*y+b*w+c*x-a*z,d*z+c*w+a*y-b*x,d*w-a*x-b*y-c*z]}
function rot(r,p){return q(q(r,[...p,0]),inv(r)).slice(0,3)}
function arc(a,b){let [x,y,z]=unit(a),[u,v,w]=unit(b),cos=x*u+y*v+z*w;if(cos<-.999999)return unit(Math.abs(x)<.8?[0,z,-y,0]:[-z,0,x,0]);return unit([y*w-z*v,z*u-x*w,x*v-y*u,1+cos])}
function blend(a,b,t){return unit(add(mul(a,1-t),mul(b,dot(a,b)<0?-t:t)))}
function sample(o,t,k='q'){if(!o?.[k])return k==='q'?I:zero;let l=0,h=o.t.length-1;while(h-l>1){let m=l+h>>1;if(o.t[m]<=t)l=m;else h=m}let u=sat((t-o.t[l])/(o.t[h]-o.t[l]||1)),n=k==='q'?4:3,a=o[k].slice(l*n,l*n+n),b=o[k].slice(h*n,h*n+n);return n===4?blend(a,b,u):mul(add(mul(a,1-u),mul(b,u)),.0001)}
const bind={},world={},role={},uni={}
for(let [n,p,j,r,v] of rest){bind[n]=q(bind[p]||I,r);role[n]=j?.replace('mixamorig:','');uni[role[n]]=v}
function fit(d){let r=rigAt(d.motion.body.rig),rows=r?.bones&&lies(r),M={},S=[];if(!rows)return null;for(let [n,i] of Object.entries(r.bones)){let j=n.replace(/^mixamorig:?/,'');if(!uni[j])continue;let b=rows[i];M[j]={n,j,at:rot(Y,b.at),axis:q(Y,b.turn),i};S[i]=M[j]}
 if(!M.Hips||["Left","Right"].some(s=>["Arm","ForeArm","Hand","UpLeg","Leg","Foot"].some(k=>!M[s+k])))return null
 let swap=M.LeftHand.at[0]<M.Hips.at[0];if(swap){M={};for(let m of S)if(m){m.j=m.j.replace(/Left|Right/,x=>x==='Left'?'Right':'Left');M[m.j]=m}}
 for(let m of S)if(m){let i=rows[m.i].parent;while(i>=0&&!S[i])i=rows[i].parent;m.parent=S[i];m.axis=unit(m.axis)}
 const depth=m=>m.parent?depth(m.parent)+1:0
 return {M,S:S.filter(Boolean).sort((a,b)=>depth(a)-depth(b))}}
export function drive(d,f,all,dt){let b=f.bout,id=b.who,a=b.action,h=d.size.y,ratio=fit67[d.sourceChoice]?.[2]??(d.sourceChoice?h/1.88*1.038:ratios[id]),key,u,loop=false,take=d.take43,side=false,host=f,paired=false,cause=null
 f.doll69=d;f.ratio67=ratio
 const skip=(d.registered&&!b.pilot?.corner.king100)||b.crossing||b.air||b.pilot?.corner.parade
 const speed=d.walk64?1.58:b.speed,free=a===0&&!b.ascend&&!b.lean&&b.rock<=0&&!b.crossing&&!b.air
 const band=speed<thresholds.walk_from?'idle':speed<thresholds.jog_from?'walk':speed<thresholds.run_from?'jog':'run'
 const gait=movement[band],pace=tracks[gait][1]
 const o=all[b.link],cover=a===7||a===8&&o?.bout.action===7,grip=a===3||a===5&&o?.bout.action===3
 const submission=a===15||a===8&&o?.bout.action===15
 if((grip||cover||submission)&&o){side=a===5||a===8;host=side?o:f;paired=true}
 const H=host.bout,tie=grip&&!H.move&&!H.crane,driver=grip&&H.who===4&&H.move===7
 if(d.last44!==a){d.kick44=d.last44===8&&d.wasCovered;d.last44=a;d.pick44=(d.pick44||0)+1}
 function pick(role){let arr=roles[role],n=d.pick44-1;return n===0&&A[role]?A[role][0]:arr[n%arr.length]}
 const preview49=take&&take[3]?.bout.pilot?.corner.editing&&index[take[0]]&&take[3].bout.pilot.corner.preview>=1905
 const grabbing61=a===3&&b.setup61&&tie&&b.place===0&&o?.bout.action===5&&o.bout.link===b.slot&&b.hold===0&&b.elapsed<1.2667
 if(!preview49&&take&&(take[0]===setup61||a===0&&!b.lean))take=null
 const mode102=preview49||!paired||o.bout.link!==b.slot?null:grip&&specials102[H.pair102]?specials102[H.pair102]:tie&&!H.place&&!H.hold?lock102:cover?press102:submission?H.limb===3?leg102:arm102:null
 d.p102=null
 if(mode102){key=mode102;const tick=H.elapsed
 const frame=key===lock102?2+1.8*Math.sin(tick*4):cover?202+12*Math.sin(H.coverAge*3):key===leg102?289+4*Math.sin(tick*6):key===arm102?151+4*Math.sin(tick*6):null
 u=frame===null?1-H.commit/Math.max(.01,H.wind):frame/Math.max(1,(read66(key)?.duration||1)*60)}
 else if(grabbing61&&!preview49){key=setup61;u=sat(b.elapsed/1.2667)}
 else if(preview49){[key,u,side,host]=take;loop=false}
 else if(take&&d.performer.reel>=7908&&d.performer.reel<=last74){[key,u,side,host]=take;loop=false}
 else if(driver){key='TOMBSTONE_PILEDRIVER_2';u=1-H.commit/Math.max(.01,H.wind)}
 else if(tie){key=H.hold>1?roles.tie_up[H.hold%roles.tie_up.length]:A.tie_up[0];u=.25+.06*Math.sin(H.elapsed*4)}
 else if(cover){key=side?A.lying_idle[0]:A.pin_cover[0];u=sat(H.coverAge/.35)}
 else if(a===0&&b.lean){key=pick('rope_lean');loop=true}
 else if(a===0&&!b.ascend){key=b.rock>0?pick('groggy_idle'):b.lean?pick('rope_lean'):gait;loop=true}
 else if(a===8&&b.link<0){if(!b.out&&b.down>b.riseSpan&&b.elapsed<.32)cause='fall';key=b.out?A.lying_idle[0]:b.down<=b.riseSpan?pick('getup'):b.elapsed<.32?pick('knocked_down'):pick('lying_idle');u=b.down<=b.riseSpan?1-b.down/Math.max(.01,b.riseSpan):b.elapsed/.32}
 else if(a===6){cause='sell';key=pick(b.rock>0?'stumble':['hurt_front','hurt_left','hurt_right','hurt_back'][b.blow%4]);u=b.elapsed/.47}
 else if(a===16){key=pick('rope_rebound');u=b.elapsed/.6}
 else if(b.ascend){key=pick('turnbuckle_climb');u=b.ascent}
 // Dodge and victory retain their named reels, never miscellaneous tracks.
 else if(a===0){key=gait;loop=true}
 else if(take){[key,u,side,host]=take;if(!index[key])key=key.slice(-16);if(collisionPair(host,all,key)){const card=loadout(host.bout);u=sat(1-host.bout.commit/Math.max(.01,host.bout.wind));if(card?.[1]>=1905)u=(card[3]+u*(card[4]-card[3]))/100}}
 d.wasCovered=cover;if(d.kick44&&a===0&&speed<.16&&b.elapsed<.4){key=pick('pin_kickout');u=b.elapsed/.4;loop=false}
 if(deck.row>=0&&b.pilot?.player===me&&b.pilot.corner.editing){
  const r=deck.row,k=rows82[r][0],x=read66(k);d.cae82=deck
  if(x){const pos=tick82(x,time.now);if(source82[r][2]>1&&pos!==undefined){key=k;u=pos;side=false;loop=false;host=f;cause=null}}
 }
 const test=d.test66
 if(test){key=test.key;u=test.u;side=!!test.side;loop=false;cause=null;host=f}
 d.active45=null;const raw=!skip&&read66(key),c=!test&&free&&!preview49&&raw?.performers?.length!==1?null:raw;if(!c){d.performer.bootL74=[0,4,0];d.performer.bootR74=[0,4,0];d.guard66=null;if(d.key43){d.Left63=null;d.Right63=null;for(let m of d.r43.S)pose(d,m.n,0,0,0,0,false,true);d.key43=null}return false}
 let rig=d.r43||(d.r43=fit(d));if(!rig)return false;const {M,S}=rig
 if(d.batch66)inspect66(d,rig,h,id)
 const g=d.guard66||(d.guard66={})
 const moving=loop&&key===gait&&pace>0
 const reverse=false // forward-only gait, actor turns with horizontal travel
 if(key!==d.key43){if(test){g.prev=null;g.final=null;g.log=null}g.from=g.prev;g.t=undefined;const carry=moving&&tracks[d.key43]?.[1]>0
 d.fade43=tracks[d.key43]&&tracks[key]?.2:0;d.t43=carry?(d.phase53||0)*c.duration:0;d.key43=key;for(let m of S){m.pin=null}}
 d.rate53=moving?(reverse?-1:1)*Math.min(1.3,Math.max(.7,speed/(pace*ratio))):1
 d.t43+=dt*d.rate53;d.fade43=Math.max(0,d.fade43-dt)
 if(loop)d.t43=(d.t43%c.duration+c.duration)%c.duration
 d.phase53=d.t43/c.duration
 const t=loop?d.t43%c.duration*c.fps:sat(u)*c.duration*c.fps
 const gait66=loop&&key===gait||test&&!!tracks[key]
 const strike69=!test&&!preview49&&[1,2,10].includes(a)&&!b.air&&!b.passMove&&!(a===10&&b.place===14)
 // Unlinked landing only. Authored throws, captures and rising clips retain control.
 const loose=!test&&!preview49&&a===8&&b.link<0&&!b.air&&b.down>b.riseSpan&&!b.out&&!b.clip
 if(!loose)g.landing103=null
 else if(!g.landing103||b.elapsed<g.landing103.last){g.landing103={slot116:b.slot,room116:b.room38,last:b.elapsed,age:0,spin:b.spin||0,impact:Math.min(1,.24+.115*Math.hypot(b.vx,b.vz)+.51*Math.max(0,b.amplitude||0)+.26*Math.abs(b.impact||0)),joints:{}}}
 if(loose)g.landing103.last=b.elapsed
 const fr=frame66(g,c,side,t,dt,cause,gait66,d.fade43/.2,strike69,!test&&loop&&key===movement.walk?read66(movement.idle):null)
 fr.armBase104=side&&key===arm102
 d.frame43=t;d.active45=key;d.side101=!!side;d.count101=c.performers.length
 let angle=f.rotation.y+Math.PI,base=[f.at.x,b.floorY,f.at.z],anchor=zero
 const rail121=(preview49||mode102&&H.pair102>4)&&dock121(key,t);d.segment121=rail121?.[0]||null;const partner49=preview49&&(rail121||host.bout.pilot.corner.duet)?all[host.bout.slot?0:1]:all[host.bout.link]
 if(!test&&c.performers.length>1&&partner49){let other=partner49,start=sample(c.performers[0]._root,0,'p'),end=sample(c.performers[1]._root,0,'p'),raw=sample(c.performers[0].tracks.J_Opponent,0,'p'),extra=len(sub(end,start))<.01?rot(sample(c.performers[0]._root,0),[raw[0],-raw[1],-raw[2]]):zero,dock=add(sub(end,start),extra),mean=((host.ratio67||ratios[host.bout.who])+(other.ratio67||ratios[other.bout.who]))/2
 angle=host.rotation.y+Math.PI-(len(dock)>.01?Math.atan2(dock[0],dock[2]):0);base=[host.at.x,H.floorY,host.at.z];anchor=mul(add(sub(fr.root,start),side?extra:zero),mean);paired=true}
 let origin=add(base,rot(yaw(angle),anchor)),hip=add(mul(M.Hips.at,h),mul(fr.hip,ratio));hip=add(hip,sub(rot(fr.turn,mul(fr.hip,ratio)),mul(fr.hip,ratio)))
 if(!paired&&!gait66)origin[1]+=fr.root[1]*ratio
 const sync=mode102&&mode102===key&&!test
 if(sync){
  // Common motion coordinates, remove shared travel around the action anchor.
  const L=c.performers[0],R=c.performers[1],p=sample(L._root,t,'p'),r=sample(R._root,t,'p')
  if(mode102===lock102){angle=host.rotation.y+Math.PI;fr.turn=yaw(side?Math.PI:0);origin=add(base,rot(yaw(angle),[0,0,side?.515:.035]))}
  else if(cover||submission){const actor=all[H.link];base=[actor.at.x,H.floorY,actor.at.z];origin=add(base,rot(yaw(angle),mul(sub(fr.root,r),ratio)))}
  else {const start=sample(L._root,0,'p');origin=sub(origin,rot(yaw(angle),mul([p[0]-start[0],0,p[2]-start[2]],((host.ratio67||ratios[H.who])+(partner49.ratio67||ratios[partner49.bout.who]))/2)))}
  hip=add(mul(M.Hips.at,h),mul(rot(fr.turn,fr.hip),ratio));fr.before102=g.final
 }
 if(cover&&!test&&!sync){angle=host.rotation.y+Math.PI+(side?0:Math.PI/2);origin=add([host.at.x,H.floorY,host.at.z],rot(yaw(host.rotation.y+Math.PI),[side?0:.13,0,.38]))}
 if(rail121&&side&&partner49&&c.performers.length===2){const [,forward,lift,left]=rail121,r=host.rotation.y,dx=-Math.sin(r)*forward-Math.cos(r)*left,dz=-Math.cos(r)*forward+Math.sin(r)*left;origin[0]=host.at.x+dx;origin[2]=host.at.z+dz;if(lift!=null)origin[1]=host.bout.floorY+lift-(hip[1]-M.Hips.at[1]*h)}
 const boot=d.sourceChoice?(fit67[d.sourceChoice]?.[0]??-1):id
 if(loose){const edge=b.room38===4?5.05:b.room38?7.36:b.outside?10.6:b.hex36?4.47:4.83;g.landing103.wall104=edge?{x:origin[0],z:origin[2],c:Math.cos(angle),s:Math.sin(angle),edge,room:b.room38>0&&b.room38<4,hex:b.hex36&&!b.outside&&!b.room38}:null}
 if(guard106.has(key))fr.armBase104=true
 solve66(g,rig,h,boot,hip,origin,angle,base[1],fr,!!(gait66||tie||loop||a===6),sync?cover||submission:a===8||cover)
 if(b.winner&&M.RightHand){const w=add(origin,rot(yaw(angle),M.RightHand.pos));f.belt113=[...w,angle]}
 if(b.gear?.loot&&M.RightHand){
  const w=M.RightHand.pos,axis=unit(sub(w,M.RightForeArm?.pos||w)),points=[]
  for(const finger of ['Index','Middle','Ring','Pinky'])for(const joint of [1,2]){const p=M['RightHand'+finger+joint]?.pos;if(p&&len(sub(p,w))<.22)points.push(p)}
  const knuckles=points.length?mul(points.reduce(add,zero),1/points.length):w
  const hasHand=points.length>=4&&len(sub(knuckles,w))>.032
  const palm=hasHand?add(w,mul(unit(sub(knuckles,w)),Math.min(.138,len(sub(knuckles,w))*1.61))):add(w,mul(axis,.082))
  b.gear.joints110=hasHand?points.length:0;b.gear.palm108=add(origin,rot(yaw(angle),palm))
 }
 if(sync){d.p102={key,side,origin,angle,fr,h,rig,g,other:o};d.performer.sample=sat(u);d.performer.receiving=side}

 if(!test&&!d.fold63){
  for(const s of ['Left','Right']){
   const foot=M[s+'Foot'],toe=M[s+'ToeBase']||foot,pt=add(origin,rot(yaw(angle),add(mul(foot.pos,.58),mul(toe.pos,.42))))
   d.performer[s==='Left'?'bootL74':'bootR74']=[pt[0],base[1]+g.heights[s==='Left'?0:1],pt[2]]
  }
 }
 f.body44={key,cover47:cover,points:['Hips','Spine1','Spine2','Head','LeftArm','RightArm','LeftUpLeg','RightUpLeg'].filter(j=>M[j]).map(j=>[add(origin,rot(yaw(angle),M[j].pos)),j==='Head'?.16:j.startsWith('Spine')||j==='Hips'?.22:.125])}
 d.rotation=[0,angle-Math.PI,0];let P=add(origin,rot(yaw(angle),sub(hip,mul(M.Hips.at,h))));d.at.x=P[0];d.at.y=P[1];d.at.z=P[2]
 if(d.fold63)inspect63(d,M,S,h)
 else if(d.walk64){d.at=[63,0,d.at.y-b.floorY,0];d.rotation=[0,Math.PI,0]}
 else if(test){d.at=[63,0,d.at.y-b.floorY,0];d.rotation=[0,Math.PI+(test.angle||0),0]}
 if(test||d.fold63)record70(d,M)
 for(let m of S){if(!d.fold63){write63(d,m.n,...m.angles);continue}
 let [x,y,z,w]=unit(q(inv(m.axis),q(inv(m.parent?.R||I),q(m.R,m.axis))));write63(d,m.n,Math.asin(Math.max(-1,Math.min(1,2*(w*x-y*z)))),Math.atan2(2*(w*y+x*z),1-2*(x*x+y*y)),Math.atan2(2*(w*z+x*y),1-2*(x*x+z*z)))}return true}
function collisionPair(host,all,key){let a=host?.bout;return a?.action===3&&a.move&&!a.pilot?.corner.editing&&all[a.link]&&key.length!==16}
// Local pose inspection, only on an isolated performer's explicit test flag.
function inspect63(d,M,S,h){
 const D=Math.PI/180,results=[],hips=[]
 for(const m of S)m.R=I
 for(const s of ['Left','Right']){
  const sign=s==='Left'?1:-1
  if(d.raise68&&M[s+'Shoulder'])M[s+'Shoulder'].R=[0,0,sign*Math.sin(49*D/2),Math.cos(49*D/2)]
  for(const arm of [true,false]){
   const [a,b,c]=(arm?['Arm','ForeArm','Hand']:['UpLeg','Leg','Foot']).map(k=>M[s+k])
   const tilt=(arm?(d.raise68?168:12):d.raise68?0:60)*D,flare=sign*(arm?(d.raise68?90:21):15)*D
   const aim=t=>rot(yaw(flare),[0,-Math.cos(t),Math.sin(t)])
   const u=sub(b.at,a.at),v=sub(c.at,b.at)
   a.R=arc(u,aim(tilt));b.R=q(arc(rot(a.R,v),aim(tilt+(d.raise68?(arm?12:0):arm?100:-100)*D)),a.R)
   c.R=arm?b.R:I
   if(arm&&d.roll63){
    // Isolated roll calibration, absolute in the parent frame, not a clip.
    const t=d.roll63*D*.5,axis=unit(rot(inv(b.axis),v))
    c.R=q(q(q(b.R,b.axis),[...mul(axis,Math.sin(t)),Math.cos(t)]),inv(c.axis))
   }
   if(!arm)hips.push(Math.acos(-unit(rot(a.R,u))[1])/D)
   results.push(Math.acos(dot(unit(rot(a.R,u)),unit(rot(b.R,v))))/D)
  }
 }
 for(const m of S)m.pos=m.parent?add(m.parent.pos,rot(m.parent.R,mul(sub(m.at,m.parent.at),h))):mul(m.at,h)
 const down=Math.min(...['Left','Right'].map(s=>M[s+'Foot'].pos[1]-M[s+'Foot'].at[1]*h))
 d.angles63=results;d.hips65=hips;d.at=[63,0,-down,0];d.rotation=[0,Math.PI+(d.raise68?0:d.flank68||0),0]
}

// Explicit device-only QA request. Same sampler and solver as the live performer;
// isolated clip clocks at source fps, no match actions nor transmitted fields.
function inspect66(d,rig,h,id){
 const batch=d.batch66
 const key=batch.keys[batch.at];if(!key)return
 const c=read66(key);if(!c)return
 if(!batch.state){batch.state={};batch.f=0;batch.rig={S:[],M:{}}
 for(const m of rig.S){const v={...m,parent:batch.rig.M[m.parent?.j],pin:null};batch.rig.M[v.j]=v;batch.rig.S.push(v)}}
 const boot=fit67[d.sourceChoice]?.[0]??id,ratio=fit67[d.sourceChoice]?.[2]??ratios[id]
 for(let n=0;n<45;n++){
  const f=frame66(batch.state,c,batch.receiver&&c.performers.length>1?1:0,batch.f,1/c.fps,null,!!tracks[key],0)
  f.armBase104=guard106.has(key)||batch.receiver&&key===arm102
  const hip=add(mul(rig.M.Hips.at,h),rot(f.turn,mul(f.hip,ratio)))
  const origin=mul(f.root,ratio)
  solve66(batch.state,batch.rig,h,boot,hip,origin,0,0,f,!!tracks[key]||key===A.tie_up[0],key===A.getup[0])
  if(++batch.f>Math.round(c.duration*c.fps)){batch.logs[key]=batch.state.log;batch.at++;batch.state=null
  if(batch.at===batch.keys.length){
   const rows=Object.values(batch.logs),wind=rows[3],fix=x=>Math.round(x*1e6)/1e6
   batch.results=[boot,rig.S.length,fix(Math.max(...rows.map(l=>l.drift))),fix(Math.max(...rows.map(l=>l.high))),fix(Math.min(...rows.map(l=>l.low))),...['frames','badDrift','float','sink','limit','strikes','airMiss','missLead'].map(k=>rows.reduce((s,l)=>s+l[k],0)),fix(Math.max(...rows.map(l=>l.maxGap))),fix(wind.windLead),fix(wind.rear),fix(wind.spine)]
  }
  break}
 }
}
// Both poses have now run through the same tick. Work in shared metric space.
export function join102(actors){
 for(const f of actors){const d=f?.doll69,A=d?.p102;if(!f?.bout.active||!A||A.side||f.bout.link<0)continue
 const e=A.other.doll69,B=e?.p102;if(!B?.side||B.key!==A.key||B.other!==f)continue
 const pt=(P,k)=>add(P.origin,rot(yaw(P.angle),P.rig.M[k].pos)),move=(P,D,v)=>{P.origin=add(P.origin,v);D.at.x+=v[0];D.at.y+=v[1];D.at.z+=v[2]},right=rot(yaw(A.angle),[1,0,0]),forward=rot(yaw(A.angle),[0,0,1])
 function reach(P,D,s,target){const goal=rot(inv(yaw(P.angle)),sub(target,P.origin));P[s]=reach102(P.rig,s,goal,P.h,P.fr,P.g);P[s+'Goal']=target;for(const k of ['Arm','ForeArm','Hand']){const m=P.rig.M[s+k];write63(D,m.n,...m.angles)}}
 function wrap104(P,D,s,from,to,r,avoid){
 if(!(P[s]>.0008))return
 const axis=sub(to,from),sh=pt(P,s+'Arm'),project=Math.max(.01,Math.min(.68,dot(axis,sub(sh,from))/Math.max(.00001,dot(axis,axis))))
 let best=P[s+'Goal'],error=P[s]
 for(const u of [project,.04,.28,.55,.72]){
  const core=add(from,mul(axis,u)),normal=unit(sub(sh,core))
  for(const size of [r,r*.8]){const target=add(core,mul(normal,size));if(avoid&&len(sub(target,avoid))<.082)continue
   reach(P,D,s,target);if(P[s]<error){error=P[s];best=target}if(error<.0006)return
  }
 }
 if(best!==P[s+'Goal'])reach(P,D,s,best)
 }
 const mid=(a,b)=>mul(add(a,b),.5),K=A.key
 // Where a hand falls short, fit a common stance in XZ using the actual guarded
 // wrist residuals. Do not stretch bones or move the grounded receiver.
 function settleGrip(){
  if(!A.RightGoal||!A.LeftGoal)return
  const peak=Math.max(A.Right,A.Left);if(peak<.0003)return
  const rr=sub(A.RightGoal,pt(A,'RightHand')),ll=sub(A.LeftGoal,pt(A,'LeftHand'))
  const w=A.Right/Math.max(.00001,A.Right+A.Left),v=add(mul(rr,w),mul(ll,1-w));v[1]=0
  const shift=mul(v,Math.min(.73,.045/Math.max(.0001,len(v))))
  if(len(shift)<.00012)return
  move(A,d,shift)
  reach(A,d,'Right',A.RightGoal);reach(A,d,'Left',A.LeftGoal)
 }
 // Anchor the receiver's back to the mat before solving the near arm and leg.
 if(K===press102||K===arm102||K===leg102){
  const base=A.other.bout.floorY,low=Math.min(...['Spine1','Spine2','Hips','Head'].map(j=>pt(B,B.rig.M[j]?j:'Spine1')[1]-(j==='Head'?.104:.135)))
  move(B,e,[0,base-low,0])
 }
 const span=(P,s)=>{const M=P.rig.M;return len(sub(M[s+'Arm'].pos,M[s+'ForeArm'].pos))+len(sub(M[s+'Hand'].pos,M[s+'ForeArm'].pos))}
 const armReach=span(A,'Right'),backReach=span(B,'Right')
 if(K===lock102){
 const drawIn=Math.min(.085,Math.max(0,.42-Math.min(armReach,backReach))*.72)
 const extra104=Math.min(.09,Math.abs(pt(A,'RightArm')[1]-pt(B,'RightArm')[1])*.42)
 if(extra104){move(A,d,mul(forward,.5*extra104));move(B,e,mul(forward,-.5*extra104))}
 if(drawIn){move(A,d,mul(forward,.5*drawIn));move(B,e,mul(forward,-.5*drawIn))}
 for(const [P,D,T,sign] of [[A,d,B,1],[B,e,A,-1]]){
  const neck=pt(T,T.rig.M.Neck?'Neck':'Head'),shoulder=pt(T,'LeftArm')
  const short=Math.min(1,Math.max(0,(.463-span(P,'Right'))/.14)),side=.46+.46*short
  const collar=add(add(mul(neck,1-side),mul(shoulder,side)),mul(forward,-(.088+.068*short)*sign))
  reach(P,D,'Right',collar)
 if(P.Right>.001){const v=sub(shoulder,neck),toward=unit(sub(pt(P,'RightArm'),shoulder)),w=add(shoulder,mul(toward,.119));const keep=P.Right;reach(P,D,'Right',w);if(P.Right>keep)reach(P,D,'Right',collar)}
 wrap104(P,D,'Right',shoulder,neck,.144)
 if(P.Right>.001)wrap104(P,D,'Right',shoulder,pt(T,'Spine2'),.127)
 }
 for(const [P,D,T,sign] of [[A,d,B,1],[B,e,A,-1]]){
 const elbow=pt(T,'RightForeArm'),goal=add(elbow,mul(right,.092*sign));reach(P,D,'Left',goal)
 if(P.Left>.001){const keep=P.Left,close=add(elbow,mul(unit(sub(pt(P,'LeftArm'),elbow)),.098));reach(P,D,'Left',close);if(P.Left>keep)reach(P,D,'Left',goal)}
 wrap104(P,D,'Left',elbow,pt(T,'RightHand'),.107)
 if(P.Left>.001)wrap104(P,D,'Left',elbow,pt(T,'RightArm'),.123)
 if(P.Left>.001){let best=P.LeftGoal,err=P.Left
  const cuff=sub(best,elbow),normal=unit(sub(pt(P,'LeftHand'),elbow))
  for(const radius of [.102,.092,.114]){const test=add(elbow,mul(normal,radius));reach(P,D,'Left',test);if(P.Left<err){best=test;err=P.Left}if(err<.0005)break}
  if(P.LeftGoal!==best)reach(P,D,'Left',best)
 }
 }
 }else if(K===arm102||K===leg102){
 const joint=K===arm102?'LeftHand':'LeftFoot',limb=K===arm102?'LeftForeArm':'LeftLeg',aim=add(mul(pt(B,joint),.83),mul(pt(B,limb),.17))
 // A two-arm hold has three participating arms. Meet the attacker's reach envelope
 // by raising the caught wrist within its own guarded arc, not by pulling a shoulder apart.
 if(K===arm102){const low=Math.max(...['Left','Right'].map(s=>pt(A,s+'Arm')[1]-span(A,s)*.68)),base=pt(B,'LeftArm')
 const r=span(B,'Left')*.96,dest=[aim[0],Math.max(aim[1],low+.09),aim[2]],dir=sub(dest,base),factor=Math.min(1,r/Math.max(.001,len(dir)))
 reach(B,e,'Left',add(base,mul(dir,factor)))
 const place=add(mul(pt(B,joint),.83),mul(pt(B,limb),.17));for(let i=0;i<3;i++)aim[i]=place[i]}
 const delta=sub(aim,mid(pt(A,'RightHand'),pt(A,'LeftHand')));move(A,d,[delta[0],0,delta[2]])
 // Grip across the limb along the attacker's actual shoulder axis. Project the stance
 // into the intersection of both reach discs, not just under the dominant hand.
 const across=sub(pt(A,'LeftArm'),pt(A,'RightArm')),axis=mul(across,.088/Math.max(.01,len(across)))
 const hands=[['Right',sub(aim,axis)],['Left',add(aim,axis)]]
 // A very short arm can close over the top of the wrist instead of across it.
 if(K===arm102&&armReach<.42){for(const [side,pos] of hands){const mix=side==='Right'?.59:.19;for(let n=0;n<3;n++)pos[n]+=(aim[n]-pos[n])*mix;pos[1]+=.064*mix}}
 // Very short upper-arm chains: tip the trunk toward the captured wrist at the hips,
 // then rebuild both shoulder origins. Do not scale forearms or pull the receiver off the deck.
 if(K===arm102||K===leg102){
  const sh=mid(pt(A,'RightArm'),pt(A,'LeftArm')),pivot=pt(A,'Hips'),away=sub(sh,pivot),gap=sh[1]-aim[1]-.75*Math.min(armReach,span(A,'Left'))
  if(gap>.005&&Math.hypot(away[0],away[2])>.025){
   const roll=Math.min(.62,(gap+.02)/Math.max(.15,Math.hypot(away[0],away[2])))
   const dir=rot(inv(yaw(A.angle)),away),r=Math.sin(roll/2)/Math.hypot(dir[0],dir[2]),turn=[dir[2]*r,0,-dir[0]*r,Math.cos(roll/2)]
   tilt103(A.rig,A.h,A.fr,A.g,turn)
   for(const m of A.rig.S)write63(d,m.n,...m.angles)
  }
 }
 // Contact on the upper or lower face of the captured limb according to reach.
 // Keep cuffs separated, avoid dragging the leg up to chest height.
 for(const [s,dest] of hands){const h=pt(A,s+'Arm')[1],r=span(A,s)*.89;dest[1]+=Math.max(-.058,Math.min(.058,h-dest[1]-Math.sign(h-dest[1])*Math.min(r,Math.abs(h-dest[1]))))}
 for(let step=0;step<4;step++)for(const [s,dest] of hands){
 const v=sub(dest,pt(A,s+'Arm')),length=Math.hypot(v[0],v[2]),r=.965*span(A,s),dist=Math.sqrt(Math.max(.0001,r*r-v[1]*v[1]))
 if(length>dist)move(A,d,mul([v[0],0,v[2]],(length-dist)/length*(s==='Right'||armReach>=span(A,'Left')?1:.45)))}
 // Slide a grip down the captured segment, not away into empty space, if
 // the shorter forearm can't close on the distal location. Keep independent hands.
 for(const [s,dest] of hands){
 const sh=pt(A,s+'Arm'),v=sub(pt(B,limb),pt(B,joint)),r=span(A,s)*.95
 if(len(sub(sh,dest))>r){let at=dest,best=len(sub(sh,dest));for(const t of [-.15,.12,.24,.36,.48]){const w=add(dest,mul(v,t)),l=len(sub(sh,w));if(l<best){at=w;best=l}if(best<=r)break}reach(A,d,s,at)}else reach(A,d,s,dest)
 }
 for(let j=0;j<7&&Math.max(A.Left,A.Right)>.0008;j++)settleGrip()
 for(const s of ['Right','Left'])if(A[s]>.001){
  const old=A[s+'Goal'],prior=A[s],shoulder=pt(A,s+'Arm'),axis=sub(pt(B,limb),pt(B,joint))
  const u=Math.max(.02,Math.min(.76,dot(axis,sub(shoulder,pt(B,joint)))/Math.max(.001,dot(axis,axis))))
  const core=add(pt(B,joint),mul(axis,u)),newGoal=add(core,mul(unit(sub(shoulder,core)),K===leg102?.11:.086))
  if(len(sub(newGoal,A[(s==='Right'?'Left':'Right')+'Goal']))>.09){reach(A,d,s,newGoal);if(A[s]>prior)reach(A,d,s,old)}
 }
 for(const s of ['Right','Left'])wrap104(A,d,s,pt(B,joint),pt(B,limb),K===leg102?.123:.1,A[(s==='Right'?'Left':'Right')+'Goal'])
 // Carry shoulder plane down on a short reach; recalculate both wrist rotations.
 if(Math.max(A.Left,A.Right)>.001&&armReach<.42){
  const v=rot(inv(yaw(A.angle)),sub(mid(pt(A,'RightArm'),pt(A,'LeftArm')),pt(A,'Hips'))),run=Math.hypot(v[0],v[2])
  if(run>.07){const angle=Math.min(.29,(K===arm102?3.65:2.25)*Math.max(A.Left,A.Right)/run),s=Math.sin(.5*angle)/run
   tilt103(A.rig,A.h,A.fr,A.g,[v[2]*s,0,-v[0]*s,Math.cos(.5*angle)])
   for(const m of A.rig.S)write63(d,m.n,...m.angles)
   for(const side of ['Right','Left'])reach(A,d,side,A[side+'Goal'])
   for(let j=0;j<4&&Math.max(A.Left,A.Right)>.0008;j++)settleGrip()
  }
 }
 }else if(K===press102){
 const p=pt(A,'Spine1'),target=pt(B,'Spine1');move(A,d,[target[0]-p[0],target[1]+.29-p[1],target[2]-p[2]])
 // Wrap past the shoulder and hook behind the thigh, rather than driving a wrist inside either joint.
 const shoulder=pt(B,'LeftArm'),thigh=pt(B,'RightUpLeg')
 const handhold=(s,anchor,offset)=>{const joint=pt(A,s+'Arm'),start=add(anchor,offset),reachLimit=span(A,s)*.93,v=sub(start,joint);if(len(v)<=reachLimit)return start
 const toward=sub(joint,anchor),limit=mul(toward,Math.min(.175,Math.max(.098,len(toward)-reachLimit))/Math.max(.001,len(toward)));return add(anchor,limit)}
 reach(A,d,'Right',handhold('Right',shoulder,add(mul(forward,.209),[0,.03,0])));reach(A,d,'Left',handhold('Left',thigh,add(mul(right,-.154),[0,.034,0])))
 for(let j=0;j<7&&Math.max(A.Left,A.Right)>.0008;j++)settleGrip()
 if(A.Right>.001)wrap104(A,d,'Right',shoulder,pt(B,'Spine2'),.15)
 if(A.Left>.001)wrap104(A,d,'Left',thigh,pt(B,'RightLeg'),.14)
 }
 }
}
import {pads115} from './pads115.js'
// Final pose, including procedural strikes that bypass the clip solver.
import {wrists} from "./joins126.js"
export function live114(d,f){
 const rig=d.r43||(d.r43=fit(d));if(!rig)return
 const bones=new Map(),h=d.size.y
 function turn([x,y,z]){return q(q(yaw(y),[Math.sin(x/2),0,0,Math.cos(x/2)]),[0,0,Math.sin(z/2),Math.cos(z/2)])}
 const R=d.rotation,Q=q(turn([R.x,R.y,R.z]),Y)
 for(const m of rig.S){const p=bones.get(m.parent),v=d.local114[m.n],r=p?p.r:Q
 const at=p?add(p.at,rot(r,mul(sub(m.at,m.parent.at),h))):add([d.at.x,d.at.y,d.at.z],rot(Q,mul(m.at,h)))
 bones.set(m,{at,r:v?q(r,q(q(m.axis,turn(v)),inv(m.axis))):r})}
 const pt=n=>bones.get(rig.M['Right'+n])?.at,w=bones.get(rig.M[wrists.J_Wrist_R[0]])?.at,a=bones.get(rig.M[wrists.J_Elbow_R[0]])?.at,digits=[]
 for(const n of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=2;i++){const v=pt('Hand'+n+i);if(v&&len(sub(v,w))<.22)digits.push(v)}
 const p=digits.length?mul(digits.reduce(add,zero),1/digits.length):add(w,mul(unit(sub(w,a)),.082))
 f.hand114={w,p,digits,now:time.now};if(f.bout.winner)f.belt113=[...p,R.y]
 const t=f.bout.gear;if(t){t.palm108=p;t.skin115=null}
 if(!d.bannon)return
 const transform={}
 for(const m of rig.S){const u=bones.get(m),o=add(u.at,rot(u.r,mul(sub(rig.M.RightHand.at,m.at),h))),r=u.r
 transform[m.n.replace(/^mixamorig:?/,'')]=[o,rot(r,[1,0,0]),rot(r,[0,1,0]),rot(r,[0,0,1])]}
 const points=f.hand114.skin=[]
 for(const [x,y,z,weights] of pads115){let v=[0,0,0];for(const [n,k] of weights){let [O,A,B,C]=transform[n]||transform.LeftHand;for(let i=0;i<3;i++)v[i]+=k*(O[i]+x*A[i]+y*B[i]+z*C[i])}points.push(v)}
 if(t){t.skin115=points;t.body116=[f.at.x,f.at.z];const l=bones.get(rig.M.LeftHand).at,e=bones.get(rig.M.LeftForeArm).at,span=(x,y)=>Array.from({length:6},(_,i)=>x.map((v,k)=>v+(y[k]-v)*i/6));t.arms118=[...span(a,w),...span(e,l),...span(l,add(l,mul(unit(sub(l,e)),Math.hypot(...wrists.J_Wrist_L[1])*.5))),l]}
 if(f.bout.winner){let low=points.reduce((a,b)=>a[1]<b[1]?a:b);f.belt113=[...low,R.y,true]}
}
