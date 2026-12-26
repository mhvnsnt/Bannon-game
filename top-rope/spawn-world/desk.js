// Shared call sheet, local broadcast set. Never takes a fighter seat.
const card=spawn({deskCard:{}})
export const lineup=['Sol Vane','Arden Lark','Cody Callahan','Ivo Mercer','Nell Ash','Bryn Vale','Rook Finch']
export function setAnchor(x,z){card.deskCard.x=x;card.deskCard.z=z}
export function setShow(index){card.deskCard.ink=index%3}
export function setCodySuit(suit){card.deskCard.maroon=suit==='stressed'}
export function switchSuit(){card.deskCard.maroon=!card.deskCard.maroon}
export function setVisible(v){card.deskCard.closed=!v}
export function setSeatOccupant(seat,key){
 const i=lineup.indexOf(key),c=card.deskCard
 if((seat!==1&&seat!==3)||![0,2,3,4].includes(i))return false
 const side=seat===1?'left':'right',other=seat===1?'right':'left'
 if(c[other]===i)c[other]=c[side]
 c[side]=i;return true
}
export function status(){return card.deskCard}
// Optional match hook, already called here. Round changes cannot double-flip.
export function bell(round){const c=card.deskCard;if(c.bell!==round){if(c.bell)switchSuit();c.bell=round}}
// Optional collision for the standing lane. Leave the narrow apron route open.
export function deskEdge(f){
 const c=card.deskCard,b=f.bout,p=f.at
 if(b.crossing||b.floorY>-.6||!b.outside||b.roof||b.air||b.link>=0||c.closed)return
 const x=p.x-c.x,z=p.z-c.z
 if(Math.abs(x)>=1.52||z<=-.86||z>1.6)return
 if(z+.86<1.52-Math.abs(x)){p.z=c.z-.86;b.vz=Math.min(0,b.vz)}
 else{const s=x<0?-1:1;p.x=c.x+s*1.52;b.vx=s*Math.max(0,s*b.vx)}
}
const units=[]
function part(i,id,x,y,z,yaw){
 let t=units[i]
 if(!t){t=spawn({deskUnit:id,at:[1,x,y,z],rotation:[0,yaw,0],size:[1,1,1],passable:true});units[i]=t}
 else{if(t.deskUnit!==id)t.deskUnit=id;t.at.x=x;t.at.y=y;t.at.z=z;t.rotation.y=yaw}
 return t
}
const seats=[[-.879,1.028,180],[-.045,1.04,210],[.811,1.06,160]]
const floor=-1.24
export function step(dt){
 let mx=0,mz=0,n=0,total=0,round=0,live=false
 for(const f of having('bout','at'))if(f.bout.active){
  total++;round=f.bout.round;live=live||f.bout.ready
  if(!f.bout.out){mx+=f.at.x;mz+=f.at.z;n++}
 }
 const c=card.deskCard
 if(total>=2&&live)bell(round)
 if(total<2||c.closed||[...having("bout")].some(f=>f.bout.active)){while(units.length)destroy(units.pop());return}
 part(0,30+c.ink,c.x,floor,c.z,0)
 for(let i=0;i<5;i++){
  const actor=i===0?c.left:i===1?1:i===2?c.right:i+2,sub=actor===2&&c.maroon?7:actor
  const x=i<3?c.x+seats[i][0]:i===3?5.94:-3.4,z=i<3?c.z+seats[i][1]:i===3?4.14:7.55
  const a=i<3?seats[i][2]*Math.PI/180:Math.atan2(-x,-z)
  const t=part(1+i,sub,x,floor,z,a)
  const delta=Math.atan2(mx/(n||1)-x,mz/(n||1)-z)-a
  const turn=Math.max(-.35,Math.min(.35,Math.atan2(Math.sin(delta),Math.cos(delta))))
  t.follow=(t.follow||0)+(turn-(t.follow||0))*Math.min(1,1.5*dt)
  const bob=Math.sin(time.now*1.3+i*2.1)*.008
  part(6+i,10+sub,x,floor+(i<3?.535:.97)+bob,z,a+t.follow)
 }
}
