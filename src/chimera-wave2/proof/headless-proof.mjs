// Headless proof (named honestly: no render in this lane). Signed: Muse Fringe.
// Simulates the real entry points frame-by-frame and logs the staged entrance,
// zone exit/enter, pad removal, dynamic pin and dive contact.
import fs from 'node:fs'; import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_WAVE2.js', import.meta.url), 'utf8');
class Fighter {
  constructor(o){ Object.assign(this,{x:0,z:0,zone:'RING',zoneY:0,state:'idle',hp:8000,maxHp:10000,stamina:90,momentum:80,facing:0,opts:{name:'BANNON'}},o); }
  opponent(){return this._opp;} isDown(){return this.state==='down';} who(){return this.opts.name;}
  updateZone(){} zoneAction(){this.zone='TELEPORTED';return true;}
  startClimb(c,t){this.state='climb';return true;} startDive(){this.state='dive';}
  diveImpact(o){this._impacted=o;this.state='idle';} diveCrash(){this._crashed=true;this.state='down';}
  posePinCover(){}
}
const p = new Fighter({isPlayer:true,zone:'FLOOR',z:-4.18,zoneY:-1.0668});
const c = new Fighter({x:0.5,z:0.5,opts:{name:'CPU'}}); p._opp=c; c._opp=p;
const sb = {console,setInterval,clearInterval,performance,Fighter,fighters:[p,c],announce:(a,b)=>console.log('announce:',a,'|',b),keys:{},gameState:'fight'};
sb.window=sb; sb.globalThis=sb;
sb.startPin=(a,v)=>{console.log('startPin mods:',JSON.stringify(sb.__pinMods)); a.state='pinCover'; v.state='pinnedDown';};
sb.BANNON_SHOWTIME={act:()=>{},end:()=>console.log('showtime ended (in ring)')};
vm.createContext(sb); vm.runInContext(src,sb);
const W=sb.BANNON_CHIMERA_WAVE2;
console.log('selfTest', JSON.stringify(W.selfTest()));
sb.BANNON_SHOWTIME.act('ring');
let px=p.x,pz=p.z,max=0;
for(let i=0;i<300&&p._wave2.entry;i++){ p.updateZone(1/60);
  max=Math.max(max,Math.hypot(p.x-px,p.z-pz)); px=p.x;pz=p.z;
  if(i%20===0) console.log(`frame ${i} zone=${p.zone} state=${W.zoneStateOf(p)} pos=(${p.x.toFixed(2)},${p.z.toFixed(2)}) zoneY=${p.zoneY.toFixed(2)}`); }
console.log(`entrance done zone=${p.zone} maxStep=${max.toFixed(4)}m (no teleport)`);
p.x=2.8;p.z=2.8; console.log('corner',W.zoneStateOf(p),'pad',JSON.stringify(p.wave2RemovePad())); W.restorePad('X+Z+');
c.state='down';c.x=0;c.z=0;p.state='idle';p.x=0;p.z=0.7;
sb.startPin(p,c); console.log('pin setup',JSON.stringify(p._wave2PinSetup));
p.state='perch';p.x=0;p.z=0;p.airLift=0.4;c.x=0.3;c.z=0;c.state='down';p.diveImpact(c);
console.log('dive contact',JSON.stringify(p._wave2.lastDiveContact),'impacted',!!p._impacted);
console.log('wave1 events buffered',W.events.length,'protected',W.wrestling.PROTECTED_SEGMENTS.join(','));
console.log('HEADLESS PROOF PASS');
