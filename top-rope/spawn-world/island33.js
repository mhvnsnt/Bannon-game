import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const local=true,schema='bool',bounds=125,shader=material()
spawn({island33:true,at:[1,130,0,0],size:[1,1,1],passable:true})
export function mesh(m){build(m,g=>{
function box(x,y,z,w,h,d){g.box([x-w,y-h,z-d],[x+w,y+h,z+d],.04)}
g.color(.46,.09,217);box(0,-1.85,0,75,.1,75);g.color(.72,.09,72);g.cylinder([0,-2,0],[0,-.19,0],15,11,42);g.color(.39,.045,40);box(0,-.12,0,5.75,.1,5.75)
for(let i=-16;i<=16;i++){g.color(.59+.03*Math.sin(i*8),.09,57);box(0,-.041,i*.34,5.65,.04,.166)}
for(let i=0;i<15;i++){let x=Math.cos(i*2.4)*10,z=Math.sin(i*2.4)*10;if(z>1&&Math.abs(x)<8)continue;g.save();g.translate(x,0,z);g.color(.36,.06,57);g.cylinder([0,-.3,0],[.6,4,0],.21,.11,9);for(let j=0;j<9;j++){g.rotate(0,.698,0);g.color(.48+.08*Math.sin(j),.11,156);g.tube([[0,4,0],[1,4.45,.1],[2,4.16,.22],[2.7,3.4,.31]],[[.06,.04],[.44,.06],[.31,.055],[.01,.01]],6)}g.restore()}
for(let i=-2;i<=2;i++){g.color(.35,.04,37);box(i*1.68,2,-7,.32,2,.35);g.color(.77,.15,65);box(i*1.68,3.8,-7,.43,.25,.45)}g.color(.42,.13,25);box(0,4.4,-7,4.8,.3,.9);g.color(.85,.14,77);g.torus([0,3,-6.44],[0,0,1],1.14,.11,40)
for(let i=-12;i<=12;i++){g.color(.33,.04,235);g.sphere([i*3,-1,-27+Math.cos(i)*5],[4,3+3*Math.cos(5*i)+1,4],9)}
})}
