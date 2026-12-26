import {ranked75,cam75} from './rank75.js'
import {body74} from './bank74.js'
import {records62,display62} from './names62.js'
import {single59} from './bank59.js'
import {single51} from './bank51.js'
import {link48} from './pool48.js'
import {direct47} from './reach47.js'
import {bank} from './lane.js'
import {holds} from './holds29.js'
import {byMotion} from './filmIndex.js'
import {equivalent} from "./equivalents.js"
import {raw,quick,model,profiles,defaults,styles} from './slotBook.js'
export {raw,quick,model,profiles,defaults,styles}
export const W=358+109+439
const ids=Object.fromEntries(model.map((x,i)=>[x[3],467+i])),keys=Object.fromEntries(quick.map((x,i)=>[x[0],358+i]))
export let names=[],table=null
const offset=676*358+689*439
import {labels,packed} from './records.js'
const extra=[...Object.entries(bank),...holds.map(([name,base,from,del])=>[name,bank[base.toUpperCase()]||bank[name.toUpperCase()]||(/GROUND/.test(from)?bank['ANKLE LOCK']:0)])]
 names=labels.slice(0,14999).concat(extra.map(()=>"unknown"))
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function word(i){const j=Math.floor(i*8/3),r=i*16-j*6,k=(alphabet.indexOf(packed[j])<<18)|(alphabet.indexOf(packed[j+1])<<12)|(alphabet.indexOf(packed[j+2])<<6)|alphabet.indexOf(packed[j+3]);const v=k>>(8-r);return (v&255)*256+((v>>8)&255)}
table=true
export function preset(profile,s){if(!table||profile<0)return 0;return s<358?word(profile*358+s):s>=467?word(676*358+profile*439+s-467):0}
import {presets} from './ownerPresets.js'
export function entry(i){
 if(!i)return ['Unassigned',0,0,0]
 if(i>=15000){const reel=i>=16000?presets[i-16000]?.[4]:extra[i-15000]?.[1];return ['unknown',0,reel||0,reel?1:0]}
 const a=offset+4*(i-1),m=word(a)+65536*word(a+1)
 const link=m===65535?0:byMotion[m]||direct47[m]||link48[m]||single51[i]||single59[i]||ranked75[i]?.[0]
 const label=cam75[i]||records62[i]||names[i-1]||((display62[m]==='TBD'?'TBD':'unknown')+(m===65535?'':' · motion '+m))
 return [label,m,link||0,link?3:0]
}
// Per pilot: slot key, record, hand-set animation, tempo, in point, out point, delivery family, contact, alternate performer.
const stride=9
export function get(c,id,s){if(!c||s==null||s<0)return null;const k=id*W+s,a=c.cards;for(let i=a.length-stride;i>=0;i-=stride)if(a[i]===k){const r=[];for(let j=1;j<stride;j++)r.push(a[i+j]);if(!r[1]&&r[0]&&ranked75[r[0]])r[1]=entry(r[0])[2];return r}return null}
export function assign(c,id,s,v){if(v&&(!body74(v[1])||!body74(v[7])||v[0]&&entry(v[0])[1]===65535))return;const k=id*W+s,a=Array.from(c.cards);for(let i=a.length-stride;i>=0;i-=stride)if(a[i]===k)a.splice(i,stride);if(v)a.push(k,...v);c.cards=a}
export function template(c,id,s){const p=c.templates[id]-1;if(p<0)return null
 if(p<676&&s<358){const rec=preset(p,s);if(rec)return [rec,entry(rec)[2],100,0,100,0,50,0]}
 if(p>=676&&s>=467){const reel=preset(p-676,s);if(reel)return [0,reel,100,0,100,0,50,0]}
 return null}
