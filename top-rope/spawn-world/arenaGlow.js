export const schema='bool',bounds=60,attributes={fade:'float32x2'}
export const pipeline={depthWriteEnabled:false,blend:{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}}}
export function mesh(m){for(let x of [-9,-5,5,9])for(let k of [0,1,2,2,3,0]){let t=k>1?1:0,s=k===1||k===2?1:-1;m.vertex(x*(1-.71*t)+s*(.7+2*t),4-4*t,-11.22+6*t,s,t)}}
export const shader=`struct VertexOutput{at:vec3f,fade:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{var o:VertexOutput;o.at=toWorld(v.at,k);if(hallVisible100()){o.at=vec3f(0.);}o.fade=v.fade;return o;}
fn fragment(c:VertexOutput)->vec4f{let a=max(0.,1.-abs(c.fade.x));return vec4f(vec3f(.055,.113,.124)*a*a*pow(1.-c.fade.y,2.),0);}`
