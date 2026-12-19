import {keys} from './authoredKeys.js'
// Solve in upright bind axes. The existing turn adapter handles the different
// local bone frames. Source keys have no orientation channel, even in flight.
const {sin,cos,asin,atan2,acos,hypot,sqrt,PI,min,max}=Math
const clamp=x=>max(-1,min(1,x))
function ease(t,a,b){const u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function sample(rows,t){
 let i=1
 while(i<rows.length-1&&rows[i][0]<t)i++
 const a=rows[i-1],b=rows[i],u=ease(t,a[0],b[0]),p=[null]
 for(let j=1;j<a.length;j++)p.push(a[j].map((v,k)=>v+(b[j][k]-v)*u))
 return p
}
const rx=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)]
const ry=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)]
const rz=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1]
const inv=a=>[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]]
const rot=(a,[x,y,z])=>[a[0]*x+a[1]*y+a[2]*z,a[3]*x+a[4]*y+a[5]*z,a[6]*x+a[7]*y+a[8]*z]
function mul(a,b){const c=[];for(let i=0;i<9;i++){const j=i-i%3,k=i%3;c.push(a[j]*b[k]+a[j+1]*b[k+3]+a[j+2]*b[k+6])}return c}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>scale(v,1/max(.00001,hypot(...v)))
const scale=(v,s)=>[v[0]*s,v[1]*s,v[2]*s]
const add=(v,w)=>[v[0]+w[0],v[1]+w[1],v[2]+w[2]]
function basis(v,pole){const a=unit(v),z=unit(cross(a,pole));return inv([...a,...cross(z,a),...z])}
function send(d,j,m,turn){turn(d,j,asin(clamp(-m[5])),atan2(m[2],m[8]),atan2(m[3],m[4]))}
// Hip height, ankle height and measured segments / model height, per skin family.
const geo=[
 [.5605,.0644,.0585,.0508,-.2461,-.0234,.0469,-.25,.045,.105,.768,.066,-.105,0,.027,-.117,-.031],
 [.5763,.0754,.055,.0206,-.2477,.005,.0167,-.2532,.033,.124,.783,.086,-.118,-.007,.077,-.102,-.011],
 [.5764,.0755,.056,0,-.2477,-.01,0,-.2532,.026,.117,.799,.062,-.133,0,.073,-.111,.006]]
