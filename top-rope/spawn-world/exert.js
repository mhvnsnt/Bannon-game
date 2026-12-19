import {clamp,wear} from './rules.js'
// Force available at the hip, relative to the load. Ratings and thresholds are Savi's picks.
const strength=[127,97,119,169,162,102]
export function capacity(a,b,lever,drive){
 const base=strength[a.who]*.77+a.mass*.34
 const condition=(.47+.53*a.gas/100)*(1-.32*a.fatigue-.002*a.arms-.34*wear(a))
 const resistance=(.036+.075*Math.abs(Math.sin(b.elapsed*5.3))+.136*b.tug)*b.gas*.01*(.3+.007*b.hp)
 return base*condition/(b.mass*lever*(1+resistance))+(drive?.23:0)+(a.beast>0?.38:0)
}
export function resolution(a,b,r,forced){
 if(!forced&&r>=1.04)return 1
 if(!forced&&r>=.565)return 2
 if(a.boom>.46)return r<.405||a.gas<3?5:3
 return r<.39||a.gas<=1?4:a.boom>.2?3:6
}
