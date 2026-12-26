import {changeLocker} from "./lockers.js"
import {studio,resetStudio} from './studio.js'
import {gearNames} from './finery.js'
import {menuCell,rulesOpen} from './setup.js'
import {getFighterCard} from './evolution.js'
import {getStorylineBeat,getLearnedContent} from './director.js'
import {roster} from './roster.js'
let rival=1,inspect=false
const tiles=[]
const names=['TRUNKS','TOP','WRISTS','BOOTS','MASK','LOGO','LOGO INK']
const parts=[[0,2,3,4,5,6],[0,2,3,5,6],[0,2,3,5,6],[0,1,2,3,4,5,6],[0,1,2,3,5,6],[0,1,2,3,5,6]]
const swatch=['#b2a586','#17191d','#f8f4ed','#bd2836','#245cc4','#0da88d','#ffc144','#7548a4','#7d8c9d','#fb672a','#9cd844','#572323']
const logos=['NONE','CHEVRONS','DIAMOND','BOLT','CROWN','CROSS']
let jump=false,pick=0,mode=0
import {slots,library,catalog} from './library.js'
import {title,line57} from './reelIndex.js'
const pages=['All','2 tracks or linked','ID','unknown']
import {body74} from './bank74.js'
const menus=pages.map(()=>[])
for(let i=1;i<=library.length;i++){if(!body74(i))continue;menus[0].push(i);if(catalog[library[i-1]][6])menus[1].push(i);menus[title(i)==='unknown'?3:2].push(i)}
let filter=0,cursor=0,motion=0,preview=0,ref=0
function caption(id){return line57(id).replace('grapple motion, the standing grab setup/positioning animation that plays on every character by default','standing grab setup').replace(' · video review','')}
function editor(box,c,id,x,y,w){
 const index=id*60+motion,prev=c.edits[index],items=menus[filter]
 function pair(top,label,move){
  if(box(x,y+top,43,41,'‹'))move(-1)
  if(box(x+45,y+top,w-90,41,label))move(1)
  if(box(x+w-43,y+top,43,41,'›'))move(1)
 }
 pair(42,'#'+(motion+1)+' unknown',v=>{motion=(motion+v+60)%60;preview=0})
 pair(86,pages[filter]+' · '+items.length,v=>{filter=(filter+v+pages.length)%pages.length;cursor=0;preview=0})
 const list=menus[filter],total=list.length
 const skip=v=>{cursor=(cursor+v+total)%total;preview=list[cursor]}
 if(box(x,y+130,w,37,caption(list[cursor]),preview===list[cursor]))preview=list[cursor]
 if(box(x,y+170,w*.20,40,'−20'))skip(-20)
 if(box(x+w*.21,y+170,w*.20,40,'‹'))skip(-1)
 if(box(x+w*.42,y+170,w*.16,40,String(cursor+1)))skip(Math.ceil(total/6))
 if(box(x+w*.59,y+170,w*.20,40,'›'))skip(1)
 if(box(x+w*.8,y+170,w*.20,40,'+20'))skip(20)
 if(box(x,y+213,w*.42,42,'DEFAULT',!prev)){c.edits[index]=0;preview=0}
 if(box(x+w*.43,y+213,w*.57,42,prev===list[cursor]?'EQUIPPED':'ASSIGN',prev===list[cursor])){c.edits[index]=list[cursor];preview=list[cursor]}
 c.preview=preview
}

