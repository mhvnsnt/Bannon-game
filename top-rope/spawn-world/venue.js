import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
import {textures as audience} from './arenaFans.js'
export const textures={...audience,standFloor74:{source:'cdn/value.325bcd6fa9681a5b86b5e92ff7888c786559ed7a5d66b80310947e5d654bd0c3.png'}}
export const schema='u8',bounds=65,shader=material({},textures).replace('c.normal = worldNormal','if(hallVisible100()){c.at=vec3f(0.);} c.normal = worldNormal')
export function mesh(m,lod,t){const v=t.venue;build(m,g=>{
function box(x,y,z,w,h,d,l,c=.025,a=228){g.color(l,c,a);g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],.018)}
box(0,-.89,-8,6.2,.7,2.6,.24)
 if(!v){for(let j=0;j<4;j++){box(0,-1.265,8.66,18,.08,.68,.19);
 // Aisles on the same pitch as the fighting surface; sta_ground from the supplied arena kit.
 g.save();g.texture('standFloor74');g.color(.56,.031,237)
 for(let side of [-1,1])for(let n=0;n<34;n++){
  let z=8.61+n*.37,x=z*side*.46,y=-1.30+(z-8.24)*.485
  g.quad([x-.48,y,z,0,0],[x+.48,y,z,1,0],[x+.48,y,z+.37,1,.38],[x-.48,y,z+.37,0,.38]);
  g.quad([x-.48,y,z,0,.38],[x+.48,y,z,1,.38],[x+.48,y-.18,z,1,.57],[x-.48,y-.18,z,0,.57]);
 }
 g.restore();g.rotate(0,1.5707963,0)}}
if(!v)return
let seed=311;function r(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<4;i++){
 const z=v===1?(i%2?11:9):11.7
 box(0,2,z,24,7,.36,.19,.035,v===2?48:229)
 for(let x=-10;x<=10;x+=2){box(x,2,z-.2,.16,7,.22,.36);g.save();g.emissive(.9,.13,v===2?49:v===3?181:14,3);box(x,3.8,z-.36,1.61,.064,.08,.93);g.restore()}
 if(v===1){
  if(false){g.save();g.texture('spectator74');g.color(.64,.024,223)
  for(let x=-6.66;x<6.9;x+=.49){
   let id=[0,1,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19][Math.floor(r()*17)],u=id%10*.1,v0=Math.floor(id/10)*.5,z=7+r()*.22,y=-.98+r()*.21
   g.quad([x-.36,y,z,u+.001,v0+.495],[x+.36,y,z,u+.099,v0+.495],[x+.36,y+1.54,z,u+.099,v0+.005],[x-.36,y+1.54,z,u+.001,v0+.005])
  }
  g.restore()}box(0,-.87,6.93,13.86,.72,.084,.19)
 }
 if(v===2){for(let j=-2;j<3;j++){let x=j*4.4;for(let k=0;k<2+r()*2;k++){g.save();g.translate(x+r()*.38,k*1.22-.84,10.3);g.rotate(0,r()*.36-.2,r()*.18-.09);box(0,.12,0,3.87,.7,1.7,.39,.108,r()*65);box(.2,.7,0,2,.64,1.55,.24);for(let s of [-1,1]){box(s*.5+.18,.69,-.79,.9,.44,.05,.13);g.color(.12,.02,230);g.cylinder([s*1.23,0,-1],[s*1.23,0,-.76],.412,.412,16);box(s*1.7,.29,-.87,.32,.19,.07,.74,.11,71)}g.restore()}}}
 if(v===3){for(let x=-10;x<11;x+=2){for(let j=0;j<8;j++){box(x,j*.59-.89,10.2,2,.07,1.1,.39,.075,61);for(let k=-1;k<=1;k++){box(x+k*.62,j*.59-.6,10.2,.58,.48,.9,.32+r()*.32,.06,67);box(x+k*.62,j*.59-.6,9.74,.23,.11,.04,.81)}}}}
 g.rotate(0,Math.PI*.5,0)
}
},{},textures)}
