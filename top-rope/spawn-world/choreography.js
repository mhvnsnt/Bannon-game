import {model as kingModel} from './king100.js'
import {looks67,fit67} from './route67.js'
import {stitched64,sample64} from './drape64.js'
import {write63,spread63} from './twist63.js'
import {drive as play43,join102,live114} from "./drive43.js"
import {suits,route42} from "./target42.js"
import {cast} from './cast.js'
import {drive} from './paths.js'
import {authored} from './authored.js'
import {coverPose} from './coverPose.js'
import {guard,hands,recovery} from './selling.js'
import {bind} from './grips.js'
import {pathAt} from './paths.js'
import {mat,pads,cable} from './positions.js'
import {plant} from './footing.js'
import {extension} from './impact.js'
import {stored} from 'lib/motion/stored'
import {pose} from 'lib/motion'
import {cm} from './roster.js'
import {model as m0} from './bannon.js'
import {model as m1} from './viper.js'
import {model as m2} from './brutus.js'
import {model as m3} from './titan.js'
import {model as m4} from './cain.js'
import {model as m5} from './kiko.js'
import {settleJoint} from './motor.js'
import {fitGear} from './finery.js'
const maime54=stored(suits[103],{legs:[],arms:[],chains:[],holds:[]})
const rigs=[m0,m1,m2,m3,m4,m5].map(m=>stored(m,{legs:[],arms:[],chains:[],holds:[]}))
const models=['bannon','viper','brutus','titan','cain','kiko']
const {sin,cos,max,min,abs,PI}=Math
const sat=x=>min(1,max(0,x))
const ease=x=>sat(x)*sat(x)*(3-2*sat(x))
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const peak=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const lerp=(a,b,t)=>a+(b-a)*t
const dolls=[]
import {motion,play} from 'lib/motion'
const shapeTracks=rigs.map((r,i)=>[0,1,2,3].map(k=>motion(r,'shape'+i+'_'+k,1,(p,t,u)=>{
 const scale=.9+.2*u
 if(k<2)p.scale((i>=4?'':'mixamorig')+(k?'Neck':'Head'),scale,k?1:scale)
 else for(const side of ['Left','Right'])for(const bone of k===2?['Arm','UpLeg']:['ForeArm','Leg'])p.scale((i>=4?'':'mixamorig')+side+bone,1,scale)
},{keys:2,blends:2,loop:true})))
// Each pose is authored in the shared upright bind frame. Transform its delta
// into that joint's local axes before applying it to the actual weighted skin.
const axes={"Hips": [-0.0, 0.0, 1.0, 0.0, 1.0, 0.0, -1.0, 0.0, -0.0], "Spine": [-0.071247, -0.0, 0.997459, 0.071066, 0.997459, 0.005076, -0.994924, 0.071247, -0.071066], "Spine1": [-0.124035, 0.0, 0.992278, 0.123077, 0.992278, 0.015385, -0.984615, 0.124035, -0.123077], "Spine2": [-0.124035, 0.0, 0.992278, 0.123077, 0.992278, 0.015385, -0.984615, 0.124035, -0.123077], "Neck": [0.287348, -0.0, 0.957826, -0.275229, 0.957826, 0.082569, -0.917431, -0.287348, 0.275229], "Head": [0.287348, -0.0, 0.957826, -0.275229, 0.957826, 0.082569, -0.917431, -0.287348, 0.275229], "RightShoulder": [0.0, -0.894427, -0.447214, 0.0, -0.447214, 0.894427, -1.0, -0.0, -0.0], "RightArm": [0.0, -0.532813, -0.846233, -0.0, -0.846233, 0.532813, -1.0, -0.0, -0.0], "RightForeArm": [0.251354, -0.219933, -0.942577, 0.194207, -0.942577, 0.271722, -0.948211, -0.251354, -0.194207], "RightHand": [0.348743, -0.116248, -0.929981, 0.290549, -0.929981, 0.225204, -0.891044, -0.348743, -0.290549], "LeftShoulder": [-0.0, 0.894428, -0.447213, -0.0, -0.447213, -0.894428, -1.0, 0.0, 0.0], "LeftArm": [-0.0, 0.532813, -0.846233, -0.0, -0.846233, -0.532813, -1.0, 0.0, 0.0], "LeftForeArm": [0.251354, 0.219934, -0.942577, 0.303718, -0.942577, -0.138942, -0.919008, -0.251354, -0.303718], "LeftHand": [0.345285, 0.049326, -0.937201, 0.340391, -0.937201, 0.076081, -0.874593, -0.345285, -0.340391], "RightUpLeg": [0.092871, -0.201218, -0.975134, 0.07539, -0.975134, 0.208398, -0.99282, -0.09287, -0.075392], "RightLeg": [-0.181236, -0.181236, -0.966596, -0.148305, -0.966596, 0.209043, -0.972193, 0.181237, 0.148303], "RightFoot": [0.735684, -0.348482, -0.580801, 0.316864, -0.580802, 0.749844, -0.598637, -0.735683, -0.316865], "RightToeBase": [0.735684, -0.348482, -0.580801, 0.316864, -0.580802, 0.749844, -0.598637, -0.735683, -0.316865], "LeftUpLeg": [0.09287, 0.201218, -0.975134, 0.113373, -0.975134, -0.19042, -0.989203, -0.09287, -0.113373], "LeftLeg": [-0.166571, 0.181713, -0.969141, -0.197279, -0.969141, -0.147806, -0.966093, 0.166571, 0.197279], "LeftFoot": [0.717137, 0.358568, -0.597615, 0.668149, -0.597614, 0.443209, -0.198222, -0.717137, -0.668148], "LeftToeBase": [0.717137, 0.358568, -0.597615, 0.668149, -0.597614, 0.443209, -0.198222, -0.717137, -0.668148]}
import {applyReel} from './library.js'
const actors=[]
function turn(d,j,x=0,y=0,z=0){
 if(!d.joints)d.joints={};d.joints[j]=[x,y,z]
}
function layer(d,j,x,y,z,w){
 const v=d.joints[j]||[0,0,0];d.joints[j]=v.map((q,i)=>q+Math.atan2(sin([x,y,z][i]-q),cos([x,y,z][i]-q))*w)
}
function commit(d,j,x=0,y=0,z=0){
 const cap52=/Hand$/.test(j)?.54:/ForeArm$|Leg$/.test(j)?2.36:3.1,s52=Math.min(1,cap52/(Math.hypot(x,y,z)||1));x*=s52;y*=s52;z*=s52
 const name=map39(d.skin42||rigs[d.performer.id])[j];if(!name)return
 if(d.performer.id>=4&&!d.skin42||!axes[j]){write63(d,name,x,y,z);return}
 const r=axes[j],cx=cos(x/2),sx=sin(x/2),cy=cos(y/2),sy=sin(y/2),cz=cos(z/2),sz=sin(z/2)
 const a=cy*sx*cz+sy*cx*sz,b=sy*cx*cz-cy*sx*sz,c=cy*cx*sz-sy*sx*cz,w=cy*cx*cz+sy*sx*sz
 const i=r[0]*a+r[3]*b+r[6]*c,k=r[1]*a+r[4]*b+r[7]*c,l=r[2]*a+r[5]*b+r[8]*c
 write63(d,name,Math.asin(max(-1,min(1,2*(w*i-k*l)))),Math.atan2(2*(w*k+i*l),1-2*(i*i+k*k)),Math.atan2(2*(w*l+i*k),1-2*(i*i+l*l)))
}
import { originals } from './originals.js'
import {styles} from "./flight41.js"
import {slot41,guestRig,guests,map39,parts39} from './guest39.js'
import {morph} from 'lib/motion/stored'
import {stop} from 'lib/motion'
function dress(f,id,b){
 const king=!!b.pilot?.corner.king100,guest=king?5:b.pilot?.corner.guest39||0,file=king?kingModel:guest>=3?b.pilot.corner.path39:guests[guest-1],rg=file&&file.startsWith('cdn/')&&file.endsWith('.glb')?guestRig(file):null
 const entry=b.persona>=1326?b.persona-1326:b.persona===40?13:!id&&b.persona<=1?0:-1,look=rg?8:looks67[b.persona]||originals[entry]?.[1][b.pilot?.corner.wear32[entry]||0]||0
 const skin=rg||(look===103?maime54:suits[look]?guestRig(suits[look]):null)
 const cloth64=!rg&&(look===28||!look&&id===5)&&stitched64()
 let d=dolls[b.slot]
 if(d?.performer&&(d.drape64!==undefined)===cloth64&&d.performer.id===id&&d.sourceChoice===look&&d.registered===rg)return d
 if(d?.performer)destroy(d)
 const h=cm[id]/100
 d=spawn({[cloth64?"drape64":rg?king?'king100':guest===4?slot41(file):parts39[guest-1]:look?"source"+look:models[id]]:cloth64?b.slot+1:rg&&guest===3?file:true,performer:{id},'motion/body':{rig:(skin||rigs[id]).id},passable:true,at:[1,f.at.x,0,f.at.z],size:[h,h,h],rotation:[0,f.rotation.y,0]})
 d.skin65=skin||rigs[id];if(cloth64)d.sample64=sample64;d.skin42=skin;d.registered=rg;d.sourceChoice=look;dolls[b.slot]=d;return d
}
function playBody(f,b,d,dt){
 const id=b.who,a=b.action,t=b.elapsed,m=b.move,h=(!d.registered&&fit67[d.sourceChoice]?.[1])||(b.persona>=1326?originals[b.persona-1326]?.[2]:0)||cast[b.persona-1]?.[7]||cm[id]*.01,south=id===1,tall=id===3
 const loose=a===0||a===16||a===3&&!m,walk=loose?sat(b.speed/3.65):0,dash=walk*sat((b.speed-5)/3.4),step=b.stride,cycle=sin(step),beat=walk*cycle
 const breath=sin(time.now*[4.7,7.6,5.6,3.9,3.2,2.85][id]+b.slot),jab=a===1,smash=a===2,plus=a===10,high=b.height===2
 const fist=(jab||smash||plus)?extension(t,b)*(1-ramp(t,b.wind+.055,b.wind+(smash?.35:.21))):0
 const load=smash||plus?peak(t,0,b.wind*.6,b.wind*.67,b.wind):0
 const boot=plus&&m!==11?fist:0,upper=plus&&m===11?fist:0
 const grab=a===3,held=a===5,follow=a===4,slamming=grab&&(m===3||m===4||m===7),snap=grab&&m?1-sat(b.commit/b.wind):0
 const after=follow?1-ramp(t,.03,.46):0,duck=a===11?sin(PI*sat(t/.46)):0,roll=south?sat(b.roll/.28):0
 const flat=a===8,air=flat&&b.air>0,prone=flat&&!air,getting=0,brace=sin(PI*getting)
 const sell=a===6?1-ramp(t,.074,.43):0,home=a===0||a===16,resting=prone&&!b.out&&b.link<0
 const taunt=a===9?1:a===12?peak(t,.08,.39,.8,1.07):0
 const lead=south?-1:1,punch=b.blow%5===3?1:b.blow%5===4?-1:(jab?lead:-lead),twist=lead*(south?.52:.24),mash=sin(t*15+b.mash)*.16
 let pitch=-.12-.12*walk-.13*dash,spin=twist*(1-walk)+.24*beat,lean=.05*beat
 let knee=.25+.036*breath,shift=0,ax=f.rotation.x,az=f.rotation.z,ay=f.rotation.y
 let center=f.at.y-1.1+h*.5+.012,ground=b.roof?3:b.floorY
 if(jab||smash||plus){
  spin=lerp(twist+lead*.68*load,punch*.42,fist);pitch+=.23*load-.42*fist+.48*boot+.4*upper
  knee+=load*.64;shift=0;lean=boot*.38+upper*.23
 }else if(grab||follow){
  spin=.07;pitch=-.32+.035*breath;knee=.59
  if(slamming||follow&&m>=3&&m<=7){
   const load=sin(PI*snap);knee+=.95*load;pitch+=.57*snap-.47*after;spin+=((m===7?[-.38,1.3,-.72,0,0,.78][id]:-.38))*(snap-after)
   if(m===7&&id===3)knee+=1.09*after
  }else if(m===1||m===2||m===8){spin+=(m===8?-1:1)*(snap+after)*1.18;pitch-=after*.4}
  if(m===5)pitch+=.42*snap-.57*after
 }else if(held){pitch=-.23+.23*b.lift;spin=mash;knee=.39+b.lift*.35}
 else if(a===12||a===9){spin=.22*breath;pitch=-.28+.53*taunt;knee=.55-.33*taunt}
 else if(a===13||a===17){knee=1.56;pitch=-.55+.07*breath;spin=.03}
 else if(a===14){pitch=.1;spin=0;ax=-1.48*ramp(t,0,.29)}
 else if(a===7){ax=-1.35;pitch=-.17;center=ground+.51;spin=0}
 else if(a===15){knee=1.73;spin=mash;center=ground+.59;ax=.1;pitch=-.46}
 else if(flat){
  spin=.12*breath;pitch=-.1;knee=.17
  if(prone){ay+=PI;ax=1.54*(1-getting);pitch-=.98*brace;center=ground+.227+(h*.5-.214)*getting+.025*abs(breath)+max(0,f.at.y-ground-.62);knee+=brace*1.42}
  else {const blend=ramp(1-b.air/b.flight,.4,1);ax+=1.54*2*blend;ay+=PI*blend;center-=.28*blend}
 }
 const cain=id===4,kiko=id===5,feint=a===19?1-ramp(t,.025,.26):0
 let owner=null
 if(held||air&&b.fin)for(const other of having('bout'))if(other.bout.slot===(held?b.link:b.last))owner=other.bout
 const driven=held&&owner?.who===4&&owner.move===7,driver=cain&&(grab||follow)&&m===7
 const pct=driven?sat(1-owner.commit/owner.wind):driver?(follow?1:snap):0
 const plunge=ramp(pct,.815,1)*(follow?1-ramp(t,.21,.76):1),inverted=ramp(pct,.085,.615)
 if(driven){az=PI*inverted;ax=0;pitch=-.19*(1-inverted);spin=0;knee=.15;center=ground+h*.5+.07+.58*ramp(pct,.05,.5)-.62*plunge}
 if(air&&owner?.who===4&&b.fin){const k=ramp(1-b.air/b.flight,0,1);ax=1.54*k;az=PI*(1-k);ay+=PI*k;center=ground+.25+(h*.5-.225)*(1-k)+.08*sin(PI*k)}
 if(driver){spin=0;pitch=-.34+.38*inverted-.22*plunge;knee=.28+.76*sin(PI*inverted)+1.43*plunge;center-=.165*plunge}
 if(held&&owner?.who===5&&owner.move===7){pitch=-.23-.96*ramp(1-owner.commit/owner.wind,0,1);spin=.65;lean=.31}
 if(kiko&&grab&&m===7){pitch=-.27-.51*snap;spin=-.54+1.12*snap;knee=.52+.75*snap}
 if(cain&&(loose||a===12)){pitch=-.04-.1*walk;spin=.1*beat;knee=.17+.16*walk}
 if(kiko&&(loose||a===12||a===19)){pitch=-.055-.18*walk+.15*feint;spin=.51+.2*beat+.51*feint;knee=.21+.44*feint;lean=-.17*feint}
 const effort=(grab?b.strain:held?owner?.strain||0:0),shake=effort*sin(t*12.4),rise=grab?b.boom:held?b.lift:0
 const swingOut=follow&&b.release?peak(t,0,.31,.59,.94):0
 if(grab&&!driver&&!(kiko&&m===7)){
  pitch+=rise*.28+b.bend*.35+.23*shake;lean+=.15*effort*sin(t*8.5);spin+=b.yawLoad*.71
  knee=.58+effort*(.48+.46*sin(t*12.4+1))+.43*sin(PI*rise)+.15*walk
  if(b.release===2)pitch-=.53*snap
 }
 if(held&&!driven&&!(owner?.who===5&&owner.move===7)){
  az=rise*1.56+.14*shake;ax=rise*.11;spin*=.6
  center=ground+h*.5+1.01*rise+effort*(.094*sin(t*12.4)-.105)
 }
 if(swingOut){
  const arch=b.release===1
  if(arch){ax=1.2*swingOut;pitch=.54*swingOut;knee+=.58*swingOut;center-=.42*swingOut;shift=-.47*swingOut}
  else if(b.release===2){pitch=-1.22*swingOut;knee+=.85*swingOut}
  else {spin+=Math.sign(b.release)*swingOut*1.43;lean=.44*swingOut;knee+=.39*swingOut}
 }
 if(flat&&b.release){
  const k=air?1-b.air/b.flight:1,front=b.release===2,twirl=abs(b.release)===3
  az=1.56*(1-k)+(twirl?sin(k*PI)*1.36:0)
  ax=(front?-1.55:1.55)*k*(1-getting)+(b.release===1?-2*PI*k*(1-getting):0)
  if(!air)ax=(front?-1.55:1.55)*(1-getting)
  ay=f.rotation.y
  if(air)center=ground+lerp(h*.5+1.01*b.heightAt,.24,k*k)+4*k*(1-k)*b.amplitude
 }
 if(a===11&&!south){pitch=-.93*duck;knee=duck*1.95}
 if(a===6){
  const wobble=min(1,b.rock*3),hinge=sin(t*8.3)
  ax=az=0;pitch+=(b.part===0?.54:-.53)*sell+(-.33+.26*hinge)*wobble
  spin+=.44*sell+wobble*.41*hinge;lean+=b.torque*sell+.42*cos(t*6)*wobble;knee=.55+.18*sell+(.41+.35*sin(t*10))*wobble
 }
 if(prone&&b.flop){
  const land=ramp(t,0,.32+abs(b.flop)*.16)
  ax=(b.plane?-1.54:1.54)*land*(1-getting);az=b.flop*sin(PI*land);ay=f.rotation.y
  center=lerp(ground+h*.46,center,land)+abs(b.flop)*.12*sin(land*PI)
  pitch+=(b.plane?-.51:.43)*(1-land);lean+=b.flop*(1-land)
 }
 if(roll){knee+=.76*roll;spin-=1.33*roll;lean+=.56*roll;pitch-=.25*roll}
 const up=resting?recovery(b):null
 const g=home||up||a===6?guard(b,walk,beat,dash,breath):null
 if(home&&!roll){pitch=g.pitch;spin=g.spin;lean=g.lean;knee=g.knee}
 if(a===6&&b.rock&&b.part===1)pitch-=.47*min(1,b.rock*3)
 if(a===18){lean=.35*breath;spin=mash}
 if(!flat&&!driven&&a!==15&&a!==7&&a!==11&&a!==17&&a!==14)center+=.93*(cos(knee*.5)-1)+.052*abs(beat)
 const spot=b.place,gripped=held&&owner,station=a===20||gripped&&!owner.move&&!owner.crane,atMat=mat(spot),strike=(jab||smash||plus)&&!b.hitting,dir=b.blow%5
 const back=[2,6,11].includes(b.path),dropkick=plus&&spot===14,stomp=strike&&atMat&&smash
 const seq=grab?b.track:follow?1:0,motion=seq*(follow?1-ramp(t,.16,.66):1),inPath=gripped&&b.path
 if(station){
  spin=.04*breath;pitch=-.18;knee=.44
  if(spot===10||spot===12){center=ground+(spot===12?1.6:.29);pitch=-.41+.06*breath;knee=1.67}
  else if(spot===11){center=ground+.96;az=PI;ax=0;pitch=-.25;knee=.91}
  else if(spot===14){center=ground+.86;pitch=-1.39;ax=-.26;knee=.41}
  else if(spot===20||spot===16){pitch=-1.11+.09*breath;knee=.57}
  else if(pads(spot)||cable(spot)){pitch=spot===9?-.58:.19;lean=.1*breath;knee=.58;center-=.06}
  if(atMat){const q=b.rising?ramp(.49-b.rising,0,.49):0;center=ground+.24+q*.61;ax=(b.plane?-1.54:1.54)*(1-q);ay=f.rotation.y;lean=(b.plane?1:-1)*PI*b.flip/.39;pitch=-.79*q;knee=.15+q*.65}
 }
 if(grab&&!m&&b.hold===1){pitch=-.42;knee=.68}
 if(held&&owner?.carry38){az=owner.carry38===2?1.52:0;ax=0;pitch=owner.carry38===1?-.44:0;center=ground+1.61}
 if(held&&!owner?.move&&b.hold===1){pitch=-.12;knee=.39}
 // Roll the pelvis around its own spine; no head-to-foot cartwheel.
 const rollOnMat=held&&atMat?(b.flip>0?b.flip/.39:b.path===10?b.track:0):0
 if(rollOnMat){lean=0;ay=f.rotation.y+(b.flip?PI:0);ax=(b.flip?-1:1)*(b.plane?-1.54:1.54)}
 if(grab&&b.clash>0){pitch=-.51+.12*sin(t*16);knee=.73;spin=.19*cos(t*14);lean=-b.leverage*.43}
 if(grab&&b.groundHold){pitch=-1.39+.46*(b.rising?1-b.rising/.49:0);knee=1.47;spin=0}
 if(grab&&spot===12&&!b.move)pitch=.16
 if(grab&&[10,11,14,20].includes(spot)&&!b.move){pitch=-.68;knee=1.22}
 if(inPath){const v=pathAt(owner,b.track);center=ground+v.y+.055*shake;ax=v.x;az=v.z;ay=f.rotation.y;spin=0;pitch=-.085;knee=.22+.16*abs(breath)}
 if((grab||follow)&&b.path&&!b.release&&!driver&&!atMat){
  const drop=ramp(seq,.46,1)*(follow?after:1),arc=b.path===6?ramp(seq,.65,1):ramp(seq,.24,.97)
  spin=b.path===7?motion*1.03:.04;pitch=-.32+.27*shake;knee=.54+.48*sin(seq*PI)+.27*effort
  if(back){const stretch=arc*(follow?1-ramp(t,.17,.8):1);pitch+=.88*stretch;ax=1.14*stretch;center=ground+.92-.47*stretch;shift=-.32*stretch}
  else if(b.path===3){knee+=1.42*drop;pitch-=.31*drop;center-=.36*drop}
  else{pitch-=.84*drop;knee+=drop*(b.path===5?1.44:.65);lean=.31*drop}
 }
 if(flat&&(b.path||!b.flop&&!b.release&&!b.fin)){
  const k=air?1-b.air/b.flight:1
  if(b.path){center=ground+.24+(b.path===3?.79*(1-k):0)+.07*sin(PI*k)+getting*(h*.5-.24);az=b.path===3?PI*(1-k):0;ax=(b.plane?-1.54:1.54)*k*(1-getting)}
  else if(!air)ax=(b.plane?-1.54:1.54)*(1-getting)
  ay=f.rotation.y
 }
 if(strike){
  if(spot!==0){
   if(id===0){pitch-=.14*fist;knee+=.23*load}
   if(south){spin-=.24*fist;lean-=.17*fist}
   if(id===2){spin+=punch*.35*fist;pitch+=.22*load}
   if(tall){pitch+=.23*load-.25*fist}
   if(cain){lean+=.21*load;pitch-=.19*fist}
   if(kiko){knee+=.29*fist;spin-=.23*fist}
  }
  if(spot===1){spin+=.27*punch*fist;pitch-=.25*fist}
  if(spot===9||spot===8||spot===19){lean+=.31*punch*fist;knee+=.34*fist}
  if(spot===13||spot===18||spot===17){spin+=punch*.41*fist;pitch-=.17*fist}
  if(atMat){pitch=stomp||plus?-.24:-1.19*fist-.32;knee+=stomp||plus?.14:1.12*fist}
  else if([10,11,14,20].includes(spot)){pitch-=.53*fist;knee+=.69*fist}
  else if(spot===12)pitch+=.68*fist
  else if(spot===15||spot===16)spin+=.42*fist
  if(dir===1)pitch+=.23*fist
  if(dir===2)pitch-=.29*fist
  if(dir>=3){spin+=punch*.77*fist;lean+=punch*.22*fist}
  if(dropkick){center=ground+.93+.49*fist;ax=1.17*fist;pitch=-.42;shift=.38*fist}
 }
 // Never run a recovery over a pin or a submission.
 let hipRoll=PI*rollOnMat
 if(up){
  const w=up.blend,v=up.values,z=up.finish
  if(!air&&b.fin&&!b.path)ay=f.rotation.y
  if(!b.flop||t>.53){
   const pain=(.5+.5*sin(t*4.9))*sat((100-b.hp)/72)*(1-w)
   hipRoll=.42*pain*(b.ribSide||1);pitch-=.14*pain
  }
  if(w){
   ax=v[2];az=0;ay=f.rotation.y+up.yaw;hipRoll=up.twist
   pitch=lerp(v[3],g.pitch,z);lean=g.lean*z;spin=g.spin*z
   center=lerp(center,ground+(v[1]-.06*cos(ax))*h,w);knee=lerp(v[5],g.knee,z)
  }
 }
 if(b.action===12&&b.majorId>=66&&b.usedMajor&&b.hit&&b.announceT>0){pitch=-.28;spin=-.22;knee=.56}
 if(b.ascend){knee=.82;pitch=-.15;spin=.074*sin(26*b.ascent);if(b.stip===2&&b.ascent>=1){pitch=.14;knee=.54}}
 const morph=b.pilot?.corner.form,sx=1+(morph?.[id*2]||0)*.01,sy=1+(morph?.[id*2+1]||0)*.01
 const row=cast[b.persona-1],bulk=row&&!fit67[d.sourceChoice]?Math.min(1.25,Math.max(.8,row[8])):1
 d.size=[h*sx*bulk,h*sy,h*sx*bulk];d.performer.fabric=0;d.performer.piping=0 // original textures until explicitly customized
 const outfit=b.pilot?.corner.suit,baseIdx=id*7
 d.performer.trunks=outfit?.[baseIdx]||0;d.performer.shirt=outfit?.[baseIdx+1]||0;d.performer.wrist=outfit?.[baseIdx+2]||0;d.performer.boots=outfit?.[baseIdx+3]||0;d.performer.mask=outfit?.[baseIdx+4]||0;d.performer.logo=outfit?.[baseIdx+5]||0;d.performer.dye=outfit?.[baseIdx+6]||0
 d.performer.cut=b.cut;d.performer.rage=b.beast
 if(b.clip&&rigs[id].bones){authored(f,b,d,h,ground,turn)
  if(a===3&&b.clip===4&&dolls[b.link]?.performer&&b.phase>.16&&b.phase<.7){
   const sign=id>=4?'Right':'Left';bind(d,sign,sign==='Left'?1:-1,b,h,dolls[b.link],-.23,.03,0,turn);bind(d,sign==='Left'?'Right':'Left',sign==='Left'?-1:1,b,h,dolls[b.link],-.23,.03,0,turn)
  }
  return}
 if(b.partnerClip&&a===5){
  const spinCut=b.partnerClip===4, q=b.phase,drop=spinCut?.7:.8,hit=spinCut?.16:.32
  const turnIn=ramp(q,hit,spinCut?.5:.48),land=ramp(q,spinCut?.5:.48,drop),fold=1-land
  spin=turnIn*(spinCut?-.53:.32)*fold;lean=turnIn*.16*fold;pitch=(spinCut?-1.06:.2)*turnIn*fold
  knee=.51+.4*turnIn;center=ground+lerp(.88,.24,land);ax=(spinCut?-1.54:1.54)*land;az=0
 }
 if(b.cover&&b.link>=0&&(a===7||a===8)&&rigs[id].bones){coverPose(f,b,d,turn,h,ground);return}
 if(strike){pitch-=.45*b.reachLean*fist;spin+=punch*.23*b.reachLean*fist}
 if((grab||follow)&&b.path>0&&b.path<14&&!b.release&&!atMat){
  const body=drive(b,grab?b.track:1,follow?t:-1,shake)
  pitch=body.pitch;knee=body.knee;ax=body.x;az=0;spin=body.spin;lean=body.lean
  center=ground+body.y;shift=body.shift;ay=f.rotation.y
 }
 if(inPath&&b.path===10&&atMat){
  az=0;hipRoll=PI*ramp(b.track,0,1)
 }
 // No repeat stand-to-flat rotation during the impact bounce. Only the
 // head spike still has an inverted-to-back settling rotation to finish.
 if(flat&&air&&b.path>0&&b.path<14){
  const land=ramp(1-b.air/b.flight,0,1),headFirst=b.path===3&&!atMat
  ax=headFirst?lerp(-PI,1.54-2*PI,land):(b.plane?-1.54:1.54)
  ay=f.rotation.y;az=0;pitch=-.085;spin=0;lean=0
  center=ground+.24+(headFirst?.79*(1-land):0)+.07*sin(PI*land)
 }
 if(a===14&&b.card41){const v=styles[b.card41],u=sat(1-b.air/b.flight),q=ramp(u,.08,.93);ax=(v.k===1?1.16:v.k===2?-.41:v.k===4?1.39:-1.41)*q+2*PI*v.spin*q;knee+=sin(PI*u)*(v.spin?1.32:.31);if(v.k===6)ay+=PI*q}
 // Pivot around mid-body for throws and rolls instead of spinning about a boot.
 const cx=cos(ax),sx=sin(ax),cz=cos(az),sz=sin(az),cy=cos(ay),sy=sin(ay),off=h*.5
 if(!a&&b.guard>0&&b.call===1){pitch=-.32;knee=.58;for(const s of ['Left','Right']){layer(d,s+'Arm',1.24,0,s==='Left'?.33:-.33,.85);layer(d,s+'ForeArm',1.32,0,0,.9)}}
 if(b.crossing){const k=1-b.transit/.65;const tuck=sin(PI*k);ax+=b.lowPass?-PI*2*k:-1.15*tuck;center=ground+.25+(h*.5-.25)*(1-tuck);knee+=tuck*.89}
 if(b.action===8&&b.air&&b.path)center=f.at.y-.29
 if(a===14&&b.air&&b.venue!==1&&b.venue!==3){const e=max(abs(f.at.x),abs(f.at.z));const q=sat(1-abs(e-5)/1.19);center+=max(0,2.59-center)*q*q*(3-2*q)*sat(b.air*9)}
 d.rotation=[ax,ay,az];d.at.x=f.at.x+off*(cy*sz-sy*sx*cz)-shift*sy;d.at.y=center-off*cx*cz;d.at.z=f.at.z-off*(sy*sz+cy*sx*cz)-shift*cy
 if(!rigs[id].bones)return
 const planted=up?.finish>.55||(loose||grab||jab||smash||plus||a===6||a===12||a===19||a===9||follow)&&!swingOut&&!driver&&m!==6&&!dropkick&&!(back&&motion)&&!(b.path===3&&motion)
 const ik=plant(d,b,dt,h,ground,knee,planted)
 turn(d,'Hips',0,hipRoll,0)
 turn(d,'Spine',pitch*.58,spin*.6,lean*.57);turn(d,'Spine2',pitch*.42,spin*.4,lean*.43)
 turn(d,'Neck',-.06-.49*pitch-(id>=4?-.1:.4)*taunt,-spin*.68,.04*breath)
 turn(d,'Head',-.05+.24*sell+.08*breath+(g?g.chin*(up?up.finish:1):0),kiko?-.22:taunt*breath*.24,roll*.31+(kiko?.22*taunt:0)+(g?g.tilt:0))
 for(const s of [1,-1]){
  const j=(id>=4?s<0:s>0)?'Left':'Right',front=s===lead,wave=sin(t*14+s*1.5+b.mash),swing=beat*s,lift=max(0,s*cos(step))*walk
  let leg=knee*.5+s*lead*.14*(1-walk)+swing*(.46+.32*dash)+lift*.32,bend=knee+lift*(.46+.52*dash),flare=walk*-.07
  let arm=.38+.056*breath+(front?.15:0)-swing*(.44+.31*dash),fore=(south?1.82:tall?1.21:1.58)-walk*.48,open=-.21,inside=.26,wrist=.15
  if(jab||smash||plus){
   if(punch===s){arm-=load*.94;open+=load*.48;arm=lerp(arm,upper?1.67:1.97,fist);fore=lerp(fore,upper?1.18:.08,fist);open-=fist*.3;inside=lerp(inside,-.14,fist)}
   if(s===lead&&plus){leg+=load*.88+boot*(m===9?1.11:1.95);bend=lerp(bend+load,0,boot);flare+=boot*.31}
  }else if(grab||follow||held){
   arm=1.19+.22*s;fore=.59;open=-.42;inside=.01
   if(held){arm=1.29+wave*.21;fore=.58;open=-.22;if(b.hold===1)arm=.25;arm-=.73*b.lift;open+=.92*b.lift;leg+=.36*b.lift*wave}
   else{
    if(b.hold===1)arm=.79
    if(b.hold===2)arm=1.15+.48*s
    if(b.hold===3)arm=1.97
    if(slamming){arm=lerp(.55,tall?2.7:2.29,ramp(snap,.12,.86));fore=.72;open=-.29}
    if(follow){arm=.4+(m===7&&id===2?1.63:.92)*after;fore=.32;open+=.44*after}
    if(m===6&&front){leg+=1.85*max(snap,after);bend+=1.3*max(snap,after)}
   }
  }else if(flat){
   const fight=b.link<0?.28:1
   arm=.22+(air?1.14:.5*wave*fight)+brace*.63;fore=.32+fight*(.43+.29*wave);open=.66+.19*wave;inside=.06
   leg+=fight*(.45+.34*wave);bend+=fight*(.69+.57*wave);flare=.05
  }else if(a===12||a===9){
   arm=lerp(1.15,[2.49,front?1.53:.32,.4,tall?2.81:.2,.41,front?.81:.22][id],taunt);fore=lerp(.91,[.74,front?.13:2.02,1.76,.23,1.34,.36][id],taunt)
   open=lerp(-.48,[.01,-.35,.94,-.37,-.42,-.23][id],taunt);inside=.15
  }else if(a===7||a===15){arm=a===7?.38:1.33;fore=.32;open=.15;inside=.38}
  else if(a===13||a===14){arm=a===13?.22:2.51;fore=.16;open=high?.93:.46;leg+=.13*s;if(a===14&&b.card41){const k=styles[b.card41].k;if(k===1){leg=1.43;arm=.37}else if(k===2){arm=s>0?1.67:.53;fore=s>0?.05:1.25}else if(k===5||k===6){arm=1.36;fore=.8;leg=.83}else if(k===0)open=1.4}}
  else if(a===18){arm=front?1.68:.55;fore=front?.12:1.68;open=front?.77:-.28}
  else if(a===6){arm+=sell*.17;fore-=sell*1.15;open+=sell*.45;if(b.rock>0){arm=.28+wave*.22;fore=.43+.23*wave;open=.35+.25*wave}}
  if(cain&&loose){arm-=.18;fore=1.02-.35*walk;inside=.09;open=-.48}
  if(kiko&&(loose||a===19)){arm=(front?.71:.22)-swing*.43+.63*feint;fore=(front?.52:1.12)-walk*.27;open=-.23;inside=.13}
  if(kiko&&a===15){arm=.91+.09*s;fore=.96-.12*s;open=-.53;inside=.09;leg+=s*.45;bend-=front?.87:.12}
  if(kiko&&grab&&m===7){arm=1.13-.64*snap;fore=.75;open=-.49;inside=.45}
  if(grab&&rise&&!driver&&!(kiko&&m===7)){
   arm=lerp(arm,2.23+.21*s+.13*shake,rise);fore=lerp(fore,.84,rise);open=lerp(open,-.09,rise)
  }
  if(swingOut&&b.release===1){leg-=.96*swingOut;bend+=.28*swingOut;arm=2.08*swingOut}
  if(driver){arm=1.07-.38*inverted+.44*plunge;fore=1.34;inside=-.02;open=-.48;leg-=.82*plunge;flare=.18*plunge}
  if(driven){arm=.44;fore=.75;open=-.25;leg=.13+s*.07;bend=.28}
  if(cain&&smash&&punch===s){arm+=1.61*load;fore+=.48*load}
  if(cain&&a===12){arm=front?.8:.32;fore=front?.87:1.42;inside=.67;open=-.46}
  if(roll&&front){arm=1.15;fore=1.6;open=-.57}
  if(home&&!roll){[arm,fore,open,inside]=hands(b,g,s,front,walk,swing,dash,breath)}
  if(up){
   const v=up.values,z=up.finish,w=up.blend,clutch=s===-(b.ribSide||1)&&!b.plane?max(g.ribs,g.wear):0
   if(clutch){arm=lerp(arm,.32,clutch);fore=lerp(fore,1.21,clutch);inside+=1.11*clutch;open=lerp(open,-.45,clutch)}
   if(w){
    const target=hands(b,g,s,front,0,0,0,breath)
    arm=lerp(arm,lerp(v[6],target[0],z),w);fore=lerp(fore,lerp(v[7],target[1],z),w)
    open=lerp(open,lerp(v[8],target[2],z),w);inside=lerp(inside,lerp(.13,target[3],z),w)
    leg=lerp(leg,v[4]+s*v[9],w);bend=lerp(bend,v[5],w)
   }
  }
  if(a===13){arm=.62+.09*breath;fore=.82;open=.19;inside=.04;wrist=0}
  if(b.item&&s>0){arm=.85+1.1*fist;fore=.64-.53*fist;inside=.02;open=-.11}
  if(id>=4){open-=cain?.08:.035;inside-=.11;if(jab||smash||plus)inside+=.09;wrist=-.25}
  if(station){
   if(pads(spot)||cable(spot)){arm=spot===11?2.36:spot===12?.1:.34;fore=.44;open=spot===11?.1:.92}
   if(spot===10||spot===12){leg=1.79;bend=spot===10?.32:1.42;flare=.2}
   if(spot===11){leg=.49;bend=1.55;flare=.42}
   if(spot===14){arm=.31;fore=.07;open=.72}
   if(atMat){arm=.41;open=.53;fore=.3;leg=.23;bend=.32}
  }
  if(inPath&&b.path<14){const tuck=pathAt(owner,b.track).fold;leg=.12+tuck;bend=.21+tuck*.85;arm=.41+wave*.23;fore=.45;open=.52}
  if(strike){
   if(s===punch&&!plus){arm+=fist*(dir===1?.57:dir===2?-.64:dir===3?-.34:dir===4?.17:0);if(dir===3||dir===4){open+=.92*fist;fore+=fist*(dir===3?1.34:.44);inside+=.48*fist}if(atMat)arm-=.51*fist; if(spot===1||spot===9)arm-=.49*fist; if(spot===12)arm+=.34*fist}
   if((front&&plus&&m!==11)||dropkick||front&&stomp){
    leg=lerp(leg,dropkick?1.52:atMat?.69:[.96,2.35,.63,1.62,1.43][dir],fist);bend=lerp(bend+load*.75,.06,fist);flare+=fist*(dir===3?.64:dir===4?-.21:.05)
   }
  }
  if(b.action===12&&b.majorId>=66&&b.usedMajor&&b.hit&&b.announceT>0){arm=.45;open=.68;fore=.32}
  if(b.ascend){
   const step=sin(26*b.ascent)*s,reach=b.stip===2&&b.ascent>=1
   arm=reach?2.96+s*.11:2.14+step*.58;fore=reach?.23:.55;open=reach?-.24:-.19;inside=.05;leg=.82-step*.59;bend=1.18-step*.58;flare=.19
  }
  const partner=grab?dolls[b.link]:null
  if(partner?.performer&&!b.crane&&!(kiko&&m===7))bind(d,j,s,b,h,partner,pitch,spin,lean,turn)
  else {turn(d,j+'Arm',arm,s*inside,s*open);turn(d,j+'ForeArm',fore,s*wrist,-s*.16)}
  if(ik&&!(plus&&front&&m!==11)&&!(stomp&&front)){ik(j,s,turn);continue}
  turn(d,j+'UpLeg',leg,0,s*flare);turn(d,j+'Leg',-bend);turn(d,j+'Foot',bend-leg+lift*.45)
 }
}
const bench=[]
export function step(dt){
 for(const f of having('bout')){const b=f.bout,i=b.slot,s=i?1:-1,id=b.reserve,vain65=b.reservePersona===40||b.reservePersona===1339,cloth64=!vain65&&id===5&&stitched64();let d=bench[i]
  if(!b.active||!b.team||b.team===2&&!b.rescue||b.out||b.winner||d&&(d.performer?.id!==id||d.vain65!==vain65||(d.drape64!==undefined)!==cloth64)){if(d?.performer)destroy(d);bench[i]=null;continue}
  if(!d){const h=vain65?2.03:cm[id]*.01,skin=vain65?guestRig(suits[76]):null;d=bench[i]=spawn({[cloth64?"drape64":vain65?"source76":models[id]]:cloth64?i+5:true,performer:{id},'motion/body':{rig:(skin||rigs[id]).id},passable:true,at:[1,s*4.14,0,5.03],size:[h,h,h],rotation:[0,s*.6,0]});d.vain65=vain65;d.skin65=skin||rigs[id];d.skin42=skin}
  if(rigs[id].bones){for(const side of ['Left','Right']){const sg=(id>=4?side==='Right':side==='Left')?1:-1;commit(d,side+'Arm',.43,.12,sg*1.23);commit(d,side+'ForeArm',1.1,0,0)}commit(d,'Spine',-.15+.05*Math.sin(time.now*3),0,0);spread63(d)}
 }
 for(const f of having('bout','at')){
  const b=f.bout
  if(!b.active){f.vinyl=0;const d=dolls[b.slot];if(d?.performer){destroy(d);dolls[b.slot]=null}continue}
  if(f.vinyl)f.vinyl=0 // archive only
  actors[b.slot]=f;const d=dress(f,b.who,b);d.joints={}
  if(d?.performer&&b.action!==3)playBody(f,b,d,dt)
 }
 // Place the held rig before solving the two hands of the carrier.
 for(const f of having('bout','at')){const b=f.bout,d=dolls[b.slot];if(b.active&&b.action===3&&d?.performer)playBody(f,b,d,dt)
 }
 for(const f of actors){
  if(!f?.bout?.active)continue
  const b=f.bout,d=dolls[b.slot];if(!d?.performer||!rigs[b.who].bones)continue
  const held=b.action===0&&!b.air&&!b.crossing?Object.entries(d.joints).filter(([j])=>/Leg|Foot/.test(j)):[]
  d.take43=null
  applyReel(f,b,d,actors,layer)
  for(const [j,q] of held)d.joints[j]=q
  if(Math.abs(b.sway34)>.003){const e=b.sway34;layer(d,'Spine',-e,0,e*.26,1);layer(d,'Head',e*.64,0,0,1);for(const side of ['Left','Right'])layer(d,side+'Arm',e*.53,0,(side==='Left'?1:-1)*e,1)}
  if(b.balance33>0&&[6,8].includes(b.action)){const w=b.balance33;layer(d,'Spine',-.22-b.pitch33*.08,0,b.torque*.42,w);for(const s of ['Left','Right'])layer(d,s+'Arm',-.48,0,(s==='Left'?1:-1)*b.pitch33*.23,w)}
  if(b.team&&b.exchange>0&&b.action===0){const u=sat(1-b.exchange/1.35);d.at.z+=.91*(1-u)*(1-u);d.at.y+=.25*sin(PI*u);layer(d,'Spine',-.78,0,.1,sin(PI*u));layer(d,'RightUpLeg',1.4,0,0,sin(PI*u));layer(d,'LeftArm',1.65,.1,.32,1-u)}
  reflex(f,d,actors,dt)
  if(b.passMove){const u=sat(b.elapsed/.58),w=Math.sin(PI*u),hop=b.passMove===2
   d.rotation.x=hop?-.35*w:-1.54*w;d.rotation.z=0;d.rotation.y=f.rotation.y;const offset=d.size.y*.5*Math.sin(d.rotation.x);d.at.x=f.at.x-Math.sin(f.rotation.y)*offset;d.at.z=f.at.z-Math.cos(f.rotation.y)*offset;d.at.y=b.floorY+(hop?1.32*w:.22*w);layer(d,'Spine',-.45,0,0,w)
   for(const side of ['Left','Right']){const sign=side==='Left'?1:-1;layer(d,side+'UpLeg',hop?.9:.08,0,sign*(hop?1.24:.17),w);layer(d,side+'Leg',hop?-.8:-.09,0,0,w);layer(d,side+'Arm',hop?.75:1.55,0,sign*.42,w)}
  }
  if(b.action===8&&!b.air&&b.link<0&&!b.crossing&&b.down>b.riseSpan&&b.speed>.18&&!f.matwork?.swing){
   const phase=b.stride*4,w=Math.min(.84,b.speed)*Math.min(1,b.elapsed*3)
   for(const side of ['Left','Right']){const s=side==='Left'?1:-1,q=Math.sin(phase)*s
    layer(d,side+'Arm',1.03+.68*q,0,s*.23,w);layer(d,side+'ForeArm',.93-.44*q,0,0,w)
    layer(d,side+'UpLeg',.51-.42*q,0,s*.23,w);layer(d,side+'Leg',-.67+.55*q,0,0,w)}
   d.rotation.z+=.11*Math.sin(phase)*w;d.at.y+=.045*w*Math.abs(Math.sin(phase))
  }
  if(b.action===3&&b.move&&!b.crane&&b.link>=0&&dolls[b.link]?.performer&&(!b.clip||b.clip===4)&&!b.groundHold){
   const v=b.clip?b.phase:1-b.commit/Math.max(.01,b.wind)
   const releaseAt=[2,3,6,11].includes(b.path)?.86:.76;if(v>.05&&v<releaseAt){const weight=Math.min(1,(v-.05)*9,(releaseAt-v)*9)
    for(const s of [-1,1]){const arm=(b.who>=4?s<0:s>0)?'Left':'Right';bind(d,arm,s,b,d.size.y,dolls[b.link],d.joints.Spine?.[0]||0,0,0,(body,j,x,y,z)=>layer(body,j,x,y,z,weight))}
   }
  }
  if(b.action===15&&b.link>=0&&dolls[b.link]?.performer){for(const s of [-1,1])bind(d,(b.who>=4?s<0:s>0)?"Left":"Right",s,b,d.size.y,dolls[b.link],d.joints.Spine?.[0]||0,0,0,(body,j,x,y,z)=>layer(body,j,x,y,z,.97))}
  const parade=b.pilot?.corner.parade
  if(parade&&!b.ready){
   const a=sat((6-parade)/4),x=sat((a-.42)/.43),s=b.slot%2?1:-1
   d.at.x+=s*(.6*(1-a)-.21*sin(PI*a));d.at.z-=7.8*(1-a);d.at.y+=-1.24*(1-ramp(a,.25,.42))+.27*sin(PI*ramp(a,.33,.46));d.rotation.y=PI+(f.rotation.y-PI)*ramp(a,.83,1)
   if(a>.31&&a<.49){const v=sin(PI*(a-.31)/.18);layer(d,'Spine',-1.3,0,.16,v);layer(d,'RightUpLeg',1.35,0,.32,v);layer(d,'RightLeg',-1.07,0,0,v);d.at.y-=.24*v}
  }
  const partner=actors[b.link]?.bout
  route42(d,b,partner&&[3,7,15].includes(partner.action)?partner:b)
  const prev=d.prior||{},scene=b.action+64*b.clip
  if(d.scene!==scene){d.blend=.095;d.scene=scene}
  d.blend=max(0,(d.blend||0)-dt)
  const k=d.blend?dt/(dt+d.blend):1
  d.local114=b.gear||b.winner?{}:null
  if(!play43(d,f,actors,dt))for(const j of Object.keys(d.joints)){
   const v=d.joints[j],old=prev[j]
   if(old&&k<1)for(let i=0;i<3;i++)v[i]=old[i]+k*Math.atan2(sin(v[i]-old[i]),cos(v[i]-old[i]))
   settleJoint(d,b,j,v,old,dt)
   commit(d,j,...v)
  }
  const kit=b.pilot?.corner.detailKit,jj=4*b.who
  if(!d.registered){const shapes=b.pilot?.corner.buildShape
  for(let j=0;j<4;j++){const v=shapes?.[jj+j]||0;if(!d.skin42&&(v||d['morph'+j])){play(d,shapeTracks[b.who][j],{here:true,fade:0,blend:(10+v)/20});d['morph'+j]=v}}
  d.performer.face=kit?.[jj]||0;d.performer.faceHue=kit?.[jj+1]||0
  fitGear(d,b.who,rigs[b.who],kit?.[jj+2]||0,kit?.[jj+3]||0)
  const decals=b.pilot?.corner.layers
  const prints=[]
  if(decals)for(let i=0;i<decals.length;i+=2)if(decals[i]===b.who)prints.push(decals[i+1])
  if(prints.length!==d.performer.count||prints.some((v,j)=>v!==d.performer.stack[j])){d.performer.stack=prints;d.performer.count=prints.length}
  }
  if(b.room38)d.at.x+=b.room38===4?130:200+b.room38*40
  if(d.registered){const c=b.pilot.corner,r=d.registered,clip=c.king100?null:r.clips?.[c.clip40-1],shape=r.morphs?.[c.shape40-1];if(d.shape40!==shape&&b.pilot.corner.guest39!==3){if(d.shape40)morph(d,d.shape40,0);if(shape)morph(d,shape,1);d.shape40=shape}
 if(b.action===12&&clip){if(!d.native40){d.native40=r.motion(clip,{loop:false});play(d,d.native40,{here:true,fade:.04})}}else if(d.native40){stop(d,d.native40,.07);d.native40=null}}
  d.prior=d.joints
 }
 join102(actors)
 // Fit cloth and split roll only after both wrists have taken their final pose.
 for(const f of actors)if(f?.bout.active&&dolls[f.bout.slot]?.performer) {const d=dolls[f.bout.slot];spread63(d);if(d.local114)live114(d,f)}
}
// Active correction layer: braces on descent, protective arm and chin response.
function reflex(f,d,all,dt){
 const b=f.bout,t=b.elapsed,s=f.matwork
 if(!b.ready||b.clip||b.link>=0)return
 if(b.action===8){
  if(s?.swing){const k=s.swing,weight=sin(PI*sat(1-s.cool*2));layer(d,k===4?'LeftUpLeg':'RightArm',k===4?1.54:2.1,.18,-.28,weight);layer(d,'RightForeArm',.2,.07,0,weight)}
  if(b.descent>1.5&&b.air){d.brace=min(1,(d.brace||0)+dt*4);for(const j of ['Left','Right'])layer(d,j+'Arm',-.37,0,j==='Left'?.64:-.64,d.brace*.73)}
  else if(!b.air&&b.down>b.riseSpan&&b.hp>0){d.brace=0;d.at.y+=sin(t*5.027)*.02;layer(d,'RightArm',.42+.15*sin(t*5.027),0,-.57,.39);layer(d,'LeftArm',.42-.15*sin(t*5.027),0,.57,.39)}
 }else d.brace=0
 if(b.action===0){for(const other of all){if(!other?.bout.active||other===f)continue;const a=other.bout
   if(a.target===b.slot&&[1,2,10].includes(a.action)&&a.elapsed<.28&&a.combo%2===0&&Math.hypot(other.at.x-f.at.x,other.at.z-f.at.z)<1.6){const w=sin(PI*a.elapsed/.28);layer(d,'Neck',-.43,.1,0,w);d.at.y-=.043*w}
 }}
}
