import {acts} from './encore.js'
import {rating,calls} from './show.js'
const bars=[]
let open=false,id=1
const ink='#091827fa',gold='#ffd77b',sea='#60ead3'
const how=['','Rebound at ropes then hit','Land a dive','Break a table with a rival','Reach a two-count','Force a rope break in a submission','Land an item hit','Chain six on-beat strikes']
const tags=['COME BACK','SECOND WIND','FREEZE','POISON MIST']
export function desk(c,f,press){
 if(!f||c.editing||!f.bout.ready&&!c.options){for(const k of bars)k.style='display:none';open=false;return press}
 const b=f.bout,list=[];let n=0
 for(const o of having('bout'))list[o.bout.slot]=o
 if(!list[0])return press
 const [l,t,w,h]=canvas.safeArea,small=pointer.touch||canvas.height<530,sz=Math.round(Math.max(48,Math.min(73,(h-104)/3,w*.116))),y=t+(small?81:134),x=l+w-(small?2*sz+29:16)-(small?98:128)
 function tile(px,py,width,height,txt,color,button=false,size=12){
  let k=bars[n];if(!k){k=spawn({style:'',text:'',press:{}});bars[n]=k}n++
  k.text=txt;k.style=`position:absolute;z-index:42;left:${px}px;top:${py}px;width:${width}px;height:${height}px;background:linear-gradient(109deg,#193049,${ink} 62%);border:1px solid #647586;border-left:3px solid ${color};border-radius:4px;color:${color};font:900 ${size}px Arial;display:flex;align-items:center;justify-content:center;white-space:nowrap;box-shadow:0 2px 6px #040b1499;${button?'&:active{background:#296256;}':'pointer-events:none;'}`
  return button&&k.press.pressed
 }
 function send(v){c.book=v;c.showSeq++}
 const hot=b.heat>=55&&!b.usedMajor,score=rating(list),ok=!b.out&&!b.winner
 if(tile(open||c.clean||c.editing||(!pointer.touch&&b.ready)?-800:x,y,small?98:128,small?39:36,b.ready?'Calls':`CALL   ${pointer.touch?'':' G'}`,hot?sea:gold,true)||c.showDesk.pressed)open=!open
 if(!ok||c.clean||c.editing)open=false
 if(b.ready&&open){send(id);open=false}
 if(!b.ready&&id>7)id=1
 if(c.showFire.pressed&&ok||c.power&&press===5&&b.action===0){send(20);open=false;press=0}
 if(open){
  const width=Math.min(w-8,small?292:360),a=l+(w-width)/2+(small&&w>620?13:0),o=t+Math.max(2,(h-248)/2),v=acts[c.major],r=44
  const card=[];for(let j=0;j<3;j++){const s=b.card[j];card.push(s>20?'✓':s?calls[s][0]:'—')}
  if(tile(a,o,width,32,`★ ${score}    /    ${card.join('   ·   ')}          ×`,gold,true,11))open=false
  if(tile(a,o+34,r,48,'Prev',gold,true,11))id=id<=1?(b.ready?calls.length-1:7):id-1
  if(tile(a+width-r,o+34,r,48,'Next',gold,true,11)||c.nextSpot.pressed)id=id%(b.ready?calls.length-1:7)+1
  if(tile(a+r+2,o+34,width-r*2-4,48,`${b.ready?'CALL':'BOOK'}   /   ${calls[id][0]}    ${calls[id][1]}s`,sea,true)||c.callSpot.pressed){send(id);if(b.ready)open=false}
  tile(a,o+84,width,27,(how[id]||'Deliver in order • no detours')+(pointer.touch?'':'     N / ENTER'),gold)
  if(tile(a,o+113,width,35,`${tags[v[0]]}   /   ${v[0]===3&&b.mode===0?'DQ RISK':'CHANGE'}   ›`,gold,true)||c.nextMajor.pressed)c.major=[30,37,66,0][v[0]]
  if(tile(a,o+150,r,48,'Prev',gold,true,11))c.major=(c.major+acts.length-1)%acts.length
  if(tile(a+width-r,o+150,r,48,'Next',gold,true,11)||c.nextForm.pressed)c.major=(c.major+1)%acts.length
  tile(a+r+2,o+150,width-r*2-4,48,v[1],sea)
  if(tile(a,o+200,width,48,b.usedMajor?'SPENT':`PAYBACK    ${Math.round(b.heat)} / 55    •    ${pointer.touch?'MOD + FINISH':'P    /    V M TO CYCLE'}`,hot?sea:gold,true)){send(20);open=false}
 }else{
  // No status overlay in live play. Menu contents are visible only on request.
 }
 for(;n<bars.length;n++)bars[n].style='display:none'
 return press
}
