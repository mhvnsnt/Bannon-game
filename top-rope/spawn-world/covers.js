import {clamp,dist,rope} from './rules.js'
import {direction} from './rhythm.js'
// Keys are one-based indexes into PINS in the owner's moveset_schema.
// This card uses the standard, showboat and standing surprise slots.
export const pinNames=['','LATERAL PRESS','LEG HOOK','DOUBLE HOOK','JACKKNIFE','GRAPEVINE','KNEE PRESS','ARM HOOK','TURNOVER','BOOT PRESS','ONE ARM','SEATED PRESS','PUSH-UP','INSIDE CRADLE','SMALL PACKAGE','LA MAGISTRAL','CRUCIFIX','SUNSET FLIP','VICTORY ROLL','RANA','ROLL THROUGH','SIDE ROLL','PRAWN HOLD','SCHOOLBOY','BRIDGE ROLL','BACKSLIDE','REAR VICTORY ROLL','REAR CRADLE','REAR SUNSET','ROLLING PRAWN']
const home=[2,5,1,3,6,7]
export function cover(b,x,z,power){
 const d=direction(x,z)
 return power?[9,12,11,10,6][d]:[home[b.who],4,2,1,3][d]
}
export function legalCover(b,c){return !b.standingOnly&&b.mode!==3&&b.stip!==2&&b.roof===c.roof&&!b.apron&&!c.apron&&b.outside===c.outside&&(!b.outside||b.mode===2)&&!b.out&&!c.out&&c.link<0}
export function surprise(f,t,x,z,mod){
 if(!t||dist(f,t)>1.30)return 0
 const b=f.bout,c=t.bout
 if(!legalCover(b,c)||b.gas<8||b.rollLock>0||!(c.action===6||c.action===20&&[18,19,20,21].includes(c.place)||c.action===0&&c.gas<12))return 0
 const rear=(f.at.x-t.at.x)*Math.sin(t.rotation.y)+(f.at.z-t.at.z)*Math.cos(t.rotation.y)>0
 const d=direction(x,z)
 return rear?(mod?[27,28,29,24,26]:[23,26,25,24,27])[d]:(mod?[18,19,20,21,22]:[14,17,13,15,16])[d]
}
export function countTime(b){return b.cover>=13?.59:b.cover>=9?.99:b.cover===4?.82:.9}
// Only settled, face-up shoulders count. Shoulder proxies follow rock and
// rebound; a bounce or a rotation onto one shoulder clears the accumulator.
export function settleBack(f,dt){
 const b=f.bout
 b.rollLock=Math.max(0,b.rollLock-dt);b.coverLock=Math.max(0,b.coverLock-dt)
 const shoulder=.09+Math.max(0,f.at.y+(b.roof?-3:b.outside?1.24:0)-.61)+Math.abs(Math.sin(f.rotation.z))*.24
 if(b.action===8&&!b.plane&&!b.air&&b.link<0&&b.down>Math.max(b.riseSpan,.55)&&shoulder<=.15)b.shoulders+=dt
 else b.shoulders=0
}
export function procedural(f,t,dt){
 const b=f.bout,c=t?.bout
 const standing=b.action===0&&b.speed<.35&&b.lock<=0
 const across=b.action===4&&(b.release===1||[2,4,5,6,11].includes(b.path))||b.action===8&&b.last!==c?.slot&&c?.last===b.slot&&!b.air&&b.down>b.riseSpan&&b.link<0
 if(!t||!(standing||across)||!legalCover(b,c)||c.last!==b.slot||b.item||b.coverLock||c.shoulders<.35||!b.freeRopes&&b.stip!==3&&rope(t)||dist(f,t)>1.15||b.link>=0){b.dwell=0;b.lookAt=-1;return 0}
 if(b.lookAt!==c.slot){b.lookAt=c.slot;b.dwell=0}
 b.dwell+=dt
 if(!across&&b.dwell<.85)return 0
 b.dwell=0;b.coverLock=3
 return across?b.path===2||b.release===1?4:1:home[b.who]
}
const kFacing=k=>k===5?0:Math.PI
export function layOver(f,t,pin,auto){
 const b=f.bout,c=t.bout,flip=c.plane>0,r=b.outside?7.57:4.55
 const scramble=pin>=13
 b.cover=c.cover=pin;b.coverAge=c.coverAge=0;b.autoFall=c.autoFall=auto
 c.shoulders=b.dwell=0;b.coverLock=c.coverLock=3;c.plane=0;c.path=c.release=c.boost=c.flop=0;c.air=0;c.down=Math.max(.88,c.down)
 if(scramble){b.rollLock=b.pilot?1.5:9;b.gas=Math.max(0,b.gas-8)}
 if(flip)t.rotation.y+=Math.PI
 const a=t.rotation.y,parallel=pin===4||pin===5||pin===11||scramble
 const forward=parallel?-.36:.12,side=parallel?.02:pin===9?.42:.18
 f.at.x=clamp(t.at.x+Math.sin(a)*forward+Math.cos(a)*side,-r,r)
 f.at.z=clamp(t.at.z+Math.cos(a)*forward-Math.sin(a)*side,-r,r)
 f.rotation.y=a+(parallel?kFacing(pin):1.57)
 c.timer=scramble?.39:.24;c.elapsed=0
}
