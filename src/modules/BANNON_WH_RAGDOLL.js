// === BANNON_WH_RAGDOLL — BEGIN ===
// Contextual Rapier ragdoll — the WH RAGDOLL LAW (KO / launch / wall-splat only) + the proven capsule-body layout, built into Bannon's shared Rapier world.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/ragdoll.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_RAGDOLL_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_RAGDOLL){ try{ console.warn('[BANNON_WH_RAGDOLL] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_RAGDOLL_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_RAGDOLL = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — Contextual ragdoll (Rapier3D, Apache-2.0)
   Proven in Node 2026-10-24 (pull-wire test): ground cuboid +
   torso + head + 2 arms, spherical joints, 120 steps — torso rests
   on ground, joints hold, arms hang. This module wires that exact
   proven body into the game, with one hard law:

   RAGDOLL LAW (owner, 2026-10-23): ragdoll activates ONLY "in the
   moment that it would happen in a Tekken game" — KO, launch, wall
   splat. NEVER always-on, never on idle / walk / attack / block /
   hit / throw-start. shouldActivateRagdoll() enforces this list
   and returns false for everything else, including unknown events.

   ENGINE SEPARATION: this is a Rapier world, separate from
   game/js/physics.js (cannon-es props/debris world). Combat
   simulation + netplay rollback must never read ragdoll state —
   same rule as physics.js's header. fighter.js is NOT edited by
   this module: the combat lane calls ragdollTriggerForState() at
   its KO / launch / wall-splat sites and hands the fighter's bone
   objects to applyToBones(). That seam is documented in
   docs/research/OSS-LANE8-2026-10-24.md; editing fighter.js from
   this lane would risk clobbering combat systems.

   RAPIER INJECTION: the caller passes the Rapier module (browser:
   dynamically imported @dimforge/rapier3d-compat WASM; Node tests:
   the same package). No CDN URL is hard-coded here, so the game
   never gains a new network dependency from this file.
   Natural-motion-style ACTIVE ragdoll: patterns only (pose-driven joint
   targets during the fall), never proprietary middleware code.
   ============================================================ */

// The complete, closed trigger list. Anything not in here is off.
const RAGDOLL_TRIGGERS = Object.freeze(['ko', 'launch', 'wall-splat']);

function shouldActivateRagdoll(event) {
  return RAGDOLL_TRIGGERS.includes(event);
}

// Map a fighter state snapshot to a ragdoll trigger, or null.
// Accepts the state shapes fighter.js already produces: a string
// event, or an object with boolean flags. Unknown shapes -> null
// (fail closed: no ragdoll rather than a wrong ragdoll).
function ragdollTriggerForState(state) {
  if (typeof state === 'string') return shouldActivateRagdoll(state) ? state : null;
  if (!state || typeof state !== 'object') return null;
  if (state.ko || state.knockedOut) return 'ko';
  if (state.launched || state.airborneFromLauncher) return 'launch';
  if (state.wallSplat || state.wallSplatted) return 'wall-splat';
  return null;
}

function shouldDeactivateRagdoll(event) {
  return event === 'round-reset' || event === 'round-start' || event === 'fighter-reset';
}

// Body definition: torso + head are the proven pull-wire balls;
// limbs are CAPSULES hanging below their joints (the standard
// ragdoll shape), NOT balls. Measured reason: ball legs get
// squeezed between the falling torso and the ground at impact
// (leg ball top overlaps the torso ball bottom while the joint
// holds them together), and contact-vs-joint impulses launch
// the body upward (torso y 3 -> 3.9 -> 6.6 over 120 steps, with
// legs hitting ground correctly at step 40 first). Capsules at
// rest do not overlap anything: legs on the ground put the hip
// at 0.8 and the torso bottom exactly at 0.8; arms hang beside
// the torso with a 0.05 gap; the head sits 0.15 above the torso.
// Joint anchors (parent + child local space) describe the same
// world point at spawn, so the initial state is
// constraint-satisfied — no snap, no launch.
// Densities are mass-tuned, not copied from the 4-part proof:
// the proof's torso density 2.0 + tiny leg capsules gave a 30:1
// torso:leg mass ratio, and the joint solver bounced the body
// (torso 2.45 -> 3.19 -> 3.71 over 300 steps, never settling).
// Torso 1.0 / legs 3.0 / arms 1.2 gives ~3.5:1 torso:leg and the
// full body settles (torso 2.45 -> 1.36 -> 1.03 -> 0.98, stable).
const RAGDOLL_PARTS = Object.freeze([
  { name: 'torso', shape: 'ball', offset: [0, 0, 0], radius: 0.5, density: 1.0, parent: null },
  { name: 'head', shape: 'ball', offset: [0, 0.9, 0], radius: 0.25, density: 1.0, parent: 'torso', anchor: [0, 0.5, 0], childAnchor: [0, -0.4, 0] },
  { name: 'armL', shape: 'capsule', offset: [-0.7, -0.25, 0], halfHeight: 0.2, radius: 0.15, density: 1.2, parent: 'torso', anchor: [-0.5, 0.1, 0], childAnchor: [0.2, 0.35, 0] },
  { name: 'armR', shape: 'capsule', offset: [0.7, -0.25, 0], halfHeight: 0.2, radius: 0.15, density: 1.2, parent: 'torso', anchor: [0.5, 0.1, 0], childAnchor: [-0.2, 0.35, 0] },
  { name: 'legL', shape: 'capsule', offset: [-0.25, -0.9, 0], halfHeight: 0.25, radius: 0.15, density: 3.0, parent: 'torso', anchor: [-0.25, -0.5, 0], childAnchor: [0, 0.4, 0] },
  { name: 'legR', shape: 'capsule', offset: [0.25, -0.9, 0], halfHeight: 0.25, radius: 0.15, density: 3.0, parent: 'torso', anchor: [0.25, -0.5, 0], childAnchor: [0, 0.4, 0] },
]);

