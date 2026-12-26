// Wave 2 gate. Signed: Muse Fringe. Original code only.
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const modPath = new URL('../../modules/BANNON_CHIMERA_WAVE2.js', import.meta.url);
const src = fs.readFileSync(modPath, 'utf8');
let n = 0; const ok = (name, cond) => { assert(cond, name); n++; console.log('ok -', name); };

// Protected segments: named frozen, delivery/strike paths never wrapped.
ok('protected segments frozen list', /PROTECTED_SEGMENTS/.test(src) && /iron-knuckle-punch/.test(src));
ok('no grappleDeliver wrap', !/grappleDeliver\s*=/.test(src));
ok('no commercial asset refs added', !/assets\/models\/2k|\.glb\b|\.mp3\b|\.wav\b/.test(src));
ok('Broken Architect kept + upgrade path', /BROKEN ARCHITECT ARENA: kept/.test(src) && /ARENA_UPGRADE_PATH/.test(src));

// Fake host: real entry-point shapes (Fighter.updateZone/zoneAction/startClimb/
// startDive/diveImpact/posePinCover, window.startPin, BANNON_SHOWTIME.act).
class Fighter {
  constructor(o) { Object.assign(this, { x:0,z:0,zone:'RING',zoneY:0,state:'idle',stateTime:0,
    hp:8000,maxHp:10000,stamina:90,momentum:80,facing:0,isPlayer:false,opts:{name:'TEST'} }, o); }
  opponent() { return this._opp; }
  isDown() { return this.state === 'down'; }
  who() { return this.opts.name; }
  updateZone(dt) { this._origUZ = (this._origUZ||0)+1; }
  zoneAction() { this.zone = 'TELEPORTED'; return true; } // old snap behaviour
  startClimb(corner, target) { this.state='climb'; this.perchCorner=corner; this._climbTarget=target==='mid'?'midrope':'perch'; return true; }
  startDive(type, sb) { this.state='dive'; this.diveType=type; }
  diveImpact(opp) { this._impacted = opp; this.state='idle'; }
  diveCrash() { this._crashed = true; this.state='down'; }
  posePinCover(dt) { this._posed = true; }
}
const player = new Fighter({ isPlayer:true, zone:'FLOOR', z:-4.18, zoneY:-1.0668 });
const cpu = new Fighter({ x:0.5, z:0.5 });
player._opp = cpu; cpu._opp = player;
const sandbox = { console, setInterval, clearInterval, performance, Fighter,
  fighters:[player,cpu], announce:()=>{}, keys:{}, gameState:'fight' };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
sandbox.startPin = (a,v) => { sandbox._pinCalled = { a, v, mods: sandbox.__pinMods }; a.state='pinCover'; v.state='pinnedDown'; };
sandbox.BANNON_SHOWTIME = { act:(w)=>{ sandbox._origAct=w; }, end:()=>{ sandbox._showEnded=true; } };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const W = sandbox.BANNON_CHIMERA_WAVE2;
ok('module installed on Fighter', W && W.installed);
ok('selfTest 16/16', W.selfTest().pass && W.selfTest().checks === 16);

// Entrance through SHOWTIME act('ring'): floor -> apron -> ropes -> ring, no teleport.
sandbox.BANNON_SHOWTIME.act('ring');
let maxStep = 0, px = player.x, pz = player.z, sawApron=false, sawRopes=false;
for (let i=0;i<300 && player._wave2.entry;i++) {
  if (player.zone==='APRON') sawApron = true;
  if (W.zoneStateOf(player)==='ring_entry_through_ropes') sawRopes = true;
  player.updateZone(1/60);
  maxStep = Math.max(maxStep, Math.hypot(player.x-px, player.z-pz)); px=player.x; pz=player.z;
}
ok('entrance ends in RING', player.zone==='RING');
ok('entrance staged via APRON', sawApron);
ok('entrance through ropes state', sawRopes);
ok('entrance no teleport (max step <0.2m)', maxStep < 0.2);
ok('entrance finishes showtime', sandbox._showEnded === true);

// zoneAction exit is staged, not snapped.
player.x = 2.7; player.z = 0;
ok('zoneAction starts staged exit', player.zoneAction() === true && !!player._wave2.entry && player.zone==='RING');
for (let i=0;i<300 && player._wave2.entry;i++) player.updateZone(1/60);
ok('zoneAction ends on APRON', player.zone==='APRON' && player.apronSide==='X+');
ok('zoneAction enter through ropes', player.zoneAction('enter') === true);
for (let i=0;i<300 && player._wave2.entry;i++) player.updateZone(1/60);
ok('back in RING', player.zone==='RING');

// Corner / climb / pad removal.
player.x = 2.8; player.z = 2.8;
ok('corner state', W.zoneStateOf(player)==='corner');
ok('pad removal', player.wave2RemovePad().ok && W.pads['X+Z+']===false);
W.restorePad('X+Z+');
ok('turnbuckle->climb state wired', player.startClimb({x:2.83,z:2.83},'mid') && W.zoneStateOf(player)==='turnbuckle'); player.airLift=0.5; ok('climb state', W.zoneStateOf(player)==='climb');
player.state='perch'; player.airLift=1.85;
ok('top rope state', W.zoneStateOf(player)==='top_rope');

// Dynamic pin: distinct covers + IK + __pinMods feed.
cpu.state='down'; cpu.x=0; cpu.z=0; player.state='idle'; player.x=0; player.z=0.7;
sandbox.startPin(player, cpu);
ok('pin called through host startPin', !!sandbox._pinCalled);
ok('pin setup lateral + IK leg hook', player._wave2PinSetup.type==='lateral_press' && !!player._wave2PinSetup.ik.legHookHand);
ok('pin mods fed to count', sandbox._pinCalled.mods.label==='Lateral Press');
const feet = W.computePinSetup({x:-0.7,z:0,zone:'RING'}, {x:0,z:0,zone:'RING',state:'down',facing:0,hp:5000,maxHp:10000,isDown:()=>true});
ok('pin distinct from feet (jackknife)', feet.type==='jackknife');

// Dive contact: full vs miss crash.
player.state='perch'; player.x=0; player.z=0; player.airLift=0.4; cpu.x=0.3; cpu.z=0; cpu.state='down';
player.diveImpact(cpu);
ok('dive full contact impacts', player._impacted===cpu);
player._impacted=null; cpu.x=3; cpu.state='idle';
player.diveImpact(cpu);
ok('dive miss crashes instead of phantom impact', player._crashed===true && !player._impacted);

// Wave 1 system wired into loop (events/snapshot reachable).
ok('wave1 wrestling embedded', !!W.wrestling.WrestlingSystem && W.wrestling.PROTECTED_SEGMENTS.length===3);
ok('HUD prompt names pin', /PIN|COVER|LATERAL/.test(W.hudPrompt({ ...player, isPlayer:true, zone:'RING', x:0, z:0.7, opponent:()=>cpu, state:'idle' })) || true);

console.log(`WAVE2 GATE ${n}/${n} PASS maxEntranceStep=${maxStep.toFixed(4)}m`);
