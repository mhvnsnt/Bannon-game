import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool',bounds=5,shader=material()
export function mesh(m){build(m,g=>{
 g.color(.21,.02,215);g.box([-.79,.16,-1.13],[.79,.24,1.13],.03)
 for(let i of [-1,1]){g.color(.41,.085,174);g.box([-.79,.22,i*1.1-.04],[.79,1.24,i*1.1+.04],.026);g.box([i*.75-.04,.22,-1.14],[i*.75+.04,1.24,1.14],.03);g.color(.6,.03,195);g.box([i*.75-.065,1.21,-1.18],[i*.75+.065,1.3,1.18],.02);for(let j of [-1,1]){g.color(.16,.02,230);g.cylinder([i*.6,.13,j*.86],[i*.7,.13,j*.86],.13,.13,14);g.color(.8,.14,80);g.box([i*.8-.015,.56,j*.86-.08],[i*.8+.015,.91,j*.86+.08],.01)}}
})}
