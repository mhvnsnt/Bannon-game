// ===== BANNON_MHERO_PHYSICS — M-Hero grapple / foot-plant / joint-motor / balance =====
// Pulled from mhvnsnt/M-Hero-Simulator- src/physics/ into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). TS -> plain-JS port;
// the original logic is preserved verbatim (same constants, same guards),
// only the module shape changed (ES5 constructors, window namespace).
// Sources: GrappleMatrix.ts, FootPlantIK.ts, JointMotors.ts,
// FighterStyle.ts, PoseTuneEngine.ts, BalancePolish.ts.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) — it never replaces the movement core.
//
// DRIVE GATE (read this before enabling): FootPlantIK, JointMotors and
// BalancePolish APPLY IMPULSES to Rapier bodies. BANNON_ACTIVERAGDOLL owns
// the live drive, so by default this module runs MEASURE-ONLY: stepFighter()
// computes exactly what it WOULD apply and reports it, applying nothing.
// Drive turns on only via setDrive(true) AND only while no active-ragdoll
// brick is installed; if BANNON_ACTIVERAGDOLL is present, setDrive refuses
// with 'active-ragdoll-owns-drive' (the line-of-record decision belongs to
// the parent, not this lane). GrappleMatrix.executeSlam is an EXPLICIT call
// (a new capability, not a background driver) and works whenever a Rapier
// world is attached — it creates one temporary impulse joint and removes it
// after 600 ms, exactly as M-Hero does.
// KILL SWITCH: window.BANNON_MHERO_PHYSICS_OFF = true before load installs
// it disabled; at runtime: window.BANNON_MHERO_PHYSICS.disable() / .enable().
// Tuning: window.BANNON_MHERO_PHYSICS_CFG. Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_MHERO_PHYSICS) return; // idempotent — never double-install
var OFF = window.BANNON_MHERO_PHYSICS_OFF === true;
var CFG = window.BANNON_MHERO_PHYSICS_CFG || {};

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [], slams: 0, staggerSteps: 0, driveApplied: 0, driveMeasured: 0 };
function noteErr(e){ try{ ST.errors.push(String((e && e.message) || e)); if (ST.errors.length > 20) ST.errors.shift(); }catch(_){} }
function fail(reason){ return { ok: false, reason: reason }; }
function guard(fn, reason){
  ST.calls++;
  if (!API.enabled) return fail('disabled');
  try{
    var r = fn();
    if (r && typeof r === 'object' && ('ok' in r)) return r;
    return { ok: true, value: r };
  }catch(e){ noteErr(e); return fail(reason || ('threw: ' + ((e && e.message) || e))); }
}
function stats(){ return { version: API.version, enabled: API.enabled, installed: ST.installed,
  calls: ST.calls, wired: ST.wired.slice(), drive: _drive, world: _world ? 'attached' : 'none',
  slams: ST.slams, staggerSteps: ST.staggerSteps, driveApplied: ST.driveApplied,
  driveMeasured: ST.driveMeasured, errors: ST.errors.slice() }; }
function disable(){ API.enabled = false; return { ok: true, enabled: false }; }
function enable(){ API.enabled = true; return { ok: true, enabled: true }; }
function selfTestBase(checks){
  var R = [], pass = 0;
  checks.forEach(function(c){
    var ok = false, err = null;
    try{ ok = !!c.fn(); }catch(e){ err = (e && e.message) || String(e); }
    if (ok) pass++;
    R.push({ name: c.name, pass: ok, error: err });
  });
  return { pass: pass, fail: R.length - pass, total: R.length, results: R, version: API.version };
}
function isFiniteNum(x){ return typeof x === 'number' && isFinite(x); }
function vec3ok(v){ return !!v && isFiniteNum(v.x) && isFiniteNum(v.y) && isFiniteNum(v.z); }

