import {beds,cues} from "./sound32.js"
let lastBed=0
import {draft} from "./draft.js"
import {cast} from "./cast.js"
import {pinNames} from "./covers.js"
function mineEditing(fs){return fs.some(f=>f.bout.pilot?.player===me&&f.bout.pilot.corner.editing)}
import {setup,menuCell,rulesOpen} from './setup.js'
import {bloodFX} from './bloodFX.js'
import {sound} from 'lib/sound'
import {music,crowd,samples} from './sfx.js'
import {punch} from './eye.js'
import {roster,colorsById,title,tones,signatures,heavies,quick,cm} from './roster.js'
const names=[],titles=[],colors=[],tints=tones
const callsLive=['cdn/value.e81628f0a1f214cc90702554342945a35602c31fccf53572dd22b9c795d8d278.mp3', 'cdn/value.e309667dfabf92e4b16194838ff00c85bce95ab695b1bf5a4df1a98981b4fa63.mp3', 'cdn/value.0560d280398034fed23cb592e2473ad5fc337385caef885158b5235a3fe357f1.mp3', 'cdn/value.0db1012fc50985ed73acce126fa8d628ded625ff1297b5cfdead359053ce584c.mp3', 'cdn/value.b212804f45a0fdbdea23bafc45594f576b609785a5d870638ec3d61844860b10.mp3']
let deskVoice=null,nextLine=0,lastCall=-1
function booth(i){
 if(i!==4&&(time.now<nextLine||lastCall===i))return
 if(deskVoice?.playing)deskVoice.stop(.09)
 deskVoice=sound(callsLive[i],undefined,{gain:.67});lastCall=i;nextLine=time.now+4.5
}
const gearButton=spawn({style:'display:none',text:'☰',press:{}})
const select=spawn({text:'',style:'',press:{}})
const ink='#06131ff5',white='#f5f5ef'
function box(style,text=''){return spawn({text,style:`position:absolute;pointer-events:none;${style}`})}
const refPlate=box('display:none'),resultPlate=box('display:none')
const replay102=spawn({text:'Rematch',style:'display:none',press:{}})
let bell102=-1
const cards=[],events=[],labels=[],rings=[]
const font='font-family:Arial,sans-serif;font-weight:900;'
let audience=null
function card(i){
 const bg=box(''),title=box(''),nick=box(''),health=box(''),power=box(''),status=box('')
 const bars=[];for(let j=0;j<4;j++)bars.push([box(''),box('')])
 return {bg,title,nick,health,power,status,bars}
}
for(let i=0;i<4;i++){
 cards.push(card(i));events.push({seq:0,count:0,heat:0,flash:0,word:'',delay:0})
 labels.push(spawn({at:[1,0,-25,0],text:'',style:''}))
 rings.push(spawn({at:[1,0,-25,0],marker:true,passable:true,size:[1,1,1],color:tints[i]}))
}
let started=false,seenRound=-1,seenWin=false,timeWin=0
import {cue120} from './cues120.js'
let edge120=[false,false,false]
import {pack,audio} from './bank119.js'
let mix119=0,serial119=0
function fx(i,volume=.7,rate=1){const pool=audio[mix119-1]?.[i];sound(pool?.[serial119++%pool.length]||cues[i]||samples[i],undefined,{gain:volume,rate})}
function make(t,style,text=''){t.style='position:absolute;pointer-events:none;'+font+style;t.text=text}
function hide(t){t.style='display:none'}
function stats(i,f,x,y,w,h,short,sim){
 const b=f.bout,k=cards[i],opacity=b.out?.45:1
 const pos=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${opacity};`
 const edge=i%2?'#ffc276':'#69e7dc'
 make(k.bg,pos+`background:linear-gradient(110deg,#06111ded,#111923ec);border-${i%2?'right':'left'}:3px solid ${edge};border-radius:3px;box-shadow:0 2px 8px #0004;`)
 const name=names[i],size=Math.max(10,Math.min(short?13:15,(w-40)/(.66*name.length)))
 make(k.title,pos+`overflow:hidden;text-overflow:ellipsis;padding:4px 31px 0 9px;color:#f9f9f6;font-size:${size}px;letter-spacing:.28px;white-space:nowrap`,name)
 make(k.health,pos+`text-align:right;padding:4px 8px;color:#f3f7f8;font-size:12px;`,String(Math.ceil(Math.max(0,b.hp))))
 const span=w-18,slot=(span-8)/2
 for(const [j,value,col] of [[0,b.hp,b.hp<22?'#fc6356':'#92eda4'],[1,b.gas,'#50d9f1'],[2,b.heat,'#ffbe4c']]){
  const width=j?slot:span,l=x+9+(j===2?slot+8:0)
  if(j)make(j===1?k.power:k.status,`left:${l}px;top:${y+h-22}px;width:${slot}px;opacity:${opacity};font-size:${slot<77?9:10}px;line-height:12px;color:${col};`,slot<60?(j===1?'STA':'MOM'):(j===1?'STAMINA':'MOMENTUM'))
  const p=`left:${l}px;top:${y+h-(j?9:30)}px;height:${j?5:7}px;opacity:${opacity};border-radius:1px;`
  make(k.bars[j][0],p+`width:${width}px;background:#394657;`)
  make(k.bars[j][1],p+`width:${width*Math.max(0,Math.min(1,value/100))}px;background:${col};`)
 }
}
export function step(dt){
 if(!me)return
 // Keep debris tied to broken furniture, never to a hit.
 bloodFX(dt)
 const fighters=[];for(const f of having('bout'))if(f.bout.active)fighters[f.bout.slot]=f
 const n=fighters.length;if(!n||!fighters[0])return
 const W=canvas.width,H=canvas.height,compact=W<730||H<530||n>2&&W<980
 const [safeX,safeY,safeW]=canvas.safeArea
 const touch=pointer.touch,roomW=safeW,offset=safeX
 // Names, health, stamina, momentum. Referee count only during a fall.
 const sim=fighters.some(f=>f.bout.ready||f.bout.winner)
 mix119=fighters[0]?.bout.pilot?.corner.sound119||0
 const book120=fighters[0].bout.pilot?.corner,now120=[fighters[0].bout.ready,fighters.some(f=>f.bout.winner),!!book120?.parade];if(book120&&now120[book120.trigger120]&&!edge120[book120.trigger120])cue120(book120.cue120);edge120=now120
 const layout119=pack.layouts[n],cols=(layout119==='2K18_3threat'||layout119==='2K18_4way')&&roomW<560?2:n,h=compact?52:55,margin=compact?8:12
 const width=Math.floor(Math.min(touch&&W>H?Math.round(W*.234):245,(roomW-2*margin-(cols-1)*9)/cols))
 const clean=fighters.some(f=>f.bout.pilot?.player===me&&(f.bout.pilot.corner.clean||f.bout.pilot.corner.dojo100))
 let meAt=-1,win=-1,down=false, outside=-1,live=false
 for(let i=0;i<4;i++){
  const f=fighters[i],e=events[i],l=labels[i],r=rings[i]
  if(!f){const k=cards[i];for(const p of [k.bg,k.title,k.nick,k.health,k.status,k.power,...k.bars.flat()])hide(p);hide(l);r.at.y=-25;continue}
  r.marker=false;const b=f.bout,own=b.pilot?.player===me,id=b.who
  colors[i]=colorsById[id];names[i]=cast[b.persona-1]?.[0]||roster[id];titles[i]=title[id]
  if(b.ready&&b.action===7&&e.prior!==7)booth(3)
  if(e.prior===8&&e.under&&b.action===0&&b.call===3){nextLine=0;booth(1)}
  e.under=b.action===8&&b.link>=0&&fighters[b.link]?.bout.action===7;e.prior=b.action
  if(e.id!==id||e.round!==b.round){r.color=tones[id]||tones[0];e.id=id;e.round=b.round;e.beast=0;e.step=0}
  if(id===3&&b.speed>.8&&(b.action===0||b.action===16)){
   const step=Math.floor(b.stride/Math.PI)
   if(e.step!==step){e.step=step;fx(19,b.speed>6?.46:.32,.88+.05*(step%2));punch(b.speed>6?.055:.028)}
  }
  if(b.beast>0&&!e.beast){fx(13);page.moment('Bannon enters Beast Mode',3,4)}
  e.beast=b.beast
  if(own)meAt=i
  if(b.ready)live=true
  if(b.winner)win=i
  if(b.outside&&!b.out)outside=i
  const x=offset+margin+(i%cols)*(roomW-2*margin-width)/(cols-1),y=(touch?safeY:0)+margin+Math.floor(i/cols)*(h+21)
  for(const v of [cards[i].bg,cards[i].title,cards[i].nick,cards[i].status,cards[i].health,cards[i].power,...cards[i].bars.flat()])hide(v);hide(l)
  if(b.rock>0&&!e.rocked){fx(8,.51,.88);punch(.053)}
  if(e.rocked&&b.action===8&&!b.air&&b.flop)page.moment(names[i]+' goes down on the follow-up',4,2)
  e.rocked=b.rock>0
  if(b.serial!==e.seq){
   e.seq=b.serial
   const a=b.cue;if(e.fx40!==b.count40){e.fx40=b.count40;if(b.count40&&a!==b.sound40)fx(b.sound40)}
   if(a===15)booth(2);if(a===4&&b.action===14&&b.fin)booth(0)
   if(a===3&&b.action===7&&(b.autoFall||b.cover>=13))page.moment(names[i]+' catches a '+pinNames[b.cover].toLowerCase(),3,3)
   if(a===8&&b.usedMajor&&b.announceT>1.5)page.moment(names[i]+' turns the tables',3,4)
   if(a===4&&b.action===4&&b.path===11)page.moment(names[i]+' brings it down from the top',4,2)
   if(b.flow===4&&b.hit)page.moment(names[i]+' lands four on beat',4,2)
   if(a===4&&b.action===4&&b.release)page.moment(names[i]+(b.release===1?' bridges from the carry':b.release===2?' lands the facebuster':' twists into a tornado'),4,2)
   if(a===15||a===16||a===14){punch(.049);if(a===15)page.moment('Through the table!',4,3);if(a===16)page.moment('Shattered the ropes',4,3)}
   if(a===5)punch(.056+.042*Math.min(2,b.boost))

   if(a===11&&book120?.trigger120===3)cue120(book120.cue120);if(a===14&&b.gear?.loot?.stock108===25&&mix119===1)fx(0,.75)
   if(a===4&&mix119===2)fx(18,.25);if(a)fx(a,a===10?.34:a===5?.91:.65,a<5?.96+Math.sin(e.seq)*.065:1)
   if(a===1||a===2||a===5||a===11){punch(a===1?.012:a===5?.06:.032);if(a===11)page.moment(names[i]+' hits '+signatures[id],5,4)}
   if(a===8&&b.callTime>0&&b.call===3)page.moment(names[i]+' breaks free',4,2);if(a===8&&b.callTime>0&&b.call===1)page.moment(names[i]+' reverses it',3,2);if(a===5&&b.callTime>0&&b.call===22)page.moment('Off the top rope!',4,2)
   if(a===13||a===8||a===6||a===11||a===12){e.word=a===6?'REBOUND':a===8?b.action===12?'':'ESCAPE!':a===11?signatures[id]:a===12?'WINDED':'';e.delay=.65}
  }
  if(e.heat<100&&b.heat===100)fx(11,.45);e.heat=b.heat;e.delay-=dt
  if(b.outside&&Math.floor(b.count)>e.count)mix119===1&&b.count<11?sound(audio[0][20][Math.floor(b.count)-1],undefined,{gain:.58}):fx(7,.58,.8);e.count=Math.floor(b.count)
  r.at.x=f.at.x+(b.room38===4?130:0);r.at.z=f.at.z;r.at.y=mineEditing(fighters)||b.out||b.air||b.ascend?-25:b.roof?3.028:b.floorY+.028
 }
 if(!started){started=true;sound(music,undefined,{gain:.18,loop:true,group:'music'});audience=sound(crowd,undefined,{gain:.24,loop:true})}
 if(seenRound!==fighters[0].bout.round){seenRound=fighters[0].bout.round;seenWin=false}
 if(live&&bell102!==seenRound){bell102=seenRound;fx(9,.62)}
 const mine=fighters[meAt]?.bout
 if(!mine)return
 const c=mine.pilot.corner
 if(c.bed!==lastBed){lastBed=c.bed;audience.stop(.3);audience=sound(beds[lastBed-1]||crowd,undefined,{gain:.24,loop:true})}
 if(live||win>=0)c.options=false
 gearButton.style=c.panel||c.casting||live||clean||win>=0||c.editing||rulesOpen()?'display:none':`position:absolute;left:${safeX+8}px;top:${safeY+margin+h+5+Math.floor((n-1)/cols)*(h+4)}px;width:44px;height:43px;text-align:center;line-height:43px;font:bold 12px/43px Arial;color:#f3ddb6;background:#08111de0;border:1px solid #b89d71;border-radius:8px;`
 gearButton.text=c.options?'Close':'Menu'
 if(gearButton.press.pressed)c.options=!c.options
 setup(dt,fighters[meAt],fighters[0])
 if(!live&&!mine.ready&&!mine.pilot.corner.editing&&!clean&&win<0&&!rulesOpen()){
  const id=mine.who,[x,y,w,h]=menuCell(0)
  select.text='ROSTER + VENUES'
  select.style=c.options&&!c.casting?`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;background:#edbf72;color:#081422;font:italic 900 13px Arial;cursor:pointer;`:'display:none'
  if(c.options&&select.press.pressed)c.casting=true;else if(c.cycle.pressed){c.castId=0;c.pick=(id+1)%roster.length+1}
 }else{hide(select)}
 draft(c,live)
 if(audience)audience.gain=.24+.0052*mine.hype
 if(!clean&&!c.casting&&!c.panel&&!c.editing)for(let i=0;i<n;i++)if(fighters[i])stats(i,fighters[i],offset+margin+(i%cols)*(roomW-2*margin-width)/Math.max(1,cols-1),safeY+margin+Math.floor(i/cols)*(h+4),width,h,compact,true)
 hide(refPlate);hide(resultPlate);hide(replay102)
 const mid=safeX+roomW*.5,line=safeY+margin+Math.ceil(n/cols)*(h+4)
 const top=roomW-width*2>130&&n===2?safeY+margin:line
 if(!clean&&win<0){
  const hold=fighters.find(o=>o?.bout.action===7||o?.bout.action===15)?.bout
  if(hold){const sub=hold.action===15,value=sub?Math.round((fighters[hold.link]?.bout.pressure||0)*100)+'%':String(hold.beat)
   make(refPlate,`left:${mid-52}px;top:${top}px;width:104px;line-height:34px;background:#07101ef0;color:#ffd07a;font-size:16px;text-align:center;border-bottom:2px solid #ffba50;`,(sub?'SUB  ':'PIN  ')+value)
  }
 }
 if(!clean&&win>=0){const victor=fighters[win].bout,w=Math.min(roomW-24,316)
  const rivals=fighters.filter(t=>t?.bout.active&&t.bout.out),byCount=rivals.length>0&&rivals.every(t=>t.bout.outside&&t.bout.count>=(t.bout.longCount?20:10)),byDQ=rivals.length>0&&rivals.every(t=>t.bout.dq)
  const verdict=victor.claim===2?'BELT':victor.claim===1?'ESCAPE':byCount?'COUNT-OUT':byDQ?'DQ':victor.tap?'SUBMISSION':victor.beat===3?'PIN  3':'WIN'
  make(resultPlate,`left:${mid-w/2}px;top:${line+3}px;width:${w}px;background:#08121df5;color:#ffdb91;font-size:15px;text-align:center;line-height:36px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:2px solid #ffca73;`,names[win]+' / '+(fighters[0].bout.series36?'SERIES '+victor.falls36+'–'+fighters[1-win].bout.falls36:book120?.climb122?(win===0?'NEXT FIGHT':'RETRY')+' '+(book120.wins122[book120.tower122]+1):verdict))
  replay102.style=`position:absolute;z-index:45;left:${mid-65}px;top:${line+44}px;width:130px;line-height:42px;border-radius:5px;background:#ffcd79;color:#101528;text-align:center;font:bold 14px/42px Arial`
  replay102.text=(book120?.climb122?(win===0?'Next fight':'Retry'):fighters[0].bout.series36?'New series':'Rematch')+(touch?'':'  ↵')
  if(replay102.press.pressed||c.nextBell102.pressed)c.again102=mine.round
 }
 const pop=Math.max(...fighters.map(f=>f.bout.hype))
 if(audience)audience.gain=.21+.005*pop
 if(win>=0&&!seenWin){if(fighters[win]?.bout.beat===3)booth(4);seenWin=true;page.moment(names[win]+' takes the belt',10,8);fx(9,.65);fx(13,.84);page.breather()}
}
