// Ringside vinyl figures. One draw, joints built in the vertex stage.
export const schema='u8'
export const bounds=4.8
export const attributes={wn:'float32x3',partID:'float32x2'}
export function mesh(m){
 function lathe(id,mat,x,y,z,r,d,rows,n=18){
  function pt(i,j){let a=i*Math.PI*2/n,s=Math.sin(a),c=-Math.cos(a),[h,w]=rows[j],p=rows[Math.max(0,j-1)],q=rows[Math.min(rows.length-1,j+1)],slope=(p[1]-q[1])/Math.max(.0001,q[0]-p[0]),len=Math.hypot(s/r,slope,c/d)
   m.vertex(x+s*w*r,y+h,z+c*w*d,s/r/len,slope/len,c/d/len,id,rows[j][2]??mat)
  }
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    // assign the strip between two rings a single material
    let b=rows[j+1][2];rows[j+1][2]=rows[j][2]??mat
    if(rows[j][1]){pt(i,j);pt(i,j+1);pt(i+1,j)}
    if(rows[j+1][1]){pt(i+1,j);pt(i,j+1);pt(i+1,j+1)}rows[j+1][2]=b
  }
 }
 function egg(id,mat,x,y,z,w,h,d,n=14){let rows=[];for(let i=0;i<=8;i++){let a=(i-4)*Math.PI/8;rows.push([h*Math.sin(a),i===0||i===8?0:Math.cos(a)])}lathe(id,mat,x,y,z,w,d,rows,n)}
 lathe(0,6,0,0,0,.48,.36,[[-.36,0],[-.32,.61],[-.21,.84],[-.08,.86],[.11,.96],[.25,1],[.34,.97],[.42,.83],[.47,.56],[.48,0]],26)
 lathe(0,7,0,0,0,.441,.34,[[-.42,0],[-.39,.56],[-.34,.85],[-.28,.97],[-.18,1,2],[-.14,1,3],[-.01,1,2],[.022,1],[.026,0]],24)
 egg(0,2,0,-.082,-.343,.17,.123,.04);egg(0,3,0,-.082,-.375,.125,.094,.021);egg(0,2,0,-.082,-.395,.07,.062,.012,8)
 lathe(1,5,0,0,0,.398,.377,[[.36,0],[.37,.48],[.404,.72],[.463,.88],[.56,.97],[.70,1],[.82,.987],[.91,.923],[.99,.795],[1.055,.59],[1.09,.34],[1.105,0]],28)
 for(let s of [-1,1]){
  egg(s*2,1,0,.42,0,.156,.71,.156)
  egg(s*3,1,0,.49,0,.139,.69,.139)
  egg(s*4,0,0,0,0,.218,.208,.218)
  egg(s*4,0,-s*.136,-.05,-.07,.099,.114,.108,10)
  lathe(s*4,2,0,0,0,.164,.164,[[-.30,0],[-.29,.87],[-.27,1,4],[-.183,1],[-.146,.97],[-.143,0]],14)
  egg(s*5,0,0,0,0,.172,.157,.17)
  lathe(s*6,1,0,0,0,.173,.173,[[-.86,0],[-.81,.91],[-.66,.87,0],[-.61,1.05],[-.54,1.05,2],[-.5,1],[-.31,.93],[-.25,0]],14)
  lathe(s*6,0,0,0,0,.168,.164,[[-1.04,0],[-1,.98],[-.83,1,2],[-.77,1.04],[-.738,.98],[-.73,0]],14)
  lathe(s*6,0,0,0,-.08,.184,.27,[[-1.1,0],[-1.1,.89,3],[-1.083,1,2],[-1.041,1],[-.974,.99],[-.919,.84],[-.885,.49],[-.88,0]],16)
 }
}
// Let the old card keep drawing while the bout state is upgraded.
import {schema as fields} from './bout.js'
const read=(key,fallback='0.')=>key in fields?`bout_${key}(k)`:fallback
export const shader=`
struct VertexOutput { at: vec3f, normal: vec3f, vinyl: vec3f, code: vec2f }
fn wrPitch(p:vec3f,q:f32)->vec3f{
 let c=cos(q);let s=sin(q);return vec3f(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
}
fn wrRotate(p:vec3f,y:f32,x:f32,z:f32)->vec3f{
 let a=wrPitch(p.yzx,y).zxy;
 return wrPitch(wrPitch(a,x).zxy,z).yzx;
}
fn wrPose(vp:vec3f,vn:vec3f,b:f32,k:Thing)->mat2x3f{
 let slot=vinyl(k)-1.;let a=bout_action(k);let t=bout_elapsed(k);
 let s=sign(b);let id=abs(b);let tick=camera.time*6.+slot*2.;let breath=sin(tick);
 let mode=${read('move')};let hold=${read('hold')};let zone=${read('part')};
 let thick=clamp(1.+(${read('mass','103.')}-103.)*.0048,.88,1.13);
 let run=saturate(bout_speed(k)*.27)*select(0.,1.,a==0.||a==16.);
 let dash=select(0.,run,a==16.||${read('rush')}>0.);let u=bout_stride(k);let beat=sin(u)*run;
 let flat=a==8.;let air=bout_air(k);let high=${read('height')}>1.;let lifted=${read('lift')};
 let peak=select(0.,smoothstep(.15,.29,t)*(1.-smoothstep(.35,.59,t)),a==10.);
 let jab=select(0.,smoothstep(0.,.064,t)*(1.-smoothstep(.12,.30,t)),a==1.);
 let smash=select(0.,smoothstep(.445,.51,t)*(1.-smoothstep(.58,.84,t)),a==2.);
 let load=select(0.,smoothstep(0.,.33,t)*(1.-smoothstep(.445,.51,t)),a==2.);
 let follow=select(0.,1.-smoothstep(.07,.41,t),a==4.);
 let hurt=select(0.,1.-smoothstep(.08,.38,t),a==6.);
 let tied=a==3.;let clutch=tied&&mode>0.;
 let wind=select(0.,smoothstep(0.,.17,t),clutch);
 let snap=select(follow,1.-smoothstep(.015,.178,bout_lock(k)),clutch);
 let kick=select(0.,peak,mode==9.||mode==10.);let upper=peak-kick;
 let roundKick=mode==10.;let loop=sin(2.*tick+s*1.7);
 let free=a==0.||a==6.;var damage=0.;
 if(free){damage=select(select(${read('arms')},${read('legs')},zone==3.),select(${read('head')},${read('ribs')},zone==1.),zone<2.);}
 let ache=smoothstep(3.,42.,damage)*(.85+.15*breath)*(1.-.58*run)*(1.-hurt);
 var duck=.023*breath+.078*abs(beat)-.048-.126*load;
 var pitch=.2*load-.23*smash-.115*run-.08*jab-.22*dash;
 var twist=.57*jab+.65*load-.66*smash+.2*beat;
 var lean=-.058*beat;var reach=-.128*smash;
 var punch=select(smash,jab,s>0.);
 var root=vec3f(.412*thick,.274,0.);
 var elbow=vec3f(.606*thick,.058,.012+s*beat*(.17+.17*dash));
 var hand=vec3f(.553,.232+.042*sin(tick+s),-.451+s*(.065+beat*(.27+.32*dash)));
 var hip=.49*s*beat;var bend=max(0.,s*cos(u))*run*(.49+.55*dash);
 var spread=.245*thick;var toe=vec3f(0.,0.,-.075*s);var swing=0.;
 if(free){
  let guard=ache+hurt;
  pitch+=select(-.31,.36,zone==0.)*hurt-.12*ache;lean+=.23*hurt;reach+=.16*hurt;
  if(zone==3.){pitch-=.29*guard;duck-=.114*guard;hip+=select(.42,.09,s>0.)*guard;bend+=.76*guard;}
  if(zone==1.){pitch-=.22*guard;}
  if(zone==0.||zone==1.||s>0.||zone==2.){
   var shield=vec3f(.384,.58,-.274);
   if(zone==1.){shield=vec3f(.209,-.012+s*.085,-.427);}
   if(zone==2.){shield=select(vec3f(.28,.04,-.436),vec3f(-.38,.05,-.425),s>0.);}
   if(zone==3.){shield=vec3f(.35,-.45,-.256);}
   hand=mix(hand,shield,guard);elbow=mix(elbow,vec3f(.59,shield.y*.49-.10,-.26),guard);
  }
  if(a==6.){hand=mix(hand,vec3f(.94,.34+s*.23,.18),hurt);elbow=mix(elbow,vec3f(.73,.11,.14),hurt);}
 }else if(a==1.||a==2.){
  if(s<0.){hand+=load*vec3f(.24,.29,.72);elbow+=load*vec3f(.14,.15,.36);}
  hand=mix(hand,vec3f(.75,.32+punch*.144,-1.067-smash*.19),punch);
  elbow=mix(elbow,(hand+root)*.5,punch);
 }else if(tied||a==4.){
  pitch=-.13+.053*breath;duck-=.064;spread+=.075;
  hand=select(vec3f(.31,.444,-.81),vec3f(.485,.13,-.66),s>0.);elbow=vec3f(.657,.109,-.38);
  if(hold==1.){hand=vec3f(.27,-.09,-.98);elbow=vec3f(.66,-.058,-.52);duck-=.102;}
  if(hold==2.){hand=select(vec3f(.164,.01,-.97),vec3f(.14,.535,-.85),s>0.);twist=.29;}
  if(hold==3.){hand=vec3f(.681,.75,-.347);elbow=vec3f(.84,.35,-.22);duck-=.098;pitch=.066;}
  if(mode==1.||mode==2.||mode==8.){
   let pull=select(1.,-1.,mode==8.);twist+=pull*(.51*wind-1.42*snap);lean+=.26*snap;
   duck-=.23*snap;pitch-=.26*snap;
   hand=mix(hand,vec3f(.18+.19*s*pull,select(.01,.56,mode==2.),-.91),wind+follow);
  }else if(mode==5.){pitch+=.46*wind-.99*snap;reach-=.18*snap;}
  else if(mode==6.){pitch+=.16*snap;if(s>0.){hip=2.27*snap;bend=1.45*snap;}}
  else if(mode==3.||mode==4.||mode==7.){
   let hoist=max(snap,wind*.59);duck-=.29*wind-.30*snap;
   pitch+=select(-.33,.68,mode==3.)*snap;twist+=select(.36,-.73,mode==7.)*snap;
   hand=mix(hand,vec3f(.46,1.09,-.38),hoist);elbow=mix(elbow,vec3f(.73,.68,-.27),hoist);
  }
 }else if(a==5.){
  hand=vec3f(.57,.425+.098*loop,-.715);elbow=vec3f(.75,.249,-.34);lean=.082*breath;
  if(hold==1.){hand=vec3f(.352,-.081,-.393);pitch=.187;}
  if(hold==2.){hand=vec3f(.82,.202+.17*loop,-.351);pitch=-.39;}
  let toss=max(lifted,select(0.,1.,hold==3.));
  hand=mix(hand,vec3f(.93,.52+.36*loop,-.18),toss);bend+=toss*(.82+.68*loop);hip+=toss*.38*loop;
 }else if(a==7.){
  pitch=-.23;duck=-.212;hand=vec3f(.69,-.28,-.77);elbow=vec3f(.74,.01,-.38);spread=.399;bend=.62;
 }else if(flat){
  // Reach out to break the fall, then brace on one elbow and kick against the cover.
  let linked=bout_link(k)>=0.;let fall=smoothstep(.01,.215,air);
  let fight=select(.29,1.,linked);let wave=sin(tick*2.79+s*1.45+bout_mash(k)*1.21);
  duck=0.;pitch=.153*wave*fight;twist=.15*breath*fight;lean=.09*wave*fight;
  hand=vec3f(.943,.193+.41*wave*fight,-.29+.24*loop*fight);elbow=vec3f(.74,.093,-.19);
  if(s>0.&&linked){hand=vec3f(.365,.378+.16*wave,-.61);}
  hand=mix(hand,vec3f(.887,.91+.31*loop,.18),fall);
  elbow=mix(elbow,vec3f(.81,.517,.14),fall);
  hip=(.54+.44*wave)*fight+.45*fall;bend=hip*1.43;spread=.35;
 }else if(a==9.){
  pitch=.12;twist=.19*breath;hand=vec3f(.69,1.16+.094*s*breath,-.15);elbow=vec3f(.79,.72,-.02);
 }else if(a==10.){
  let prep=smoothstep(0.,.18,t)*(1.-peak)*(1.-smoothstep(.29,.45,t));
  twist=.52*prep-.89*upper-.35*kick;lean=.46*kick;pitch=.28*kick+.15*upper-.18*prep;duck-=.181*prep;
  if(s<0.){hand+=vec3f(.17,-.37,.43)*prep;hand=mix(hand,vec3f(.636,.75,-.81),upper);elbow=mix(elbow,vec3f(.651,.19,-.69),upper);punch=upper;}
  if(s>0.){hip=.92*prep+select(1.31,2.27,roundKick)*kick;bend=1.24*prep;swing=select(.03,-.69,roundKick)*kick;}
  hand=mix(hand,vec3f(.891,.356,.19),kick);
 }else if(a==18.){
  hand=vec3f(.48+.2*s,.12+.16*sin(tick*2.+s),-.61);elbow=vec3f(.72,.14*s,-.3);
 }else if(a==11.){
  let tuck=sin(3.14159*saturate(t/.45));pitch=-.42*tuck;hip=1.52*tuck;bend=1.75*tuck;
  hand=vec3f(.342,.51,-.466);elbow=vec3f(.531,.21,-.39);
 }else if(a==12.){
  let roar=smoothstep(.18,.39,t)*(1.-smoothstep(.83,1.,t));
  pitch=.32*roar-.14;twist=.35*breath;lean=.094*breath;
  hand=mix(vec3f(.237,.2,-.45),vec3f(.82,.883+s*.19,-.09),roar);
  elbow=mix(elbow,vec3f(.937,.43+.065*breath,.08),roar);
 }else if(a==13.||a==17.||a==15.){
  let perch=a==13.;let botch=a==17.;let strain=sin(2.49*tick);
  duck=select(-.382,-.445,botch)+.031*strain;hip=select(.42,.91,perch);bend=select(1.88,1.79,perch);
  pitch=select(-.38,-.61,botch);spread=.32;
  hand=vec3f(.24,-.32+.079*strain,-.76);elbow=vec3f(.59,-.022,-.32);
  if(perch){hand=vec3f(select(.863,1.096,high),.28+.178*s*breath,.27);elbow=vec3f(.782,.23,.17);}
  if(botch){hand=vec3f(.596,-.218,-.702);}
  if(a==15.){twist=.16*strain;hip+=.57*s;pitch+=.16*strain;}
 }else if(a==14.){
  let fly=smoothstep(0.,.17,t);hand=vec3f(.45+fly*select(.34,.76,high),1.06-.51*fly,-.37);elbow=(root+hand)*.5;
  bend=.43+.22*s;hip=.17*s;lean=.13*breath;
 }
 var p=vp;var n=vn;
 if(id==6.){
  let scale=vec3f(thick,1.,thick);let knee=vec3f(0.,-.615,0.);let flex=-bend*(1.-smoothstep(-.75,-.52,p.y));
  let leg=knee+wrPitch(p*scale-knee,flex);
  let joint=vec3f(0.,-.282,0.);
  p=vec3f(s*spread,min(0.,duck+.056),0.)+toe+joint+wrRotate(wrPitch(leg-joint,hip),swing,0.,0.);
  n=wrRotate(wrPitch(n/scale,flex+hip),swing,0.,0.);
  if(!flat&&a!=14.&&a!=11.&&a!=7.){p.y=max(-1.1,p.y);}
 }else{
  if(id>=2.){
   hand.x*=s;elbow.x*=s;root.x*=s;
   if(id==5.){p=p*thick+elbow;}else{
    let start=select(elbow,root,id==2.);let endpoint=select(hand,elbow,id==2.);
    let axis=normalize(endpoint-start);let side=normalize(cross(axis,vec3f(.18,0.,1.)));
    let basis=mat3x3f(side,axis,cross(side,axis));
    if(id==4.){p=hand+basis*p*(1.+.18*punch+.13*load);}else{p=start+basis*vec3f(p.x*thick,p.y*distance(start,endpoint),p.z*thick);}
    n=basis*n;
   }
  }else if(id==0.){let scale=vec3f(thick,1.,thick);p*=scale;n/=scale;}
  let q=select(twist,.18*twist,id==1.);
  p=wrRotate(p,q,pitch,lean)+vec3f(0.,duck,reach);n=wrRotate(n,q,pitch,lean);
 }
 return mat2x3f(p,n);
}
fn keep(c:VertexOutput)->bool{return vinyl(c.thing)>0.;}
fn vertex(v: VertexInput,k:Thing)->VertexOutput{
 let pose=wrPose(v.at,v.wn,v.partID.x,k);
 var o:VertexOutput;o.at=toWorld(pose[0],k);o.normal=worldNormal(pose[1],k);o.vinyl=v.at;o.code=vec2f(v.partID.y,vinyl(k)-1.);return o;
}
fn fragment(c: VertexOutput)->Lit{
 var mat=round(c.code.x);let slot=round(c.code.y);let p=c.vinyl;let x=abs(p.x);let y=p.y;
 var base=vec3f(.021,.024,.04);var trim=vec3f(1.,.55,.039);var skin=vec3f(.53,.194,.089);
 if(slot==1.){base=vec3f(.92,.009,.025);trim=vec3f(1.,.929,.854);skin=vec3f(.78,.36,.17);}
 if(slot==2.){base=vec3f(.002,.62,.99);trim=vec3f(.009,.032,.156);skin=vec3f(.245,.069,.033);}
 if(slot==3.){base=vec3f(.233,.023,.698);trim=vec3f(1.,.014,.282);skin=vec3f(.627,.239,.12);}
 if(mat==5.){
  mat=0.;let brow=y-.685-.36*x;
  if(slot==0. && (abs(x-(1.1-y)*.56)<.064||x<.041)){mat=2.;}
  if(slot==1. && (abs(brow)<.11||abs(x-.12)<.05)){mat=2.;}
  if(slot==2. && (abs(x-.1)<.06||y<.61||abs(brow)<.09)){mat=2.;}
  if(slot==3. && (abs(x-.207+.082*cos(y*18.))<.083||x<.079)){mat=2.;}
  if(p.z<0.){
   if(abs(brow+.009)<.113 && x<.348 && x>.016){mat=select(2.,0.,slot==1.);}
   if(abs(brow+.011)<.092 && x<.319 && x>.027){mat=3.;}
   if(x>.061 && x<.27 && brow<.043 && brow>-.055+.143*x){mat=4.;}
   if(y<.602-.32*x && x<.217 && y>.431){mat=3.;if(y>.49&&y<.555-.145*x&&x<.117){mat=4.;}}
  }
 }
 if(mat==6.){
  mat=1.;if(x>.35 || y<.04+.45*x){mat=0.;}
  if(abs(y-.039-.454*x)<.039){mat=2.;}
  if(slot==0.){
   mat=0.;let h=.405-y;
   if(abs(x-h*.55)<.049|| (abs(h-.244)<.031&&x<.126)||abs(x-.141-h*.55)<.022){mat=2.;}
  }
 }
 if(mat==7.){mat=select(0.,2.,x>.36);}
 var col=base;if(mat==1.){col=skin;}if(mat==2.){col=trim;}if(mat==3.){col=vec3f(.004,.003,.012);}if(mat==4.){col=vec3f(.98,1.,1.);}
 let bleed=bout_cut(c.thing)*.01;
 let freck=sin(69.*p.x+29.*y)*sin(33.*y+51.*p.z)+sin(p.y*25.+p.x*22.)*.54;
 let streak=abs(abs(p.x)-.135-.027*sin(16.*y));
 let wound=max(.87-1.5*distance(p,vec3f(.12,.86,-.31)),.76-2.*distance(p,vec3f(.22,.2,-.26)));
 if(bleed>0. && ((wound+.23*freck>.86-.49*bleed && y>-.23)||(streak<.027*bleed && y>.08 && y<.94 && p.z<-.23))){col=mix(vec3f(.17,.002,.008),vec3f(.59,.007,.012),saturate(freck+.53));}
 let N=normalize(c.normal);let rim=1.-saturate(dot(normalize(camera.at-c.at),N));
 return Lit(col,c.at,N,select(.43,.3,mat==2.),select(.04,.46,mat==2.&&slot==0.),col*select(.145,.51,mat==2.||mat==4.)+vec3f(.089,.117,.18)*rim*rim);
}`
