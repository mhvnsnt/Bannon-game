import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool'
export const bounds=18
export const shader=material()
export function mesh(m,lod,t){const id=t.plate||0;build(m,g=>{
 function dark(){g.color(...[[.17,.02,235],[.42,.16,22],[.88,.02,72],[.26,.11,283]][id%4]);g.roughness(.45);g.metalness(.3);g.emissive(0,0,0,0)}
 function gold(){g.color(...[[.82,.17,82],[.85,.02,234],[.66,.14,44]][Math.floor(id/4)%3]);g.roughness(.23);g.metalness(.76);g.emissive(.92,.17,87,.52)}
 dark();g.box([-7.4,-1,-.2],[7.4,1,.06],.16)
 for(let s of [-1,1]){
  for(let i=0;i<7;i++){gold();g.sphere([s*(5.4+i*.28),.4,.08],.09,8);g.sphere([s*(5.4+i*.28),-.4,.08],.09,8)}
  g.save();g.translate(s*4,0,.1);g.rotate(0,0,.785);gold();g.box([-1,-1,-.1],[1,1,.15],.12);dark();g.box([-.8,-.8,.1],[.8,.8,.19],.07);gold();g.box([-.55,-.55,.18],[.55,.55,.26],.05);g.restore()
 }
 for(let i=0;i<4;i++){if(i%2)dark();else gold();const r=3.12-i*.18;g.cylinder([0,0,i*.16],[0,0,.18+i*.16],r,r,[10,32,6][Math.floor(id/12)%3])}
 gold();for(let i=0;i<30;i++){let a=i*.20944;g.sphere([Math.cos(a)*2.75,Math.sin(a)*2.75,.43],.075,8)}
 function line(x,y,X,Y,r){g.save();g.translate((x+X)*.5,(y+Y)*.5,.72);g.rotate(0,0,Math.atan2(Y-y,X-x));const l=Math.hypot(x-X,y-Y)*.5;g.box([-l,-r,0],[l,r,.22],.04);g.restore()}
 for(let s of [-1,1]){line(s*1.6,-1.25,0,1.64,.21);line(s*2,-.56,s*.75,1.65,.09)}line(-.57,-.44,.91,-.44,.15);line(-.9,-1.13,.24,-1.13,.13)
})}
