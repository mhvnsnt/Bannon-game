import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const local=true,schema='bool',bounds=90,shader=material()
export function mesh(m){build(m,g=>{
 for(let k=0;k<3;k++){
 g.save();g.rotate(0,k===0?0:k===1?1.571:-1.571,0)
 for(let j=-9;j<=9;j++){
 const x=j*1.5,h=2.9+Math.cos(51*j+4*k)*1.7+Math.sin(j*2.7)*.58
 g.color(.175,.043,252);g.box([x-.73,-1,-13.2],[x+.73,h,-12],.08)
 g.color(.28,.04,245);g.box([x-.57,h,-13],[x+.57,h+.3,-12.13],.04)
 g.save();g.emissive(.78,.11,j%3?194:68,1.3)
 for(let v=0;v<h-.4;v+=.35)for(let t=-2;t<3;t++)if(Math.sin(v*15+j*42+t)>-.16)g.box([x+t*.24-.08,v,-11.99],[x+t*.24+.08,v+.14,-11.95])
 if(j%3===0){g.cylinder([x,h,-12.3],[x,h+1.6,-12.3],.03,.016,8);g.sphere([x,h+1.6,-12.3],.07,8)}g.restore()
 }
 g.restore()}
})}