// ================= PORTED CLASSES (M-Hero src/physics, TS -> JS) =================
// GrappleMatrix — visceral slam: couple attacker + victim with a spherical
// impulse joint, break it after 600 ms to complete the slam variance.
function GrappleMatrix(world, rapier){
  this.world = world || null;
  this.RAPIER = rapier || null;
}
GrappleMatrix.prototype.executeVisceralSlam = function(attackerBody, victimBody, contactPoint){
  if (!attackerBody || !victimBody) return { ok: false, reason: 'no-bodies' };
  if (!this.world || !this.RAPIER) return { ok: false, reason: 'no-world' };
  if (!this.RAPIER.JointData || !this.RAPIER.JointData.spherical) return { ok: false, reason: 'rapier-no-joint-data' };
  var self = this, joint = null;
  try{
    var jointParams = this.RAPIER.JointData.spherical(
      { x: 0, y: 0.5, z: 0.5 },
      { x: 0, y: -0.5, z: -0.5 }
    );
    joint = this.world.createImpulseJoint(jointParams, attackerBody, victimBody, true);
  }catch(e){ return { ok: false, reason: 'create-joint-threw: ' + ((e && e.message) || e) }; }
  // Break the joint after a short dynamic fold to complete the slam variance.
  try{
    setTimeout(function(){
      try{ self.world.removeImpulseJoint(joint); }catch(e){}
    }, 600);
  }catch(e){}
  return { ok: true, joint: !!joint };
};
// FootPlantIK — grip the canvas: bleed a slow-sliding foot's horizontal
// velocity with a friction impulse. Only slides when the hit overpowers
// the grip limit.
function FootPlantIK(){}
FootPlantIK.prototype.enforceGrounding = function(footBody, canvasFriction){
  if (!footBody) return { ok: false, reason: 'no-foot-body' };
  var velocity = null;
  try{ velocity = footBody.linvel(); }catch(e){ return { ok: false, reason: 'linvel-threw' }; }
  if (!vec3ok(velocity)) return { ok: false, reason: 'bad-velocity' };
  var speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
  if (speed < 1.0 && speed > 0.01) {
    var gripForce = { x: velocity.x * -canvasFriction, y: 0, z: velocity.z * -canvasFriction };
    if (!isNaN(gripForce.x) && !isNaN(gripForce.z)) {
      return { ok: true, applied: false, gripForce: gripForce, speed: speed };
    }
  }
  return { ok: true, applied: false, gripForce: null, speed: speed };
};
FootPlantIK.prototype.applyGrip = function(footBody, gripForce){
  if (!footBody || !gripForce) return { ok: false, reason: 'no-grip' };
  try{ footBody.applyImpulse(gripForce, true); return { ok: true, applied: true }; }
  catch(e){ return { ok: false, reason: 'impulse-threw' }; }
};
// JointMotors — torque coupling: hit force into the joint + 60% into the
// parent (torso), scaled by stamina sag (1.0 = fresh).
function JointMotors(rig){
  this.rig = rig || null;
  this.staminaSag = 1.0;
}
JointMotors.prototype.applyTorqueCoupling = function(hitForce, jointNode, parentNode){
  var baseTension = 1500 * this.staminaSag;
  if (!vec3ok(hitForce)) return { ok: false, reason: 'bad-hit-force' };
  if (!jointNode) return { ok: false, reason: 'no-joint-node' };
  var torsoForce = null;
  if (parentNode) {
    torsoForce = { x: hitForce.x * 0.6, y: hitForce.y * 0.6, z: hitForce.z * 0.6 };
    if (!vec3ok(torsoForce)) torsoForce = null;
  }
  return { ok: true, applied: false, baseTension: baseTension,
    jointForce: hitForce, torsoForce: torsoForce };
};
JointMotors.prototype.applyCoupling = function(jointNode, parentNode, res){
  if (!res || !res.ok) return { ok: false, reason: 'no-coupling' };
  try{
    jointNode.applyImpulse(res.jointForce, true);
    if (parentNode && res.torsoForce) parentNode.applyImpulse(res.torsoForce, true);
    return { ok: true, applied: true };
  }catch(e){ return { ok: false, reason: 'impulse-threw' }; }
};
JointMotors.prototype.setStamina = function(sag){
  if (!isFiniteNum(sag)) return { ok: false, reason: 'bad-sag' };
  this.staminaSag = Math.max(0, Math.min(1, sag));
  return { ok: true, staminaSag: this.staminaSag };
};
// FighterStyle — authored stance flavor: idle pose + movement cadence.
function FighterStyle(styleName, poseDatabase){
  var db = poseDatabase;
  var base = null;
  try{
    base = (db && typeof db.get === 'function') ? db.get(styleName)
      : (db ? db[styleName] : null);
  }catch(e){ base = null; }
  this.baseStance = base || { idle: 'generic', rhythm: 1.0 };
  this.styleName = styleName;
}
FighterStyle.prototype.loadStyle = function(rig){
  if (!rig) return { ok: false, reason: 'no-rig' };
  rig.idlePose = this.baseStance.idle;
  rig.movementCadence = this.baseStance.rhythm;
  return { ok: true, idle: this.baseStance.idle, rhythm: this.baseStance.rhythm };
};
// PoseTuneEngine — per-bone slider offsets, weighted by a gaussian around
// peak impact (strikePhase 1.0). NOTE (honest): the M-Hero original
// computes powerWeight and then applies nothing — applyToRig is a stub
// that records the weight. This port keeps that behavior and REPORTS the
// weight instead of pretending to pose the rig.
function PoseTuneEngine(){
  this.customPoses = {};
}
PoseTuneEngine.prototype.tuneBoneCoordinate = function(boneName, offsetX, offsetY, offsetZ){
  if (!boneName) return { ok: false, reason: 'no-bone' };
  this.customPoses[boneName] = { x: offsetX, y: offsetY, z: offsetZ };
  return { ok: true, bone: boneName };
};
PoseTuneEngine.prototype.applyToRig = function(rig, strikePhase){
  var powerWeight = Math.exp(-Math.pow(strikePhase - 1.0, 2) / 0.1);
  // Applies your exact slider coordinates at the moment of peak impact
  // (M-Hero original: weight computed, no rig write — kept as-is).
  return { ok: true, powerWeight: powerWeight, rigWritten: false,
    poses: Object.keys(this.customPoses).length };
};
// BalancePolish — CoM vs support polygon: drift > 0.3 m (and not grounded
// or slammed) triggers a stagger step: recovery impulse + torque, state
// back to standing after 400 ms.
function BalancePolish(physicsWorld){
  this.world = physicsWorld || null;
}
BalancePolish.prototype.evaluateCenterOfMass = function(comVector, supportPolygon, fighter){
  if (!vec3ok(comVector) || !supportPolygon || !isFiniteNum(supportPolygon.x) || !isFiniteNum(supportPolygon.z))
    return { ok: false, reason: 'bad-com-or-support' };
  if (!fighter) return { ok: false, reason: 'no-fighter' };
  var dx = comVector.x - supportPolygon.x;
  var dz = comVector.z - supportPolygon.z;
  var drift = Math.sqrt(dx * dx + dz * dz);
  if (drift > 0.3 && fighter.state !== 'grounded' && String(fighter.state || '').indexOf('slammed') === -1) {
    return this.triggerStaggerStep(fighter, dx, dz);
  }
  return { ok: true, drift: drift, staggered: false };
};
BalancePolish.prototype.triggerStaggerStep = function(fighter, dx, dz){
  fighter.state = 'stagger';
  var pelvis = null;
  try{ pelvis = fighter.bodies && fighter.bodies.get ? fighter.bodies.get('pelvis') : null; }catch(e){}
  if (!pelvis) return { ok: true, staggered: true, impulseApplied: false, reason: 'no-pelvis-body' };
  if (isNaN(dx) || isNaN(dz)) return { ok: false, reason: 'bad-drift' };
  var impulse = { x: -dx * 80, y: 20, z: -dz * 80 };
  var torque = { x: dz * 40, y: 0, z: -dx * 40 };
  try{
    setTimeout(function(){ if (fighter.state === 'stagger') fighter.state = 'standing'; }, 400);
  }catch(e){}
  return { ok: true, staggered: true, impulseApplied: false, impulse: impulse, torque: torque };
};
BalancePolish.prototype.applyStagger = function(fighter, res){
  if (!res || !res.ok || !res.impulse) return { ok: false, reason: 'no-stagger' };
  var pelvis = null;
  try{ pelvis = fighter.bodies && fighter.bodies.get ? fighter.bodies.get('pelvis') : null; }catch(e){}
  if (!pelvis) return { ok: false, reason: 'no-pelvis-body' };
  try{
    pelvis.applyImpulse(res.impulse, true);
    pelvis.applyTorqueImpulse(res.torque, true);
    return { ok: true, applied: true };
  }catch(e){ return { ok: false, reason: 'impulse-threw' }; }
};