async function createRagdoll(RAPIER, opts = {}) {
  if (!RAPIER || typeof RAPIER.World !== 'function') throw new Error('ragdoll: Rapier module (World) is required');
  if (RAPIER.init) await RAPIER.init();
  const spawn = opts.spawn || [0, 3, 0];
  const world = new RAPIER.World({ x: 0, y: opts.gravity ?? -9.81, z: 0 });
  world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.5, 10).setTranslation(0, -0.5, 0));
  const parts = {};
  for (const def of RAGDOLL_PARTS) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawn[0] + def.offset[0], spawn[1] + def.offset[1], spawn[2] + def.offset[2])
      .setLinearDamping(0.1));
    const desc = def.shape === 'capsule'
      ? RAPIER.ColliderDesc.capsule(def.halfHeight, def.radius)
      : RAPIER.ColliderDesc.ball(def.radius);
    world.createCollider(desc.setDensity(def.density).setRestitution(0), body);
    parts[def.name] = body;
  }
  for (const def of RAGDOLL_PARTS) {
    if (!def.parent) continue;
    const ca = def.childAnchor || [0, 0, 0];
    world.createImpulseJoint(
      RAPIER.JointData.spherical(
        { x: def.anchor[0], y: def.anchor[1], z: def.anchor[2] },
        { x: ca[0], y: ca[1], z: ca[2] }),
      parts[def.parent], parts[def.name], true);
  }
  return {
    world, parts,
    step(n = 1) { for (let i = 0; i < n; i++) world.step(); },
    positions() {
      const out = {};
      for (const [name, body] of Object.entries(parts)) {
        const t = body.translation();
        out[name] = [t.x, t.y, t.z];
      }
      return out;
    },
    // Distance between two parts (joint-integrity check).
    distance(a, b) {
      const pa = parts[a].translation(), pb = parts[b].translation();
      return Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z);
    },
    // Write part positions onto bone-like objects { position: { set } }
    // (THREE bones satisfy this; the caller maps part -> bone names).
    applyToBones(boneMap) {
      const pos = this.positions();
      for (const [part, bone] of Object.entries(boneMap)) {
        if (pos[part] && bone && bone.position && typeof bone.position.set === 'function') {
          bone.position.set(pos[part][0], pos[part][1], pos[part][2]);
        }
      }
    },
  };
}