function align(x,y,z){return mul(rx(atan2(-z,-y)),rz(atan2(x,hypot(y,z))))}
function leg(d,j,s,g,x,y,z,turn){
 const a=[s*g[3],g[4],g[5]],b=[s*g[6],g[7],g[8]],A=hypot(...a),B=hypot(...b)
 const D=max(.105,min(A+B-.001,hypot(x,y,z))),base=align(x,y,z)
 const upper=mul(mul(base,rx(acos(clamp((D*D+A*A-B*B)/(2*D*A))))),inv(align(...a)))
 const lower=mul(mul(base,rx(-acos(clamp((D*D+B*B-A*A)/(2*D*B))))),inv(align(...b)))
 send(d,j+'UpLeg',upper,turn);send(d,j+'Leg',mul(inv(upper),lower),turn)
 send(d,j+'Foot',mul(inv(lower),rx(min(1.25,max(0,atan2(lower[5],lower[4])-.56)))),turn)
}
function arm(d,j,s,g,target,hint,turn){
 const a=[s*g[11],g[12],g[13]],b=[s*g[14],g[15],g[16]],A=hypot(...a),B=hypot(...b)
 const D=max(.058,min(A+B-.0006,hypot(...target)-.032)),v=unit(target)
 const dist=(D*D+A*A-B*B)/(2*D),axis=unit(cross(hint,v))
 const elbow=add(scale(v,dist),scale(cross(v,axis),sqrt(max(0,A*A-dist*dist))))
 const fore=add(scale(v,D),scale(elbow,-1)),upper=mul(basis(elbow,axis),inv(basis(a,[1,0,0]))),lower=mul(basis(fore,axis),inv(basis(b,[1,0,0])))
 send(d,j+'Arm',upper,turn);send(d,j+'ForeArm',mul(inv(upper),lower),turn)
}
export function authored(f,b,d,h,ground,turn){
 const n=b.clip,t=b.phase,p=sample(keys[n],t),root=p[1],chest=p[2],head=p[3],id=b.who,g=geo[id<4?0:id-3]
 const dive=n===3||n===5,extra=n===5,twist=n===4,sto=n===2
 const opened=dive?ease(t,extra?.64:.58,extra?.76:.72):0
 const drop=twist?ease(t,.5,.7):sto?ease(t,.48,.8):0
 // The owner's dive poses are specified in the tumbling body's frame. Finish
 // the forward roll back-first on the bomb, chest-first on the extra half.
 const flip=dive?-(b.flatDive?.5:extra?2.5:1.5)*PI*ease(t,b.flatDive?.17:extra?.26:.28,b.flatDive?.7:extra?.9:.86):0
 const yaw=f.rotation.y+(twist?PI*ease(t,.16,.67):0),pitch=flip+(twist?1.39*drop:sto?-.66*drop:0)
 const q=f.rotation.y,X=dive?0:root[2],Z=dive?0:-root[0],off=g[0]*h
 const center=dive?f.at.y-.2:ground+off-.037+(root[1]-.9)*(off-.037)/.9
 d.rotation=[pitch,yaw,0]
 d.at.x=f.at.x+cos(q)*X+sin(q)*Z-off*sin(yaw)*sin(pitch)
 d.at.y=center-off*cos(pitch)
 d.at.z=f.at.z-sin(q)*X+cos(q)*Z-off*cos(yaw)*sin(pitch)
 const bend=-atan2(chest[0]-root[0],chest[1]-root[1])*(1-.89*opened),tilt=-atan2(chest[2]-root[2],chest[1]-root[1])
 const spin=dive?0:clamp((p[5][0]-p[4][0])*.97+(p[5][2]+p[4][2]-2*root[2])*.81)*.7
 const torso=mul(mul(ry(spin),rx(bend)),rz(tilt))
 turn(d,'Hips',0,0,0);turn(d,'Spine',bend,spin,tilt);turn(d,'Spine2',0,0,0)
 turn(d,'Neck',-.45*atan2(head[0]-chest[0],head[1]-chest[1])-.55*bend,-.54*spin,-tilt*.6)
 turn(d,'Head',-.06-.16*drop)
 for(let i=0;i<2;i++){
  const s=i?-1:1,j=(id>=4?s<0:s>0)?'Left':'Right',hand=p[4+i],el=p[6+i],foot=p[8+i],knee=p[10+i]
  const local=v=>rot(inv(torso),[(v[2]-root[2])/h,(v[1]-root[1])/h,(root[0]-v[0])/h])
  const shoulder=[-s*g[9],g[0]-g[10],0],aim=add(local(hand),shoulder),pole=add(local(el),shoulder)
  // Many elbow keys return to their default as the actor leaves the floor.
  // Use their lateral release but keep the bend pole under the fist.
  arm(d,j,s,g,aim,[s*.23+pole[0]*.55,min(-.14,pole[1]),.05+pole[2]*.18],turn)
  const x=(foot[2]-root[2])/h-s*g[2]+.12*(knee[2]-s*.16)
  let y=dive?(foot[1]-root[1])/h:(ground+g[1]*h+foot[1]-.05-center)/h,z=(root[0]-foot[0])/h
  if(dive){y=y*(1-opened)-.5*opened;z*=1-.88*opened}
  if(twist){y=y*(1-drop)-.49*drop;z=z*(1-drop)-.024*drop}
  if(sto){y=y*(1-drop)-.32*drop;z=z*(1-drop)+.19*drop}
  leg(d,j,s,g,x,min(-.08,y),z,turn)
 }
}
// Append to authored.js: same measured skeleton/solver as the five hand-authored clips.
export function retargetFrame(d,p,turn){
 const id=d.performer.id,h=d.size.y,g=geo[id<4?0:id-3],root=p[0],chest=p[1],head=p[2]
 const tilt=clamp(-atan2(chest[2]-root[2],max(.15,chest[1]-root[1]))) *.68
 const bend=clamp(-atan2(chest[0]-root[0],max(.15,chest[1]-root[1])))
 const spin=clamp((p[11][0]-p[12][0])*2.35)
 const torso=mul(mul(ry(spin),rx(bend)),rz(tilt))
 turn(d,'Spine',bend*.57,spin*.6,tilt*.6);turn(d,'Spine2',bend*.43,spin*.4,tilt*.4)
 turn(d,'Head',-.44*clamp(atan2(head[0]-chest[0],max(.18,head[1]-chest[1]))),-spin*.4,-tilt*.45)
 for(let i=0;i<2;i++){
  const s=i?-1:1,j=(id>=4?s<0:s>0)?'Left':'Right',hand=p[3+i],el=p[5+i],foot=p[7+i],knee=p[9+i]
  const local=v=>rot(inv(torso),[(v[2]-root[2])/1.86,(v[1]-root[1])/1.86,(root[0]-v[0])/1.86])
  const shoulder=[-s*g[9],g[0]-g[10],0],aim=add(local(hand),shoulder),pole=add(local(el),shoulder)
  arm(d,j,s,g,aim,[s*.27+pole[0]*.55,min(-.17,pole[1]),.05+pole[2]*.18],turn)
  const x=(foot[2]-root[2])/1.86-s*g[2]+.15*(knee[2]-root[2]-s*.16)
  leg(d,j,s,g,x,min(-.08,(foot[1]-root[1])/1.86),(root[0]-foot[0])/1.86,turn)
 }
}
