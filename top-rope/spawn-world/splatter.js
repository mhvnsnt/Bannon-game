// Ink laid in the weave, with directional satellites and a wet meniscus.
export const schema='bool',local=true,pointerEvents='none'
function press(){
 const page=new OffscreenCanvas(384,384),c=page.getContext('2d');let s=366
 function r(){s=s*16807%2147483647;return s/2147483647}
 function drop(x,y,l,w,a){
  c.fillStyle=['#930819','#850714','#71041a','#ab0d21'][Math.floor(r()*4)]
  c.beginPath();c.ellipse(x,y,l,w,a,0,Math.PI*2);c.fill()
  c.strokeStyle='#520517';c.lineWidth=1.3;c.stroke()
  if(w>6){c.beginPath();c.ellipse(x,y,l*.83,w*.81,a,4,4.52);c.strokeStyle='#d32033';c.stroke()}
 }
 for(let i=0;i<128;i++){
  const a=r()*6.283,d=26+135*r()**.83,u=r()**3*5+1.25
  drop(175+Math.cos(a)*d,192+Math.sin(a)*d*.9,u*(1+r()**4*3),u,a)
 }
 for(let i=0;i<24;i++){
  const a=r()*6.283,d=13+35*r()
  drop(171+Math.cos(a)*d,192+Math.sin(a)*d*.74,9+r()**3*53,3+r()*11,a)
 }
 drop(170,192,43,31,.07)
 for(let i=0;i<180;i++){c.fillStyle='#3a021964';c.fillRect(136+65*r(),174+34*r(),2,1)}
 return page
}
export const textures={cutInk:{source:press()}}
export function mesh(m){for(const i of [0,1,2,2,3,0])m.vertex(i===1||i===2?.5:-.5,0,i<2?-.5:.5)}
export const shader=`struct VertexOutput{at:vec3f,uv:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{var o:VertexOutput;o.at=toWorld(v.at,k);o.uv=v.at.xz+.5;return o;}
fn keep(c:VertexOutput)->bool{return (c.at.y<0. || max(abs(c.at.x),abs(c.at.z))<5.46) && cutInk(c.uv).a>.45;}
fn fragment(c:VertexOutput)->vec4f{return vec4f(cutInk(c.uv).rgb*.79,1.);}`