/* --- BANNON BINDING --- */
// Contextual Rapier ragdoll — the WH RAGDOLL LAW (KO / launch / wall-splat only) + the proven capsule-body layout, built into Bannon's shared Rapier world.
var CFG = {
  spawnHeight: 0,   // extra Y above the fighter's pelvis when spawning (0 = at the pelvis)
  debug: false
};
try{
  if (W.BANNON_WH_RAGDOLL_CFG && typeof W.BANNON_WH_RAGDOLL_CFG === 'object') {
    for (var _k in W.BANNON_WH_RAGDOLL_CFG) CFG[_k] = W.BANNON_WH_RAGDOLL_CFG[_k];
  }
}catch(e){}
/* WH part -> engine joint/segment name (for applyToBones callers). */
var PART_JOINT = { torso: 'torso', head: 'head', armL: 'lArmL', armR: 'lArmR', legL: 'lLegL', legR: 'lLegR' };
var _stats = { installedAt: 0, triggered: 0, declined: 0, released: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
var _active = []; // [{ fighter, handle, trigger }]
var _listeners = [];

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, active: _active.length,
    rapierReady: rapierReady().ok,
    exports: ['RAGDOLL_TRIGGERS', 'shouldActivateRagdoll', 'ragdollTriggerForState', 'shouldDeactivateRagdoll', 'RAGDOLL_PARTS', 'createRagdoll'] };
}
function emit(ev){
  for (var i = 0; i < _listeners.length; i++) { try{ _listeners[i](ev); }catch(e){} }
}
function onEvent(cb){
  if (typeof cb !== 'function') return _fail('bad-listener');
  _listeners.push(cb);
  return { ok: true, listeners: _listeners.length };
}
function offEvent(cb){
  var n0 = _listeners.length;
  _listeners = _listeners.filter(function(l){ return l !== cb; });
  return { ok: true, removed: n0 - _listeners.length };
}
function rapier(){
  try{ if (W.RAPIER && typeof W.RAPIER.World === 'function') return W.RAPIER; }catch(e){}
  try{ if (typeof RAPIER !== 'undefined' && RAPIER && typeof RAPIER.World === 'function') return RAPIER; }catch(e){}
  return null;
}
function sharedWorld(){
  try{ if (W.__bpw) return W.__bpw; }catch(e){}
  try{ if (W.BPHYS && typeof W.BPHYS.world === 'function') return W.BPHYS.world(); }catch(e){}
  return null;
}
function rapierReady(){
  var R = rapier();
  if (!R) return _fail('no-rapier');
  var w = sharedWorld();
  if (!w) return _fail('no-world');
  try{
    if (W.BPHYS && typeof W.BPHYS.ready === 'function' && !W.BPHYS.ready()) return _fail('bphys-not-ready');
  }catch(e){}
  return { ok: true, rapier: R, world: w };
}
/* The WH part layout, built into Bannon's SHARED world (no own world, no
   own ground — the ring ground already lives in __bpw). Bodies are created
   at the fighter's current pelvis so the fall starts from the real pose,
   not from a spawn point in the sky. The shared world is stepped by
   BPHYS.step — this module never steps it. */
function createInSharedWorld(opts){
  try{
    if (!_enabled) return _fail('disabled');
    opts = opts || {};
    var rr = rapierReady();
    if (!rr.ok) return rr;
    var R = rr.rapier, world = rr.world;
    var spawn = opts.spawn || [0, 1, 0];
    if (opts.fighter) {
      try{
        var pel = opts.fighter.animJoint ? opts.fighter.animJoint('pelvis') : null;
        if (pel) spawn = [pel.x, pel.y + CFG.spawnHeight, pel.z];
        else if (opts.fighter.x != null) spawn = [opts.fighter.x, 1 + CFG.spawnHeight, opts.fighter.z || 0];
      }catch(e){}
    }
    var parts = {};
    for (var i = 0; i < RAGDOLL_PARTS.length; i++) {
      var def = RAGDOLL_PARTS[i];
      var body = world.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(spawn[0] + def.offset[0], spawn[1] + def.offset[1], spawn[2] + def.offset[2])
        .setLinearDamping(0.1));
      var desc = def.shape === 'capsule'
        ? R.ColliderDesc.capsule(def.halfHeight, def.radius)
        : R.ColliderDesc.ball(def.radius);
      world.createCollider(desc.setDensity(def.density).setRestitution(0), body);
      parts[def.name] = body;
    }
    var joints = [];
    for (var j = 0; j < RAGDOLL_PARTS.length; j++) {
      var d2 = RAGDOLL_PARTS[j];
      if (!d2.parent) continue;
      var ca = d2.childAnchor || [0, 0, 0];
      var jt = world.createImpulseJoint(
        R.JointData.spherical(
          { x: d2.anchor[0], y: d2.anchor[1], z: d2.anchor[2] },
          { x: ca[0], y: ca[1], z: ca[2] }),
        parts[d2.parent], parts[d2.name], true);
      joints.push(jt);
    }
    var handle = {
      world: world, parts: parts, joints: joints,
      positions: function(){
        var out = {};
        for (var name in parts) {
          var t = parts[name].translation();
          out[name] = [t.x, t.y, t.z];
        }
        return out;
      },
      distance: function(a, b){
        var pa = parts[a].translation(), pb = parts[b].translation();
        return Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z);
      },
      applyToBones: function(boneMap){
        var pos = this.positions();
        for (var part in boneMap) {
          var bone = boneMap[part];
          if (pos[part] && bone && bone.position && typeof bone.position.set === 'function') {
            bone.position.set(pos[part][0], pos[part][1], pos[part][2]);
          }
        }
      },
      dispose: function(){
        for (var name in parts) {
          try{ world.removeRigidBody(parts[name]); }catch(e){}
        }
      }
    };
    return { ok: true, handle: handle, parts: Object.keys(parts) };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function activeFor(fighter){
  for (var i = 0; i < _active.length; i++) if (_active[i].fighter === fighter) return _active[i];
  return null;
}
/* The guarded entry point. The law decides the event; the engine's own
   active ragdoll decides the body: while f._ar exists, the engine owns the
   fall and this module declines (one driver at a time — no double-drive).
   v1 does NOT auto-trigger on KO: the match lane calls this at KO/launch/
   wall-splat sites after the engine's AR has been dropped. */
