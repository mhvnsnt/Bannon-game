import {clamp,wear} from './rules.js'
// Same extension curve on the rig and at contact. Mean speed through the last third of the swing.
export function extension(t,b){
 const duration=b.action===2?.19:b.action===10?.21:Math.max(.07,b.wind-.005)
 const u=clamp(1+(t-b.wind)/duration,0,1)
 return u*u*(3-2*u)
}
export function impact(a,b,angle,base,part,hand){
 const x=-Math.sin(angle),z=-Math.cos(angle)
 const inbound=-(b.vx*x+b.vz*z),advance=Math.max(a.boost||0,a.vx*x+a.vz*z,a.stored||0)
 const close=clamp(advance+inbound,-4,12)
 const arc=hand?(a.action===1?.73:a.action===2?1.41:a.move===11?1.33:1.62):.98
 const duration=hand?(a.action===1?a.wind-.005:a.action===2?.19:.21):.16
 const tip=arc*(hand?extension(a.wind,a)-extension(a.wind-duration*.66,a):.75)/(duration*.66)
 const energy=clamp(1-a.fatigue*.24-(100-a.gas)*.0021-wear(a)*.41,.5,1)
 const speed=tip*energy+.4*close+.15*Math.max(0,inbound)
 const weight=Math.pow(a.mass/106,.37)*Math.pow(108/b.mass,.17)
 const factor=clamp((.43+.078*speed)*weight,.46,1.62)
 const damage=Math.max(3,Math.round(base*factor))
 const shock=Math.round((hand&&a.action===1?31:hand&&a.action===2?65:47)*factor*(part===0?1.16:part===3?.77:1))
 return {damage,shock,velocity:speed}
}
