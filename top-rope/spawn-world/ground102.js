import {hasRope} from './ringside.js'
// Rings108 fixed footprints (x,z, half width/depth,height above floor).
const fixed109=[[-4.48,6.25,.44535,.76005,.8636],[4.48,-6.25,.44535,.76005,.8636],
 [7.45,-3.55,.6,1.24,1.33],[6.75,1.8,.56,.56,1.15],[-6.75,1.8,.56,.56,1.15],
 [-9.7,-4.78,.025,2.04,2.794],[9.7,-4.78,.025,2.04,2.794]]
for(let i=0;i<4;i++)fixed109.push([-7.65,-3+i*1.13,.269,.261,i===2?.617:.884])
export function furniture109(){
 for(const t of having('deskCard')){
  const d=t.deskCard;if(d.closed)return fixed109
  // Combined desk, cover and occupied chairs; respect the live set anchor.
  return fixed109.concat([[d.x||0,(d.z||6.525)+.385,1.25,1.015,1.15],[-3.35,7.42,.371,.21,2.022],[3.4,7.42,.361,.19,1.971]])
 }
 return fixed109
}
// Escape to nearest feasible face rather than being pushed through the apron
// then clamped back inside the steps. Radius includes projected spine length.
export function outside109(p,boxes,rx,rz,y,cap,b){
 const stop=(k,q)=>{p[k]=q;if(b&&b['v'+k]*q<0)b['v'+k]=0}
 if(Math.abs(p.x)<5.49+rx&&Math.abs(p.z)<5.49+rz){
  const k=5.49+rx-Math.abs(p.x)<5.49+rz-Math.abs(p.z)?'x':'z'
  stop(k,Math.sign(p[k]||1)*(5.49+(k==='x'?rx:rz)))
 }
 for(const box of boxes){
  const dx=p.x-box[0],dz=p.z-box[1],w=box[2]+rx,l=box[3]+rz
  if(Math.abs(dx)>=w||Math.abs(dz)>=l||y>=box[4])continue
  // Overlapping expanded boxes (notably the chair bank) must agree on
  // an exit. Test the union, including the corner where two faces meet.
  const xs=[p.x],zs=[p.z]
  for(const t of boxes)if(y<t[4]){
   xs.push(t[0]-t[2]-rx-.00001,t[0]+t[2]+rx+.00001)
   zs.push(t[1]-t[3]-rz-.00001,t[1]+t[3]+rz+.00001)
  }
  let best=Infinity,X=p.x,Z=p.z
  function tryPoint(x,z){
   const d=(x-p.x)**2+(z-p.z)**2
   if(d>=best||Math.abs(x)>cap||Math.abs(z)>cap||Math.abs(x)<5.49+rx&&Math.abs(z)<5.49+rz)return
   for(const t of boxes)if(y<t[4]&&Math.abs(x-t[0])<t[2]+rx&&Math.abs(z-t[1])<t[3]+rz)return
   best=d;X=x;Z=z
  }
  for(const x of xs)tryPoint(x,p.z)
  for(const z of zs)tryPoint(p.x,z)
  if(best>.09)for(const x of xs)if((x-p.x)**2<best)for(const z of zs)tryPoint(x,z)
  if(b){if(b.vx*(X-p.x)<0)b.vx=0;if(b.vz*(Z-p.z)<0)b.vz=0}
  p.x=X;p.z=Z;return
 }
}
const normals109=Array.from({length:6},(_,i)=>[Math.sin(i*Math.PI/3),Math.cos(i*Math.PI/3)])
function settle109(f){
 const b=f.bout,p=f.at
 if(!b.active||!b.ready||b.out||b.link>=0||b.crossing||b.air||b.apron||b.roof||b.cleared||b.passMove)return
 if(b.action!==8){
  if(b.outside&&!b.room38&&[0,1,2,4,6,10,11,12,16,19].includes(b.action)){
   const cap=b.venue===1?6.65:b.pilot?.corner.run||Math.max(Math.abs(p.x),Math.abs(p.z))>8.12?10.6:7.93
   outside109(p,furniture109(),.24,.24,0,cap,b)
  }
  return
 }
 const reach=.49*Math.min(1,Math.max(0,b.down)/Math.max(.1,b.riseSpan)),x=reach*Math.sin(f.rotation.y),z=reach*Math.cos(f.rotation.y)
 if(b.outside&&!b.room38){
  const cap=b.venue===1?6.65:b.pilot?.corner.run||Math.max(Math.abs(p.x),Math.abs(p.z))>8.12?10.6:7.93
  outside109(p,furniture109(),.24+Math.abs(x),.24+Math.abs(z),0,cap,b);return
 }
 if(b.hex36&&!b.room38){
  for(const [u,v] of normals109){const excess=p.x*u+p.z*v+Math.abs(x*u+z*v)+.24-4.47
   if(excess>0){p.x-=u*excess;p.z-=v*excess}}
  return
 }
 for(const k of ['x','z']){
  const sign=Math.sign(p[k]),side=k==='x'?(sign>0?'east':'west'):(sign>0?'south':'north')
  if(!b.room38&&!hasRope(b,side))continue
  const edge=!b.room38?4.83:b.room38===4?5.05:k==='x'?7.36:sign>0?7.25:Math.abs(p.x)<2.46+Math.abs(x)?4.65:6.1
  const cap=edge-.24-Math.abs(k==='x'?x:z)
  if(Math.abs(p[k])>cap)p[k]=sign*cap
 }
}
// Horizontal capsule contacts for wrestlers who are not paired. During the
// get-up shrink the prone spine to the hip. The physical root stays on its
// side of the opponent even when both players crawl toward each other.
export function floorContacts(seats,limit){
 for(const f of seats)settle109(f)
 for(let i=0;i<seats.length;i++)for(let j=i+1;j<seats.length;j++){
  let f=seats[i],o=seats[j];if(o.bout.action===8&&f.bout.action!==8){let t=f;f=o;o=t}
  const a=f.bout,b=o.bout
  if(a.action!==8||a.link>=0||a.out||!a.active||!b.active||b.out||!a.ready||!b.ready||a.passMove||b.passMove||a.air||b.air||a.crossing||b.crossing||a.apron!==b.apron||a.outside!==b.outside||a.room38!==b.room38||a.roof!==b.roof||b.link>=0||[13,14].includes(b.action)||Math.abs(a.floorY-b.floorY)>.48)continue
  const radius=b.action===8?1.02:.645
  const reach=q=>q.action!==8?0:.49*Math.min(1,q.down/Math.max(.1,q.riseSpan))
  if(a.apron){
   const k=Math.abs(f.at.x)>Math.abs(f.at.z)?'x':'z',along=k==='x'?'z':'x'
   if(Math.abs(f.at[k]-o.at[k])>.28)continue
   const dir=Math.sign(o.at[along]-f.at[along])||1,gap=radius+reach(a)*Math.abs(along==='x'?Math.sin(f.rotation.y):Math.cos(f.rotation.y))+reach(b)*Math.abs(along==='x'?Math.sin(o.rotation.y):Math.cos(o.rotation.y))
   if(Math.abs(o.at[along]-f.at[along])<gap){const mid=Math.max(-4.42+gap/2,Math.min(4.42-gap/2,(f.at[along]+o.at[along])/2));f.at[along]=mid-dir*gap/2;o.at[along]=mid+dir*gap/2
    const speed='v'+along;if((a[speed]-b[speed])*dir>0)a[speed]=b[speed]=(a[speed]*a.mass+b[speed]*b.mass)/(a.mass+b.mass)}
   continue
  }
  const u=reach(a),v=reach(b),ax=Math.sin(f.rotation.y),az=Math.cos(f.rotation.y),bx=Math.sin(o.rotation.y),bz=Math.cos(o.rotation.y)
  const dx=o.at.x-f.at.x,dz=o.at.z-f.at.z
  let [x,z,d]=closest113(dx,dz,ax,az,bx,bz,u,v)
  if(d>=radius)continue
  if(d<.0001){x=dx;z=dz;let r=Math.hypot(x,z);if(r<.0001){x=1;z=0}else{x/=r;z/=r}}
  else{x/=d;z/=d}
  // More friction on the downed body. Transfer closing impulse, no bounce.
  const ratio=b.mass/(a.mass*(b.action===8?1:2.7)+b.mass),push=radius-d
  const force=Math.max(0,(a.vx-b.vx)*x+(a.vz-b.vz)*z)
  for(const s of [f,o]){
   const r=s===f?-ratio:1-ratio
   s.at.x+=x*push*r;s.at.z+=z*push*r;s.bout.vx+=x*force*r;s.bout.vz+=z*force*r
   const X=s.at.x,Z=s.at.z
   limit(s);settle109(s)
   const blocked=((X-s.at.x)*x+(Z-s.at.z)*z)*Math.sign(r)
   if(blocked>.00001){const other=s===f?o:f;other.at.x-=Math.sign(r)*x*blocked;other.at.z-=Math.sign(r)*z*blocked;limit(other);settle109(other)}
  }
  if(b.action===8&&!a.room38&&!a.roof&&!a.hex36)free113(f,o,limit,ax,az,bx,bz,u,v,radius)
 }
}
// Exact closest pair of finite horizontal centerlines, including intersections.
function closest113(x,z,ax,az,bx,bz,u,v){
 const D=ax*bz-az*bx,cut=(x,r)=>Math.min(r,Math.max(-r,x))
 if(Math.abs(D)>1e-8&&Math.abs(x*bz-z*bx)<=u*Math.abs(D)&&Math.abs(x*az-z*ax)<=v*Math.abs(D))return [0,0,0]
 let best=Infinity,X=0,Z=0
 function test(x,z){let d=x*x+z*z;if(d<best){best=d;X=x;Z=z}}
 for(let s of [-1,1]){
  let a=x-s*u*ax,b=z-s*u*az,q=cut(-a*bx-b*bz,v);test(a+q*bx,b+q*bz)
  a=x+s*v*bx;b=z+s*v*bz;let p=cut(a*ax+b*az,u);test(a-p*ax,b-p*az)
 }
 return [X,Z,Math.sqrt(best)]
}
// If the separating normal is blocked, project the pair along a free tangent.
function free113(f,o,limit,ax,az,bx,bz,u,v,radius){
 const A=f.at,B=o.at,dx=B.x-A.x,dz=B.z-A.z,dist=(x,z)=>closest113(x,z,ax,az,bx,bz,u,v)[2]
 if(dist(dx,dz)>=radius-.00005)return
 let best=Infinity,target=null
 for(const [nx,nz] of [[az,-ax],[-az,ax],[bz,-bx],[-bz,bx],[1,0],[-1,0],[0,1],[0,-1]]){
  const width=radius+.0003+u*Math.abs(ax*nx+az*nz)+v*Math.abs(bx*nx+bz*nz)-dx*nx-dz*nz
  if(width*width*.5>=best)continue
  for(const t of [.5,1,0]){
   const px=A.x-t*width*nx,pz=A.z-t*width*nz,qx=B.x+(1-t)*width*nx,qz=B.z+(1-t)*width*nz
   const a={at:{x:px,y:A.y,z:pz},rotation:f.rotation,bout:f.bout},b={at:{x:qx,y:B.y,z:qz},rotation:o.rotation,bout:o.bout}
   const a1=f.bout.vx,a2=f.bout.vz,b1=o.bout.vx,b2=o.bout.vz
   settle109(a);settle109(b);f.bout.vx=a1;f.bout.vz=a2;o.bout.vx=b1;o.bout.vz=b2
   const p=a.at,q=b.at,cost=(p.x-A.x)**2+(p.z-A.z)**2+(q.x-B.x)**2+(q.z-B.z)**2
   if(cost<best&&dist(q.x-p.x,q.z-p.z)>=radius){best=cost;target=[p,q]}
  }
 }
 if(target){A.x=target[0].x;A.z=target[0].z;B.x=target[1].x;B.z=target[1].z;limit(f);limit(o);settle109(f);settle109(o)}
}