// ================= BANNON WIRING =================
var _world = null, _rapier = null, _drive = false;
var _grapple = null, _footPlant = new FootPlantIK(), _motors = new JointMotors(null),
    _balance = new BalancePolish(null);
function rapierNow(){
  try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){}
  return window.RAPIER || null;
}
// Resolve the match Rapier world. Order: explicitly attached world,
// BANNON_ACTIVERAGDOLL.world (PR #273 exposes the world), BPHYS world
// accessor if one exists. Never invents a world.
function resolveWorld(){
  if (_world) return _world;
  try{
    var AR = window.BANNON_ACTIVERAGDOLL;
    if (AR && AR.world) {
      var w = (typeof AR.world === 'function') ? AR.world() : AR.world;
      if (w && w.createImpulseJoint) return w;
    }
  }catch(e){}
  try{
    if (window.BPHYS) {
      var bw = window.BPHYS.world || (typeof window.BPHYS.getWorld === 'function' ? window.BPHYS.getWorld() : null);
      if (bw && bw.createImpulseJoint) return bw;
    }
  }catch(e){}
  return null;
}
// Resolve a Rapier body for a fighter by joint name. Tries the M-Hero
// shape (f.bodies Map) then Bannon shapes (f._ar / f._arBodies, object or
// Map). Returns null when the fighter exposes no bodies (honest, not a throw).
function resolveBody(f, name){
  if (!f) return null;
  try{
    if (f.bodies && typeof f.bodies.get === 'function') { var b = f.bodies.get(name); if (b) return b; }
    if (f.bodies && typeof f.bodies === 'object' && f.bodies[name]) return f.bodies[name];
    var ar = f._ar || f._arBodies || null;
    if (ar) {
      if (typeof ar.get === 'function') { var b2 = ar.get(name); if (b2) return b2; }
      if (ar[name]) return ar[name];
    }
  }catch(e){}
  return null;
}
function rapierForGrapple(){
  if (_rapier) return _rapier;
  var R = rapierNow();
  if (R && R.JointData && R.JointData.spherical) return R;
  return null;
}

