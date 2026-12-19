import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool'
export const shader=material()
export function mesh(m){build(m,g=>{g.metalness(.7);g.roughness(.23);g.emissive(.9,.14,75,.65);g.hull([[-.5,.2,0],[.48,.05,0],[.1,-.26,0],[-.18,.03,.09]])})}
