import {mat} from './positions.js'
export const blows=['JAB','PALM RISE','SHOVEL','LEFT HOOK','RIGHT CROSS','HAYMAKER','HAMMER','GUT SHOT','LARIAT','BACKFIST','LOW KICK','HIGH KICK','SWEEP','ROUNDHOUSE','SIDE KICK','UPPERCUT']
export function direction(x,z){return Math.hypot(x,z)<.32?0:Math.abs(x)>Math.abs(z)?x<0?3:4:z<0?1:2}
export function striking(b){return [1,2,10].includes(b.action)&&!b.hitting}
export function name(b){
 const p=b.place
 if(p===14&&b.action===10)return 'ROPE DROPKICK'
 if(mat(p))return ['HEAD','BODY','LEG'][(p-2)%3]+(b.action===10?' KICK':b.action===2?' STOMP':' CHECK')
 return blows[b.blow]
}
export function target(b){
 const p=b.place
 if(mat(p))return [0,1,3][(p-2)%3]
 if(p===10||p===14||p===20)return 0
 if(p===15||p===16||p===17)return [1,0,0,1,0,2][b.who]
 if(p===8||p===13||p===18||p===19||p===21)return [1,0,1,1,0,2][b.who]
 if(p===11||p===9||p===1)return 1
 if(p===12)return b.action===1?2:0
 if(b.who===5&&b.action===2||b.blow===3&&b.who===1)return 2
 return [0,0,1,0,2,1,0,1,0,0,3,0,3,0,1,0][b.blow]
}
// A new contact is timed against the last recovery, not a single fixed BPM.
export function tune(b,key,dir){
 const p=b.place
 dir=b.pilot?.corner.comboDir[b.flow%4]||dir
 b.blow=key===4&&b.power?15:(key===4?10:key===2?5:0)+dir
 if(key===4)b.move=b.blow===15?11:b.blow===10||b.blow===12?9:10
 const tempo=[1,.96,.93,1.03,1.06][dir]*(mat(p)?1.14:p===15||p===16?.78:1)
 const pace=tempo/(1+.045*Math.max(0,b.flow-1))
 b.wind*=pace;b.lock*=pace
 if(b.clock>0){b.deadline=b.clock+b.wind;b.clock=0}else b.deadline=0
}
export function connect(b){
 const perfect=b.deadline>0&&Math.abs(b.deadline-b.wind-.14)<.135
 b.flow=perfect?Math.min(6,b.flow+1):1;b.deadline=0
 b.clock=b.lock+.275
}
