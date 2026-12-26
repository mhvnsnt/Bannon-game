// Wave 3 gate. Signed: Muse Fringe. Original code only.
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_WAVE3.js', import.meta.url), 'utf8');
const wave2 = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_WAVE2.js', import.meta.url), 'utf8');
let n = 0; const ok = (name, cond) => { assert(cond, name); n++; console.log('ok -', name); };

ok('protected segments frozen', /PROTECTED_SEGMENTS/.test(src) && /iron-knuckle-punch/.test(src) && /chokeslam/.test(src));
ok('no grappleDeliver/strike-resolution wrap', !/grappleDeliver\s*=/.test(src) && !/resolveStrike\s*=/.test(src));
ok('no commercial asset refs added', !/assets\/models\/2k|\.glb\b|\.mp3\b|\.wav\b/.test(src));
ok('Broken Architect kept + upgrade path', /BROKEN ARCHITECT ARENA: kept/.test(src) && /ARENA_UPGRADE_PATH/.test(src));

// Fake host with real entry-point shapes; Wave 2 loads first, Wave 3 wraps after it.
class Fighter {
  constructor(o) { Object.assign(this, { x:0,z:0,zone:'RING',zoneY:0,state:'idle',stateTime:0,
    hp:8000,maxHp:10000,stamina:90,momentum:80,facing:0,isPlayer:false,opts:{name:'TEST'} }, o);
    this.J = {}; for (const j of ['pelvis','spineLow','spineMid','chest','head','shL','shR','elL','elR','haL','haR','hipL','hipR','knL','knR','ftL','ftR'])
      this.J[j] = { v:[0,0,0], set(x,y,z){ this.v=[x,y,z]; } };
  }
  opponent() { return this._opp; }
  isDown() { return this.state === 'down'; }
  who() { return this.opts.name; }
  updateZone() { this._uz = (this._uz||0)+1; }
  zoneAction() { return true; }
  startClimb() { this.state='climb'; return true; }
  startDive() { this.state='dive'; }
  diveImpact(o) { this._impacted=o; this.state='idle'; }
  diveCrash() { this.state='down'; }
  posePinCover() { this._posed = (this._posed||0)+1; this._pinTarget = this._pinTarget || this._opp; }
}
const player = new Fighter({ isPlayer:true, x:4.6, z:2.6, zone:'FLOOR', opts:{name:'BANNON'} });
const cpu = new Fighter({ x:4.6, z:3.6, zone:'FLOOR', opts:{name:'CPU'} });
player._opp = cpu; cpu._opp = player;
player.facing = Math.atan2(-(cpu.z-player.z), cpu.x-player.x);
const sb = { console, setInterval, clearInterval, performance, Fighter,
  fighters:[player,cpu], announce:()=>{}, keys:{}, gameState:'fight',
  MATCH_SETUP:{ matchType:'ONE_ON_ONE' } };
sb.window = sb; sb.globalThis = sb;
let pinModsSeen = null;
sb.startPin = (a,v) => { pinModsSeen = sb.__pinMods; a.state='pinCover'; a._pinTarget=v; v.state='pinnedDown'; };
sb.BANNON_SHOWTIME = { act:()=>{}, end:()=>{} };
sb.BANNON_CAGE = { active:()=>sb.MATCH_SETUP.matchType==='CAGE' };
vm.createContext(sb);
vm.runInContext(wave2, sb);
vm.runInContext(src, sb);
const W = sb.BANNON_CHIMERA_WAVE3;
ok('wave3 installed after wave2', W && W.installed && !!sb.BANNON_CHIMERA_WAVE2);
const st = W.selfTest();
ok(`selfTest ${st.checks}/${st.checks}`, st.pass && st.checks === 64);
console.log('nums', JSON.stringify(st.nums));

// Chair through the wrapped match loop (updateZone ticks swing/flight/pose/tuning).
W.chairs.length = 0; W.seedChairs();
player._wave3 = null; cpu._wave3 = null; cpu.hp = 8000; cpu.state='idle';
ok('chair pickup via context', player.wave3Chair().ok);
ok('chair HUD prompt names swing/throw/block/setup', /SWING/.test(W.hudPrompt(player)) && /THROW/.test(W.hudPrompt(player)));
player.wave3Chair(); // swing
for (let i=0;i<60;i++) player.updateZone(1/60);
ok('chair swing contact through updateZone', cpu.hp === 8000 - W.CHAIR.swingDamage);
ok('grip pose applied by loop', Math.abs(player.J.haL.v[2] - W.CHAIR.gripL.z) < 1e-9);
player.wave3ThrowChair();
for (let i=0;i<60;i++) player.updateZone(1/60);
ok('chair throw resolves + lands', W.chairs.every(c=>!c.flight));

// Pin rig through wrapped startPin + posePinCover (outermost wrap wins).
cpu.state='down'; cpu.x=0; cpu.z=0; cpu.hp=3000;
player.x=0; player.z=0.7; player.zone='RING'; cpu.zone='RING'; player.state='idle';
sb.startPin(player, cpu);
ok('startPin carries wave3 rig mods', pinModsSeen && /^WAVE3_/.test(pinModsSeen.id||'') && pinModsSeen.kick > 0);
for (let i=0;i<180;i++) player.posePinCover(1/60);
ok('pin rig alignment settles <0.02m', player._wave3PinRig.alignmentError < 0.02);
ok('pin shoulder contact >=0.85', player._wave3PinRig.shoulderContact >= 0.85);
console.log('pin rig', player._wave3PinRig.type, 'align', player._wave3PinRig.alignmentError,
  'leverage', player._wave3PinRig.leverage, 'kick', pinModsSeen.kick);

// Cage match through the same loop.
sb.MATCH_SETUP.matchType = 'CAGE';
W.cageReset();
player.state='idle'; player.x=0; player.z=3.08; player._wave3=null;
cpu.state='down'; cpu.x=0; cpu.z=0; cpu.downTime=6; cpu.stateTime=6;
ok('cage climb start', player.wave3ClimbCage().ok);
for (let i=0;i<600 && player._wave3.cage && player._wave3.cage.phase==='climb';i++) player.updateZone(1/60);
ok('cage top reached in loop', player._wave3.cage.phase === 'top');
ok('cage HUD prompt at top', /DIVE OFF THE CAGE/.test(W.hudPrompt(player)));
const dive = player.wave3Chair(); // C at top = cage dive
ok('top-of-cage dive via context', dive.ok && dive.bothDown);
ok('tuning report has measured samples', W.tuningReport().samples.reaction > 0);
console.log('tuning', JSON.stringify(W.tuningReport()));
console.log(`WAVE3 GATE ${n}/${n} PASS`);
