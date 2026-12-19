export const schema={life:'f32',rgb:'vec3f'}
export const bounds=7,vertexCount=6,instances=64,pointerEvents='none'
export const pipeline={depthWriteEnabled:false,blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'}}}
export const shader=`struct VertexOutput{at:vec3f, puff:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let r=hash(i,45u);let a=clamp(plume_life(k)-r.x*.21,0.,1.);
 let q=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[v.vertexIndex%6u];let s=(.065+.36*a)*(.45+r.y);
 var o:VertexOutput;o.at=toWorld(vec3f((r.z-.5)*a*2.,(r.w-.4)*a*1.9,-min(1.,a*3.7)*size_z(k)*(.22+r.y*.88)/max(size_z(k),.1)),k)+(camera.right*q.x+camera.up*q.y)*s;
 o.puff=vec3f(q,(1.-a)*.64);return o;}
fn fragment(c:VertexOutput)->vec4f{let a=max(0.,1.-dot(c.puff.xy,c.puff.xy))*c.puff.z;return vec4f(plume_rgb(c.thing)*a,a);}`
export function step(t,dt){t.plume.life+=dt}
