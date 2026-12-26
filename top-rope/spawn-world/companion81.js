// The source pose graph lives in source space, not on a fighter. Names and raw keys
// occupy separate namespaces even when both are spelled J_Dock. No implied parents.
import {names81,pages81} from './data81.js'
export const dock81={clips:new Map(),faults:new Map(),advanced:new Set(),pages:new Set(),duals:new Map()}
const busy=new Map(), hex=Array.from({length:256},(_,i)=>i.toString(16).toUpperCase().padStart(2,'0'))
function read81(bytes,count){
 const raw=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), list=[]
 let p=0
 function u(){const x=raw.getUint16(p,true);p+=2;return x}
 for(let z=0;z<count;z++){
  let id='';for(let i=0;i<8;i++)id+=hex[bytes[p++]]
  const frames=u(),named=u(),extra=u(),n=named+extra+2
  const values=new Float32Array(n*7),index=new Map(),active=[]
  const s={id,frames,named,extra,values,index,active,frame:-1,advance:0,wraps:0}
  for(let i=0;i<n;i++){
   const name=names81[u()],flag=u(),keys=u(),width=flag&4?4:2,rotation=!!(flag&1),translation=!!(flag&2),stride=1+(rotation?4:0)+(translation?3:0)
   const field=(i<named?'tracks/':i<named+extra?'_raw2k/':'')+name
   if(!name||index.has(field)||keys<2)throw Error('Bad channel '+id)
   const flat=width===4?new Int32Array(keys*stride):new Int16Array(keys*stride)
   for(let j=0;j<flat.length;j++,p+=width)flat[j]=width===4?raw.getInt32(p,true):raw.getInt16(p,true)
   if(flat[0]!==0||flat[flat.length-stride]!==frames-1)throw Error('Bad span '+id)
   const t={flat,rotation,translation,stride,offset:7*i,at:0,varying:!!(flag&8)}
   index.set(field,t);if(t.varying)active.push(t)
   key81(values,t,0)
  }
  list.push(s)
 }
 if(p!==bytes.length)throw Error('Short companion bank')
 return list
}
// xyzw + metres. An absent field stays absent (flag on the channel), not a generated rest key.
export function key81(out,t,f){
 const a=t.flat,step=t.stride,last=a.length-step
 let k=t.at
 if(f<a[k])k=0
 while(k+step<last&&a[k+step]<=f)k+=step
 t.at=k
 const u=(f-a[k])/(a[k+step]-a[k]);let i=k+1,j=i+step,o=t.offset
 if(t.rotation){
  const x=a[i],y=a[i+1],z=a[i+2],w=a[i+3],X=a[j],Y=a[j+1],Z=a[j+2],W=a[j+3]
  const d=1/Math.sqrt(x*x+y*y+z*z+w*w),e=1/Math.sqrt(X*X+Y*Y+Z*Z+W*W),c=(x*X+y*Y+z*Z+w*W)*d*e
  let l=(1-u)*d,r=u*e
  if(Math.abs(c)<.9995){let theta=Math.acos(Math.abs(c)),h=1/Math.sin(theta);l=Math.sin((1-u)*theta)*d*h;r=Math.sin(u*theta)*e*h}
  if(c<0)r=-r
  const h=x*l+X*r,b=y*l+Y*r,v=z*l+Z*r,g=w*l+W*r,n=1/Math.sqrt(h*h+b*b+v*v+g*g)
  out[o]=h*n;out[o+1]=b*n;out[o+2]=v*n;out[o+3]=g*n;i+=4;j+=4
 }
 if(t.translation)for(let a0=0;a0<3;a0++)out[o+4+a0]=(a[i+a0]+(a[j+a0]-a[i+a0])*u)*.0001
}
function advance81(s,time){
 const f=Math.min(s.frames-1,Math.max(0,Math.floor(time*60+1e-6)))
 if(s.frame===f)return
 if(s.frame>=0){if(f<s.frame)s.wraps++;s.advance++;dock81.advanced.add(s.id)}
 s.frame=f
 for(let j=0;j<s.active.length;j++)key81(s.values,s.active[j],f)
}
export function play81(hash,seconds,companions){
 const bank=dock81.clips,s=bank.get(hash)
 if(s)advance81(s,seconds)
 if(!companions)return
 for(let i=0;i<companions.length;i++){
  const layer=bank.get(companions[i]);if(!layer)continue
  // Two compatible takes can be on screen at different times. Never share a cursor.
  if(!layer.first)layer.first=hash
  if(layer.first===hash)advance81(layer,seconds)
  else{
   let copy=dock81.duals.get(hash)
   if(!copy){copy={...layer,frame:-1,advance:0,wraps:0,values:layer.values.slice(),active:layer.active.map(t=>({...t}))};dock81.duals.set(hash,copy)}
   advance81(copy,seconds)
  }
 }
}
const clocks=[]
export function service81(now,dt,fans){
 for(const [id,path,length,count] of pages81){
  if(busy.has(id)&&now<busy.get(id))continue
  if(id.startsWith('seats')&&(!fans||now<.8+Number(id.slice(5))*.24))continue
  busy.set(id,Infinity)
  files.bytes(path).then(b=>{
   if(!b||b[0]!==80||b[1]!==75||b[8]!==0)throw Error('Missing companion page')
   const start=30+b[26]+b[27]*256+b[28]+b[29]*256
   const list=read81(b.subarray(start,start+length),count)
   for(const clip of list){dock81.clips.set(clip.id,clip);if(id==='constant')clocks.push(clip)}
   dock81.pages.add(id);dock81.faults.delete(id)
  }).catch(e=>{dock81.faults.set(id,String(e));busy.set(id,now+2)})
 }
 // Both constant files play as independent crowd timelines; the arena re-cues
 // each at its own end. The timeline moves, the stored transforms do not.
 if(fans)for(let s of clocks){s.time=s.time===undefined?0:s.time+dt;if(s.time>=s.frames/60){advance81(s,s.frames/60);s.time%=s.frames/60}advance81(s,s.time)}
}
