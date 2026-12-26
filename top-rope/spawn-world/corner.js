import {lifts} from './lift123.js'
import {panel} from './booth.js'
import {changeLocker} from "./lockers.js"
import {fitting} from './wardrobe.js'
import {surprise} from './covers.js'
import {pads,cable,mat} from './positions.js'
import {railControl} from './railControl.js'
import {desk} from './caller.js'
export const schema={lift123:"u8",tower122:"u8",climb122:"bool",wins122:"u8[4]",level122:"u8",seriesWins122:"u16",cue120:"u8",trigger120:"u8",plan120:"u8",xp120:"u32",mom120:"i32",life120:"u32",series119:"u8",logic119:"u8",sound119:"u8",show119:"u8",props119:"u8",rack108:"u8",team108:"u8",desk108:"u8",title108:"bool",again102:"u32",nextBell102:"button",jogKey102:"button",jog102:"bool",dojoBout:"bool",dojo100:"u8",king100:"bool",path58:"u8",path46:"u8[5]",wins46:"u8[5]",talk46:"u8",voice46:"u8",shelf41:"text",card41:"u8",stage41:"u8",saved41:"u32",replays40:"u16[]",page40:"u16",rematch40:"u16",clip40:"u16",shape40:"u16",mode39:"u8",game39:"u8",results39:"u8[6]",rules39:"u8[6]",cup39:"u8",seed39:"u8",tapePick39:"u8",replay39:"bool",progress39:"u8",shelf39:"u8",trap39:"u8",guest39:"u8",path39:"text",tune38:"u8[5]",doors38:"bool",carry38:"u8",land38:"u8",custom37:"u8",base37:"u8",high37:"u8",calls37:"u8[3]",tape37:"u8",trophies37:"u8",hex36:"bool",raid36:"bool",series36:"bool",format35:"u8",cpu35:"u8[3]",palette35:"u8[4]",preset35:"u8",bell34:"u8",kit34:"u8",arc:"u8",chapters:"u8[5]",isle:"bool",scored:"bool",revenge:"bool",fire33:"u16",blocking:"bool",bed:'u8',capture:'bool',wear32:'u8[33]',stateSlot:'u8',street:"u16[12]",comboDir:"u8[4]",helper:"bool",kit:'u8[3]',sites:'u8[84]',site:'u8',plate:'u8',gallery:'bool',vintage:'u8',sets:'u8[40]',panel:'u8',more:'bool',jumpTo:'u8',lens:'u8',zoom:'u8',pan:'u8',theme:'u8',intro:'u8',walkIn:'u8',poseIn:'u8',entryIn:'u8',level:'u8',damage:'u8',pace:'u8',recordByCast:'u32[]',dressed:'u16',lockers:'u32[]',savedCast:'u16[]',castId:'u16',venue:'u8',casting:'bool',bias:'u8[108]',brainBook:'u8[]',previewPath:'u8',duet:'bool',previewB:'u16',ratePreview:'u8',trimPreview:'u8[2]',buildShape:'i8[24]',shapeBook:'i8[]',cardBook:'u16[]',manual:'u16[6]',recall:'button',layers:'u16[]', layerBook:'u16[]',detailKit:'u8[24]',kitSave:'u8[]',cards:'u16[]',templates:'u16[6]',parade:'f32',enterRing:'button',options:'bool',menu:'button',preview:'u16',form:'i8[12]',archive:'u16[]',edits:'u16[360]',clean:'bool',photo:'button',editing:'bool',closet:'button',suit:'u8[42]',showDesk:'button',nextSpot:'button',showFire:'button',callSpot:'button',nextMajor:'button',nextForm:'button',showSeq:'u32',book:'u8',major:'u8',steelKey:'button',tracking:"bool",up:"button",dn:"button",lt:"button",rt:"button",walkU:"button",walkD:"button",walkL:"button",walkR:"button",pick:"u8",cycle:"button",config:'u16',vote:'u32',equip:'button',one:'button',two:'button',three:'button',four:'button',five:'button',move:'stick',light:'button',heavy:'button',grab:'button',toss:'button',finish:'button',evade:'button',mod:'button',zone:'button',taunt:'button',sprint:'button',x:'f32',z:'f32',rx:'f32',rz:'f32',run:'bool',held:'bool',zoneHeld:'bool',power:'bool',seq:'u32',key:'u8'}
export const starts={level122:1,nextBell102:"Enter",jogKey102:"KeyO",recall:'KeyX',enterRing:'KeyZ',menu:'KeyR',photo:'KeyH',closet:'KeyY',showDesk:'KeyG',nextSpot:'KeyN',callSpot:'Enter',nextMajor:'KeyV',nextForm:'KeyM',showFire:'KeyP',steelKey:['KeyB','PadDown'],up:"ArrowUp",dn:"ArrowDown",lt:"ArrowLeft",rt:"ArrowRight",walkU:"KeyW",walkD:"KeyS",walkL:"KeyA",walkR:"KeyD",cycle:"KeyC",equip:'KeyF',one:'Digit1',two:'Digit2',three:'Digit3',four:'Digit4',five:'Digit5',light:['KeyJ','PadX'],heavy:['KeyK','PadA'],grab:['KeyL','PadB'],toss:['KeyI','PadRB'],finish:['KeyU','PadRT'],evade:['Space','PadY'],mod:['KeyQ','PadL3'],zone:['KeyE','PadLB'],taunt:['KeyT','PadUp'],sprint:['ShiftLeft','PadLT']}
const keys=[]
const trim=['','#ffd165','#ff7771','#47efcc','#81caff','#bd97ff','#f0f6ff','#ffac66','#60e7ce','#cfdfeb','#ffdc80']
export function pinReady(f){
 if(!f||f.bout.action!==0||f.bout.lock>0||f.bout.out||f.bout.stip===2||f.bout.mode===3||f.bout.outside&&f.bout.mode!==2)return false
 for(const t of having('bout','at')){
  const b=t.bout
  if(t!==f&&b.active&&!b.out&&b.roof===f.bout.roof&&b.outside===f.bout.outside&&b.action===8&&!b.air&&b.link<0&&Math.hypot(t.at.x-f.at.x,t.at.z-f.at.z)<1.95)return true
 }
 return false
}
function context(f,pin){
 if(!f)return 'ZONE'
 const b=f.bout,x=Math.abs(f.at.x),z=Math.abs(f.at.z)
 if(b.ascend)return 'DODGE ↓'
 if(b.tether>0)return 'PULL'
 if(b.action===0)for(const t of having('bout','at'))if(t!==f&&t.bout.active&&surprise(f,t,0,0,false))return 'ROLL UP'
 if(b.apron)return 'IN'
 if(b.action===3)return mat(b.place)?'LET GO':'WHIP'
 if(b.action===15||b.action===14)return 'ZONE'
 if(b.action===13)return b.height===1?'TOP':'DOWN'
 if(pin||b.action===7)return 'PIN'
 if(b.outside)return 'ENTER'
 if(Math.min(x,z)>3.22)return 'CLIMB'
 if(b.stip===1||b.stip===3)return 'ZONE'
 return Math.max(x,z)>3.65?'EXIT':'ZONE'
}
let aimPad=null,cap=null,finger=-1
const box='position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;'
function aim(c,show,x,y,r){
 c.tracking=false;c.rx=0;c.rz=0
 if(show&&!pointer.touch){
  const axes=navigator.getGamepads?.()?.[0]?.axes
  c.rx=Number(c.rt.held)-Number(c.lt.held);c.rz=Number(c.dn.held)-Number(c.up.held)
  if(c.rx||c.rz){c.x=Number(c.walkR.held)-Number(c.walkL.held);c.z=Number(c.walkD.held)-Number(c.walkU.held)}
  else if(axes&&Math.hypot(axes[2],axes[3])>.23){c.rx=axes[2];c.rz=axes[3]}
 }
 if(!pointer.touch)show=false
 if(!show){
  if(aimPad){destroy(aimPad);destroy(cap);aimPad=null}
  finger=-1;return
 }
 if(!aimPad){aimPad=spawn({style:''});cap=spawn({style:'',text:'↕'})}
 const disc=box+'pointer-events:none;border-radius:50%;'
 aimPad.style=disc+`left:${x-r}px;top:${y-r}px;width:${2*r}px;height:${2*r}px;background:radial-gradient(#10192988,#08131ef0);border:2px solid #86ffe1;box-shadow:0 3px 7px #030714;`
 if(finger>=0&&!pointers[finger]?.down)finger=-1
 if(finger<0)for(let i=0;i<5;i++){
  const p=pointers[i]
  if(p?.down&&Math.hypot(p.x-x,p.y-y)<=r+5){finger=i;break}
 }
 let dx=0,dz=0
 if(finger>=0){
  c.tracking=true
  const p=pointers[finger],a=p.x-x,b=p.y-y,d=Math.hypot(a,b),m=Math.max(0,Math.min(1,(d-r*.09)/(r*.52)))
  dx=a*m/Math.max(1,d);dz=b*m/Math.max(1,d);c.rx=dx;c.rz=dz
 }
 cap.text='Lift'
 cap.style=disc+`left:${x+(dx-1)*r*.5}px;top:${y+(dz-1)*r*.5}px;width:${r}px;height:${r}px;background:#67eed2;border:2px solid white;color:#051b23;font:900 10px Arial;`
}
function layout(t,c){
 if(keys[0]){destroy(keys[0]);keys[0]=null}
 let f=null;for(const p of having('bout'))if(p.bout.pilot===t){f=p;break}
 const b=f?.bout,a=b?.action,pin=pinReady(f),grapple=a===3,perch=a===13,zone=context(f,pin)
 if(b?.ready&&pointer.touch)c.clean=false
 if(c.clean||c.options||c.panel||c.editing)for(const r of having('input/control'))r['input/control'].x=-8
 if(c.options&&!b?.ready||c.panel||c.editing||c.clean){for(const k of keys)if(k)destroy(k);keys.length=0;aim(c,false);return}
 const heat=b?.heat||0,charged=heat>=100,mash=a===5||(a===8&&b.link>=0),counter=b?.window>0&&b.rev>=20
 const W=canvas.width,H=canvas.height,short=Math.min(W,H),[left,top,w,h]=canvas.safeArea
 const size=!pointer.touch?54:Math.round(Math.max(48,Math.min(73,(h-104)/3,w*.116))),gap=6,step=size+gap
 const base=top+h-10,L=left+9,R=left+w-10
 const pill=Math.round(Math.max(49,size*1.05)),ph=Math.round(Math.max(48,size*.76))
 const rad=Math.round(Math.max(44,Math.min(69,short*.17,(h-ph-107)*.5)))
 for(const ring of having('input/control')){
  const j=ring['input/control'];j.radius=rad/short;j.x=(L+rad+3)/short;j.y=(H-base+rad+4)/short
 }
 jog102.style=box+`left:${L+2*rad+13}px;top:${base-2*ph-9}px;width:${pill}px;height:${ph}px;background:${c.jog102?'#65dacc':'#0e192ce8'};color:${c.jog102?'#09172c':'#76ede2'};font:900 12px Arial;border:2px solid #65dacc;border-radius:23px;`
 const labels=['','Strike','Heavy',grapple?'Grip':pin?'Submit':'Grapple',grapple?'Throw':'Kick',c.power&&heat>=67&&a===0&&!b?.item?'Signature':'Finish',counter?'Reverse':'Block','Mod',zone==='ZONE'?'Zone':zone==='PIN'?'Pin':zone==='IN'?'Enter':zone==='DODGE ↓'?'Dodge':zone.charAt(0)+zone.slice(1).toLowerCase(),'Taunt','Run']
 // Face pairs, from the bottom up: heavy/light, strike/grab, finish/dodge.
 for(let i=1;i<=10;i++){
  const fin=i===5,flash=i===6&&counter,ready=fin&&charged
  const hot=flash||ready||mash||i===8&&zone!=='ZONE'||i===3&&pin||i===10&&c.run||i===7&&c.power
  const color=flash?'#fff572':ready?'#eddaff':trim[i]
  const width=i<=6?size:pill,height=i<=6?size:ph
  let x=R-size-((i===2||i===4||i===5)?step:0),y=base-size-Math.floor((i-1)/2)*step
  if(i>=7){
   x=L+(i===10?0:i===7?1:2)*(pill+4);y=base-2*rad-15-ph
   if(i===9){x=L+2*rad+13;y=base-ph-2}
  }
  const bg=ready?'linear-gradient(135deg,#6826ed,#c559ff,#6922ed)':fin&&!mash?`linear-gradient(0deg,#6a3eb8 ${Math.floor(heat)}%,#19142ef2 ${Math.floor(heat)}%)`:hot?color:'linear-gradient(155deg,#27384af7,#091625f5 72%)'
  const font=Math.round(Math.max(10,Math.min(14,width*.23,(width-6)/((labels[i].length+(pointer.touch?0:2))*.55))))
  const k=keys[i]??(keys[i]=spawn({press:{},text:'',style:''}))
  k.text=labels[i]+(pointer.touch?'':'  '+['','J','K','L','I','U','␣','Q','E','T','⇧'][i])
  k.style=box+`left:${x}px;top:${y}px;width:${width}px;height:${height}px;border-radius:${i<=6?'50%':'22px'};border:2px solid ${color};color:${ready?'white':hot?'#061320':fin?'#dfccff':i>=7?color:'white'};font:900 ${font}px Arial,sans-serif;background:${bg};box-shadow:0 3px 0 #030814cc,0 0 ${hot?13:4}px ${ready?'#b948ff':hot?color:'#0006'};transform:scale(${flash?1.08:1});&:active{background:${color};color:#08121d;transform:scale(.92);}`
 }
 const r=Math.round(size*.75)
 aim(c,grapple,R-2*step-r-5,base-r-4,r)
 if(cap&&aimPad)cap.text='Lift'
}
import {items} from './ringside.js'
let tools=[],bag=false
const duos102=['SUPLEX_CITY','TEXAS_PILEDRIVER','PACKAGE_PILEDRIVER','TOMBSTONE_PILEDRIVER_2'].map(text=>spawn({text,press:{},style:'display:none'}))
const jog102=spawn({text:'Jog',press:{},style:'display:none'})
function pairKeys102(c,f){
 const b=f?.bout,armed=b?.action===3&&!b.move&&!b.crane&&b.place===0&&!b.groundHold&&!b.fin
 const [x,y,w,h]=canvas.safeArea,small=w<630,span=Math.min(w-18,354),bw=span*.5
 let key=0
 for(let i=0;i<4;i++){
  const k=duos102[i];if(i===3)k.text=lifts[c.lift123][0];k.style='display:none'
  if(!armed||c.clean||c.editing||c.panel||c.options||c.dojo100||c.casting)continue
  k.style=box+`left:${x+w/2-span/2+(i%2)*bw}px;top:${y+(small?Math.max(125,h*.56):h-94)+Math.floor(i/2)*43}px;width:${bw-4}px;height:40px;border:1px solid #ffcd7a;color:#ffe4b1;font:900 ${bw<161?9:10}px Arial;background:#091423f5;border-radius:6px;z-index:35;&:active{background:#974e14}`
  if(k.press.pressed||c[['one','two','three','four'][i]].pressed)key=i+18
 }
 return key
}
function inventory(c,f){
 const b=f?.bout
 const open=b&&b.active&&!b.out&&!b.winner&&b.action===0
 const outside=open&&b.outside,gear=open&&b.item,found=open&&b.available,pull=b&&b.stuck&&!b.out&&!b.winner&&(open||b.action===8&&!b.air&&b.link<0)
 if(!outside||gear||pull)bag=false
 const [left,top,w,h]=canvas.safeArea,mid=canvas.width/2,y=top+h-(pointer.touch?61:106)
 const choices=['','Chair','Kendo','Can','Ladder','Table']
 const n=c.clean||c.options?0:bag?6:outside||gear||found||pull?1:0
 let key=0
 for(let i=0;i<6;i++){
  if(i>=n){if(tools[i])tools[i].style='display:none';continue}
  const t=tools[i]??(tools[i]=spawn({style:'',text:'',press:{}}))
  const width=i?Math.min(85,Math.max(49,(w-295)/5)):90
  const x=mid+(i?(i-3)*(width+4):0),cy=pointer.touch&&h>w?top+h-300-(i?56:0):i?y-58:y
  t.text=i?choices[i]:pull?'Pull free':gear?'Drop':found?'Pick up':bag?'Close':'Under ring'
  t.style=box+`left:${x-width/2}px;top:${cy}px;width:${width}px;height:48px;border-radius:12px;background:${i?'#111f2afa':'#ffd06a'};border:2px solid #ffe190;color:${i?'#ffdb94':'#101927'};font:900 ${i?11:12}px Arial;box-shadow:0 4px 8px #0008;&:active{background:#ff9147;}`
  if(t.press.pressed){if(!i&&!gear&&!found&&!pull)bag=!bag;else{key=i+11;bag=false}}
 }
 if(c.equip.pressed){if(outside&&!gear&&!found&&!pull)bag=!bag;else key=11}
 for(let i=1;i<=5;i++)if(c[['one','two','three','four','five'][i-1]].pressed){key=i+11;bag=false}
 return key
}

