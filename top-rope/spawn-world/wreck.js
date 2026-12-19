import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=5,shader=material()
export function mesh(m,lod,t){build(m,g=>{
 const k=t.wreck
 for(let j=0;j<(k===1?22:66);j++){
 let a=j*2.4,r=Math.sqrt(j)*.14,x=r*Math.cos(a),z=r*Math.sin(a)
 if(k===1){g.color(.34,.128,18);g.sphere([x*.73,.004,z*.6],[j===0?.28:.03+.1*Math.cos(a)**4,.006,j===0?.19:.07],10)}
 else{g.save();g.translate(x,.014,z);g.rotate(0,j*17,0);g.color(.86,.04,193);g.box([-.018,-.01,-.05],[.023,.012,.05+.07*Math.sin(a)**4],.005);g.restore()}
 }
})}
