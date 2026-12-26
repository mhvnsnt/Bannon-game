import {show109} from './states109.js'
import {catalog,crew,deskSet,source} from './catalog108.js'
let exhibit119,id119=0;const floors=[];const pool=new Map(),pi=Math.PI,F=-1.24
function put(key,i,x,y,z,r=0,h=0,p=0,b=0){let v=pool.get(key);if(v&&v.i!==i){destroy(v.o);pool.delete(key);v=null}if(!v){const o=spawn({['stock108/p'+i]:true,at:[1,x,y,z],rotation:[p,r,b],size:[1,1,1],passable:true});pool.set(key,v={i,o})}v.live=true;const o=v.o;o.at=[1,x,y,z];o.rotation=[p,r,b];o.size=[1,h||catalog[i][1][1],1];return o}
export function step(){let host=[...having('bout')].find(x=>!x.bout.slot);if(!host)return;let a=host.bout,c=a.pilot?.corner;if(!c)return;if(id119!==c.props119){if(exhibit119)destroy(exhibit119);id119=c.props119;exhibit119=id119?spawn({['display119'+id119]:true,passable:true,at:[1,-6.75,F+1.105+([19,26].includes(id119)?.14:0),1.8],size:[1,id119===1?.16:id119===2?.032:id119===10?.14:id119<=5?.25:id119>15?Math.min(.28,.44/[1,8.55,1,1.23,1.06,1.05,68.24,3.63,2,1,1.04,1.38,1,1.14,1,5.05,5.31,1,40,2.29][id119-16]):.49,1],rotation:[[19,26].includes(id119)?1.57:0,1.57,0]}):null}
 if(c.dojoBout&&!floors.length)for(const [j,y,z,h] of [[0,F,-12.7,3.29514],[1,F-.43,0,.404357],[2,F-.06,.261,.057096]])floors.push(spawn({['nativeHall'+j]:true,at:[1,0,y,z],size:[1,h,1],passable:true}))
 if(!c.dojoBout)while(floors.length)destroy(floors.pop());for(const v of pool.values())v.live=false
 for(const t of having('loot','at')){let i=source(t);if(i<0)continue;const g=t.loot;show109(t,i,put,F,catalog)}
 let n=0;const add=(...args)=>put(n++,...args),dc=[...having('deskCard')][0]?.deskCard,x=dc?.x||0,z=dc?.z||6.525,d=c.desk108
 if(!dc?.closed){add(deskSet[d],x,F,z);add(d%2?30:5,x,F+.78,z-.33);for(let j=-1;j<=1;j++){let id=crew[(c.team108+[0,3,4][j+1])%6];add(id,x+j*.88,F,z+.98,0);add(7,x+j*.88,F,z+1.07,0,.97);add([28,29,31][j+1],x+j*.84,F+.78,z+.17,pi)}add(10,x-.45,F+.78,z+.22);add(15,x+.42,F+.78,z+.2);add(39,x+.55,F+.799,z-.075);add(16,x-.62,F+.78,z+.25);add(67,-3.35,F,7.42,0);add(65,3.4,F,7.42,0)}
 add(78,-4.48,F,6.25);add(9,4.48,F,-6.25,pi);add(8,4.48,F+.432,-6,pi);add(48,-6.75,F,1.8);add([1,42,0][a.round%3],6.75,F+1.103,1.8,0,.109);add(48,6.75,F,1.8)
 if(c.title108&&c.parade&&!a.ready){const u=Math.min(1,(6-c.parade)/4),v=Math.min(1,Math.max(0,(u-.25)/.17));add(49,host.at.x-.6*(1-u)+.21*Math.sin(pi*u),.98+F*(1-v),host.at.z-7.8*(1-u)+.3,0,.274)}
 const win=[...having('bout')].find(f=>f.bout.winner);if(c.title108&&win&&!win.bout.gear){const w=win.belt113;if(w?.[4])add(49,w[0]+.00127*Math.sin(w[3]),w[1]-.239,w[2]+.00127*Math.cos(w[3]),w[3],.274);else if(w)add(49,w[0]-Math.sin(w[3])*.084-Math.cos(w[3])*.084,w[1]-(w[4]?.119:.137),w[2]-Math.cos(w[3])*.084+Math.sin(w[3])*.084,w[3],.274);else add(50,-6.75,F+1.104,1.8,pi/2,.039)}
 if(!id119&&!win&&(!a.ready||c.title108||c.kit34===3))add(a.ready?50:49,-6.75,F+1.104,1.8,pi/2,a.ready?.039:.274);if(a.stip===2&&[...having("titleLine")].length)add(51,0,4.38,0,0,.356)
 for(let j=0;j<4;j++){add(43,j<2?-9.7:9.7,F,-5.8+(j%2)*2.04,pi/2);add([52,53,77,53][j],-7.65,F,-3+j*1.13,pi/2)}
 add(37,-5.7,F,-8.6);add(37,5.7,F,-8.6);add(73,6.6,F,-8.8);add(41,0,F,-16);add(38,-6.8,F,-7.6);add(36,7.45,F,-3.55);for(const [j,i] of [17,34,35,33,40].entries())add(i,7.45,F+1.33,-4.36+j*.4);add(11,7.45,F+1.64,-2.76);add(20,-6.75,F,-3.3);add(22,-6.75,F,-1.8);add(32,13,F,-12,0,.18)
 // Live square corners. Source corner is -X/+Z; model forward is reversed on import.
 const ring=[...having('ring','buckles')][0]
 if(ring&&!ring.venue&&!ring.six36&&!ring.sleeves){
  for(let i=0;i<4;i++){
   const x=i<2?1:-1,z=i===0||i===3?1:-1,r=(i-1)*pi/2
   if(Math.floor(ring.trim29/25)%5)add(60,5.14*x,F,5.14*z,r,2.92)
   for(const h of [.52,1,1.48]){
    add(81,4.92*x,h-.052,4.92*z,r,.104)
    if(h<1.48||!(ring.buckles.open&(1<<i)))add(82,4.65*x,h-.179,4.65*z,r,.33)
   }
  }
 }
 for(const [k,v] of pool)if(!v.live){destroy(v.o);pool.delete(k)}
}
