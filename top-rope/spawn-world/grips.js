// Two-bone arm solve in each skin's upright frame. Elbows open to the outside.
const {sin,cos,hypot,asin,atan2,sqrt,max,min}=Math
const clip=x=>max(-1,min(1,x))
const lengths=[ [.105,.768,.066,-.105,0,.027,-.117,-.031], [.124,.783,.086,-.118,-.007,.077,-.102,-.011], [.117,.799,.062,-.133,0,.073,-.111,.006] ]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const scale=(a,k)=>a.map(v=>v*k)
const norm=a=>scale(a,1/max(.00001,hypot(...a)))
const sum=(a,b)=>a.map((v,i)=>v+b[i])
const inv=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]
const rotate=(m,a)=>[0,3,6].map(i=>m[i]*a[0]+m[i+1]*a[1]+m[i+2]*a[2])
const mul=(a,b)=>inv([0,3,6].flatMap(i=>rotate(a,inv(b).slice(i,i+3))))
function frame(v,axis){const a=norm(v),z=norm(cross(a,axis));return inv([...a,...cross(z,a),...z])}
function matrix(x,y,z){const c=cos(x),s=sin(x),a=cos(y),b=sin(y),l=cos(z),m=sin(z);return [a*l+b*s*m,-a*m+b*s*l,b*c,c*m,c*l,-s,-b*l+a*s*m,b*m+a*s*l,a*c]}
function send(d,j,m,turn){turn(d,j,asin(clip(-m[5])),atan2(m[2],m[8]),atan2(m[3],m[4]))}
export function bind(d,j,s,b,h,other,pitch,spin,lean,turn){
 const src=lengths[b.who<4?0:b.who-3],q=d.rotation.y,co=cos(q),si=sin(q),dx=other.at.x-d.at.x,dz=other.at.z-d.at.z
 const g=b.grip||(b.hold===1?1:b.hold===2?2:b.hold===3?7:0),u=b.track,waist=g===1,head=g===2
 const height=other.size.y,angle=other.rotation
 // Owner joint pairs on the other skin; targets are expressed along its
 // actual oriented body, not as vertical regions on an upright opponent.
 const m=b.path,paired=m>0&&m<14&&!b.groundHold,left=s>0
 let length=g===4?.855:g===5?.62:g===6?.17:waist?.595:head?left?.84:.66:g===3?.58:g===7?.62:left?.83:.68
 let spread=waist?.145:.15,depth=waist?-.05:.044
 if(b.action===15){length=b.limb===3?.28:.66;spread=.052;depth=.085}
 if(paired){
  if(m===2){length=.54;spread=.13;depth=-.06} // hipL/hipR
  else if(m===3||m===6||m===11){length=left?.77:.53;spread=left?.18:.13;depth=0} // shL/hipR
  else if(m===1){length=.71;spread=.10;depth=.03} // chest
  else if(m===5){length=left?.87:.31;spread=.08;depth=.03} // head/knR
  else if(m===4||m===12){length=left?.88:.72;spread=.09} // head/chest
  else if(m===7||m===13){length=left?.76:.58;spread=.19}
 }
 const off=rotate(matrix(angle.x,angle.y-q,angle.z),[s*spread*other.size.x/height,length*height,depth])
 const anchor=[(co*dx-si*dz+off[0])/h,(other.at.y-d.at.y+off[1])/h,(si*dx+co*dz+off[2])/h]
 const body=mul(matrix(.58*pitch,.6*spin,.57*lean),matrix(.42*pitch,.4*spin,.43*lean))
 const torso=rotate(inv(matrix(d.rotation.x,0,d.rotation.z)),anchor)
 const local=rotate(inv(body),sum(torso,[0,-.65,0]))
 const V=sum(local,[-s*src[0],.65-src[1],0]),L=hypot(...V),axis=norm(V)
 const dims=b.pilot?.corner.buildShape,idx=4*b.who,a=[src[2]*s,src[3],src[4]],z=[src[5]*s,src[6],src[7]],A=hypot(...a)*(1+.01*(dims?.[idx+2]||0)),B=hypot(...z)*(1+.01*(dims?.[idx+3]||0)),D=min(A+B-.0002,max(.049,L-.033))
 const along=(D*D+A*A-B*B)/(2*D),pole=norm(cross(axis,[s*.95,waist?-.27:-.77,.25]))
 const arm=sum(scale(axis,along),scale(cross(pole,axis),sqrt(max(0,A*A-along*along))))
 const fore=sum(scale(axis,D),scale(arm,-1))
 const upper=mul(frame(arm,pole),inv(frame(a,[s,0,0]))),lower=mul(frame(fore,pole),inv(frame(z,[s,0,0])))
 send(d,j+'Arm',upper,turn);send(d,j+'ForeArm',mul(inv(upper),lower),turn)
}
