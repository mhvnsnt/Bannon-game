import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=5,shader=material()
export function mesh(m,lod,t){const v=t.tear36;if(!v)return;build(m,g=>{
 g.color(.19,.02,236);g.box([-1.51,.002,-1.51],[1.51,.009,1.51]);for(let j=-7;j<=7;j++){
 if(v<3||Math.abs(j)>5){g.color(.53+.045*Math.cos(j*41),.085,64);g.box([-1.48,.01,j*.199-.095],[1.48,.035,j*.199+.095],.009);for(let s of [-1,1]){g.color(.32,.02,232);g.cylinder([1.39*s,.035,j*.199],[1.39*s,.039,j*.199],.02,.02,7)}}else{g.color(.58,.03,220);g.cylinder([-1.48,.025,j*.19],[1.48,.025,j*.19],.015,.015,6);g.cylinder([j*.26,.025,-1.12],[j*.26,.025,1.12],.015,.015,6)}
 if(v===1){g.color(.72,.032,190);g.box([-.37+.23*Math.sin(j),.036,j*.199-.1],[1.49,.043,j*.199+.1])}}
})}
