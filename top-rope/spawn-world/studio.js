import {sources,deck,cue82} from './cae82.js'
import {source82,rows82} from './bank82.js'
let group82=0,clip82=0
const sets82=[...sources.keys()]
import {ranked75 as choices51} from './rank75.js'
import {body74,first74,pool74,links74,names74} from './bank74.js'
import {pairs49} from './pairs49.js'
import {defaults,raw,quick,model,get,entry,assign,template,styles,profiles,table,names} from './loadout.js'
import {library,catalog} from './library.js'
import {presets} from './ownerPresets.js'
const stylesAll=['All styles',...new Set(presets.flatMap(a=>a[3]))],places=['All positions',...new Set(presets.map(a=>a[2]))];let sty=0,where=0,at=0
let groupPage=0
const groups=[...new Set(model.map(a=>a[0]))]
let view=0,index=0,page=0,field=0,v=[],query='',list=[],pos=0,kind=0,profile=0
import {list61} from './names61.js'
let cursor61=0
const books=[quick.map(x=>x[0].replaceAll('_',' ')),raw,model.map(x=>x.slice(0,3).join(' / '))],starts=[358,0,467]
export function resetStudio(){page=0;query=''}
import {library62} from './names62.js'
import {aliases62,title,file57,status57,line57} from './reelIndex.js'
function search(){list=[];for(let i=1;i<=(kind?library.length:names.length);i++){
 const a=kind?null:entry(i)
 if(!query||String(i)===query||(kind?file57(i)+' '+title(i)+' '+status57(i)+' '+aliases62(i):a[0]+' '+(names74[a[1]]||'')+' '+(library62[a[1]]||[]).join(' ')).toUpperCase().includes(query)||(!kind&&i<15000&&String(a[1])===query))list.push(i)
}pos=Math.max(0,list.indexOf(Number(query)))}
export function studio(box,c,id,x,y,w){
 c.duet=false
 if(page!==82)cue82(-1,time.now)
 if(page===1&&v[1]){c.preview=v[1];c.previewPath=v[5];c.previewB=v[7]||catalog[library[v[1]-1]]?.[6]||0;c.duet=!!c.previewB;c.ratePreview=v[2];c.trimPreview[0]=v[3];c.trimPreview[1]=v[4]}
 const arr=books[view],slot=starts[view]+index,now=get(c,id,slot)||template(c,id,slot)
 const btn=(row,j,n,t,on=false)=>box(x+j*w/n,y+42+43*row,w/n-2,40,t,on)
 function spin(row,text,fn){if(box(x,y+42+43*row,41,40,'‹'))fn(-1);if(box(x+43,y+42+43*row,w-86,40,text.slice(0,37)))fn(1);if(box(x+w-41,y+42+43*row,41,40,'›'))fn(1)}
 if(!page){
 spin(0,['PLAY · 109','SOURCE · 358','ROSTER · 439'][view],d=>{view=(view+3+d)%3;index=0})
 spin(1,'#'+(index+1)+' unknown',d=>index=(index+arr.length+d)%arr.length)
 if(btn(2,0,3,'−10'))index=(index+arr.length-10)%arr.length
 if(btn(2,1,3,'GROUP')){if(view===2){page=6;groupPage=0;return}let g=i=>arr[i].split(view===0?' ':' / ')[0],a=g(index);do{index=(index+1)%arr.length}while(g(index)===a&&index)}
 if(btn(2,2,3,'+10'))index=(index+10)%arr.length
 if(slot>=888){const ai=id*18+slot-888;spin(3,'CPU '+((c.bias[ai]||51)-1)+'%',d=>c.bias[ai]=Math.max(1,Math.min(101,(c.bias[ai]||51)+d*5)));if(btn(4,0,2,'DEFAULT'))c.bias[ai]=0;if(btn(4,1,2,'CLIP')){page=1;v=now||[0,0,100,0,100,0,50,0];field=0}return}
 if(btn(3,1,2,'CaeAdvanced')){page=82;c.preview=0;c.previewB=0}
 if(btn(3,0,2,now?'EDIT · '+(now[0]?entry(now[0])[0]:title(now[1])).slice(0,25):'BUILD MOVE   ›',true)){page=1;v=now||[0,0,100,0,100,0,50,0];field=0;c.preview=v[1]}
 if(btn(4,0,2,'TEMPLATES')){profile=Math.max(0,c.templates[id]-1);page=4}
 if(btn(4,1,2,'RESET SLOT')){assign(c,id,slot,null);if((c.manual[id]-1)%906===slot)c.manual[id]=0}
 }else if(page===4){
 spin(0,profile<676?'SOURCE':'ROSTER',()=>profile=profile<676?676:0)
 spin(1,profile<676?'#'+profiles[profile][0]+' · '+profiles[profile][1]+' moves':'#'+(profile-675)+' unknown',d=>profile=(profile+d+1365)%1365)
 if(btn(2,0,2,'−25'))profile=(profile+1340)%1365
 if(btn(2,1,2,'+25'))profile=(profile+25)%1365
 if(btn(3,0,2,'CLEAR')){c.templates[id]=0;page=0}
 if(btn(3,1,2,'APPLY',true)){c.templates[id]=profile+1;page=0}
 if(btn(4,0,2,'BACK'))page=0
 if(btn(4,1,2,'HOME SET'))profile=676+defaults[id]
 }else if(page===82){
 spin(0,sets82[group82],d=>{group82=(group82+d+sets82.length)%sets82.length;clip82=0})
 const ids=sources.get(sets82[group82]);spin(1,'Clip '+(clip82+1)+' / '+ids.length,d=>clip82=(clip82+d+ids.length)%ids.length)
 const r=ids[clip82],m=source82[r];cue82(r,time.now)
 if(btn(2,0,1,rows82[r][0]+'.json',true))cue82(-1,time.now)
 btn(3,0,1,(m[2]>1?'Body':m[4]?'Dock':'Static dock')+' · unknown · '+Math.max(0,deck.frame+1)+'/'+m[1])
 if(btn(4,0,2,'BACK')){page=0;cue82(-1,time.now)}
 if(btn(4,1,2,'REPLAY'))cue82(-1,time.now)
 }else if(page===1){
 if(btn(0,1,3,'MOVE LIST'))page=61
 if(btn(0,2,3,'OWNER 195'))page=5
 if(btn(0,0,3,v[0]?'MOVE '+v[0]:'ALL MOVES')){kind=0;query='';search();page=2}
 for(let j=0;j<2;j++){const i=j?7:1;if(btn(1,j,2,v[i]?line57(v[i]):(j?'B ':'A ')+'AUTO')){kind=i;query='';search();pos=Math.max(0,v[i]-1);page=2}}
 const solo=choices51[v[0]];const takes=solo|| (v[0]&&v[0]<15000?pairs49[entry(v[0])[1]]:null)
 const multi=takes?.length>1
 if(!multi&&field===5)field=0
 if(field===5){const at=takes.indexOf(v[1]);spin(2,(at===0?'AUTO ':'')+title(v[1])+' '+(at+1)+'/'+takes.length,d=>{v[1]=takes[at<0?(d<0?takes.length-1:0):(at+d+takes.length)%takes.length];v[7]=0;c.preview=v[1];c.previewB=0;c.duet=false})}
 else {const k=[2,3,4,6,5][field]
 spin(2,['Tempo %','In %','Out %','Contact %','Path'][field]+' · '+v[k],d=>{v[k]=Math.max([60,0,v[3]+5,15,0][field],Math.min([160,v[4]-5,100,85,13][field],v[k]+d*(k===5?1:5)))})
 }
 if(btn(3,0,2,field===4&&multi?'CHOOSE CLIP':'NEXT FIELD'))field=(field+1)%(multi?6:5)
 if(btn(3,1,2,'CANCEL')){c.preview=0;page=0}
 if(btn(4,0,2,v[1]?'SAVE':'PICK A',true)&&v[1]){assign(c,id,slot,v);page=0;c.preview=0}
 if(btn(4,1,2,'SAVE + ✧')&&v[1]){assign(c,id,slot,v);c.manual[id]=slot+1;page=0;c.preview=0}
 }else if(page===61){
 const [name,m]=list61[cursor61];spin(0,'#'+(cursor61+1)+' / '+list61.length,d=>cursor61=(cursor61+d+list61.length)%list61.length)
 btn(1,0,1,name,true)
 for(let j=0;j<4;j++)if(btn(2,j,4,['−100','−10','+10','+100'][j]))cursor61=(cursor61+list61.length+[-100,-10,10,100][j])%list61.length
 if(btn(3,0,1,m?'MOTION '+m:'—')&&m){kind=0;query=String(m);search();list=list.filter(i=>i<15000&&entry(i)[1]===m);page=2}
 if(btn(4,0,1,'BACK'))page=1
 }else if(page===6){
 for(let j=0;j<8;j++){const g=groups[groupPage*8+j];if(g&&btn(Math.floor(j/2),j%2,2,'Group '+(groupPage*8+j+1))){index=model.findIndex(a=>a[0]===g);page=0}}
 if(btn(4,0,3,'‹'))groupPage=(groupPage+3)%4
 if(btn(4,1,3,'BACK'))page=0
 if(btn(4,2,3,'›'))groupPage=(groupPage+1)%4
 }else if(page===5){
 const pool=presets.filter(a=>(!sty||a[3].includes(stylesAll[sty]))&&(!where||a[2]===places[where]));at=at%Math.max(1,pool.length);const p=pool[at]
 spin(0,sty?'Filter '+sty+' unknown':'All',d=>{sty=(sty+d+stylesAll.length)%stylesAll.length;at=0})
 spin(1,where?'Filter '+where+' unknown':'All',d=>{where=(where+d+places.length)%places.length;at=0})
 spin(2,p?'#'+(at+1)+' unknown':'No match',d=>at=(at+d+pool.length)%Math.max(1,pool.length))
 if(btn(3,0,1,p?p[4]?'PREVIEW '+title(p[4]):'CHOOSE A':'CLEAR FILTERS')){if(p)c.preview=p[4];else sty=where=0}
 if(btn(4,0,2,'BACK'))page=1
 if(btn(4,1,2,'USE',true)&&p){v[0]=16000+presets.indexOf(p);v[1]=p[4];v[5]=p[5];v[7]=0;page=1;c.preview=p[4]}
 }else if(page===2){
 const i=list[pos],r=entry(i),n=kind?title(i):r[0],denied=kind?!body74(i):r[1]===65535||links74[i]&&!r[2]&&!choices51[i]
 const badge=(kind?pool74[i-first74]?.[7]:r[1])===65535?'65535 · NO BIND':'NO BODY TRACK'
 if(btn(0,0,1,'SEARCH   '+(query||'⌕')+'  /  '+list.length)){page=3}
 const step=d=>{pos=(pos+d+list.length*101)%Math.max(1,list.length);c.preview=kind?(body74(list[pos])?list[pos]||0:0):entry(list[pos])[2]||choices51[list[pos]]?.[0]||0;c.previewB=catalog[library[c.preview-1]]?.[6]||0;c.duet=!!c.previewB}
 if(kind&&i){if(btn(1,0,1,line57(i),true))step(0)}else if(i){
 const caption=/^(unknown|TBD)( · motion |$)/.test(n)&&r[2]?file57(r[2])+'\n'+n:n
 if(box(x,y+85,41,40,'‹'))step(-1)
 if(box(x+43,y+85,w-86,40,caption,true))step(0)
 if(box(x+w-41,y+85,41,40,'›'))step(1)
 }else btn(1,0,1,'No results')
 if(kind){for(let j=0;j<5;j++)if(btn(2,j,5,['−100','‹','#'+i,'›','+100'][j]))step([-100,-1,0,1,100][j])}else{if(btn(2,0,3,'−100'))step(-100);if(btn(2,1,3,'+10'))step(10);if(btn(2,2,3,'+100'))step(100)}
 if(btn(3,0,1,!i?'—':denied?'UNAVAILABLE':!kind&&choices51[i]&&!r[2]?'CHOOSE CLIP · '+choices51[i].length:kind?'PREVIEW · '+title(i):(['UNLINKED','SUBSTITUTE','unknown','ID MATCH'][r[3]]||'CHECK LINK')+' · '+r[2]))step(0)
 if(btn(4,0,2,kind===7?'AUTO':'BACK')){if(kind===7)v[7]=0;page=1}
 if(btn(4,1,2,denied?badge:'USE',!denied)&&i&&!denied){if(kind)v[kind]=i;else{v[0]=i;v[1]=r[2]||choices51[i]?.[0]||0;v[7]=0;field=choices51[i]?.length>1?5:0}c.preview=v[1];page=1}
 }else{
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
 for(let j=0;j<36;j++)if(btn(Math.floor(j/9),j%9,9,chars[j]))query+=chars[j]
 if(btn(4,0,3,'⌫'))query=query.slice(0,-1)
 if(btn(4,1,3,'SPACE'))query+=' '
 if(btn(4,2,3,query.slice(-6)||'GO',true)){search();page=2}
 }
}