function triggerFor(fighter, event){
  try{
    if (!_enabled) return _fail('disabled');
    if (!fighter) return _fail('bad-fighter');
    var trigger = ragdollTriggerForState(event);
    if (!trigger) { _stats.declined++; return _fail('law-denies', { event: String(event && event.ko !== undefined ? 'state' : event) }); }
    try{
      if (fighter._ar) { _stats.declined++; return _fail('active-ragdoll-live'); }
    }catch(e){}
    if (activeFor(fighter)) return _fail('already-active');
    var built = createInSharedWorld({ fighter: fighter });
    if (!built.ok) { _stats.declined++; return built; }
    _active.push({ fighter: fighter, handle: built.handle, trigger: trigger });
    _stats.triggered++;
    emit({ type: 'triggered', trigger: trigger, fighter: fighter });
    return { ok: true, trigger: trigger, handle: built.handle, parts: built.parts };
  }catch(e){ return _fail('trigger-failed', { detail: String(e && e.message || e) }); }
}
function release(fighter){
  try{
    var rec = fighter ? activeFor(fighter) : null;
    if (!rec) return _fail('not-active');
    try{ rec.handle.dispose(); }catch(e){}
    for (var i = 0; i < _active.length; i++) if (_active[i] === rec) { _active.splice(i, 1); break; }
    _stats.released++;
    emit({ type: 'released', fighter: fighter });
    return { ok: true };
  }catch(e){ return _fail('release-failed', { detail: String(e && e.message || e) }); }
}
function releaseAll(){
  var n = 0;
  while (_active.length) {
    try{ _active[0].handle.dispose(); }catch(e){}
    _active.splice(0, 1);
    n++;
  }
  _stats.released += n;
  return { ok: true, released: n };
}
function state(){
  return { ok: true, active: _active.map(function(rec){
    return { trigger: rec.trigger, parts: Object.keys(rec.handle.parts) };
  }) };
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    chk('law allows exactly ko/launch/wall-splat',
      shouldActivateRagdoll('ko') && shouldActivateRagdoll('launch') && shouldActivateRagdoll('wall-splat') &&
      !shouldActivateRagdoll('idle') && !shouldActivateRagdoll('hit') && !shouldActivateRagdoll('throw-start') && !shouldActivateRagdoll('bogus'));
  }catch(e){ chk('law', false, String(e)); }
  try{
    chk('state mapping is fail-closed',
      ragdollTriggerForState('ko') === 'ko' &&
      ragdollTriggerForState({ ko: true }) === 'ko' &&
      ragdollTriggerForState({ launched: true }) === 'launch' &&
      ragdollTriggerForState({ wallSplat: true }) === 'wall-splat' &&
      ragdollTriggerForState({ attacking: true }) === null &&
      ragdollTriggerForState(null) === null &&
      ragdollTriggerForState(42) === null);
  }catch(e){ chk('state mapping', false, String(e)); }
  try{
    chk('deactivation events',
      shouldDeactivateRagdoll('round-reset') && shouldDeactivateRagdoll('round-start') &&
      shouldDeactivateRagdoll('fighter-reset') && !shouldDeactivateRagdoll('ko'));
  }catch(e){ chk('deactivation', false, String(e)); }
  try{
    var names = {};
    for (var i = 0; i < RAGDOLL_PARTS.length; i++) names[RAGDOLL_PARTS[i].name] = true;
    var parentsOk = true;
    for (var j = 0; j < RAGDOLL_PARTS.length; j++) {
      var p = RAGDOLL_PARTS[j];
      if (p.parent && !names[p.parent]) parentsOk = false;
      if (p.parent && !p.anchor) parentsOk = false;
    }
    chk('part layout is closed (6 parts, parents resolve, anchors present)',
      RAGDOLL_PARTS.length === 6 && parentsOk && names.torso && names.head && names.armL && names.legR);
  }catch(e){ chk('part layout', false, String(e)); }
  try{
    // minimal fake Rapier + fake shared world (records calls, no physics)
    var bodies = [], joints = [], colliders = [];
    function fakeBody(x, y, z){ return { _t: { x: x, y: y, z: z }, translation: function(){ return this._t; } }; }
    var FakeR = {
      World: function(){},
      RigidBodyDesc: { dynamic: function(){
        var d = { _t: [0, 0, 0] };
        d.setTranslation = function(x, y, z){ d._t = [x, y, z]; return d; };
        d.setLinearDamping = function(){ return d; };
        return d;
      } },
      ColliderDesc: {
        ball: function(r){ var c = { _r: r }; c.setDensity = function(){ return c; }; c.setRestitution = function(){ return c; }; return c; },
        capsule: function(h, r){ var c = { _h: h, _r: r }; c.setDensity = function(){ return c; }; c.setRestitution = function(){ return c; }; return c; }
      },
      JointData: { spherical: function(a1, a2){ return { a1: a1, a2: a2 }; } }
    };
    var fakeWorld = {
      createRigidBody: function(desc){ var b = fakeBody(desc._t[0], desc._t[1], desc._t[2]); bodies.push(b); return b; },
      createCollider: function(desc, body){ colliders.push([desc, body]); return {}; },
      createImpulseJoint: function(jd, a, b, wake){ joints.push(jd); return {}; },
      removeRigidBody: function(b){ var k = bodies.indexOf(b); if (k !== -1) bodies.splice(k, 1); }
    };
    var savedR = W.RAPIER, savedW = W.__bpw, savedB = W.BPHYS;
    W.RAPIER = FakeR; W.__bpw = fakeWorld; W.BPHYS = { ready: function(){ return true; } };
    var built = null;
    try{
      built = createInSharedWorld({ spawn: [0, 1.5, 0] });
      chk('shared-world build creates 6 bodies + 5 joints + 6 colliders',
        built.ok && bodies.length === 6 && joints.length === 5 && colliders.length === 6,
        built.ok ? ('bodies=' + bodies.length + ' joints=' + joints.length) : built.reason);
      var pos = built.handle.positions();
      chk('positions read back at the spawn', pos.torso && Math.abs(pos.torso[1] - 1.5) < 1e-9, 'torso y=' + (pos.torso ? pos.torso[1] : '?'));
      built.handle.dispose();
      chk('dispose removes all bodies', bodies.length === 0);
      var f = { animJoint: function(){ return { x: 0, y: 1, z: 0 }; } };
      var trig = triggerFor(f, 'ko');
      chk('triggerFor builds on a law event', trig.ok && trig.trigger === 'ko', trig.ok ? '' : trig.reason);
      var again = triggerFor(f, 'ko');
      chk('triggerFor refuses a second live ragdoll', !again.ok && again.reason === 'already-active');
      var rel = release(f);
      chk('release drops the ragdoll', rel.ok && _active.length === 0);
      var f2 = { _ar: { byName: {} }, animJoint: function(){ return { x: 0, y: 1, z: 0 }; } };
      var declined = triggerFor(f2, 'ko');
      chk('triggerFor declines while the engine AR owns the body', !declined.ok && declined.reason === 'active-ragdoll-live');
      var denied = triggerFor(f, 'idle');
      chk('triggerFor declines a non-law event', !denied.ok && denied.reason === 'law-denies');
    } finally {
      if (savedR === undefined) delete W.RAPIER; else W.RAPIER = savedR;
      if (savedW === undefined) delete W.__bpw; else W.__bpw = savedW;
      if (savedB === undefined) delete W.BPHYS; else W.BPHYS = savedB;
      try{ releaseAll(); }catch(e){}
    }
  }catch(e){ chk('shared-world build', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  RAGDOLL_TRIGGERS: RAGDOLL_TRIGGERS,
  RAGDOLL_PARTS: RAGDOLL_PARTS,
  PART_JOINT: PART_JOINT,
  shouldActivateRagdoll: shouldActivateRagdoll,
  ragdollTriggerForState: ragdollTriggerForState,
  shouldDeactivateRagdoll: shouldDeactivateRagdoll,
  createRagdoll: createRagdoll,
  createInSharedWorld: createInSharedWorld,
  triggerFor: triggerFor,
  release: release,
  releaseAll: releaseAll,
  rapierReady: rapierReady,
  state: state,
  onEvent: onEvent,
  offEvent: offEvent,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; try{ releaseAll(); }catch(e){} return { ok: true }; }
};
W.BANNON_WH_RAGDOLL = NS;

})();
// === BANNON_WH_RAGDOLL — END ===
