export const masses=[111,84,99,149,143,91]
export const holds=['COLLAR & ELBOW','REAR WAISTLOCK','SIDE HEADLOCK','FIREMAN’S CARRY']
export const moves=['','ARM DRAG','SNAPMARE','SUPLEX','POWER SLAM','HEADBUTT','KNEE LIFT','FAULT LINE','IRISH WHIP','LOW KICK','ROUNDHOUSE','UPPERCUT']
export const parts=['HEAD','RIBS','ARMS','LEGS']
export const routes=['','TO THE ROPES','TO THE POST','OVER THE TOP']
export const edge=p=>Math.max(Math.abs(p.x),Math.abs(p.z))
export const corner=p=>Math.min(Math.abs(p.x),Math.abs(p.z))>3.22
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const dist=(f,t)=>Math.hypot(f.at.x-t.at.x,f.at.z-t.at.z)
export const kickout=b=>Math.max(3,5+Math.round((100-b.hp)*.072+(b.head+b.ribs)*.015)+(b.cover>=13?[-1,0,1][b.cover%3]:[0,0,1,2,2,1,0,1,0,-2,-1,-1,-2][b.cover||0]))
export function limb(f,t){
 const yaw=t.rotation.y,dx=f.at.x-t.at.x,dz=f.at.z-t.at.z
 // nearest arm or boot on the prone silhouette
 return (dx*Math.sin(yaw)+dz*Math.cos(yaw))*(t.bout.plane?-1:1)<-.18?3:2
}
import {wall,hasRope} from './ringside.js'
export const rope=t=>!t.bout.outside&&hasRope(t.bout,wall(t.at))&&edge(t.at)>3.96
export const limit=(a,b)=>Math.round(20+(b.mass-78)*.56+(100-a.mass)*.21+a.arms*.21)
export const wear=b=>Math.min(.48,(100-b.hp)*.002+b.legs*.003+b.ribs*.0007)
