export const schema='bool'
export const bounds=22
import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const shader=material()
export function mesh(m){build(m,g=>{
 g.color(.53,.035,230);g.metalness(.67);g.cylinder([0,4,0],[0,61,0],.09,.09,8)
 g.color(.85,.14,82);g.torus([0,3.75,0],[0,0,1],.75,.15,16)
 for(const s of [-1,1])g.cylinder([0,3.6,0],[s*5,1,0],.085,.085,8)
})}
