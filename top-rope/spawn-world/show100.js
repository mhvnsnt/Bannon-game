import {cushion} from "./cushion106.js"
import {grip} from "./grip106.js"
import {keys105} from './sip105.js'
import {arc} from './arc118.js'
let juice,air118,bottle105
import {model} from './king100.js'
import {guestRig} from './guest39.js'
import {play,stop} from 'lib/motion'
const takes=['drink','guard_stance','idle','prefight_intro','react_anger','react_laugh','run','sit_idle','sit_stand','talk_gesture','walk','wave','Co_IGrenade','Co_IGrenade_return']
const accents100=[]
let begin104=0,hall,chair,stage,body,rig,last,track,angle=0
const keys=['‹','clip','›','orbit','exit'].map(text=>spawn({press:{},text,style:'display:none'}))
import {pack} from './bank119.js'
export function step(dt){
 for(const t of having('corner','player'))if(t.player===me){const c=t.corner
 // Venue and rules belong to the first seat. Keep the playable shell outside ringside bounds.
 let active=false
 for(const f of having('bout'))if(!f.bout.slot){const a=f.bout.pilot?.corner;active=!!(a?.dojoBout&&!a.venue&&!a.kit[0])}
 if(active&&!hall)hall=spawn({dojo100:true,at:[1,0.53848876953125,-99.2397879414173,-0.40135955810546875],size:[2066,746.4175403217885,2066],rotation:[0,Math.PI,0],passable:true})
 if(hall&&active!==hall.dojo100)hall.dojo100=active
 if(active&&!accents100.length)for(const x of [-8,8])for(const z of [-11,11])accents100.push(spawn({dojo100:false,at:[1,x,5,z],color:[.91,.08,x>0?65:222],'light/lamp':{intensity:300,range:23,castShadow:false}}))
 if(!active&&accents100.length){for(const light of accents100)destroy(light);accents100.length=0}
 for(const light of accents100){light['light/lamp'].intensity=360;light.color=[.91,.08,light.at.x>0?65:222]}
 if(juice&&c.dojo100!==13){destroy(juice);juice=null}
 if(bottle105&&c.dojo100!==1){destroy(bottle105);bottle105=null}
 if(chair&&c.dojo100!==8&&c.dojo100!==9){destroy(chair);chair=null}
 if(!stage&&(c.panel===11||c.dojo100))stage=spawn({dojo100:true,at:[2,0.347412109375,-63.045024478333744,-0.258941650390625],size:[1333,481.55970343341187,1333],rotation:[0,Math.PI,0],passable:true});if(!c.dojo100){if(body){destroy(body);body=null;last=null;for(const k of keys)k.style='display:none';mainCamera.at=[1,0,3,8];mainCamera.rotation=[-.28,0,0];mainCamera.camera=.7}return}
 for(const f of having('bout'))if(f.bout.pilot===t&&f.bout.ready)c.dojo100=0
 if(body&&body.hold106!==(c.dojo100===1)){destroy(body);body=null;last=null;track=null}if(!body){rig=guestRig(model);body=spawn({hold106:c.dojo100===1,king100:c.dojo100!==1,performer:{},'motion/body':{rig:rig.id},at:[2,0,.027,0],rotation:[0,Math.PI,0],size:[2,2,2],passable:true});angle=0}
 const i=c.dojo100-1,name=takes[i];if(last!==name&&rig.clips?.includes(name)){if(track&&last)stop(body,track,0);track=rig.motion(name==='sit_idle'?'chair_loop':name==='sit_stand'?'chair_rise':name,{loop:true});play(body,track,{here:true,fade:0});last=name;begin104=time.now}
 // Carry the hips clear of the stationary seat as the thighs extend.
 const phase104=(time.now-begin104)%(621/30),u104=last==='sit_stand'?Math.min(1,Math.max(0,(Math.min(phase104,621/30-phase104)-2.12)/1.52)):0
 const walk104=u104*u104*(3-2*u104);const seatLift108=last==='sit_idle'||last==='sit_stand'?.075:0;body.at.y=.027+seatLift108;body.at.x=.34*walk104;body.at.z=.59*walk104
 if(!chair&&(last==='sit_idle'||last==='sit_stand'))chair=spawn({seat105:true,passable:true,at:[2,-.046,.102,-.13],size:[1,.81,1],rotation:[0,Math.PI+.62,0]})
 if(chair){const a=cushion[last==="chair_rise"||last==="sit_stand"?1:0],p=(time.now-begin104)*30%(a.length-1),k=Math.floor(p);chair.size.y=a[k]+(a[k+1]-a[k])*(p-k)}
 if(last==='Co_IGrenade'&&i===12){const frame=Math.floor((time.now-begin104)*60)%pack.grenade.frames,air=frame>=pack.grenade.active[0]
 if(juice&&air!==air118){destroy(juice);juice=null}
 if(!juice){juice=spawn({[air?'stock108/p132':'stock108/p131']:true,passable:true,at:[2,0,1,0],size:[1,.079,1],rotation:[0,0,0]});air118=air}
 const [X,Y,Z]=arc[Math.min(pack.grenade.active[0],frame)],s=Math.max(0,frame-pack.grenade.active[0])/60;juice.at=[2,X+4*s,Math.max(.045,Y-.015+2.8*s-4.9*s*s),Z+2*s];juice.rotation=[Math.min(9,s*10),0,0]}
 if(last==='drink'){
 if(!bottle105)bottle105=spawn({can105:true,passable:true,at:[2,0,1,0],size:[1,.174,1],rotation:[0,0,0]})
 const f=Math.max(0,(time.now-begin104)*30%grip.length-1),i=Math.floor(f),[X,Y,Z,a,b,d]=grip[i].map((v,j)=>v+(grip[i+1][j]-v)*(f-i))
 bottle105.at=[2,X-.067*a,Y+.027-.067*b,Z-.067*d];bottle105.rotation=[Math.acos(Math.max(-1,Math.min(1,b))),Math.atan2(a,d),0]
 }
 let x=canvas.safeArea[0]+4,w=Math.min(440,canvas.safeArea[2]-8);keys[1].text=name==='drink'?'CMU drink · not Tekken':i===13?'173 return':name||''
 for(let j=0;j<5;j++){const k=keys[j],v=w*[.11,.39,.11,.21,.18][j];k.style=c.clean?'display:none':`position:absolute;left:${x}px;top:${canvas.safeArea[1]+canvas.safeArea[3]-48}px;width:${v-2}px;height:42px;background:#0b172bee;color:#ffdf98;text-align:center;font:bold ${j===1?Math.min(13,(v-6)/12.6):13}px/42px Arial;border:1px solid #548081;border-radius:6px`;x+=v}
 if(keys[0].press.pressed)c.dojo100=(i+13)%14+1;if(keys[1].press.pressed||keys[2].press.pressed)c.dojo100=(i+1)%14+1;if(keys[3].press.held)angle+=dt*1.6;if(keys[4].press.pressed)c.dojo100=0
 const e=mainCamera;if(!e.inspect63){e.at=[2,Math.sin(angle)*3.45,1.43,Math.cos(angle)*3.45];e.rotation=[-.12,angle,0];e.camera=canvas.width>canvas.height?.82:1.24}e.showTest=last
 }}
