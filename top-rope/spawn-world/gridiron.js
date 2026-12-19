import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8'
export const bounds=20
export const shader=material()
export function mesh(m,lod,o){const lid=o.gridiron===3
 build(m,g=>{
 function iron(){g.color(.38,.036,230);g.metalness(.57);g.roughness(.41)}
 function rod(a,b,r){g.cylinder(a,b,r,r,6)}
 for(let i=0;i<4;i++){
  g.save();g.rotate(0,i*Math.PI/2,0);g.translate(0,0,-5.08)
  iron();rod([-5.08,0,0],[5.08,0,0],.075)
  // Camera-side cutaway
  if(i!==2){
   rod([-5.08,3,0],[5.08,3,0],.088)
   for(let j=-2;j<=2;j++){
    let x=j*2.54;iron();rod([x,-.14,0],[x,3,0],.071)
    for(const y of [.24,2.7]){g.color(.82,.15,76);g.box([x-.084,y,-.084],[x+.084,y+.14,.084],.014)}
   }
   g.color(.55,.032,220)
   for(let j=-54;j<43;j++)for(const s of [-1,1]){
    const x=j*.12,y=Math.max(0,(-5.08-x)*2),z=Math.min(3,(5.08-x)*2)
    if(y<z)rod([s*(x+y*.5),y,.009*s],[s*(x+z*.5),z,.009*s],.009)
   }
  }
  g.restore()
 }
 if(lid){iron();for(let s of [-1,1])for(let i=-20;i<=20;i++){
  const d=i*.254;rod([d,3,Math.abs(d)*s],[d,3,s*5.08],.012);rod([s*5.08,3,d],[Math.abs(d)*s,3,d],.012)
 }
 for(let i=-4;i<=4;i++)rod([-5,3,i],[5,3,i],.019)
 }
 })}
