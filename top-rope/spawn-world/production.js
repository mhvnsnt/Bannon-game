import {songs} from "./sound32.js"
import {sound} from 'lib/sound'
let track=null
export function step(){for(const f of having('bout'))if(!f.bout.slot&&f.bout.pilot){const c=f.bout.pilot.corner,k=10*c.venue,a=c.sets,l=c.parade?c.intro:a[k];decks(c);let code=0;for(let j=8;j>0;j--)code=code*5+a[k+j]
 for(const t of having('venue')){if(t.trim29!==code)t.trim29=code;t.arenaFans=!c.venue&&!a[k+9]}
 for(const t of having('cord')){let side=Math.abs(t.rotation.y)>2?0:Math.abs(t.rotation.y)<.1?1:t.rotation.y<0?2:3;let ink=c.palette35[side]||a[k+2];if(t.trim29!==ink)t.trim29=ink}
 for(const s of having('light/sun'))s['light/sun'].intensity=[.86,1.46,.22,2.6][l]
 for(const s of having('light/lamp','at')){if(s.at.x>110)continue;const i=s.at.z>0?2:s.at.x>0?0:1;s['light/lamp'].intensity=[[145,108,80],[120,85,125],[42,18,39],[150,160,160]][l][i];s.color=l===1?[.94,.029,[288,85,204][i]]:l===2?[.78,.15,240]:[[.90,.069,239],[.94,.05,75],[.96,.017,253]][i]}
 }
 for(const t of having('corner'))if(t.player===me){const c=t.corner;if(c.parade&&c.theme&&!track)track=sound(c.theme>=3?songs[c.theme-3][1]:c.theme===1?'cdn/music-industrial-arena-marching-drums-loop.mp3':'cdn/music-heavy-distorted-metal-entrance-guitar-loop.mp3',undefined,{gain:.45});if(!c.parade&&track){track.stop(.45);track=null}}}
const units=[]
function decks(c){let k=c.kit
 const use=[k[0]===1,k[0]===2,k[0]===3,k[1]===1,k[1]===2,!!k[2]]
 for(const t of having('venue')){t.arena=!c.venue&&!k[0];t.sleeves=!!k[1];t.padded113=!!k[2]}
 for(let i=0;i<6;i++){
 if(!use[i]||c.venue&&(i===3||i===4)){if(units[i]){destroy(units[i]);units[i]=null}continue}
 if(!units[i])units[i]=spawn({exhibit:true,[['kitHall','kitBowl','kitFloor','kitCloth','kitLed','kitRail'][i]]:true,passable:true,at:i===1?[1,-2.75,-1.305,-.334]:[1,0,-1.24,0],size:[[46,46,46],[30,30,30],[34,34,34],[2.91,2.91,2.91],[2.91,2.91,2.91],[1.48,1.14,1.48]][i],rotation:[0,Math.PI,0]})
 }
 for(const t of having("titleLine"))if(t.plate!==c.plate)t.plate=c.plate
}