export function fitting(c,f){
 const b=f?.bout
 let n=0
 const [l,t,w,h]=canvas.safeArea,small=h<420||w<640,wide=w>h
 function box(x,y,width,height,text,active=false,fill=''){
  let k=tiles[n];if(!k)k=tiles[n]=spawn({style:'',text:'',press:{}});n++
  const review=String(text).includes('\n');k.text=text;k.style=`position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;border:1px solid ${active?'#f4d199':'#474e5a'};border-radius:3px;background:${fill|| (active?'#cdb075':'#0b1119f7')};color:${active?'#111820':'#f2ece0'};font:900 ${review?10:small?11:13}px Arial;letter-spacing:${review?0:.6}px;white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;box-shadow:0 3px 5px #0005;&:active{background:#9d865f;}`
  return k.press.pressed
 }
 if(!b||b.ready||b.out||b.winner||c.clean||c.casting||rulesOpen())c.editing=false
 else {
  const id=b.who,row=parts[id],base=id*7
  if(c.jumpTo){c.editing=true;mode=c.jumpTo-1;c.jumpTo=0;jump=false;resetStudio()}
  if(c.closet.pressed){c.editing=!c.editing;pick=row[0]}
  if(!c.editing){
   if(c.options&&box(...menuCell(3),'ENTRANCE')){c.parade=6;c.options=false}
   if(c.options&&box(...menuCell(2),'CREATE')){c.editing=true;pick=row[0]}
  }else{
   const width=Math.min(wide?Math.max(192,w*.295):w-16,278),x=l+(pointer.touch&&wide?Math.min(w*.19,145):8),y=wide?t+Math.max(56,(h-258)/2):t+h-262,unit=(width-6)/2
   if(!row.includes(pick))pick=row[0]
   if(box(x,y,width*.43,38,mode===1?'MOVES   ›':mode===2?'BODY   ›':mode===3?'FACE + GEAR ›':mode===4?'REELS ›':mode===5?'SHOW ›':mode===6?'LAYERS ›':mode===7?'CAREER ›':mode===8?'SHAPE ›':'ATTIRE   ›',true)){mode=(mode+1)%9;resetStudio();preview=0;c.preview=0}
   if(box(x+width*.44,y,width*.18,38,'☰',jump))jump=!jump
   if(box(x+width*.63,y,width*.37,38,'DONE')){c.editing=false;jump=false}
   if(jump){const tabs=['Attire','Moves','Body','Face + gear','Reels','Show','Layers','Career','Shape'];for(let j=0;j<tabs.length;j++){if(box(x+j%2*width*.5,y+42+43*Math.floor(j/2),width*.49,40,tabs[j],mode===j)){mode=j;jump=false;c.preview=0;c.duet=false;resetStudio()}}}
   else
   if(mode===1)studio(box,c,id,x,y,width)
   else if(mode===3){
    const kit=c.detailKit
    for(let j=0;j<4;j++){
     const a=id*4+j,v=kit[a],max=j%2?12:6,ty=y+43+j*43
     if(box(x,ty,42,40,'‹'))kit[a]=(v+max-1)%max
     if(box(x+44,ty,width-88,40,j%2?'COLOR '+v:j===2?gearNames[v]:['Bare','Wing','Talons','Flash','Rain','Sunwheel'][v],false,j%2&&v?swatch[v]:'')||box(x+width-42,ty,42,40,'›'))kit[a]=(v+1)%max
    }
    if(box(x,y+215,width,40,'TURN'))turnBack=!turnBack
   }
   else if(mode===8){
    for(let i=0;i<4;i++){const j=id*4+i,v=c.buildShape[j],ty=y+42+i*43
     if(box(x,ty,42,40,'−'))c.buildShape[j]=Math.max(-10,v-1)
     box(x+44,ty,width-88,40,['Skull','Neck width','Upper limb','Lower limb'][i]+' '+(100+v)+'%')
     if(box(x+width-42,ty,42,40,'+'))c.buildShape[j]=Math.min(10,v+1)
    }
    if(box(x,y+214,width,40,'RESET'))for(let i=0;i<4;i++)c.buildShape[id*4+i]=0
   }
   else if(mode===7&&b.pilot?.evolution){
    const report=getFighterCard(b.pilot.evolution,id)
    box(x,y+42,width,40,report.id+'    '+report.record.wins+' W / '+report.record.losses+' L',true)
    if(box(x,y+85,width,40,inspect?'LEARNED  ›':'PLANE '+report.plane+'   /   '+report.unlockedMoves.length+' MOVES  ›'))inspect=!inspect
    const learned=inspect?getLearnedContent().combos:[]
    for(let r=0;r<2;r++){const m=report.surfacing[r];box(x,y+128+r*42,width,39,inspect?learned[learned.length-1-r]?.name||'—':m?m.name+'   '+Math.round(100*m.amplitude)+'%':'—')}
    if(rival===id)rival=(rival+1)%6
    if(box(x,y+212,width,41,roster[rival]+' / '+getStorylineBeat(id,rival).replaceAll('_',' ')+' ›'))rival=(rival+1)%6
   }
   else if(mode===6)layers(box,c,id,x,y,width)
   else if(mode===5){
    for(let j=0;j<2;j++){
     const slot=id*60+56+j,ix=c.edits[slot],r=y+42+85*j
     if(box(x,r,width,39,(j?'VICTORY':'ENTRANCE')+'   /   '+(ix?title(ix):'DEFAULT'))){c.edits[slot]=0;c.preview=0}
     for(let k=0;k<4;k++)if(box(x+k*width/4,r+41,width/4-2,41,['−20','‹','›','+20'][k])){c.edits[slot]=menus[0][(Math.max(-1,menus[0].indexOf(ix))+menus[0].length+[-20,-1,1,20][k])%menus[0].length];c.preview=c.edits[slot]}
    }
    if(box(x,y+213,width,42,'WALK OUT',true)){c.editing=false;c.options=false;c.parade=6}
   }
   else if(mode===4)editor(box,c,id,x,y,width)
   else if(mode===2)forge(box,c,id,x,y,width)
   else{
   if(box(x,y+42,44,44,'‹'))pick=row[(row.indexOf(pick)+row.length-1)%row.length]
   if(box(x+width-44,y+42,44,44,'›'))pick=row[(row.indexOf(pick)+1)%row.length]
   if(box(x+46,y+42,width-92,44,names[pick]))pick=row[(row.indexOf(pick)+1)%row.length]
   const val=c.suit[base+pick],marked=pick===5
   for(let i=0;i<12;i++){
    const columns=marked?2:4,W=(width+3)/columns
    if(marked&&i>=6)break
    if(box(x+i%columns*W,y+90+Math.floor(i/columns)*40,W-3,37,marked?logos[i]:!i?'ORIG':val===i?'●':'',val===i,marked?'':swatch[i]))c.suit[base+pick]=i
   }
   if(box(x,y+213,unit,42,'RESET'))for(let i=0;i<7;i++)c.suit[base+i]=0
   if(box(x+unit+6,y+213,unit,42,'TURN'))turnBack=!turnBack
   }
  }
 }
 for(;n<tiles.length;n++)tiles[n].style='display:none'
 if(!c.editing||mode!==1)c.duet=false
 if(!c.editing){jump=false;resetStudio();turnBack=false;preview=0;c.preview=0;mode=0}
}
export let turnBack=false

