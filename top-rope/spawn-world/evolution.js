// Per-pilot career, six independent roster lines. In solo the sparring partner
// lives on that same card. In multiplayer each pilot keeps their own library.
import {roster} from './roster.js'
export const schema={
 wins:'u32[6]',losses:'u32[6]',note:'f32[6]',style:'f32[30]',ascendedAtWin:'u32[60]',
 // negative amplitude = owned. Zero = not yet encountered.
 amp:'f32[384]',signature:'u8[384]',latest:'u8[6]',combos:'u8',codes:'u32[52]',types:'u8[52]'
}
const kinds=['strike','grapple','submission','slam','aerial']
const base=[.4,.25,.15,.12,.08]
const ids=['jab','haymaker','lowKick','spinningElbow','clinch','suplex','powerbomb','backSuplex','submissionHold','aerialDive','forkliftCarry','craneSlam']
const types=[0,0,0,0,1,3,3,3,2,4,1,3]
const risk=[.10,.35,.15,.30,.20,.30,.45,.35,.25,.55,.25,.40]
const round=n=>Math.round(n*10000)/10000
// Cosmology.js not supplied. Ten equal bands; category floor + half risk.
const freq=types.map((k,i)=>round([.02,.09,.23,.34,.56][k]+risk[i]*.5))
const plane=n=>Math.min(10,1+Math.floor(n*10))
const resonance=(a,b)=>1/(1+24*(a-b)*(a-b))
const aspiration=.22
function unpack(code){
 const parts=[]
 while(code){parts.unshift((code&15)-1);code>>>=4}
 return parts
}
function category(e,i){return i<12?types[i]:e.types[i-12]}
function pitch(e,i){
 if(i<12)return freq[i]
 const seq=unpack(e.codes[i-12]);let sum=0
 for(const j of seq)sum+=freq[j]
 return Math.min(1,round(.06+sum/seq.length))
}
function move(e,i){
 const code=i<12?0:e.codes[i-12]
 return {id:code?'link'+code:ids[i],name:'unknown',category:kinds[category(e,i)],frequency:pitch(e,i),origin:code?'synthesized':'primitive',sequence:unpack(code).map(j=>ids[j])}
}
export function getLibrary(e){const out=[];for(let i=0;i<12+e.combos;i++)out.push(move(e,i));return out}
function seed(e,w){
 if(e.note[w])return
 e.note[w]=.05
 for(let k=0;k<5;k++)e.style[w*5+k]=base[k]
 for(let i=0;i<12+e.combos;i++)e.amp[w*64+i]=resonance(pitch(e,i),.05)>.6?-1:.05
}
function store(e,code,k){
 for(let j=0;j<e.combos;j++)if(e.codes[j]===code)return j+12
 if(e.combos>=52)return -1
 const j=e.combos;e.codes[j]=code;e.types[j]=k;e.combos++
 return j+12
}
export function registerSynthesizedMove(e,m,w){
 let code=0
 if(!m.sequence.length||m.sequence.length>8)return null
 for(const name of m.sequence){const j=ids.indexOf(name);if(j<0)return null;code=(16*code+j+1)>>>0}
 const i=store(e,code,Math.max(0,kinds.indexOf(m.category)))
 if(i<0)return null
 if(w>=0&&w<6){
  seed(e,w);const index=w*64+i
  if(!e.signature[index]){e.latest[w]=i;e.signature[index]=1}
  e.amp[index]=-1
 }
 return move(e,i)
}
export function getFighterCard(e,w){
 const note=e.note[w]||.05,styleWeights={},unlockedMoves=[],signatureMoves=[],surfacing=[],ascensions=[]
 for(let j=0;j<5;j++)styleWeights[kinds[j]]=e.note[w]?e.style[w*5+j]:base[j]
 for(let j=0;j<10;j++){const win=e.ascendedAtWin[w*10+j];if(win)ascensions.push({plane:j+1,win})}
 for(let i=0;i<12+e.combos;i++){
  const m=move(e,i),r=resonance(m.frequency,note),a=e.amp[w*64+i]
  if(e.signature[w*64+i])signatureMoves.push(m.name)
  if(a<0||(!e.note[w]&&r>.6))unlockedMoves.push(m.id)
  else surfacing.push({name:m.name,amplitude:a||(e.note[w]?.02:.05),resonance:r})
 }
 surfacing.sort((a,b)=>b.amplitude*b.resonance-a.amplitude*a.resonance)
 return {id:roster[w],record:{wins:e.wins[w],losses:e.losses[w]},plane:plane(note),signatureFrequency:note,styleWeights,unlockedMoves,signatureMoves,surfacing:surfacing.slice(0,3),ascensions}
}
export function getRoster(e){return roster.map((_,i)=>getFighterCard(e,i))}
function lean(e,w,k,gain){
 if(!(w>=0&&w<6&&k>=0&&k<5&&Number.isFinite(gain)))return
 const start=w*5,weights=Array.from({length:5},(_,i)=>e.style[start+i]||0)
 weights[k]=round(weights[k]+gain)
 const sum=weights.reduce((a,b)=>a+b,0)
 if(!(sum>0))return
 for(let j=0;j<5;j++)e.style[start+j]=round(weights[j]/sum)
}
function victory(e,w,k){
 e.wins[w]++
 const old=e.note[w],n=Math.min(1,round(old+(1-old)*.06+.004));e.note[w]=n
 if(plane(n)>plane(old))e.ascendedAtWin[w*10+plane(n)-1]=e.wins[w]
 let best=-1,score=.08
 for(let i=0;i<12+e.combos;i++){
  const ix=w*64+i,a=e.amp[ix];if(a<0)continue
  const v=pitch(e,i),r=resonance(v,n),amp=round((a||.02)+.05*r*(category(e,i)===k?1.6:1))
  e.amp[ix]=amp
  if(v<=n+aspiration&&amp*r>score){best=i;score=amp*r}
 }
 lean(e,w,k,.04)
 if(best<0)return null
 e.amp[w*64+best]=-1;return move(e,best)
}
function defeat(e,w,l,v,k){
 seed(l,v);l.losses[v]++;lean(l,v,k,.05)
 if(e.note[w]>l.note[v])l.note[v]=round(l.note[v]+.10*(e.note[w]-l.note[v]))
 const j=e.latest[w]-12
 if(j<0)return
 const i=store(l,e.codes[j],e.types[j]);if(i<0)return
 const ix=v*64+i
 if(l.amp[ix]>=0)l.amp[ix]=round(l.amp[ix]+.10)
}
function book(seats,b){return (b.pilot||seats[0].bout.pilot)?.evolution}
// One call at the final bell. Never award a win per eliminated rival.
export function finishCard(seats,last){
 const b=last.bout,w=b.who,e=book(seats,b),s=last.matwork
 if(!e||!s||s.paid)return null
 s.paid=true;seed(e,w)
 let k=0
 for(let j=1;j<5;j++)if(s.uses[j]>s.uses[k]||(s.uses[j]===s.uses[k]&&e.style[w*5+j]>e.style[w*5+k]))k=j
 const learned=victory(e,w,k)
 for(const f of seats)if(f!==last&&f.bout.active){const l=book(seats,f.bout);if(l)defeat(e,w,l,f.bout.who,k)}
 return learned
}
// Successful contacts, not input spam. Also callable with explicit category.
export function record(f,kind){
 const b=f.bout,s=f.matwork;if(!s)return
 const k=kind?kinds.indexOf(kind):b.action===14?4:b.action===15?2:b.action===4||b.release?3:b.action===3?1:0
 if(k>=0)s.uses[k]++
}
export function momentum(b,n){return n>0&&b.heat<50?n*1.5:n}
export function headImpact(f,intensity){
 const s=f.matwork;if(!s||f.bout.cut)return false
 s.cutValue+=Math.max(0,intensity);return s.cutValue>=1200
}
// Call before fall clears rock. Keep riseSpan intact so the original recovery
// animation is still driven by b.down and pins own their normal escape path.
export function knocked(f){
 const b=f.bout,s=f.matwork;if(!s)return
 s.daze=b.rock>0||b.action===6;s.started=false;s.rising=false;s.groggy=0;s.age=0;s.swing=0;s.cool=0
}
export function matTick(f,dt,key,x,z,closest,hurt){
 const b=f.bout,s=f.matwork
 if(!s||b.hp<=0)return (b.down-=dt)<=0
 if(!s.started){
  s.started=true
  s.maxRest=Math.max(.1,b.down-b.riseSpan)*(s.daze?2.2:1);s.rest=s.maxRest
 }
 if(s.rising){b.down-=dt;if(b.down>0)return false
  if(s.daze)s.groggy=3
  s.started=false;return true
 }
 const blocked=s.rest>0
 s.age+=dt;s.cool=Math.max(0,s.cool-dt);if(!s.cool)s.swing=0
 s.rest=Math.max(0,s.rest-dt-(key>=1&&key<=5?.14:0))
 if(s.age>=8||(!s.rest&&(!b.pilot||key===8))){
  s.rising=true;s.swing=0;b.down=b.riseSpan;return false
 }
 b.down=b.riseSpan+Math.max(.05,s.rest)
 if(blocked||!b.pilot)return false
 // travel() already performs collision and drag. Do not teleport the proxy.
 const speed=Math.hypot(b.vx,b.vz)
 if(speed<1.2){b.vx+=(.58*x-b.vx)*dt*22;b.vz+=(.58*z-b.vz)*dt*22}
 if(s.cool||key<1||key>4)return false
 s.cool=.5;s.swing=key
 const t=closest(f,1);if(!t||Math.hypot(t.at.x-f.at.x,t.at.z-f.at.z)>1.1)return false
 f.rotation.y=Math.atan2(f.at.x-t.at.x,f.at.z-t.at.z)
 const trip=key===3,power=[0,34,44,30,40][key]
 hurt(f,t,Math.round(power*.27),trip?3:key===4?1:0,trip?2.1:3.4,trip?.18:0,trip?.13:0)
 return false
}
// Feed a catalogue of clip indices; overrides ordered up, left, right, down.
export function kit5Of(w,catalogue,equipped=[]){
 const pool=Array.from(new Set(catalogue)),kit=[]
 let h=2166136261
 for(const c of roster[w])h=Math.imul(h^c.charCodeAt(0),16777619)>>>0
 for(let i=pool.length-1;i>0;i--){const j=((h^(i*2654435761))>>>3)%(i+1),a=pool[i];pool[i]=pool[j];pool[j]=a}
 let next=0
 for(let d=0;d<4;d++){
  const row=[];if(equipped[d]!=null)row.push(equipped[d])
  for(let i=0;i<pool.length&&row.length<5;i++){const c=pool[next++%pool.length];if(!row.includes(c))row.push(c)}
  while(row.length<5)row.push(row[0]||0)
  kit.push(row)
 }
 return kit
}
export function tauntPress(f,x,z,run){
 const s=f.matwork;if(!s)return 0
 const d=Math.abs(x)>Math.abs(z)?x<0?1:2:z>.3?3:0
 const i=run?4:s.taps[d]&&time.now-s.stamp[d]<1&&s.taps[d]<5?s.taps[d]%4:0
 s.stamp[d]=time.now;s.taps[d]=i+1;s.taunt=d*5+i
 return s.taunt
}
