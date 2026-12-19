import {acts,powerMap} from './encore.js'
import {dist,clamp} from './rules.js'
// One rating ledger on seat zero. One contract and one major per corner.
export const calls=[null,['ROPE RUN',7,6,3],['HIGH SPOT',10,14,7],['TABLE SPOT',14,18,9],['NEAR FALL',10,10,4],['SUB TEASE',12,9,4],['WEAPON',12,11,5],['FLOW ×6',9,12,5],['TAUNT → HIT',20,9,4,[8,9]],['WHIP → HIT',20,11,5,[10,9]],['CLIMB → DIVE',20,14,7,[11,2]],['SLAM → PIN',20,15,7,[12,13]],['HIT → SLAM → SUB',20,19,9,[9,12,14]]]
function rate(s,n){const b=s[0].bout;b.stars=clamp(b.stars+n,0,100)}
export function rating(s){let sum=0,high=0;for(const f of s){sum+=f.bout.dealt;high=Math.max(high,f.bout.dealt)}return Math.min(100,Math.round(s[0].bout.stars+(sum>=50?8*Math.min(1,2*(1-high/sum)):0)))}
function crowd(s,n){for(const f of s)if(f.bout.active)f.bout.hype=clamp(f.bout.hype+n,0,100)}
function settle(s,b,ok){const a=calls[b.contract],n=ok?a[2]:-a[3];rate(s,n);crowd(s,n+b.bank*(ok?1:0));if(ok)b.points+=n*10*(1+b.bank*.1);else b.chaos++;b.verdict=ok?b.contract:-b.contract;b.flashT=2;b.contract=b.bank=b.pageAt=0}
export function beat(s,b,k){
 if(!b)return
 if(k===4)rate(s,2.2);if(k===15)rate(s,1.4);if(k===3||k===2)rate(s,.5)
 if(k<=7)for(let j=0;j<3;j++)if(b.card[j]===k){b.card[j]=k+20;crowd(s,4);rate(s,2);b.points+=125;break}
 if(!b.contract)return
 const seq=calls[b.contract][4]
 if(!seq){if(k===b.contract)settle(s,b,true);return}
 if(k<8&&k!==2||k===15)return
 if(seq[b.pageAt]!==k){settle(s,b,false);return}
 b.pageAt++;b.bank+=3;if(b.pageAt===seq.length)settle(s,b,true)
}
export function ledger(s,b,n,clean){
 b.dealt+=n;if(n>=18)rate(s,.9);if(clean)beat(s,b,15)
 const i=b.action===3?18+Math.min(13,b.path||b.move):b.action===14?17:b.hitting?16:Math.min(15,b.blow)
 const g=s[0].bout;if(!g.reps[i])rate(s,.8);else if(g.reps[i]>=4)rate(s,-.35);g.reps[i]++
 if(b.action===3)beat(s,b,12)
}
export function book(s,b){
 const c=b.pilot?.corner;if(!c||c.showSeq===b.showSeen)return
 b.showSeen=c.showSeq
 if(c.book>=1&&c.book<=calls.length-1){
  if(!b.ready&&c.book<=7){b.card[b.bookAt]=c.book;b.bookAt=(b.bookAt+1)%3}
  else if(b.ready&&!b.contract){b.contract=c.book;b.leftT=calls[c.book][1]}
 }else if(c.book===20)b.fireNow=true
}
function wake(b,act,d){act(b,0,d);b.down=b.rock=b.stun=b.vx=b.vz=0;b.guard=d+.14}
export function showTick(s,f,dt,act,hurt,yaw,signal,damage,cut,eliminate){
 const b=f.bout
 b.flashT-=dt;b.announceT-=dt;b.reboundT-=dt;b.venomT-=dt;b.blindT-=dt
 if(b.contract){b.leftT-=dt;if(b.leftT<=0)settle(s,b,false)}
 if(b.venom===0&&b.venomT>0&&Math.floor(b.venomT)!==Math.floor(b.venomT+dt))damage(b,2,0,b.sprayer)
 if(b.fireNow){
  b.fireNow=false
  const v=b.pilot.corner.major%acts.length,[kind,name,p,q]=acts[v]
  let t=null,r=kind===2?4.5:2.7
  for(const o of s){const a=o.bout;if(o!==f&&a.active&&a.ready&&!a.out&&a.link<0&&a.outside===b.outside&&a.roof===b.roof&&[0,1,2,6,10,12,20].includes(a.action)&&dist(o,f)<r){t=o;r=dist(o,f)}}
  b.notice=b.usedMajor?1:b.heat<55?2:b.link>=0||b.air||b.apron||!(b.action===0||kind===1&&[6,8].includes(b.action))?3:kind!==1&&!t?4:0;b.announceT=1.65
  if(!b.notice){
   b.usedMajor=true;b.majorId=v;b.heat=0;b.vx=b.vz=0;crowd(s,10);signal(b,8)
   if(kind===1){wake(b,act,[.28,.18,.56,.41,.68,.75,.34][p]);b.gas=100;b.hp=Math.min(100,b.hp+18);b.heat=85;return true}
   const a=t.bout;f.rotation.y=yaw(f,t);a.vx=a.vz=0;act(a,6,kind===2?p:.84);a.rock=a.lock;a.guard=0;a.catching=0
   if(kind===0){b.rally=true;b.rallyAt=0;b.rallyT=0;b.markSlot=a.slot;b.heat=b.gas=100}
   if(kind===2){b.heat=q;act(b,12,.61);b.hit=true;return true}
   if(kind===3){const j=v-66;a.venom=j;a.sprayer=b.slot;a.blindT=p;a.venomT=[4,0,0,6,0,6,5][j];act(b,12,.56);b.wind=.17;b.hit=true;b.blow=0
    if(j===1)cut(a,26);if(j===4){b.heat=Math.min(40,a.heat);a.heat-=b.heat}
    spawn({at:[1,f.at.x,f.at.y+.49,f.at.z],rotation:[0,f.rotation.y,0],size:[1,1,r],plume:{life:0,rgb:[(q>>16)/255,((q>>8)&255)/255,(q&255)/255]},ends:time.now+1.24})
    if(!b.mode&&Math.random()<(j===2?.72:.33)){b.dq=true;eliminate(b)}return true}
  }
 }
 if(!b.rally)return false
 const t=s[b.markSlot],a=t.bout,row=acts[b.majorId][2]
 if(b.link>=0||b.action===8||b.action===6||a.out||a.link>=0||a.outside!==b.outside||a.roof!==b.roof||dist(f,t)>3.25){b.rally=false;return false}
 b.rallyT-=dt;if(b.rallyT>0)return true
 if(b.rallyAt>=row.length){b.rally=false;act(b,0);return false}
 const word=row[b.rallyAt++],pow=powerMap[word],last=b.rallyAt===row.length
 f.rotation.y=yaw(f,t);b.rallyT=.42;b.guard=.45;b.announceT=1.2;b.notice=0
 if(pow){
  const kick=/kick|boot|stomp|knee|enziguri|roundhouse/.test(word),slam=/slam|suplex|german|backbreaker|ddt/.test(word)
  act(b,slam?4:kick?10:1,.4);b.wind=.13;b.blow=kick?12:b.rallyAt%2;b.hit=true
  hurt(f,t,Math.round(pow*.17),kick?1:0,last?4:.1,last&&slam?.31:0,.25,false,last&&!slam)
 }else{act(b,word==='duck'?11:12,.4);b.hit=true;signal(b,8)}
 if(!last){act(a,6,.56);a.rock=0;a.catching=0;const d=word==='whip'?1.9:word==='rebound'?-1.6:0;a.vx=-Math.sin(f.rotation.y)*d;a.vz=-Math.cos(f.rotation.y)*d}
 else crowd(s,14)
 return true
}