// Recipes are saved with the player, expanded only for the selected fighter.
let card=0
function forge(box,c,id,x,y,w){
 const list=c.archive,span=70,count=Math.floor(list.length/span),k=id*7
 card=Math.max(0,Math.min(count-1,card))
 if(box(x,y+42,42,40,'‹')&&count)card=(card+count-1)%count
 if(box(x+w-42,y+42,42,40,'›')&&count)card=(card+1)%count
 box(x+44,y+42,w-88,40,count?'BUILD '+(card+1)+' / '+count:'NO SAVES')
 for(let i=0;i<2;i++){
  const q=id*2+i,v=c.form[q],top=y+86+i*42
  if(box(x,top,42,40,'–'))c.form[q]=Math.max(-10,v-1)
  box(x+44,top,w-88,40,(i?'STATURE ':'BUILD ')+(100+v)+'%')
  if(box(x+w-42,top,42,40,'+'))c.form[q]=Math.min(10,v+1)
 }
 if(box(x,y+171,w*.49,39,'SAVE NEW')){
  const ids=Array.from(c.savedCast);while(ids.length<count)ids.push(0);ids[count]=c.castId;c.savedCast=ids;const a=[id,c.form[id*2]+10,c.form[id*2+1]+10];for(let i=0;i<7;i++)a.push(c.suit[k+i]);for(let i=0;i<60;i++)a.push(c.edits[id*60+i]);const minds=Array.from(c.brainBook);while(minds.length<count*18)minds.push(0);c.brainBook=[...minds,...Array.from(c.bias).slice(id*18,id*18+18)];const dims=Array.from(c.shapeBook);while(dims.length<count*4)dims.push(0);c.shapeBook=[...dims,...Array.from(c.buildShape).slice(id*4,id*4+4)];let decks=Array.from(c.cardBook);decks.push(count,c.templates[id],c.manual[id],0,0,0,0,0,0,0);for(let i=0;i<c.cards.length;i+=9)if(Math.floor(c.cards[i]/906)===id)decks.push(count,...Array.from(c.cards).slice(i,i+9));c.cardBook=decks;let book=Array.from(c.layerBook);for(let i=0;i<c.layers.length;i+=2)if(c.layers[i]===id)book.push(count,c.layers[i+1]);c.layerBook=book;c.kitSave=[...c.kitSave,...Array.from(c.detailKit).slice(id*4,id*4+4)];c.archive=[...list,...a];card=count
 }
 if(box(x+w*.51,y+171,w*.49,39,'EQUIP')&&count){const q=card*span,r=list[q];c.castId=c.savedCast[card]||0;changeLocker(c);for(let i=0;i<18;i++)c.bias[18*r+i]=c.brainBook[18*card+i]||0;for(let j=0;j<4;j++)c.detailKit[4*r+j]=c.kitSave[card*4+j]||0;for(let j=0;j<4;j++)c.buildShape[r*4+j]=c.shapeBook[card*4+j]||0;const allCards=Array.from(c.cards),saved=Array.from(c.cardBook),rebuild=[];let found=false;for(let i=0;i<saved.length;i+=10)if(saved[i]===card){if(!found){c.templates[r]=saved[i+1];c.manual[r]=saved[i+2];found=true}else rebuild.push(...saved.slice(i+1,i+10))}if(found)c.cards=[...allCards.filter((_,j)=>Math.floor(allCards[j-j%9]/906)!==r),...rebuild];let stack=others(c,r);for(let i=0;i<c.layerBook.length;i+=2)if(c.layerBook[i]===card)stack.push(r,c.layerBook[i+1]);c.layers=stack;c.pick=r+1;c.form[2*r]=list[q+1]-10;c.form[2*r+1]=list[q+2]-10;for(let i=0;i<7;i++)c.suit[r*7+i]=list[q+3+i];for(let i=0;i<60;i++)c.edits[r*60+i]=list[q+10+i]}
 if(box(x,y+214,w*.49,41,'CLEAR LOOK')){for(let j=0;j<4;j++)c.buildShape[id*4+j]=0;c.layers=others(c,id);for(let j=0;j<4;j++)c.detailKit[4*id+j]=0;c.form[id*2]=c.form[id*2+1]=0;for(let i=0;i<7;i++)c.suit[k+i]=0}
 if(box(x+w*.51,y+214,w*.49,41,'TURN'))turnBack=!turnBack
}
function others(c,id){let a=[];for(let i=0;i<c.layers.length;i+=2)if(c.layers[i]!==id)a.push(c.layers[i],c.layers[i+1]);return a}
let sheet=0,layerIndex=0
let decal=[1,6,2,2,2]
function layers(box,c,id,x,y,w){
 let arr=Array.from(c.layers),at=-1,n=0
 for(let i=0;i<arr.length;i+=2)if(arr[i]===id){n++;at=i}
 const entries=[];for(let j=0;j<arr.length;j+=2)if(arr[j]===id)entries.push(arr[j+1])
 if(sheet&&n){layerIndex=Math.max(0,Math.min(n-1,layerIndex));const value=entries[layerIndex];const put=()=>{const list=others(c,id);for(const mark of entries)list.push(id,mark);c.layers=list}
  if(box(x,y+43,42,40,'‹'))layerIndex=(layerIndex+n-1)%n
  if(box(x+w-42,y+43,42,40,'›'))layerIndex=(layerIndex+1)%n
  box(x+43,y+43,w-86,40,'LAYER '+(layerIndex+1)+' / '+n)
  if(box(x,y+86,w*.49,40,'RAISE')&&layerIndex<n-1){entries.splice(layerIndex,1);entries.splice(++layerIndex,0,value);put()}
  if(box(x+w*.51,y+86,w*.49,40,'LOWER')&&layerIndex){entries.splice(layerIndex,1);entries.splice(--layerIndex,0,value);put()}
  if(box(x,y+129,w*.49,40,'COPY')){entries.splice(layerIndex,0,value);put()}
  if(box(x+w*.51,y+129,w*.49,40,'REMOVE')){entries.splice(layerIndex,1);put()}
  if(box(x,y+172,w,40,'SAMPLE '+logos[value%8])){decal=[value%8,Math.floor(value/8)%12,Math.floor(value/96)%5,Math.floor(value/480)%5,Math.floor(value/2400)%4];sheet=0}
  if(box(x,y+215,w*.62,40,['ALL','TRUNKS','SHIRT','WRISTS','BOOTS','MASK'][Math.floor(value/9600)]+' ›')){entries[layerIndex]=(value+9600)%57600;put()}if(box(x+w*.64,y+215,w*.36,40,'BACK'))sheet=0;return
 }
 for(let j=0;j<5;j++){
  const v=decal[j],limit=[5,12,5,5,4][j],base=j?0:1,top=y+42+j*35
  if(box(x,top,42,33,'‹'))decal[j]=(v-base+limit-1)%limit+base
  box(x+44,top,w-88,33,[logos[v],'INK '+v,'ACROSS '+(v-2),'DOWN '+(v-2),'SHRINK '+v][j])
  if(box(x+w-42,top,42,33,'›'))decal[j]=(v-base+1)%limit+base
 }
 if(box(x+w*.31,y+218,w*.31,38,'STACK')&&n){sheet=1;layerIndex=n-1}
 if(box(x,y+218,w*.30,38,'UNDO')&&at>=0){arr.splice(at,2);c.layers=arr}
 if(box(x+w*.63,y+218,w*.37,38,'ADD · '+n,true)){const [a,b,d,e,f]=decal;c.layers=[...arr,id,a+8*b+96*d+480*e+2400*f]}
}