let last=-1,fx=0,fz=0,extended=false,dash=false
function flick(c){
 const n=Math.hypot(c.x,c.z)
 if(n<.28){extended=false;dash=false}
 if(!extended&&n>.72){
  extended=true
  dash=time.now-last<.36&&fx*c.x+fz*c.z>.34
  last=dash?-1:time.now;fx=c.x;fz=c.z
 }
 return dash
}
const recallBox=spawn({text:'✧',style:'display:none',press:{}})
export function step(t,dt){
 if(!me||t.player!==me)return
 const c=t.corner
 jog102.style='display:none';for(const k of duos102)k.style='display:none'
 if(c.dojo100){if(c.photo.pressed)c.clean=!c.clean;if(c.menu.pressed){c.dojo100=0;c.clean=false}c.x=c.z=0;c.run=c.held=c.power=c.zoneHeld=false;const v=c.clean;c.clean=true;layout(t,c);inventory(c,null);c.clean=v;recallBox.style="display:none";return}
 if(c.casting){desk(c,null,0);c.x=c.z=0;c.run=c.held=c.zoneHeld=c.power=false;return}
 changeLocker(c)
 if(c.photo.pressed)c.clean=!c.clean
 if(c.menu.pressed||c.showDesk.pressed)c.options=!c.options
 c.x=c.move.right;c.z=-c.move.forward
 c.jog102=c.jogKey102.held||jog102.press.held
 jog102.text=pointer.touch?"Jog":"Jog O"
 c.run=flick(c)||c.sprint.held||!!keys[10]?.press.held
 c.power=c.mod.held||!!keys[7]?.press.held
 c.held=c.grab.held||!!keys[3]?.press.held
 c.zoneHeld=c.zone.held||!!keys[8]?.press.held
 c.blocking=c.evade.time>.22||!!keys[6]?.press.held&&!keys[6]?.press.pressed
 layout(t,c)
 let press=0
 if(c.sprint.pressed||keys[10]?.press.pressed)press=10
 if(c.taunt.pressed||keys[9]?.press.pressed)press=9
 // A modifier chord owns its press; standalone Mod executes on release only.
 if(c.mod.pressed||keys[7]?.press.pressed)t.modSolo103=true
 if((c.mod.released||keys[7]?.press.released)&&!c.power){if(t.modSolo103)press=7;t.modSolo103=false}
 if(c.zone.pressed||keys[8]?.press.pressed)press=8
 if(c.light.pressed||keys[1]?.press.pressed)press=1
 if(c.heavy.pressed||keys[2]?.press.pressed)press=2
 if(c.grab.pressed||keys[3]?.press.pressed)press=3
 if(c.toss.pressed||keys[4]?.press.pressed)press=4
 if(c.finish.pressed||keys[5]?.press.pressed)press=5
 if(c.evade.pressed||keys[6]?.press.pressed)press=6
 let localF=null;for(const f of having('bout'))if(f.bout.pilot===t)localF=f
 if(c.parade>0){c.parade=Math.max(0,c.parade-dt);if(localF?.bout.ready||c.editing||press||Math.hypot(c.x,c.z)>.1)c.parade=0}
 if(c.enterRing.pressed&&!localF?.bout.ready&&!c.editing){c.parade=c.parade?0:6;c.options=false}
 if(c.isle&&!c.climb122&&localF){const b=localF.bout;for(const o of having('bout'))if(o.bout.winner&&!c.scored){c.scored=true;c.fire33++;c.revenge=!b.winner;const j=c.arc,i=c.chapters[j],goal=[[0,0,1,0,1,1],[1,3,0,1,1],[1,2,1,1],[1,1,3,1],[3,2,1,1,1]][j][i];if(b.winner&&goal&&++c.wins46[j]>=goal){c.chapters[j]++;c.wins46[j]=0}}if(c.scored&&!b.ready&&!b.winner){c.isle=false;c.panel=15}}
 panel(c,localF);if(c.panel){desk(c,null,0);c.x=c.z=0;c.options=false;return}
 fitting(c,localF)
 if(localF){const id=localF.bout.who;const v=c.manual[id];const [sx,sy]=canvas.safeArea;const btn=recallBox;btn.text=v>906?'Auto':'Manual';btn.style=!c.clean&&!c.editing&&!c.options&&v?`position:absolute;z-index:45;left:${sx+62}px;top:${sy+68}px;width:50px;height:46px;background:#111b29cc;color:#ffd47c;text-align:center;line-height:42px;font:bold 11px/42px Arial;border:1px solid #ddb576;border-radius:50%`:'display:none';if(v&&(btn.press.pressed||c.recall.pressed))c.manual[id]=v>906?v-906:v+906}
 if(c.editing){desk(c,localF,0);c.x=c.z=0;c.power=c.held=c.run=c.zoneHeld=false;return}
 const take=inventory(c,localF);if(take)press=take
 const pair=pairKeys102(c,localF);if(pair)press=pair
 if(railControl(localF,c)&&!press)press=17
 // Preserve the in-ring signature chord instead of sending Finish to the production shortcut.
 if(press===5&&c.power&&localF?.bout.heat>=67&&!localF.bout.item&&!c.editing&&!c.panel&&!c.options){desk(c,localF,0);t.modSolo103=false}
 else press=desk(c,localF,press)
 if(pointer.touch&&pinReady(localF)&&pointer.down&&pointer.x>canvas.width*.5&&pointer.dy>9)press=8
 if(press){if(press!==7)t.modSolo103=false;c.key=press;c.seq++}
}
