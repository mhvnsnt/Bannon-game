import {ropes113} from './mount113.js'
import {fabric113} from './fit113.js'
export const textures={strand113:fabric113.strand113}
import {ferrule} from './ringwork.js'
import {inks} from './trim29.js'
import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=24,shader=`
fn springAt(p:vec3f,k:Thing)->vec3f{
 if((cord(k)>0. && cord(k)<4.) || abs(p.x)>=4.31){return p;}
 let x=clamp(8.+8.*p.x/4.31,0.,15.999);
 let i=u32(round((p.y-.52)/.48))*17u+u32(x);
 let flex=mix(tension_bow(k,i),tension_bow(k,i+1u),fract(x));
 return p+vec3f(0.,-.056*(1.-pow(abs(p.x/4.31),2.))-.19*abs(flex),flex);
}
`+material({},textures).replace('toWorld(v.at, k)','toWorld(springAt(v.at,k), k)')
export function mesh(m,lod,t){const n=t.cord
 build(m,g=>{
 if(n===1||n===3||n>=7)return
 for(const y of [.52,1,1.48]){
  if(n===0&&!t.trim29&&t.size.x>.9){ropes113(g,y);continue}
  if(n!==2){g.roughness(.42);g.color(...inks[t.trim29||0]);if(n===4)g.color(.68,.02,220);if(n===5)g.emissive(.71,.17,45,2);const r=t.rotation.y===0?.021:.035
   const rings=[];for(let i=-32;i<=32;i++)rings.push([4.31*i/32,r]);g.save();g.smooth(.98);ferrule(g,0,y,5,1,rings,14);g.restore()
   if(n===4){g.color(.74,.03,230);g.metalness(.8);for(let j=-20;j<=20;j++){let x=j*.205;g.torus([x,y,5],[1,0,0],.04,.012,8);for(let d of [-1,1])g.cylinder([x-.053,y-.08,5-.04*d],[x+.053,y+.08,5+.04*d],.014,.003,6)}g.metalness(0)}
   if(n===6)for(let j=-8;j<=8;j++){let x=j*.49;g.color(.24,.03,240);g.cylinder([x-.113,y,5],[x+.113,y,5],.063,.063,10);g.color(.9,.17,76);g.cylinder([x-.07,y,5],[x+.07,y,5],.066,.066,10)}g.emissive(0,0,0,0)}
  else for(let j=-4;j<=4;j++){
   const x=j*.966;g.emissive(.98,.046,195,2.65);g.color(.99,.015,183);g.cylinder([x-.47,y,5],[x+.47,y,5],.051,.051,14)
   g.emissive(0,0,0,0);g.color(.37,.03,228);g.cylinder([x+.44,y,5],[x+.527,y,5],.069,.069,10)
  }
  for(const s of [-1,1]){
   g.save();g.color(.24,.032,222);g.roughness(.48)
   ferrule(g,0,y,5,s,[[4.35,.045],[4.42,.056],[4.5,.059],[4.58,.068],[4.85,.073],[4.93,.07]])
   g.color(.39,.032,215)
   for(const d of [4.51,4.55])ferrule(g,d*s,y,5,s,[[0,.058],[.006,.071],[.019,.071],[.024,.06]])
   g.metalness(.67);g.roughness(.24);g.color(.71,.025,207)
   ferrule(g,0,y,5,s,[[4.31,.02],[4.31,.05],[4.319,.056],[4.389,.056],[4.396,.05]])
   g.color(.31,.018,240);ferrule(g,0,y,5,s,[[4.34,.057],[4.351,.057]])
   g.restore()
  }
 }
 },{},textures)}
