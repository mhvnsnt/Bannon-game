import {settle} from './season.js'
import {cast as castRows} from './cast.js'
const lookupCast=name=>castRows.findIndex(row=>row[0].toUpperCase()===(name==='STICK-UP'?'CYBORG STICK-UP':name))+1
import {rulesOpen} from './setup.js'
import {roster} from './roster.js'
import {masses} from './rules.js'
import {dress} from './steel.js'

// Personal booking ledger. IDs in a show are indices in its original power order.
export const schema={bank:"i32",fans33:"u32",report:"text[5]",rank33:"i16[1500]",div33:"u8[1500]",case33:"u16[5]",cashIn:"bool[5]",brandNames:"text[5]",marks:"u8[320]",feuds:"u16[40]",rating:"u8",league:'u16[200]',history:'u16[]',night:'u16',customA:'u16',customB:'u16',previousCast:'u16',draw:'u8[]',bracket:'u8[]',desk:'button',brand:'u8',seed:'bool',champ:'u8[14]',caseId:'u8[7]',score:'i16[56]',weeks:'u16[7]',done:'u8[35]',edit:'u8[35]',keys:'u8',field:'u8',tries:'u16',run:'u16',hero:'u8',enemy:'u8',rule:'u8',job:'u8',round:'u16',star:'u8',rival:'u8',belt:'u8',side:'bool',backup:'u8',pick:'u8',restore:'bool',last:'u8',slot:'u8'}
export const starts={desk:'KeyO'}
// NWC & Iron share Monday; Slaughterhouse & Vogue share Wednesday.
// Pair + rules + stake (1 world, 2 secondary); table order S/tag/elim/ladder/cage/last.
export const shows=[
 ['MON','NWC','NWC','7a3ad0','22ff88','They fight for honor. We fight for equity.',1,'FINXSSE|CASSIAN THORNE|TITAN|VIPER|GOLEM|ZEPHYR|KAGE|BRUTUS','3600 4700 5220 1330 0401','EVP',0,3,'01243','05637','321212',15],
 ['WED','SLAUGHTERHOUSE','STICKUP','ff2222','1e1e1e','Blood for the Martyr.',0,'STICK-UP|CAIN ELIAS|GOLEM|TITAN|MORTUS|SOMBRA NEGRA|BRUTUS|VIPER','4700 5600 1312 2430 0231','BLOOD TITHE',1,5,'01234','14567','212123',25,15],
 ['FRI','JPCW','JPCW','2c3e78','33ccff','We are the bone-breakers. We are the architects of pain.',0,'RONIN|ATLAS VANCE|TITAN|GOLEM|KAGE|RED CLOUD|ZEPHYR|BRUTUS','6400 1500 3700 1202 0301','INTERCONTINENTAL',1,4,'02317','14652','421011',14],
 ['SAT','LEVEL 99','SHINOBI','39ff14','0a0a0a','I am the meta. I am the frame rate.',0,'KAGE|TITAN|BANNON|ZEPHYR|FINXSSE|VIPER|GOLEM|SOMBRA NEGRA','5700 4600 3522 1200 0111','LEVEL 99',3,4,'01265','34576','311211',27,14],
 ['SUN','CORE UNLOCKED','BUC','ffcf33','111111',"You can’t delete the root directory.",0,'MAIME|BANNON|SOLARIS JUSTICE|QUEEN TYNESHIA|ATLAS VANCE|RONIN|KARMA|RED CLOUD','6300 4700 2500 1412 0231','CORE UNLOCKED',1,6,'01235','14765','321121',11,11],
 ['MON','IRON','IRONDOJO','8895a5','34495e','We don’t fight for ratings. We fight for rations.',0,'BRUTUS|TITAN|CAIN ELIAS|GOLEM|MORTUS|VIPER|KAGE|CASSIAN THORNE','5600 4700 1212 3430 0131','IRON DIRECTORATE',1,2,'01324','12356','211123',19],
 ['WED','VOGUE','HOLLYWOOD','d4af37','111111','Tonight we don’t wrestle. We perform.',0,'QUEEN TYNESHIA|CASSIAN THORNE|STICK-UP|FINXSSE|ZEPHYR|SOMBRA NEGRA|KARMA|VIPER','4300 6700 1502 2420 0211','GALLERY',1,2,'02134','15673','321111',26]
].map(a=>({day:a[0],name:a[1],brand:a[2],ink:'#'+a[3],foil:'#'+a[4],line:a[5],gm:a[6],cast:a[7].split('|'),card:a[8].split(' '),second:a[9],mid:a[10],holder:a[11],div:[a[12],a[13]],table:a[14],logos:[20000+a[15],20100+a[15],20200+a[15],a[16]?20300+a[16]:0,a[16]?20400+a[16]:0]}))
const doubles={'FINXSSE':1,'CASSIAN THORNE':4,'GOLEM':3,'ZEPHYR':1,'KAGE':5,'STICK-UP':2,'MORTUS':4,'SOMBRA NEGRA':5,'RONIN':5,'ATLAS VANCE':0,'RED CLOUD':2,'MAIME':5,'KARMA':1,'QUEEN TYNESHIA':5,'SOLARIS JUSTICE':3}
const rules=['SINGLES','CAGE','LADDER','NO DQ','CELL','TAG RELAY','ELIMINATION'],modes=[0,4,5,1,6,1,1]
function cast(s,a,b){
 let x=roster.indexOf(s.cast[a]),y=roster.indexOf(s.cast[b]),swap=x<0
 if(swap)x=doubles[s.cast[a]]
 if(y<0)y=doubles[s.cast[b]]
 if(x===y){if(swap)x=(x+1)%6;else y=(y+1)%6}
 return [x,y]
}
function seed(d,i){d.champ[i*2]=0;d.champ[i*2+1]=shows[i].mid||1;d.caseId[i]=shows[i].holder}
function result(d,n,a,b,belt,won){
 const i=d.brand,win=won?a:b,lose=won?b:a
 if(n<5)d.done[i*5+n]=win+1
 else d.caseId[i]=8
 d.score[8*i+win]+=3;d.score[8*i+lose]--
 if(belt)d.champ[2*i+belt-1]=win
}
function rig(b,id){b.who=id;b.mass=masses[id]}
function install(seats,place,n){
 const a=seats[0].bout,stip=Math.max(0,n-3),mode=stip?(stip===2?2:1):n
 if(a.mode===mode&&a.stip===stip)return
 if(a.stip===2)for(const o of having('loot'))if(o.loot.kind===4)destroy(o)
 for(const f of seats){f.bout.mode=mode;f.bout.stip=stip}
 dress(a,place)
}
let connected=false
// Hook after configure() before the CPU gets ready. Never retarget a human rival.
export function stageTour(seats,place){
 connected=true
 const a=seats[0].bout,b=seats[1].bout
 if(!a.pilot||b.pilot||a.ready||b.ready)return
 for(const p of having('player','promotion'))if(p.player===a.pilot.player){
  const d=p.promotion,c=a.pilot.corner
  if(!d.job&&!d.restore)return
   const team=d.job===1&&d.rule>=5?d.rule-4:0
   for(const b of [seats[0].bout,seats[1].bout]){b.team=team;if(team){const spare=[0,1,2,3,4,5].filter(k=>k!==d.hero&&k!==d.enemy);b.reserve=spare[b.slot];b.freshHP=b.freshGas=100;b.rescue=team===2}}
   a.standingOnly=b.standingOnly=!!d.job&&d.job===1&&d.rule===3
  if(d.job&&d.round!==a.round)d.job=0
  if(!d.job){
   c.castId=d.previousCast;a.persona=c.castId;b.persona=0;c.pick=d.pick;rig(a,d.pick?d.pick-1:0);rig(b,(a.who+1)%6);install(seats,place,d.backup);d.restore=false
  }else{
   if(!d.restore){d.previousCast=c.castId;d.pick=c.pick;d.backup=a.stip?3+a.stip:a.mode;d.restore=true}
   const castNames=shows[d.brand].cast
   a.persona=d.job===3?d.customA:d.job===1?lookupCast(castNames[d.side?d.rival:d.star]):1
   b.persona=d.job===3?d.customB:d.job===1?lookupCast(castNames[d.side?d.star:d.rival]):d.keys===7?844+(d.draw[1]||1):0
   c.castId=a.persona;c.pick=d.hero+1;rig(a,d.hero);rig(b,d.enemy);install(seats,place,modes[d.rule])
  }
  return
 }
}
// Adaptation: unnamed gatekeepers, one key per win. No fixed named layer assignments.
// 50-player draw: 18 first-round bouts + 14 byes. Only the player's path goes live.
const field=[50,32,16,8,4,2,1]
// Original bracket adaptation. Seed 0 is the player's slot. Simulate the opposite side only on advance.
function advance(d){
 const a=Array.from(d.draw),w=[0],log=Array.from(d.bracket)
 log.push(0,a[1],0)
 const end=a.length===50?36:a.length
 for(let j=2;j<end;j+=2){const weight=k=>{const row=castRows[843+k];return row?row[4]+row[5]+row[6]+row[3]/100:360};const id=Math.random()<weight(a[j])/(weight(a[j])+weight(a[j+1]))?a[j]:a[j+1];w.push(id);log.push(a[j],a[j+1],id)}
 d.draw=[...w,...a.slice(end)];d.bracket=log
}
function prepare(d){if(d.draw.length===field[d.field])return
 let a=Array.from({length:50},(_,i)=>i);for(let j=49;j>1;j--){const k=1+((Math.imul(j+1,2654435761)>>>8)+d.run*23)%j;[a[j],a[k]]=[a[k],a[j]]}
 d.draw=a;d.bracket=[];for(let j=0;j<d.field;j++)advance(d)
}
let drawPage=0
const passages=[
 'The Dynasty owns this island. Beyond the Authority patrols, seven walls stand between Core and the Tower.',
 'The first lock turns. The Resistance is on the island too. Maime and Finxsse keep watch outside.',
 'The Masterpiece guards each ring. Four names surface, but no one knows the order of the masks.',
 'The Minotaur. The Radiant Child. The Starry Knight. The Surrealist. Seven gates, only four names.',
 'Jack Slade runs the Labyrinth and the Tower. The Warden has already set the terms for the roof.',
 'From the sixth wall you can see the Tower. Two rings inside one cage. Fifty places in the draw.',
 'One wall left. One Key short. Beyond this gate the Warden is waiting to open the roof.'
]
const acts=['OPENING DRAW','ROUND OF 32','ROUND OF 16','QUARTERFINAL','SEMIFINAL','FINAL','CORE PREVAILS']
const notes=['Slade seals the cage. Fourteen byes; eighteen fights. Bannon has to fight for his place.','Backstage, the Resistance tracks the other half of the draw. Both rings have gone live.','The field has thinned. Every name left on the card has already beaten someone here.','Four fights left on this card before the last four emerge. The crowd is hanging over the rail.','From the other ring comes the bell. Win here and only one opponent remains.','Fifty down to two. The Tower belongs to the last one standing.','Seven Keys and the last win on the roof. The island falls silent. The Resistance opens the gates.']
let wall=null
const boxes=[]
let view=0,row=0,rank=0,division=0,flip=false,n=0,returnTo=0
const gold='#ffda8c',paper='#fff5e2',aqua='#7ef5cf'
function hide(){for(let j=n;j<boxes.length;j++)boxes[j].style='display:none'}
function menu(d,b){
 const [l,t,w,h]=canvas.safeArea,mid=canvas.width/2,small=pointer.touch||canvas.height<530
 const i=d.brand,s=shows[i],W=Math.min(746,w-12),H=Math.min(382,h-10),x=l+(w-W)*.5,y=t+(h-H)*.5,F=Math.min(1.12,H/330,W/568)
 let pressed=false
 function box(X,Y,A,B,text,size=14,ink=paper,bg='',hit=false,extra=''){
  let k=boxes[n];if(!k)k=boxes[n]=spawn({press:{},text:'',style:''});n++
  k.text=text;k.style=`position:absolute;z-index:${100+n};left:${X}px;top:${Y}px;width:${A}px;height:${B}px;display:flex;align-items:center;justify-content:center;text-align:center;color:${ink};line-height:1.18;font:${size>=20?'italic ':''}900 ${size}px Arial,sans-serif;white-space:normal;${bg?'background:'+bg+';':''}${hit?'cursor:pointer;border:1px solid #ffffff38;&:active{background:#846746;}':'pointer-events:none;'}${extra}`
  if(hit&&k.press.pressed&&!pressed){pressed=true;return true}return false
 }
 if(d.desk.pressed)view=view?0:d.job?5:1
 if(!view){
  const end=mid-(small?Math.min(215,w*.38):296)/2-7,space=end-l-(pointer.touch?Math.min(138,Math.min(canvas.width,canvas.height)*.34)+115:10)
  const width=Math.min(124,Math.max(84,space)),stack=space<84
  if(box(stack?mid-width-7:end-width,stack?t+h-127:small?t+h-75:canvas.height-132,width,44,d.job?'ON CARD  ›':pointer.touch?'SHOWS  ›':'O   /   SHOWS',13,gold,'linear-gradient(110deg,#493622,#091420 70%)',true,'border-left:4px solid #edbc68;letter-spacing:1px;'))view=d.job?5:returnTo||1
  return
 }
 // A modal consumes taps; no transparent control targets in the sheet.
 box(0,0,canvas.width,canvas.height,'',12,paper,'#020810e8',true)
 const story=view===3||view===5&&d.job===2,accent=story?'#93613f':s.ink
 box(x,y,W,H,'',12,paper,`linear-gradient(124deg,${accent}65,#121a25 42%,#070e17 90%)`,false,`border-top:4px solid ${story?gold:s.foil};box-shadow:0 12px 35px #0009;`)
 function cell(col,r,c,rows,text,sz=14,color=paper,button=false,hot=false,extra=''){
  return box(x+col*W/12+4,y+r*H/6+4,c*W/12-8,rows*H/6-7,text,Math.max(10,sz*F),hot?'#101822':color,hot?`linear-gradient(120deg,#fff1b9,${gold})`:button?'#132332eb':'',button,extra)
 }
 if(cell(0,0,4,1,'WEEKLY   /   07',15,gold,true,!story&&view!==5)){view=1;d.job=0;return}
 if(cell(4,0,4,1,'DYNASTY',15,gold,true,story&&view!==5)){view=3;d.job=0;return}
 if(cell(10,0,2,1,'×',24,paper,true)){view=0;return}
 function arm(job,hero,enemy,rule){d.round=b.round;d.hero=hero;d.enemy=enemy;d.rule=rule;d.job=job;view=0;returnTo=job===2?3:2}
 if(view===5){
  cell(0,1,12,2,roster[d.hero]+'    /    '+roster[d.enemy],25,gold)
  cell(1,3,10,1,rules[d.rule]+'    •    Move to ring the bell. Changing tabs cancels this booking.',15)
  if(cell(3,4,6,1,'CANCEL BOOKING',15,gold,true)){d.job=0;view=0}
  return
 }
 if(view===8){
  const a=d.bracket,count=a.length/3,pages=Math.max(1,Math.ceil(count/6))
  if(cell(0,1,3,1,'‹  TOWER',16,gold,true))view=3
  cell(3,1,6,1,d.draw.length+' STANDING   /   '+count+' DECIDED',16)
  if(cell(9,1,3,1,'NEXT  ›',16,gold,true))drawPage=(drawPage+1)%pages
  if(!count)cell(0,2,12,2,'18 bouts   •   14 byes   •   Your match is live',18)
  for(let i=0;i<6;i++){const j=3*(drawPage*6+i);if(j>=a.length)break;const name=n=>n?'Seed '+n:'BANNON';cell(i%2*6,2+Math.floor(i/2)*1.2,6,1.1,name(a[j])+' vs '+name(a[j+1])+'   /   '+name(a[j+2]),14,aqua)}
  return
 }
 if(story){
  if(d.keys===7)prepare(d)
  const roof=d.keys===7,f=d.field,done=f===6,stage=roof?f:d.keys,id=roof?1+((d.draw[1]||0)+d.run)%5:1+(stage*3+d.run)%5,rule=roof?1:[0,3,1,2,3,4,1][stage]
  cell(0,1,4,1,roof?'TOWER   /   ROOF':d.keys?'LABYRINTH':'PRIVATE ISLAND',17,gold)
  for(let j=0;j<7;j++)cell(.32+j*.48,2,.58,.9,j<d.keys?'◆':'◇',19,j<d.keys?gold:'#8996a2')
  cell(0,3,4,.65,`${d.keys}  /  7    KEYS`,16,gold)
  cell(0,3.65,4,1,roof?`${field[f]}  /  50   LEFT`:`GATE   0${stage+1}`,21)
  cell(4,1,8,1,roof?acts[f]:'THE MASTERPIECE',23)
  cell(4.35,2,7.3,1.65,roof?notes[f]:passages[stage],17,paper)
  cell(4,3.65,8,1,done?`TOURNAMENT TURMOIL   /   ${d.tries} DEFEATS`:'BANNON   /   '+roster[id]+'    •    '+rules[rule],16,aqua)
  if(roof){if(cell(0,4.7,7,1.25,'DRAW  /  '+d.bracket.length/3+' RESULTS   ›',14,aqua,true)){drawPage=0;view=8}}else cell(0,4.7,7,1.25,'Guest rigs guard each Key. Lose to retry.',14)
  if(cell(7,4.85,5,1,done?'NEW RUN   ↻':d.last===2?'RETRY   ›':'FIGHT    ›',18,gold,true,true)){
   if(done){d.field=d.keys=d.tries=d.last=0;d.run++}else arm(2,0,id,rule)
  }
  return
 }
 const names=s.cast,week=1+d.weeks[i],base=5*i
 if(view===1){
  if(cell(0,1,1.45,1,'‹',26,gold,true)){d.brand=(i+6)%7;row=0;return}
  cell(1.45,1,9.1,1,s.day+'    /    '+s.name,24)
  if(cell(10.55,1,1.45,1,'›',26,gold,true)){d.brand=(i+1)%7;row=0;return}
  cell(0,2,12,.9,'“'+s.line+'”',16,gold)
  cell(0,2.9,6,.7,s.brand+' WORLD',13,aqua);cell(6,2.9,6,.7,s.second,13,aqua)
  for(let j=0;j<2;j++)cell(j*6,3.6,6,.8,names[d.champ[i*2+j]],20)
  cell(0,4.38,12,.55,'GM   /   '+names[s.gm]+'       •       CASE   /   '+(names[d.caseId[i]]||'SPENT'),13,gold)
  if(cell(0,5,4,1,'RANKINGS',15,paper,true))view=4
  if(cell(4,5,3,1,'SIM WEEK',15,paper,true))view=6
  if(cell(7,5,5,1,'WEEK '+week+'   /   CARD   ›',16,gold,true,true)){view=2;flip=false;row=0}
  return
 }
 if(view===4){
  const order=[0,1,2,3,4,5,6,7].sort((a,b)=>d.score[8*i+b]-d.score[8*i+a]||a-b),caseId=d.caseId[i]
  if(cell(0,1,3,1,'‹   BACK',15,gold,true))view=1
  if(cell(3,1,6,1,['POWER   /   ALL',s.brand+' WORLD',s.second][division]+'    ›',15,aqua,true))division=(division+1)%3
  if(cell(9,1,3,1,'RESEED',14,paper,true))view=7
  const visible=order.filter(j=>!division||s.div[division-1].includes(String(j)))
  for(let a=0;a<visible.length;a++){
   const j=visible[a];cell(a<4?0:6,2+a%4*.74,6,.74,(a+1)+'    /    '+names[j]+'    '+d.score[i*8+j],15,d.champ[2*i]===j||d.champ[2*i+1]===j?gold:paper)
  }
  if(caseId<8&&caseId!==d.champ[2*i]){if(cell(2,5,8,1,names[caseId]+'   /   CASH IN   ›',16,gold,true,true)){row=5;view=2;flip=false}}
  else cell(0,5,12,1,caseId===8?'CASE SPENT':'HOLDER IS WORLD CHAMPION',14,gold)
  return
 }
 function pairing(j){
  if(j===5)return [d.caseId[i],d.champ[2*i],0,1]
  const v=s.card[j],stake=+v[3],b=+v[1],a=stake?d.champ[2*i+stake-1]:+v[0]
  return [a,b===a?+v[0]:b,d.edit[base+j]?d.edit[base+j]-1:+v[2],stake]
 }
 function sim(j){const [a,b,,belt]=pairing(j),chance=.5+.027*(b-a)+.008*(d.score[i*8+a]-d.score[i*8+b]);result(d,j,a,b,belt,Math.random()<Math.min(.88,Math.max(.12,chance)))}
 if(view===6||view===7){
  cell(1,1,10,2,view===6?'Sim remaining matches and start the next week?':'Restore the original champions and case holder?',21,gold)
  cell(0,3,12,1,s.name+'    /    WEEK '+week,16)
  if(cell(1,4,5,1,'BACK',16,paper,true))view=1
  if(cell(6,4,5,1,'CONFIRM',16,gold,true,true)){
   if(view===7)seed(d,i)
   else {for(let j=0;j<5;j++)if(!d.done[base+j])sim(j);for(let j=0;j<5;j++)d.done[base+j]=0;d.weeks[i]++}
   row=0;view=1
  }
  return
 }
 if(row===5&&d.caseId[i]===8){view=1;row=0;return}
 if(cell(0,1,3,1,'‹   '+s.day,15,gold,true)){view=1;return}
 for(let j=0;j<5;j++)if(cell(3+j*1.8,1,1.8,1,d.done[base+j]?'✓':j===4?'MAIN':'0'+(j+1),15,aqua,true,row===j)){row=j;flip=false;return}
 const [a,b2,rule,stake]=pairing(row),[x1,x2]=cast(s,a,b2),won=row<5?d.done[base+row]:0
 cell(0,2,12,.63,stake===1?s.brand+' WORLD':stake===2?s.second:s.name+'   /   WEEK '+week,15,gold)
 cell(.2,2.63,5.8,1,names[a],19,!flip?aqua:paper);cell(6,2.63,5.8,1,names[b2],19,flip?aqua:paper)
 cell(5.5,2.63,1,1,'×',18,gold)
 cell(0,3.63,12,1,won?'WON   /   '+names[won-1]:'RIGS    /    '+roster[x1]+'    ×    '+roster[x2]+'      •      '+(rule===3?'LAST STANDING':rules[rule]),14,won?aqua:paper)
 if(won){if(cell(3,5,6,1,'BACK TO SHOW',15,gold,true,true))view=1;return}
 if(cell(0,5,3,1,'SWAP',15,paper,true))flip=!flip
 if(row!==5&&cell(3,5,3,1,'RULE   ›',15,paper,true))d.edit[base+row]=(rule+1)%7+1
 if(cell(6,5,2,1,'SIM',15,paper,true)){sim(row);if(row===5){row=0;view=1}return}
 if(cell(8,5,4,1,flip?'PLAY RIGHT':'PLAY LEFT',16,gold,true,true)){
  d.side=flip;d.slot=row;d.star=a;d.rival=b2;d.belt=stake;arm(1,flip?x2:x1,flip?x1:x2,rule)
 }
}
export function step(p,dt){
 if(p.player!==me||!connected)return
 n=0
 const d=p.promotion
 if(d.job===2&&p.player===me&&d.keys<7){if(!wall)wall=spawn({gates:d.keys,at:[1,0,0,0],size:[1,1,1],passable:true});wall.gates=d.keys}
 else if(wall){destroy(wall);wall=null}
 let a,b
 for(const f of having('bout')){if(f.bout.slot===0)a=f.bout;if(f.bout.slot===1)b=f.bout}
 if(d.job===2&&d.keys===7&&p.player===me){if(!p.rooftop)p.rooftop=spawn({towerFinal:true,at:[1,0,0,0],size:[1,1,1],passable:true})}else if(p.rooftop){destroy(p.rooftop);p.rooftop=null}
 if(!a||!b||a.pilot?.player!==me||b.pilot||!b.active){view=0;d.job=0;hide();return}
 if(!d.seed){for(let i=0;i<7;i++)seed(d,i);d.seed=true}
 if(d.job&&d.round!==a.round)d.job=0
 if(d.job&&(a.winner||b.winner)){
  if(d.restore&&(a.team||a.who===d.hero&&b.who===d.enemy)){
   if(d.job===3){d.rating=Math.min(100,Math.round(a.stars));settle(d,a.winner?d.customA:d.customB)}else if(d.job===1){result(d,d.slot,d.star,d.rival,d.belt,a.winner?!d.side:d.side);returnTo=d.slot===5?1:2;row=d.slot===5?0:d.slot}
   else {d.last=a.winner?1:2;if(!a.winner)d.tries++;else if(d.keys<7){d.keys++;page.moment('Bannon takes Key '+d.keys+' of 7',7,3)}else{prepare(d);advance(d);d.field++;page.moment(d.field===6?'Last man on the tower':'Survived the tower draw',8,3)}returnTo=3}
  }
  d.job=0
 }
 const c=a.pilot.corner
 if(a.ready||b.ready||a.out||b.out||a.winner||b.winner||c.editing||c.clean||rulesOpen()){view=0;if(!boxes.length)return}
 else if(c.options||view||d.desk.pressed)menu(d,a)
 hide()
}
