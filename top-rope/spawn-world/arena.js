import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const halls100=having('dojo100','at')
export const schema='bool',bounds=80,shader=`fn hallVisible100()->bool{
 for(var i=0u;i<halls100_count();i++){let h=halls100_k(i);if(at_space(h)==1. && dojo100(h)>0.){return true;}}
 return false;
}`+material().replace('c.normal = worldNormal','if(hallVisible100()){c.at=vec3f(0.);} c.normal = worldNormal')
export function mesh(m,lod,t){const tLegacy99=!t.arena;build(m,g=>{
 function box(x,y,z,w,h,d){g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2])}
 for(let i=0;i<4;i++){
 g.color(.107,.018,238);if(tLegacy99)box(0,6,-22,44,21,1);box(0,-.74,-8.3,16.6,1,.32);g.quad([-9,-1.3,-9],[9,-1.3,-9],[22,5,-22],[-22,5,-22]);box(0,2,-16,32,1,1)
 for(let [z,y,w] of [[-8.12,-.31,16.2],[-15.45,2.17,31]]){
 g.save();g.emissive(.81,.16,81,1.35);box(0,y,z,w,.063,.04);g.emissive(.71,.13,183,1.1);box(0,y-.32,z,w,.052,.04)
 for(let x=-w/2+.3;x<w/2-.2;x+=.61)g.quad([x,y-.08,z],[x+.45,y-.08,z],[x+.29,y-.25,z],[x-.16,y-.25,z]);g.restore()}
 for(let j=-2;j<=2;j++){
 let x=j*5.7;g.color(.25,.035,218);box(x,3,-14,.14,7,.14);box(x,6,-14,2.2,.11,.11)
 for(let k=0;k<2;k++){g.color(...(k?[.78,.14,82]:j%2?[.43,.092,188]:[.24,.043,218]));let w=k?.33:.96,y=k?5.45:6;g.tri([x-w,y,-13.88+k*.02],[x+w,y,-13.88+k*.02],[x,k?4.3:2.75,-13.88+k*.02])}
 }
 for(let x of [-6.7,-3.1,3.1,6.7]){
 g.save();g.color(.26,.03,186);box(x,1.75,-9.65,.062,4.5,.062);box(x,3.63,-9.65,1.73,.065,.065)
 g.color(.21,.035,210);box(x,2.83,-9.6,1.54,1.58,.055);g.tri([x-.77,2.04,-9.6],[x+.77,2.04,-9.6],[x,1.4,-9.6]);g.emissive(.79,.133,80,.6)
 for(let d of [-1,1]){g.quad([x,3.33,-9.53],[x+d*.55,2.27,-9.53],[x+d*.29,2.27,-9.53],[x,2.91,-9.53]);box(x+d*.70,2.83,-9.55,.04,1.55,.03)}g.restore()}
 g.color(.26,.018,221);for(let y of [4.1,4.6])box(0,y,-11.7,23.4,.09,.12)
 for(let j=-18;j<18;j++){let x=j*.65;g.cylinder([x,j%2?4.1:4.6,-11.7],[x+.65,j%2?4.6:4.1,-11.7],.037,.037,6)}
 for(let x of [-9,-5,5,9])for(let dx of [-.42,0,.42]){g.save();g.color(.2,.02,240);g.cylinder([x+dx,4.26,-11.8],[x+dx,3.95,-11.3],.16,.205,10);g.emissive(.96,.06,193,9);g.cylinder([x+dx,3.95,-11.3],[x+dx,3.925,-11.26],.17,.17,12);g.restore()}
 g.rotate(0,1.570796327,0)
 }
})}
