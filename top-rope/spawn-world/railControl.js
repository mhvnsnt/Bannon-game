import {edge,dist} from './rules.js'
let tile
export function railControl(f,c){
 const b=f?.bout
 if(!b?.stip||!b.ready||b.out||b.winner||b.action&&!b.ascend||b.outside){if(tile)tile.style='display:none';return false}
 const lad=b.stip===2
 let label=b.roof?'DESCEND':lad?'CLIMB':'SCALE',ok=edge(f.at)>3.54
 if(b.ascend){ok=true;label=b.ascent<1?'CLIMBING':b.ascent>1?'PULLING':lad?'REACH':'ESCAPE'}
 else {
  if(lad){let found=false;ok=false
   for(const o of having('loot','at'))if(o.loot.kind===4&&o.loot.mode===2&&!o.loot.outside&&Math.hypot(o.at.x,o.at.z)<1.6){found=true;if(dist(o,f)<1.65)ok=true}
   if(!found){label='RESET';ok=true}
  }
  if(!ok)label=lad?'TO BELT':'TO WALL'
  for(const o of having('bout','at'))if(o!==f&&o.bout.ascend&&o.bout.roof===b.roof&&dist(o,f)<2.18){label='PULL OFF';ok=true}
 }
 if(!tile)tile=spawn({style:'',text:'',press:{}})
 const [x,y,w,h]=canvas.safeArea,size=Math.round(Math.max(48,Math.min(73,(h-104)/3,w*.116)))
 const percent=Math.floor(b.ascent*100)%100
 tile.text=label
 tile.style=`position:absolute;right:${canvas.width-x-w+(pointer.touch?2*size+28:30)}px;bottom:${canvas.height-y-h+(pointer.touch?size+18:126)}px;width:${pointer.touch?76:116}px;height:48px;display:flex;align-items:center;justify-content:center;border:2px solid #edc66b;border-radius:10px;font:900 12px Arial;color:${ok?'#feefa5':'#b1bfd0'};background:linear-gradient(90deg,#ac6823 ${b.ascend?percent:0}%,#081520ee 0);&:active{background:#815516;}`
 if(!pointer.touch||c.clean)tile.style='display:none'
 return ok&&(tile.press.pressed||c.steelKey.pressed)
}