export function route(b,kind){
 const p=b.place,g=b.path,a=b.action,d=b.dir||0,high=a===2||b.move===3||b.move===4,side=high?'heavy':'light',rear=p===1||b.hold===1,run=b.boost>=3.6||b.stored>=3.6
 let m='',q='',r=-1
 if(kind==='entrance'){const clock=b.pilot?.corner.parade||0;q=clock>2?'entrance':clock>1?'pre_pose':'pre_taunt';m='PM_WARMUP';r=299}
 else if(b.rally){q='comeback';m='OA_COMEBACK';r=314}
 else if(b.usedMajor&&b.announceT>0){q='payback_1';m='OA_FREEZE';r=315}
 else if(a===0||a===16){m=a===16||b.speed>=3.6?'BS_RUN':b.speed>=.25?'BS_WALK':'BS_STANCE';r=b.speed>=.25?309:308}
 else if(a===9){q='victory';m='BS_WIN';r=305}
 else if(a===12){const dir=(b.tauntDir||b.dir||0)%4;q=['taunt_crowd','taunt_opponent','taunt_wakeup','taunt_favorite'][dir];m=['TC_STAND','TO_STAND','TW_RING','TS_SIG'][dir];r=241+dir*5+(b.tauntNum||0)}
 else if(a===6){m=b.rock?'BS_SELL_STUN':b.pop>10?'BS_SELL_H':'BS_SELL_L'}
 else if(a===8)m=b.down<=b.riseSpan?'BS_GU_BASE':'BS_SELL_KO'
 else if(a===11){m='DF_ROLL';r=90}
 else if(a===13){m='BS_CLIMB';q='turnbuckle_climb';r=203}
 else if(a===14){q=b.fin?'dive_finisher':b.spring?'spring_standing':b.height===1?'dive_middle_rope':b.outside?'dive_outside':b.lowAim?'dive_top_grounded':'dive_top_standing';m=b.fin?'FIN_TOP':b.spring?'SB_TR_ST':b.height===1?'DV_MR_L':b.lowAim?'DV_TR_L_SUP':'DV_TR_L';r=b.fin?146:b.spring?150:b.height===1?139:b.lowAim?144:145}
 else if(a===7){q='leverage_pin_'+(1+b.cover%3);r=177+b.cover%2;m=['','PN_LATERAL','PN_LEG_HOOK','PN_DBL_LEG','PN_JACKKNIFE','PN_GRAPEVINE','PN_KNEE','PN_ARM_HOOK','PN_PRONE'][b.cover]||'PN_RU_CRUCIFIX'}
 else if(a===15){q=b.limb===3?'hold_limb_leg':'hold_limb_arm';m=b.limb===3?'SUB_FOOT':'SUB_UPPER';r=b.limb===3?75:74}
 else if(a===3||a===1||a===2||a===10){
  const hold=a===3&&b.move!==5&&b.move!==6
  if(b.fin||b.move===7){q='fin_'+(1+d);r=43+d;m=b.outside?'FIN_SIDE':'FIN_RING'}
  else if(b.signature||a===3&&b.move&&b.power&&b.heat>=50){q='sig_'+(1+d);r=38+d;m='SIG_RING'}
  else if(b.crane||b.release){q=b.release?'carry_slam':'carry_powerbomb';m=b.release?'CARRY_PB_DROP':'CARRY_POWERBOMB';r=b.release?97:92}
  else if(b.move===8){q='whip_rebound_attack';m='IW_ACTION';r=127}
  else if(p>=2&&p<=7){const k=(p-2)%3;m=(p<5?'GS_':'GP_')+['UP','SD','LO'][k]+(hold?'_GRAP':'_ATK');q='ground_'+(p<5?'up':'down')+(hold?'_grapple_'+side:'_strike');r=60+(p-2)*4+(hold?high?2:1:0)}
  else if(p===12){q=rear?'corner_avalanche_rear':'corner_avalanche_front';r=rear?117:116;m=rear?'CN_TR_GRAP':'CN_TF_GRAP'}
  else if(p>=8&&p<=11||p===19){q=p===11?'corner_tree_of_woe':run?'corner_running':hold?'corner_grapple_'+side:'corner_strike';r=run?102:p===11?104:p===9?100:hold?33:34;m=p===11?'CN_TW_HEAVY':p===10?'CN_S_GRAP':'CN_'+(p===9?'R_':'F_')+(hold?'HGRAP':high?'HEAVY':'LIGHT')}
  else if(p===17||b.apron){q=hold?'apron_grapple_in':'apron_strike_in';m=hold?'AP_FR_GRAP':'AP_FR_HEAVY';r=hold?131:130}
  else if(p===15||p===16){q='rope_rebound_'+(hold?'grapple':'strike');m=hold?'IW_R_GRAP':'IW_R_HEAVY';r=hold?126:125}
  else if(p===13||p===14||p===18){q=hold?'rope_lean_grapple':'rope_lean_strike';m=hold?'RP_L_HGRAP':'RP_L_LIGHT';r=hold?121:120}
  else if(b.outside){q=hold?'outside_grapple':'outside_strike';m=hold?'RS_F_TIEUP':'RS_F_HEAVY';r=hold?170:171}
  else if(run){q=hold?'run_grapple':'run_strike';m=hold?'ST_F_RUN_G':'ST_F_RUN_H';r=hold?9:8}
  else if(hold){q='grapple_'+(rear?'back':'front')+'_'+side;m='ST_'+(rear?'R_':'F_')+(high?'HGRAP':'LGRAP');r=(rear?23:12)+(high?1:0)+2*d}
  else {q=rear?'rear_strike':'stand_'+side+'_'+['neutral','up','down','left','right'][d];r=rear?25:high?3+d:a===10?48+d:d%3;m=rear?'ST_R_HEAVY':high?'ST_F_HEAVY':'ST_F_LIGHT'}
 }
 const variants=[],detailed=[]
 if(b.passMove)detailed.push(b.passMove===2?'DF_LEAPFROG':'DF_DROPDOWN','CT_CATCH_RUN')
 if(a===3&&b.guard>0)detailed.push(rear?'CT_COUNTER_REAR':'CT_COUNTER_GRAP')
 if(a===3&&b.fin&&b.track<.12)detailed.push('CAF_APPROACH')
 if(a===3&&b.hold===2&&b.twirl)detailed.push('FC_SPIN')
 if(a===3&&b.crane&&b.place>=8&&b.place<=19)detailed.push('CARRY_'+['PB','CR','FM','SH'][b.hold%4]+'_ENV')
 if(a===3&&b.place===17&&!b.move)detailed.push('AP_DRAG')
 if(a===14&&b.outside&&b.height===2)detailed.push('DV_TR_OUT')
 if(a===15&&b.hold===2)detailed.push('FC_SUB')
 if(a===11)detailed.push('BS_DODGE')
 if(a===8&&b.flip)detailed.push('GP_TURN')
 if(a===3&&b.groundHold&&b.speed>.18)detailed.push("CARRY_DRAG")
 if(a===0&&b.call===1&&b.guard>0)detailed.push(b.part===3?"DF_BLK_LOW":"DF_BLK_HIGH")
 if(a===0&&b.call===3&&b.guard>0)detailed.push("DF_BRK_SUB")
 if(a===11&&b.guard>.4)detailed.push("DF_BRK_GRAP")
 if(a===3&&b.crane&&b.boom>.15&&b.boom<.85)detailed.push("CARRY_"+["PB","CR","FM","SH"][b.hold%4]+"_TRANS")
 if(b.action===14&&b.launch===8)detailed.push(b.lowAim?'DV_BR_SUP':'DV_BR_ST')
 if(a===0&&b.speed>.35&&b.pilot?.corner){const x=b.pilot.corner.x,z=b.pilot.corner.z;if(Math.abs(x)>Math.abs(z)*2)detailed.push('BS_STRAFE');else if(z>.45)detailed.push('BS_BACK')}
 if(a===0&&b.speed>.35&&b.bounce>0)detailed.push('BS_RUN')
 if(a===0&&b.guard>0&&b.call===1)detailed.push('BS_BLOCK')
 if(a===8&&b.guard>0&&b.down<=b.riseSpan)detailed.push('BS_GU_INSTANT')
 if(a===8&&b.link<0&&b.down<=b.riseSpan&&b.outside)detailed.push('BS_GU_ROLL')
 if(a===11&&b.guard>.43)detailed.push('DF_ROLL')
 if(a===8&&b.down<=b.riseSpan&&b.legs>50)detailed.push('BS_GU_KNEE')
 if(a===8&&b.down<=b.riseSpan&&b.hp<22)detailed.push('BS_GU_SLOW')
 if(a===8&&b.down<=b.riseSpan&&b.place===13)detailed.push('BS_GU_ROPE')
 if(a===0&&b.speed<.35&&b.hp<22)detailed.push('BS_IDLE_H')
 if(a===0&&b.speed<.35&&b.gas<25)detailed.push('BS_IDLE_T')
 if(a===3&&b.team===1)detailed.push(b.fin?p>=8&&p<=12?'TG_FIN_CORNER':'TG_FIN_STAND':b.crane?'TG_ASSIST':p>=2&&p<=7?'TG_GROUND':p>=8&&p<=12?'TG_CORNER':b.move===8?'TG_LAUNCH':'TG_DOUBLE')
 if(b.exchange>0)detailed.push(b.team===2?'RB_SUR_SKIN':'TG_HOTTAG')
 if(b.team===2&&[1,2,3,10].includes(a))detailed.push(b.apron?'RB_SUR_APRON':a===3?'RB_ELIM_GRAP':'RB_ELIM_STRK')
 if(b.team===2&&b.action===20)detailed.push('RB_SUR_HANG')
 if(a===3&&b.place===17)detailed.push(b.move===8?'EL_LG_THROW':'EL_LG_GRAP')
 if(b.roof&&b.fin)detailed.push('EL_RF_THRU')
 if(a===3&&b.hold===3)detailed.push(b.move?'CARRY_FM_DROP':'CARRY_FIREMAN')
 if(a===3&&b.place===14)detailed.push('RP_T_TANGLE')
 if(a===3&&b.place===13&&b.move===5)detailed.push('RP_L_CHOKE')
 if(a===12&&b.apron)detailed.push(b.outside?'TC_AP_OUT':'TC_AP_IN')
 if(a===9&&b.elapsed>1)detailed.push('BS_CELEBRATE')
 if(a===20&&p===17)detailed.push('EL_LG_HANG')
 if(a===11&&b.window>0)detailed.push('DF_DUCK')
 if(a===3&&b.move===8&&p>=8&&p<=12)detailed.push('IW_H_CORNER')
 if(a===3&&b.fin&&b.stip===2)detailed.push('FIN_LADDER')
 if(a===15&&b.fin)detailed.push('FIN_SUB')
 if(a===3&&b.move===7&&b.stip===3)detailed.push('FIN_CELL')
 if(b.team===1&&b.exchange>0)detailed.push('MT_TAG_HOTTAG')
 if(b.team===1&&b.fin)detailed.push('FIN_TAG')
 if(b.team===1&&[1,2,3,10].includes(a))detailed.push(a===3?'MT_TAG_LIFT':'MT_TAG_ATK')
 if(b.team===2&&b.fin)detailed.push('FIN_RUMBLE')
 if(a===13&&b.stip===1)detailed.push('EL_CG_CLIMB')
 if(a===14&&b.launch===3)detailed.push('EL_LD_DIVE')
 if(a===7&&b.outside)detailed.push('RS_G_PIN')
 if(a===15&&b.outside)detailed.push('RS_F_SUB')
 if(a===11)detailed.push(b.dir===2?'DF_BACKSTEP':b.dir>=3?'DF_SIDESTEP':'DF_ROLL')
 if(a===0&&b.call===1&&b.callTime>0)detailed.push('DF_PARRY')
 if(a===3&&b.move&&b.path){const phase=1-b.commit/Math.max(.01,b.wind);detailed.push(phase<.16?'CAF_GRAB':phase<.73?'CAF_TRANS':phase<.96?'CAF_IMPACT':'CAF_LANDING')}
 if(a===7)detailed.push('CAF_PIN')
 if(a===0&&b.speed>.4&&b.speed<5&&b.dir)detailed.push(b.dir===2?'BS_BACK':'BS_STRAFE')
 if(a===0&&b.speed<=.4&&!kind)detailed.push(b.hp<35?'BS_IDLE_H':b.gas<25?'BS_IDLE_W':b.rock?'BS_IDLE_G':'BS_IDLE_T')
 if(a===3&&b.grip===7)detailed.push('CARRY_DRAG')
 if(a===3&&b.move===8&&b.outside)detailed.push('CARRY_DR_THROW')
 if(a===0&&b.guard>0&&b.call===3)detailed.push('DF_BRK_GRAP')
 if(a===12&&b.usedMajor&&b.announceT>0)detailed.push(b.majorId>=37?'OA_FREEZE':'OA_HULK')
 if(a===3&&b.clash)detailed.push('ST_F_STRUGGLE')
 if(a===3&&rear&&!b.move)detailed.push('ST_R_WAIST')
 if(a===3&&!b.move&&!b.crane)detailed.push('ST_F_CHAIN')
 if(a===14){const source=['','MR','TR','LG','EB','BR','EB','LG','BR'][b.launch]||'TR',floor=b.lowAim?'_SUP':''
 if(b.fin)detailed.push(b.launch===6?'FIN_TABLE':b.launch>=7?'FIN_LEDGE':b.launch===3?'FIN_LADDER':b.launch===4?b.stip===3?'FIN_CELL':'FIN_LEDGE':'FIN_TOP')
 if(b.spring)detailed.push('SB_TR_'+(floor?'SUP':'ST'))
 detailed.push('DV_'+source+(b.launch>=3?floor||'_ST':(b.power?'_H':'_L')+floor))}
 if(a===7)detailed.push(['','PN_LATERAL','PN_LEG_HOOK','PN_DBL_LEG','PN_JACKKNIFE','PN_GRAPEVINE','PN_KNEE','PN_ARM_HOOK','PN_PRONE','PN_FOOT','PN_ONE_ARM','PN_SEATED','PN_PUSHUP','PN_RU_CRADLE','PN_RU_SMALLPKG','PN_RU_MAGISTRAL','PN_RU_CRUCIFIX','PN_RU_SUNSET','PN_RU_VICTORY','PN_RU_RANA','PN_RU_ROLLTHRU','PN_RU_OKLAHOMA','PN_RU_PRAWN','PN_RR_SCHOOLBOY','PN_RR_OCONNOR','PN_RR_BACKSLIDE','PN_RR_VICTORY','PN_RR_CRADLE','PN_RR_SUNSET','PN_RR_ROLLPRAWN'][b.cover])
 if(a===3&&b.crane){const z=b.hold%4;detailed.push(b.release?'CARRY_'+['PB','CR','FM','SH'][z]+'_DROP':['CARRY_POWERBOMB','CARRY_CRADLE','CARRY_FIREMAN','CARRY_SHOULDER'][z])}
 if(a===15)detailed.push(['SUB_T_NECK','SUB_T_BACK','SUB_T_ARM','SUB_T_LEG'][b.limb])
 if(a===13&&b.ascend)detailed.push(b.stip===2?'MT_LADDER':b.ascent>=1?'MT_CAGE_TOP':'MT_CAGE_CLIMB')
 if(a===8&&b.down<=b.riseSpan)detailed.push(['BS_GU_BASE','BS_GU_KIP','BS_GU_HAND','BS_GU_ZOMBIE'][b.riseKind])
 if(a===8&&b.out)detailed.push('BS_LOSE')
 if(b.crossing)detailed.unshift(b.crossing===1?b.lowPass?'BS_SLIDE_OUT':'BS_RING_OUT':b.lowPass?'BS_ROLL_IN':'BS_RING_IN');if(a===8&&!b.air&&b.speed>.25)detailed.unshift('BS_CRAWL')
 if(a===0&&!kind){if(b.speed>.4&&b.hp<32)detailed.push('BS_HURT_WALK');if(b.speed>=4.6)detailed.push('BS_SPRINT');if(b.apron)detailed.push('BS_APRON_UP');if(b.guard>0)detailed.push('BS_BLOCK')}
 if([1,2,3,10].includes(a)){
 const g=a===3
 if(p>=18&&p<=21)detailed.push('GG_'+['ROPE','CORN','BENT','STUN'][p-18]+(g?'_GRAP':'_STRK'))
 if(b.roof)detailed.push(g?high?'EL_RF_SLAM':'EL_RF_GRAP':'EL_RF_STRK')
 if(b.outside)detailed.push(p>=2&&p<=7?g?'RS_G_GRAP':'RS_G_STRK':g?rear?'RS_R_TIEUP':'RS_F_TIEUP':high?'RS_F_HEAVY':'RS_F_LIGHT')
 if(b.stip===1&&p>=8&&p<=12)detailed.push(g?'MT_CAGE_SLAM':'EL_CG_SCRAPE')
 if(b.stip===3&&p===13)detailed.push('MT_HIAC_WALL')
 if(b.hold===2&&g)detailed.push(high?'FC_HEAVY':'FC_LIGHT')
 if(b.fin&&p===21)detailed.push('GG_STUN_FIN')
 if(b.power&&b.heat>=50&&!b.fin)detailed.push(p>=2&&p<=7?'SIG_GROUND':p>=8&&p<=12?'SIG_CORNER':b.outside?'SIG_SIDE':'SIG_RING')
 if(b.hitting)detailed.push('OA_WEAP_STRK')
 if(p<2&&run)detailed.push('ST_'+(rear?'R':'F')+'_RUN_'+(g?'G':high?'H':'L'))
 if(p===8&&run)detailed.push('CN_F_RUN_'+(g?'G':high?'H':'L'))
 if(run&&p>=9&&p<=11)detailed.push(['CN_R_RUN','CN_S_RUN','CN_TW_RUN'][p-9])
 if(p===10&&!g)detailed.push('CN_S_HEAVY')
 if(p===13)detailed.push(run?'RP_L_RUN':high&&!g?'RP_L_HEAVY':'RP_L_LIGHT')
 if(p===14)detailed.push(run?'RP_M_RUN':'RP_M_HEAVY')
 if(p===15&&!high&&!g)detailed.push('IW_R_LIGHT')
 if(p===16)detailed.push(high?'IW_P_HEAVY':'IW_P_LIGHT')
 if(p===17)detailed.push(rear?'AP_FR_REAR':g&&high?'AP_FR_HGRAP':m)
 if(p>=2&&p<=7&&b.power)detailed.push((p<5?'GS_':'GP_')+['UP','SD','LO'][(p-2)%3]+'_LIMB')
 if(b.flow>0&&!g)detailed.push('ST_F_COMBO')
 }
 if(kind==='entrance')detailed.push(b.pilot.corner.parade>2?'PM_WARMUP':b.pilot.corner.parade>1?'PM_STAREDOWN':'PM_LOCKUP')
 if(a===3&&b.move===7&&b.power)variants.push('super_finisher')
 if(a===15&&p>=2&&p<=7)variants.push(p<5?'ground_up_submission':'ground_down_submission',b.limb===3?'hold_ground_sub_2':'hold_ground_sub_1')
 if(a===3&&b.crane)variants.push(b.release?'carry_throw':['carry_powerbomb','carry_cradle','carry_firemans','carry_shoulder'][b.hold%4])
 if(a===14&&b.spring&&!b.fin)variants.push(b.outside?'spring_outside':b.apron?'spring_apron':run?'spring_running':'spring_corner')
 if(a===12&&b.announceT>0&&b.usedMajor&&b.majorId>=37)variants.push('payback_2')
 if(a===12&&b.ready&&b.outside)variants.push(b.power?'other_show_2':'other_show_1')
 if(a===3&&b.move&&b.stored>1.4&&!b.crane)variants.push('other_drag_attack')
 if(a===8&&!b.air&&b.down<=b.riseSpan)variants.push('wakeup')
 if(a===3&&p===10)variants.push('ground_seated_grapple');if([1,2,10].includes(a)&&p===10)variants.push('ground_seated_strike')
 if(a===3&&p>=2&&p<=7&&b.rising)variants.push(p<5?'ground_up_deadlift':'ground_down_deadlift')
 if(a===3&&p>=8&&p<=11&&b.move===5)variants.push('corner_choke')
 if(p===17&&b.outside)variants.push(a===3?(high?'apron_suplex_out':'apron_drag'):'apron_strike_out')
 if(b.outside&&run)variants.push(a===3?'other_run_grapple':'other_run_strike')
 if(a===14&&b.launch===8&&!b.fin)variants.push('dive_barricade')
 const extra=([1,2,3,10].includes(a)?{2:'ground_head_up',4:'ground_feet_up',5:'ground_head_down',7:'ground_feet_down',8:'corner_front',9:'corner_back',10:'turnbuckle_seated'}:{})[p];return [...variants.map(k=>keys[k]),keys[extra],keys[q],kind==='entrance'?keys.entrance:undefined,...detailed.map(k=>ids[k]),ids[m],r,quick[(keys[q]||0)-358]?.[1]]
}
export function loadout(b,kind){const c=b.pilot?.corner;if(!c)return null;const i=b.who,opts=route(b,kind)
 if(c.manual?.[i]>906&&[1,2,3,7,10,12,14,15].includes(b.action)){const pick=get(c,i,c.manual[i]-907);if(pick)return pick}
 for(const s of opts){const a=get(c,i,s);if(a)return a}
 if(c.templates[i])for(const s of opts){const a=template(c,i,s);if(a?.[1])return a}
 return null}
