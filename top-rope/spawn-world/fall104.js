import {landing127} from "./live125.js"
import {furniture109,outside109} from './ground102.js'
// Local active ragdoll, in the doll root frame. The match keeps root ownership.
// Spheres at bone centers, persistent velocities, segment length constraints.
const landings116=new Map()
export function fall104(hit,S,dt,floor){
 const boxes=hit.wall104?.edge===10.6?furniture109():null,probe={}
 const ps=hit.particles104||(hit.particles104=new Map()),nodes=[]
 const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 for(const m of S){
  const parent=ps.get(m.parent?.j),r=/Hips|Spine/.test(m.j)?.115:/Head/.test(m.j)?.095:/Hand|Toe/.test(m.j)?.032:.049
  if(!ps.has(m.j))ps.set(m.j,{p:m.pos.slice(),v:[hit.spin*.025,-hit.impact*.82,hit.impact*.17],r,parent,l:parent?length(m.pos,m.parent.pos):0})
  const a=ps.get(m.j);a.fit121=m.j==="LeftUpLeg"?[2.37,.055]:m.j==="RightUpLeg"?[3.9,.055]:m.j==="Spine2"?[2.47,.054]:m.j==="Hips"?[2.47,.037]:null;a.goal=m.pos;nodes.push(a)
 }
 // BANNON_EUPHORIA CatchFall on the existing constrained nodes
 const hip=ps.get('Hips'),brace=hit.brace119=Math.max(0,Math.min(1,(hit.brace119||0)+(hip?.v[1]<-1.5?dt/.15:-dt/.30)))
 for(const side of ['Left','Right']){const hand=ps.get(side+'Hand'),sh=ps.get(side+'Arm'),opp=ps.get((side==='Left'?'Right':'Left')+'Arm');if(!hand||!sh||!opp||!brace)continue
 const x=sh.goal[0]-opp.goal[0],z=sh.goal[2]-opp.goal[2],s=.25/(Math.hypot(x,z)||1)
 hand.goal=hand.goal.map((p,i)=>p+brace*(sh.goal[i]+[x*s,-.45,z*s][i]-p))}
 const w=hit.wall104,other=[],gear=[]
 if(w){
  for(const [slot,row] of landings116)if(slot!==hit.slot116&&time.now-row.time<.06&&row.room===hit.room116&&row.edge===w.edge&&Math.hypot(row.x-w.x,row.z-w.z)<2.7)other.push(...row.body)
  for(const o of having('loot','at'))if(!hit.room116&&[0,2].includes(o.loot.mode)&&o.loot.outside===(w.edge===10.6)&&Math.hypot(o.at.x-w.x,o.at.z-w.z)<1.9)gear.push([o.at.x,o.at.z,o.loot.mode===2?.23:.11,o.loot.mode===2?.45:.065])
 }
 const n=Math.max(1,Math.min(12,Math.ceil(dt*120))),h=Math.min(.1,dt)/n
 for(let t=0;t<n;t++){
  for(const a of nodes){a.old=a.p.slice();for(let k=0;k<3;k++){
   const gap=a.goal[k]-a.p[k],spring=a.fit121?(2*Math.PI*a.fit121[0])**2:a.parent?120:520
   a.v[k]+=h*(spring*gap-(k===1?9.81:0)-(a.fit121?2*a.fit121[1]*Math.sqrt(spring):a.parent?2*.21*Math.sqrt(120):10)*a.v[k]);a.p[k]+=a.v[k]*h
  }}
  for(let it=0;it<5;it++)for(const a of nodes){const b=a.parent
   if(b){const d=length(a.p,b.p),w=(d-a.l)/Math.max(.0001,d);for(let k=0;k<3;k++){const y=w*(a.p[k]-b.p[k]);a.p[k]-=.64*y;b.p[k]+=.36*y}}
  }
  // A child constraint may push a parent back through the floor. Project all contacts last.
  for(const a of nodes){
   a.down124=a.p[1]<floor+a.r?Math.max(0,-a.v[1]):0;a.p[1]=Math.max(floor+a.r,a.p[1]);if(hit.wall104){const {x,z,c,s,edge,hex,room}=hit.wall104,X=x+c*a.p[0]+s*a.p[2],Z=z-s*a.p[0]+c*a.p[2],cap=edge-a.r
    let u=X,v=Z
    if(t===n-1){
     for(let pass=0;pass<4;pass++)for(const b of other){const dx=u-b[0],dz=v-b[2],dy=a.p[1]-floor-b[1],R=a.r+b[3]+.003;if(Math.abs(dx)>R||Math.abs(dz)>R||Math.abs(dy)>R)continue
      const l=Math.hypot(dx,dz),gap=Math.sqrt(R*R-dy*dy)-l;if(gap>0){const shift=Math.min(.065,gap+.0001)/(l||1);u+=dx*shift;v+=dz*shift}}
     for(const b of gear){if(a.p[1]-floor>b[3]+a.r)continue;const dx=u-b[0],dz=v-b[1],l=Math.hypot(dx,dz),gap=b[2]+a.r-l;if(gap>0){const shift=Math.min(.04,gap)/(l||1);u+=dx*shift;v+=dz*shift}}
    }
    if(hex){for(let i=0;i<6;i++){const nx=Math.sin(i*Math.PI/3),nz=Math.cos(i*Math.PI/3),push=Math.max(0,u*nx+v*nz-cap);u-=push*nx;v-=push*nz}}
    else {u=Math.max(-cap,Math.min(cap,u));v=room?Math.max((Math.abs(u)<2.22+a.r?-4.65:-6.1)+a.r,Math.min(7.25-a.r,v)):Math.max(-cap,Math.min(cap,v))}
    if(boxes){probe.x=u;probe.z=v;outside109(probe,boxes,a.r,a.r,a.p[1]-floor-a.r,cap);u=probe.x;v=probe.z}
    a.p[0]+=(u-X)*c-(v-Z)*s;a.p[2]+=(u-X)*s+(v-Z)*c}
  }
  for(const a of nodes)for(let k=0;k<3;k++)a.v[k]=Math.max(-5,Math.min(5,(a.p[k]-a.old[k])/Math.max(.00001,h)))*(k!==1&&a.p[1]<=floor+a.r+.001?.64:1)
  for(const a of nodes)if(a.down124>.4){const outside=w?.edge===10.6,v=a.v,slip=Math.max(0,1-(outside?.60:.55)*9.81*h/Math.max(.001,Math.hypot(v[0],v[2])));v[0]*=slip;v[2]*=slip;v[1]=Math.max(v[1],Math.min(1,landing127(a.down124,h,outside?.16:.10)))}
 }
 if(w)landings116.set(hit.slot116,{x:w.x,z:w.z,time:time.now,room:hit.room116,edge:w.edge,body:nodes.map(a=>[w.x+w.c*a.p[0]+w.s*a.p[2],a.p[1]-floor,w.z-w.s*a.p[0]+w.c*a.p[2],a.r])})
 return ps
}
