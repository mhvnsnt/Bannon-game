import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema={cut:'u8',style:'u8',joint:'u16',ink:'u8'}
export const local=true
export const bounds=5
export const pointerEvents='none'
export const gearNames=['None','Fang Mask','Night Visor','Crest Crown','Cable Chain','Seal Chain']
// A second draw on the performer itself: no dangling attachments when a seat is vacated.
export function fitGear(d,id,rig,gear,hue){
 const j=rig.bones?.[(id>=4?'':'mixamorig')+(gear>=4?'Spine2':'Head')]
 const a=d.finery
 if(j==null||!gear||gear>5){if(a)delete d.finery;return}
 const ink=hue||0
 if(!a)d.finery={cut:id,style:gear,joint:j,ink}
 else {if(a.cut!==id)a.cut=id;if(a.style!==gear)a.style=gear;if(a.joint!==j)a.joint=j;if(a.ink!==ink)a.ink=ink}
}
// Pigment replaces the builder's unset paint, never the body tint or the source fabric.
export const shader=material({},{}).replace('toWorld(v.at, k)','toWorld(boned(v.at, u32(finery_joint(k)), k), k)').replace('worldNormal(v.normal.xyz, k)','worldNormal(bonedNormal(v.normal.xyz, u32(finery_joint(k)), k), k)').replace('hue *= tint(k);',`
 let dies=array<vec3f,12>(vec3f(.99,.61,.18),vec3f(.014,.016,.02),vec3f(.92,.89,.84),vec3f(.68,.021,.04),vec3f(.023,.11,.79),vec3f(.01,.48,.29),vec3f(1.,.52,.042),vec3f(.31,.076,.63),vec3f(.27,.33,.4),vec3f(1.,.154,.025),vec3f(.37,.81,.06),vec3f(.21,.034,.024));
 hue = dies[min(11u,u32(finery_ink(k)))];`)
// Rest-envelope measurements in thousandths of model height. Front faces -Z.
// temple, brow, face, nape; shoulder, front drape, back drape, neckline
const cuts=[
 [72,914,-106,62,102,-108,115,840],
 [55,922,-94,43,84,-91,101,864],
 [70,912,-92,78,102,-104,142,838],
 [60,926,-85,66,99,-119,142,853],
 [56,935,-93,56,95,-122,121,871],
 [58,936,-109,79,100,-129,134,876]]
const {PI,sin,cos,abs,pow}=Math
export function mesh(m,lod,t){
 const [w,brow,front,back,r,deep,rear,neck]=cuts[t.finery.cut],style=t.finery.style
 build(m,g=>{
  g.scale(.001,.001,.001)
  function enamel(){g.color(null);g.roughness(.27);g.metalness(.48)}
  function steel(){g.color(.87,.024,85);g.roughness(.23);g.metalness(.74)}
  function black(){g.color(.23,.024,255);g.roughness(.44);g.metalness(.2)}
  if(style>=4){
   // Alternately rolled oval links following the collar, with extra drop over the sternum.
   const pos=a=>{const c=cos(a);return [r*sin(a),neck-111*pow(Math.max(0,c),2)+9*Math.min(0,c),c>0?deep*pow(c,.63):-rear*pow(-c,.8)]}
   const n=36
   for(let i=0;i<n;i++){
    let a=i*2*PI/n,p=pos(a),l=pos(a-.01),h=pos(a+.01)
    g.save();g.translate(...p);g.rotate(0,Math.atan2(l[2]-h[2],h[0]-l[0]),0);g.rotate(i%2?.79:-.79,0,Math.atan2(h[1]-l[1],Math.hypot(h[0]-l[0],h[2]-l[2])))
    if(style===5&&i%3===1)steel();else enamel()
    const ring=[];for(let k=0;k<14;k++){let u=k*PI/7;ring.push([16*cos(u),9*sin(u),0])}
    g.tube(ring,4.3,6,true);g.restore()
   }
   if(style===5){
    g.translate(0,neck-147,deep-2);steel();g.torus([0,33,0],[0,0,1],9,3,12)
    for(let i=0;i<3;i++){if(i===1)black();if(i===2)enamel();const z=-4*i,rr=33-i*5;g.cylinder([0,0,z+2],[0,0,z-4],rr,rr,10)}
    steel();g.tube([[0,18,-13],[13,0,-13],[0,-18,-13],[-13,0,-13]],3.5,6,true)
   }
   return
  }
  const jaw=style===1,crown=style===3
  const mid=(front+back)/2,rz=(back-front)/2
  function p(a,y,d=0){return [(w+d)*sin(a),brow+y,mid-(rz+d)*cos(a)]}
  function strip(lo,hi,d,a=-PI,b=PI){g.parametric((u,v)=>{let t=a+(b-a)*u;return p(t,lo(t)*(1-v)+hi(t)*v,d)},40,2)}
  function edge(y,d,r,a=-PI,b=PI){let path=[];for(let i=0;i<=40;i++){let t=a+(b-a)*i/40;path.push(p(t,y(t),d))}g.tube(path,r,7)}
  if(crown){
   const teeth=t=>51+35*pow((1+cos(8*t))/2,3)
   black();strip(()=>23,()=>49,2);enamel();strip(()=>30,teeth,5)
   steel();edge(()=>27,5,3);edge(teeth,5,2.4)
   for(let i=0;i<8;i++){const a=i*PI/4;g.save();g.translate(...p(a,49,6));g.rotate(0,-a,PI/4);steel();g.box([-11,-11,-3],[11,11,3],2);black();g.box([-7,-7,-6],[7,7,-2],1.6);g.restore()}
   return
  }
  const low=a=>jaw?-26-49*pow(Math.max(0,cos(a)),1.3):-9-12*Math.max(0,cos(2*a-.3))*Math.max(0,cos(a))
  const high=a=>jaw?-10-16*sin(2*a)**2:12+7*sin(a)**2
  black();strip(()=>jaw?-24:-6,()=>jaw?-11:7,2)
  enamel();strip(low,high,5,-1.58,1.58);steel();edge(low,6,2.2,-1.58,1.58);edge(high,6,2.2,-1.58,1.58)
  for(const s of [-1,1]){
   if(jaw){
    for(let i=0;i<4;i++){let a=s*(.11+i*.2);black();g.quad(p(a-.076,-32,7),p(a+.076,-32,7),p(a+.046,low(a)+8,7),p(a-.046,low(a)+8,7))}
    steel();g.tri(p(s*.46,-28,9),p(s*.69,-30,9),p(s*.39,-66,10))
   }else{black();strip(a=>low(a)+5,a=>high(a)-4,8,s*.08,s*1.1);steel();g.tube([p(s*.67,-6,10),p(s*.84,10,10)],1.6,6)}
   steel();g.cylinder(p(s*PI/2,jaw?-19:0,0),p(s*PI/2,jaw?-19:0,9),12,11,16);black();g.sphere(p(s*PI/2,jaw?-19:0,10),5,10)
  }
 },{},{})
}
