// One local burst. Trajectories, tumble and sparkle stay on the GPU.
export const schema={kind:'u8',age:'f32',seed:'u16',force:'f32'},local=true,bounds=14,pointerEvents='none'
export const attributes={chipNo:'float32'}
export function mesh(m){for(let n=0;n<84;n++)for(const i of [0,1,2,2,3,0])m.vertex(i===1||i===2?.5:-.5,i<2?-.5:.5,0,n)}
export const shader=`struct VertexOutput{at:vec3f,pigment:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let seed=u32(chips_seed(k));let n=u32(v.chipNo);
 let h=hash(n,seed);let r=hash(n+194u,seed);
 let glass=chips_kind(k)==1.;let wood=chips_kind(k)==2.;let red=!glass&&!wood;
 let t=chips_age(k);let force=chips_force(k);
 let angle=h.x*6.2832;let a=vec2f(cos(angle),sin(angle));
 let speed=(.57+3.64*h.y)*select(1.,.64+force*.4,red);
 let up=select(1.2+6.*h.z,.1+4.*h.z,red);
 let vel=vec3f(a.x*speed,up,a.y*speed);
 let center=toWorld(vec3f(0.),k);
 let span=select(.26,2.38,glass);
 let offset=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),glass&&abs(center.x)>abs(center.z));
 var p=center+vel*t+offset*(r.w-.5)*span;
 p.y+=.23*(r.x-.5)-10.2*t*t;
 let floorY=select(.034,-1.21,max(abs(p.x),abs(p.z))>5.46);
 let alive=select(0.,1.,p.y>floorY);
 let blink=pow(max(0.,sin(23.*t+angle)),12.);
 let spin=angle+t*(r.z-.5)*39.;
 var dir=vec2f(cos(spin),sin(spin));
 var len=.04+.24*r.x*r.x;var wide=.014+.048*r.y;
 var col=vec3f(.76,1.85,2.52)+vec3f(4.,5.,5.)*blink;
 if(wood){len*=1.64;wide*=1.58;col=mix(vec3f(.21,.059,.015),vec3f(1.09,.55,.17),r.y);}
 if(red){
  let fall=vel-vec3f(0.,20.4*t,0.);
  dir=normalize(vec2f(dot(camera.right,fall),dot(camera.up,fall))+.0001);
  wide=(.022+.052*r.y)*(.87+force*.36);len=wide*(1.2+3.7*r.z*exp(-3.*t));
  col=mix(vec3f(.21,.001,.006),vec3f(.73,.004,.024),h.w);
 }
 let uv=v.at.xy;
 let q=(dir*uv.x*len+vec2f(-dir.y,dir.x)*wide*uv.y*(1.-uv.x*1.38))*alive;
 o.at=p+camera.up*q.y+camera.right*q.x;
 o.pigment=col*(.92+uv.y*.78);return o;
}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.pigment,1.);}`
