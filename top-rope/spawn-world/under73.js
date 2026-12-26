const data73=["cdn/value.4e7a26885c29b47a0bbc1a39d0ee760d8c8e581c0dd7d1a1d0541b1997a81bea.zip", "cdn/value.e1f6d008cb03aebffdb2d4bd78fff4ed508342dc92d8f1155bd6e87660efadfe.zip", "cdn/value.80b7bcee5eaa6755e5f1f243f5159af742d8fb5217667d67c5c523c2a87ad9b7.zip", "cdn/value.34a860a60983a1df52c943c93e2ee98693f141f36d95c5860de72d445df3351b.zip", "cdn/value.cca2db49829e43787ca773173ba2f3e6862cd7a4e86794d2f6aacb4f515389a3.zip", "cdn/value.093117ed39decea02b4c842b50630e374ffcf5526ee4d6ba5d1556b26fc06587.zip", "cdn/value.690aca8cbe6dd0dfc4110a5e88f3db1bc7a3bfce910cfe3f7161135efd2ddd4e.zip", "cdn/value.28c14e673c91fc7a41a80d86480c084de589a0ee53419d3fcb3f359871432b4e.zip", "cdn/value.fe10ccad4bc6dc3595641903d0d7b20e44e3b02769eca30d1ee66f24af4bbc60.zip", "cdn/value.2743caad38f1d2b2ef2740a1a6fbd3ae095bfead8490ff8137482b959855dd97.zip", "cdn/value.c323bcbed76ed5c88747bff9b6ce28f7e61a81ff3e1a4ae678de09b4adb98007.zip", "cdn/value.758e9267bf895d1dce37787aadd171b7f52edc36b6d669ebaab22dce7a88a9a5.zip", "cdn/value.7bf7fa350ac665ff8cf9d8871ea301ef585d5cd2cabbaffe4c9796c487492a47.zip", "cdn/value.c68591972eef8f50e677a3e83fb39aa3a94b6a9acd17dd7e5e172996e24b99ad.zip", "cdn/value.808fca2248da4482908b9f8993c24775495b936fb2ef01b395b48e6d2026fe4d.zip", "cdn/value.20da6693af95620c346007f16fb58aa90efa739c716c77d2e222049c66ed81b8.zip", "cdn/value.71ae0d80788c4731e556304c9f5b2796d14b1a31f4f6c08660039997ea717bfc.zip", "cdn/value.a471aa36632f5a902404137d73914909526d061d9443b4c6ae99a47fd166df96.zip", "cdn/value.e815746e69585b5dcbb049a8001d578805a2e16c6615298a53924af094eb9b5d.zip", "cdn/value.e9552b650ba24e066ece485921fce75edbdb87ece4b8c6249751335bf0bc16b8.zip", "cdn/value.429f334f90b5452348ee44ac984d0bad0d823f6a1ea2b920f0e079f9c491d61a.zip"]
// Primary underbodies in anatomical space. Keep the complete closed skin out of the render list.
const sources=[0,0,0,0,8,28,76,103,115,116,117,118,119,24,62,88,17,120,47,5,22]
const names=['Hips','Spine','Spine1','Spine2','Neck','Head',...['Left','Right'].flatMap(a=>['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'].map(b=>a+b))]
const library=new Map()
function readBody(id){
 if(!library.has(id)){
  library.set(id,null)
  files.bytes(data73[id]).then(x=>{
   const off=30+x[26]+256*x[27]+x[28]+256*x[29],raw=x.slice(off,off+435388+87000)
   const a=new Float32Array(raw.buffer,raw.byteOffset,108847)
   library.set(id,{a,faces:new Uint16Array(raw.buffer,raw.byteOffset+435388,43500)})
  }).catch(()=>library.delete(id))
 }
 return library.get(id)
}
export function under73(d,M){
 if(!M?.Hips?.R||!M.Hips.pos||d.registered)return
 const id=d.sourceChoice?(d.sourceChoice===74?3:d.sourceChoice===44?17:sources.indexOf(d.sourceChoice)):d.performer.id
 if(id<0)return
 const cage=readBody(id);if(!cage)return
 const a=cage.a,scale=d.size.y/a[0],mesh=d.under73||(d.under73={id,faces:cage.faces,rest:a,points:new Float32Array(7252*3),matrix:new Float32Array(22*12)})
 const mat=mesh.matrix,out=mesh.points
 for(let j=0;j<22;j++){
  const b=M[names[j]]||M[names[j].replace('ToeBase','Foot')]||M.Hips;if(!b.pos||!b.R)return
  const [x,y,z,w]=b.R,s=2*scale,l=j*12,r=1+j*3
  mat[l]=scale-s*(y*y+z*z);mat[l+1]=s*(x*y-z*w);mat[l+2]=s*(x*z+y*w)
  mat[l+4]=s*(x*y+z*w);mat[l+5]=scale-s*(x*x+z*z);mat[l+6]=s*(y*z-x*w)
  mat[l+8]=s*(x*z-y*w);mat[l+9]=s*(y*z+x*w);mat[l+10]=scale-s*(x*x+y*y)
  for(let k=0;k<3;k++){const q=l+4*k;mat[q+3]=b.pos[k]-mat[q]*a[r]-mat[q+1]*a[r+1]-mat[q+2]*a[r+2]}
 }
 for(let v=0,q=67;v<21756;v+=3,q+=15){
  const x=a[q],y=a[q+1],z=a[q+2];let px=0,py=0,pz=0
  for(let k=0;k<4;k++){
   const t=a[q+10+k],r=a[q+6+k]*12;if(!t)continue
   px+=t*(mat[r]*x+mat[r+1]*y+mat[r+2]*z+mat[r+3]);py+=t*(mat[r+4]*x+mat[r+5]*y+mat[r+6]*z+mat[r+7]);pz+=t*(mat[r+8]*x+mat[r+9]*y+mat[r+10]*z+mat[r+11])
  }
  out[v]=px;out[v+1]=py;out[v+2]=pz
 }
 mesh.time=time.now
}
