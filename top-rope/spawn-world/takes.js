import {pairs121} from './rail121.js'
import {pool74,body74,first74} from './bank74.js'
import {index as bank43} from './bank43.js'
import {index44} from './bank44.js'
import {pool60} from './bank60.js'
import {pool59} from './bank59.js'
import {pool51} from './bank51.js'
import {pool48} from './pool48.js'
import {reels as prior47,rolls} from './filmIndex.js'
import {reaches47} from './reach47.js'
const reels=prior47.concat(reaches47,pool48,pool51,pool59,pool60,pool74)
import {loadout} from './loadout.js'
const cache=new Map(),bones='Hips Spine Spine1 Spine2 Neck Head LeftShoulder LeftArm LeftForeArm LeftHand LeftUpLeg LeftLeg LeftFoot LeftToeBase RightShoulder RightArm RightForeArm RightHand RightUpLeg RightLeg RightFoot RightToeBase'.split(' ')
function fetchPart(i){if(!cache.has(i)){cache.set(i,null);files.bytes(rolls[i]).then(data=>{const v=new Uint8Array(data);cache.set(i,new Int16Array(v.buffer,v.byteOffset+34,(v.length-34)>>1));if(cache.size>10)for(const [k,a] of cache)if(a&&k!==i){cache.delete(k);break}}).catch(()=>cache.delete(i))}return cache.get(i)}
for(const i of [2200,2034,5151,6504])fetchPart(reels[i-1905][3])
const sat=x=>Math.min(1,Math.max(0,x))
function sample(row,second,u){const buf=fetchPart(row[3]);if(!buf)return null
 const start=row[4][second?1:0]??row[4][0],t=u*row[1]*row[2],v={};let off=start+22
 for(let j=0;j<22;j++){
 const n=buf[start+j];if(!n)continue
 let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;if(buf[off+m]<t)a=m;else b=m}
 const w=sat((t-buf[off+a])/Math.max(1,buf[off+b]-buf[off+a]));off+=n
 function q(i){const r=[];for(let k=0;k<4;k++)r.push(buf[off+4*i+k]/1000);const len=Math.hypot(...r)||1;return r.map(x=>x/len)}
 const l=q(a),r=q(b),sg=l.reduce((s,x,k)=>s+x*r[k],0)<0?-1:1,p=l.map((x,k)=>x*(1-w)+sg*w*r[k]),len=Math.hypot(...p)||1
 const [x,y,z,h]=p.map(x=>x/len)
 v[bones[j]]=[Math.asin(Math.min(1,Math.max(-1,2*(h*x-y*z)))),Math.atan2(2*(h*y+x*z),1-2*(x*x+y*y)),Math.atan2(2*(h*z+x*y),1-2*(x*x+z*z))];off+=4*n
 if(!j){v.pos=[0,1,2].map(k=>(buf[off+a*3+k]*(1-w)+buf[off+b*3+k]*w)/10000);off+=3*n}
 }return v}
export function take(f,b,d,all,layer,chosen,u,slot){let host=all[b.link],second=b.action===5&&host?.bout.action===3
 if(!second)host=f
 let a=host.bout,c=a.pilot?.corner,id=chosen,preview=false
 for(const h of all)if(h?.bout?.pilot?.player===me&&h.bout.pilot.corner.editing){const o=h.bout.pilot.corner;if(h!==f&&(!(o.duet||pairs121[o.preview])||b.slot!==(h.bout.slot?0:1)))continue
 second=h!==f;host=h;c=o;id=second&&!pairs121[o.preview]?o.previewB:o.preview;preview=true;const row=reels[o.preview-1905];if(!row)return false
 u=(time.now*(o.ratePreview||100)/100/Math.max(.1,row[1]))%1;u=(o.trimPreview[0]+u*((o.trimPreview[1]||100)-o.trimPreview[0]))/100;break}
 if(!preview){const card=loadout(a);if(card?.[1]>=1905){id=second&&card[7]?card[7]:card[1]}
 }
 if(!preview&&second&&a.move&&id>=1905){u=sat(1-a.commit/Math.max(.01,a.wind));const card=loadout(a);if(card?.[1]>=1905)u=(card[3]+u*(card[4]-card[3]))/100}
 const row=reels[id-1905];if(!row||!body74(id))return false
 if(row[3]===-1){if(!second||id>=first74&&(preview||loadout(a)?.[7]===id)){d.take43=[row[0],sat(u),false,host];d.performer.reel=id;d.performer.sample=sat(u);d.performer.receiving=false}return true}
 // Preview checks the exact bank key before the normal match fallback to the trailing hash.
 const key=row[0].replace(/^ROOT_([A-F0-9]{16})$/,'$1'),suffix=key.slice(-16)
 const previewHash=preview&&id<7908&&key.endsWith('_'+suffix)&&!bank43[key]&&!index44[key]&&bank43[suffix]
 d.take43=[preview&&pairs121[id]|| (previewHash?suffix:key),sat(u),second,host]
 d.performer.reel=id;d.performer.sample=sat(u);d.performer.receiving=second
 const p=sample(row,second,sat(u));if(!p)return true
 const paired=row[4].length===2,w=preview?.88:paired?.53:.44
 for(const j of bones){if(!p[j])continue;const q=p[j];layer(d,j,...q,w*(j==='Hips'?.33:/Leg|Foot/.test(j)&&!preview?.55:1))}
 if(p.pos){const base=sample(row,false,sat(u))?.pos||[0,0,0],origin=sample(row,false,0)?.pos||base,scale=d.size.y/1.85,angle=preview?-Math.PI/2:host.rotation.y,dx=(p.pos[0]-base[0]+(second?row[5][0]:0))*scale,dz=(p.pos[2]-base[2]+(second?row[5][2]:0))*scale
 if(preview){d.rotation=[0,angle+(second?Math.PI+row[6]*Math.PI/180:0),0];d.at.x=host.at.x-.35+(second?Math.max(.42,Math.min(1.38,dz)):0);d.at.z=host.at.z+Math.max(-.7,Math.min(.7,dx));d.at.y=host.bout.floorY+Math.max(-.44,Math.min(1.5,(p.pos[1]-origin[1]+(second?row[5][1]:0))*scale))}
 else if(second&&paired){const k=.32*Math.sin(Math.PI*sat(u));d.at.x+=k*Math.max(-.6,Math.min(.6,host.at.x-d.at.x-dx*Math.cos(angle)-dz*Math.sin(angle)));d.at.z+=k*Math.max(-.6,Math.min(.6,host.at.z-d.at.z+dx*Math.sin(angle)-dz*Math.cos(angle)));d.rotation.y+=k*row[6]*Math.PI/180;d.at.y+=k*Math.max(-.3,Math.min(.3,p.pos[1]-base[1]+row[5][1]))}}
 return true}
