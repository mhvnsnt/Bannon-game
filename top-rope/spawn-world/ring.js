import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='bool',bounds=46
import {inks} from './trim29.js'
import {fabric} from './lane.js'
function paint(side){
 const canvas=new OffscreenCanvas(2048,side?192:2048),c=canvas.getContext('2d')
 c.scale(2,2)
 let seed=99;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function poly(col,...a){c.fillStyle=col;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.fill()}
 const ink='#274449',brass='#cf9746',cream='#ffe3a1'
 c.fillStyle=side?'#101820':'#b4c6c3';c.fillRect(0,0,1024,1024)
 if(side){
 c.translate(512,48);c.transform(1,0,-.21,1,0,0)
 for(let s of [-1,1]){c.save();c.scale(s,1);for(let j=0;j<6;j++){let x=205+43*j;poly(j===0?cream:'#ffb627',x,0,x+30,-39,x+64,-39,x+34,0,x+64,39,x+30,39)}c.restore()}
 c.textAlign='center';c.font='bold 82px sans-serif';c.lineWidth=3;c.fillStyle=cream;c.strokeStyle=cream;c.strokeText('TOP ROPE',0,30,374);c.fillText('TOP ROPE',0,30,374)
 }else{
 c.translate(512,512);c.strokeStyle='#60817f35';c.lineWidth=1.5
 for(let j=-448;j<=448;j+=32){c.strokeRect(-448,j,896,0);c.strokeRect(j,-448,0,896)}
 function arc(r,w,col,a=0,b=6.29){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke()}
 for(let i=0;i<4;i++){
 c.fillStyle=ink;c.fillRect(-410,-472,820,4);c.fillRect(-345,-465,690,1.5)
 poly(ink,-430,-430,-430,-265,-415,-310,-415,-415,-310,-415,-265,-430)
 for(let j=0;j<4;j++){let x=-295+j*29;poly(brass,x,-415,x+21,-415,x-12,-396,x-33,-396)}
 arc(282,11,ink,.04,1.43);arc(296,3,ink,.32,1.65);arc(264,4,brass,.15,1.44);arc(301,11,brass,.05,.31)
 for(let j=0;j<30;j++)arc(317,j%5?6:22,ink,j*.05236,j*.05236+.007)
 c.fillStyle=ink;c.fillRect(-390,-1,780,2);c.rotate(Math.PI/2)
 }
 poly(ink,-215,133,0,-247,78,-109,27,-79,0,-128,-144,133)
 poly(ink,36,-63,87,-93,215,133,144,133)
 poly(brass,-117,148,-71,66,158,-41,186,-3)
 poly(ink,-47,141,0,67,47,141,0,211)
 poly(brass,-10,125,0,105,10,125,0,148)
 c.fillStyle=ink;c.font='italic bold 17px sans-serif';c.textAlign='center';c.fillText('B R O K E N    /    A R C H I T E C T',0,386)
 for(let i=0;i<42000;i++){c.fillStyle=i%2?'#ffffff28':'#1a343326';c.fillRect(rand()*1024-512,rand()*1024-512,rand()**9*9+1,rand()*2)}
 for(let i=0;i<240;i++){c.globalAlpha=.064;arc(110*rand()+20,rand()*6,ink,rand()*6,rand()*6);c.translate(rand()*40-20,rand()*40-20)}
 }
 return canvas
}
export const textures={ownerFloor:{source:fabric[4]},ownerMat:{source:fabric[5]},ringPrint:{source:paint(false)},ringSkirt:{source:paint(true)}}
export const surfaces={ringside:'cdn/texture-black-padded-rubber-interlocking-floor-tiles.png.pbr.json'}
export const shader=material(surfaces,textures).replace('c.normal = worldNormal',`
 if(abs(c.at.y)<.001 && max(abs(c.at.x),abs(c.at.z))<5.6){var dy=spring52_deck(k);var slope=vec2f(0.);for(var i=0u;i<4u;i++){let a=c.at.xz-vec2f(spring52_x(k,i),spring52_z(k,i));let d=spring52_sink(k,i)*exp(-1.65*dot(a,a));dy+=d;slope+=3.3*d*a;}c.at.y+=clamp(dy,-.08,.08);c.normal=normalize(vec3f(slope.x,1.,slope.y))*sign(v.normal.y);}else{c.normal=worldNormal(v.normal.xyz,k);} c.material = worldNormal`).replace('c.material = worldNormal(v.normal.xyz, k);','')
