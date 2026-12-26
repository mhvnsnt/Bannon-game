import {stored} from 'lib/motion/stored'
import {model} from './gear5.js'
import {cloth} from './cloth.js'
import {masks} from './wardrobeMasks.js'
export const schema='u8'
export const local=true
export const bounds=5
export const coats64=having('drape64','motion/body')
export const vertexCount=206211
export const textures={coatColor64:{source:'cdn/value.29172528c7a46a55fb7444bd5937060fd17ff1c9672d5866bda30de23f285202.png'},coatMask64:{source:masks[5]}}
const rig=stored(model,{legs:[],arms:[],chains:[],holds:[]})
const names=["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head", "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand", "LeftHandThumb1", "LeftHandThumb2", "LeftHandIndex1", "LeftHandIndex2", "LeftHandIndex3", "LeftHandMiddle1", "LeftHandMiddle2", "LeftHandMiddle3", "LeftHandRing1", "LeftHandRing2", "LeftHandRing3", "LeftHandPinky1", "LeftHandPinky2", "RightShoulder", "RightArm", "RightForeArm", "RightHand", "RightHandThumb1", "RightHandThumb2", "RightHandThumb3", "RightHandIndex1", "RightHandIndex2", "RightHandIndex3", "RightHandMiddle1", "RightHandMiddle2", "RightHandMiddle3", "RightHandRing1", "RightHandRing2", "RightHandRing3", "RightHandPinky1", "RightHandPinky2", "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase", "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase", "LeftForeArmTwist", "RightForeArmTwist"]
const geo=new Uint32Array(7139856/4), stride=5967, slots=8
const state=new Float32Array(stride*slots*16)
export const buffers={coatSource64:geo,coatState64:state,coatA64:new Float32Array(state.length/4),coatB64:new Float32Array(state.length/4+slots*7252*8)}
const stitch={ready:false,pending:false}
export function stitched64(){
 if(!stitch.pending&&rig.bones&&names.every(n=>rig.bones[n]!==undefined)){stitch.pending=true
 files.bytes('cdn/value.8f502b10eea99a485c5bb7fbbfc8259958c92f022d44bd5ed79b36e99e38ef89.zip').then(bytes=>{
 // Stored ZIP entry, 30 byte local header plus 8 byte filename.
 if(!bytes||bytes.length<7139894)throw new Error("Kiko coat data missing")
 const start=30+bytes[26]+256*bytes[27]+bytes[28]+256*bytes[29]
 new Uint8Array(geo.buffer).set(bytes.subarray(start,start+7139856))
 geo.set(names.map(s=>rig.bones[s]),1454067);gpu.writeBuffer(geo);stitch.ready=true
 }).catch(()=>{stitch.pending=false})}
 return stitch.ready
}
// Isolated readback for pose checks; no readback in play.
export async function sample64(slot=1){
 const a=await gpu.readBuffer(state);let hit=0,inside=0,max=0,off=0,peak=0,n=0,bad=0,pins=0
 for(let i=(slot-1)*stride*16;i<slot*stride*16;i+=16){if(a[i+11]>0){n++;if(!Number.isFinite(a[i+15])){bad++;continue}if(a[i+13]<0)pins++;if(a[i+13]>0)hit++;if(a[i+14]>.0001)inside++;max=Math.max(max,a[i+14]);off+=a[i+15];peak=Math.max(peak,a[i+15])}}
 return {n,bad,pins,hit,inside,max,avgOffset:off/n,peak}
}
const count=()=>{let n=0;for(const d of coats64)n++;return n*stride}
export const passes=[{label:'Kiko closed skin',shader:'pose73',count:()=>count()/stride*7252},{label:'Kiko coat integration',shader:'fall64',count},{label:'Kiko coat seams',shader:'edges64',count},{label:'Kiko coat contact',shader:'settle64',count}]
export const shader=`
struct CoatData64 {place:vec4f, norm:vec4f, tex:vec4f, weight:vec4f,leftDelta:vec4f,rightDelta:vec4f}
struct Links64 {v:u32,n:u32,nearby:array<u32,22>}
struct Under73{p:vec4f,n:vec4f,b:vec4f,w:vec4f}
struct Source64 {v:array<CoatData64,46027>, link:array<Links64,5967>, tri:array<u32,206211>, joint:array<u32,53>,skin:array<Under73,7252>,contact:array<u32,214812>}
struct Step64 {p:vec4f,old:vec4f,goal:vec4f,measure:vec4f}
var<storage,read> coatSource64:Source64;
var<storage,read_write> coatState64:array<Step64>;
var<storage,read_write> coatA64:array<vec4f>;
var<storage,read_write> coatB64:array<vec4f>;
struct Flesh73{p:vec4f,n:vec4f}
fn read73(i:u32)->Flesh73{return Flesh73(coatB64[47736u+2u*i],coatB64[47737u+2u*i]);}
fn pose73(i:u32){
 if(i>=coats64_count()*7252u){return;}
 let k=coats64_k(i/7252u);let j=i%7252u;let sampleRow=coatSource64.skin[j];let a=vec4u(sampleRow.b);
 let joint=vec4u(coatSource64.joint[a.x],coatSource64.joint[a.y],coatSource64.joint[a.z],coatSource64.joint[a.w]);
 let p=toWorld(skinned(sampleRow.p.xyz,joint,sampleRow.w,k),k);
 let n=worldNormal(skinnedNormal(sampleRow.n.xyz,joint,sampleRow.w,k),k);
 let at73=47736u+2u*((u32(drape64(k))-1u)*7252u+j);coatB64[at73]=vec4f(p,0.);coatB64[at73+1u]=vec4f(n,0.);
}
// A local patch of 12 moving triangles. One-sided contact only over their footprints.
fn project73(k:Thing,j:u32,point:vec3f)->vec3f{
 let start=(u32(drape64(k))-1u)*7252u;
 var offset=vec3f(0.);var nearest=.041;
 for(var l=0u;l<12u;l++){
  let i=j*36u+l*3u;
  let sa=read73(start+coatSource64.contact[i]);
  let a=sa.p.xyz;let b=read73(start+coatSource64.contact[i+1u]).p.xyz-a;let c=read73(start+coatSource64.contact[i+2u]).p.xyz-a;
  let raw=cross(b,c);let area=dot(raw,raw);if(area<1.e-12){continue;}
  let n=select(-raw,raw,dot(raw,sa.n.xyz)>0.)*inverseSqrt(area);let d=point-a;let h=dot(n,d);
  if(abs(h)>=nearest||h>=.003){continue;}
  let u=dot(cross(d,c),raw)/area;let v=dot(cross(b,d),raw)/area;
  if(min(min(u,v),1.-u-v)<-.07){continue;}
  nearest=abs(h);offset=n*(.003-h);
 }
 return point+offset;
}
fn joints64(v:CoatData64)->vec4u{
 let a=u32(v.tex.z);let b=u32(v.tex.w);
 return vec4u(coatSource64.joint[a&255u],coatSource64.joint[a>>8],coatSource64.joint[b&255u],coatSource64.joint[b>>8]);
}
fn joint64(k:Thing,b:u32)->vec3f{return boneAt(k,coatSource64.joint[b]);}
fn base64(k:Thing)->u32{return (u32(drape64(k))-1u)*5967u;}
fn small64(v:vec3f,r:f32)->vec3f{return v*min(1.,r/max(length(v),.000001));}
fn fall64(i:u32){
 if(i>=coats64_count()*5967u){return;}
 let k=coats64_k(i/5967u);let j=i%5967u;let row=base64(k)+j;
 let v=coatSource64.v[coatSource64.link[j].v];let c=v.place.w;
 var goal=toWorld(skinned(v.place.xyz,joints64(v),v.weight,k),k);
 // Corrective fields in normalized bind space. The coat bypasses the model
 // vertex pass, so weight each half by its own pelvis-relative thigh arc.
 if(c>0.){
   let left=v.place.x<0.;let thigh=select(45u,41u,left);
   let axis=select(vec3f(.034,-.428,.014),vec3f(-.038,-.428,.015),left);
   let restAxis=rotate(bonedNormal(normalize(axis),coatSource64.joint[0],k),k);
   let nowAxis=joint64(k,thigh+1u)-joint64(k,thigh);
   let bend=smoothstep(0.,1.3962634,acos(clamp(dot(restAxis,nowAxis/max(length(nowAxis),.0001)),-1.,1.)));
   let low=1.-smoothstep(.28,.555,v.place.y);
   let pelvic=boned(v.place.xyz,coatSource64.joint[0],k);
   if(v.leftDelta.w>0.){
     // The inseam is split in the supplied file. Keep each lining on
     // its own thigh instead of pulling across to the opposite knee.
     let fold=(1.-smoothstep(.009,.051,abs(v.place.x)))*smoothstep(.32,.41,v.place.y);
     let tuck=vec3f(0.,-.011,.014)*fold*(.35+.65*bend);
     let lining=boned(v.place.xyz+tuck,coatSource64.joint[thigh],k);
     let seam=toWorld(mix(lining,pelvic,smoothstep(.449,.565,v.place.y)),k);
     goal=mix(goal,seam,clamp(.68*fold+.31,0.,1.));
   }else{
     // Rear hem: ease inward, down and back with flexion, and let
     // gravity hang it below the belt rather than levering on the knee.
     let rear=smoothstep(-.016,.09,v.place.z);
     let corner=smoothstep(.068,.17,abs(v.place.x));
     let fold=low*rear;
     let center=1.-smoothstep(.018,.092,abs(v.place.x));
     let flex=mix(bend,.24,center);
     let shift=vec3f(-v.place.x*(.08+.11*flex)*corner,-.015-.025*flex,.012*flex-.022*corner);
     let anchor=toWorld(boned(v.place.xyz+shift,coatSource64.joint[0],k),k);
     let drop=max(0.,.56-v.place.y);
     let down=rotate(bonedNormal(vec3f(0.,1.,0.),coatSource64.joint[0],k),k);
     let hang=small64(down-vec3f(0.,1.,0.),.43)*drop*size_y(k);
     goal=mix(goal,anchor+hang*.7,fold*(.72+.23*flex));
   }
 }
 let old=coatState64[row];let dt=clamp(camera.dt,.008,.034);
 // Hidden during selection: discard the off-stage transform before integration.
 if(!(dot(goal,goal)<1.e12)){
   coatA64[row]=vec4f(0.);coatState64[row]=Step64();return;
 }
 var p=goal;var last=goal;
 if(c>0. && old.p.w==motion_body_seat(k) && old.old.w>0. && distance(goal,old.goal.xyz)<.45 && abs(camera.time-old.measure.x)<.15){
   last=old.p.xyz;
   let follow=small64(goal-old.goal.xyz,.21);
   let inertia=small64((last-old.old.xyz)*min(1.35,dt/old.old.w)*exp(-13.*dt)+follow*.38,.095);
   let free=last+inertia-vec3f(0.,9.81*dt*dt,0.);
   let tether=(1.-c*.8);
   let pull=1.-exp(-1100.*tether*dt*dt);
   p=goal+small64((free-goal)*(1.-pull),.096*c);
 }
 // Long warp constraint: preserve the panel drop under a deep bend. The
 // anchor is the same rest point carried only by the animated pelvis.
 if(c>0.){
  let ref=toWorld(boned(v.place.xyz,coatSource64.joint[0],k),k);
  let low=1.-smoothstep(.30,.578,v.place.y);
  let side=smoothstep(.055,.132,abs(v.place.x));
  let drop=mix(.29,.103,low)*size_y(k)/1.88;
  let rel=p-ref;
  p=mix(p,ref+small64(rel,drop),c*max(side,smoothstep(.04,.105,v.place.z)));
  last+=small64((p-goal)*.38,.14)*select(0.,1.,distance(old.goal.xyz,goal)>.45);
 }
 coatA64[row]=vec4f(p,c);
 coatState64[row]=Step64(vec4f(p,motion_body_seat(k)),vec4f(last,dt),vec4f(goal,c),vec4f(camera.time,0.,0.,0.));
}
fn edges64(i:u32){
 if(i>=coats64_count()*5967u){return;}
 let k=coats64_k(i/5967u);let j=i%5967u;let first=base64(k);let row=first+j;
 let p=coatA64[row];let L=coatSource64.link[j];let rest=coatSource64.v[L.v].place.xyz;var delta=vec3f(0.);
 for(var a=0u;a<L.n;a++){
   let b=L.nearby[a];let edge=coatA64[first+b].xyz-p.xyz;
   let span=distance(rest,coatSource64.v[coatSource64.link[b].v].place.xyz)*size_y(k);
   let r=span/max(length(edge),.00001);delta+=edge*(1.-clamp(r,.09,1.65));
 }
 var sewn=p.xyz+delta*(.83*p.w/max(1.,f32(L.n)));
 // The welded graph includes stitches to unmarked skin. Limit stretch
 // by the actual path over the mesh to the closest fixed stitch.
 let along=bitcast<f32>(L.nearby[21]);
 if(p.w>0. && along<.38){
  let anchor=coatA64[first+L.nearby[20]].xyz;
  let span=along*size_y(k)/1.777165;
  sewn=mix(sewn,anchor+small64(sewn-anchor,span*1.11+.008),1.-smoothstep(.08,.38,along));
 }
 coatB64[row]=vec4f(sewn,p.w);
}
struct Cap64{a:vec3f,b:vec3f,r:f32,s:f32}
fn diff64(p:vec3f,C:Cap64)->vec4f{
 let v=C.b-C.a;let t=clamp(dot(p-C.a,v)/max(dot(v,v),1e-7),0.,1.);
 return vec4f(p-(C.a+v*t),mix(C.r,C.s,t));
}
fn settle64(i:u32){
 if(i>=coats64_count()*5967u){return;}
 let k=coats64_k(i/5967u);let j=i%5967u;let first=base64(k);let row=first+j;
 let point=coatB64[row];if(point.w==0.){return;}
 let rec=coatState64[row];
 // Pinned front and inseam: retain a short Verlet leash, never push
 // this lining to the outside of the thigh capsules.
 if(coatSource64.v[coatSource64.link[j].v].leftDelta.w>0.){
   let drift=small64(project73(k,j,point.xyz)-rec.goal.xyz,.007*point.w);
   coatState64[row].p=vec4f(rec.goal.xyz+drift,rec.p.w);
   coatState64[row].measure=vec4f(camera.time,-1.,0.,length(drift));
   return;
 }
 var p=project73(k,j,point.xyz);
 let h=size_y(k)/1.777165;let l=joint64(k,41u);let r=joint64(k,45u);let m=joint64(k,42u);let n=joint64(k,46u);
 var caps=array<Cap64,5>(Cap64(l,r,.139*h,.139*h),Cap64(l,m,.142*h,.133*h),Cap64(r,n,.142*h,.133*h),Cap64(m,joint64(k,43u),.132*h,.108*h),Cap64(n,joint64(k,47u),.132*h,.108*h));
 let before=point.xyz;
 // Start lateral contacts on the outside of the leg even after fast poses.
 // A free nearest-point projection alone can leave the panel on the wrong side.
 let bindPt=coatSource64.v[coatSource64.link[j].v].place.xyz;
 let ax=(l-r)/max(length(l-r),1e-5);let left=bindPt.x<0.;let outward=select(-ax,ax,left);
 // Project the middle back away from both legs before nearest-surface
 // contact. This keeps the two sides from wrapping opposite knees.
 let middle=(1.-smoothstep(.065,.129,abs(bindPt.x)))*smoothstep(.05,.1,bindPt.z);
 if(middle>0.){
  let back=normalize(rotate(bonedNormal(vec3f(0.,0.,1.),coatSource64.joint[0],k),k));
  for(var a=0;a<5;a++){
   let d=diff64(p,caps[a]);let radial=dot(d.xyz,back);
   let tangent=length(d.xyz-back*radial);
   let surface=sqrt(max(0.,(d.w+.006*h)*(d.w+.006*h)-tangent*tangent));
   p+=back*middle*(1.-smoothstep(.93*d.w,1.18*d.w,tangent))*max(0.,surface-radial);
  }
 }
 let side=smoothstep(.083,.133,abs(bindPt.x))*point.w*smoothstep(.012,.088,bitcast<f32>(coatSource64.link[j].nearby[21]));
 if(side>0.){
  for(var a=1;a<5;a+=2){
   let cap=caps[select(a+1,a,left)];let d=diff64(p,cap);
   let radial=dot(outward,d.xyz);let cross2=dot(d.xyz,d.xyz)-radial*radial;
   let surface=sqrt(max(0.,(d.w+.012*h)*(d.w+.012*h)-cross2));
   let soft=1.-smoothstep(d.w*.82,d.w*1.44,sqrt(max(0.,cross2)));
   p+=outward*(side*soft*max(0.,surface-radial));
  }
 }
 for(var it=0;it<12;it++){
  var moved=false;
  for(var a=0;a<5;a++){
   let d=diff64(p,caps[a]);let len=length(d.xyz);
   if(len<d.w){p+=select(rotate(vec3f(0.,0.,1.),k),d.xyz/max(.000001,len),len>.000001)*(d.w-len+.00025);moved=true;}
  }
  if(!moved){break;}
 }
 // Overlap at the inside of the knee can trap a nearest point between
 // two capsules. Exit on the coat side, then test all five again.
 var inside=0.;
 for(var it=0;it<18;it++){
  inside=0.;
  for(var a=0;a<5;a++){let d=diff64(p,caps[a]);inside=max(inside,d.w-length(d.xyz));}
  if(inside<=0.){break;}
  let back=rotate(bonedNormal(vec3f(0.,0.,1.),coatSource64.joint[0],k),k);
  let escape=normalize(mix(outward,back,smoothstep(.04,.108,bindPt.z)*.92));
  p+=escape*max(.004,inside*1.45+.00035);
 }
 if(inside>0.){
   var edge=dot(p,outward);for(var a=0;a<5;a++){let cap=caps[a];edge=max(edge,max(dot(outward,cap.a),dot(outward,cap.b))+max(cap.r,cap.s));}
   p+=outward*(edge-dot(p,outward)+.001);
 }
 inside=0.;for(var a=0;a<5;a++){let d=diff64(p,caps[a]);inside=max(inside,d.w-length(d.xyz));}
 coatState64[row].p=vec4f(p,rec.p.w);
 coatState64[row].measure=vec4f(camera.time,distance(before,p),inside,distance(rec.goal.xyz,p));
}
struct VertexOutput {at:vec3f,normal:vec3f,uv:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 let data=coatSource64.v[coatSource64.tri[v.vertexIndex]];let bones=joints64(data);
 // Deltas are in the same normalized rest space as the skin. Both are zero on every cloth point.
 let rest=data.place.xyz+performer_left65(k)*data.leftDelta.xyz+performer_right65(k)*data.rightDelta.xyz;
 var at=toWorld(skinned(rest,bones,data.weight,k),k);
 if(data.place.w>0.){at=coatState64[base64(k)+u32(data.norm.w)].p.xyz;}
 var normal=worldNormal(skinnedNormal(data.norm.xyz,bones,data.weight,k),k);
 // Use the fabric side facing the lens on returned edges of the lining.
 if(data.place.w>0. && dot(normal,camera.at-at)<0.){normal=-normal;}
 return VertexOutput(at,normal,data.tex.xy);
}
`+cloth.replaceAll('MASK','coatMask64').replace('painted(c).rgb','textureSample(coatColor64,repeatSampler,c.uv).rgb')
