export const shader=`
struct Lit { color: vec3f, at: vec3f, normal: vec3f, roughness: f32, metalness: f32, emissive: vec3f }
fn environment(d:vec3f)->vec3f {return vec3f(.072,.1,.14)*(.68+.38*d.y);}
fn sky(d:vec3f)->vec3f {if(camera.at.x>85.){return mix(vec3f(1.,.43,.18),vec3f(.055,.22,.48),smoothstep(-.05,.48,d.y));}return vec3f(.002,.005,.013);}
fn hazed(color:vec3f, at:vec3f)->vec3f {
 let edge = min(length(at.xz),length(at.xz-vec2f(130.,0.)));
 return mix(color,vec3f(.003,.016,.029),.77*smoothstep(10.,39.,edge));
}
fn lit(s:Lit)->vec4f {
 let n=s.normal; let at=s.at;
 let pool = 1.-.81*smoothstep(5.,14.,min(length(at.xz),length(at.xz-vec2f(130.,0.))));
 let base = s.color*(1.-s.metalness)*(sunlight(at,n)*pool+lamplight(at,n)+ambient(at,n));
 let sheen=specular(at,n,max(s.roughness,.23),mix(vec3f(.04),s.color,s.metalness));
 return vec4f(hazed(base+sheen*pool+s.emissive,at),1.);
}
fn pbr(color:vec3f, at:vec3f, normal:vec3f, roughness:f32, metalness:f32, emissive:vec3f)->vec3f{return lit(Lit(color,at,normal,roughness,metalness,emissive)).rgb;}
fn tonemap(color:vec3f)->vec3f {
 let c=max(color,vec3f(0.)); let m=max(max(c.r,c.g),c.b);
 return c*(1.09/(1.+.23*m+.82*max(m-.76,0.)));
}
fn bloom(c:vec3f)->vec3f {return max(c-vec3f(1.),vec3f(0.))*.17;}
fn post(c:vec3f,uv:vec2f)->vec3f {let q=uv-.5;var ink=c;
 if(camera.detail>.7 && camera.fov<.74 && depth(uv)>7.){let d=vec2f(1.55)/camera.resolution.xy;ink=(2.*c+scene(uv+d).rgb+scene(uv-d).rgb+scene(uv+vec2f(d.x,-d.y)).rgb+scene(uv+vec2f(-d.x,d.y)).rgb)/6.;}
 return ink*(1.03-.69*dot(q,q))*vec3f(1.,1.02,1.035);}
`
