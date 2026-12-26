// Two banks of individually offset, keyed spectator portraits. Keep the outer
// aisles clear on each rake and let the existing house trusses silhouette them.
export const schema='bool',bounds=80,attributes={seatUV:'float32x2',wash:'float32x4'}
export const textures={spectator74:{source:'cdn/value.0b82921c3e2148f7951c13e41ec6dfeee7a67e4da41608884ae8967f29ebb494.png'}}
// 76: the original portrait pass remains archived; the venue toggle drives the skinned audience.
export function archive74(m){
 let seed=211;function r(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<4;i++){
  const a=Math.cos(i*Math.PI/2),b=Math.sin(i*Math.PI/2)
  for(let j=0;j<17;j++){
   const z=8.84+j*.74, recent=[]
   for(let p=-z+.36+r()*.32;p<z-.18;p+=.486){
    const x=p+r()*.06,depth=z+r()*.17
    if(Math.abs(Math.abs(x)-z*.46)<.53)continue
    let id
    do {id=Math.floor(r()*20)}while(recent.includes(id)||id===7||id===2||id===8)
    recent.push(id);if(recent.length>10)recent.shift()
    const y=-.94+j*.359+r()*.16,h=1.32+r()*.23,w=.335+r()*.051
    const phi=r()*31,flip=r()<.5,q=(.28+.42*r())*(1-.047*j)*(.73+.27*Math.sin(x*1.4+j*.51)),warm=r()
    for(const k of [0,1,2,2,3,0]){
     const t=k>1?1:0,s=k===1||k===2?1:0,dx=(s*2-1)*w,angle=.72*Math.atan2(x,depth),d=x+dx*Math.cos(angle),faceZ=depth-dx*Math.sin(angle)
     m.vertex(a*d-b*faceZ,y+t*h,b*d+a*faceZ,(id%10+.01+.98*(flip?1-s:s))*.1,(Math.floor(id/10)+.01+.98*(1-t))*.5,q*(.59+.53*warm),q*.94,q*(1.43-.51*warm),phi)
    }
   }
  }
 }
}
export const archivedShader74=`struct VertexOutput{at:vec3f,uv:vec2f,wash:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let phase=v.wash.a;
 let lean=sin(camera.time*(1.4+fract(phase)*2.)+phase);
 let top=1.-fract(v.seatUV.y*2.);
 o.at=toWorld(v.at,k)+vec3f(.032*lean,.048*sin(phase+camera.time*4.),.023*lean)*top;
 o.uv=v.seatUV;o.wash=v.wash.rgb;return o;
}
fn keep(c:VertexOutput)->bool{return spectator74(c.uv).a>.52;}
fn fragment(c:VertexOutput)->vec4f{
 let pic=textureSample(spectator74,linearSampler,c.uv);
 return vec4f(pic.rgb*c.wash*smoothstep(.025,.65,1.-fract(c.uv.y*2.))+vec3f(.001,.002,.004),1.);
}`
