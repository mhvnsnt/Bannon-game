import {looks67,fit67} from "./route67.js"
import {originals} from "./originals.js"
import {cast} from './cast.js'
const list=[],grounds=['TOP ROPE','UNDERGROUND','SCRAPYARD','ARCHIVE']
let page=0,filter=0,pick=0
export function draft(c,live){let n=0;const [sx,sy,W,H]=canvas.safeArea,w=Math.min(660,W-6),h=Math.min(410,H-65),l=sx+(W-w)/2,y=sy+58+(H-h-58)/2
 function box(x,t,a,b,text,on=false,bg=false){let k=list[n];if(!k){k=spawn({press:{},text:'',style:''});list.push(k)}n++;k.text=text;k.style=`position:absolute;z-index:${110+n};left:${l+x*w}px;top:${y+t*h}px;width:${w*a-2}px;height:${h*b-2}px;background:${bg?'#071422':on?'#efc167':'#173044'};color:${on?'#151921':'#f1f4eb'};font:800 ${w<480?10:13}px Arial;display:flex;align-items:center;justify-content:center;text-align:center;padding:3px;overflow:hidden;border-radius:4px;cursor:pointer;`;return k.press.pressed}
 if(live||!c.options||c.clean||c.editing)c.casting=false
 if(c.casting){box(-l/w,(sy+56-y)/h,canvas.width/w,(H-54)/h,'',false,true);box(0,0,1,1,'',false,true);for(let i=0;i<4;i++)if(box(.01+.218*i,.015,.215,.115,grounds[i],c.venue===i))c.venue=i
 if(box(.89,.015,.1,.115,'×'))c.casting=false
 for(let i=0;i<7;i++)if(box(.01+i*.141,.14,.14,.106,['ALL 844','BOOK','NON-BOOK','NUMBERED','NO NUMBER','CANON','ORIGINALS'][i],filter===i)){filter=i;page=0;pick=i===6?1325:i===5?844:0}
 const group=cast.map((r,i)=>i).filter(i=>filter===6?i>=1325:filter===5?i>=844&&i<1325:i<844&&(!filter||[false,!!cast[i][2],!cast[i][2],!!cast[i][1],!cast[i][1]][filter]));const pages=Math.ceil(group.length/10)
 for(let j=0;j<10;j++){let i=group[page*10+j];if(box(.01+.28*(j%2),.26+Math.floor(j/2)*.115,.278,.11,cast[i]?(cast[i][13]?'◇ ':'')+cast[i][0]:'',pick===i)&&i!==undefined)pick=i}
 const r=cast[pick];box(.58,.26,.41,.15,(pick>=844?'#'+r[1]+(r[2]?' BOOK  ':'  '):'')+r[0]+'  /  '+(fit67[looks67[pick+1]||originals[pick-1325]?.[1][c.wear32[pick-1325]||0]]?.[1]||r[7])+' m',true);box(.58,.42,.41,.13,'HP '+r[3]+'   STR '+r[4]+'   SPD '+r[5]+'   POISE '+r[6]);if(pick>=1325){let j=pick-1325,a=originals[j][1];if(box(.58,.56,.41,.26,'ATTIRE '+(c.wear32[j]+1)+' / '+a.length+'   ›'))c.wear32[j]=(c.wear32[j]+1)%Math.max(1,a.length)}else box(.58,.56,.41,.26,(c.recordByCast[pick*2+2]||0)+' W  '+(c.recordByCast[pick*2+3]||0)+' L');if(box(.58,.84,.41,.14,'WRESTLE',true)){c.castId=pick+1;c.pick=r[9]+1;c.casting=c.options=false}
 if(box(.01,.84,.13,.14,'‹'))page=(page+pages-1)%pages;if(box(.15,.84,.26,.14,(page+1)+' / '+pages+'  +10'))page=(page+10)%pages;if(box(.42,.84,.14,.14,'›'))page=(page+1)%pages
 }
 for(;n<list.length;n++)list[n].style='display:none'
}
