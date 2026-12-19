let marks=[],sprays=[],seen=[],round=-1,seed=8476
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function spray(kind,x,y,z,force){
 const o=spawn({at:[1,x,y,z],size:[1,1,1],chips:{kind,force,age:0,seed:Math.floor(rand()*65535)},passable:true,ends:time.now+1.28})
 sprays.push(o)
}
export function bloodFX(dt){
 for(let i=sprays.length-1;i>=0;i--){const o=sprays[i];if(o.chips===undefined)sprays.splice(i,1);else o.chips.age+=dt}
 for(const f of having('bout','at')){
  const b=f.bout
  if(!b.active)continue
  if(b.round!==round){
   for(const o of marks)if(o.at!==undefined)destroy(o)
   for(const o of sprays)if(o.at!==undefined)destroy(o)
   round=b.round;marks=[];seen=[];sprays=[]
  }
  const x=f.at.x,z=f.at.z,ground=b.outside?-1.22:.02,flat=b.action===8&&b.air<=0
  const y=flat?ground+.37:Math.max(ground+.48,f.at.y+.47),force=b.cut*.01
  let m=seen[b.slot]
  if(!m){m={blood:b.blood,glass:b.glass,crash:b.crash,down:false,x,z};seen[b.slot]=m}
  if(b.glass!==m.glass){m.glass=b.glass;spray(1,x,ground+1.04,z,force)}
  if(b.crash!==m.crash){m.crash=b.crash;spray(2,x,ground+.53,z,force)}
 }
}
