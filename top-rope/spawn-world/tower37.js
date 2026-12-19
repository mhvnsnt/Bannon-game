import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=16,shader=material()
export function mesh(m,lod,t){const i=t.tower37;if(!i)return;build(m,g=>{let h=i===1?6.096:4.15,w=i===1?.42:1.35;g.metalness(.47);g.roughness(.37);for(let s of [-1,1]){for(let j of [-1,1]){g.color(.41,.035,245);g.cylinder([s*w,0,j*.84],[s*w,h,j*.23],.069,.058,12)}for(let k=1;k<h/.31;k++){let y=k*.31,z=s*(.84-y/h*.61);g.color(.67,.04,223);g.cylinder([-w,y,z],[w,y,z],.036,.036,10)}}g.color(.29,.03,231);g.box([-w-.1,h-.17,-.46],[w+.1,h,.46],.035);g.color(.82,.155,79);for(let j=-w;j<w;j+=.19)g.box([j,h-.16,.455],[j+.087,h,.47])})}
