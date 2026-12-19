import {dives,gestures} from './action45.js'
import {capture} from "./capture.js"
import {take} from './takes.js'
import {loadout} from './loadout.js'
import {catalog,library} from './reelIndex.js'
import {retargetFrame} from './authored.js'
import {clamp} from './rules.js'
// Uncompressed single-entry motion archive. Source precision .0002 m/rad.
let pool=null
files.bytes('cdn/value.755faffc9beec999337b5c251302b012b6b842a4c1cf5590aaa8bf610431a3a2.zip').then(data=>{
 const raw=new Uint8Array(data),v=new DataView(raw.buffer),start=30+v.getUint16(26,true)+v.getUint16(28,true)
 if(v.getUint32(0,true)===67324752&&v.getUint16(8,true)===0&&v.getUint32(18,true)===7586228)pool=new Int16Array(raw.buffer,start,3793114)
 else console.log('Unexpected motion bank layout',raw.length)
}).catch(err=>console.log('Motion archive',String(err)))
const pi=Math.PI,osc=(t)=>t-Math.floor(t),sat=x=>clamp(x,0,1),ease=x=>sat(x)*sat(x)*(3-2*sat(x))
const strikes=['AKI_JAB','AKI_UPPERCUT','BODY_JAB_CROSS','AKI_HOOK_PUNCH','AKI_STRAIGHT_PUNCH','GEN_CROSS','AKI_DOWNWARD_ELBOW','BIG_BODY_BLOW','AKI_LARIAT_P1','AKI_SPINNING_ELBOW','GEN_KNEE','AKI_BIG_BOOT','TIGER_FEINT_KICK','AKI_SPINNING_HEEL_KICK','DROP_KICK','GEN_UPPERCUT']
const paths=['AKI_TIE_UP_P1','TZ_SCOOP_SLAM','AKI_GERMAN_SUPLEX_PIN_P1','WRESTLING_BRAINBUSTER','NECKBREAKER','AKI_FALLAWAY_SLAM_P1','WRESTLING_SUPLEX','AKI_ANGLE_SLAM_P1','DRAGONSCREW','AKI_LOU_THESZ_PRESS_P1','HURRICANERANA','FALCON_ARROW_STANDING','TIGER_FEINT_KICK','AKI_CLOTHESLINE_P1']
const finishes=['PUMPHANDLE_GERMAN_DOUBLE','AKI_STUNNER_P1','WRESTLING_DDT','WRESTLING_CHOKESLAM','WRESTLING_TOMBSTONE','SHARPSHOOTER']
const hybrid={2:['15409','05F95E44','50681A2C',.536,.575,.690],6:['11752','E8F92FF7','489163EE',.481,.531,.655],1:['50005','3F0EEAFD','89E4FEF5',.321,.596,.722],11:['50552','4535B296','E59CFE9E',.707,.769,.901]}
const walk=['GEN_WALK_FWD','LOCO_LIGHT','LOCO_PROWL','LOCO_LUMBER','LOCO_STALK','LOCO_STRUT']
const stance=['IDLE','BOX_IDLE','STANCE_CROUCH','STANCE_WIDE','GEN_IDLE_STANCE','STANCE_BLADED']
const taunts=['TAUNT_FLEX','TAUNT_POINT','TAUNT_CALLOUT','TAUNT_ARMS_WIDE','TAU_HEADCRACK','GEN_TAUNT_ARMS']
const slots=['Stance','Walk','Run','Transition','Taunt','Sell','Fall','Get up','Dodge','Perch','Dive','Cover','Submission','Clinch','Whip','Corner','Rope','Apron','Finisher','Climb','Front lock','Body slam','Overhead','Driver','Neck drop','Backbreaker','Vertical','Arm drag','Joint lock','Press','Roll','Avalanche','Rope drop','Pull back','Jab','Palm','Shovel','Hook','Cross','Heavy','Hammer','Body','Lariat','Backfist','Low kick','High kick','Sweep','Spin kick','Side kick','Uppercut','Gear swing','Breakout','Carry','Groggy','Stomp','Rebound','Entrance','Victory','Throw','Down']
export {slots,library,catalog}
const theater=['TAUNT_FLEX','TAUNT_ARM'+'S_WIDE','TAUNT_CALLOUT','TAU_HEADCRACK','GEN_TAUNT_ARMS','TAUNT_POINT','TAUNT','TAUNT2','TAUNT_SNAP','TAUNT2_HARD','TAUNT_MIRROR','TAUNT2_SLOW','TAUNT_DELAYED','SPINNINGARMSSPREAD','RAPIDCHESTBEATING','TAU_GAMEOVER','TAUNT2_SITOUT','TAUNT_SLOW','TAUNT2_MIRROR','CROTCHCHOP']
const lookup=Object.fromEntries(library.map((k,i)=>[k,i+1]))
function choose(b,receive){
 const a=b.action,i=b.who,p=b.place,g=b.path,t=b.elapsed,total=Math.max(.01,t+b.lock),frac=sat(t/total),stride=b.stride/(2*pi),hurt=b.hp<32||b.legs>50
 let n='',u=frac,w=.65,slot=0,locked=false,leg=.52,arms=1,torso=1,paired=false,matched=''
 if(b.ascend){n=b.stip===2?'CLIMBING_A_ROPE':'ZONE_CLIMB_B';slot=19;u=osc(b.ascent*3);w=.47}
 else if(a===0||a===16){
  const run=b.speed>5.7||a===16
  u=osc(stride);leg=.17
  if(b.apron){slot=17;n='ZONE_APRON_HOP';u=sat(t/.5);w=.25}
  else if(a===16){slot=55;n='GEN_RUN_FWD';w=.68}
  else if(b.speed>.45){slot=run?2:1;n=run?(hurt?'DRUNK_RUN_FORWARD':'GEN_RUN_FWD'):hurt?'DRUNK_WALK':walk[i];w=Math.min(.78,b.speed*.26)}
  else if(b.beat===3&&t<.52){n='AKI_GERMAN_SUPLEX_PIN_BREAKUP';slot=51;u=t/.52;w=.47}
  else if(t<.27&&b.ready){slot=3;n='ACTION_IDLE_TO_STANDING_IDLE';u=t/.27;w=.38}
  else{n=hurt?'INJURED_HURTING_IDLE':stance[i];u=osc((t+.37*b.slot)/catalog[n][2]);w=hurt?.68:.45;leg=.04}
 }else if([1,2,10].includes(a)){
  const kick=a===10&&b.move!==11,low=p>=2&&p<=7
  slot=b.hitting?50:low?54:p===14?16:p===17?17:34+b.blow
  n=b.hitting?'HEAVY_WEAPON_SWING':low?(a===2?'AKI_ELBOW_DROP_P1':'AKI_DOWNWARD_ELBOW'):p===14?'DROP_KICK':p===17?'APRONJAYKICK':strikes[b.blow]||'GEN_JAB'
  const contact=clamp(catalog[n][kick?5:4],.19,.79)
  u=t<b.wind?contact*sat(t/Math.max(.01,b.wind)):contact+(1-contact)*sat((t-b.wind)/Math.max(.01,total-b.wind));w=.76;leg=kick?.76:.1;paired=true
 }else if(a===3){
  u=b.move?sat(1-b.commit/Math.max(.01,b.wind)):osc(t/1.35);paired=true;locked=true;arms=.14;leg=.48
  if(!b.move){slot=b.crane?52:b.clash?20:13;n=b.crane?'OVREHEADPRESS':b.groundHold?'AKI_ANKLE_LOCK_P1':'AKI_TIE_UP_P1';u=b.crane?.15+.53*b.boom:sat(t/.39);w=.43}
  else if(b.move===7){slot=18;n=finishes[i];w=.65}
  else if(b.move===8){slot=14;n='HAMMERTHROW';w=.57}
  else if(!g){slot=13;n=b.move===6?'AKI_RUNNING_KNEE_STRIKE_P1':'ALTERNATINGFOREARMS';w=.48}
  else{
   slot=20+g;n=paths[g];w=.72
   if(p===8||p===9||p===19){slot=15;n='BUCKLEBOMBENZUGIRI'}
   else if(p===17)n='APRONJAYKICK'
   else if(g===1&&i===3)n='WRESTLING_CHOKESLAM_'+(2+(b.round%5))
   else if(g===2&&b.hold!==1)n='TZ_TILT_WHIRL_SLAM'
   else if(hybrid[g]&&!b.release&&!(p>=2&&p<=7)){
    const [key,atk,vic,l,h,d]=hybrid[g],split=1-.66/b.wind,lift=u<split,stage=lift?'LIFT':'DLV'
    n='K26_'+key+'_ATK_'+stage+'_'+atk;matched='K26_'+key+'_VIC_'+stage+'_'+vic
    u=lift?l/h+(1-l/h)*sat(u/Math.max(.05,split)):sat((u-split)/(1-split))*(d-h)/(1-h)
   }
  }
 }else if(a===4){slot=g?20+g:58;n=paths[g]||'GEN_GUARD_HIGH';u=.77+.23*frac;w=.38*(1-frac);leg=.14}
 else if(a===7||a===15){const sub=a===15;paired=true;locked=true;slot=sub?12:11;w=.46;arms=.58;leg=.65
   const age=sub?t:b.coverAge;n=sub?(b.limb===3?'AKI_ANKLE_LOCK_REPEAT':'SHARPSHOOTER'):b.cover===16?'CRUCIFIXPIN':age<.31?'AKI_GERMAN_SUPLEX_PIN_P1':'AKI_GERMAN_SUPLEX_PIN_REPEAT';u=age<.31?age/.31:osc((age-.31)*1.43)
 }else if(a===8){
  if(b.air||t<.31){slot=6;n=b.plane?'FALLING_FLAT_IMPACT':'DYING_BACKWARDS';u=b.air?1-b.air/b.flight:sat(t/.31);w=.36}
  else if(b.down<=b.riseSpan){slot=7;n=b.riseKind===1?'KIP_UP':b.riseKind===2?'CORKSCREW_KIP_UP':b.plane?'GEN_GETUP_FRONT':'GEN_GETUP_BACK';u=1-b.down/Math.max(.01,b.riseSpan);w=.48;leg=.57}
  else{slot=59;n='FALL_B_LOOP';u=osc(t*.8);w=.21}
 }else if(a===6){slot=b.rock?53:5;n=b.rock?'DRUNK_IDLE_VARIATION':['HIT_TO_HEAD','HIT_TO_BODY','HIT_ON_SIDE_OF_HEAD','BIG_RIB_HIT'][b.part]||'HIT_REACTION';w=.8;leg=.11}
 else if(a===9||a===12){slot=a===9?57:4;n=a===9?'TAUNT_ARMS_WIDE':gestures[i];u=a===9?sat(t/2.4):frac;w=.83;leg=.14}
 else if(a===11||a===19){slot=8;n=a===11?'CORKSCREW_EVADE':'GEN_SIDESTEP';w=.51}
 else if(a===13){slot=b.stepUp<b.height?19:9;n=slot===19?(b.height===2?'ZONE_CLIMB_A':'ZONE_MIDROPE_STEP'):b.height===2?'ZONE_PERCH_POSE':'ZONE_MIDROPE_POSE';u=slot===19?b.stepUp%1:osc(t*.5);w=.56}
 else if(a===14){slot=10;n=dives[b.height===1?0:1];u=1-b.air/b.flight;w=.81;paired=true}
 else if(a===20||a===18){slot=p===17?17:p>=13&&p<=18?16:15;n=p===12?'ZONE_PERCH_POSE':p===11?'ZONE_OVER_TOP_OUT':p===14?'ZONE_DUCK_B':p===10?'ZONE_PULLUP_A':p===13?'ZONE_DUCK_A':'INJURED_HURTING_IDLE';u=osc(t*.53);w=.44;leg=.19}
 else {slot=53;n='INJURED_HURTING_IDLE';u=osc(t*.61);w=.54}
 const swap=b.pilot?.corner.edits?.[i*60+slot]
 if(swap){n=library[swap-1]||n;if(locked&&b.move)u=sat(1-b.commit/Math.max(.01,b.wind));matched='';w=.92;if(!locked)leg=.77}
 const card=loadout(b)
 if(card&&library[card[1]-1]){
  n=library[card[1]-1];matched=library[card[7]-1]||'';w=.94;leg=.78
  if(a===14)u=sat(1-b.air/b.flight)
  else if(b.clip)u=b.phase
  else if(a===3&&!b.move)u=b.rising?1-b.rising/.49:b.crane?b.boom:osc(t/1.3)
  else if(a===3)u=sat(1-b.commit/Math.max(.01,b.wind))
  else if([1,2,10].includes(a))u=frac
  else if(a===0||a===12)u=osc(t*card[2]/100/catalog[n][2])
  u=(card[3]+sat(u)*(card[4]-card[3]))/100
 }
 if(!card&&!swap&&!receive&&a===0&&b.apron&&b.speed>.3){n=walk[i];u=osc(stride);w=.54;leg=.32}
 if(!card&&!swap&&!receive&&a===0&&b.speed>3.8&&b.speed<=5.7&&!b.apron){n="GEN_RUN_FWD";u=osc(stride);w=.49;leg=.3}
 if(!card&&!receive&&a===0&&b.bounce>0&&b.speed>2){n='GEN_RUN_FWD';w=.73;u=osc(stride)}
 if(!card&&a===8&&!b.air&&b.down>b.riseSpan&&b.speed>.25){u=osc(t*1.4);arms=.92;leg=.61}
 if(b.crossing&&card)u=1-b.transit/.65
 if(b.crossing&&!card){n=b.crossing===2?b.lowPass?"ZONE_ROLL_IN":"ZONE_DUCK_A":b.lowPass?"ZONE_ROLL_OUT_A":"ZONE_DUCK_B";u=1-b.transit/.65;w=.89;leg=.92}
 if(receive){n=matched||library[(catalog[n]?.[6]||0)-1]||'';arms=1;leg=.95;w=Math.max(w,.61)}
 return [n,u,w,leg,arms,torso,slot]
}
function frame(row,u){
 if(row?.[3]===2)return Array.from({length:15},()=>[0,0,0]);const [offset,len,dur,type]=row,x=sat(u)*30000
 let a=0,b=len-1
 while(b-a>1){const m=(a+b)>>1;if(pool[offset+46*m]<x)a=m;else b=m}
 const l=offset+46*a,r=offset+46*b,t=sat((x-pool[l])/Math.max(1,pool[r]-pool[l])),result=[]
 for(let i=1;i<46;i+=3){const v=[];for(let j=i;j<i+3;j++){const start=pool[l+j]/5000,delta=pool[r+j]/5000-start;v.push(start+t*(type?Math.atan2(Math.sin(delta),Math.cos(delta)):delta))}result.push(v)}
 return result
}
const joints=['Hips','Spine','Spine2','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','Neck']
export function applyReel(f,b,d,all,delta){
 d.performer.reel=0;d.performer.receiving=false
 if(b.action===13)return
 if(b.action===0&&!b.pilot?.corner.parade&&!all.some(t=>t?.bout.pilot?.corner.editing)){d.performer.reel=0;d.performer.receiving=false;return}
 const other=all[b.link]?.bout,anchor=(b.action===5||b.action===8)&&other&&[3,7,15].includes(other.action)?other:null
 let [n,u,w,leg,arms,body,slot]=choose(anchor||b,!!anchor)
 if(!b.ready&&b.pilot?.corner.parade>0){n=library[(loadout(b,"entrance")?.[1]||b.pilot.corner.edits[60*b.who+56]||0)-1]|| (b.pilot.corner.parade>2?['LOCO_STRUT','LOCO_STALK','LOCO_PROWL'][b.pilot.corner.walkIn]:taunts[b.pilot.corner.poseIn]);u=b.pilot.corner.parade>2?osc((6-b.pilot.corner.parade)*1.13):1-b.pilot.corner.parade*.5;w=.81;leg=.84;arms=1}
 if(!b.ready&&b.pilot?.corner.parade>3.02&&b.pilot.corner.parade<4.14&&b.pilot.corner.entryIn){n=b.pilot.corner.entryIn===1?'ZONE_ROLL_IN':'ZONE_DUCK_A';u=(4.14-b.pilot.corner.parade)/1.12}
 if(streetMotion(b,d,delta,u)||capture(b,d,delta,u))return
 if(take(f,b,d,all,delta,lookup[n],u,slot))return
 if(catalog[n]?.[3]===2||b.pilot?.corner.preview>=1905||all.some(h=>h?.bout?.pilot?.corner.duet&&h.bout.pilot.corner.preview>=1905))return
 if(!pool||b.clip&&b.action!==8&&!loadout(b)?.[1]||b.action===8&&b.clip&&b.down>b.riseSpan||b.partnerClip&&b.action===5&&!loadout(all[b.link]?.bout||b)?.[1]){d.performer.reel=0;return}
 if(!anchor&&[8,6].includes(b.action)&&b.last>=0&&b.elapsed<.23){const src=all[b.last]?.bout;if(src&&[1,2,10,14].includes(src.action)&&src.target===b.slot){const r=choose(src,true);if(r[0]&&r[0]!=='HIT_REACTION'){n=r[0];u=r[1]}}}
 if(b.action===12&&!loadout(b)&&f.matwork?.taunt&&!b.pilot?.corner.edits?.[b.who*60+4])n=theater[(f.matwork.taunt+b.who*3)%20]
 if(b.action===8&&f.matwork?.swing&&!anchor){n=['','GEN_JAB','AKI_HOOK_PUNCH','DRAGONSCREW','GEN_KNEE'][f.matwork.swing];u=sat(1-f.matwork.cool*2);w=.68}
 if(!anchor&&b.action===8&&!b.air)for(const target of all){const s=target?.bout;if(!s||s.action!==14||s.air>.38||Math.hypot(target.at.x-f.at.x,target.at.z-f.at.z)>2.65)continue;const recipe=loadout(s),track=library[(recipe?.[1]||0)-1],partner=recipe?.[7]||catalog[track]?.[6];if(partner){const sample=choose(s,true);n=sample[0];u=sample[1];w=.68;arms=.93;leg=.69;break}}
 const preview=b.pilot?.corner.preview
 if(preview&&b.pilot.corner.editing){n=library[preview-1];u=osc(time.now/Math.max(.55,catalog[n][2]));w=1;leg=arms=body=1}
 for(const host of all){const pilot=host?.bout?.pilot;if(pilot?.player!==me||!pilot?.corner.editing||!pilot.corner.duet||!b.active)continue
 const c=pilot.corner,lead=host===f
 if(!lead&&(b.ready||host.bout.ready))continue
 if(!lead&&b.slot!==(host.bout.slot===0?1:0))continue
 n=library[(lead?c.preview:c.previewB)-1];const master=catalog[library[c.preview-1]];if(!master||!catalog[n])continue
 u=(c.trimPreview[0]+(c.trimPreview[1]-c.trimPreview[0])*osc(time.now*c.ratePreview/100/Math.max(.55,master[2])))/100;w=1;leg=arms=body=1
 const slam=c.previewPath||/SLAM|SUPLEX|BOMB|DRIVER|DDT/.test(library[c.preview-1]);const rise=sat((u-.15)/.4),drop=sat((u-.55)/.34),lift=rise-drop,roll=slam?(rise*.5+drop*.5):0
 const pivot=slam?.17*rise:0,ang=lead?-pivot:roll*1.57
 const hips=d.size.y*.49,ground=host.at.y-1.1
 d.rotation=[ang,lead?-Math.PI/2:Math.PI/2,0];d.at.z=host.at.z
 d.at.x=host.at.x+(lead?-.32:.29-.19*lift+.12*drop)-Math.sin(d.rotation.y)*Math.sin(ang)*hips
 const poseFrame=frame(catalog[n],u),footL=poseFrame[12],footR=poseFrame[13]
 const sink=catalog[n][3]?0:clamp(Math.min(footL[1],footR[1])-.07,0,.65)
 d.at.y=ground-(slam&&!lead?0:Math.max(sink,slam?rise*.51:0))+(slam&&!lead?lift*.93-drop*.69:0)+hips*(1-Math.cos(ang))
 }
 const row=catalog[n];if(!row){d.performer.reel=0;return}
 const p=frame(row,u);d.performer.reel=lookup[n];d.performer.sample=u;d.performer.receiving=!!anchor
 const add=(obj,j,x=0,y=0,z=0)=>delta(d,j,x,y,z,w*(/Leg|Foot/.test(j)?leg:/Arm/.test(j)?arms:body))
 if(row[3]){
  const first=frame(row,0)
  for(let i=1;i<joints.length;i++){
   const q=p[i].map((v,j)=>{const a=v-first[i][j];return clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.48,1.48)})
   if(i===14&&n.startsWith('WRESTLING_')){const neck=p[3].map((v,j)=>clamp(.42*Math.atan2(Math.sin(v-first[3][j]),Math.cos(v-first[3][j]))+.22*Math.atan2(Math.sin(p[2][j]-first[2][j]),Math.cos(p[2][j]-first[2][j])),-.75,.75));add(d,'Neck',...neck)}else add(d,joints[i],q[0],q[1],q[2])
  }
 }else retargetFrame(d,p,add)
}

import {streetMotion} from './streetMotion.js'
