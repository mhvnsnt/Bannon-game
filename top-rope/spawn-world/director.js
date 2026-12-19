import {registerSynthesizedMove} from './evolution.js'
import {clamp,corner} from './rules.js'
import {closure} from './reach.js'
import {pads,cable,mat} from './positions.js'

// PhysicsCollider / SpatialEnvironment. Positions here are proxy feet, in metres.
export const ring={centerX:0,centerZ:0,halfWidth:4.5,halfDepth:4.5,floorY:1.1,ropeHeight:1}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const inGrappleRange=(a,b,range=1.4)=>distance(a,b)<=range
export const validateHitClaim=(a,b,reach)=>distance(a,b)<=reach*1.15
function inset(p,r){return Math.min(r.halfWidth-Math.abs(p.x-r.centerX),r.halfDepth-Math.abs(p.z-r.centerZ))}
export const isInRing=(p,r=ring)=>inset(p,r)>=0&&p.y>=r.floorY-.05
export const isNearRopes=(p,r=ring,margin=.4)=>inset(p,r)<=margin
export const distanceToNearestRope=(p,r=ring)=>Math.max(0,inset(p,r))
export function classifyZone(p,r=ring,apron=false){
 // Owner's numeric apron test followed an unconditional outside return. Use the actual apron latch first.
 if(apron)return 'apron'
 const x=r.halfWidth-Math.abs(p.x-r.centerX),z=r.halfDepth-Math.abs(p.z-r.centerZ)
 return Math.min(x,z)<0?'outside':Math.max(x,z)<.6?'turnbuckle':Math.min(x,z)<.4?'near_ropes':'center'
}