export function mesh(m,lod,t){const part=i=>Math.floor((t.trim29||0)/5**(i-1))%5;const bare=t.venue===1||t.venue===3;build(m,g=>{
 const dark=[.21,.026,233],gold=[.82,.152,82],steel=[.48,.03,209]
 function box(x,y,z,w,h,d,b,col){g.color(...col);g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],b)}
 if(part(6)){g.save();g.color(...inks[part(6)]);g.texture('ownerFloor');g.quad([-14,-1.235,-14,0,0],[14,-1.235,-14,1,0],[14,-1.235,14,1,1],[-14,-1.235,14,0,1]);g.restore()}
 g.save();g.surface('ringside',3);g.box([-14,-1.4,-14],[14,-1.24,14]);g.restore()
 if(t.six36){for(let i=0;i<6;i++){
 const r=5.65,d=r*.8660254,x=r/2;g.save();g.color(null);g.texture('ringPrint');let uv=(x,z)=>[x,0,z,.5+x/11.3,.5+z/11.3];const a=i*Math.PI/3;function pt(u){return [u,0,d,.5+(u*Math.cos(a)+d*Math.sin(a))/11.3,.5+(d*Math.cos(a)-u*Math.sin(a))/11.3]}
 g.tri(uv(0,0),pt(-x),pt(x));g.restore();box(0,-.63,d-.055,r,1.23,.11,.023,dark);box(0,-.16,d,r,.075,.055,.01,gold);box(x,.88,d,.23,1.82,.23,.03,dark);box(x,1.8,d,.25,.06,.25,.02,gold)
 for(let y of [.52,1,1.48]){box(x-.08,y,d-.13,.43,.38,.44,.075,dark);box(x-.08,y,d-.13,.45,.08,.46,.03,gold)}g.rotate(0,Math.PI/3,0)
 }return}
 box(0,-.65,0,10.98,1.18,10.98,.045,dark);box(0,-.124,0,11,.08,11,.038,[.69,.026,192]);g.save();if(part(1))g.color(...inks[part(1)]);g.texture(part(1)?'ownerMat':'ringPrint');const node=(i,j)=>[(i-24)*.2275,0,(j-24)*.2275,i/48,j/48];for(let i=0;i<48;i++)for(let j=0;j<48;j++)g.quad(node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1));g.restore()
 for(let i=0;i<4;i++){
 g.save();if(part(4))g.color(...inks[part(4)]);g.texture(part(4)?'ownerMat':'ringSkirt');g.quad([-5.46,-.18,5.5,0,0],[5.46,-.18,5.5,1,0],[5.46,-1.16,5.5,1,1],[-5.46,-1.16,5.5,0,1]);g.restore()
 if(part(5))box(0,-.69,8.04,16,1,.12,.04,inks[part(5)])
 if(i===2){if(part(7))for(const s of [-1,1])box(s*4,1.4,10.8,2,5,.4,.06,inks[part(7)]);if(part(8)){box(0,4.5,10.9,9,3,.35,.08,dark);g.save();g.emissive(...inks[part(8)],1.6);for(let n=-8;n<=8;n++)box(n*.5,4.5,10.6,.41,1.3+Math.cos(n)*.9,.1,.03,inks[part(8)]);g.restore()}}
 g.roughness(.36);box(0,-1.17,5.49,10.94,.034,.04,.009,gold)
 for(let j=-10;j<=10;j++){g.color(...steel);g.cylinder([j*.51,-.11,5.498],[j*.51,-.11,5.51],.024,.022,8)}
 if(!bare&&!t.sleeves){
 box(5,.9,5,.28,1.8,.28,.045,dark);box(5,1.8,5,.31,.068,.31,.028,gold);box(5,.07,5,.48,.14,.48,.03,steel)
 for(let y of [.52,1,1.48]){
 if(y===1.48&&(t.buckles.open&(1<<i))){g.color(...steel);g.torus([4.75,y,4.75],[1,0,-1],.12,.036,20);g.cylinder([4.75,y,4.75],[5,y,5],.046,.06);continue}
 g.save();g.translate(4.81,y,4.81);g.rotate(0,.7854,0);box(0,0,0,.72,.39,.37,.089,part(3)?inks[part(3)]:dark);box(0,0,0,.15,.403,.384,.05,gold);g.restore()
 }
 }
 g.rotate(0,Math.PI/2,0)
 }
},surfaces,textures)}
