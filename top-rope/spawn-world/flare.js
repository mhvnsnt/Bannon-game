import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool'
export const local=true
export const bounds=3
export const shader=material()
export function mesh(m){build(m,g=>{g.emissive(.94,.135,78,1.9);g.color(.96,.1,82);g.hull([[-.15,.03,0],[.46,0,0],[-.16,-.03,0],[-.32,0,.035],[-.32,0,-.035]])})}
