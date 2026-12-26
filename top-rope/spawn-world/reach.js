import {cast} from './cast.js'
import {dimensions,execution as cfg} from './dimensions.js'
import {mat} from './positions.js'
import {clamp} from './rules.js'
// BANNON_REACH corridor. Use metres on the existing fighters instead of
// scaling a 2m hit sphere. My tuning: stance, knuckle and target radii.
const stature=b=>(1+.01*(b?.pilot?.corner.form[b.who*2+1]||0))*(b?.persona?cast[b.persona-1][7]/dimensions[b.who].height:1)
const agility=[.68,.98,.61,.34,.32,.95]
export function closure(b,c){
 const r=dimensions[b.who],other=dimensions[c.who]
 return cfg.grappleClosure+(r.arm+.22*r.height)*stature(b)+.12*other.height*stature(c)+.14*agility[b.who]
}
export function reachBand(b,t,gap){
 if(b.hitting)return {max:3.17,power:1,lean:0}
 const r=dimensions[b.who],a=agility[b.who],v=dimensions[t?.who||0]
 const kick=b.action===10&&b.move!==11||mat(b.place)&&b.action===2
 const dims=b.pilot?.corner.buildShape,i=b.who*4;const distance=(kick?r.leg:r.arm+.12)*(1+.005*((dims?.[i+2]||0)+(dims?.[i+3]||0)))
 const stance=r.height*(kick?.155:.262)+r.body*(kick?.32:.72)
 const radius=v.height*(mat(b.place)?.265:.161)
 const reach=(distance+stance)*stature(b)+radius*stature(t)+(b.who===1&&!kick?.145:0)+(b.place===14?.29:0)
 const clean=cfg.clean*reach,max=reach*(cfg.lean+(cfg.max-cfg.lean)*a)
 const over=clamp((gap-clean)/(max-clean),0,1)
 return {max,over,power:gap>max?0:1-.45*(over*over*.6+over*.4),lean:over*a*(.5+.005*b.gas)}
}
