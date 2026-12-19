import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool',bounds=32,shader=material()
export function mesh(m,lod,t){if(!t.door38)return;let j=t.at.x===0?0:(t.at.x-200)/40;build(m,g=>{
function box(x,y,z,w,h,d){g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],.018)}
if(j){g.color(.22,.03,240);box(0,.45,7.85,16,.9,.27);for(let s of [-1,1]){g.color(.21,.024,235);box(s*8,3,0,.3,8,22);for(let n=0;n<6;n++){let z=n*3-6;g.color(.53,.03,241);box(s*7.7,2,z,.18,5,.14);g.save();g.emissive(.85,.08,j===3?33:195,2);box(s*7.52,3.7,z,.12,.14,2.7);g.restore()}}g.color(.29,.032,235);box(0,-.13,0,22,.25,22);g.color(.22,.033,251);box(0,3,-7,24,6,.4);for(let i=-7;i<=7;i++){g.color(.34,.032,236);box(i*1.32,2,-6.7,1.29,4,.21);g.color(.78,.13,80);box(i*1.5,.004,0,.04,.01,13)}
for(let s of [-1,1])for(let n=0;n<4;n++){let x=s*6,z=-5+n*3;g.color(.22,.034,245);if(j===1){box(x,.77,z,1.9,1.54,2.4);g.color(.61,.04,215);for(let a of [-1,1])box(x+a*.9,.78,z,.08,1.58,2.5);box(x,.85,z,2,.07,2.5)}else if(j===2){g.color(.43,.14,n*70);box(x,.65,z,4.3,.75,1.94);g.color(.18,.035,221);box(x+.12,1.23,z,2.4,.64,1.82);for(let a of [-1,1])for(let b of [-1,1])g.cylinder([x+a*1.36,.42,z+b*.8],[x+a*1.36,.42,z+b*1.04],.41,.41)}else{g.color(.38,.08,38);box(x,2,z,.75,4,.75);for(let a=0;a<12;a++)g.cylinder([x,0,z+a*.25],[x,2.6,z+a*.25],.022,.022)}}}
g.color(.13,.025,235);box(0,1.51,-5.44,3.5,3.1,.22);for(let s of [-1,1]){g.color(.43,.03,240);box(s*1.7,1.52,-5.16,.24,3.14,.52)}g.color(.81,.14,170);g.emissive(.77,.15,165,1.3);box(0,3.1,-5.19,3.67,.13,.36);for(let s of [-1,1]){box(s*1.54,1.54,-5.18,.05,3,.12);g.cylinder([s*.42,1.54,-5.26],[0,1.95,-5.26],.065,.065)}
})}
