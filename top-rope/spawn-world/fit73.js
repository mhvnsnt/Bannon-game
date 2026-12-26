import {panels73} from './contact73.js'
// Modal cloth contact. Compute skinned positions only for the closed body's
// patches opposite the free edge. The remaining body drives the offline wrap.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
function patch(d,id,M){
 const data=panels73[id],t=time.now
 if(!M?.Hips?.pos||!M.Hips.R)return null
 let cache=d.support73
 if(cache&&cache.time===t&&cache.id===id)return cache
 const ratio=d.size.y/data.height
 const bones=data.bones.map((name,i)=>{
  const joint=M[name];if(!joint?.R||!joint?.pos)return null
  const [x,y,z,w]=joint.R,s=2*ratio
  const a=[ratio-s*(y*y+z*z),s*(x*y-z*w),s*(x*z+y*w)],b=[s*(x*y+z*w),ratio-s*(x*x+z*z),s*(y*z-x*w)],c=[s*(x*z-y*w),s*(y*z+x*w),ratio-s*(x*x+y*y)]
  const u=data.pivot[i],p=joint.pos
  return [a,b,c,p[0]-dot(a,u),p[1]-dot(b,u),p[2]-dot(c,u)]
 })
 function skin(row,at,first,point){
  const v=[0,0,0],p=[row[at],row[at+1],row[at+2]];let mass=0
  for(let j=0;j<4;j++){
   const w=row[first+4+j],bone=bones[row[first+j]];if(!w||!bone)continue
   mass+=w;for(let a=0;a<3;a++)v[a]+=w*(dot(bone[a],p)+(point?bone[3+a]:0))
  }
  if(mass>0&&mass!==1)for(let a=0;a<3;a++)v[a]/=mass
  return v
 }
 cache={id,time:t,body:d.under73?.id===id&&d.under73.time===t?data.ids.map(j=>d.under73.points.subarray(j*3,j*3+3)):data.skin.map(p=>skin(p,0,6,true)),normals:data.skin.map(p=>skin(p,3,6,false)),skin,tests:0,hits:0}
 d.support73=cache;return cache
}
// Inputs: pressure / lift modes. The fixed collar and waistband have zero response.
export function contact73(d,M,id,lane,open,lift){
 const grid=patch(d,id,M);if(!grid)return open
 const data=panels73[id];let target=open
 for(let i=0;i<data.samples.length;i++){
  const s=data.samples[i];if(s[0]!==lane)continue
  const p=grid.skin(s,1,10,true),v=grid.skin(s,4,10,false),up=grid.skin(s,7,10,false)
  for(let j=0;j<3;j++)p[j]+=v[j]*open+up[j]*lift
  const faces=data.faces[i];let best=.055,need=0
  for(let j=0;j<faces.length;j+=3){
   const a=grid.body[faces[j]],b=sub(grid.body[faces[j+1]],a),c=sub(grid.body[faces[j+2]],a),u=sub(p,a)
   const n=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]]
   const det=dot(n,n);if(det<1e-13)continue
   const r=(dot(u,b)*dot(c,c)-dot(u,c)*dot(c,b))/det,h=(dot(u,c)*dot(b,b)-dot(u,b)*dot(c,b))/det
   if(Math.min(r,h,1-r-h)<-.12)continue
   grid.tests++
   const inv=(dot(n,grid.normals[faces[j]])<0?-1:1)/Math.sqrt(det),z=dot(n,u)*inv,rate=dot(n,v)*inv
   if(Math.abs(z)>=best||rate<.004)continue
   best=Math.abs(z);need=(.003-z)/rate
  }
  if(need>0){grid.hits++;target=Math.max(target,open+need)}
 }
 const memory=d.pressure73||(d.pressure73=[0,0,0]);memory[lane]=Math.max(memory[lane]*Math.exp(-10*Math.max(0,time.now-(d['t73'+lane]??time.now))),Math.min(id===4?.54:.23,target-open));d['t73'+lane]=time.now
 return Math.min(1,open+memory[lane])
}
