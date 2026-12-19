import {faceCode} from './faceInk.js'
export const cloth=`fn fragment(c:VertexOutput)->Lit{
 let k=c.thing;
 var col=painted(c).rgb;
 let uv=c.uv;
 let xy=clamp(vec2i(fract(uv)*1024.),vec2i(0),vec2i(1023));
 let tex=textureLoad(MASK,xy,0).rgb;
 let m=select(12.92*tex,1.055*pow(tex,vec3f(1./2.4))-.055,tex>vec3f(.0031308));
 let zone=i32(round(5.*m.x));
 // Ignore long cross-island faces where the UV travels across unrelated fabric.
 let seam=max(length(dpdx(uv))/max(length(dpdx(c.at)),.00001),length(dpdy(uv))/max(length(dpdy(c.at)),.00001));
 let slot=select(zone,0,(col.r>col.g*1.12 && col.g>col.b*1.04 && col.r>.025) || seam>2.85 || (zone==1 && performer_id(k)==0. && col.r>col.b*1.5 && col.r>.093));
 let clothDyes=array<f32,6>(0.,performer_trunks(k),performer_shirt(k),performer_wrist(k),performer_boots(k),performer_mask(k));
 let pigment=i32(clothDyes[clamp(slot,0,5)]);
 let baseInk=i32(performer_logo(k));
 let colors=array<vec3f,12>(vec3f(1.),vec3f(.014,.016,.02),vec3f(.92,.89,.84),vec3f(.68,.021,.04),vec3f(.023,.11,.79),vec3f(.01,.48,.29),vec3f(1.,.52,.042),vec3f(.31,.076,.63),vec3f(.27,.33,.4),vec3f(1.,.154,.025),vec3f(.37,.81,.06),vec3f(.21,.034,.024));
 let sameZone=abs(dpdx(tex.r))+abs(dpdy(tex.r))<.08;
 if(slot>0 && sameZone && performer_fabric(k)>0.){let hex=u32(select(performer_fabric(k),performer_piping(k),slot>=3)-1.);let rgb=vec3f(f32(hex>>16u),f32((hex>>8u)&255u),f32(hex&255u))/255.;col=pow(rgb,vec3f(2.2))*(.55+sqrt(col.g));}
 if(pigment>0 && sameZone){let l=dot(col,vec3f(.26,.61,.13));col=colors[min(11,pigment)]*(.38+.85*sqrt(l));}
 let coords=(m.yz*255.-128.)/125.;
 if(slot>0 && max(abs(coords.x),abs(coords.y))<1.6){for(var layer=0;layer<=i32(performer_count(k));layer++){
 var code=0;if(layer>0){code=i32(performer_stack(k,u32(layer-1)));}
 let ink=select(baseInk,code%8,layer>0);
 let shade=select(i32(performer_dye(k)),(code/8)%12,layer>0);
 let shift=vec2f(f32((code/96)%5)-2.,f32((code/480)%5)-2.)*.26;
 let p=select(coords,(coords-shift)*(1.+f32((code/2400)%4)*.5),layer>0);let q=abs(p);
 if((layer==0 || code/9600==0 || code/9600==slot) && ink>0 && slot>0 && max(q.x,q.y)<.96){
  var mark=false;
  if(ink==1){mark=abs(abs(p.y-.62*q.x+.21)-.21)<.115 && q.x<.82;}
  if(ink==2){mark=abs(q.x+q.y-.72)<.13 || q.x+q.y<.29;}
  if(ink==3){let a=p.x+.57*p.y;mark=abs(a-select(-.13,.13,p.y>0.))<.205 || (q.y<.105 && q.x<.38);}
  if(ink==4){mark=(abs(p.y-.55)<.093 && q.x<.78) || (q.x<.82 && p.y<.32 && p.y>-.59+1.42*min(q.x,.84-q.x));}
  if(ink==5){mark=min(q.x,q.y)<.19 && max(q.x,q.y)<.78;}
  if(mark){col=colors[min(11,shade)]*(.76+.29*col.r);}
 }
 }
 }
 ${faceCode}
 return Lit(col,c.at,normalize(c.normal),.52,.025,vec3f(0.));
}
`
