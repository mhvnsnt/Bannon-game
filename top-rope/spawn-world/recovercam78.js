// Only exact `Camera`, `fov.Camera` and `tgt.Camera` hashes from prematch.clips. Independent of actor selection.
import {play81} from './companion81.js'
import {shots78} from './shots78.js'
export const lens78={shots:shots78,index:0,t:0,seen:new Set(),frame:0}
export function aim78(e,dt){
 const l=lens78
 if(l.t>shots78[l.index][2]/60){l.t=0;l.index=(l.index+1)%shots78.length}
 const [hash,source,n,data]=shots78[l.index],time=l.t*30,i=Math.min(Math.floor(time),data.length/10-1),j=Math.min(i+1,data.length/10-1),f=time-i
 function at(axis){return data[i*10+axis]*(1-f)+data[j*10+axis]*f}
 const range=Math.max(1.9,Math.hypot(e.at.x,e.at.z)),pan=at(4)*.42-at(7)/range*.48,tilt=at(3)*.42+at(8)/range*.48
 e.at.x+=at(0)*.62;e.at.y+=at(1)*.62;e.at.z+=at(2)*.62
 e.rotation.y+=pan;e.rotation.x+=tilt;e.rotation.z=at(5)*.22
 e.camera*=1+at(6)*.72+at(9)/range*.3
 play81(hash,l.t)
 l.frame=i;l.t+=dt
 l.offset=[at(0),at(1),at(2),pan,tilt,e.rotation.z,at(6),at(9)];if(l.offset.some(x=>Math.abs(x)>1e-7))l.seen.add(hash)
}