// Numeric ids are one-based in tapes and fitness tables. Actual damage and costs
// still come from the shared match sim; these are the owner's seed values.
const cats=['strike','grapple','slam','aerial','submission']
export const MOVE_PRIMITIVES=[
 ['jab',0,.1,2,5,3],['haymaker',0,.35,8,14,9],['lowKick',0,.15,4,8,5],['spinningElbow',0,.30,9,15,8],
 ['clinch',1,.20,0,2,4],['suplex',2,.30,10,18,12],['powerbomb',2,.45,16,26,18],['backSuplex',2,.35,12,20,14],
 ['submissionHold',4,.25,3,6,10],['aerialDive',3,.55,14,24,16],['forkliftCarry',1,.25,0,3,10],['craneSlam',2,.40,15,25,17]
].map(([id,c,riskiness,lo,hi,staminaCost])=>({id,c,category:cats[c],riskiness,damage:[lo,hi],staminaCost}))
const book=spawn({fightbook:{}})
// Shared in multiplayer; solo learning belongs to the returning pilot.
function ledger(){let pilot=null;for(const p of having('player','corner','fightbook'))if(p.player){if(pilot)return book.fightbook;pilot=p}return pilot?.fightbook||book.fightbook}
const tapes=[spawn({fightTape:{}}),spawn({fightTape:{}}),spawn({fightTape:{}}),spawn({fightTape:{}})]
const stamp=()=>Math.floor(Date.now()/1000)
const pair=(a,b)=>6*Math.min(a,b)+Math.max(a,b)
function decay(l,p,now){return l.rivalry[p]*Math.exp(-Math.max(0,now-l.asOf[p])/2592000)}
export function getRivalryHeat(a,b){return Math.round(1000*decay(ledger(),pair(a,b),stamp()))/1000}
export function getStorylineBeat(a,b){
 const h=getRivalryHeat(a,b)
 return !h?'first_encounter':h<1?'rekindled_rivalry':h<3?'blood_feud':'legendary_grudge'
}
function clear(t,round){
 t.round=round;t.initialized=true;t.frames=t.current=t.plan=t.last=t.style=0;t.sampled=false;t.heat=0
 for(let j=0;j<169;j++)t.pending[j]=0
 for(let j=1;j<=12;j++)t.attempts[j]=0
}
function matrix(t,x,y,id){
 const i=t.frames%600;t.frames++
 t.ts[i]=Math.round(time.now*1000);t.moveId[i]=id;t.stickX[i]=x;t.stickY[i]=y
 t.magnitude[i]=Math.round(1000*Math.min(1,Math.hypot(x,y)))/1000
}
export function getMoveSequence(slot){
 const t=tapes[slot].fightTape,seq=[]
 for(let i=Math.max(0,t.frames-600);i<t.frames;i++){
  const id=t.moveId[i%600];if(id)seq.push(MOVE_PRIMITIVES[id-1].id)
 }
 return seq
}
function ucbScore(l,i){
 const n=l.uses[i]
 if(!n)return Infinity
 return (10*l.wins[i]+.3*l.damage[i])/n+Math.sqrt(2*Math.log(l.pulls+1)/n)
}
export function suggestNextMove(pool,last=0){
 const l=ledger()
 let score=-Infinity,best=pool[0]
 for(const i of pool){
  const s=ucbScore(l,i)+.5*Math.log(1+l.transitions[last*13+i])
  if(s>score){best=i;score=s}
 }
 return best
}
function successor(l,a){
 let best=0
 for(let b=1;b<=12;b++)if(l.transitions[13*a+b]>l.transitions[13*a+best])best=b
 return best
}
function evolve(l,now){
 l.generation++
 const chains=[],counts=[0,0,0,0,0]
 let sum=0
 for(let a=1;a<=12;a++){
  counts[MOVE_PRIMITIVES[a-1].c]+=l.wins[a];sum+=l.wins[a]
  const b=successor(l,a);if(!b)continue
  const next=successor(l,b),c=next===a?0:next
  chains.push({key:a*169+b*13+c,w:l.transitions[13*a+b]+l.transitions[13*b+c]})
 }
 chains.sort((x,y)=>y.w-x.w)
 for(const {key,w} of chains.slice(0,2)){
  if(w<3||l.combos>=256)continue
  let known=false
  for(let j=0;j<l.combos;j++)if(l.chain[j]===key)known=true
  if(known)continue
  const i=l.combos;l.combos++;l.chain[i]=key;l.weight[i]=w;l.born[i]=l.generation;l.discovered[i]=now
 }
 if(sum&&l.styles<12){
  const i=l.styles;l.styles++;l.gen[i]=l.generation;l.found[i]=now
  for(let c=0;c<5;c++)l.distribution[5*i+c]=Math.round(counts[c]/sum*1000)/1000
 }
}
// Name and decode only for inspection, never on the HUD.
export function getLearnedContent(){
 const l=ledger(),combos=[],styles=[]
 for(let i=0;i<l.combos;i++){
  const k=l.chain[i],a=Math.floor(k/169),b=Math.floor(k/13)%13,c=k%13
  const seq=(c?[a,b,c]:[a,b]).map(v=>MOVE_PRIMITIVES[v-1]),sequence=seq.map(m=>m.id),n=sequence.join('').length
  const prefix=['Apex','Ouroboros','Structural','Warped','Kayfabe','Hollow','Gravity','Babel'][n%8]
  const suffix=['Collapse','Rupture','Cascade','Reckoning','Genome','Protocol','Verdict'][(n+seq[0].id.length)%7]
  const category=c&&seq[1].c===seq[2].c?seq[1].category:seq[0].category
  combos.push({id:'combo_'+sequence.join('_'),sequence,name:prefix+' '+suffix,category,generation:l.born[i],fitness:l.weight[i],discoveredAt:l.discovered[i]})
 }
 for(let i=0;i<l.styles;i++){
  const categoryWeights={};let top=0
  for(let j=0;j<5;j++){
   const v=l.distribution[5*i+j];categoryWeights[cats[j]]=v
   if(v>l.distribution[5*i+top])top=j
  }
  const name=['Striker','Grappler','Powerhouse','High-Flyer','Technician'][top]+' Archetype'
  styles.push({id:'style_gen'+l.gen[i],name,categoryWeights,generation:l.gen[i],discoveredAt:l.found[i]})
 }
 return {generation:l.generation,combos,styles}
}

