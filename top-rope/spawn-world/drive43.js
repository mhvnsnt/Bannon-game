import {record70} from './gate70.js'
import {fit67} from './route67.js'
import {frame66,solve66} from './gate66.js'
import {write63} from './twist63.js'
import {pages60,index60} from './bank60.js'
import {pages59,index59} from './bank59.js'
import {pages51,index51} from './bank51.js'
import {loadout} from './loadout.js'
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
const setup61='659A617CE030AEC5'
const cache=new Map(),clips=new Map(),I=[0,0,0,1],Y=[0,1,0,0],zero=[0,0,0],ratios=[1.038,1.038,1.038,1.104,1.032,.993]
export function read66(key){if(clips.has(key))return clips.get(key);if(!index[key])return
 const [i,s,n]=index[key];if(!cache.has(i)){cache.set(i,null);files.bytes(pages[i]).then(x=>{cache.set(i,new Uint8Array(x));if(cache.size>7)for(const k of cache.keys())if(k!==0&&k!==i){cache.delete(k);break}}).catch(()=>cache.delete(i))}
 let data=cache.get(i);if(!data)return
 let raw='';for(let j=s;j<s+n;j+=4096)raw+=String.fromCharCode(...data.subarray(j,Math.min(j+4096,s+n)))
 const c=JSON.parse(raw);clips.set(key,c);if(clips.size>36)clips.delete(clips.keys().next().value);return c}
read66(setup61)
for(const [name,[src]] of Object.entries(tracks)){index[name]=index[src];read66(name)}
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
 const skip=d.registered||b.crossing||b.air||b.pilot?.corner.parade
 const speed=d.walk64?1.58:b.speed,free=a===0&&!b.ascend&&!b.lean&&b.rock<=0&&!b.crossing&&!b.air
 const band=speed<thresholds.walk_from?'idle':speed<thresholds.jog_from?'walk':speed<thresholds.run_from?'jog':'run'
 const gait=movement[band],pace=tracks[gait][1]
 const o=all[b.link],cover=a===7||a===8&&o?.bout.action===7,grip=a===3||a===5&&o?.bout.action===3
 if((grip||cover)&&o){side=a===5||a===8;host=side?o:f;paired=true}
 const H=host.bout,tie=grip&&!H.move&&!H.crane,driver=grip&&H.who===4&&H.move===7
 if(d.last44!==a){d.kick44=d.last44===8&&d.wasCovered;d.last44=a;d.pick44=(d.pick44||0)+1}
 function pick(role){let arr=roles[role],n=d.pick44-1;return n===0&&A[role]?A[role][0]:arr[n%arr.length]}
 const preview49=take&&take[3]?.bout.pilot?.corner.editing&&index[take[0]]&&take[3].bout.pilot.corner.preview>=1905
 const grabbing61=a===3&&b.setup61&&tie&&b.place===0&&o?.bout.action===5&&o.bout.link===b.slot&&b.hold===0&&b.elapsed<1.2667
 if(!preview49&&take&&(take[0]===setup61||a===0&&!b.lean))take=null
 if(grabbing61&&!preview49){key=setup61;u=sat(b.elapsed/1.2667)}
 else if(preview49){[key,u,side,host]=take;loop=false}
 else if(take&&d.performer.reel>=7908&&d.performer.reel<=9907){[key,u,side,host]=take;loop=false}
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
 const test=d.test66
 if(test){key=test.key;u=test.u;side=!!test.side;loop=false;cause=null;host=f}
 d.active45=null;const raw=!skip&&read66(key),c=!test&&free&&!preview49&&raw?.performers.length!==1?null:raw;if(!c){d.guard66=null;if(d.key43){d.Left63=null;d.Right63=null;for(let m of d.r43.S)pose(d,m.n,0,0,0,0,false,true);d.key43=null}return false}
 let rig=d.r43||(d.r43=fit(d));if(!rig)return false;const {M,S}=rig
 if(d.batch66)inspect66(d,rig,h,id)
 const g=d.guard66||(d.guard66={})
 const moving=loop&&key===gait&&pace>0
 const reverse=moving&&b.back53&&speed<thresholds.run_from
 if(key!==d.key43){if(test){g.prev=null;g.final=null;g.log=null}g.from=g.prev;g.t=undefined;const carry=moving&&tracks[d.key43]?.[1]>0
 d.fade43=tracks[d.key43]&&tracks[key]?.2:0;d.t43=carry?(d.phase53||0)*c.duration:0;d.key43=key;for(let m of S){m.pin=null}}
 d.rate53=moving?(reverse?-1:1)*Math.min(1.3,Math.max(.7,speed/(pace*ratio))):1
 d.t43+=dt*d.rate53;d.fade43=Math.max(0,d.fade43-dt)
 if(loop)d.t43=(d.t43%c.duration+c.duration)%c.duration
 d.phase53=d.t43/c.duration
 const t=loop?d.t43%c.duration*c.fps:sat(u)*c.duration*c.fps
 const gait66=loop&&key===gait||test&&!!tracks[key]
 const strike69=!test&&!preview49&&[1,2,10].includes(a)&&!b.air&&!b.passMove&&!(a===10&&b.place===14)
 const fr=frame66(g,c,side,t,dt,cause,gait66,d.fade43/.2,strike69)
 d.frame43=t;d.active45=key
 let angle=f.rotation.y+Math.PI,base=[f.at.x,b.floorY,f.at.z],anchor=zero
 const partner49=preview49&&host.bout.pilot.corner.duet?all[host.bout.slot?0:1]:all[host.bout.link]
 if(!test&&c.performers.length>1&&partner49){let other=partner49,start=sample(c.performers[0]._root,0,'p'),end=sample(c.performers[1]._root,0,'p'),raw=sample(c.performers[0].tracks.J_Opponent,0,'p'),extra=len(sub(end,start))<.01?rot(sample(c.performers[0]._root,0),[raw[0],-raw[1],-raw[2]]):zero,dock=add(sub(end,start),extra),mean=((host.ratio67||ratios[host.bout.who])+(other.ratio67||ratios[other.bout.who]))/2
 angle=host.rotation.y+Math.PI-(len(dock)>.01?Math.atan2(dock[0],dock[2]):0);base=[host.at.x,H.floorY,host.at.z];anchor=mul(add(sub(fr.root,start),side?extra:zero),mean);paired=true}
 let origin=add(base,rot(yaw(angle),anchor)),hip=add(mul(M.Hips.at,h),mul(fr.hip,ratio));hip=add(hip,sub(rot(fr.turn,mul(fr.hip,ratio)),mul(fr.hip,ratio)))
 if(!paired&&!gait66)origin[1]+=fr.root[1]*ratio
 if(cover&&!test){angle=host.rotation.y+Math.PI+(side?0:Math.PI/2);origin=add([host.at.x,H.floorY,host.at.z],rot(yaw(host.rotation.y+Math.PI),[side?0:.13,0,.38]))}
 const boot=d.sourceChoice?(fit67[d.sourceChoice]?.[0]??-1):id
 solve66(g,rig,h,boot,hip,origin,angle,base[1],fr,!!(gait66||tie||loop||a===6),a===8||cover)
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
  const f=frame66(batch.state,c,0,batch.f,1/c.fps,null,!!tracks[key],0)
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
