import {rows82,source82} from './bank82.js'
import {key81} from './companion81.js'
export const sources=new Map(),deck={row:-1,frame:-1,channels:new Map(),values:null}
for(let i=0;i<rows82.length;i++){
 const file=source82[i][0];if(!sources.has(file))sources.set(file,[]);sources.get(file).push(i)
}
// Each export retains a separate clock and coordinate spaces; file membership is not a pairing.
export function cue82(row,now){if(row!==deck.row){deck.row=row;deck.frame=-1;deck.channels=new Map();deck.values=null;deck.start=now}}
export function tick82(x,now){
 const i=deck.row,meta=source82[i];if(!meta||x._retarget.source_clip!==rows82[i][0])return
 if(!deck.values){
  const p=x.performers[0];deck.start=now
  for(const [prefix,group] of [['tracks/',p.tracks],['_raw2k/',p._raw2k],['',{_root:p._root,_hipsLocal:p._hipsLocal}]])for(const [name,t] of Object.entries(group)){
   const stride=1+(t.q?4:0)+(t.p?3:0),flat=new Int32Array(stride*t.t.length)
   for(let j=0,o=0;j<t.t.length;j++){flat[o++]=t.t[j];if(t.q)for(let k=0;k<4;k++)flat[o++]=t.q[j*4+k];if(t.p)for(let k=0;k<3;k++)flat[o++]=t.p[j*3+k]}
   deck.channels.set(prefix+name,{flat,stride,rotation:!!t.q,translation:!!t.p,offset:deck.channels.size*7,at:0})
  }
  deck.values=new Float32Array(deck.channels.size*7)
 }
 const frame=Math.floor((now-deck.start)*60+.000001)%meta[1]
 if(frame!==deck.frame){deck.frame=frame;for(const t of deck.channels.values())key81(deck.values,t,frame)}
 return frame/(60*x.duration)
}
