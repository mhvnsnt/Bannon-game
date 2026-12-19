import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',shader=material(),bounds=5
export function mesh(m,lod,t){if(t.pane38!==1)return;build(m,g=>{g.color(.47,.03,206);g.metalness(.65);for(let x of [-1.25,1.25]){g.box([x-.06,0,-.68],[x+.06,.95,.68],.021);g.color(.78,.13,72);g.box([x-.07,.76,-.69],[x+.07,.85,.69],.01)}g.color(.84,.08,189);g.opacity(.46);g.box([-1.34,.95,-.71],[1.34,1,.71],.012);g.opacity(.87);for(let z of [-.7,.7])g.box([-1.34,.95,z-.01],[1.34,1,z+.01])})}
