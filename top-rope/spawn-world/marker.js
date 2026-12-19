import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool'
export const local=true
export const bounds=2
export const shader=material()
export function mesh(m){build(m,g=>{g.torus([0,0,0],[0,1,0],.69,.035,32)})}
