// Ringside kit • geometry only
import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const schema='u8',bounds=6,shader=material()
export function mesh(m,lod,t){
 const k=t.props,bent=(k===1||k===4||k===10||k===11)&&t.loot?.bent
 if(k===8||t.loot&&[1,2,3,4,5,15,17,18].includes(t.loot.kind))return
 build(m,g=>{
 const sides=[-1,1],pi=Math.PI
 const ink=[.207,.026,240,.54,.13], pad=[.32,.05,225,.44,.12],iron=[.46,.041,239,.32,.62],steel=[.71,.037,225,.32,.63],edge=[.87,.022,214,.25,.49],gold=[.85,.163,83,.34,.32],wine=[.34,.131,19,.4,0],red=[.58,.216,23,.33,.04],oak=[.68,.117,62,.62,0],honey=[.81,.104,75,.56,0]
 const skin=t.loot?.skin37||0
 function paint([l,c,h,r,s]){if(skin&&l<.6){l=.52;c=.16;h=[0,78,24,225][skin]}g.color(l,c,h);g.roughness(r);g.metalness(s)}
 function box(c,x,y,z,w,h,d,b=0){paint(c);g.box([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],b)}
 function rod(c,a,b,r,R=r,n=10){paint(c);g.cylinder(a,b,r,R,n)}
 function local(x,y,z,rx,ry,rz,draw){g.save();g.translate(x,y,z);g.rotate(rx,ry,rz);draw();g.restore()}
 function slash(x,y,z,w,h,n,c=gold){
  paint(c);const a=w/(n+.43)
  for(let i=0;i<n;i++){
   let u=x-w/2+i*a
   g.quad([u,y-h/2,z],[u+.62*a,y-h/2,z],[u+1.32*a,y+h/2,z],[u+.7*a,y+h/2,z])
  }
 }
 // Split peak stamp
 function crest(x,y,z,w,c=gold){
  local(x,y,z,0,0,0,()=>{g.scale(w,w,w);paint(c)
   g.quad([-.5,-.37,0],[-.28,-.37,0],[.1,.3,0],[0,.5,0]);g.quad([.075,.035,0],[.29,-.37,0],[.5,-.37,0],[.185,.23,0]);g.quad([-.23,-.32,0],[.22,-.1,0],[.16,.005,0],[-.14,-.14,0]);g.tri([-.105,-.35,0],[0,-.48,0],[.12,-.24,0])})
 }
 if(k===15){for(let j=0;j<155;j++){const r=Math.sqrt(j)*.095,x=r*Math.cos(j*2.4),z=r*Math.sin(j*2.4);rod(gold,[x,0,z],[x,.016,z],.034);rod(edge,[x,.01,z],[x+.025,.074,z],.011,.002)}}
 else if(k===16){for(const s of sides){for(const a of sides){paint(ink);g.torus([s*.36,.13,a*.52],[1,0,0],.095,.032);rod(steel,[s*.36,.2,a*.52],[s*.36,.97,a*.52],.026)}for(let i=-6;i<=6;i++)rod(steel,[s*.36,.45,i*.085],[s*.36,1,i*.085],.012);for(let j=0;j<5;j++)rod(steel,[s*.36,.46+j*.13,-.52],[s*.36,.46+j*.13,.52],.018)}box(iron,0,.44,0,.75,.04,1.08);rod(red,[-.42,1,.52],[.42,1,.52],.048);rod(steel,[-.37,1,-.52],[.37,1,-.52],.026)}
 else if(k===17){box(ink,0,.08,0,1.56,.09,.31,.04);paint(gold);g.sphere([0,.145,0],[.31,.071,.24],24);for(const s of sides)box(gold,s*.49,.14,0,.19,.05,.2,.021)}
 else if(k===18){for(let j=-1;j<=1;j++){rod(edge,[j*.083,0,-.82],[j*.083,0,.82],.039);for(const s of sides)rod(iron,[j*.083,0,s*.82],[j*.083,0,s*.87],.041)}}
 else if(k===19){box(ink,0,.45,0,1.5,.9,.5,.055);box(gold,0,.92,0,1.62,.075,.56,.025);crest(0,.48,.26,.43)}
 else if(k===1||k===10){
  const open=k===10,foot=open?.29:.04,back=open?-.23:-.035
  for(const s of sides){
   const x=s*.265
   if(bent){
    rod(steel,[x,.02,foot],[x,.47,.021],.029)
    rod(steel,[x,.47,.021],[x+.226,.817,back],.031)
   }else rod(steel,[x,.02,foot],[x,.953,back],.029)
   rod(iron,[x-s*.049,.02,-foot],[x-s*.049,.51,open?.12:.035],.028)
   for(const f of sides){let u=f>0?x:x-s*.049;rod(ink,[u,0,foot*f],[u,.07,foot*f],.036)}
   rod(gold,[s*.23,.47,.021],[s*.308,.47,.021],.047)
   rod(ink,[s*.308,.47,.021],[s*.315,.47,.021],.023)
  }
  if(bent){g.save();g.translate(.226,-.136,0)}
  rod(steel,[-.266,.953,back],[.266,.953,back],.03)
  
  local(0,.852,back+.04,open?-.29:0,0,0,()=>{
   box(ink,0,0,0,.53,.221,.084,.034);box(pad,0,0,.039,.47,.165,.034,.014);crest(0,0,.057,.144)
   for(const s of sides)slash(.151*s,0,.058,.102,.047,3)
   slash(0,0,-.043,.36,.09,6)
  })
  if(bent)g.restore()
  rod(iron,[-.212,.15,-foot*.82],[.212,.15,-foot*.82],.021)
  local(0,open?.494:.43,open?.026:.077,open?-pi/2:0,0,bent?.19:0,()=>{
   box(iron,0,0,0,.49,.493,.067,.03);box(gold,0,0,.025,.46,.463,.037,.018);box(ink,0,0,.047,.45,.455,.056,.027);crest(0,.01,.076,.285,pad)
  })
 }else if(k===2){
  rod(honey,[0,0,0],[0,1.34,0],.042,.033,12)
  for(let i=0;i<8;i++)local(0,0,0,0,i*pi/4,0,()=>rod(oak,[0,.32,.041],[0,1.32,.031],.006,.006,5))
  rod(ink,[0,.003,0],[0,.36,0],.049,.044)
  for(let i=0;i<8;i++)rod(i%3?pad:gold,[0,.023+i*.041,0],[0,.04+i*.041,0],.051)
  for(const y of [.36,.73,1.13,1.31])rod(y===.36?gold:ink,[0,y,0],[0,y+.046,0],y===.36?.064:.045)
 }else if(k===3){
  paint(steel);g.lathe([[0,0],[.252,0],[.27,.02],[.325,.806],[.309,.806],[.25,.055],[0,.055]],24)
  rod(ink,[0,.05,0],[0,.069,0],.251,.251,24)
  for(let i=0;i<18;i++)local(0,0,0,0,i*pi/9,0,()=>rod(edge,[0,.102,.272],[0,.716,.316],.016,.017,6))
  for(const [r,y] of [[.278,.055],[.329,.74],[.344,.799]]){paint(iron);g.lathe([[r-.037,y-.019],[r,y-.019],[r,y+.019],[r-.037,y+.019],[r-.037,y-.019]],24)}
  // keep the mouth open
  for(const s of sides){local(0,.64,0,0,s*pi/2,0,()=>{paint(iron);g.tube([[-.09,0,.278],[-.09,0,.39],[.09,0,.39],[.09,0,.278]],.023,8)})}
 }else if(k===4||k===11){
  const open=k===11
  for(const f of open?sides:[1])local(0,0,open?f*.755:0,open?-f*.3:0,0,0,()=>{
   for(const s of sides){let x=.333*s
    if(bent){
     for(const h of sides)local(x+.18,1.24+.61*h,0,0,0,.29*h,()=>{
      box(steel,0,0,0,.103,1.319,.114,.015);box(iron,0,0,.058*f,.06,1.212,.005)
     })
     box(gold,x+.349,1.24,0,.116,.102,.134,.017)
    }else{box(steel,x,1.24,0,.103,2.46,.114,.015);box(iron,x,1.26,.058*f,.06,2.29,.005)}
    box(ink,x,open?.089:.067,0,.127,.134,.145,.014);box(gold,x,.172,0,.11,.06,.124,.008)
    local(x,.55,.063*f,0,0,pi/2,()=>slash(0,0,0,.38,.061,5))
   }
   for(let i=0;i<7;i++){let y=.305+i*.315,u=bent?.356-.29*Math.abs(y-1.24):0;box(edge,u,y,0,.58,.077,.107,.012);box(ink,u,y+.038,0,.53,.009,.08)}
  })
  box(ink,0,open?2.384:2.46,0,.826,.159,open?.285:.155,.029)
  for(const s of sides){slash(0,open?2.384:2.46,(open?.144:.079)*s,.72,.084,7);if(open)box(gold,.394*s+(bent?.31:0),1.04,0,.032,.07,.958,.009)}
 }else if(k===5||k===12||k===13){
  const broken=k===13,up=k===12
  for(const s of sides)local(0,up?.878:broken?.071:.132,0,0,0,broken?s*.295:0,()=>{
   const x=s*.69
   const gap=broken?.32:0
   box(ink,x+s*gap/2,-.054,0,1.37-gap,.11,1.55,.018)
   box(oak,x+s*gap/2,.003,0,1.34-gap,.044,1.505,.013)
   for(let i=0;i<9;i++){
    const z=(i-4)*.165,u=broken?[.09,.235,.16,.29,.11,.24,.12,.3,.135][i]:0
    box(i%3?honey:oak,x+s*u/2,.02,z,1.327-u,.022,.162,.005)
    if(broken){
     box(oak,s*(u+.227),-.037,z,.4,.116,.161,.005)
     const point=[s*(u-.055),.057,z+.041],a=[s*(u+.042),.03,z-.079],b=[s*(u+.042),.03,z+.079],c=[s*(u+.035),-.089,z]
     paint(honey);g.tri(point,a,b);paint(oak);g.tri(a,point,c);g.tri(b,point,c)
    }
    paint(oak);g.tri([s*.44,.032,z+.025],[s*1.17,.032,z+.014],[s*1.09,.032,z+.032])
   }
   local(x,.034,0,-pi/2,0,0,()=>{for(let f of sides)slash(s*gap/2,f*.644,0,1.17-gap,.119,9,ink)})
   for(const f of sides){slash(x+s*gap/2,-.049,f*.777,1.18-gap,.066,12);rod(iron,[s*.96,-.095,f*.56],[s*(up?1.115:broken?.455:.18),up?-.842:-.096,f*.56],.036)}
   rod(steel,[s*(up?1.115:broken?.455:.18),up?-.842:-.096,-.575],[s*(up?1.115:broken?.455:.18),up?-.842:-.096,.575],.036)
  })
  if(!broken)local(0,up?.916:.169,0,-pi/2,0,0,()=>crest(0,0,0,.845,ink))
 }else if(k===6||k===7){
  box(ink,0,.056,0,2.18,.112,1.29,.026);box(k===7?wine:pad,0,.109,0,2.1,.04,1.22,.016)
  for(const s of sides)local(0,.132,s*.548,-pi/2,0,0,()=>slash(0,0,0,2.032,.092,16))
  if(k===7){for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
   let x=i*.214+(j%2)*.039,z=j*.2
   rod(iron,[x,.125,z],[x,.168,z],.082,.062,6);rod(edge,[x,.168,z],[x,.316,z],.058,.007,6)
  }}else{
   for(let i=0;i<3;i++){
    const line=[]
    for(let j=0;j<=40;j++){let a=j*pi/4+i*2,x=-.974+j*.0487,y=.225+.082*Math.sin(a),z=(i-1)*.297+.151*Math.cos(a)
     line.push([x,y,z]);if(j%4===1)for(const s of sides)rod(edge,[x,y,z],[x+s*.072,y+.078,z+s*.07],.034,.003,5)
    }
    paint(steel);g.tube(line,.023,6)
   }
  }
 }else if(k===8){
  for(let i=0;i<3;i++){
   let y=.293*(i+1),z=.719-.483*i
   box(iron,0,y/2,z-.241,1.844,y,.48,.018);box(steel,0,y-.03,z-.235,1.9,.068,.481,.013)
   box(ink,0,y-.167,z,1.31,.124,.023,.011);slash(0,y-.167,z+.014,1.206,.091,12)
   for(const s of sides){box(ink,.925*s,y-.163,z-.24,.014,.108,.252,.006);rod(edge,[.8*s,y-.17,z-.04],[.8*s,y-.17,z+.017],.047,.047,8)}
   for(let j=0;j<4;j++)box(iron,0,y+.005,z-.079-j*.104,1.74,.009,.025)
  }
 }else if(k===9){
  box(iron,0,.15,0,2.967,.077,.089,.014)
  for(let i=-8;i<=8;i++)box(iron,i*.17,.573,0,.048,.852,.063,.008)
  for(const s of sides){box(steel,1.46*s,.52,0,.071,1.006,.082,.014);box(ink,1.46*s,.047,0,.079,.094,.615,.018)}
  box(ink,0,1,0,2.995,.189,.202,.045);box(pad,0,.597,0,.572,.571,.119,.043)
  for(const f of sides)local(0,0,0,0,f<0?pi:0,0,()=>{crest(0,.6,.061,.429);for(const s of sides)slash(s*.87,1,.103,1.091,.078,10)})
 }else if(k===14){
  for(const [x,y,a] of [[-.138,.094,-.24],[.073,.059,.28],[.158,.219,.16],[-.067,.283,-.29],[.047,.405,.24]]){
   local(x,y,0,0,a,a,()=>{
    paint(wine);g.sphere([0,0,.012],[.069,.058,.028],8)
    rod(red,[0,0,.016],[0,.013,.089],.043,.027,7);rod(steel,[0,.013,.089],[0,.021,.166],.027,.031,7);rod(edge,[0,.021,.161],[0,.021,.185],.046,.037,7)
    rod(red,[-.023,-.015,.021],[-.039,-.088,.012],.018,.006,5)
   })
  }
 }
 })
}