// Record committed actions, not buffered presses, mash attempts or failed range
// checks. One grapple can produce clinch -> carry -> slam. No duplicate calls
// to recordSequence: pending holds the full-bout transition histogram, even if
// the relevant inputs have rolled off the 600-frame ring by the final bell.
function primitive(b){
 if(b.hitting)return 0
 if(b.action===1)return 1
 if(b.action===2)return b.dir===4||b.clip?4:2
 if(b.action===10)return b.blow===15?4:3
 if(b.action===15)return 9
 if(b.action===14)return 10
 if(b.action!==3)return 0
 if(!b.move)return b.crane?11:5
 if(b.release)return 12
 if(b.move===5||b.move===6)return 4
 if(b.move===8)return 5
 if(b.hold===1||b.place===1)return 8
 return b.path===2||b.path===6||b.path===11||b.move===3?6:7
}
export function observe(f){
 const b=f.bout,t=tapes[b.slot].fightTape
 if(!b.ready||!t.initialized||t.round!==b.round||!t.frames)return
 const id=primitive(b)
 if(!id){t.current=0;t.plan=0;return}
 if(id===t.current)return
 t.current=id;t.attempts[id]++;t.moveId[(t.frames-1)%600]=id
 if(t.last)t.pending[t.last*13+id]++
 t.last=id
 const l=ledger();l.pulls++;l.uses[id]++;l.lastUsed[id]=stamp()
}
export function credit(seats,from,b,n){
 const src=seats[from]?.bout
 if(!src||src===b||from===b.slot||!src.active||src.round!==b.round)return
 const t=tapes[from].fightTape
 if(t.round===b.round&&t.current&&primitive(src)===t.current)ledger().damage[t.current]+=Math.max(0,n)
}
// Call exactly on the edge into victory, not every frame of the victory lap.
export function reportFightResult(seats,w){
 const l=ledger(),now=stamp(),i=l.fights%256
 l.loser[i]=0;l.winner[i]=w.who;l.date[i]=now;l.kind[i]=4*w.stip+w.mode;l.fights++
 for(const f of seats){
  const b=f.bout;if(!b.active)continue
  if(b.pilot?.corner&&b.persona){const c=b.pilot.corner,book=Array.from(c.recordByCast),index=b.persona*2+(b.slot===w.slot?0:1);while(book.length<=index)book.push(0);book[index]++;c.recordByCast=book}
  if(b.slot!==w.slot){
   const p=pair(w.who,b.who);l.rivalry[p]=decay(l,p,now)+1;l.asOf[p]=now;l.loser[i]=l.loser[i]|(1<<b.who)
  }else{
   const t=tapes[b.slot].fightTape
   if(t.round!==w.round)continue
   for(let j=1;j<=12;j++)l.wins[j]+=t.attempts[j]
   for(let j=13;j<169;j++)if(t.pending[j])l.transitions[j]+=t.pending[j]
  }
 }
 if(l.fights%5===0){const prior=l.combos;evolve(l,now);const learned=getLearnedContent().combos
  for(let n=prior;n<learned.length;n++)for(const f of seats)if(f.bout.active&&f.bout.pilot?.evolution&&learned[n].sequence)registerSynthesizedMove(f.bout.pilot.evolution,learned[n],f.bout.who)
 }
}

