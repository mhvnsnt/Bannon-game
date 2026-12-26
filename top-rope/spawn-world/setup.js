// The first corner books the card. Only the shared bout confirms a selection.
const modes=['NORMAL','NO DQ','FALLS COUNT ANYWHERE','COUNT-OUT ONLY','STEEL CAGE','LADDER','IRON CELL']
const terms=['Ring pins & submissions  /  10 out  /  Weapons = DQ','Ring pins & submissions  /  10 out  /  No DQ','Pin or submit anywhere  /  No count-out','Win only by keeping a rival outside for 10','Scale wall then Escape   /   Pin or submit','Climb ladder then Reach   /   Belt only','Scale wall for roof   /   Pin or submit, no breaks']
const ropes=['ROPES','OPEN','TUBES','BROKEN','BARBED','FLAME','BLAST','SNAPPED','SNAPPED','SNAPPED','SNAPPED']
const sides=['NORTH','SOUTH','WEST','EAST']
const gold='#ffda83',ice='#80f3ed',paper='#f9f6ec',muted='#acc1d3'
const boxes=[]
let expanded=false, shown=false, round=-1, stamp=''
function hide(from){for(let i=from;i<boxes.length;i++)boxes[i].style='display:none'}
function draw(x,y,w,h,small,b,edit,locked){
 let n=0
 function tile(l,t,width,height,text,css,button=false){
  let item=boxes[n]
  if(!item){item=button?spawn({press:{},style:'',text:''}):spawn({style:'',text:''});boxes.push(item)}
  n++
  item.text=text
  item.style=`position:absolute;left:${x+l}px;top:${y+t}px;width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;white-space:nowrap;font:900 ${small?12:14}px Arial,sans-serif;color:${paper};${button?'cursor:pointer;&:hover{border-color:#ffda83;}&:active{background:#87632a;}':'pointer-events:none;'}${css}`
 }
 const mode=b.stip?3+b.stip:b.mode??1
 const tabW=Math.min(w,(small?145:176)+modes[mode].length*(small?8:10))
 tile((w-tabW)/2,0,tabW,h,`RULES   /   ${modes[mode]}   ${expanded?'−':'+'}`,`color:${gold};font-style:italic;letter-spacing:.6px;background:linear-gradient(113deg,#392e1e,#091522 45%);border:1px solid #947440;border-left:4px solid #ffcd62;box-shadow:0 3px 7px #020a1399;`,true)
 if(!expanded){
  
  hide(n);return
 }
 const r=small?48:56,top=h+4,sideY=top+r+47,boardY=sideY+r+7
 tile(0,top,w,r*3+65,'','background:linear-gradient(145deg,#122434,#050e19 67%);border:1px solid #856936;box-shadow:0 6px 16px #010813bb;')
 function button(l,t,width,highlight){
  tile(l,t,width,r,'',`background:${highlight?'#263737':'#192c3e'};border:1px solid ${highlight?'#66d5cc':'#40556a'};border-radius:4px;${edit?'':'cursor:default;'}`,true)
 }
 // Buttons occupy stable indices 2–8, even in the read-only card.
 button(8,top+8,w-16,false)
 const q=(w-31)/4,p=(w-21)/2,values=[b.north,b.south,b.west,b.east]
 for(let i=0;i<4;i++)button(8+i*(q+5),sideY,q,!!values[i])
 button(8,boardY,p,b.wire);button(13+p,boardY,p,b.spiked)
 tile(8,top+r+11,p,32,'BREAKS  '+(b.freeRopes?'OFF':'ON'),'background:#254055;color:#80f3ed;border-radius:3px;',true)
 tile(13+p,top+r+11,p,32,'COUNT  '+(b.longCount?20:10),'background:#254055;color:#80f3ed;border-radius:3px;',true)
 tile(8,top+8,w-16,r-20,modes[mode]+(edit?'   ›':''),`color:${gold};font-size:${small?15:18}px;font-style:italic;letter-spacing:1px;`)
 tile(8,top+r-16,w-16,21,terms[mode].replace("10",b.longCount?"20":"10"),`font-size:${w<330?11:12}px;font-weight:600;`)
 for(let i=0;i<4;i++){
  const l=8+i*(q+5)
  tile(l,sideY+3,q,r/2-2,sides[i],`font-size:11px;letter-spacing:.8px;color:${muted};`)
  tile(l,sideY+r/2-4,q,r/2+1,ropes[values[i]||0],`color:${values[i]?ice:paper};`)
 }
 for(let i=0;i<2;i++){
  const on=i?b.spiked:b.wire
  tile(8+i*(p+5),boardY,p,r,(i?'SPIKED':'BARBED WIRE')+(on?'   ON':'   OFF'),`color:${on?ice:muted};font-size:${w<330?11:13}px;`)
 }
 hide(n)
}
export function setup(dt,f,owner){
 const b=owner?.bout, mine=f?.bout
 let locked=false,win=false
 if(mine&&mine.active&&!mine.ready&&b){
  for(const t of having('bout'))if(t.bout.active){if(t.bout.ready)locked=true;if(t.bout.winner)win=true}
 }
 if(!mine||!mine.pilot?.corner.options||mine.pilot?.corner.casting||mine.pilot?.corner.editing||mine.pilot?.corner.clean||!mine.active||mine.ready||!b||!b.active||win){
  if(shown){hide(0);shown=false;expanded=false;stamp=''}
  return
 }
 const edit=f===owner&&!locked
 if(round!==b.round){expanded=false;round=b.round}
 else if(shown){
  if(boxes[0].press.pressed)expanded=!expanded
  else if(expanded&&edit){
   const c=mine.pilot?.corner
   if(c)for(let i=1;i<=9;i++)if(boxes[i+1].press.pressed){c.config=i;c.vote++;break}
  }
 }
 const [sx,sy,sw,sh]=canvas.safeArea,small=pointer.touch||sh<550||sw<650
 const [gx,gy,gw,gh]=menuCell(0),w=2*gw+6,h=expanded?Math.max(32,Math.min(gh,sh-275)):gh
 const x=Math.round(sx+(sw-w)/2),y=expanded?sy+Math.max(0,Math.min(gy-sy-h-5,sh-h-(small?219:243))):gy-h-5
 const next=[expanded,edit,locked,x,y,w,h,b.mode,b.stip,b.north,b.south,b.west,b.east,b.wire,b.spiked,b.freeRopes,b.longCount].join(':')
 if(stamp!==next){draw(x,y,w,h,small,b,edit,locked);stamp=next}
 shown=true
}

// One safe-area grid for all pre-bell entry points.
export function menuCell(i){
 const [l,t,w,h]=canvas.safeArea,W=Math.min(348,w-16),r=Math.min(54,(h-66)/4),x=l+(w-W)/2,y=t+55+Math.max(0,(h-60-r*4)/2)
 return [x+i%2*(W+6)/2,y+(1+Math.floor(i/2))*r,(W-6)/2,r-5]
}
export const rulesOpen=()=>expanded
