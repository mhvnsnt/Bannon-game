export const schema='bool',bounds=80,attributes={dye:'float32x4'}
export function mesh(m){let seed=211;function r(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<4;i++)for(let j=0;j<17;j++){
 let z=9+j*.74
 for(let p=-z+.34;p<z-.25;p+=.66){let x=p+r()*.18,y=-1+j*.34+r()*.24+(j>9?.76:0),f=(.023+r()**4*.19)*(1-j*.055),s=Math.floor(r()*7),a=Math.cos(i*1.570796327),b=Math.sin(i*1.570796327),phase=x*.41+i*2+r(),col=s===0?[1,.53,.13]:s===1?[.07,.94,.85]:[.21,.42,.54]
 function quad(u,v,w,h,c,q,tilt=0,sw=w,zoff=0){for(let k of [0,1,2,2,3,0]){let t=k>1?1:0,d=x+u+(k===1||k===2?1:-1)*(t?sw:w)+tilt*t;m.vertex(a*d-b*(z-zoff),y+v+h*t,b*d+a*(z-zoff),c[0]*q,c[1]*q,c[2]*q,phase)}}
 let shoulder=.21+r()*.08,skin=[.95,.61,.39]
 quad(0,-.09,.17,.56,col,f*.29,0,shoulder*.78);quad(0,.47,shoulder*.78,.46,col,f,0,shoulder);quad(0,.93,shoulder,.11,col,f*1.18,0,.115)
 quad(0,1.02,.08,.13,skin,f*.68,0,.136);quad(0,1.15,.136,.14,skin,f);quad(0,1.29,.143,.079,col,f*.51,0,.088)
 for(let side of [-1,1])quad(.19*side,.91,.079,-.43,col,f*.56,.102*side,.05,-.015)
 if(r()<.51){let side=r()<.5?1:-1;quad(.2*side,.86,.082,.36,col,f,side*.15,.063,.02);quad(.35*side,1.22,.053,.33,skin,f,.04*side,.04,.02);if(r()<.14)quad(.39*side,1.52,.079,.15,[1,1,1],6,0,.079,.04)}
 }
 }}
export const shader=`struct VertexOutput {at:vec3f, dye:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput {var o:VertexOutput;let w=sin(camera.time*3.2+v.dye.w);o.at=toWorld(v.at,k)+vec3f(.055*w,.18*w*w,0);o.dye=v.dye.xyz;if(o.dye.x>2.){o.dye*=pow(max(0.,sin(camera.time*4.+v.dye.w*98.)),26.);}return o;}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.dye,1);}`
