import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=45,shader=material()
export function mesh(m,lod,t){const v=t.venue;build(m,g=>{
function box(x,y,z,w,h,d,l,c=.025,a=228){g.color(l,c,a);g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],.018)}
box(0,-.89,-8,6.2,.7,2.6,.24)
 if(!v){for(let j=0;j<4;j++){box(0,-1.28,8.66,18,.08,.68,.19);g.rotate(0,1.5707963,0)}}
if(!v)return
let seed=311;function r(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<4;i++){
 const z=v===1?(i%2?11:9):11.7
 box(0,2,z,24,7,.36,.19,.035,v===2?48:229)
 for(let x=-10;x<=10;x+=2){box(x,2,z-.2,.16,7,.22,.36);g.save();g.emissive(.9,.13,v===2?49:v===3?181:14,3);box(x,3.8,z-.36,1.61,.064,.08,.93);g.restore()}
 if(v===1){for(let x=-6.75;x<7;x+=.55){let y=-.93+r()*.21;g.save();g.translate(x,y,7+r()*.23);g.color(.29+r()*.35,.09,r()*320);g.cylinder([0,.6,0],[0,1.22,0],.15,.244,9);for(let s of [-1,1]){g.capsule([s*.105,.63,0],[s*.15,-.28,0],.092,6);g.capsule([s*.18,1.12,0],[s*.32,.73+r()*.99,-.24],.067,6)}g.color(.47+r()*.37,.09,44);g.sphere([0,1.405,0],.152,10);g.restore()}}
 if(v===2){for(let j=-2;j<3;j++){let x=j*4.4;for(let k=0;k<2+r()*2;k++){g.save();g.translate(x+r()*.38,k*1.22-.84,10.3);g.rotate(0,r()*.36-.2,r()*.18-.09);box(0,.12,0,3.87,.7,1.7,.39,.108,r()*65);box(.2,.7,0,2,.64,1.55,.24);for(let s of [-1,1]){box(s*.5+.18,.69,-.79,.9,.44,.05,.13);g.color(.12,.02,230);g.cylinder([s*1.23,0,-1],[s*1.23,0,-.76],.412,.412,16);box(s*1.7,.29,-.87,.32,.19,.07,.74,.11,71)}g.restore()}}}
 if(v===3){for(let x=-10;x<11;x+=2){for(let j=0;j<8;j++){box(x,j*.59-.89,10.2,2,.07,1.1,.39,.075,61);for(let k=-1;k<=1;k++){box(x+k*.62,j*.59-.6,10.2,.58,.48,.9,.32+r()*.32,.06,67);box(x+k*.62,j*.59-.6,9.74,.23,.11,.04,.81)}}}}
 g.rotate(0,Math.PI*.5,0)
}
})}
