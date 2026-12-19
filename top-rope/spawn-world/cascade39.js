import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',shader=material(),bounds=6
export function mesh(m,lod,t){let k=t.cascade39;if(!k)return;build(m,g=>{
 g.color(.32,.03,248);g.metalness(.71);for(const s of [-1,1]){g.cylinder([s*.74,0,0],[s*.74,2,0],.05,.05);for(let i=0;i<15;i++)g.torus([s*.74,1.68-i*.08,-i*.085],i%2?[1,0,0]:[0,0,1],.058,.013,10)}
 if(k<2){g.color(.48,.1,51);g.box([-.68,.04,-.05],[.68,1.87,.05],.025);g.color(.76,.1,78);for(let i of [.17,1.68])g.box([-.71,i,.05],[.71,i+.08,.09],.01);g.sphere([.5,.95,.13],.073)}
 if(k<3){g.color(.91,.05,190);for(let i=-4;i<=4;i++)g.cylinder([i*.145,.25,-.15],[i*.145,1.64,-.15],.043,.043)}
 g.color(.73,.1,189);if(k<4){g.opacity(.55);g.box([-.75,.56,-1.46],[.75,.6,-.15],.012)}else for(let i=0;i<38;i++){let x=Math.cos(i*17)*1.3,z=Math.sin(i*11)-.72;g.tri([x,.02,z],[x+.13,.03,z+.21],[x-.13,.05,z+.12])}
})}