// CPU policy layers on top of the existing legal-action and objective solver.
// Never steal reversals, item play, mashes, crane release or steel objectives.
function think(f,r,t,raw){
 const b=f.bout,c=r.bout,key=raw[2],h=Math.min(3,t.heat),l=ledger()
 if(b.standingOnly&&b.action===8&&b.hp<=0&&b.restCount>1&&b.restCount<8.5&&b.gas>12&&b.timer<=0){b.timer=.47;b.gas=Math.max(0,b.gas-2);return [0,0,1]}
 if(b.stuck||b.ascend||b.item||b.stip===2||b.outside!==c.outside||b.roof!==c.roof||key===6||key===17||key===11)return raw
 if(b.action===13){
  if(b.stepUp<b.height)return raw
  return [0,0,b.heat>=100&&c.action===8?5:b.height===1?8:b.who%2?4:2]
 }
 if(b.action===3&&!b.fin&&!b.move&&!b.crane&&!mat(b.place)&&!pads(b.place)&&!cable(b.place)&&b.mode!==3&&b.heat<100){
  if(!t.plan){
   const pool=b.gas<22?[4]:b.hold===1?[8,11]:[6,7,8,11]
   t.plan=suggestNextMove(pool,t.last)
   b.next=t.plan===11?2:t.plan===4?4:1
  }
  if(t.plan===11||t.plan===4)return raw
  if(b.clash>0||b.elapsed<.48)return [0,0,0]
  const hold=t.plan===8?1:t.plan===7?3:2
  if(b.hold!==hold)return [0,0,7]
  return [0,0,2]
 }
 if(b.action!==0||b.lock>0||b.apron||b.mode===3||key===17||c.guard>0||c.link>=0)return raw
 if(c.action===8){
  if(!b.outside&&!b.roof&&corner(f.at)&&c.down>2.35&&b.gas>23&&c.hp>38&&distance(f.at,r.at)<6.8&&suggestNextMove([10,9],t.last)===10)return [0,0,8]
  if(key===8&&b.gas>35&&c.hp>28&&suggestNextMove([9,1],t.last)===9)return [0,0,3,true]
  return raw
 }
 if(c.action===20||c.rock>0||c.height||![1,2,3,4].includes(key))return raw
 if(b.heat>=100&&inGrappleRange(f.at,r.at,closure(b,c)))return [0,0,5]
 const d=distance(f.at,r.at),dx=(r.at.x-f.at.x)/Math.max(.01,d),dz=(r.at.z-f.at.z)/Math.max(.01,d)
 const zone=classifyZone(r.at,ring,c.apron)
 const pool=b.gas<19?[1,3]:zone==='turnbuckle'||zone==='near_ropes'?[5,3,2]:b.who===1||b.who===5?[1,3,4,5,2]:b.mass>125?[5,2,4,3,1]:[2,4,1,3,5]
 if(d>1.55)return raw
 // The style table reshapes the legal candidate pool, not UCB coefficients.
 let choices=pool
 if(t.style&&pool.length>=4&&Math.random()<.35){
  const striking=l.distribution[(t.style-1)*5]
  choices=Math.random()<striking?pool.filter(v=>v!==5):[5,3]
 }
 const id=suggestNextMove(choices,t.last)
 if(id===5&&!inGrappleRange(f.at,r.at,closure(b,c))||id!==5&&!validateHitClaim(f.at,r.at,1.35))return [dx*.5,dz*.5,0]
 b.timer=Math.max(1.25,b.timer*(1-.095*h))
 if(id===5)return [0,0,3]
 if(id===4)return [.65,0,2]
 return [0,0,id===3?4:id]
}
export function direct(f,seats,raw){
 const b=f.bout,t=tapes[b.slot].fightTape
 if(!t.initialized||t.round!==b.round)clear(t,b.round)
 let input=raw
 if(!b.pilot&&b.ready){
  const r=seats[0]
  if(r.bout.active&&!r.bout.out){
   if(!t.sampled){
    t.heat=getRivalryHeat(b.who,r.bout.who);t.sampled=true
    const n=ledger().styles;t.style=n?1+(b.round+b.who)%n:0
   }
   input=think(f,r,t,raw)
   const prefs=r.bout.pilot?.corner.bias
   if(prefs&&b.action===0&&!b.item&&!b.ascend&&b.lock<=0){
    const bias=i=>((prefs[18*b.who+i]||51)-51)/50
    const roll=i=>Math.abs(bias(i))>0&&Math.random()<Math.abs(bias(i))
    const c=r.bout,gap=distance(f.at,r.at)
    if(b.window>0&&b.rev>=20&&bias(6)>0&&roll(6))input=[0,0,6]
    else if(c.action===8&&gap<1.55&&!b.standingOnly&&b.stip!==2){
      if(bias(2)>0&&roll(2))input=[0,0,8,true]
      else if(bias(3)>0&&roll(3))input=[0,0,3,true]
      else if(bias(1)>0&&corner(f.at)&&roll(1))input=[0,0,8]
    }else if([1,2,3,4].includes(input[2])&&gap<1.45){
     if(bias(5)>0&&roll(5))input=[0,0,9]
     else if(roll(0))input=[0,0,bias(0)>0?2:3]
     else if(bias(11)>0&&roll(11))input=[0,c.legs>c.head?1:-1,4]
     else if(bias(16)>0&&roll(16))input=[0,0,[1,4,2,3][b.combo%Math.max(1,Math.round(2.5+bias(17)*1.5))]]
    }else if(gap>2.6&&bias(7)>0&&roll(7))input[5]=true
    if(b.outside&&b.available&&bias(13)>0&&roll(13))input=[0,0,11]
    if(b.stip===2&&input[2]===17&&bias(12)<0&&roll(12))input=[0,0,0]
    if(b.stip===1&&input[2]===17&&bias(15)<0&&roll(15))input=[0,0,0]
   }
  }
 }
 const x=clamp(input[0]||0,-1,1),z=clamp(input[1]||0,-1,1)
 input[0]=x;input[1]=z
 if(b.ready||x||z||input[2]||input[3]||input[4]||input[5])matrix(t,x,z,0)
 return input
}
