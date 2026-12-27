// Eye-check gate. Signed: Muse Fringe. Original code only.
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../modules/BANNON_CHIMERA_EYECHECK.js', import.meta.url), 'utf8');
let n = 0; const ok = (name, cond) => { assert(cond, name); n++; console.log('ok -', name); };

ok('protected segments named, untouched', /Iron Knuckle Punch, Chokeslam/.test(src));
ok('no grapple delivery / strike resolution wrap', !/grappleDeliver\s*=/.test(src) && !/resolveStrike\s*=/.test(src));
ok('no commercial asset refs added', !/assets\/models\/2k|\.glb\b|\.mp3\b|\.wav\b/.test(src));
ok('Broken Architect kept', /Broken Architect arena kept/.test(src));

// Fake host with real entry-point shapes; Wave 2 + Wave 3 load first.
class Fighter {
  constructor(o) { Object.assign(this, { x:0,z:0,zone:'RING',zoneY:0,state:'idle',stateTime:0,
    hp:8000,maxHp:10000,stamina:90,momentum:80,facing:0,isPlayer:false,opts:{name:'TEST'} }, o);
    this.J = {}; for (const j of ['pelvis','spineLow','spineMid','chest','head','shL','shR','elL','elR','haL','haR','hipL','hipR','knL','knR','ftL','ftR'])
      this.J[j] = { v:[0,0,0], tgt:{x:0,y:0,z:0}, set(x,y,z){ this.v=[x,y,z]; this.tgt={x,y,z}; } };
  }
  opponent() { return this._opp; }
  isDown() { return this.state === 'down'; }
  who() { return this.opts.name; }
  updateZone() {}
  zoneAction() { return true; }
  startClimb() { this.state='climb'; return true; }
  startDive() { this.state='dive'; }
  diveImpact(o) { this._impacted=o; this.state='idle'; }
  diveCrash() { this.state='down'; }
  posePinCover() { this._pinTarget = this._pinTarget || this._opp; }
  updateProcedural() { // base pose overwrites hands, like poseGuard
    this.J.haL.set(0.28,1.52,0.14); this.J.haR.set(0.28,1.52,-0.14); }
}
const player = new Fighter({ isPlayer:true, x:4.6, z:2.6, zone:'FLOOR', opts:{name:'BANNON'} });
const cpu = new Fighter({ x:0, z:0, zone:'RING', state:'down', hp:3000, opts:{name:'CPU'} });
player._opp = cpu; cpu._opp = player;
const sb = { console, setInterval:()=>0, clearInterval, performance, Fighter,
  fighters:[player,cpu], announce:()=>{}, keys:{}, gameState:'fight',
  MATCH_SETUP:{ matchType:'CAGE' } };
sb.window = sb; sb.globalThis = sb;
sb.startPin = (a,v)=>{ a.state='pinCover'; a._pinTarget=v; v.state='pinnedDown'; };
sb.BANNON_SHOWTIME = { act:()=>{}, end:()=>{} };
sb.BANNON_CAGE = { active:()=>true, build:()=>{}, remove:()=>{} };
vm.createContext(sb);
for (const f of ['BANNON_CHIMERA_WAVE2.js','BANNON_CHIMERA_WAVE3.js','BANNON_CHIMERA_EYECHECK.js'])
  vm.runInContext(fs.readFileSync(new URL('../../modules/'+f, import.meta.url),'utf8'), sb);
const E = sb.BANNON_CHIMERA_EYECHECK, W3 = sb.BANNON_CHIMERA_WAVE3;
ok('eyecheck installed after wave3', !!E && E.installed);

// chair pose survives base pose overwrite
ok('chair pickup', player.wave3Chair().ok);
player.updateProcedural(1/60);
ok('chair grips stand after procedural pose',
  Math.abs(player.J.haL.v[2]-W3.CHAIR.gripL.z)<1e-9 && Math.abs(player.J.haR.v[2]-W3.CHAIR.gripR.z)<1e-9);

// pin hook hand lands on victim knee in world frame
player.x=0.12; player.z=0.12; player.facing=Math.PI/2; player.state='pinCover'; player._pinTarget=cpu;
cpu.x=0; cpu.z=0; cpu.facing=0; cpu.state='pinnedDown';
player._wave3.pinRig = W3.pinRigFor(player,cpu,{type:'lateral_press'});
E.applyPinWorld(player,cpu);
const hk = player.J.haR.v, af = player.facing;
const wx = player.x + hk[0]*Math.cos(af) + hk[2]*Math.sin(af);
const wz = player.z - hk[0]*Math.sin(af) + hk[2]*Math.cos(af);
const knee = W3.PIN_RIGS.lateral_press.vic.knL;
ok('pin leg-hook hand on knee (world)', Math.hypot(wx-(knee[0]+0.04), wz-knee[2]) < 0.001);
ok('victim shoulders pressed to mat', cpu.J.shL.v[1] <= 0.10 && cpu.J.shR.v[1] <= 0.10);

// cage pose is local, root aligned to panel
player.state='cageclimb'; player.x=0; player.z=3.0; player.airLift=1.2;
player._wave3.cage = { phase:'climb', side:'pz', outside:false, y:1.2 };
E.poseCageLocal(player);
ok('cage hands local (no double lift)', player.J.haL.v[1] < 1.8 && player.J.haL.v[0] === 0.45);
ok('cage root moved toward panel', player.z < 3.0 && player.z > 2.9);
ok('cage facing into mesh', Math.abs(player.facing + Math.PI/2) < 0.001);

// entrance ropeexit duration owned by leg
player._wave2 = { entry:{ leg:0, t:0.1, legs:[{zone:'RING',state:'ring_entry_through_ropes',dur:0.5}] } };
player._ropeExitDur = 0.42; player._ropeExitFn = ()=>{};
E.entrancePose(player);
ok('entrance ropeexit dur owned by leg, stale callback cleared',
  player._ropeExitDur === 0.5 && player._ropeExitFn === null);

const st = E.selfTest();
ok('eyecheck selfTest', st.pass);
console.log(`EYECHECK GATE ${n}/${n} PASS pinHookWorldErr=${st.nums.pinHookWorldErr} cageStandOff=${st.nums.cageStandOff}`);