var API = { version: '1.0.0', enabled: !OFF, cfg: CFG,
  GrappleMatrix: GrappleMatrix, FootPlantIK: FootPlantIK, JointMotors: JointMotors,
  FighterStyle: FighterStyle, PoseTuneEngine: PoseTuneEngine, BalancePolish: BalancePolish };
API.attachWorld = function(world, rapier){
  return guard(function(){
    if (!world || !world.createImpulseJoint) return fail('bad-world');
    _world = world;
    _rapier = rapier || rapierNow();
    _grapple = new GrappleMatrix(_world, _rapier);
    _balance = new BalancePolish(_world);
    return { ok: true };
  });
};
API.detachWorld = function(){
  return guard(function(){ _world = null; _rapier = null; _grapple = null; return { ok: true }; });
};
// Explicit slam (a new capability, not a background driver). Needs an
// attached/resolved world + Rapier JointData + both bodies.
API.executeSlam = function(attacker, victim){
  return guard(function(){
    var w = resolveWorld();
    var R = rapierForGrapple();
    if (!w || !R) return fail('no-world');
    var ab = resolveBody(attacker, 'pelvis') || (attacker && attacker._pelvisBody) || null;
    var vb = resolveBody(victim, 'pelvis') || (victim && victim._pelvisBody) || null;
    // M-Hero passes bodies directly; accept bare bodies too.
    if (!ab && attacker && attacker.applyImpulse) ab = attacker;
    if (!vb && victim && victim.applyImpulse) vb = victim;
    if (!ab || !vb) return fail('no-bodies');
    if (!_grapple) _grapple = new GrappleMatrix(w, R);
    else { _grapple.world = w; _grapple.RAPIER = R; }
    var r = _grapple.executeVisceralSlam(ab, vb, null);
    if (r && r.ok) ST.slams++;
    return r;
  });
};
// Per-frame fighter step: foot-plant grip + balance evaluation. MEASURE-ONLY
// unless drive is on (see the drive gate at the top of this file).
API.stepFighter = function(f, dt){
  return guard(function(){
    if (!f) return fail('no-fighter');
    var out = { ok: true, drive: _drive, foot: null, balance: null, applied: [] };
    var footL = resolveBody(f, 'footL') || resolveBody(f, 'leftFoot') || resolveBody(f, 'foot');
    if (footL) {
      var fr = _footPlant.enforceGrounding(footL, (CFG.canvasFriction == null ? 0.8 : CFG.canvasFriction));
      out.foot = fr;
      if (_drive && fr && fr.ok && fr.gripForce) {
        var ap = _footPlant.applyGrip(footL, fr.gripForce);
        if (ap.ok) { out.applied.push('foot-grip'); ST.driveApplied++; }
      } else if (fr && fr.ok && fr.gripForce) ST.driveMeasured++;
    }
    var com = f.com || f._com || null;
    var support = f.support || f._support || null;
    if (com && support) {
      var br = _balance.evaluateCenterOfMass(com, support, f);
      out.balance = br;
      if (br && br.ok && br.staggered) {
        ST.staggerSteps++;
        if (_drive && br.impulse) {
          var ap2 = _balance.applyStagger(f, br);
          if (ap2.ok) { out.applied.push('stagger'); ST.driveApplied++; }
        } else if (br.impulse) ST.driveMeasured++;
      }
    }
    return out;
  });
};
// Torque coupling for a hit: computes the forces; applies them only when
// drive is on.
API.hitCoupling = function(hitForce, jointBody, parentBody){
  return guard(function(){
    var res = _motors.applyTorqueCoupling(hitForce, jointBody, parentBody);
    if (!res || !res.ok) return res;
    if (_drive) {
      var ap = _motors.applyCoupling(jointBody, parentBody, res);
      if (ap.ok) { res.applied = true; ST.driveApplied++; }
      else res.applyError = ap.reason;
    } else if (res.jointForce) ST.driveMeasured++;
    return res;
  });
};
API.setStamina = function(sag){
  return guard(function(){ return _motors.setStamina(sag); });
};
API.loadStyle = function(styleName, poseDatabase, rig){
  return guard(function(){
    var s = new FighterStyle(styleName, poseDatabase);
    if (!rig) return { ok: true, style: styleName, idle: s.baseStance.idle, rhythm: s.baseStance.rhythm, applied: false };
    return s.loadStyle(rig);
  });
};
API.tuneBone = function(engine, boneName, x, y, z){
  return guard(function(){
    if (!engine) return fail('no-engine');
    return engine.tuneBoneCoordinate(boneName, x, y, z);
  });
};
API.newPoseEngine = function(){
  return guard(function(){ return new PoseTuneEngine(); });
};
// Drive gate: refuses while the active-ragdoll brick owns the drive.
API.setDrive = function(on){
  return guard(function(){
    if (!on) { _drive = false; return { ok: true, drive: false }; }
    try{ if (window.BANNON_ACTIVERAGDOLL) return fail('active-ragdoll-owns-drive'); }catch(e){}
    _drive = true;
    return { ok: true, drive: true };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  try{ if (window.BANNON_ACTIVERAGDOLL) hosts.push('BANNON_ACTIVERAGDOLL'); }catch(e){}
  try{ if (window.BPHYS) hosts.push('BPHYS'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, world: !!resolveWorld(), rapier: !!rapierForGrapple(),
    drive: _drive, driveAvailable: !(function(){ try{ return !!window.BANNON_ACTIVERAGDOLL; }catch(e){ return false; } })(),
    hosts: hosts };
};
API.selfTest = function(){
  function fakeBody(){
    var v = { x: 0, y: 0, z: 0 };
    return { _imp: [], _tor: [], linvel: function(){ return v; }, setVel: function(x, z){ v.x = x; v.z = z; },
      applyImpulse: function(f){ this._imp.push(f); }, applyTorqueImpulse: function(t){ this._tor.push(t); } };
  }
  function fakeWorld(){
    return { _joints: [], createImpulseJoint: function(p, a, b){ var j = { p: p, a: a, b: b }; this._joints.push(j); return j; },
      removeImpulseJoint: function(j){ var i = this._joints.indexOf(j); if (i >= 0) this._joints.splice(i, 1); } };
  }
  var RAPIER_STUB = { JointData: { spherical: function(a, b){ return { a: a, b: b }; } } };
  return selfTestBase([
    { name: 'grapple-matrix-loaded', fn: function(){ return typeof GrappleMatrix === 'function'; } },
    { name: 'foot-plant-loaded', fn: function(){ return typeof FootPlantIK === 'function'; } },
    { name: 'joint-motors-loaded', fn: function(){ return typeof JointMotors === 'function'; } },
    { name: 'fighter-style-loaded', fn: function(){ return typeof FighterStyle === 'function'; } },
    { name: 'pose-tune-loaded', fn: function(){ return typeof PoseTuneEngine === 'function'; } },
    { name: 'balance-polish-loaded', fn: function(){ return typeof BalancePolish === 'function'; } },
    { name: 'slam-creates-joint', fn: function(){
        var g = new GrappleMatrix(fakeWorld(), RAPIER_STUB);
        var r = g.executeVisceralSlam(fakeBody(), fakeBody(), null);
        return r.ok === true && g.world._joints.length === 1; } },
    { name: 'slam-refuses-no-bodies', fn: function(){
        var g = new GrappleMatrix(fakeWorld(), RAPIER_STUB);
        return g.executeVisceralSlam(null, fakeBody(), null).ok === false; } },
    { name: 'foot-grip-computed-not-applied', fn: function(){
        var fp = new FootPlantIK(), fb = fakeBody(); fb.setVel(0.5, 0);
        var r = fp.enforceGrounding(fb, 0.8);
        return r.ok === true && r.applied === false && r.gripForce && r.gripForce.x === -0.4 && fb._imp.length === 0; } },
    { name: 'foot-no-grip-when-fast', fn: function(){
        var fp = new FootPlantIK(), fb = fakeBody(); fb.setVel(2.0, 0);
        var r = fp.enforceGrounding(fb, 0.8);
        return r.ok === true && r.gripForce === null; } },
    { name: 'joint-coupling-60pct-parent', fn: function(){
        var jm = new JointMotors(null);
        var r = jm.applyTorqueCoupling({ x: 10, y: 0, z: 0 }, fakeBody(), fakeBody());
        return r.ok === true && r.torsoForce.x === 6 && r.baseTension === 1500; } },
    { name: 'joint-coupling-bad-force-refused', fn: function(){
        var jm = new JointMotors(null);
        return jm.applyTorqueCoupling({ x: NaN, y: 0, z: 0 }, fakeBody(), null).ok === false; } },
    { name: 'fighter-style-fallback', fn: function(){
        var s = new FighterStyle('nope', {});
        return s.baseStance.idle === 'generic' && s.baseStance.rhythm === 1.0; } },
    { name: 'pose-tune-gaussian-peak', fn: function(){
        var p = new PoseTuneEngine();
        p.tuneBoneCoordinate('head', 0.1, 0, 0);
        var r = p.applyToRig({}, 1.0);
        return r.ok === true && Math.abs(r.powerWeight - 1) < 1e-9 && r.rigWritten === false; } },
    { name: 'balance-stagger-threshold', fn: function(){
        var bp = new BalancePolish(null);
        var f = { state: 'standing', bodies: { get: function(){ return fakeBody(); } } };
        var r = bp.evaluateCenterOfMass({ x: 0.5, y: 0, z: 0 }, { x: 0, z: 0 }, f);
        return r.ok === true && r.staggered === true && f.state === 'stagger' && r.impulse.x === -40; } },
    { name: 'balance-no-stagger-when-grounded', fn: function(){
        var bp = new BalancePolish(null);
        var f = { state: 'grounded', bodies: { get: function(){ return fakeBody(); } } };
        var r = bp.evaluateCenterOfMass({ x: 0.5, y: 0, z: 0 }, { x: 0, z: 0 }, f);
        return r.ok === true && r.staggered === false; } },
    { name: 'drive-default-off', fn: function(){ return _drive === false; } },
    { name: 'step-fighter-measure-only', fn: function(){
        var fb = fakeBody(); fb.setVel(0.5, 0);
        var f = { state: 'standing', bodies: { get: function(n){ return n === 'footL' ? fb : null; } },
          com: { x: 0, y: 1, z: 0 }, support: { x: 0, z: 0 } };
        var r = API.stepFighter(f, 1/60);
        return r.ok === true && r.drive === false && fb._imp.length === 0 && r.foot && r.foot.gripForce !== null; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_MHERO_PHYSICS = API;
ST.installed = true;
API.wire();
})();
