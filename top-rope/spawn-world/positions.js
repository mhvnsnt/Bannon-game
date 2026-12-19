import {edge,corner,rope} from './rules.js'

export const labels=['FRONT','REAR WAISTLOCK','FACE UP · HEAD','FACE UP · SIDE','FACE UP · LEGS','FACE DOWN · HEAD','FACE DOWN · SIDE','FACE DOWN · LEGS','BACK TO PADS','FACING PADS','SEATED','TREE OF WOE','TOP ROPE','ROPE LEAN','DRAPED','REBOUND','PULL-BACK','APRON','ROPE GROGGY','CORNER GROGGY','BENT OVER','STUNNED']
export const mat=p=>p>=2&&p<=7
export const pads=p=>p>=8&&p<=12||p===19
export const cable=p=>p===13||p===14||p===18
export function site(f,t){
 const b=t.bout,r=t.rotation.y,dx=f.at.x-t.at.x,dz=f.at.z-t.at.z,d=dx*Math.sin(r)+dz*Math.cos(r)
 if(b.room38&&b.action!==8)return d>0?1:0
 if(b.action===8){const a=d*(b.plane?-1:1);return (b.plane?5:2)+(a>.29?0:a<-.29?2:1)}
 if(b.action===18)return 14
 if(b.action===20)return b.place
 if(b.apron||f.bout.apron)return 17
 if(b.action===16||b.bounce>0)return b.route===5&&b.action===16?16:15
 if(!b.outside&&corner(t.at))return b.rock?19:t.at.x*Math.sin(r)+t.at.z*Math.cos(r)<0?9:8
 if(rope(t))return b.rock?18:13
 if(b.rock||b.action===6)return b.part===1?20:21
 return d>.15?1:0
}
// Path ids: 1 drive, 2 overhead, 3 spike, 4 neck, 5 back, 6 vertical, 7 drag,
// 8 joint snap, 9 mat press, 10 turn-over, 11 avalanche, 12 rope drop, 13 short arm.
export const families=['','BODY SLAM','BELLY SUPLEX','HEAD SPIKE','NECKBREAKER','BACKBREAKER','VERTICAL SUPLEX','ARM DRAG','LIMB SNAP','MAT PRESS','TURNOVER','AVALANCHE SUPLEX','ROPE GUILLOTINE','SHORT ARM']
const pair=[
 ['777177','642135'],['247254','252632'],['998998','349534'],['889898','591598'],['888898','a99a98'],['998998','434534'],['989998','a8a598'],['888898','98a998'],
 ['177157','652135'],['247257','254632'],['998998','451139'],['948998','464135'],['747157','bbbbbb'],['c7c1c7','251634'],['cc7cc7','4c1435'],['7d7177','152631'],['ddddd7','451135'],['c77cc7','241635'],['c7ccc7','651234'],['157157','652135'],['47d157','634135'],['777157','251634']]
export function family(b,m){
 if(m===7)return [2,7,3,1,3,0][b.who]
 if(m===8||m===5||m===6)return 0
 if(b.release)return b.release===1?2:1
 if(b.place<2&&b.hold===2)return m<3?4:6
 if(b.place<2&&b.hold===3)return m<3?7:1
 const p=b.place===0&&b.hold===1?1:b.place
 return parseInt(pair[p][m>=3?1:0][b.who],16)
}
export function moveName(b){
 const p=b.place,g=b.path
 if(!g)return ''
 if(mat(p))return ['HEAD','RIB','KNEE'][(p-2)%3]+' '+(g===8?'WRENCH':g===9?'CRUSH':g===10?'ROLL':'DROP')
 if(g===2&&(p===1||b.hold===1))return 'GERMAN SUPLEX'
 if(g===7)return ['ARM DRAG','WRIST WHIP','RIB THROW','GIANT TOSS','EVICTION','WRIST TRAP'][b.who]
 return families[g]
}
export function settle(t,p){
 const x=t.at.x,z=t.at.z
 if(pads(p)){
  t.at.x=Math.sign(x||1)*4.26;t.at.z=Math.sign(z||1)*4.26
  t.rotation.y=Math.atan2(t.at.x,t.at.z)+(p===9?Math.PI:0)
 }else if(cable(p)){
  const k=Math.abs(x)>Math.abs(z)?'x':'z';t.at[k]=Math.sign(t.at[k])*(p===14?4.73:4.55)
  t.rotation.y=(k==='x'?Math.sign(x)*Math.PI/2:z>0?0:Math.PI)+(p===14?Math.PI:0)
 }
}
