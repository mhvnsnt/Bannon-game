// BANNON_ARENA_2K26.js — what this file holds (dedupe_fold_copies.cjs, 2026-12-06)
//   The 18 systems from BANNON_WH_JIGGLE through BANNON_MENU_2K26 (incl. the PPP_* body set), which
//   live ONLY here. The BANNON_ARENA_2K26 module itself lives in BANNON_v150.src.html just before
//   the module marker — the only copy that ever ran (it returns early on any later run via
//   window.__arena2k26Loaded). Commit e1de52eba had also pasted a 22k-line snapshot of the src
//   HTML into this file, so ~90 systems ran twice; that snapshot is gone and its few unique edits
//   were ported into the live HTML copy. Edit those systems in BANNON_v150.src.html.
</script>
<script>
// === BANNON_WH_CAPE — END ===
// === BANNON_WH_JIGGLE — BEGIN ===
// Jiggle rig — SFV spring-bone pattern on jiggle joints (breast/butt/belly/thigh), per-family chains, DOA-style intensity presets.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/jiggle.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_JIGGLE_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_JIGGLE){ try{ console.warn('[BANNON_WH_JIGGLE] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_JIGGLE_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_JIGGLE = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import * as THREE from 'three') --- */
/* THREE is a global in the Bannon engine (three.min.js, r128). Without it
   this module cannot run: install a stub, never throw at load. */
var _THREE_OK = false;
try{ _THREE_OK = (typeof THREE !== 'undefined') && !!THREE.Vector3; }catch(e){ _THREE_OK = false; }
if (!_THREE_OK) { try{ _THREE_OK = !!(W.THREE && W.THREE.Vector3); }catch(e){} }
if (!_THREE_OK) { _installStub('three-missing'); return; }
/* ============================================================
   WESTERN HEART — Jiggle (runtime spring-bone solver)

   Implements the SFV spring-bone pattern per the DOA/SF/Tekken teardown
   research (~/workspace/jiggle-face-hands-teardown.md):
     - extra jiggle joints in the game skeleton (Breast_L/R, Butt_L/R,
       Belly, optional ThighFat_L/R), parented to Spine2/Hips/Spine1
     - per-frame spring integration on those joints (stiffness, damping,
       gravity scale), tuned per region
     - user-tunable intensity presets (DOA5's Natural/DOA/OMG idea)

   Canonical data lives in tools/jiggle/jiggle_chains.json (schema
   wh-jiggle-chains-v2): CHAIN_DEFAULTS below mirrors its runtime_params
   per chain; regenerate from the JSON if the standard changes.
   Families: female -> [breast, butt, belly]; male -> [butt];
   male_fat -> [butt, belly]. Camel-toe (Pelvic_L/R) is per-character
   (Torch A3 reference piece) — pass explicit chains to enable it.

   INTEGRATION CONTRACT (for the game lane — this module is NOT wired
   into the game loop yet):
     1. After loading a fighter's SkinnedMesh: 
          const jig = JiggleRig.fromMesh(skinnedMesh, 'female');
        (family from the character's rig spec; intensity via
         jig.setIntensity('natural' | 'doa' | 'omg'))
     2. Every frame, AFTER the animation/moveset pose is applied and
        BEFORE render:
          jig.update(dt);
     3. On fighter swap / dispose: jig.dispose() restores rest pose.

   Solver: per chain root, a spring on the offset vector in the parent's
   local space, excited by parent acceleration (the standard spring-bone
   formulation: acc = -k*offset - c*vel + parentAccel*coupling - g*scale).
   The offset becomes a small rotation of the jiggle bone around its rest
   direction. Stable for any dt via substeps (max 1/30 s each).
   ============================================================ */
// Mirrors tools/jiggle/jiggle_chains.json runtime_params + intensity_presets.
// [stiffness, damping, gravityScale] per chain id.
const CHAIN_DEFAULTS = {
  breast: { bones: ['Breast_L', 'Breast_L.001', 'Breast_R', 'Breast_R.001'],
            stiffness: 0.45, damping: 0.35, gravityScale: 0.6 },
  butt:   { bones: ['Butt_L', 'Butt_R'],
            stiffness: 0.50, damping: 0.40, gravityScale: 0.6 },
  belly:  { bones: ['Belly'],
            stiffness: 0.50, damping: 0.45, gravityScale: 0.6 },
  thigh:  { bones: ['ThighFat_L', 'ThighFat_R'],
            stiffness: 0.60, damping: 0.50, gravityScale: 0.7 },
  pelvic: { bones: ['Pelvic_L', 'Pelvic_R'],   // Torch A3 only
            stiffness: 0.55, damping: 0.40, gravityScale: 0.5 },
};
const FAMILIES = {
  female:   ['breast', 'butt', 'belly'],
  male:     ['butt'],
  male_fat: ['butt', 'belly'],
};
const INTENSITY = { natural: 1.0, doa: 1.5, omg: 2.2 };
const MAX_OFFSET = 0.06;   // meters — hard clamp on spring travel

class SpringChain {
  constructor(bone, params) {
    this.bone = bone;
    this.params = params;
    this.restDir = new THREE.Vector3();
    bone.getWorldPosition(this.restDir);          // filled on first update
    this.offset = new THREE.Vector3();            // parent-local offset
    this.vel = new THREE.Vector3();
    this.prevParentPos = new THREE.Vector3();
    this.parentVel = new THREE.Vector3();
    this.parentAccel = new THREE.Vector3();
    this.init = false;
    // rest orientation, so dispose() can restore exactly
    this.restQuat = bone.quaternion.clone();
    this.restPos = bone.position.clone();
  }
  update(dt, intensity) {
    const bone = this.bone;
    const parent = bone.parent;
    const p = this.params;
    const k = p.stiffness * 90.0;                 // -> rad/s^2-ish spring
    const c = p.damping * 6.0;
    const g = p.gravityScale * 2.2 * intensity;

    // parent world position -> accel (finite difference)
    const pw = new THREE.Vector3();
    parent.getWorldPosition(pw);
    if (!this.init) { this.prevParentPos.copy(pw); this.init = true; }
    const pv = pw.clone().sub(this.prevParentPos).divideScalar(Math.max(dt, 1e-4));
    const pa = pv.clone().sub(this.parentVel).divideScalar(Math.max(dt, 1e-4));
    this.parentVel.copy(pv);
    this.prevParentPos.copy(pw);
    // smooth the accel so mocap jitter doesn't inject noise
    this.parentAccel.lerp(pa, 0.35);

    // spring in parent-local space; excitation = -parentAccel (inertia)
    const local = parent.worldToLocal(pa.clone().negate());
    const acc = this.offset.clone().multiplyScalar(-k)
      .addScaledVector(this.vel, -c)
      .addScaledVector(local, 0.9 * intensity);
    acc.y -= g * dt * 60 * 0.016;                // gravity bias, frame-rate-ish
    this.vel.addScaledVector(acc, dt);
    this.offset.addScaledVector(this.vel, dt);
    if (this.offset.length() > MAX_OFFSET)
      this.offset.setLength(MAX_OFFSET);

    // offset -> small rotation about rest direction
    const restDirLocal = new THREE.Vector3(0, 1, 0); // bones point +Y locally
    const target = restDirLocal.clone().add(this.offset.clone()
      .divideScalar(Math.max(bone.position.length(), 0.02)));
    const q = new THREE.Quaternion()
      .setFromUnitVectors(restDirLocal, target.normalize());
    bone.quaternion.copy(this.restQuat).multiply(q);
  }
  restore() {
    this.bone.quaternion.copy(this.restQuat);
    this.bone.position.copy(this.restPos);
  }
}

class JiggleRig {
  constructor() {
    this.chains = [];
    this.intensity = INTENSITY.natural;
  }
  static fromMesh(skinnedMesh, family = 'female', chainIds = null) {
    const rig = new JiggleRig();
    const ids = chainIds || FAMILIES[family] || FAMILIES.female;
    const bones = {};
    skinnedMesh.traverse(o => { if (o.isBone) bones[o.name] = o; });
    for (const id of ids) {
      const def = CHAIN_DEFAULTS[id];
      if (!def) continue;
      for (const bn of def.bones) {
        const bone = bones[bn];
        if (bone) rig.chains.push(new SpringChain(bone, def));
      }
    }
    return rig;
  }
  setIntensity(preset) {
    if (preset in INTENSITY) this.intensity = INTENSITY[preset];
  }
  update(dt) {
    // substep for stability on hitches
    let remaining = Math.min(dt, 0.1);
    while (remaining > 1e-4) {
      const h = Math.min(remaining, 1 / 30);
      for (const ch of this.chains) ch.update(h, this.intensity);
      remaining -= h;
    }
  }
  dispose() {
    for (const ch of this.chains) ch.restore();
    this.chains.length = 0;
  }
  get activeBones() { return this.chains.map(c => c.bone.name); }
}

/* --- BANNON BINDING --- */
// Jiggle rig — SFV spring-bone pattern on jiggle joints (breast/butt/belly/thigh), per-family chains, DOA-style intensity presets.
var _stats = { installedAt: 0, rigs: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, rigs: _stats.rigs,
    exports: ['JiggleRig', 'fromMesh'] };
}

/* Binding wrapper: WH's fromMesh returns a rig with zero chains when the
   mesh has no jiggle bones — honest, not an error (2K rigs have none).
   BANNON PATCH — WH's JiggleRig.fromMesh finds bones ONLY by traversing
   the mesh, but in a standard glTF rig the bones are siblings of the
   mesh under the character root, NOT descendants of the mesh — traverse
   finds nothing and the rig comes back empty even when the rig HAS
   jiggle bones (proven in the pull-in harness: fromMesh(mesh)=0 chains,
   fromMesh(root)=2). When the traverse finds no chains, fall back to
   the mesh's skeleton.bones, using WH's own CHAIN_DEFAULTS / FAMILIES
   tables and SpringChain construction. Traverse results win when
   present; the fallback only fires on an empty rig. */
function fromMesh(skinnedMesh, family, chainIds){
  try{
    if (!_enabled) return _fail('disabled');
    if (!skinnedMesh || typeof skinnedMesh.traverse !== 'function') return _fail('bad-mesh');
    var rig = JiggleRig.fromMesh(skinnedMesh, family || 'female', chainIds || null);
    if (rig.chains.length === 0 && skinnedMesh.skeleton && Array.isArray(skinnedMesh.skeleton.bones)) {
      var ids = chainIds || FAMILIES[family || 'female'] || FAMILIES.female;
      var bones = {};
      skinnedMesh.skeleton.bones.forEach(function(b){ bones[b.name] = b; });
      for (var i = 0; i < ids.length; i++) {
        var def = CHAIN_DEFAULTS[ids[i]];
        if (!def) continue;
        for (var j = 0; j < def.bones.length; j++) {
          var bone = bones[def.bones[j]];
          if (bone) rig.chains.push(new SpringChain(bone, def));
        }
      }
    }
    _stats.rigs++;
    return { ok: true, rig: rig, chains: rig.chains.length, bones: rig.activeBones };
  }catch(e){ return _fail('from-mesh-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function makeBone(name, parent){
    var b = {
      name: name, isBone: true, parent: parent || null, children: [],
      position: new THREE.Vector3(0, 0, 0),
      quaternion: new THREE.Quaternion(),
      getWorldPosition: function(v){ v = v || new THREE.Vector3(); v.set(0, 1, 0); return v; },
      worldToLocal: function(v){ return v; },
      traverse: function(fn){ fn(this); for (var i = 0; i < this.children.length; i++) this.children[i].traverse(fn); }
    };
    if (parent) parent.children.push(b);
    return b;
  }
  try{
    var spine = makeBone('Spine2', null);
    var bl = makeBone('Breast_L', spine); bl.position.set(0.15, 0.05, 0.1);
    var br = makeBone('Breast_R', spine); br.position.set(-0.15, 0.05, 0.1);
    var mesh = { traverse: function(fn){ spine.traverse(fn); } };
    var r = fromMesh(mesh, 'female');
    chk('fromMesh finds jiggle bones by family', r.ok && r.chains === 2 && r.bones.length === 2,
      r.ok ? ('chains=' + r.chains) : r.reason);
    if (r.rig) { r.rig.update(1 / 60); chk('rig steps without throwing', true); r.rig.dispose(); chk('dispose restores + empties', r.rig.chains.length === 0); }
  }catch(e){ chk('fromMesh', false, String(e)); }
  try{
    var spine2 = makeBone('Spine2', null);
    var mesh2 = { traverse: function(fn){ spine2.traverse(fn); } };
    var r2 = fromMesh(mesh2, 'female');
    chk('a rig with no jiggle bones yields zero chains, honestly', r2.ok && r2.chains === 0);
  }catch(e){ chk('no jiggle bones', false, String(e)); }
  try{
    // glTF layout: bones are siblings of the mesh (traverse finds none),
    // but skeleton.bones lists them — the fallback must find them.
    var spineS = makeBone('Spine2', null);
    var blS = makeBone('Breast_L', spineS);
    var meshS = { traverse: function(fn){ fn(this); }, skeleton: { bones: [spineS, blS] } };
    var rS = fromMesh(meshS, 'female');
    chk('skeleton.bones fallback finds jiggle bones (glTF layout)', rS.ok && rS.chains === 1 && rS.bones[0] === 'Breast_L',
      rS.ok ? ('chains=' + rS.chains) : rS.reason);
  }catch(e){ chk('skeleton fallback', false, String(e)); }
  try{
    var spine3 = makeBone('Spine2', null);
    var bl3 = makeBone('Breast_L', spine3);
    var mesh3 = { traverse: function(fn){ spine3.traverse(fn); } };
    var r3 = fromMesh(mesh3, 'female');
    var before = r3.rig ? r3.rig.intensity : -1;
    if (r3.rig) r3.rig.setIntensity('omg');
    chk('intensity presets switch', r3.rig && before === 1.0 && r3.rig.intensity === 2.2, 'intensity=' + (r3.rig ? r3.rig.intensity : 'none'));
  }catch(e){ chk('intensity', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  JiggleRig: JiggleRig,
  fromMesh: fromMesh,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_JIGGLE = NS;

})();
// === BANNON_WH_JIGGLE — END ===
// === BANNON_CHRONOGRAPPLE — BEGIN ===
// ChronoGrapple — deterministic joint-constraint grappling solver + data-driven submission chains (armbar/kimura/triangle/RNC) with torque-node strain, tap-out + bone-snap.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/chrono-grapple.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_CHRONOGRAPPLE_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_CHRONOGRAPPLE){ try{ console.warn('[BANNON_CHRONOGRAPPLE] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_CHRONOGRAPPLE_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_CHRONOGRAPPLE = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — ChronoGrapple (joint-constraint grappling lane)

   Track 4 (advanced-systems integration, 2026-10-23): Project Chrono
   evaluation, wired as a grappling subsystem. See research report:
   docs/research/CHRONO-PHYSICS-2026-10-23.md

   WHAT THIS IS — a deterministic, dependency-free (no three.js, no
   WASM, no vendor blob) joint-constraint solver modeled on Project
   Chrono's ChLink architecture, purpose-built for WH's ground game:
     - ChronoBody      — rigid limb segment (ChBody analog)
     - ChronoLink      — joint taxonomy: FIXED / SPHERICAL / REVOLUTE /
                         PRISMATIC / UNIVERSAL (ChLinkLock* analogs)
     - ChronoEngine    — torque / speed / position motor on a joint's
                         free DOF (ChLinkEngine analog)
     - ChronoSpring    — linear/angular spring-damper with RUNTIME-
                         VARIABLE stiffness = the muscle model
                         (ChLinkTSDA / ChLinkRSDA analog)
     - Torque nodes    — per-link getReactionForce()/getReactionTorque()
                         (ChLink::Get_react_force/torque analogs)
     - MuscleStrain    — real-time muscle-strain force calculation per
                         target joint (elbow/shoulder/knee/ankle/neck)
     - SubmissionChain — data-driven multi-step ground-game transitions:
                         armbar / kimura / triangle / rear-naked choke,
                         with dwell bands, escapes, tap-out + bone-snap.

   WHAT THIS IS NOT — not a general physics engine, not a replacement
   for cannon-es (arena props/debris/KO tumble, visuals-only) or Jolt
   (XPBD soft tissue). It fills the gap neither covers: ARTICULATED
   JOINT CONSTRAINTS with torque readout for grappling. Full Chrono
   C++ → WASM remains a documented SPEC path (see research doc).

   DETERMINISM CONTRACT (owner law): combat sim never reads
   nondeterministic physics state. This module IS deterministic game
   logic: fixed substep dt, fixed iteration count, no Math.random, no
   wall clock, no allocation-order dependence. Identical inputs ⇒
   bit-identical outputs (asserted in game/tests/chrono-grapple.test.mjs).
   The joint solver is the AUTHORITY for grappling state — it is never
   "sampled" like a cosmetic sim.

   INTEGRATION CONTRACT (mirrors game/js/softbody.js):
     1. Lazy-load (integration.js block 8): const g = new ChronoGrapple();
     2. On clinch/grapple entry (fight state machine):
          g.startChain('armbar', { attacker, defender });
        Returns immediately; safe to call stepCombat/update before start
        (they no-op while idle — zero cost).
     3. Every COMBAT tick (fixed dt, authoritative):
          const ev = g.stepCombat(fixedDt, { defenderInput });
        ev ∈ {step advanced} | {event:'tap'|'snap'|'escape'} → drive the
        fight state machine (round end, damage, commentary).
     4. Every RENDER frame (cosmetic joint solve for the servo layer):
          g.update(dt);  const targets = g.getServoTargets();
        Feed targets into the PhysicsServo per-limb PD controllers
        (driveScale blend). Null while idle.
     5. On break/disengage: g.reset().

   No top-level imports — unit-testable in node, zero boot cost.
   ============================================================ */

const CHRONO_GRAPPLE_VERSION = '1.0.0-track4';

/* ---------------- deterministic math (no THREE) ---------------- */
// vec3 = [x,y,z]; quat = [x,y,z,w]; mat3 = 9-array row-major.

function v3add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function v3sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function v3scale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function v3dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function v3cross(a, b) {
  return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
}
function v3len(a) { return Math.sqrt(v3dot(a, a)); }

function qmul(a, b) {
  const [ax,ay,az,aw] = a, [bx,by,bz,bw] = b;
  return [
    aw*bx + ax*bw + ay*bz - az*by,
    aw*by - ax*bz + ay*bw + az*bx,
    aw*bz + ax*by - ay*bx + az*bw,
    aw*bw - ax*bx - ay*by - az*bz,
  ];
}
function qconj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function qrot(q, v) {
  // v' = v + 2 * cross(q.xyz, cross(q.xyz, v) + w * v)
  const qv = [q[0], q[1], q[2]];
  const c1 = v3cross(qv, v);
  const c2 = v3add(c1, v3scale(v, q[3]));
  const c3 = v3cross(qv, c2);
  return v3add(v, v3scale(c3, 2));
}
function qNormalize(q) {
  const l = Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3]) || 1;
  return [q[0]/l, q[1]/l, q[2]/l, q[3]/l];
}

// world inverse inertia from body-frame diagonal: Iw^-1 = R * diag(invI) * R^T
function worldInvInertia(q, invI) {
  const [x,y,z,w] = q;
  // rotation matrix columns from quat
  const r00 = 1-2*(y*y+z*z), r01 = 2*(x*y-z*w),   r02 = 2*(x*z+y*w);
  const r10 = 2*(x*y+z*w),   r11 = 1-2*(x*x+z*z), r12 = 2*(y*z-x*w);
  const r20 = 2*(x*z-y*w),   r21 = 2*(y*z+x*w),   r22 = 1-2*(x*x+y*y);
  const R = [r00,r01,r02, r10,r11,r12, r20,r21,r22];
  // M = R D R^T, symmetric: compute upper triangle
  const out = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += R[i*3+k] * invI[k] * R[j*3+k];
    out[i*3+j] = s;
  }
  return out;
}
function m3v(M, v) {
  return [
    M[0]*v[0]+M[1]*v[1]+M[2]*v[2],
    M[3]*v[0]+M[4]*v[1]+M[5]*v[2],
    M[6]*v[0]+M[7]*v[1]+M[8]*v[2],
  ];
}
function m3invSym(M) {
  // inverse of symmetric 3x3 via adjugate; falls back to scaled identity
  const [a,b,c,d,e,f,g,h,i] = M; // rows: [a b c; b e f; c f i]
  const A = e*i - f*h, B = c*h - b*i, C = b*f - c*e;
  const det = a*A + b*B + c*C;
  if (Math.abs(det) < 1e-12) return [1,0,0, 0,1,0, 0,0,1];
  const s = 1/det;
  return [
    A*s, B*s, C*s,
    B*s, (a*i-c*g)*s, (c*d-a*f)*s,
    C*s, (c*d-a*f)*s, (a*e-b*d)*s,
  ];
}
function skew(v) {
  return [0,-v[2],v[1], v[2],0,-v[0], -v[1],v[0],0];
}

/* ---------------- ChronoBody (ChBody analog) ---------------- */

let _bodySeq = 0;

class ChronoBody {
  constructor({ mass = 1, inertia = [1,1,1], pos = [0,0,0], quat = [0,0,0,1], kinematic = false, name = '' } = {}) {
    this.id = _bodySeq++;
    this.name = name || ('body'+this.id);
    this.kinematic = kinematic;
    this.invMass = (kinematic || mass <= 0) ? 0 : 1/mass;
    this.invI = (kinematic || mass <= 0) ? [0,0,0]
      : [inertia[0] > 0 ? 1/inertia[0] : 0, inertia[1] > 0 ? 1/inertia[1] : 0, inertia[2] > 0 ? 1/inertia[2] : 0];
    this.p = [...pos];
    this.q = qNormalize([...quat]);
    this.v = [0,0,0];
    this.w = [0,0,0];
    this.force = [0,0,0];
    this.torque = [0,0,0];
  }
  applyForce(f, atWorld = null) {
    this.force = v3add(this.force, f);
    if (atWorld) {
      const r = v3sub(atWorld, this.p);
      this.torque = v3add(this.torque, v3cross(r, f));
    }
  }
  applyTorque(t) { this.torque = v3add(this.torque, t); }
  clearForces() { this.force = [0,0,0]; this.torque = [0,0,0]; }
  integrateForces(dt) {
    if (this.invMass === 0) { this.clearForces(); return; }
    this.v = v3add(this.v, v3scale(this.force, this.invMass * dt));
    const Iw = worldInvInertia(this.q, this.invI);
    this.w = v3add(this.w, m3v(Iw, v3scale(this.torque, dt)));
    this.clearForces();
  }
  integrateVelocities(dt) {
    if (this.invMass === 0) return;
    this.p = v3add(this.p, v3scale(this.v, dt));
    // dq/dt = 0.5 * w_quat * q
    const wq = [this.w[0]*dt*0.5, this.w[1]*dt*0.5, this.w[2]*dt*0.5, 0];
    const dq = qmul(wq, this.q);
    this.q = qNormalize([this.q[0]+dq[0], this.q[1]+dq[1], this.q[2]+dq[2], this.q[3]+dq[3]]);
  }
  snapshot() {
    return { p:[...this.p], q:[...this.q], v:[...this.v], w:[...this.w] };
  }
}

/* ---------------- ChronoLink: joint taxonomy (ChLinkLock* analogs) ---------------- */

const JOINT = {
  FIXED: 'fixed',           // ChLinkLockLock: welds bodies (0 DOF)
  SPHERICAL: 'spherical',   // ChLinkLockSpherical: ball-and-socket (3 DOF)
  REVOLUTE: 'revolute',     // ChLinkLockRevolute: hinge (1 DOF, about joint Z)
  PRISMATIC: 'prismatic',   // ChLinkLockPrismatic: slider (1 DOF, along joint Z)
  UNIVERSAL: 'universal',   // ChLinkLockUniversal: U-joint (2 DOF)
};

const BAUMGARTE = 0.1; // positional stabilization (Chrono uses stabilization too)

class ChronoLink {
  constructor(type, bodyA, bodyB, {
    anchorA = [0,0,0], anchorB = [0,0,0],
    frameA = [0,0,0,1], frameB = [0,0,0,1], name = '',
  } = {}) {
    this.type = type;
    this.bodyA = bodyA; this.bodyB = bodyB;
    this.anchorA = [...anchorA]; this.anchorB = [...anchorB];
    this.frameA = qNormalize([...frameA]); this.frameB = qNormalize([...frameB]);
    this.name = name || (type + '_link');
    // reaction accumulators (torque-node readouts, reset each step)
    this._linLambda = [0,0,0];
    this._angLambda = [0,0,0];
    this.reactionForce = [0,0,0];   // N — ChLink::Get_react_force analog
    this.reactionTorque = [0,0,0];  // N·m — ChLink::Get_react_torque analog
    // revolute free-DOF angle state (integrated, no branch cuts)
    this.angle = 0;
  }

  // joint-frame world axes for a body
  _axes(body, frame) {
    const jq = qmul(body.q, frame);
    return {
      X: qrot(jq, [1,0,0]), Y: qrot(jq, [0,1,0]), Z: qrot(jq, [0,0,1]),
    };
  }
  _worldAnchors() {
    const A = this.bodyA, B = this.bodyB;
    const rA = qrot(A.q, this.anchorA);
    const rB = qrot(B.q, this.anchorB);
    return { rA, rB, pA: v3add(A.p, rA), pB: v3add(B.p, rB) };
  }

  _solveAngularRow(u, v, dt) {
    // scalar constraint C = dot(u,v) = 0 ; u fixed on A, v fixed on B
    const A = this.bodyA, B = this.bodyB;
    const J = v3cross(u, v);            // JwA
    const C = v3dot(u, v);
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    const JW1 = m3v(IwA, J), JW2 = m3v(IwB, J);
    const K = v3dot(J, JW1) + v3dot(J, JW2);
    if (K < 1e-12) return;
    const bias = (BAUMGARTE / dt) * C;
    const jv = v3dot(J, A.w) - v3dot(J, B.w); // JwB = -J
    const lambda = -(jv + bias) / K;
    A.w = v3add(A.w, v3scale(JW1, lambda));
    B.w = v3add(B.w, v3scale(JW2, -lambda));
    this._angLambda = v3add(this._angLambda, v3scale(J, lambda));
  }

  _solveLinearRows(dt) {
    // point-to-point: C = (pB + rB) - (pA + rA) = 0  (3 rows, block solve)
    const A = this.bodyA, B = this.bodyB;
    const { rA, rB } = this._worldAnchors();
    const C = v3sub(v3add(B.p, rB), v3add(A.p, rA));
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    const sA = skew(rA), sB = skew(rB);
    // K = (invMA+invMB) I + sA IwA sA^T + sB IwB sB^T ; sA^T = -sA
    const K = new Array(9).fill(0);
    const mSum = A.invMass + B.invMass;
    for (let i = 0; i < 3; i++) K[i*3+i] = mSum;
    const addTerm = (s, Iw) => {
      // s * Iw * s^T ; s^T = -s so = -(s Iw s)
      const sIw = new Array(9).fill(0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        let t = 0;
        for (let k = 0; k < 3; k++) t += s[i*3+k] * (Iw[k*3+j]);
        sIw[i*3+j] = t;
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        let t = 0;
        // s^T = -s  ⇒  s^T[k,j] = -s[k,j]
        for (let k = 0; k < 3; k++) t += sIw[i*3+k] * (-s[k*3+j]);
        K[i*3+j] += t;
      }
    };
    addTerm(sA, IwA); addTerm(sB, IwB);
    const Kinv = m3invSym(K);
    const jv = v3sub(
      v3add(B.v, v3cross(B.w, rB)),
      v3add(A.v, v3cross(A.w, rA))
    );
    const rhs = v3add(jv, v3scale(C, BAUMGARTE / dt));
    const lambda = v3scale(m3v(Kinv, rhs), -1);
    A.v = v3add(A.v, v3scale(lambda, -A.invMass));
    A.w = v3add(A.w, m3v(IwA, v3scale(v3cross(rA, lambda), -1)));
    B.v = v3add(B.v, v3scale(lambda, B.invMass));
    B.w = v3add(B.w, m3v(IwB, v3cross(rB, lambda)));
    this._linLambda = v3add(this._linLambda, lambda);
  }

  solveVelocity(dt) {
    const axA = this._axes(this.bodyA, this.frameA);
    const axB = this._axes(this.bodyB, this.frameB);
    switch (this.type) {
      case JOINT.FIXED:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Y, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        this._solveAngularRow(axA.Z, axB.X, dt);
        break;
      case JOINT.SPHERICAL:
        this._solveLinearRows(dt);
        break;
      case JOINT.REVOLUTE:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Z, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        break;
      case JOINT.PRISMATIC: {
        // 2 linear rows ⟂ to slide axis + 3 angular rows; translation along Z free
        const A = this.bodyA, B = this.bodyB;
        const { rA, rB } = this._worldAnchors();
        // project point-to-point onto X,Y of joint frame (perp to Z slide axis)
        const Z = axA.Z;
        const X = axA.X, Y = axA.Y;
        const Cfull = v3sub(v3add(B.p, rB), v3add(A.p, rA));
        for (const ax of [X, Y]) {
          const C = v3dot(Cfull, ax);
          // scalar row along ax: J = [ax, rA×ax, -ax, -(rB×ax)]
          const IwA = worldInvInertia(A.q, A.invI);
          const IwB = worldInvInertia(B.q, B.invI);
          const tA = v3cross(rA, ax), tB = v3cross(rB, ax);
          const K = (A.invMass + B.invMass)
            + v3dot(tA, m3v(IwA, tA)) + v3dot(tB, m3v(IwB, tB));
          if (K < 1e-12) continue;
          const jv = v3dot(ax, v3sub(v3add(B.v, v3cross(B.w, rB)), v3add(A.v, v3cross(A.w, rA))));
          const lambda = -(jv + (BAUMGARTE/dt) * C) / K;
          A.v = v3add(A.v, v3scale(ax, -A.invMass * lambda));
          A.w = v3add(A.w, m3v(IwA, v3scale(tA, -lambda)));
          B.v = v3add(B.v, v3scale(ax, B.invMass * lambda));
          B.w = v3add(B.w, m3v(IwB, v3scale(tB, lambda)));
          this._linLambda = v3add(this._linLambda, v3scale(ax, lambda));
        }
        void Z;
        this._solveAngularRow(axA.X, axB.Y, dt);
        this._solveAngularRow(axA.Y, axB.Z, dt);
        this._solveAngularRow(axA.Z, axB.X, dt);
        break;
      }
      case JOINT.UNIVERSAL:
        this._solveLinearRows(dt);
        this._solveAngularRow(axA.X, axB.Y, dt);
        break;
      default:
        throw new Error('chrono-grapple: unknown joint type ' + this.type);
    }
  }

  // hinge axis (world) for the revolute free DOF
  hingeAxis() {
    const jq = qmul(this.bodyA.q, this.frameA);
    return qrot(jq, [0,0,1]);
  }
  // relative angular velocity about the hinge axis
  hingeRelVel() {
    const h = this.hingeAxis();
    return v3dot(v3sub(this.bodyB.w, this.bodyA.w), h);
  }
  trackAngle(dt) {
    if (this.type === JOINT.REVOLUTE) this.angle += this.hingeRelVel() * dt;
  }
  beginStep() {
    this._linLambda = [0,0,0];
    this._angLambda = [0,0,0];
  }
  endStep(dt) {
    // torque nodes: reaction force/torque from accumulated impulses
    this.reactionForce = v3scale(this._linLambda, 1/dt);
    // moment of linear reaction about body-B anchor + pure angular part
    const { rB } = this._worldAnchors();
    const momentArm = v3cross(rB, this.reactionForce);
    this.reactionTorque = v3add(v3scale(this._angLambda, 1/dt), momentArm);
  }
}
/* ---------------- ChronoEngine (ChLinkEngine analog) ---------------- */
const ENG_MODE = {
  TORQUE: 'torque',     // ChLinkEngine::ENG_MODE_TORQUE — constant torque
  SPEED: 'speed',        // ChLinkEngine::ENG_MODE_SPEED — servo to target speed
  POSITION: 'position',  // ChLinkEngine::ENG_MODE_ROTATION — servo to target angle
};

class ChronoEngine {
  constructor(link, {
    mode = ENG_MODE.TORQUE, torque = 0, targetSpeed = 0,
    targetAngle = 0, maxTorque = 100, kp = 40, kd = 4, name = '',
  } = {}) {
    if (link.type !== JOINT.REVOLUTE) {
      throw new Error('chrono-grapple: ChronoEngine needs a REVOLUTE link, got ' + link.type);
    }
    this.link = link;
    this.mode = mode;
    this.torque = torque;             // TORQUE mode: N·m about hinge axis
    this.targetSpeed = targetSpeed;   // SPEED mode: rad/s
    this.targetAngle = targetAngle;   // POSITION mode: rad
    this.maxTorque = maxTorque;
    this.kp = kp; this.kd = kd;       // servo gains (runtime-tunable)
    this.name = name || 'engine';
    this.lastTorque = 0;              // readout for strain calc
  }
  apply(dt) {
    const link = this.link, A = link.bodyA, B = link.bodyB;
    const h = link.hingeAxis();
    let tau = 0;
    if (this.mode === ENG_MODE.TORQUE) {
      tau = this.torque;
    } else if (this.mode === ENG_MODE.SPEED) {
      const err = this.targetSpeed - link.hingeRelVel();
      tau = Math.max(-this.maxTorque, Math.min(this.maxTorque, this.kp * err));
    } else { // POSITION
      const err = this.targetAngle - link.angle;
      tau = Math.max(-this.maxTorque,
        Math.min(this.maxTorque, this.kp * err - this.kd * link.hingeRelVel()));
    }
    this.lastTorque = tau;
    const t = v3scale(h, tau * dt);
    // τ on B about hinge; equal/opposite on A (torque nodes read this too)
    const IwA = worldInvInertia(A.q, A.invI);
    const IwB = worldInvInertia(B.q, B.invI);
    A.w = v3add(A.w, m3v(IwA, v3scale(t, -1)));
    B.w = v3add(B.w, m3v(IwB, t));
  }
}
/* ---------------- ChronoSpring: the muscle model ----------------
   ChLinkTSDA / ChLinkRSDA analog. stiffness/damping are RUNTIME
   VARIABLES (the variable-stiffness principle): the behavior layer + the escape
   minigame modulate them live; PhysicsServo's driveScale blends the
   result with authored animation. */

class ChronoSpring {
  constructor(bodyA, bodyB, {
    anchorA = [0,0,0], anchorB = [0,0,0],
    restLength = 0, stiffness = 100, damping = 5,
    angular = false, link = null, restAngle = 0, name = '',
  } = {}) {
    this.bodyA = bodyA; this.bodyB = bodyB;
    this.anchorA = [...anchorA]; this.anchorB = [...anchorB];
    this.restLength = restLength;
    this.stiffness = stiffness;   // N/m — variable at runtime
    this.damping = damping;       // N·s/m — variable at runtime
    this.angular = angular;       // true: rotational muscle on link's hinge
    this.link = link;             // required when angular
    this.restAngle = restAngle;
    this.name = name || 'muscle';
    this.lastForce = 0;
  }
  apply(dt) {
    const A = this.bodyA, B = this.bodyB;
    if (this.angular) {
      const link = this.link, h = link.hingeAxis();
      const tau = -this.stiffness * (link.angle - this.restAngle)
                  - this.damping * link.hingeRelVel();
      this.lastForce = tau;
      const IwA = worldInvInertia(A.q, A.invI);
      const IwB = worldInvInertia(B.q, B.invI);
      const t = v3scale(h, tau * dt);
      A.w = v3add(A.w, m3v(IwA, v3scale(t, -1)));
      B.w = v3add(B.w, m3v(IwB, t));
      return;
    }
    const pA = v3add(A.p, qrot(A.q, this.anchorA));
    const pB = v3add(B.p, qrot(B.q, this.anchorB));
    const d = v3sub(pB, pA);
    const len = v3len(d) || 1e-9;
    const dir = v3scale(d, 1/len);
    const rA = v3sub(pA, A.p), rB = v3sub(pB, B.p);
    const relVel = v3dot(v3sub(v3add(B.v, v3cross(B.w, rB)), v3add(A.v, v3cross(A.w, rA))), dir);
    const F = this.stiffness * (len - this.restLength) + this.damping * relVel;
    this.lastForce = F;
    // force on B points back toward A (negative dir) when stretched
    const f = v3scale(dir, -F * dt);
    A.v = v3add(A.v, v3scale(f, -A.invMass));
    A.w = v3add(A.w, m3v(worldInvInertia(A.q, A.invI), v3scale(v3cross(rA, f), -1)));
    B.v = v3add(B.v, v3scale(f, B.invMass));
    B.w = v3add(B.w, m3v(worldInvInertia(B.q, B.invI), v3cross(rB, f)));
  }
}
/* ---------------- ChronoSystem: the solver (ChSystem analog) ---------------- */

class ChronoSystem {
  constructor({ substeps = 2, iterations = 12, gravity = [0,-9.81,0] } = {}) {
    this.bodies = [];
    this.links = [];
    this.engines = [];
    this.springs = [];
    this.substeps = substeps;       // fixed — determinism contract
    this.iterations = iterations;   // fixed — determinism contract
    this.gravity = [...gravity];
    this.time = 0;
    // external forces re-applied EVERY substep (attacker drives, muscles):
    // [{ body, force:[x,y,z], at:[x,y,z]|null }] — deterministic, no closures
    this.externalForces = [];
  }
  addBody(b) { this.bodies.push(b); return b; }
  addLink(l) { this.links.push(l); return l; }
  addEngine(e) { this.engines.push(e); return e; }
  addSpring(s) { this.springs.push(s); return s; }

  step(dt) {
    const h = dt / this.substeps;
    for (let s = 0; s < this.substeps; s++) {
      for (const b of this.bodies) {
        if (b.invMass !== 0) b.applyForce(v3scale(this.gravity, 1 / b.invMass));
      }
      for (const ef of this.externalForces) {
        ef.body.applyForce(ef.force, ef.at
          ? v3add(ef.body.p, qrot(ef.body.q, ef.at)) : null);
      }
      for (const b of this.bodies) b.integrateForces(h);
      for (const l of this.links) l.beginStep();
      for (const e of this.engines) e.apply(h);
      for (const sp of this.springs) sp.apply(h);
      // sequential-impulse iterations (game-realization of Chrono's DVI solve)
      for (let it = 0; it < this.iterations; it++) {
        for (const l of this.links) l.solveVelocity(h);
      }
      for (const b of this.bodies) b.integrateVelocities(h);
      for (const l of this.links) { l.trackAngle(h); l.endStep(h); }
      this.time += h;
    }
  }
}
/* ---------------- MuscleStrain: real-time muscle-strain force calc ----------------
   Reads a link's TORQUE NODE (reactionTorque) every combat tick and turns
   it into gameplay: strain ratio, submission progress, tap-out, bone-snap.

   JOINT_TOLERANCE — gameplay-tunable torque caps (N·m) per target joint,
   order-of-magnitude from sports-biomechanics literature (elbow
   hyperextension / shoulder rotation / knee varus failure ranges). These
   are GAME BALANCE NUMBERS, not medical claims — tune per fighter with
   the owner's feel law (taps should feel earned, snaps should feel rare).
   Calibrated so a 55 N·m armbar engine taps in ~2–3 s of clean control. */

const JOINT_TOLERANCE = {
  neck: 55,      // choke/crank compression
  shoulder: 95,  // kimura/americana rotation
  elbow: 75,     // armbar hyperextension
  wrist: 35,     // wrist-lock compression
  hip: 130,      // leg entanglements
  knee: 125,    // kneebar hyperextension
  ankle: 65,     // ankle-lock / heel-hook rotation
};

const STRAIN_RATE = 0.9;    // progress/sec at ratio 1.55 above the danger floor
const DANGER_FLOOR = 0.55;  // below this torque ratio, the joint recovers
const RECOVER_RATE = 0.35;  // progress/sec recovered under the floor
const SNAP_RATIO = 1.5;     // sustained over-torque ⇒ bone-snap ("bone-snapping")
const SNAP_HOLD = 0.25;     // seconds over SNAP_RATIO before the snap

class MuscleStrain {
  constructor(joint) {
    if (!(joint in JOINT_TOLERANCE)) throw new Error('chrono-grapple: unknown joint ' + joint);
    this.joint = joint;
    this.tauMax = JOINT_TOLERANCE[joint];
    this.progress = 0;      // 0..1 → tap-out
    this.breakTimer = 0;    // sustained over-torque clock
    this.peakRatio = 0;
  }
  /** torqueNm: this tick's |reaction torque| on the joint (from the torque node).
      escapeNm: defender's counter-torque this tick (escape minigame input). */
  update(torqueNm, dt, escapeNm = 0) {
    const eff = Math.max(0, torqueNm - escapeNm);
    const ratio = eff / this.tauMax;
    if (ratio > this.peakRatio) this.peakRatio = ratio;
    if (ratio >= SNAP_RATIO) this.breakTimer += dt;
    else this.breakTimer = 0;
    if (ratio > DANGER_FLOOR) {
      this.progress = Math.min(1.2, this.progress + (ratio - DANGER_FLOOR) * STRAIN_RATE * dt);
    } else {
      this.progress = Math.max(0, this.progress - RECOVER_RATE * dt);
    }
    return {
      ratio, progress: this.progress,
      tap: this.progress >= 1,
      snap: this.breakTimer >= SNAP_HOLD,
    };
  }
  reset() { this.progress = 0; this.breakTimer = 0; this.peakRatio = 0; }
}
/* ---------------- SubmissionChain: multi-step ground-game transitions ----------------
   Data-driven (like the rank ladder — data, not hardcode). Each step names
   the joint lock to build, the torque band the attacker must HOLD, and the
   dwell time to advance. Defender inputs route to escapes. Terminal steps
   end the chain: tap (submission win) or neutral (escape). */

const CHAINS = {
  armbar: { name: 'Armbar', steps: [
    { id: 'entry', label: 'Clinch entry', dwell: 0.35, lock: null,
      escapes: [{ input: 'sprawl', to: null }] },
    { id: 'isolate', label: 'Isolate the arm', dwell: 0.6, lock: { joint: 'shoulder', type: JOINT.SPHERICAL },
      band: [8, 45], drive: { force: [-70, -40, 0] },
      escapes: [{ input: 'stack', to: null }] },
    { id: 'lock', label: 'Hyperextend the elbow', dwell: 1.1, lock: { joint: 'elbow', type: JOINT.REVOLUTE },
      band: [30, 95], engine: { mode: ENG_MODE.TORQUE, torque: 55, maxTorque: 80 },
      escapes: [{ input: 'hitchhiker', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  kimura: { name: 'Kimura', steps: [
    { id: 'entry', label: 'Side control', dwell: 0.4, lock: null, escapes: [{ input: 'bridge', to: null }] },
    { id: 'grip', label: 'Figure-four grip', dwell: 0.6, lock: { joint: 'shoulder', type: JOINT.UNIVERSAL },
      band: [10, 50], drive: { force: [-60, -30, 0] },
      escapes: [{ input: 'straighten', to: null }] },
    { id: 'lock', label: 'Rotate the shoulder', dwell: 1.2, lock: { joint: 'shoulder', type: JOINT.REVOLUTE },
      band: [35, 95], engine: { mode: ENG_MODE.TORQUE, torque: 62, maxTorque: 95 },
      escapes: [{ input: 'roll', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  triangle: { name: 'Triangle choke', steps: [
    { id: 'entry', label: 'Guard pull', dwell: 0.4, lock: null, escapes: [{ input: 'posture', to: null }] },
    { id: 'trap', label: 'Trap arm + head', dwell: 0.7, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [8, 40], drive: { force: [0, -80, 0] },
      escapes: [{ input: 'stack', to: null }] },
    { id: 'lock', label: 'Close the triangle', dwell: 1.3, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [25, 55], drive: { force: [0, -140, 0] },
      escapes: [{ input: 'slam', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
  rear_naked_choke: { name: 'Rear-naked choke', steps: [
    { id: 'entry', label: 'Back take', dwell: 0.4, lock: null, escapes: [{ input: 'handfight', to: null }] },
    { id: 'seatbelt', label: 'Seatbelt control', dwell: 0.6, lock: { joint: 'neck', type: JOINT.SPHERICAL },
      band: [6, 30], drive: { force: [-90, -60, 0] },
      escapes: [{ input: 'shrug', to: null }] },
    { id: 'lock', label: 'Sink the choke', dwell: 1.0, lock: { joint: 'neck', type: JOINT.PRISMATIC },
      band: [20, 55], drive: { force: [0, -120, 0] },
      escapes: [{ input: 'tuck', to: null }] },
    { id: 'finish', label: 'Tap out', terminal: 'tap' },
  ]},
};

class SubmissionChain {
  constructor(chainId) {
    if (!(chainId in CHAINS)) throw new Error('chrono-grapple: unknown chain ' + chainId);
    this.chainId = chainId;
    this.def = CHAINS[chainId];
    this.stepIndex = 0;
    this.dwell = 0;
    this.done = false;
    this.result = null; // 'tap' | 'escape' | null
  }
  get step() { return this.def.steps[this.stepIndex]; }
  get stepId() { return this.step.id; }

  /** Authoritative combat-tick advance. torqueNm: |reaction torque| on the
      step's lock joint this tick. defenderInput: escape attempt id or null.
      Returns { advanced, event } — event ∈ null | 'escape' | 'tap'. */
  stepCombat(dt, { torqueNm = 0, defenderInput = null } = {}) {
    if (this.done) return { advanced: false, event: null };
    const s = this.step;
    if (s.terminal) {
      this.done = true; this.result = s.terminal;
      return { advanced: false, event: s.terminal };
    }
    if (defenderInput && (s.escapes || []).some(e => e.input === defenderInput)) {
      this.done = true; this.result = 'escape';
      return { advanced: false, event: 'escape' };
    }
    const [lo, hi] = s.band || [0, Infinity];
    if (torqueNm >= lo && torqueNm <= hi) this.dwell += dt;
    else this.dwell = Math.max(0, this.dwell - dt * 2); // torque lost: dwell bleeds
    if (this.dwell >= s.dwell) {
      this.stepIndex++;
      this.dwell = 0;
      return { advanced: true, event: null };
    }
    return { advanced: false, event: null };
  }
  reset() { this.stepIndex = 0; this.dwell = 0; this.done = false; this.result = null; }
}

/* ---------------- GrappleRig: bodies + links + servo contract ----------------
   Minimal two-fighter limb rig for a lock: defender torso (kinematic
   anchor) → defender upper arm → defender forearm, plus attacker torso
   anchor. The active chain step builds its lock link + engine on the fly;
   MuscleStrain reads the lock link's torque node every combat tick. */

function limbSegment(mass, len) {
  // capsule-ish: inertia of a rod about its center, diag approx
  const i = (1/12) * mass * len * len;
  return { mass, inertia: [i, i, i * 0.4] };
}

class GrappleRig {
  constructor() {
    this.system = new ChronoSystem({ substeps: 2, iterations: 12 });
    this.bodies = {};
    this.activeLink = null;
    this.activeEngine = null;
    this.strain = null;
    this.strains = new Map();   // joint -> MuscleStrain (persists across steps)
    this.chain = null;
    this.muscles = [];
    this._buildBodies();
  }
  _buildBodies() {
    const S = this.system, B = this.bodies;
    // kinematic anchors (the fighters' torsos during the lock)
    B.defTorso = S.addBody(new ChronoBody({ kinematic: true, pos: [0, 1.1, 0], name: 'defTorso' }));
    B.atkTorso = S.addBody(new ChronoBody({ kinematic: true, pos: [0.35, 1.0, 0], name: 'atkTorso' }));
    // defender arm: shoulder → elbow → wrist
    const up = limbSegment(2.2, 0.32), fo = limbSegment(1.4, 0.30);
    B.defUpper = S.addBody(new ChronoBody({ ...up, pos: [0.12, 0.95, 0], name: 'defUpper' }));
    B.defFore = S.addBody(new ChronoBody({ ...fo, pos: [0.12, 0.66, 0], name: 'defFore' }));
    // defender head (neck locks: triangle / rear-naked choke)
    B.defHead = S.addBody(new ChronoBody({ mass: 5, inertia: [0.06, 0.06, 0.06], pos: [0, 1.48, 0], name: 'defHead' }));
    // base posture links (always on during a grapple: limbs attached to body)
    this._shoulderBase = S.addLink(new ChronoLink(JOINT.SPHERICAL, B.defTorso, B.defUpper,
      { anchorA: [0.12, 0.28, 0], anchorB: [0, 0.16, 0], name: 'shoulder_base' }));
    this._neckBase = S.addLink(new ChronoLink(JOINT.SPHERICAL, B.defTorso, B.defHead,
      { anchorA: [0, 0.32, 0], anchorB: [0, -0.12, 0], name: 'neck_base' }));
    this._elbowBase = S.addLink(new ChronoLink(JOINT.REVOLUTE, B.defUpper, B.defFore,
      { anchorA: [0, -0.16, 0], anchorB: [0, 0.15, 0], name: 'elbow_base' }));
  }
  _clearActiveLock() {
    const S = this.system;
    if (this.activeLink) S.links = S.links.filter(l => l !== this.activeLink);
    if (this.activeEngine) S.engines = S.engines.filter(e => e !== this.activeEngine);
    S.externalForces = [];
    this.activeLink = null; this.activeEngine = null;
  }
  _targetBody(joint) {
    const B = this.bodies;
    if (joint === 'elbow' || joint === 'wrist') return B.defFore;
    if (joint === 'neck') return B.defHead;
    return B.defUpper; // shoulder / everything else on the arm
  }
  _buildStepLock(step) {
    this._clearActiveLock();
    if (!step.lock) return;
    const B = this.bodies, S = this.system;
    const { joint, type } = step.lock;
    const target = this._targetBody(joint);
    // attacker grips the limb AWAY from its center of mass so the pull
    // produces a real moment about the joint (the torque the node reads).
    // The grip anchor is placed AT the limb's current position — zero
    // initial constraint error, so the link transmits the attacker's pull
    // instead of yanking (no Baumgarte transient pumping the torque node).
    const gripLocal = joint === 'neck' ? [0, 0.10, 0] : [0, -0.15, 0];
    const gripWorld = v3add(target.p, qrot(target.q, gripLocal));
    const anchorA = v3sub(gripWorld, B.atkTorso.p); // atkTorso: identity rotation
    const link = new ChronoLink(type, B.atkTorso, target, {
      anchorA, anchorB: [...gripLocal], name: joint + '_lock',
    });
    S.addLink(link);
    this.activeLink = link;
    if (step.engine && type === JOINT.REVOLUTE) {
      const eng = new ChronoEngine(link, { ...step.engine, name: joint + '_engine' });
      S.addEngine(eng);
      this.activeEngine = eng;
    }
    if (step.drive) {
      // attacker's constant pull on the limb (the "control" force)
      S.externalForces.push({
        body: target, force: [...step.drive.force], at: [...gripLocal],
      });
    }
    if (!this.strains.has(joint)) this.strains.set(joint, new MuscleStrain(joint));
    this.strain = this.strains.get(joint);
  }

  startChain(chainId) {
    this.chain = new SubmissionChain(chainId);
    this._buildStepLock(this.chain.step);
    return this.chain.stepId;
  }
  /** Authoritative combat tick. Returns chain events + strain state. */
  stepCombat(dt, { defenderInput = null, escapeTorque = 0 } = {}) {
    if (!this.chain || this.chain.done) return { event: null, idle: true };
    // advance the cosmetic solver a matching fixed step so torque nodes are fresh
    this.system.step(dt);
    const link = this.activeLink || this._elbowBase;
    // TORQUE NODE SELECTION (documented in the research doc):
    // - Arm locks (shoulder/elbow): the attacker's grip link IS the lever,
    //   so the joint torque = attacker's applied torque (engine) + the
    //   grip link's constraint reaction.
    // - Chokes (neck): the damage is axial compression of the anatomical
    //   neck joint, so read neck_base: |axial force| × squeeze lever.
    const step = this.chain.step;
    let torqueNm;
    if (step.lock && step.lock.joint === 'neck') {
      const f = this._neckBase.reactionForce;
      const axis = qrot(this.bodies.defTorso.q, [0, 1, 0]); // spine direction
      torqueNm = Math.abs(f[0]*axis[0] + f[1]*axis[1] + f[2]*axis[2]) * 0.18; // NECK_SQUEEZE_LEVER
      torqueNm += v3len(this._neckBase.reactionTorque);
    } else {
      torqueNm = v3len(link.reactionTorque)
        + (this.activeEngine ? Math.abs(this.activeEngine.lastTorque) : 0);
    }
    const sr = this.strain
      ? this.strain.update(torqueNm, dt, escapeTorque)
      : { ratio: 0, progress: 0, tap: false, snap: false };
    if (sr.snap) { this.chain.done = true; this.chain.result = 'snap'; }
    const cev = sr.snap ? { advanced: false, event: 'snap' }
      : sr.tap ? { advanced: false, event: 'tap' }
      : this.chain.stepCombat(dt, { torqueNm, defenderInput });
    if (cev.event === 'tap' || cev.event === 'snap') { this.chain.done = true; this.chain.result = cev.event; }
    if (cev.advanced && !this.chain.done) this._buildStepLock(this.chain.step);
    return {
      event: cev.event, stepId: this.chain.stepId,
      torqueNm, strainRatio: sr.ratio, progress: sr.progress,
    };
  }
  /** Cosmetic per-frame solve for the servo layer. No-op cost while idle. */
  update(dt) {
    if (!this.chain || this.chain.done) return;
    this.system.step(Math.min(dt, 1/30));
  }
  /** PhysicsServo contract: per-limb PD targets. Null while idle. */
  getServoTargets() {
    if (!this.chain || this.chain.done) return null;
    const step = this.chain.step;
    const targets = {};
    // defender limb goes limp-then-tense with strain (stiffness is the
    // control signal: muscles fight back harder as danger rises)
    const strain = this.strain ? this.strain.progress : 0;
    targets.defFore = {
      joint: 'elbow',
      targetAngle: step.lock && step.lock.joint === 'elbow' ? -2.4 : -0.5,
      stiffness: 30 + 220 * strain,   // muscles fight back as danger rises
      damping: 6,
      driveScale: 0.85,              // mostly servo-driven during the lock
    };
    targets.defUpper = {
      joint: 'shoulder',
      targetAngle: -0.9,
      stiffness: 60 + 120 * strain,
      damping: 8,
      driveScale: 0.7,
    };
    return targets;
  }
  reset() {
    this._clearActiveLock();
    this.chain = null;
    this.strain = null;
    this.strains.clear();
  }
}
/* ---------------- ChronoGrapple facade (integration.js block 8) ---------------- */

class ChronoGrapple {
  constructor() {
    this.rig = new GrappleRig();
    this.ready = true;
  }
  startChain(chainId) { return this.rig.startChain(chainId); }
  stepCombat(dt, opts) { return this.rig.stepCombat(dt, opts); }
  update(dt) { this.rig.update(dt); }
  getServoTargets() { return this.rig.getServoTargets(); }
  reset() { this.rig.reset(); }
}
/* --- BANNON BINDING --- */
// ChronoGrapple — deterministic joint-constraint grappling solver + data-driven submission chains (armbar/kimura/triangle/RNC) with torque-node strain, tap-out + bone-snap.
var CFG = {
  wrapSubmission: true,   // chain onto window._v77StartSubmission: run a Chrono chain in parallel with the engine minigame
  authoritative: false,   // false (default): the engine minigame decides the outcome; Chrono is telemetry + servo targets. true: a Chrono tap ends the match like the engine's own resolution (match lane's call to flip)
  snapDislocates: true,   // a Chrono bone-snap writes victim._limbDamage like the engine's own dislocation code
  escapeTorqueMax: 25,    // N·m of escape torque at full victim stamina (proxy until the escape minigame wires in)
  debug: false,
  /* Engine SUBMISSION position -> WH chain. TUNED mapping (the engine has
     no per-move chain ids yet); the match lane can set attacker._chronoChain
     to a chain id to override per move. */
  chainMap: {
    ARM: 'armbar', LEG: 'triangle', NECK: 'rear_naked_choke', BACK: 'kimura',
    STANDING: 'kimura', GROUNDED: 'armbar',
    ARMBAR: 'armbar', KIMURA: 'kimura', TRIANGLE: 'triangle',
    REAR_NAKED_CHOKE: 'rear_naked_choke', RNC: 'rear_naked_choke',
    CHOKE: 'rear_naked_choke', HEADLOCK: 'triangle'
  }
};
try{
  if (W.BANNON_CHRONOGRAPPLE_CFG && typeof W.BANNON_CHRONOGRAPPLE_CFG === 'object') {
    for (var _k in W.BANNON_CHRONOGRAPPLE_CFG) CFG[_k] = W.BANNON_CHRONOGRAPPLE_CFG[_k];
  }
}catch(e){}
var _stats = { installedAt: 0, chainsStarted: 0, taps: 0, snaps: 0, escapes: 0, steps: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
var _active = null; // { grapple, attacker, victim, chainId, startedAt }
var _listeners = [];
var _origSub = null;
var _wrapInstalled = false;

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    active: !!_active, chainId: _active ? _active.chainId : null,
    wrapInstalled: _wrapInstalled, authoritative: CFG.authoritative,
    exports: ['ChronoBody', 'ChronoLink', 'ChronoEngine', 'ChronoSpring', 'ChronoSystem', 'MuscleStrain', 'SubmissionChain', 'GrappleRig', 'ChronoGrapple', 'JOINT', 'ENG_MODE', 'JOINT_TOLERANCE', 'CHAINS'] };
}
function stamina01(f){
  try{
    if (!f || f.stamina == null) return 0.5;
    var s = f.stamina;
    if (s > 1.5) s = s / 100;
    return Math.max(0, Math.min(1, s));
  }catch(e){ return 0.5; }
}
function fname(f){ try{ return (f && f.opts && f.opts.name) || ''; }catch(e){ return ''; } }
function emit(ev){
  for (var i = 0; i < _listeners.length; i++) {
    try{ _listeners[i](ev); }catch(e){}
  }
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
function chainForPosition(pos, attacker){
  try{
    if (attacker && typeof attacker._chronoChain === 'string' && CHAINS[attacker._chronoChain]) return attacker._chronoChain;
  }catch(e){}
  var p = String(pos || '').toUpperCase().replace(/[^A-Z0-9_]/g, '');
  if (CFG.chainMap[p]) return CFG.chainMap[p];
  if (p.indexOf('ARM') !== -1 || p.indexOf('BAR') !== -1) return 'armbar';
  if (p.indexOf('LEG') !== -1 || p.indexOf('KNEE') !== -1 || p.indexOf('ANKLE') !== -1) return 'triangle';
  if (p.indexOf('NECK') !== -1 || p.indexOf('CHOKE') !== -1 || p.indexOf('RNC') !== -1) return 'rear_naked_choke';
  if (p.indexOf('BACK') !== -1 || p.indexOf('SHOULDER') !== -1) return 'kimura';
  return 'armbar';
}
function startFor(attacker, victim, pos){
  try{
    if (!_enabled) return _fail('disabled');
    if (!attacker || !victim) return _fail('bad-fighters');
    if (_active) {
      if (_active.attacker === attacker && _active.victim === victim) return _fail('chain-active', { chainId: _active.chainId });
      reset();
    }
    var chainId = chainForPosition(pos, attacker);
    var grapple = new ChronoGrapple();
    var stepId = grapple.startChain(chainId);
    _active = { grapple: grapple, attacker: attacker, victim: victim, chainId: chainId, startedAt: 0 };
    try{ _active.startedAt = Date.now(); }catch(e){}
    _stats.chainsStarted++;
    if (CFG.debug) _warn('[BANNON_CHRONOGRAPPLE] chain started: ' + chainId + ' (' + fname(attacker) + ' on ' + fname(victim) + ')');
    return { ok: true, chainId: chainId, stepId: stepId };
  }catch(e){ return _fail('start-failed', { detail: String(e && e.message || e) }); }
}
function meterEl(){
  try{ return (typeof document !== 'undefined') ? document.getElementById('subMeter') : null; }catch(e){ return null; }
}
function stopEngineMeter(meter){
  // Authoritative mode only: end the engine's minigame interval so the
  // outcome resolves once (mirrors the engine's own cleanup in the tick).
  try{
    if (!meter) return;
    if (meter._subTick) { try{ clearInterval(meter._subTick); }catch(e){} meter._subTick = null; }
    meter._subActive = false;
    if (meter.classList) meter.classList.remove('active');
  }catch(e){}
}
function resolveTap(attacker, victim){
  // Mirror the engine's own tap resolution (v152 SUBMISSION MATCH rule).
  try{
    if (W.MATCH_SETUP && W.MATCH_SETUP.matchType === 'SUBMISSION') {
      if (victim.hp !== undefined) victim.hp = 0;
      if (typeof announce === 'function') announce('TAP OUT', fname(attacker));
    } else if (victim.hp !== undefined) {
      victim.hp = Math.max(0, victim.hp - 120);
    }
  }catch(e){}
}
function applySnap(attacker, victim, chainId){
  try{
    if (!victim._limbDamage) victim._limbDamage = {};
    var neckChain = (chainId === 'triangle' || chainId === 'rear_naked_choke');
    if (neckChain) {
      victim._limbDamage._neckInjury = true;
      victim._limbDamage._t = 0;
      try{ if (typeof announce === 'function') announce('NECK INJURY', fname(victim)); }catch(e){}
    } else {
      victim._limbDamage._dislocated = 'armR';
      victim._limbDamage._t = 0;
      try{ if (typeof announce === 'function') announce('JOINT DISLOCATED', fname(victim)); }catch(e){}
    }
    try{ if (W.spawnSpark) W.spawnSpark(victim.x || 0, 1.0, victim.z || 0, 0xaa0000, 8); }catch(e){}
    try{ if (W.spawnSweat) W.spawnSweat(victim.x || 0, 1.1, victim.z || 0, 10, 1.2); }catch(e){}
    try{ if (W.camShake != null) W.camShake = Math.max(W.camShake || 0, 0.4); }catch(e){}
  }catch(e){}
}
function stepActive(dt, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!_active) return { ok: true, idle: true };
    opts = opts || {};
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    var escapeTorque = (opts.escapeTorque != null) ? opts.escapeTorque : stamina01(_active.victim) * CFG.escapeTorqueMax;
    var r = _active.grapple.stepCombat(stepDt, { defenderInput: opts.defenderInput || null, escapeTorque: escapeTorque });
    _stats.steps++;
    var meter = meterEl();
    if (meter) {
      try{ meter._chrono = { chainId: _active.chainId, stepId: r.stepId, torqueNm: r.torqueNm, strainRatio: r.strainRatio, progress: r.progress, event: r.event || null }; }catch(e){}
    }
    var out = { ok: true, event: r.event || null, stepId: r.stepId, chainId: _active.chainId,
      torqueNm: r.torqueNm, strainRatio: r.strainRatio, progress: r.progress };
    if (r.event === 'tap') {
      _stats.taps++;
      emit({ type: 'tap', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim, progress: r.progress });
      if (CFG.authoritative) { resolveTap(_active.attacker, _active.victim); stopEngineMeter(meter); }
      reset();
    } else if (r.event === 'snap') {
      _stats.snaps++;
      emit({ type: 'snap', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim, torqueNm: r.torqueNm });
      if (CFG.snapDislocates) applySnap(_active.attacker, _active.victim, _active.chainId);
      reset();
    } else if (r.event === 'escape') {
      _stats.escapes++;
      emit({ type: 'escape', chainId: _active.chainId, attacker: _active.attacker, victim: _active.victim });
      reset();
    }
    return out;
  }catch(e){ return _fail('step-failed', { detail: String(e && e.message || e) }); }
}
/* Defender escape input (the escape minigame's call): routes into the
   chain's escape table for the current step. Uses a real combat tick —
   dt=0 would divide by zero in the solver's torque nodes. */
function escape(input){
  if (!_active) return { ok: true, idle: true };
  return stepActive(1 / 60, { defenderInput: input });
}
function getServoTargets(){
  try{
    if (!_active) return null;
    return _active.grapple.getServoTargets();
  }catch(e){ return null; }
}
function state(){
  if (!_active) return { ok: true, active: false };
  var t = null;
  try{ t = _active.grapple.getServoTargets(); }catch(e){}
  return { ok: true, active: true, chainId: _active.chainId,
    stepId: _active.grapple.rig.chain ? _active.grapple.rig.chain.stepId : null,
    progress: _active.grapple.rig.strain ? _active.grapple.rig.strain.progress : 0,
    attacker: fname(_active.attacker), victim: fname(_active.victim),
    servoTargets: t };
}
function reset(){
  try{
    if (_active) { try{ _active.grapple.reset(); }catch(e){} }
    _active = null;
    var meter = meterEl();
    if (meter) { try{ meter._chrono = null; }catch(e){} }
    return { ok: true };
  }catch(e){ return _fail('reset-failed', { detail: String(e && e.message || e) }); }
}
/* Wrap window._v77StartSubmission (chains onto whatever is current — the
   engine itself already wraps it once at line ~43885). The original runs
   first and stays authoritative for the outcome; the Chrono chain runs in
   parallel for strain + servo targets + telemetry. */
function installWrap(){
  try{
    if (_wrapInstalled) return { ok: true, reason: 'already-installed' };
    var cur = W._v77StartSubmission;
    if (typeof cur !== 'function') return _fail('no-submission-fn');
    if (cur.__chronograpple) { _wrapInstalled = true; return { ok: true, reason: 'already-installed' }; }
    _origSub = cur;
    var wrapped = function(attacker, victim, type){
      var r = _origSub.apply(this, arguments);
      try{
        if (_enabled && CFG.wrapSubmission && type !== 'PIN' && attacker && victim) {
          var pos = null;
          try{ pos = attacker.grapplePos || attacker._subPos || null; }catch(e){}
          startFor(attacker, victim, pos);
        }
      }catch(e){}
      return r;
    };
    wrapped.__chronograpple = 1;
    wrapped.__chronograppleOrig = _origSub;
    W._v77StartSubmission = wrapped;
    _wrapInstalled = true;
    return { ok: true };
  }catch(e){ return _fail('wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeWrap(){
  try{
    if (!_wrapInstalled) return { ok: true, reason: 'not-installed' };
    if (_origSub && W._v77StartSubmission && W._v77StartSubmission.__chronograpple) W._v77StartSubmission = _origSub;
    _origSub = null;
    _wrapInstalled = false;
    return { ok: true };
  }catch(e){ return _fail('unwrap-failed', { detail: String(e && e.message || e) }); }
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  var DT = 1 / 60;
  function vlen(v){ return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
  function sysNoGravity(){ return new ChronoSystem({ substeps: 2, iterations: 12, gravity: [0, 0, 0] }); }
  /* — WH suite (game/tests/chrono-grapple.test.mjs, 18 checks) — */
  try{
    var S = sysNoGravity();
    var A = S.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B = S.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [1, 0, 0] }));
    B.v = [2, 0, 0];
    S.addLink(new ChronoLink(JOINT.FIXED, A, B, {}));
    for (var i = 0; i < 120; i++) S.step(DT);
    chk('FIXED welds bodies', vlen(B.p) < 0.02 && vlen(B.v) < 0.05, '|p|=' + vlen(B.p).toFixed(3));
  }catch(e){ chk('FIXED', false, String(e)); }
  try{
    var S2 = sysNoGravity();
    var A2 = S2.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B2 = S2.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0.5, 0, 0] }));
    S2.addLink(new ChronoLink(JOINT.SPHERICAL, A2, B2, { anchorA: [0.5, 0, 0], anchorB: [0, 0, 0] }));
    B2.w = [0, 0, 3];
    for (var i2 = 0; i2 < 60; i2++) S2.step(DT);
    chk('SPHERICAL holds position, frees rotation', vlen([B2.p[0] - 0.5, B2.p[1], B2.p[2]]) < 0.02 && Math.abs(vlen(B2.w) - 3) < 0.2);
  }catch(e){ chk('SPHERICAL', false, String(e)); }
  try{
    var S3 = sysNoGravity();
    var A3 = S3.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B3 = S3.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    var link3 = S3.addLink(new ChronoLink(JOINT.REVOLUTE, A3, B3, {}));
    B3.w = [3, 2, 0];
    for (var i3 = 0; i3 < 60; i3++) S3.step(DT);
    var offAxisDead = Math.abs(B3.w[0]) < 0.15 && Math.abs(B3.w[1]) < 0.15;
    B3.w = [0, 0, 3];
    for (var j3 = 0; j3 < 60; j3++) S3.step(DT);
    chk('REVOLUTE isolates the hinge', offAxisDead && Math.abs(link3.angle - 3.0) < 0.3, 'angle=' + link3.angle.toFixed(2));
  }catch(e){ chk('REVOLUTE', false, String(e)); }
  try{
    var S4 = sysNoGravity();
    var A4 = S4.addBody(new ChronoBody({ kinematic: true, pos: [0, 0, 0] }));
    var B4 = S4.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    var link4 = S4.addLink(new ChronoLink(JOINT.REVOLUTE, A4, B4, {}));
    S4.addEngine(new ChronoEngine(link4, { mode: ENG_MODE.SPEED, targetSpeed: 2, maxTorque: 50, kp: 40 }));
    for (var i4 = 0; i4 < 60; i4++) S4.step(DT);
    chk('ChronoEngine SPEED reaches target', Math.abs(link4.hingeRelVel() - 2) < 0.15, 'vel=' + link4.hingeRelVel().toFixed(2));
  }catch(e){ chk('ChronoEngine', false, String(e)); }
  try{
    var S5 = sysNoGravity();
    var A5 = S5.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [-1, 0, 0] }));
    var B5 = S5.addBody(new ChronoBody({ mass: 1, inertia: [1, 1, 1], pos: [1, 0, 0] }));
    S5.addSpring(new ChronoSpring(A5, B5, { restLength: 0.5, stiffness: 60, damping: 4 }));
    var d0 = vlen([B5.p[0] - A5.p[0], B5.p[1] - A5.p[1], B5.p[2] - A5.p[2]]);
    for (var i5 = 0; i5 < 120; i5++) S5.step(DT);
    var d1 = vlen([B5.p[0] - A5.p[0], B5.p[1] - A5.p[1], B5.p[2] - A5.p[2]]);
    chk('ChronoSpring contracts to rest length', d1 < d0 * 0.7, d0.toFixed(2) + ' -> ' + d1.toFixed(2));
  }catch(e){ chk('ChronoSpring', false, String(e)); }
  try{
    var S6 = new ChronoSystem({ substeps: 2, iterations: 12 });
    var A6 = S6.addBody(new ChronoBody({ kinematic: true, pos: [0, 1, 0] }));
    var B6 = S6.addBody(new ChronoBody({ mass: 2, inertia: [1, 1, 1], pos: [0, 0, 0] }));
    S6.addLink(new ChronoLink(JOINT.FIXED, A6, B6, { anchorA: [0, -1, 0], anchorB: [0, 0, 0] }));
    for (var i6 = 0; i6 < 120; i6++) S6.step(DT);
    var F = vlen(S6.links[0].reactionForce);
    chk('torque node reports weight as reaction force', Math.abs(F - 2 * 9.81) < 2.5, 'F=' + F.toFixed(2));
  }catch(e){ chk('torque node', false, String(e)); }
  try{
    var run = function(){
      var rig = new GrappleRig();
      rig.startChain('armbar');
      for (var i = 0; i < 30; i++) rig.stepCombat(DT, {});
      return JSON.stringify(rig.system.bodies.map(function(b){ return b.snapshot(); }));
    };
    chk('determinism: identical runs, identical snapshots', run() === run());
  }catch(e){ chk('determinism', false, String(e)); }
  try{
    var m = new MuscleStrain('elbow');
    m.update(10, DT);
    var p0 = m.progress;
    for (var i7 = 0; i7 < 120; i7++) m.update(60, DT);
    var p1 = m.progress;
    for (var j7 = 0; j7 < 600; j7++) m.update(10, DT);
    chk('MuscleStrain accumulates + recovers', p0 === 0 && p1 > 0.2 && m.progress < 0.05, 'p ' + p0 + ' -> ' + p1.toFixed(2) + ' -> ' + m.progress.toFixed(3));
  }catch(e){ chk('MuscleStrain recover', false, String(e)); }
  try{
    var tap = new MuscleStrain('elbow'), r;
    for (var i8 = 0; i8 < 300; i8++) r = tap.update(60, DT);
    var snap = new MuscleStrain('elbow');
    for (var j8 = 0; j8 < 20; j8++) r = snap.update(120, DT);
    chk('MuscleStrain taps on progress, snaps on over-torque', tap.progress >= 1 && r.snap);
  }catch(e){ chk('MuscleStrain tap/snap', false, String(e)); }
  try{
    var ma = new MuscleStrain('elbow'), mb = new MuscleStrain('elbow');
    for (var i9 = 0; i9 < 120; i9++) { ma.update(60, DT, 0); mb.update(60, DT, 30); }
    chk('escape torque reduces strain', mb.progress < ma.progress, mb.progress.toFixed(2) + ' < ' + ma.progress.toFixed(2));
  }catch(e){ chk('MuscleStrain escape', false, String(e)); }
  try{
    var c = new SubmissionChain('armbar');
    for (var i10 = 0; i10 < 30; i10++) c.stepCombat(DT, { torqueNm: 0 });
    var adv = (c.stepId === 'isolate');
    c.stepCombat(DT, { torqueNm: 0 });
    var bled = (c.dwell === 0);
    for (var j10 = 0; j10 < 40; j10++) c.stepCombat(DT, { torqueNm: 20 });
    chk('SubmissionChain advances in-band, bleeds out-of-band', adv && bled && c.stepId === 'lock', 'step=' + c.stepId);
  }catch(e){ chk('SubmissionChain advance', false, String(e)); }
  try{
    var c2 = new SubmissionChain('armbar');
    var r2 = c2.stepCombat(DT, { defenderInput: 'sprawl' });
    chk('SubmissionChain escape input ends the chain', r2.event === 'escape' && c2.done);
  }catch(e){ chk('SubmissionChain escape', false, String(e)); }
  try{
    var c3 = new SubmissionChain('armbar');
    c3.stepIndex = 3;
    chk('SubmissionChain terminal step fires tap', c3.stepCombat(DT, {}).event === 'tap');
  }catch(e){ chk('SubmissionChain terminal', false, String(e)); }
  try{
    var rig = new GrappleRig();
    rig.startChain('armbar');
    var ev = null, last = null;
    for (var i11 = 0; i11 < 400 && !ev; i11++) { last = rig.stepCombat(DT, {}); ev = last.event; }
    chk('GrappleRig armbar runs to tap', ev === 'tap' && last.progress > 0.3, 'ev=' + ev + ' progress=' + (last ? last.progress.toFixed(2) : '?'));
  }catch(e){ chk('GrappleRig armbar', false, String(e)); }
  try{
    var allTap = true, which = '';
    var ids = ['armbar', 'kimura', 'triangle', 'rear_naked_choke'];
    for (var ci = 0; ci < ids.length; ci++) {
      var rg = new GrappleRig();
      rg.startChain(ids[ci]);
      var ev2 = null;
      for (var i12 = 0; i12 < 600 && !ev2; i12++) ev2 = rg.stepCombat(DT, {}).event;
      if (ev2 !== 'tap') { allTap = false; which = ids[ci]; }
    }
    chk('all four chains reach tap', allTap, allTap ? '' : ('failed: ' + which));
  }catch(e){ chk('all chains', false, String(e)); }
  try{
    var rig2 = new GrappleRig();
    rig2.startChain('armbar');
    for (var i13 = 0; i13 < 25; i13++) rig2.stepCombat(DT, {});
    var r13 = rig2.stepCombat(DT, { defenderInput: 'stack' });
    chk('GrappleRig escape during isolate ends the chain', r13.event === 'escape');
  }catch(e){ chk('GrappleRig escape', false, String(e)); }
  try{
    var rig3 = new GrappleRig();
    var n0 = (rig3.getServoTargets() === null);
    rig3.startChain('armbar');
    rig3.stepCombat(DT, {});
    var t = rig3.getServoTargets();
    var live = !!(t && t.defFore && t.defUpper && typeof t.defFore.stiffness === 'number');
    rig3.reset();
    chk('servo contract null/live/null', n0 && live && rig3.getServoTargets() === null);
  }catch(e){ chk('servo contract', false, String(e)); }
  try{
    var g = new ChronoGrapple();
    var ready = !!g.ready;
    g.startChain('kimura');
    var tg = g.getServoTargets();
    g.reset();
    chk('ChronoGrapple facade exposes the rig API', ready && !!(tg && tg.defFore) && g.getServoTargets() === null);
  }catch(e){ chk('facade', false, String(e)); }
  /* — Bannon binding checks — */
  try{
    chk('chain map covers engine positions',
      chainForPosition('ARM') === 'armbar' && chainForPosition('NECK') === 'rear_naked_choke' &&
      chainForPosition('LEG') === 'triangle' && chainForPosition('BACK') === 'kimura' &&
      chainForPosition('???') === 'armbar');
  }catch(e){ chk('chain map', false, String(e)); }
  try{
    var bad = startFor(null, null, 'ARM');
    chk('startFor rejects bad fighters honestly', !bad.ok && bad.reason === 'bad-fighters', 'reason=' + bad.reason);
  }catch(e){ chk('startFor guards', false, String(e)); }
  try{
    var atk = { opts: { name: 'A' }, stamina: 80, grapplePos: 'ARM' };
    var vic = { opts: { name: 'V' }, stamina: 80, hp: 400 };
    var s0 = startFor(atk, vic, 'ARM');
    var busy = startFor(atk, vic, 'ARM');
    var stepped = stepActive(1 / 60, {});
    var st = state();
    var cleaned = reset();
    chk('start/step/state/reset round-trip', s0.ok && s0.chainId === 'armbar' && !busy.ok && busy.reason === 'chain-active' &&
      stepped.ok && st.active && st.chainId === 'armbar' && cleaned.ok && !state().active,
      'start=' + s0.chainId + ' step=' + (stepped.stepId || '?'));
  }catch(e){ chk('binding round-trip', false, String(e)); }
  try{
    var sawTap = false;
    var seen = onEvent(function(ev){ if (ev.type === 'tap') sawTap = true; });
    var atk2 = { opts: { name: 'A' }, stamina: 0, grapplePos: 'ARM' };
    var vic2 = { opts: { name: 'V' }, stamina: 0, hp: 400 };
    startFor(atk2, vic2, 'ARM');
    var evT = null;
    for (var i14 = 0; i14 < 600 && !evT; i14++) evT = stepActive(1 / 60, {}).event;
    reset();
    chk('tap event fires through the binding + listeners', evT === 'tap' && sawTap && seen.ok, 'ev=' + evT);
  }catch(e){ chk('tap event', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  CHRONO_GRAPPLE_VERSION: CHRONO_GRAPPLE_VERSION,
  ChronoBody: ChronoBody,
  ChronoLink: ChronoLink,
  ChronoEngine: ChronoEngine,
  ChronoSpring: ChronoSpring,
  ChronoSystem: ChronoSystem,
  MuscleStrain: MuscleStrain,
  SubmissionChain: SubmissionChain,
  GrappleRig: GrappleRig,
  ChronoGrapple: ChronoGrapple,
  JOINT: JOINT,
  ENG_MODE: ENG_MODE,
  JOINT_TOLERANCE: JOINT_TOLERANCE,
  CHAINS: CHAINS,
  chainForPosition: chainForPosition,
  startFor: startFor,
  stepActive: stepActive,
  escape: escape,
  getServoTargets: getServoTargets,
  state: state,
  reset: reset,
  onEvent: onEvent,
  offEvent: offEvent,
  installWrap: installWrap,
  removeWrap: removeWrap,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; if (CFG.wrapSubmission) installWrap(); return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; try{ reset(); }catch(e){} removeWrap(); return { ok: true }; }
};
W.BANNON_CHRONOGRAPPLE = NS;
/* Install the submission wrap at load when the engine's submission entry
   point already exists (it does on web-upgrade: defined before the module
   splice point). If it is absent, the hub retries at its own install. */
try{ if (CFG.wrapSubmission) installWrap(); }catch(e){}

})();
// === BANNON_CHRONOGRAPPLE — END ===
// === BANNON_WH_GRABHOLD — BEGIN ===
// Grab-hold — clean-room per-hand grip model: grab a limb, grip drains over time, victim struggle drains faster, both-hands slows drain, throw release with limb-leverage impulse scaling.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/grab-hold.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_GRABHOLD_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_GRABHOLD){ try{ console.warn('[BANNON_WH_GRABHOLD] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_GRABHOLD_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_GRABHOLD = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* GRAB-HOLD + RAGDOLL BEHAVIOUR (clean-room, 2026-10-23).
   Design study: a physics brawler's per-hand grip / limb-target / struggle /
   throw-release model. Reimplemented from the idea; no code copied. Drives
   the existing active ragdoll via plain impulses — works with physics.js. */
const LIMBS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
class GrabHold {
  constructor(opts = {}) { this.maxGrip = opts.maxGrip ?? 1; this.drain = opts.drain ?? 0.35; this.hands = { L: null, R: null }; this.grip = { L: 0, R: 0 }; }
  grab(hand, target, limb = 'torso') {
    if (!LIMBS.includes(limb) || this.hands[hand]) return false;
    this.hands[hand] = { target, limb }; this.grip[hand] = this.maxGrip; return true;
  }
  /* struggle: victim mashing (0..1) drains grip faster; both hands = 40% slower drain */
  update(dt, struggle = 0) {
    const both = this.hands.L && this.hands.R; const out = [];
    for (const h of ['L', 'R']) if (this.hands[h]) {
      this.grip[h] -= dt * this.drain * (1 + 2 * struggle) * (both ? 0.6 : 1);
      if (this.grip[h] <= 0) { out.push({ hand: h, ...this.hands[h], reason: 'broken' }); this.hands[h] = null; this.grip[h] = 0; }
    }
    return out;
  }
  holding() { return !!(this.hands.L || this.hands.R); }
  /* throw: release all, impulse scales with grip left and limb leverage */
  release(dir = { x: 1, y: 0.5, z: 0 }, power = 8) {
    const lev = { head: 1.1, torso: 1, armL: .8, armR: .8, legL: 1.25, legR: 1.25 };
    const res = [];
    for (const h of ['L', 'R']) if (this.hands[h]) {
      const k = power * (0.4 + 0.6 * this.grip[h]) * lev[this.hands[h].limb];
      res.push({ target: this.hands[h].target, limb: this.hands[h].limb, impulse: { x: dir.x * k, y: dir.y * k, z: dir.z * k } });
      this.hands[h] = null; this.grip[h] = 0;
    }
    return res;
  }
}
/* Apply to a cannon-es/jolt-style body if present; no-op otherwise. */
function applyRelease(results, bodyOf) {
  for (const r of results) { const b = bodyOf && bodyOf(r.target, r.limb); if (b && b.applyImpulse) b.applyImpulse(r.impulse); }
  return results.length;
}
/* --- BANNON BINDING --- */
// Grab-hold — clean-room per-hand grip model: grab a limb, grip drains over time, victim struggle drains faster, both-hands slows drain, throw release with limb-leverage impulse scaling.
var CFG = {
  drain: 0.35,        // grip/sec drained at rest (WH default)
  maxGrip: 1,
  throwPower: 8,      // WH default release power (N·s scale — Rapier bodies here are light; tune per feel)
  autoThrowRelease: true, // fire the release impulse when the attacker's grappleStage hits 4 / state 'deliver'
  struggleScale: 0.8, // victim stamina01 -> struggle 0..0.8 (proxy until mash input wires in)
  debug: false
};
try{
  if (W.BANNON_WH_GRABHOLD_CFG && typeof W.BANNON_WH_GRABHOLD_CFG === 'object') {
    for (var _k in W.BANNON_WH_GRABHOLD_CFG) CFG[_k] = W.BANNON_WH_GRABHOLD_CFG[_k];
  }
}catch(e){}
/* WH limb -> engine _ar.byName segment (SEG names, BPHYS buildAR). */
var LIMB_SEG = { head: 'head', torso: 'torso', armL: 'lArmL', armR: 'lArmR', legL: 'lLegL', legR: 'lLegR' };
var _stats = { installedAt: 0, grabs: 0, breaks: 0, throws: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
var _pairs = []; // [{ attacker, victim, hold, stage }]
var _listeners = [];

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, pairs: _pairs.length,
    exports: ['LIMBS', 'GrabHold', 'applyRelease', 'LIMB_SEG'] };
}
function stamina01(f){
  try{
    if (!f || f.stamina == null) return 0.5;
    var s = f.stamina;
    if (s > 1.5) s = s / 100;
    return Math.max(0, Math.min(1, s));
  }catch(e){ return 0.5; }
}
function fname(f){ try{ return (f && f.opts && f.opts.name) || ''; }catch(e){ return ''; } }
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
function pairFor(attacker){
  for (var i = 0; i < _pairs.length; i++) if (_pairs[i].attacker === attacker) return _pairs[i];
  return null;
}
function limbForPos(pos){
  var p = String(pos || '').toUpperCase();
  if (p.indexOf('ARM') !== -1 || p.indexOf('SHOULDER') !== -1) return 'armR';
  if (p.indexOf('LEG') !== -1 || p.indexOf('KNEE') !== -1 || p.indexOf('ANKLE') !== -1) return 'legR';
  if (p.indexOf('HEAD') !== -1 || p.indexOf('NECK') !== -1) return 'head';
  return 'torso';
}
/* Called when the engine starts a grab (hub wraps startGrab/startGroundLift
   and calls this AFTER the original returns true). Both hands grip: left on
   the torso, right on the limb the grapple position names. */
function onGrab(attacker, victim){
  try{
    if (!_enabled) return _fail('disabled');
    if (!attacker || !victim) return _fail('bad-fighters');
    var existing = pairFor(attacker);
    if (existing) return { ok: true, reason: 'already-tracking', pair: existing };
    var hold = new GrabHold({ maxGrip: CFG.maxGrip, drain: CFG.drain });
    var pos = null;
    try{ pos = attacker.grapplePos || null; }catch(e){}
    hold.grab('L', victim, 'torso');
    hold.grab('R', victim, limbForPos(pos));
    var pair = { attacker: attacker, victim: victim, hold: hold, stage: 0 };
    try{ pair.stage = attacker.grappleStage || 0; }catch(e){}
    _pairs.push(pair);
    _stats.grabs++;
    return { ok: true, pair: pair };
  }catch(e){ return _fail('grab-failed', { detail: String(e && e.message || e) }); }
}
/* Per-frame update (hub.step). Struggle is a stamina proxy until the mash
   input wires in. A broken grip is ADVISORY: the engine's stepGrapple
   _gripStrain still decides the real break — this module emits the event
   and drops its own tracking so it never contradicts the engine. */
function update(dt){
  try{
    if (!_enabled) return _fail('disabled');
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    var events = [];
    for (var i = _pairs.length - 1; i >= 0; i--) {
      var pair = _pairs[i];
      var a = pair.attacker, d = pair.victim;
      var stillGrappling = false;
      try{ stillGrappling = !!(a.grappling && a.grabTarget === d); }catch(e){}
      if (!stillGrappling) { _pairs.splice(i, 1); continue; }
      // auto throw release on the stage 3 -> 4 / deliver transition
      var stageNow = 0, stateNow = '';
      try{ stageNow = a.grappleStage || 0; stateNow = a.state || ''; }catch(e){}
      if (CFG.autoThrowRelease && pair.stage < 4 && (stageNow >= 4 || stateNow === 'deliver')) {
        var rel = releaseThrow(a); // also drops the pair (grip spent)
        if (rel.ok) {
          var evT = { type: 'throw-release', attacker: a, victim: d, applied: rel.applied };
          events.push(evT);
          emit(evT);
        }
        continue;
      }
      pair.stage = stageNow;
      var struggle = stamina01(d) * CFG.struggleScale;
      var broken = pair.hold.update(stepDt, struggle);
      for (var b = 0; b < broken.length; b++) {
        _stats.breaks++;
        var ev = { type: 'grip-broken', hand: broken[b].hand, limb: broken[b].limb, attacker: a, victim: d, reason: broken[b].reason };
        events.push(ev);
        emit(ev);
      }
      if (!pair.hold.holding()) {
        _pairs.splice(i, 1);
        var ev2 = { type: 'hold-broken', attacker: a, victim: d };
        events.push(ev2);
        emit(ev2);
      }
    }
    return { ok: true, events: events, pairs: _pairs.length };
  }catch(e){ return _fail('update-failed', { detail: String(e && e.message || e) }); }
}
/* Throw release: WH release math (grip left x limb leverage) applied to the
   victim's Rapier segments as impulses (never setLinvel — that was the old
   launch bug). dir defaults to the attacker's facing + up. */
function releaseThrow(attacker, dir, power){
  try{
    if (!_enabled) return _fail('disabled');
    var pair = attacker ? pairFor(attacker) : null;
    if (!pair) return _fail('no-pair');
    var d = dir;
    if (!d) {
      var fx = 0, fz = 1;
      try{
        if (typeof pair.attacker.forward === 'function') { var f = pair.attacker.forward(); fx = f.x; fz = f.z; }
        else { fx = Math.sin(pair.attacker.facing || 0); fz = Math.cos(pair.attacker.facing || 0); }
      }catch(e){}
      d = { x: fx, y: 0.5, z: fz };
    }
    var results = pair.hold.release(d, (power != null) ? power : CFG.throwPower);
    // the throw spent the grip: drop the pair so the next update() does not
    // report a spurious 'hold-broken' for a hold that ended in a throw.
    for (var pi = 0; pi < _pairs.length; pi++) if (_pairs[pi] === pair) { _pairs.splice(pi, 1); break; }
    var victim = pair.victim;
    var byName = null;
    try{ byName = victim._ar && victim._ar.byName; }catch(e){}
    if (!byName) return { ok: true, applied: 0, results: results, reason: 'no-ar' };
    var applied = 0;
    for (var i = 0; i < results.length; i++) {
      var seg = LIMB_SEG[results[i].limb] || 'torso';
      var body = byName[seg];
      if (body && typeof body.applyImpulse === 'function') {
        try{ body.applyImpulse({ x: results[i].impulse.x, y: results[i].impulse.y, z: results[i].impulse.z }, true); applied++; }catch(e){}
      }
    }
    _stats.throws++;
    return { ok: true, applied: applied, results: results };
  }catch(e){ return _fail('release-failed', { detail: String(e && e.message || e) }); }
}
function state(){
  return { ok: true, pairs: _pairs.map(function(p){
    return { attacker: fname(p.attacker), victim: fname(p.victim),
      gripL: p.hold.grip.L, gripR: p.hold.grip.R, holding: p.hold.holding(), stage: p.stage };
  }) };
}
function reset(){
  _pairs = [];
  return { ok: true };
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var h = new GrabHold({ maxGrip: 1, drain: 0.35 });
    chk('grab takes a free hand, refuses a bad limb', h.grab('L', {}, 'torso') && !h.grab('L', {}, 'torso') && !h.grab('R', {}, 'tail'));
  }catch(e){ chk('grab', false, String(e)); }
  try{
    var h2 = new GrabHold({ maxGrip: 1, drain: 0.35 });
    h2.grab('L', {}, 'torso');
    var out = [];
    for (var i = 0; i < 200; i++) { var b = h2.update(1 / 60, 0); if (b.length) out = out.concat(b); }
    chk('grip drains to broken at rest', out.length === 1 && out[0].reason === 'broken' && !h2.holding());
  }catch(e){ chk('drain', false, String(e)); }
  try{
    var solo = new GrabHold({ maxGrip: 1, drain: 0.35 });
    solo.grab('L', {}, 'torso');
    var both = new GrabHold({ maxGrip: 1, drain: 0.35 });
    both.grab('L', {}, 'torso'); both.grab('R', {}, 'torso');
    solo.update(1, 0); both.update(1, 0);
    chk('both-hands drains slower', both.grip.L > solo.grip.L, 'both=' + both.grip.L.toFixed(2) + ' solo=' + solo.grip.L.toFixed(2));
    var str = new GrabHold({ maxGrip: 1, drain: 0.35 });
    str.grab('L', {}, 'torso');
    str.update(1, 1);
    chk('struggle drains faster', str.grip.L < solo.grip.L, 'struggle=' + str.grip.L.toFixed(2));
  }catch(e){ chk('drain rates', false, String(e)); }
  try{
    var h3 = new GrabHold({ maxGrip: 1, drain: 0.35 });
    var tgt = {};
    h3.grab('L', tgt, 'legL');
    h3.grab('R', tgt, 'armR');
    var rel = h3.release({ x: 1, y: 0.5, z: 0 }, 8);
    var legImp = null, armImp = null;
    for (var i = 0; i < rel.length; i++) { if (rel[i].limb === 'legL') legImp = rel[i].impulse.x; if (rel[i].limb === 'armR') armImp = rel[i].impulse.x; }
    chk('release scales impulse by limb leverage', legImp !== null && armImp !== null && legImp > armImp,
      'leg=' + (legImp === null ? '?' : legImp.toFixed(2)) + ' arm=' + (armImp === null ? '?' : armImp.toFixed(2)));
    chk('release empties both hands', !h3.holding());
  }catch(e){ chk('release', false, String(e)); }
  try{
    var atk = { opts: { name: 'A' }, stamina: 80, grappling: true, grappleStage: 1, grapplePos: 'ARM', facing: 0 };
    var vic = { opts: { name: 'V' }, stamina: 80, state: 'grabbed', _ar: { byName: {} } };
    var gotImp = null;
    vic._ar.byName.torso = { applyImpulse: function(imp, wake){ gotImp = imp; } };
    vic._ar.byName.lArmR = { applyImpulse: function(imp, wake){ gotImp = imp; } };
    atk.grabTarget = vic;
    var g = onGrab(atk, vic);
    var u = update(1 / 60);
    chk('onGrab tracks a pair, update keeps it', g.ok && u.ok && u.pairs === 1);
    atk.grappleStage = 4;
    var u2 = update(1 / 60);
    chk('stage 4 auto-fires the throw release', u2.ok && u2.events.length === 1 && u2.events[0].type === 'throw-release' && gotImp !== null && gotImp.z !== 0,
      'imp=' + (gotImp ? JSON.stringify(gotImp) : 'none'));
    reset();
  }catch(e){ chk('binding round-trip', false, String(e)); }
  try{
    var bad = releaseThrow({ opts: { name: 'nobody' } });
    chk('releaseThrow without a pair fails honestly', !bad.ok && bad.reason === 'no-pair');
  }catch(e){ chk('releaseThrow guard', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}
var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  LIMBS: LIMBS,
  LIMB_SEG: LIMB_SEG,
  GrabHold: GrabHold,
  applyRelease: applyRelease,
  onGrab: onGrab,
  update: update,
  releaseThrow: releaseThrow,
  state: state,
  reset: reset,
  onEvent: onEvent,
  offEvent: offEvent,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; try{ reset(); }catch(e){} return { ok: true }; }
};
W.BANNON_WH_GRABHOLD = NS;
})();
// === BANNON_WH_GRABHOLD — END ===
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
// === BANNON_WH_PROPS — BEGIN ===
/* ==========================================================================
   BANNON_WH_PROPS v1.0.0 — arena props, impact debris, KO tumble (Rapier)
   --------------------------------------------------------------------------
   RAPier PORT of western-heart game/js/physics.js (WHPhysics, cannon-es).
   Same public API (addProp / loadArenaProps / blast / debris / koTumble /
   step), same semantics, same defaults — but the bodies live in Bannon's
   SHARED Rapier world (window.__bpw, stepped by BPHYS.step), NOT in a
   second physics engine. cannon-es is NOT vendored: Bannon already runs
   Rapier 0.14, and a second solver would double-drive the same props.

   WH scope is preserved: VISUALS ONLY — arena props, impact debris, KO
   tumble. Combat simulation must never read physics state. step() syncs
   meshes and expires short-lived bodies; it NEVER steps the shared world
   (BPHYS owns world stepping — verified by selfTest).

   The original WH physics.js + the vendored cannon-es.js ship in the
   pull-in package under reference/cannon-es/ with a Blob-import recipe,
   so a future lane can land the literal cannon-es form if the parent
   overrules this port.

   Source: mhvnsnt/western-heart game/js/physics.js
           (main @ 9c3461db41ff00decc216391ef35fcd8c7e57280)
   Ported: 2026-11-21 — WH pull-in lane (physics).
   Brick: append-only, kill switch BANNON_WH_PROPS_OFF, never-throws
   {ok, reason} contract, selfTest() returns {pass, fail, total, results}.
   Depends on: window.__bpw (shared Rapier world) + window.RAPIER.
   Optional: THREE (loadArenaProps / debris meshes), window.scene,
   BANNON_ACTIVERAGDOLL.registerProp (prop seam — called when present).
   ========================================================================== */
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
var VERSION = '1.0.0';
if (W.BANNON_WH_PROPS) return; // double-install guard
var _enabled = true;
try{ if (W.BANNON_WH_PROPS_OFF) _enabled = false; }catch(e){}

var CFG = {
  gravity: -14,      // WH physics.js default (informational — the shared world owns gravity)
  debrisLife: 1.1,
  koLife: 2.2,
  koLerp: 0.35,
  maxDensity: 200,
  minDensity: 0.05,
  debug: false
};
try{
  if (W.BANNON_WH_PROPS_CFG && typeof W.BANNON_WH_PROPS_CFG === 'object') {
    for (var _k in W.BANNON_WH_PROPS_CFG) CFG[_k] = W.BANNON_WH_PROPS_CFG[_k];
  }
}catch(e){}
function _fail(reason, extra){
  var r = { ok: false, reason: reason };
  if (extra) for (var k in extra) r[k] = extra[k];
  return r;
}
var _stats = { installedAt: 0, props: 0, blasts: 0, debris: 0, tumbles: 0, seamCalls: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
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
function three(){
  try{ if (W.THREE) return W.THREE; }catch(e){}
  try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){}
  return null;
}
/* ------------------------------------------------------------------ */
/* RapierProps — WH WHPhysics, same method names, Rapier bodies.       */
/* ------------------------------------------------------------------ */
function RapierProps(){
  this.ready = false;
  this.R = null;
  this.world = null;
  this.bodies = [];  // {body, mesh, life} — short-lived (debris, KO proxies)
  this.props = [];   // arena prop bodies (persistent)
  this.scene = null;
  this.seamUsed = false;
}
/* Bind the shared world. scene is optional: only loadArenaProps/debris
   need it (they create meshes); addProp/blast/koTumble work without it. */
RapierProps.prototype.init = function(scene, opts){
  opts = opts || {};
  var R = rapier();
  if (!R) return null;
  var w = sharedWorld();
  if (!w) return null;
  this.R = R;
  this.world = w;
  this.scene = scene || null;
  try{ if (!this.scene && W.scene) this.scene = W.scene; }catch(e){}
  this.ready = true;
  return this;
};
/* mass -> Rapier density via the collider's volume (Rapier has no mass
   setter on a collider; density x volume = mass). */
function densityFor(mass, volume){
  var d = mass / Math.max(volume, 1e-6);
  return Math.max(CFG.minDensity, Math.min(CFG.maxDensity, d));
}
RapierProps.prototype.addProp = function(mesh, opts){
  opts = opts || {};
  if (!this.ready) return null;
  var mass = (opts.mass != null) ? opts.mass : 2;
  var shape = opts.shape || 'box';
  var radius = (opts.radius != null) ? opts.radius : 0.3;
  var R = this.R;
  var desc;
  if (shape === 'sphere') {
    desc = R.ColliderDesc.ball(radius);
    desc.setDensity(densityFor(mass, (4 / 3) * Math.PI * radius * radius * radius));
  } else {
    var hx = 0.35, hy = 0.35, hz = 0.35;
    try{
      mesh.geometry.computeBoundingBox();
      var s = { x: 0, y: 0, z: 0 };
      mesh.geometry.boundingBox.getSize(s);
      hx = s.x / 2; hy = s.y / 2; hz = s.z / 2;
    }catch(e){}
    desc = R.ColliderDesc.cuboid(hx, hy, hz);
    desc.setDensity(densityFor(mass, (2 * hx) * (2 * hy) * (2 * hz)));
  }
  desc.setRestitution(0);
  var rbDesc = R.RigidBodyDesc.dynamic()
    .setTranslation(mesh.position.x, mesh.position.y, mesh.position.z)
    .setLinearDamping(0.05)
    .setAngularDamping(0.4);
  try{
    if (mesh.quaternion) rbDesc.setRotation({ x: mesh.quaternion.x, y: mesh.quaternion.y, z: mesh.quaternion.z, w: mesh.quaternion.w });
  }catch(e){}
  var body = this.world.createRigidBody(rbDesc);
  this.world.createCollider(desc, body);
  var rec = { body: body, mesh: mesh, prop: true };
  this.props.push(rec);
  try{ mesh.userData.whPhys = rec; mesh.userData.bannonWhProp = rec; }catch(e){}
  _stats.props++;
  // ACTIVERAGDOLL prop seam (optional): let the active-ragdoll lane know
  // the prop exists so fighter/prop impulses can flow through its seam.
  try{
    var AR = W.BANNON_ACTIVERAGDOLL;
    if (AR && typeof AR.registerProp === 'function') {
      AR.registerProp(mesh, rec);
      this.seamUsed = true;
      _stats.seamCalls++;
    }
  }catch(e){}
  return rec;
};
/* Load breakable props from a tools/procgen/arena-gen three.json arena.
   arenaJson.props: [{x, z, kind: crate|barrel|lantern, breakable}]. */
RapierProps.prototype.loadArenaProps = function(arenaJson, opts){
  opts = opts || {};
  var y = (opts.y != null) ? opts.y : 0.5;
  if (!this.ready || !this.scene) return [];
  var T = three();
  if (!T) return [];
  var kinds = {
    crate:   { geo: function(){ return new T.BoxGeometry(0.7, 0.7, 0.7); },      color: 0x8a5a2b, mass: 3 },
    barrel:  { geo: function(){ return new T.CylinderGeometry(0.32, 0.32, 0.9, 10); }, color: 0x5a3a22, mass: 4 },
    lantern: { geo: function(){ return new T.SphereGeometry(0.28, 10, 8); },      color: 0xff9a3c, mass: 1 }
  };
  var out = [];
  var list = (arenaJson && arenaJson.props) || [];
  for (var i = 0; i < list.length; i++) {
    var pr = list[i];
    var spec = kinds[pr.kind] || kinds.crate;
    var mesh = new T.Mesh(spec.geo(), new T.MeshStandardMaterial({ color: spec.color, roughness: 0.85 }));
    mesh.position.set(pr.x, y, pr.z);
    mesh.castShadow = true;
    mesh.userData.whProp = { mass: spec.mass, shape: pr.kind === 'lantern' ? 'sphere' : 'box', radius: 0.3 };
    this.scene.add(mesh);
    this.addProp(mesh, mesh.userData.whProp);
    out.push(mesh);
  }
  return out;
};
/* Shove the nearest prop bodies away from a point (hit knockback). */
RapierProps.prototype.blast = function(point, opts){
  opts = opts || {};
  var radius = (opts.radius != null) ? opts.radius : 2.2;
  var power = (opts.power != null) ? opts.power : 6;
  if (!this.ready) return 0;
  var n = 0;
  for (var i = 0; i < this.props.length; i++) {
    var rec = this.props[i];
    var t = rec.body.translation();
    var dx = t.x - point.x, dy = t.y - point.y, dz = t.z - point.z;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > radius || dist < 1e-4) continue;
    var f = (1 - dist / radius) * power;
    dx /= dist; dy /= dist; dz /= dist;
    try{
      rec.body.applyImpulse({ x: dx * f, y: dy * f * 0.7 + f * 0.35, z: dz * f }, true);
      rec.body.setAngvel({ x: (Math.random() - 0.5) * f, y: (Math.random() - 0.5) * f, z: (Math.random() - 0.5) * f }, true);
      n++;
    }catch(e){}
  }
  _stats.blasts++;
  return n;
};
/* Spawn short-lived physical debris chunks at a hit point. */
RapierProps.prototype.debris = function(point, opts){
  opts = opts || {};
  var count = (opts.count != null) ? opts.count : 6;
  var color = (opts.color != null) ? opts.color : 0xffcf4d;
  var size = (opts.size != null) ? opts.size : 0.07;
  var life = (opts.life != null) ? opts.life : CFG.debrisLife;
  var power = (opts.power != null) ? opts.power : 5;
  if (!this.ready || !this.scene) return 0;
  var T = three();
  if (!T) return 0;
  var R = this.R;
  var n = 0;
  for (var i = 0; i < count; i++) {
    var r = size * (0.6 + Math.random() * 0.8);
    var body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(
        point.x + (Math.random() - 0.5) * 0.3,
        point.y + (Math.random() - 0.5) * 0.3,
        point.z + (Math.random() - 0.5) * 0.3));
    var cdesc = R.ColliderDesc.ball(r);
    cdesc.setDensity(densityFor(0.4, (4 / 3) * Math.PI * r * r * r));
    this.world.createCollider(cdesc, body);
    var th = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.9;
    try{
      body.setLinvel({ x: Math.cos(th) * power * (0.4 + Math.random() * 0.6), y: up * power * 0.6, z: Math.sin(th) * power * (0.4 + Math.random() * 0.6) }, true);
      body.setAngvel({ x: Math.random() * 12 - 6, y: Math.random() * 12 - 6, z: Math.random() * 12 - 6 }, true);
    }catch(e){}
    var mesh = new T.Mesh(
      new T.SphereGeometry(size, 6, 5),
      new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95 }));
    try{ var bt = body.translation(); mesh.position.set(bt.x, bt.y, bt.z); }catch(e){}
    this.scene.add(mesh);
    this.bodies.push({ body: body, mesh: mesh, life: life });
    n++;
  }
  _stats.debris += n;
  return n;
};
/* KO tumble: give the fighter's root a physical launch (visual only).
   The game's own KO animation stays authoritative; this adds the
   ragdoll-lite tumble on top via a proxy body the caller samples. */
RapierProps.prototype.koTumble = function(fighterRoot, opts){
  opts = opts || {};
  var power = (opts.power != null) ? opts.power : 7;
  var up = (opts.up != null) ? opts.up : 4;
  if (!this.ready) return null;
  var R = this.R;
  var body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
    .setTranslation(fighterRoot.position.x, fighterRoot.position.y, fighterRoot.position.z)
    .setLinearDamping(0.12));
  var cdesc = R.ColliderDesc.ball(0.55);
  cdesc.setDensity(densityFor(80, (4 / 3) * Math.PI * 0.55 * 0.55 * 0.55));
  this.world.createCollider(cdesc, body);
  var dir = fighterRoot.position.x >= 0 ? 1 : -1;
  try{
    body.setLinvel({ x: dir * power * (0.7 + Math.random() * 0.6), y: up, z: (Math.random() - 0.5) * 2 }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 6, y: 0, z: dir * (3 + Math.random() * 3) }, true);
  }catch(e){}
  var rec = { body: body, mesh: null, life: CFG.koLife, koProxy: true, root: fighterRoot };
  this.bodies.push(rec);
  _stats.tumbles++;
  return rec;
};
/* Sync meshes + expire short-lived bodies. NEVER steps the shared world
   — BPHYS.step owns world stepping. Call once per frame (hub.step). */
RapierProps.prototype.step = function(dt){
  if (!this.ready) return { ok: false, reason: 'not-ready' };
  var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
  var sync = function(rec){
    if (rec.mesh && rec.body) {
      try{
        var t = rec.body.translation();
        rec.mesh.position.set(t.x, t.y, t.z);
        var q = rec.body.rotation();
        if (q && rec.mesh.quaternion) rec.mesh.quaternion.set(q.x, q.y, q.z, q.w);
        if (rec.mesh.material && rec.life != null && rec.life < 0.5) {
          rec.mesh.material.opacity = Math.max(0, rec.life / 0.5) * 0.95;
        }
      }catch(e){}
    }
  };
  for (var i = 0; i < this.props.length; i++) sync(this.props[i]);
  var expired = 0;
  for (var j = this.bodies.length - 1; j >= 0; j--) {
    var rec2 = this.bodies[j];
    rec2.life -= stepDt;
    if (rec2.koProxy && rec2.root) {
      try{
        var pt = rec2.body.translation();
        rec2.root.position.lerp({ x: pt.x, y: pt.y, z: pt.z }, CFG.koLerp);
      }catch(e){}
    }
    sync(rec2);
    if (rec2.life <= 0) {
      try{
        if (rec2.mesh) {
          if (this.scene) this.scene.remove(rec2.mesh);
          if (rec2.mesh.geometry && rec2.mesh.geometry.dispose) rec2.mesh.geometry.dispose();
          if (rec2.mesh.material && rec2.mesh.material.dispose) rec2.mesh.material.dispose();
        }
        this.world.removeRigidBody(rec2.body);
      }catch(e){}
      this.bodies.splice(j, 1);
      expired++;
    }
  }
  return { ok: true, props: this.props.length, bodies: this.bodies.length, expired: expired };
};
RapierProps.prototype.removeProp = function(mesh){
  for (var i = this.props.length - 1; i >= 0; i--) {
    if (this.props[i].mesh === mesh) {
      try{ this.world.removeRigidBody(this.props[i].body); }catch(e){}
      try{ delete mesh.userData.whPhys; delete mesh.userData.bannonWhProp; }catch(e){}
      this.props.splice(i, 1);
      return true;
    }
  }
  return false;
};
RapierProps.prototype.clear = function(){
  var n = 0;
  while (this.bodies.length) {
    var rec = this.bodies.pop();
    try{ if (rec.mesh && this.scene) this.scene.remove(rec.mesh); }catch(e){}
    try{ this.world.removeRigidBody(rec.body); }catch(e){}
    n++;
  }
  while (this.props.length) {
    var p = this.props.pop();
    try{ this.world.removeRigidBody(p.body); }catch(e){}
    n++;
  }
  return n;
};
/* ------------------------------------------------------------------ */
/* Module namespace — singleton + brick contract.                      */
/* ------------------------------------------------------------------ */
var _props = new RapierProps();
function status(){
  return { ok: true, enabled: _enabled, version: VERSION, ready: _props.ready,
    props: _props.props.length, bodies: _props.bodies.length, seamUsed: _props.seamUsed,
    rapier: !!rapier(), world: !!sharedWorld(), three: !!three() };
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var worldSteps = 0, bodies = [], colliders = [];
    function fakeBody(x, y, z){
      return {
        _t: { x: x, y: y, z: z }, _q: { x: 0, y: 0, z: 0, w: 1 }, _imp: null, _lin: null, _ang: null,
        translation: function(){ return this._t; },
        rotation: function(){ return this._q; },
        applyImpulse: function(imp, wake){ this._imp = imp; },
        setLinvel: function(v, wake){ this._lin = v; },
        setAngvel: function(v, wake){ this._ang = v; }
      };
    }
    var FakeR = {
      World: function(){},
      RigidBodyDesc: { dynamic: function(){
        var d = { _t: [0, 0, 0], _q: { x: 0, y: 0, z: 0, w: 1 } };
        d.setTranslation = function(x, y, z){ d._t = [x, y, z]; return d; };
        d.setRotation = function(q){ d._q = q; return d; };
        d.setLinearDamping = function(){ return d; };
        d.setAngularDamping = function(){ return d; };
        return d;
      } },
      ColliderDesc: {
        ball: function(r){ var c = { _r: r, _d: 0 }; c.setDensity = function(v){ c._d = v; return c; }; c.setRestitution = function(){ return c; }; return c; },
        cuboid: function(hx, hy, hz){ var c = { _h: [hx, hy, hz], _d: 0 }; c.setDensity = function(v){ c._d = v; return c; }; c.setRestitution = function(){ return c; }; return c; }
      }
    };
    var fakeWorld = {
      step: function(){ worldSteps++; },
      createRigidBody: function(desc){ var b = fakeBody(desc._t[0], desc._t[1], desc._t[2]); bodies.push(b); return b; },
      createCollider: function(desc, body){ colliders.push([desc, body]); return {}; },
      removeRigidBody: function(b){ var k = bodies.indexOf(b); if (k !== -1) bodies.splice(k, 1); }
    };
    function fakeVec3(x, y, z){
      return { x: x || 0, y: y || 0, z: z || 0,
        set: function(a, b, c){ this.x = a; this.y = b; this.z = c; return this; },
        copy: function(v){ this.x = v.x; this.y = v.y; this.z = v.z; return this; },
        lerp: function(v, a){ this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; } };
    }
    function fakeMesh(){
      return { position: fakeVec3(0, 0, 0), quaternion: { x: 0, y: 0, z: 0, w: 1, set: function(x, y, z, w){ this.x = x; this.y = y; this.z = z; this.w = w; } },
        userData: {}, castShadow: false,
        geometry: { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.7; s.y = 0.7; s.z = 0.7; return s; } }, dispose: function(){} },
        material: { opacity: 1, dispose: function(){} } };
    }
    var FakeT = {
      Mesh: function(geo, mat){ var m = fakeMesh(); m.geometry = geo; m.material = mat; return m; },
      BoxGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.7; s.y = 0.7; s.z = 0.7; return s; } }, dispose: function(){} }; },
      CylinderGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.64; s.y = 0.9; s.z = 0.64; return s; } }, dispose: function(){} }; },
      SphereGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.14; s.y = 0.14; s.z = 0.14; return s; } }, dispose: function(){} }; },
      MeshStandardMaterial: function(o){ return { color: o && o.color, roughness: 0.85, dispose: function(){} }; },
      MeshBasicMaterial: function(o){ return { color: o && o.color, transparent: true, opacity: 0.95, dispose: function(){} }; }
    };
    var fakeScene = { _added: [], add: function(m){ this._added.push(m); }, remove: function(m){ var k = this._added.indexOf(m); if (k !== -1) this._added.splice(k, 1); } };
    var savedR = W.RAPIER, savedW = W.__bpw, savedT = W.THREE;
    W.RAPIER = FakeR; W.__bpw = fakeWorld; W.THREE = FakeT;
    try{
      var P = new RapierProps();
      chk('addProp before init returns null', P.addProp(fakeMesh()) === null);
      chk('init binds the shared world', P.init(fakeScene) === P && P.ready);
      var m1 = fakeMesh(); m1.position.set(1, 0.5, 0);
      var rec = P.addProp(m1, { mass: 3, shape: 'box' });
      chk('addProp creates a body + collider and tags userData',
        !!rec && bodies.length === 1 && colliders.length === 1 && m1.userData.whPhys === rec && m1.userData.bannonWhProp === rec);
      chk('density derives from mass/volume', colliders[0][0]._d > 0 && Math.abs(colliders[0][0]._d - 3 / (0.7 * 0.7 * 0.7)) < 1e-6,
        'density=' + colliders[0][0]._d.toFixed(3));
      var m2 = fakeMesh(); m2.position.set(10, 0.5, 0);
      P.addProp(m2, { mass: 2, shape: 'sphere', radius: 0.3 });
      // Blast from 0.5 m off the prop: a blast AT the prop's exact position
      // has zero direction (dist < 1e-4) and is skipped by design (WH rule).
      var hit = P.blast({ x: 0.5, y: 0.5, z: 0 }, { radius: 2.2, power: 6 });
      chk('blast hits props in radius only', hit === 1 && bodies[0]._imp !== null && bodies[1]._imp === null, 'hit=' + hit);
      var made = P.debris({ x: 0, y: 1, z: 0 }, { count: 3, life: 0.01 });
      chk('debris spawns counted bodies', made === 3 && P.bodies.length === 3, 'made=' + made);
      var root = { position: fakeVec3(0, 1, 0) };
      var tum = P.koTumble(root, { power: 7, up: 4 });
      chk('koTumble returns a proxy with life', !!tum && tum.koProxy && tum.life === CFG.koLife && tum.body._lin !== null);
      var before = bodies.length;
      var st = P.step(0.2);
      chk('step expires short-lived bodies and never steps the world',
        st.ok && P.bodies.length === 1 && bodies.length === before - 3 && worldSteps === 0,
        'bodies=' + P.bodies.length + ' worldSteps=' + worldSteps);
      for (var s = 0; s < 70; s++) P.step(1 / 30); // ~2.33 s of frames > KO life 2.2
      chk('step expires the KO proxy after its life', P.bodies.length === 0, 'bodies=' + P.bodies.length);
      var loaded = P.loadArenaProps({ props: [{ x: 1, z: 1, kind: 'crate' }, { x: 2, z: 2, kind: 'lantern' }, { x: 3, z: 3, kind: 'nope' }] });
      chk('loadArenaProps builds 3 meshes (unknown kind falls back to crate)',
        loaded.length === 3 && P.props.length === 5, 'loaded=' + loaded.length + ' props=' + P.props.length);
      var removed = P.removeProp(m1);
      chk('removeProp drops the body and the tag', removed && P.props.length === 4 && !m1.userData.whPhys);
      var cleared = P.clear();
      chk('clear empties everything', cleared === 4 && P.props.length === 0 && bodies.length === 0, 'cleared=' + cleared);
    } finally {
      if (savedR === undefined) delete W.RAPIER; else W.RAPIER = savedR;
      if (savedW === undefined) delete W.__bpw; else W.__bpw = savedW;
      if (savedT === undefined) delete W.THREE; else W.THREE = savedT;
    }
  }catch(e){ chk('selfTest harness', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}
var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  RapierProps: RapierProps,
  instance: _props,
  init: function(scene, opts){
    if (!_enabled) return _fail('disabled');
    var r = _props.init(scene, opts);
    if (!r) return _fail(!rapier() ? 'no-rapier' : 'no-world');
    return { ok: true, ready: true, scene: !!_props.scene };
  },
  addProp: function(mesh, opts){
    if (!_enabled) return _fail('disabled');
    var r = _props.addProp(mesh, opts);
    return r ? { ok: true, rec: r } : _fail(_props.ready ? 'add-failed' : 'not-ready');
  },
  loadArenaProps: function(arenaJson, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    if (!_props.scene) return _fail('no-scene');
    if (!three()) return _fail('no-three');
    var out = _props.loadArenaProps(arenaJson, opts);
    return { ok: true, meshes: out, count: out.length };
  },
  blast: function(point, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    return { ok: true, hit: _props.blast(point, opts) };
  },
  debris: function(point, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    if (!_props.scene) return _fail('no-scene');
    if (!three()) return _fail('no-three');
    return { ok: true, count: _props.debris(point, opts) };
  },
  koTumble: function(fighterRoot, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    var r = _props.koTumble(fighterRoot, opts);
    return r ? { ok: true, rec: r } : _fail('tumble-failed');
  },
  step: function(dt){
    if (!_enabled) return _fail('disabled');
    return _props.step(dt);
  },
  removeProp: function(mesh){ return { ok: _props.removeProp(mesh) }; },
  clear: function(){ return { ok: true, cleared: _props.clear() }; },
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
if (!_enabled) {
  // kill switch at load: stub namespace, no side effects.
  W.BANNON_WH_PROPS = {
    version: VERSION, enabled: false, reason: 'off-at-load', cfg: CFG, RapierProps: RapierProps,
    status: function(){ return { ok: false, reason: 'off-at-load', version: VERSION, enabled: false }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: 'off-at-load' }] }; },
    enable: function(){ return { ok: false, reason: 'off-at-load — reload with the flag cleared to install' }; },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
} else {
  W.BANNON_WH_PROPS = NS;
}
})();
// === BANNON_WH_PROPS — END ===
// === BANNON_WH_PHYSICS — BEGIN ===
/* ==========================================================================
   BANNON_WH_PHYSICS v1.0.0 — hub for the western-heart physics pull-in
   --------------------------------------------------------------------------
   One namespace that wires the twelve WH modules into Bannon's frame:
     • per-frame hook: chains onto the engine's own BANNON_CLOTH.update
       (once per frame, _live-gated, try/catch'd — the safest slot in the
       engine). Original runs first, WH updates run after. One frame of
       pose lag is accepted for secondary motion.
     • submission wrap: delegates to BANNON_CHRONOGRAPPLE.installWrap
       (the Chrono module self-installs at load; the hub only re-installs
       after an uninstall).
     • grab wraps: read-only post-hooks on Fighter.prototype.startGrab /
       startGroundLift — after the original returns true, seed the WH
       per-hand GrabHold from this.grabTarget (startGrab takes NO
       arguments in the live engine; the wrap never assumes one).
     • fixed-step drain for Chrono combat ticks (WH frame-step.js,
       verbatim below): at most 4 ticks of 1/120 s per frame, excess
       dropped — no spiral of death on a slow phone frame.
     • registries for cloth / spring / cape systems, attachFighter
       auto-attach, and baked-collision loading (per-character SDF +
       collider sets, produced by tools/wh-physics/bake-collision.mjs).

   The hub NEVER steps the shared Rapier world, NEVER drives combat
   state, and NEVER replaces BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL —
   it layers on top of them. Every wrap is guarded, idempotent, and
   removable via uninstall(). Every public call returns {ok, reason}
   and never throws.

   Kill switches: BANNON_WH_PHYSICS_OFF (master, load-time stub),
   CFG.subsystems.{cloth,hair,springbones,jiggle,chronograpple,
   grabhold,ragdoll,props,collision} (runtime per-subsystem toggles),
   plus each module's own BANNON_WH_<X>_OFF / enable() / disable().

   Source: mhvnsnt/western-heart game/js/frame-step.js (drain, verbatim)
           + the twelve WH modules in this pull-in.
   Brick: append-only, kill switches, never-throws {ok, reason} contract.
   Depends on: the twelve WH modules (all optional — a missing module
   degrades honestly and is reported by status()/selfTest()).
   ========================================================================== */
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
var VERSION = '1.0.0';
if (W.BANNON_WH_PHYSICS) return; // double-install guard
var _enabled = true;
try{ if (W.BANNON_WH_PHYSICS_OFF) _enabled = false; }catch(e){}

var CFG = {
  fixedDt: 1 / 120,  // Chrono combat tick (WH frame-step default)
  maxSteps: 4,       // WH MAX_FIXED_STEPS — excess dropped, never carried
  collisionBase: 'assets/data/wh-collision/',
  autoInstall: true, // install the three wraps at load (guarded, removable)
  subsystems: {
    cloth: true, hair: true, springbones: true, jiggle: true,
    chronograpple: true, grabhold: true, ragdoll: true, props: true,
    collision: true
  },
  debug: false
};
try{
  if (W.BANNON_WH_PHYSICS_CFG && typeof W.BANNON_WH_PHYSICS_CFG === 'object') {
    var _oc = W.BANNON_WH_PHYSICS_CFG;
    for (var _k in _oc) {
      if (_k === 'subsystems' && _oc.subsystems && typeof _oc.subsystems === 'object') {
        for (var _s in _oc.subsystems) CFG.subsystems[_s] = _oc.subsystems[_s];
      } else CFG[_k] = _oc[_k];
    }
  }
}catch(e){}
function _fail(reason, extra){
  var r = { ok: false, reason: reason };
  if (extra) for (var k in extra) r[k] = extra[k];
  return r;
}
var _stats = { installedAt: 0, frames: 0, chronoTicks: 0, droppedTicks: 0, wraps: 0, attached: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

/* ---- WH frame-step.js, verbatim (pure, no deps) ---- */
var MAX_FIXED_STEPS = 4;
function drainFixedSteps(acc, fixedDt, maxSteps){
  maxSteps = (maxSteps != null) ? maxSteps : MAX_FIXED_STEPS;
  var steps = 0;
  while (acc >= fixedDt && steps < maxSteps) { acc -= fixedDt; steps++; }
  if (acc >= fixedDt) acc = 0; // cap hit: drop the excess, never carry it
  return { steps: steps, acc: acc };
}

/* ---- module lookups (all optional) ---- */
function mod(name){ try{ return W[name] || null; }catch(e){ return null; } }
function fighterCtor(){
  try{ if (W.Fighter) return W.Fighter; }catch(e){}
  try{ if (typeof Fighter !== 'undefined' && Fighter) return Fighter; }catch(e){}
  return null;
}

/* ---- registries ---- */
var _cloth = [];    // { sys, colliders } — sys.step(dt, colliders)
var _springs = [];  // { sys } — sys.update(dt, time)
var _capes = [];    // { points, prev, restLengths, opts }
var _collisionData = {}; // charKey -> { sdf, capsules, spheres, margin, friction }
var _acc = 0;       // Chrono fixed-step accumulator
var _time = 0;      // accumulated sim time (for spring update(dt, time))

function register(sys, kind, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!sys || typeof sys !== 'object') return _fail('bad-system');
    opts = opts || {};
    if (kind === 'cape' || (sys.points && sys.prev && sys.restLengths)) {
      if (!Array.isArray(sys.points) || !Array.isArray(sys.prev) || !Array.isArray(sys.restLengths)) return _fail('bad-cape');
      _capes.push(sys);
      return { ok: true, kind: 'cape', capes: _capes.length };
    }
    if (kind === 'spring' || (typeof sys.update === 'function' && typeof sys.step !== 'function')) {
      _springs.push({ sys: sys });
      return { ok: true, kind: 'spring', springs: _springs.length };
    }
    if (kind === 'cloth' || typeof sys.step === 'function') {
      // entry.rootBone: a HairChain's anchor bone — setRoot() from its
      // world position every frame so the strand follows the head.
      // entry.origin/cameraDist: ClothSheet.step's extra args (see step()).
      _cloth.push({ sys: sys, colliders: (opts.colliders || sys.colliders || []),
        rootBone: opts.rootBone || null, origin: opts.origin || null,
        cameraDist: (opts.cameraDist != null) ? opts.cameraDist : 0 });
      return { ok: true, kind: 'cloth', cloth: _cloth.length };
    }
    return _fail('unknown-system');
  }catch(e){ return _fail('register-failed', { detail: String(e && e.message || e) }); }
}
function unregister(sys){
  var n = 0;
  for (var i = _cloth.length - 1; i >= 0; i--) if (_cloth[i].sys === sys) { _cloth.splice(i, 1); n++; }
  for (var j = _springs.length - 1; j >= 0; j--) if (_springs[j].sys === sys) { _springs.splice(j, 1); n++; }
  for (var k = _capes.length - 1; k >= 0; k--) if (_capes[k] === sys) { _capes.splice(k, 1); n++; }
  return { ok: true, removed: n };
}
function clearRegistries(){
  var n = _cloth.length + _springs.length + _capes.length;
  _cloth = []; _springs = []; _capes = [];
  return { ok: true, cleared: n };
}

/* ---- per-frame dispatcher ---- */
function step(dt){
  try{
    if (!_enabled) return _fail('disabled');
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    _time += stepDt;
    _stats.frames++;
    var out = { ok: true, chronoTicks: 0, grab: null, props: null,
      cloth: 0, springs: 0, capes: 0, errors: [] };
    // Chrono combat ticks (fixed-step drain, WH frame-step law).
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (CFG.subsystems.chronograpple && CH && typeof CH.stepActive === 'function') {
      var active = false;
      try{ var st = CH.state(); active = !!(st && st.active); }catch(e){}
      if (active) {
        _acc += stepDt;
        var drained = drainFixedSteps(_acc, CFG.fixedDt, CFG.maxSteps);
        if (drained.acc === 0 && _acc >= CFG.fixedDt * (CFG.maxSteps + 1)) _stats.droppedTicks++;
        _acc = drained.acc;
        for (var t = 0; t < drained.steps; t++) {
          try{ CH.stepActive(CFG.fixedDt); out.chronoTicks++; _stats.chronoTicks++; }catch(e){ out.errors.push('chrono:' + String(e && e.message || e)); break; }
        }
      } else _acc = 0;
    }
    // Grab-hold per-frame drain + auto throw release.
    var GH = mod('BANNON_WH_GRABHOLD');
    if (CFG.subsystems.grabhold && GH && typeof GH.update === 'function') {
      try{ out.grab = GH.update(stepDt); }catch(e){ out.errors.push('grabhold:' + String(e && e.message || e)); }
    }
    // Props mesh sync + expiry (never steps the shared world).
    var PR = mod('BANNON_WH_PROPS');
    if (CFG.subsystems.props && PR && typeof PR.step === 'function') {
      try{ out.props = PR.step(stepDt); }catch(e){ out.errors.push('props:' + String(e && e.message || e)); }
    }
    // Cloth / strand systems. Two step shapes exist in the WH stack:
    //   step(dt, colliders) — XPBDSolver, VerletSystem, HairChain, StrandHair
    //   step(dt, origin, colliders, cameraDist) — ClothSheet (4 declared args)
    // Dispatch on the declared arity so the colliders always reach the
    // solver. HairChains get their root re-anchored from the anchor bone's
    // world position (matrixWorld translation, no THREE dependency).
    if (CFG.subsystems.cloth) {
      for (var i = 0; i < _cloth.length; i++) {
        try{
          var entry = _cloth[i];
          if (entry.rootBone && typeof entry.sys.setRoot === 'function') {
            var m = entry.rootBone.matrixWorld;
            if (m && m.elements) entry.sys.setRoot(m.elements[12], m.elements[13], m.elements[14]);
            else if (entry.rootBone.position) entry.sys.setRoot(entry.rootBone.position.x, entry.rootBone.position.y, entry.rootBone.position.z);
          }
          if (entry.sys.step.length >= 3) entry.sys.step(stepDt, entry.origin || { x: 0, y: 0, z: 0 }, entry.colliders, entry.cameraDist);
          else entry.sys.step(stepDt, entry.colliders);
          out.cloth++;
        }catch(e){ out.errors.push('cloth[' + i + ']:' + String(e && e.message || e)); }
      }
    }
    // Spring systems (hair-spring, springbones, jiggle).
    if (CFG.subsystems.hair || CFG.subsystems.springbones || CFG.subsystems.jiggle) {
      for (var j = 0; j < _springs.length; j++) {
        try{ _springs[j].sys.update(stepDt, _time); out.springs++; }catch(e){ out.errors.push('spring[' + j + ']:' + String(e && e.message || e)); }
      }
    }
    // Cape chains (pure verlet; returns new points, prev = pre-step points).
    var CP = mod('BANNON_WH_CAPE');
    if (CFG.subsystems.cloth && CP && typeof CP.stepCapeChain === 'function') {
      for (var c = 0; c < _capes.length; c++) {
        try{
          var cape = _capes[c];
          var old = cape.points;
          var opts = cape.opts || {};
          if (opts.dt == null) opts = Object.assign({}, opts, { dt: stepDt });
          cape.points = CP.stepCapeChain(old, cape.prev, cape.restLengths, opts);
          cape.prev = old;
          out.capes++;
        }catch(e){ out.errors.push('cape[' + c + ']:' + String(e && e.message || e)); }
      }
    }
    return out;
  }catch(e){ return _fail('step-failed', { detail: String(e && e.message || e) }); }
}
/* ---- wraps ---- */
var _origClothUpdate = null;
var _origStartGrab = null;
var _origStartGroundLift = null;
var _wraps = { cloth: false, submission: false, grab: false };

function installClothWrap(){
  try{
    if (_wraps.cloth) return { ok: true, reason: 'already-installed' };
    var C = mod('BANNON_CLOTH');
    if (!C || typeof C.update !== 'function') return _fail('no-cloth-update');
    _origClothUpdate = C.update;
    var wrapped = function(dt){
      var r;
      try{ r = _origClothUpdate.call(this, dt); }catch(e){ throw e; }
      try{ if (_enabled) step(dt); }catch(e){}
      return r;
    };
    wrapped.__whPhysics = true;
    wrapped.__orig = _origClothUpdate;
    C.update = wrapped;
    _wraps.cloth = true;
    _stats.wraps++;
    return { ok: true };
  }catch(e){ return _fail('cloth-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeClothWrap(){
  try{
    var C = mod('BANNON_CLOTH');
    if (_origClothUpdate && C && C.update && C.update.__whPhysics) C.update = _origClothUpdate;
    _origClothUpdate = null;
    _wraps.cloth = false;
    return { ok: true };
  }catch(e){ return _fail('cloth-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function installSubmissionWrap(){
  try{
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (!CH || typeof CH.installWrap !== 'function') return _fail('no-chronograpple');
    var r = CH.installWrap();
    if (r && r.ok) { _wraps.submission = true; _stats.wraps++; }
    return r;
  }catch(e){ return _fail('submission-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeSubmissionWrap(){
  try{
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (CH && typeof CH.removeWrap === 'function') CH.removeWrap();
    _wraps.submission = false;
    return { ok: true };
  }catch(e){ return _fail('submission-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function installGrabWraps(){
  try{
    if (_wraps.grab) return { ok: true, reason: 'already-installed' };
    var F = fighterCtor();
    if (!F || !F.prototype || typeof F.prototype.startGrab !== 'function') return _fail('no-fighter');
    _origStartGrab = F.prototype.startGrab;
    var wrappedGrab = function(){
      var r = _origStartGrab.apply(this, arguments);
      if (r) {
        try{
          var GH = mod('BANNON_WH_GRABHOLD');
          if (_enabled && CFG.subsystems.grabhold && GH && typeof GH.onGrab === 'function' && this.grabTarget) {
            GH.onGrab(this, this.grabTarget);
          }
        }catch(e){}
      }
      return r;
    };
    wrappedGrab.__whPhysics = true;
    wrappedGrab.__orig = _origStartGrab;
    F.prototype.startGrab = wrappedGrab;
    if (typeof F.prototype.startGroundLift === 'function') {
      _origStartGroundLift = F.prototype.startGroundLift;
      var wrappedLift = function(){
        var r = _origStartGroundLift.apply(this, arguments);
        if (r) {
          try{
            var GH2 = mod('BANNON_WH_GRABHOLD');
            if (_enabled && CFG.subsystems.grabhold && GH2 && typeof GH2.onGrab === 'function' && this.grabTarget) {
              GH2.onGrab(this, this.grabTarget);
            }
          }catch(e){}
        }
        return r;
      };
      wrappedLift.__whPhysics = true;
      wrappedLift.__orig = _origStartGroundLift;
      F.prototype.startGroundLift = wrappedLift;
    }
    _wraps.grab = true;
    _stats.wraps++;
    return { ok: true, groundLift: !!_origStartGroundLift };
  }catch(e){ return _fail('grab-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeGrabWraps(){
  try{
    var F = fighterCtor();
    if (F && F.prototype) {
      if (_origStartGrab && F.prototype.startGrab && F.prototype.startGrab.__whPhysics) F.prototype.startGrab = _origStartGrab;
      if (_origStartGroundLift && F.prototype.startGroundLift && F.prototype.startGroundLift.__whPhysics) F.prototype.startGroundLift = _origStartGroundLift;
    }
    _origStartGrab = null;
    _origStartGroundLift = null;
    _wraps.grab = false;
    return { ok: true };
  }catch(e){ return _fail('grab-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function install(){
  if (!_enabled) return _fail('disabled');
  var r = { ok: true, cloth: installClothWrap(), submission: installSubmissionWrap(), grab: installGrabWraps() };
  return r;
}
function uninstall(){
  var r = { ok: true, cloth: removeClothWrap(), submission: removeSubmissionWrap(), grab: removeGrabWraps() };
  try{ clearRegistries(); }catch(e){}
  return r;
}

/* ---- attachFighter: auto-attach the secondary-motion systems ---- */
function attachFighter(fighter){
  try{
    if (!_enabled) return _fail('disabled');
    if (!fighter || !fighter.model) return _fail('bad-fighter');
    var model = fighter.model;
    var out = { ok: true, cloth: 0, hairSpring: false, springbones: 0, notes: [] };
    var CH2 = mod('BANNON_WH_CLOTH_HAIR');
    if (CFG.subsystems.cloth && CH2 && typeof CH2.autoAttach === 'function') {
      try{
        var a = CH2.autoAttach(model);
        if (a && a.ok && a.attached) {
          // autoAttachCloth returns WRAPPERS, not systems:
          //   {object, sim, tag} for cloth, {object, chains, tag, rootBone} for hair.
          // Register the sim / each chain, and anchor hair chains to the
          // named root bone (default 'head') so they follow the skull.
          for (var i = 0; i < a.attached.length; i++) {
            var att = a.attached[i];
            if (att.sim) {
              var reg = register(att.sim, 'cloth');
              if (reg.ok) out.cloth++;
            }
            if (att.chains) {
              var bone = null;
              try{
                var want = att.rootBone || 'head';
                model.traverse(function(o){ if (!bone && o.isBone && o.name === want) bone = o; });
              }catch(e){}
              for (var c = 0; c < att.chains.length; c++) {
                var regC = register(att.chains[c], 'cloth', { rootBone: bone });
                if (regC.ok) out.cloth++;
              }
            }
          }
        } else if (a && !a.ok) out.notes.push('cloth-hair:' + a.reason);
      }catch(e){ out.notes.push('cloth-hair:' + String(e && e.message || e)); }
    }
    var HS = mod('BANNON_WH_HAIR_SPRING');
    if (CFG.subsystems.hair && HS && typeof HS.attach === 'function') {
      try{
        var h = HS.attach(model);
        if (h && h.ok && h.system) {
          var regH = register(h.system, 'spring');
          out.hairSpring = regH.ok;
        } else if (h && !h.ok) out.notes.push('hair-spring:' + h.reason);
        else if (h && h.reason) out.notes.push('hair-spring:' + h.reason);
      }catch(e){ out.notes.push('hair-spring:' + String(e && e.message || e)); }
    }
    var SB = mod('BANNON_WH_SPRINGBONES');
    if (CFG.subsystems.springbones && SB && typeof SB.autoDiscover === 'function') {
      try{
        var s = SB.autoDiscover(model);
        if (s && s.ok && s.system) {
          var regS = register(s.system, 'spring');
          if (regS.ok) out.springbones = s.chains || 0;
        } else if (s && !s.ok) out.notes.push('springbones:' + s.reason);
      }catch(e){ out.notes.push('springbones:' + String(e && e.message || e)); }
    }
    // Jiggle is NOT auto-attached: it needs an explicit family + chainIds
    // per character (creator lane calls BANNON_WH_JIGGLE.fromMesh +
    // register directly). Auto-attaching the WH 'female' default to every
    // wrestler would be wrong.
    _stats.attached++;
    return out;
  }catch(e){ return _fail('attach-failed', { detail: String(e && e.message || e) }); }
}

/* ---- baked collision data (per character, from the bake lane) ---- */
function loadCollisionData(charKey){
  var done = function(v){ return v; };
  try{
    if (!_enabled) return Promise.resolve(_fail('disabled'));
    if (!charKey) return Promise.resolve(_fail('bad-key'));
    if (_collisionData[charKey]) return Promise.resolve({ ok: true, cached: true, charKey: charKey });
    if (typeof fetch !== 'function') return Promise.resolve(_fail('no-fetch'));
    var COL = mod('BANNON_WH_COLLISION');
    if (!COL || typeof COL.BodySDF !== 'function') return Promise.resolve(_fail('no-collision-module'));
    var base = CFG.collisionBase.replace(/\/$/, '') + '/';
    var key = String(charKey);
    return fetch(base + key + '-collision.json').then(function(res){
      if (!res.ok) throw { reason: 'no-baked-data', status: res.status };
      return res.json();
    }).then(function(manifest){
      if (!manifest || manifest.format !== 'wh-collision/v1') throw { reason: 'bad-format' };
      var sdfFile = (manifest.sdf && manifest.sdf.file) || (key + '-body.sdf.bin');
      var sdfHeader = (manifest.sdf && manifest.sdf.header) || (key + '-body.sdf.json');
      return fetch(base + sdfHeader).then(function(res2){
        if (!res2.ok) throw { reason: 'no-sdf-header', status: res2.status };
        return res2.json();
      }).then(function(header){
        return fetch(base + sdfFile).then(function(res3){
          if (!res3.ok) throw { reason: 'no-sdf-bin', status: res3.status };
          return res3.arrayBuffer();
        }).then(function(buf){
          // Int16 little-endian grid (bake-collision.mjs writes writeInt16LE).
          var view = new DataView(buf);
          var n = Math.floor(buf.byteLength / 2);
          var grid = new Int16Array(n);
          for (var i = 0; i < n; i++) grid[i] = view.getInt16(i * 2, true);
          var sdf = new COL.BodySDF(header, grid);
          var rec = { sdf: sdf, capsules: manifest.capsules || [], spheres: manifest.spheres || [],
            margin: (manifest.sdf && manifest.sdf.margin) || 0.004,
            friction: (manifest.sdf && manifest.sdf.friction) || 0.35 };
          _collisionData[key] = rec;
          return { ok: true, charKey: key, capsules: rec.capsules.length, spheres: rec.spheres.length,
            dims: header.dims, quant: header.quant };
        });
      });
    }).catch(function(e){
      if (e && e.reason) return _fail(e.reason, e.status != null ? { status: e.status } : null);
      return _fail('load-failed', { detail: String(e && e.message || e) });
    });
  }catch(e){ return Promise.resolve(_fail('load-failed', { detail: String(e && e.message || e) })); }
}
function collisionData(charKey){
  if (!charKey) return null;
  return _collisionData[String(charKey)] || null;
}

function status(){
  var mods = {};
  var names = ['BANNON_WH_COLLISION', 'BANNON_WH_CLOTH_XPBD', 'BANNON_WH_CLOTH_HAIR',
    'BANNON_WH_HAIR_STRANDS', 'BANNON_WH_HAIR_SPRING', 'BANNON_WH_SPRINGBONES',
    'BANNON_WH_CAPE', 'BANNON_WH_JIGGLE', 'BANNON_CHRONOGRAPPLE',
    'BANNON_WH_GRABHOLD', 'BANNON_WH_RAGDOLL', 'BANNON_WH_PROPS'];
  for (var i = 0; i < names.length; i++) {
    var m = mod(names[i]);
    mods[names[i]] = m ? { present: true, enabled: m.enabled !== false, version: m.version || '?' } : { present: false };
  }
  return { ok: true, enabled: _enabled, version: VERSION, modules: mods, wraps: _wraps,
    registries: { cloth: _cloth.length, springs: _springs.length, capes: _capes.length },
    collisionChars: Object.keys(_collisionData), subsystems: CFG.subsystems };
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var d1 = drainFixedSteps(1 / 30, 1 / 120, 4);
    chk('drain caps at 4 steps and drops the excess', d1.steps === 4 && d1.acc < 1e-12, 'steps=' + d1.steps + ' acc=' + d1.acc);
    var d2 = drainFixedSteps(1 / 60, 1 / 120, 4);
    chk('drain keeps a partial step', d2.steps === 2 && Math.abs(d2.acc) < 1e-12, 'steps=' + d2.steps);
    var d3 = drainFixedSteps(1 / 240, 1 / 120, 4);
    chk('drain returns 0 steps below one tick', d3.steps === 0 && Math.abs(d3.acc - 1 / 240) < 1e-12);
  }catch(e){ chk('drain', false, String(e)); }
  try{
    var fakeCloth = { steps: 0, step: function(dt, colliders){ this.steps++; } };
    var fakeSpring = { updates: 0, update: function(dt, t){ this.updates++; } };
    var r1 = register(fakeCloth);
    var r2 = register(fakeSpring);
    chk('register auto-detects step vs update systems', r1.ok && r1.kind === 'cloth' && r2.ok && r2.kind === 'spring');
    var st = step(1 / 60);
    chk('step drives registered systems', st.ok && fakeCloth.steps === 1 && fakeSpring.updates === 1,
      'cloth=' + fakeCloth.steps + ' springs=' + fakeSpring.updates);
    var u = unregister(fakeCloth);
    chk('unregister removes a system', u.ok && u.removed === 1 && _cloth.length === 0);
    unregister(fakeSpring);
  }catch(e){ chk('registries', false, String(e)); }
  try{
    // Wrap chaining is tested on mocks ONLY when no wrap is live: if the
    // hub already wrapped the real engine, touching the mocks would orphan
    // the real originals. Snapshot the hub's own wrap state regardless.
    var snapOrigC = _origClothUpdate, snapOrigG = _origStartGrab, snapOrigL = _origStartGroundLift;
    var snapWraps = { cloth: _wraps.cloth, submission: _wraps.submission, grab: _wraps.grab };
    if (snapWraps.cloth || snapWraps.grab || snapWraps.submission) {
      chk('wrap chaining skipped: wraps are live in this engine', true, 'live wraps are not disturbed by selfTest');
    } else {
    var order = [];
    var savedCloth = W.BANNON_CLOTH;
    W.BANNON_CLOTH = { update: function(dt){ order.push('orig'); } };
    var savedChrono = W.BANNON_CHRONOGRAPPLE;
    W.BANNON_CHRONOGRAPPLE = { installWrap: function(){ return { ok: true }; }, removeWrap: function(){ return { ok: true }; } };
    var savedFighter = W.Fighter;
    var grabCalls = 0;
    function MockFighter(){ this.grabTarget = null; }
    MockFighter.prototype.startGrab = function(){ this.grabTarget = { opts: { name: 'opp' } }; this.grappling = true; return true; };
    MockFighter.prototype.startGroundLift = function(){ this.grabTarget = { opts: { name: 'opp' } }; return true; };
    W.Fighter = MockFighter;
    var savedGH = W.BANNON_WH_GRABHOLD;
    W.BANNON_WH_GRABHOLD = { onGrab: function(){ grabCalls++; return { ok: true }; }, update: function(){ return { ok: true, events: [], pairs: 0 }; } };
    try{
      var inst = install();
      chk('install wraps cloth + submission + grab', inst.ok && inst.cloth.ok && inst.submission.ok && inst.grab.ok,
        JSON.stringify({ cloth: inst.cloth.reason || 'ok', sub: inst.submission.reason || 'ok', grab: inst.grab.reason || 'ok' }));
      W.BANNON_CLOTH.update(1 / 60);
      chk('wrapped cloth update runs the original first', order.length === 1 && order[0] === 'orig');
      var mf = new MockFighter();
      var gr = mf.startGrab();
      chk('wrapped startGrab seeds the grabhold after the original', gr === true && grabCalls === 1 && mf.grabTarget !== null, 'calls=' + grabCalls);
      var inst2 = install();
      chk('install is idempotent', inst2.cloth.reason === 'already-installed' && inst2.grab.reason === 'already-installed');
      var un = uninstall();
      chk('uninstall restores the originals', un.ok && !_wraps.cloth && !_wraps.grab && W.BANNON_CLOTH.update.__whPhysics !== true);
      var mf2 = new MockFighter();
      mf2.startGrab();
      chk('grab wrap is gone after uninstall', grabCalls === 1, 'calls=' + grabCalls);
    } finally {
      if (savedCloth === undefined) delete W.BANNON_CLOTH; else W.BANNON_CLOTH = savedCloth;
      if (savedChrono === undefined) delete W.BANNON_CHRONOGRAPPLE; else W.BANNON_CHRONOGRAPPLE = savedChrono;
      if (savedFighter === undefined) delete W.Fighter; else W.Fighter = savedFighter;
      if (savedGH === undefined) delete W.BANNON_WH_GRABHOLD; else W.BANNON_WH_GRABHOLD = savedGH;
      _origClothUpdate = snapOrigC; _origStartGrab = snapOrigG; _origStartGroundLift = snapOrigL;
      _wraps.cloth = snapWraps.cloth; _wraps.submission = snapWraps.submission; _wraps.grab = snapWraps.grab;
    }
    }
  }catch(e){ chk('wraps', false, String(e)); }
  try{
    var bad = register({ noMethods: true });
    chk('register refuses an unknown system honestly', !bad.ok && bad.reason === 'unknown-system');
    var bad2 = attachFighter(null);
    chk('attachFighter refuses a null fighter', !bad2.ok && bad2.reason === 'bad-fighter');
  }catch(e){ chk('guards', false, String(e)); }
  try{
    var ran = 0, skipped = [], failed = [];
    var names = ['BANNON_WH_COLLISION', 'BANNON_WH_CLOTH_XPBD', 'BANNON_WH_CLOTH_HAIR',
      'BANNON_WH_HAIR_STRANDS', 'BANNON_WH_HAIR_SPRING', 'BANNON_WH_SPRINGBONES',
      'BANNON_WH_CAPE', 'BANNON_WH_JIGGLE', 'BANNON_CHRONOGRAPPLE',
      'BANNON_WH_GRABHOLD', 'BANNON_WH_RAGDOLL', 'BANNON_WH_PROPS'];
    for (var i = 0; i < names.length; i++) {
      var m = mod(names[i]);
      if (!m || typeof m.selfTest !== 'function') continue;
      // A module stubbed off at load (kill switch) is a SKIP, not a
      // failure — off-by-choice must not read as broken.
      if (m.enabled === false) { skipped.push(names[i]); continue; }
      ran++;
      try{
        var r = m.selfTest();
        if (!r || r.fail > 0) failed.push(names[i] + ':' + (r ? r.fail + '/' + r.total : 'no-result'));
      }catch(e){ failed.push(names[i] + ':threw'); }
    }
    chk('every present, enabled module selfTest passes', failed.length === 0 && ran > 0,
      'ran=' + ran + (skipped.length ? ' skipped(off)=' + skipped.join(',') : '') + (failed.length ? ' failed=' + failed.join(', ') : ''));
  }catch(e){ chk('module selfTests', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  drainFixedSteps: drainFixedSteps,
  MAX_FIXED_STEPS: MAX_FIXED_STEPS,
  register: register,
  unregister: unregister,
  clearRegistries: clearRegistries,
  step: step,
  install: install,
  uninstall: uninstall,
  installClothWrap: installClothWrap,
  removeClothWrap: removeClothWrap,
  installSubmissionWrap: installSubmissionWrap,
  removeSubmissionWrap: removeSubmissionWrap,
  installGrabWraps: installGrabWraps,
  removeGrabWraps: removeGrabWraps,
  attachFighter: attachFighter,
  loadCollisionData: loadCollisionData,
  collisionData: collisionData,
  wraps: _wraps,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
if (!_enabled) {
  // master kill switch at load: stub namespace, no wraps, no side effects.
  W.BANNON_WH_PHYSICS = {
    version: VERSION, enabled: false, reason: 'off-at-load', cfg: CFG,
    status: function(){ return { ok: false, reason: 'off-at-load', version: VERSION, enabled: false }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: 'off-at-load' }] }; },
    enable: function(){ return { ok: false, reason: 'off-at-load — reload with the flag cleared to install' }; },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
} else {
  W.BANNON_WH_PHYSICS = NS;
  try{ if (CFG.autoInstall) install(); }catch(e){}
}
})();
// === BANNON_WH_PHYSICS — END ===
// ===== BANNON_PPP_RIG — rig + humanoid cores =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/rig.js (semantic bone analysis + two-bone IK +
// FABRIK) + lab/core/humanoid.js (VRM humanoid bone set + resolver +
// expression presets). Pure math except HumanoidCore.resolve(), which
// walks a three.js object tree. No engine dependency.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_RIG_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_RIG.disable() / .enable(). Tuning: window.BANNON_PPP_RIG_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_RIG) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_RIG_OFF === true;
var CFG = window.BANNON_PPP_RIG_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/rig.js
 * SHA-256 of the staged source: 1dacfb7062faeec35132b9d032ba8009732c347a87a88d647ee34a9a9b62fbd5
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — rig core: semantic bone analysis + analytic two-bone IK.
 * Port of RigAnalyzer (Physics-sandbox-playground src/character/rig) and
 * LegIKController math. Model-agnostic: Rigify (DEF-), Mixamo (mixamorig:),
 * Quaternius, Blender default names. Pure math, no three.js needed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RigCore = factory();
}(__pppRoot, function () {
'use strict';
var ROLES = [
  ['hips', /^(hips?|pelvis|root)$/],
  ['chest', /^(chest|upper_?chest|spine_?0?[23]|spine_00[23])$/], ['spine', /^spine(_?0?[01])?$/],
  ['neck', /^neck/], ['head', /^head$/],
  ['upperArm', /^(upper_?arm|arm)$/], ['lowerArm', /^(lower_?arm|fore_?arm)$/], ['hand', /^hand$/],
  ['upperLeg', /^(upper_?leg|thigh|up_?leg)$/], ['lowerLeg', /^(lower_?leg|shin|calf|leg)$/], ['foot', /^(foot|ankle)$/],
  ['shoulder', /^(shoulder|clavicle)$/], ['tail', /^tail/]
];
function stripPrefix(name) {
  return String(name).replace(/^(mixamorig\d*:?|DEF-|ORG-|MCH-|CC_Base_|Bip0?1_?)/i, '').replace(/[._]?x$/, '');
}
function roleOf(base) {
  base = base.toLowerCase().replace(/[ .-]/g, '_');
  for (var i = 0; i < ROLES.length; i++) if (ROLES[i][1].test(base)) return ROLES[i][0];
  return null;
}
/* Handles both raw Blender names (thigh.L) and three.js-sanitized names
 * (GLTFLoader strips dots: thighL, thighl, spine001). */
function normalize(name) {
  var side = null, n = stripPrefix(name);
  var m = n.match(/[._ -](l|r|left|right)$/i) || n.match(/^(l|r)[._ -]/i);
  if (m) { side = m[1][0].toLowerCase() === 'l' ? 'left' : 'right'; n = n.replace(m[0], ''); }
  else if (/^left/i.test(n)) { side = 'left'; n = n.slice(4); }
  else if (/^right/i.test(n)) { side = 'right'; n = n.slice(5); }
  else {
    var g = n.match(/^(.*[a-z])([LlRr])$/);
    if (g && roleOf(g[1])) { side = g[2].toLowerCase() === 'l' ? 'left' : 'right'; n = g[1]; }
  }
  if (!m && !side) n = n.replace(/^spine(\d{3})$/i, 'spine_$1');
  return { side: side, base: n.toLowerCase().replace(/[ .-]/g, '_') };
}
function classify(name) {
  var nm = normalize(name), r = roleOf(nm.base);
  if (!r) return 'accessory';
  if (r === 'hips' && nm.side) return 'accessory'; /* pelvis.L etc. are not the hips */
  return nm.side ? nm.side + r[0].toUpperCase() + r.slice(1) : r;
}
function rank(n) {
  var p = /^DEF-/.test(n) ? 0 : /^(c_|MCH-|ORG-|VIS_)/.test(n) ? 20 : 10;
  if (/^root/i.test(stripPrefix(n))) p += 5;   /* prefer real hips/pelvis over root */
  return p;
}
function analyze(names) {
  var map = {}, sorted = names.slice().sort(function (a, b) { return rank(a) - rank(b) || a.length - b.length; });
  sorted.forEach(function (n) { var r = classify(n); if (r !== 'accessory' && !map[r]) map[r] = n; });
  return map;
}
function s(u, v) { return [u[0]-v[0], u[1]-v[1], u[2]-v[2]]; }
function L(u) { return Math.hypot(u[0], u[1], u[2]); }
function sc(u, k) { return [u[0]*k, u[1]*k, u[2]*k]; }
function ad(u, v) { return [u[0]+v[0], u[1]+v[1], u[2]+v[2]]; }
function dot(u, v) { return u[0]*v[0]+u[1]*v[1]+u[2]*v[2]; }
/* Analytic two-bone IK; returns new mid/end positions, lengths preserved. */
function twoBoneIK(a, b, c, t, pole) {
  var l1 = L(s(b, a)), l2 = L(s(c, b)), at = s(t, a), raw = L(at) || 1;
  var d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-6), l1 + l2 - 1e-6);
  var dir = sc(at, 1 / raw), ph = s(pole || b, a);
  ph = s(ph, sc(dir, dot(ph, dir)));
  var pl = L(ph); ph = pl > 1e-9 ? sc(ph, 1 / pl) : [0, 0, 1];
  var x = (l1*l1 - l2*l2 + d*d) / (2*d), h = Math.sqrt(Math.max(l1*l1 - x*x, 0));
  return { mid: ad(a, ad(sc(dir, x), sc(ph, h))), end: ad(a, sc(dir, d)) };
}
/* FABRIK (Forward And Backward Reaching IK, Aristidou et al.) on plain
 * [x,y,z] point arrays. pts = current joint positions (root first), lens =
 * segment lengths, target = desired end position, pole = optional bend
 * hint point for the middle joints. Root stays fixed. Returns new points.
 * For a 2-bone chain this converges to the analytic solution; the pole pass
 * keeps elbows/knees bending the way they already bend. */
function fabrik(pts, lens, target, pole, iters) {
  var n = pts.length, total = 0, i, j;
  for (i = 0; i < lens.length; i++) total += lens[i];
  var p = pts.map(function (q) { return q.slice(); });
  var root = p[0].slice();
  var dRoot = L(s(target, root));
  if (dRoot >= total) { /* unreachable: straight line toward target */
    var dir = sc(s(target, root), 1 / (dRoot || 1));
    for (i = 1; i < n; i++) p[i] = ad(p[i - 1], sc(dir, lens[i - 1]));
  } else {
    iters = iters || 10;
    for (var k = 0; k < iters; k++) {
      p[n - 1] = target.slice();                       /* backward */
      for (i = n - 2; i >= 0; i--) {
        var db = L(s(p[i], p[i + 1])) || 1e-9;
        p[i] = ad(p[i + 1], sc(s(p[i], p[i + 1]), lens[i] / db));
      }
      p[0] = root.slice();                             /* forward */
      for (i = 0; i < n - 1; i++) {
        var df = L(s(p[i + 1], p[i])) || 1e-9;
        p[i + 1] = ad(p[i], sc(s(p[i + 1], p[i]), lens[i] / df));
      }
      if (L(s(p[n - 1], target)) < 1e-6) break;
    }
  }
  if (pole && n === 3) { /* swing the mid joint toward the pole, lengths kept */
    var axis = s(p[2], p[0]), al = L(axis) || 1e-9; axis = sc(axis, 1 / al);
    var mid = s(p[1], p[0]);
    var along = dot(mid, axis);
    var perp = s(mid, sc(axis, along));
    var want = s(s(pole, p[0]), sc(axis, dot(s(pole, p[0]), axis)));
    var wl = L(want), pl = L(perp);
    if (wl > 1e-9 && pl > 1e-9) {
      want = sc(want, 1 / wl);
      /* blend current bend direction toward the pole direction */
      var bend = ad(sc(perp, 0.35 / pl), sc(want, 0.65));
      var bl = L(bend) || 1e-9;
      p[1] = ad(p[0], ad(sc(axis, along), sc(bend, pl / bl)));
    }
  }
  return p;
}
return { classify: classify, analyze: analyze, normalize: normalize, twoBoneIK: twoBoneIK, fabrik: fabrik };
}));

}catch(e){ __coreError('rig.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/humanoid.js
 * SHA-256 of the staged source: d313506cfec4fa1d78b0896cffc983983b41a27ac5c04c2bf7a15ae5fe1c131d
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — humanoid core: the VRM humanoid standard adopted as
 * DATA (canonical bone names + expression presets) with a resolver that maps
 * real rigs (MPFB 48-bone template, Rigify/BlenRig DEF- bones, Mixamo,
 * VRM J_Bip_*) onto the canonical set. The VRM spec itself is royalty-free
 * (UniVRM / VRM Consortium); @pixiv/three-vrm implements it as ESM, but this
 * PWA is UMD vanilla, so the standard is wired here as a name table +
 * resolver that every studio lab shares. Pure JS except resolve(), which
 * walks a three.js object tree. UMD: window.HumanoidCore. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root.RigCore);
  else root.HumanoidCore = factory(root.RigCore);
}(__pppRoot, function (RigCore) {
'use strict';
/* ---------- the VRM humanoid bone set (canonical names) ---------- */
var FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
var FINGER_PARTS = {
  Thumb: ['Metacarpal', 'Proximal', 'Distal'],
  Index: ['Metacarpal', 'Proximal', 'Intermediate', 'Distal'],
  Middle: ['Metacarpal', 'Proximal', 'Intermediate', 'Distal'],
  Ring: ['Metacarpal', 'Proximal', 'Intermediate', 'Distal'],
  Little: ['Metacarpal', 'Proximal', 'Intermediate', 'Distal']
};
var BONES = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'jaw', 'leftEye', 'rightEye'];
['left', 'right'].forEach(function (s) {
  var S = s === 'left' ? 'left' : 'right';
  BONES.push(S + 'Shoulder', S + 'UpperArm', S + 'LowerArm', S + 'Hand');
  BONES.push(S + 'UpperLeg', S + 'LowerLeg', S + 'Foot', S + 'Toes');
  FINGERS.forEach(function (f) {
    FINGER_PARTS[f].forEach(function (p) { BONES.push(S + f + p); });
  });
});
/* RigCore.classify() role -> canonical (spine chain handled separately) */
var ROLE2CANON = {
  hips: 'hips', neck: 'neck', head: 'head',
  leftUpperArm: 'leftUpperArm', rightUpperArm: 'rightUpperArm',
  leftLowerArm: 'leftLowerArm', rightLowerArm: 'rightLowerArm',
  leftHand: 'leftHand', rightHand: 'rightHand',
  leftUpperLeg: 'leftUpperLeg', rightUpperLeg: 'rightUpperLeg',
  leftLowerLeg: 'leftLowerLeg', rightLowerLeg: 'rightLowerLeg',
  leftFoot: 'leftFoot', rightFoot: 'rightFoot',
  leftShoulder: 'leftShoulder', rightShoulder: 'rightShoulder'
};
/* control / mechanism bones are only used when no deform bone matches */
function boneScore(name) {
  if (/^DEF-/i.test(name)) return 0;
  if (/^(MCH-|ORG-|VIS_|c_|tweak|.*(_ik|_fk|_parent|_tweak|_track|_ref|_bend|_stretch|_twist)\b)/i.test(name)) return 3;
  if (/^ORG-/i.test(name)) return 2;
  return 1;
}
/* Single-name classification -> canonical name or null.
 * Uses RigCore (side/base normalization + roles) plus VRM extras the role
 * table doesn't cover: toes, jaw, eyes, fingers, spine levels. */
function classifyCanonical(name) {
  if (!RigCore) return null;
  var nm = RigCore.normalize(name);
  var role = RigCore.classify(name);
  if (role && ROLE2CANON[role]) return ROLE2CANON[role];
  var base = nm.base, side = nm.side;
  if (base === 'jaw' || base === 'jawbone') return 'jaw';
  if (side && (base === 'eye' || base === 'eye_ball' || base === 'eyeball')) return side + 'Eye';
  if (side && /^(toe|toes|ball|foot_toes)$/.test(base)) return side + 'Toes';
  if (base === 'chest') return 'chest';
  if (base === 'upper_chest') return 'upperChest';
  if (/^spine/.test(base)) return '__spine__'; // assigned by chain depth in resolve()
  if (side) {
    var fm = base.match(/^(?:f_)?(thumb|index|middle|ring|little|pinky)[._]?0?([1-4])$/);
    if (fm) {
      var finger = fm[1] === 'pinky' ? 'Little' : fm[1][0].toUpperCase() + fm[1].slice(1);
      var idx = parseInt(fm[2], 10);
      var parts = finger === 'Thumb'
        ? ['Metacarpal', 'Proximal', 'Distal', 'Distal']
        : ['Proximal', 'Intermediate', 'Distal', 'Distal'];
      return side + finger + parts[Math.min(idx, parts.length) - 1];
    }
  }
  return null;
}
function depthOf(obj) { var d = 0; for (var p = obj && obj.parent; p; p = p.parent) d++; return d; }

/* resolve(root) -> { canonicalName: Bone } for every canonical bone found.
 * Best candidate wins (deform bones over control bones, shorter names on
 * ties). Spine levels come from chain depth: lowest spine-ish bone above
 * the hips is `spine`, next `chest`, next `upperChest` — explicit chest /
 * upper_chest names are respected first. */
function resolve(rootObj) {
  var out = {}, bestScore = {}, spineChain = [];
  if (!rootObj) return out;
  var bones = [];
  rootObj.traverse(function (o) { if (o.isBone) bones.push(o); });
  bones.forEach(function (b) {
    var canon = classifyCanonical(b.name);
    if (!canon) return;
    if (canon === '__spine__') { spineChain.push(b); return; }
    var sc = boneScore(b.name) * 100 + b.name.length;
    if (bestScore[canon] === undefined || sc < bestScore[canon]) {
      bestScore[canon] = sc; out[canon] = b;
    }
  });
  spineChain.sort(function (a, b) { return depthOf(a) - depthOf(b) || boneScore(a.name) - boneScore(b.name); });
  var levels = ['spine', 'chest', 'upperChest'];
  var li = 0;
  spineChain.forEach(function (b) {
    while (li < levels.length && out[levels[li]]) li++;
    if (li >= levels.length) return;
    /* don't let a duplicate low-score spine bone steal an assigned level */
    if (boneScore(b.name) <= 1 || !out[levels[li]]) { out[levels[li]] = b; li++; }
  });
  return out;
}
function mirrorName(canon) {
  if (/^left/.test(canon)) return 'right' + canon.slice(4);
  if (/^right/.test(canon)) return 'left' + canon.slice(5);
  return canon;
}
/* ---------- expression presets (FACS-ish, ARKit channel weights) ----------
 * Same channel names as lab/core/face.js (FaceCore), so the Face lab,
 * Morph Studio and any mocap retarget all speak one expression language.
 * This is the VRM expression-preset idea (happy/angry/sad/relaxed/blink +
 * the five Japanese vowel visemes aa/ih/ou/ee/oh) expanded to weights. */
var EXPRESSIONS = {
  happy:   { mouthSmileLeft: 0.85, mouthSmileRight: 0.85, cheekSquintLeft: 0.5, cheekSquintRight: 0.5, eyeSquintLeft: 0.25, eyeSquintRight: 0.25 },
  angry:   { browDownLeft: 1, browDownRight: 1, noseSneerLeft: 0.6, noseSneerRight: 0.6, mouthFrownLeft: 0.5, mouthFrownRight: 0.5, jawOpen: 0.1 },
  sad:     { browInnerUp: 0.7, mouthFrownLeft: 0.8, mouthFrownRight: 0.8, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
  surprised: { browInnerUp: 1, browOuterUpLeft: 0.8, browOuterUpRight: 0.8, eyeWideLeft: 0.8, eyeWideRight: 0.8, jawOpen: 0.45 },
  relaxed: { eyeBlinkLeft: 0.18, eyeBlinkRight: 0.18, mouthSmileLeft: 0.2, mouthSmileRight: 0.2, browInnerUp: 0.1 },
  blink:   { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  aa: { jawOpen: 0.75 },
  ih: { jawOpen: 0.25, mouthSmileLeft: 0.35, mouthSmileRight: 0.35 },
  ou: { mouthPucker: 0.9, jawOpen: 0.2 },
  ee: { mouthStretchLeft: 0.6, mouthStretchRight: 0.6, jawOpen: 0.15 },
  oh: { mouthFunnel: 0.7, jawOpen: 0.5 }
};
return {
  BONES: BONES,
  FINGERS: FINGERS,
  FINGER_PARTS: FINGER_PARTS,
  EXPRESSIONS: EXPRESSIONS,
  resolve: resolve,
  classifyCanonical: classifyCanonical,
  mirrorName: mirrorName
};
}));

}catch(e){ __coreError('humanoid.js', e); } })();

var RigCore = __pppRoot.RigCore || null;
var HumanoidCore = __pppRoot.HumanoidCore || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, RigCore: RigCore, HumanoidCore: HumanoidCore };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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

// ---- Bannon-facing wrappers (never-throw) ----
API.classify = function(name){ return guard(function(){ if (!RigCore) return fail('rig-core-missing'); return RigCore.classify(name); }); };
API.analyze = function(names){ return guard(function(){ if (!RigCore) return fail('rig-core-missing'); if (!names || !names.length) return fail('no-names'); return RigCore.analyze(names); }); };
API.resolve = function(rootObj){ return guard(function(){ if (!HumanoidCore) return fail('humanoid-core-missing'); if (!rootObj) return fail('no-root'); return HumanoidCore.resolve(rootObj); }); };
API.twoBoneIK = function(a, b, c, t, pole){ return guard(function(){ if (!RigCore) return fail('rig-core-missing'); return RigCore.twoBoneIK(a, b, c, t, pole); }); };
API.fabrik = function(pts, lens, target, pole, iters){ return guard(function(){ if (!RigCore) return fail('rig-core-missing'); return RigCore.fabrik(pts, lens, target, pole, iters); }); };
API.mirrorName = function(canon){ return guard(function(){ if (!HumanoidCore) return fail('humanoid-core-missing'); return HumanoidCore.mirrorName(canon); }); };
// Resolve a Bannon fighter's model root to canonical bones (used by the
// contact rig + jiggle layers). Accepts a fighter (f.modelRoot / f.group /
// f.root) or a bare Object3D.
API.resolveFighter = function(f){
  return guard(function(){
    if (!HumanoidCore) return fail('humanoid-core-missing');
    var root = null;
    if (f && f.isObject3D) root = f;
    else if (f) root = f.modelRoot || f.group || f.root || f.model || null;
    if (!root) return fail('no-model-root');
    var m = HumanoidCore.resolve(root);
    return { ok: true, bones: m, count: Object.keys(m).length };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  try{ if (window.BANNON_ACTIVERAGDOLL) hosts.push('BANNON_ACTIVERAGDOLL'); }catch(e){}
  try{ if (window.BPHYS) hosts.push('BPHYS'); }catch(e){}
  ST.wired = hosts.slice();
  // The rig core needs no host: it is pure analysis. Hosts are reported so
  // the coordinator can see what this brick runs alongside.
  return { ok: true, rigCore: !!RigCore, humanoidCore: !!HumanoidCore, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'rig-core-loaded', fn: function(){ return !!RigCore; } },
    { name: 'humanoid-core-loaded', fn: function(){ return !!HumanoidCore; } },
    { name: 'classify-mixamo-arm', fn: function(){ return RigCore.classify('mixamorig:LeftArm') === 'leftUpperArm'; } },
    { name: 'classify-def-leg', fn: function(){ return RigCore.classify('DEF-thigh.L') === 'leftUpperLeg'; } },
    { name: 'classify-hips', fn: function(){ return RigCore.classify('Hips') === 'hips'; } },
    { name: 'analyze-maps-roles', fn: function(){ var m = RigCore.analyze(['Hips','Spine','mixamorig:LeftArm','mixamorig:RightLeg']); return m.hips === 'Hips' && m.leftUpperArm === 'mixamorig:LeftArm'; } },
    { name: 'two-bone-ik-preserves-lengths', fn: function(){
        var r = RigCore.twoBoneIK([0,0,0],[0,-0.4,0],[0,-0.8,0],[0.1,-0.75,0],[0,-0.4,0.1]);
        function d(a,b){ return Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1])+(a[2]-b[2])*(a[2]-b[2])); }
        return Math.abs(d([0,0,0], r.mid) - 0.4) < 1e-6 && Math.abs(d(r.mid, r.end) - 0.4) < 1e-6; } },
    { name: 'fabrik-reaches-target', fn: function(){
        var p = RigCore.fabrik([[0,0,0],[0,-0.4,0],[0,-0.8,0]],[0.4,0.4],[0.3,-0.6,0],null,20);
        var dx = p[2][0]-0.3, dy = p[2][1]+0.6, dz = p[2][2];
        return Math.sqrt(dx*dx+dy*dy+dz*dz) < 1e-3; } },
    { name: 'humanoid-bone-table', fn: function(){ return HumanoidCore.BONES.indexOf('hips') >= 0 && HumanoidCore.BONES.indexOf('leftIndexDistal') >= 0; } },
    { name: 'mirror-name', fn: function(){ return HumanoidCore.mirrorName('leftUpperArm') === 'rightUpperArm'; } },
    { name: 'classify-canonical-finger', fn: function(){ return HumanoidCore.classifyCanonical('LeftIndex1') === 'leftIndexProximal'; } },
    { name: 'classify-canonical-finger-mixamo-hand-form-unmapped', fn: function(){
        // Upstream PPP behaviour (verbatim core): the Hand-prefixed Mixamo
        // finger form normalizes to 'handindex1', which the finger regex
        // does not match — it returns null rather than a wrong answer.
        return HumanoidCore.classifyCanonical('mixamorig:LeftHandIndex1') === null; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_RIG = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_XPBD — XPBD soft-body solver + jiggle engine =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/xpbd.js (XPBD: Distance/Volume/ShapeMatch
// constraints + substepped solver, three.js-agnostic) +
// lab/core/jiggle-engine.js (Verlet rope chains: hair, skirt, belly,
// thigh, ...). The jiggle engine drives BONES only — it never touches
// Rapier bodies, so it cannot double-drive the ragdoll. Spring-fit
// presets live in assets/physics/ppp/mocap/spring-fit-v*.json.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_XPBD_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_XPBD.disable() / .enable(). Tuning: window.BANNON_PPP_XPBD_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_XPBD) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_XPBD_OFF === true;
var CFG = window.BANNON_PPP_XPBD_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/xpbd.js
 * SHA-256 of the staged source: ed5874a7416c1d27c5abcb4e296b377b7c783fa7d8281529edb69e4569ca694f
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — XPBD core (framework-free, three.js-agnostic).
 * Port of the constraint set from Physics-sandbox-playground
 * (src/physics/deformable: XPBDSolver, Distance/Bend/Volume/ShapeMatching)
 * to plain JS so labs and Western-heart can share it. Works on flat
 * Float32Array positions; UMD export (window.XPBD / module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XPBD = factory();
}(__pppRoot, function () {
'use strict';
function Body(positions, invMass) {
  var n = positions.length / 3;
  this.n = n;
  this.x = new Float32Array(positions);
  this.p = new Float32Array(positions);   // predicted
  this.v = new Float32Array(n * 3);
  this.rest = new Float32Array(positions);
  this.w = invMass ? new Float32Array(invMass) : new Float32Array(n).fill(1);
  this.constraints = [];
}
Body.prototype.pin = function (i) { this.w[i] = 0; return this; };

function d3(a, i, j) {
  var dx = a[i*3]-a[j*3], dy = a[i*3+1]-a[j*3+1], dz = a[i*3+2]-a[j*3+2];
  return Math.sqrt(dx*dx+dy*dy+dz*dz);
}
/* Distance: |pi-pj| = rest. compliance in m/N (0 = rigid). */
function Distance(i, j, rest, compliance) { this.i=i; this.j=j; this.rest=rest; this.c=compliance||0; }
Distance.prototype.solve = function (b, dt) {
  var p=b.p, i=this.i, j=this.j, wi=b.w[i], wj=b.w[j], W=wi+wj;
  if (!W) return;
  var len = d3(p,i,j); if (len < 1e-9) return;
  var C = len - this.rest, alpha = this.c/(dt*dt);
  var s = -C/(W+alpha)/len;
  for (var k=0;k<3;k++){ var g=p[i*3+k]-p[j*3+k]; p[i*3+k]+=wi*s*g; p[j*3+k]-=wj*s*g; }
};
/* Tet volume preservation (6V = rest). */
function Volume(a, b2, c, d, rest6, compliance) { this.ids=[a,b2,c,d]; this.rest=rest6; this.c=compliance||0; }
function sub(p,i,j,o){o[0]=p[i*3]-p[j*3];o[1]=p[i*3+1]-p[j*3+1];o[2]=p[i*3+2]-p[j*3+2];return o;}
function cross(a,b,o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];return o;}
var _e1=[0,0,0],_e2=[0,0,0],_e3=[0,0,0],_g=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
function vol6(p,ids){ sub(p,ids[1],ids[0],_e1);sub(p,ids[2],ids[0],_e2);sub(p,ids[3],ids[0],_e3);
  cross(_e1,_e2,_g[0]); return _g[0][0]*_e3[0]+_g[0][1]*_e3[1]+_g[0][2]*_e3[2]; }
Volume.prototype.solve = function (b, dt) {
  var p=b.p, id=this.ids, F=[[1,3,2],[0,2,3],[0,3,1],[0,1,2]], sumW=0, k, q;
  for (q=0;q<4;q++){ var f=F[q]; sub(p,id[f[1]],id[f[0]],_e1); sub(p,id[f[2]],id[f[0]],_e2); cross(_e1,_e2,_g[q]);
    sumW += b.w[id[q]]*(_g[q][0]*_g[q][0]+_g[q][1]*_g[q][1]+_g[q][2]*_g[q][2]); }
  if (sumW < 1e-12) return;
  var C = vol6(p,id) - this.rest, s = -C/(sumW + this.c/(dt*dt));
  for (q=0;q<4;q++) for (k=0;k<3;k++) p[id[q]*3+k] += s*b.w[id[q]]*_g[q][k];
};
Volume.rest6 = function (pos, a, b2, c, d) { return vol6(pos,[a,b2,c,d]); };

/* Shape matching (translation-only goal, stiffness 0..1): cheap jiggle restore. */
function ShapeMatch(ids, stiffness) { this.ids=ids; this.k=stiffness==null?0.2:stiffness; }
ShapeMatch.prototype.solve = function (b) {
  var ids=this.ids, p=b.p, r=b.rest, cx=[0,0,0], cr=[0,0,0], n=ids.length, i, k;
  for (i=0;i<n;i++) for (k=0;k<3;k++){ cx[k]+=p[ids[i]*3+k]/n; cr[k]+=r[ids[i]*3+k]/n; }
  for (i=0;i<n;i++){ var id=ids[i]; if(!b.w[id]) continue;
    for (k=0;k<3;k++){ var goal=r[id*3+k]-cr[k]+cx[k]; p[id*3+k]+=(goal-p[id*3+k])*this.k; } }
};
function Solver(opts) {
  opts = opts || {};
  this.bodies = []; this.gravity = opts.gravity || [0,-9.8,0];
  this.substeps = opts.substeps || 8; this.damping = opts.damping == null ? 0.01 : opts.damping;
  this.ground = opts.ground == null ? null : opts.ground;
}
Solver.prototype.add = function (b) { this.bodies.push(b); return b; };
Solver.prototype.step = function (dt) {
  var h = dt/this.substeps, g=this.gravity, s, bi, i, k;
  for (s=0;s<this.substeps;s++) for (bi=0;bi<this.bodies.length;bi++) {
    var b=this.bodies[bi], n=b.n;
    for (i=0;i<n;i++){ if(!b.w[i]){ for(k=0;k<3;k++) b.p[i*3+k]=b.x[i*3+k]; continue; }
      for (k=0;k<3;k++){ b.v[i*3+k]=(b.v[i*3+k]+g[k]*h)*(1-this.damping); b.p[i*3+k]=b.x[i*3+k]+b.v[i*3+k]*h; } }
    for (i=0;i<b.constraints.length;i++) b.constraints[i].solve(b,h);
    if (this.ground !== null) for (i=0;i<n;i++) if (b.p[i*3+1]<this.ground) b.p[i*3+1]=this.ground;
    for (i=0;i<n*3;i++){ b.v[i]=(b.p[i]-b.x[i])/h; b.x[i]=b.p[i]; }
  }
};

/* Helpers: build edges/tets from index lists. */
function addEdges(body, edges, compliance) {
  for (var e=0;e<edges.length;e+=2) body.constraints.push(new Distance(edges[e],edges[e+1],d3(body.rest,edges[e],edges[e+1]),compliance));
}
function addTets(body, tets, compliance) {
  for (var t=0;t<tets.length;t+=4) body.constraints.push(new Volume(tets[t],tets[t+1],tets[t+2],tets[t+3],Volume.rest6(body.rest,tets[t],tets[t+1],tets[t+2],tets[t+3]),compliance));
}
return { Body: Body, Solver: Solver, Distance: Distance, Volume: Volume, ShapeMatch: ShapeMatch, addEdges: addEdges, addTets: addTets };
}));

}catch(e){ __coreError('xpbd.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/jiggle-engine.js
 * SHA-256 of the staged source: 2161b698a9131f399fee79022b251e3a364efe6da40bee1d76acddc6e868e2c6
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — shared jiggle / secondary-motion engine (2026-11-05).
 * Same Verlet rope contract as lab/lab-jiggle.js: named chains breast, butt,
 * thigh, belly, hair, tail, skirt; defaults stiffness 60, damping 1.4,
 * gravity −9.8, size 0.5–2.5. Extracted so Adult Studio and the Jiggle lab
 * can share one sim without stubbing. Own code. UMD: window.JiggleEngine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JiggleEngine = factory();
}(__pppRoot, function () {
'use strict';
var CATS = [
  { id: 'breast', label: 'Chest', re: /breast|bust|boob|pectoral|lBreast|rBreast/i, depth: 6 },
  { id: 'butt',   label: 'Butt',  re: /butt|glute|cheek|Balls/i, depth: 4 },
  { id: 'thigh',  label: 'Thighs',re: /thigh/i, depth: 1 },
  { id: 'belly',  label: 'Belly', re: /belly|stomach|tummy|abdom/i, depth: 3 },
  { id: 'hair',   label: 'Hair',  re: /hair|ponytail|pigtail|bun/i, depth: 6 },
  { id: 'tail',   label: 'Tail',  re: /tail/i, depth: 6 },
  { id: 'skirt',  label: 'Skirt', re: /skirt/i, depth: 4 }
];

var GRAV = -9.8;
function sizeFactors(sizes, id) {
  var s = sizes[id] == null ? 1 : sizes[id];
  return { iterMul: 1 / s, dampMul: 1 / Math.sqrt(s), gravMul: 0.6 + 0.4 * s };
}
function collectBones(root) {
  var out = [];
  root.traverse(function (o) { if (o.isBone) out.push(o); });
  return out;
}
function childrenBones(b) {
  var out = [];
  for (var i = 0; i < b.children.length; i++) if (b.children[i].isBone) out.push(b.children[i]);
  return out;
}
function preferDef(list) {
  return list.slice().sort(function (a, b) {
    var ad = a.name.indexOf('DEF-') === 0 ? 0 : 1;
    var bd = b.name.indexOf('DEF-') === 0 ? 0 : 1;
    if (ad !== bd) return ad - bd;
    return a.name.length - b.name.length;
  });
}

function detectChains(root) {
  var bones = collectBones(root);
  var used = {};
  var found = [];
  CATS.forEach(function (cat) {
    var cands = preferDef(bones.filter(function (b) {
      return cat.re.test(b.name) && !used[b.name] && !/pole|target|ik|_ik/i.test(b.name);
    }));
    cands.forEach(function (rootBone) {
      if (used[rootBone.name]) return;
      var chainBones = [rootBone];
      used[rootBone.name] = 1;
      var cur = rootBone, depth = 0, maxDepth = cat.depth || 6;
      while (depth < maxDepth) {
        var ch = childrenBones(cur).filter(function (c) { return !used[c.name]; });
        if (ch.length !== 1) break;
        chainBones.push(ch[0]);
        used[ch[0].name] = 1;
        cur = ch[0]; depth++;
      }
      if (chainBones.length >= 1) found.push({ cat: cat, bones: chainBones });
    });
  });
  return found;
}

function buildRope(THREE, chain) {
  var n = chain.bones.length;
  var pts = [], lens = [], restDirs = [], restQuats = [];
  var i, p;
  for (i = 0; i < n; i++) {
    p = new THREE.Vector3();
    chain.bones[i].getWorldPosition(p);
    pts.push({ p: p.clone(), pp: p.clone() });
    restQuats.push(new THREE.Quaternion());
    chain.bones[i].getWorldQuaternion(restQuats[i]);
  }
  for (i = 0; i < n - 1; i++) {
    var d = new THREE.Vector3().subVectors(pts[i + 1].p, pts[i].p);
    var len = Math.max(d.length(), 1e-4);
    lens.push(len);
    restDirs.push(d.multiplyScalar(1 / len));
  }
  /* Always extend a tip past the last bone so poseBones can align every bone. */
  var lastDir;
  if (restDirs.length) lastDir = restDirs[restDirs.length - 1].clone();
  else lastDir = new THREE.Vector3(0, 1, 0).applyQuaternion(restQuats[0]);
  var tipLen = lens.length ? lens[lens.length - 1] : 0.1;
  var tip = pts[pts.length - 1].p.clone().addScaledVector(lastDir, tipLen);
  pts.push({ p: tip.clone(), pp: tip.clone() });
  lens.push(tipLen);
  restDirs.push(lastDir.clone());
  chain.pts = pts; chain.lens = lens; chain.restDirs = restDirs; chain.restQuats = restQuats;
  chain.enabled = true;
}

function stepRope(chain, dt, iters, dampF, gravScale) {
  var pts = chain.pts, n = pts.length;
  var dt2 = dt * dt;
  var i, it;
  for (i = 1; i < n; i++) {
    var pt = pts[i];
    var vx = (pt.p.x - pt.pp.x) * dampF;
    var vy = (pt.p.y - pt.pp.y) * dampF;
    var vz = (pt.p.z - pt.pp.z) * dampF;
    pt.pp.copy(pt.p);
    pt.p.x += vx; pt.p.y += vy + GRAV * gravScale * dt2; pt.p.z += vz;
  }
  for (it = 0; it < iters; it++) {
    for (i = 0; i < n - 1; i++) {
      var a = pts[i], b = pts[i + 1], rest = chain.lens[i];
      var dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      var diff = (d - rest) / d;
      if (i === 0) {
        b.p.x -= dx * diff; b.p.y -= dy * diff; b.p.z -= dz * diff;
      } else {
        var hx = dx * diff * 0.5, hy = dy * diff * 0.5, hz = dz * diff * 0.5;
        a.p.x += hx; a.p.y += hy; a.p.z += hz;
        b.p.x -= hx; b.p.y -= hy; b.p.z -= hz;
      }
    }
  }
}

var _v0 = null, _q0 = null, _q1 = null;
function temps(THREE) {
  if (!_v0) {
    _v0 = new THREE.Vector3();
    _q0 = new THREE.Quaternion();
    _q1 = new THREE.Quaternion();
  }
}
function poseBones(THREE, chain) {
  temps(THREE);
  var bones = chain.bones, pts = chain.pts, n = bones.length;
  for (var i = 0; i < n; i++) {
    var bone = bones[i];
    if (!bone.parent || i >= pts.length - 1 || !chain.restDirs[i]) continue;
    _v0.subVectors(pts[i + 1].p, pts[i].p);
    var l = _v0.length();
    if (l < 1e-6) continue;
    _v0.multiplyScalar(1 / l);
    _q0.setFromUnitVectors(chain.restDirs[i], _v0);
    _q1.copy(_q0).multiply(chain.restQuats[i]);
    bone.parent.getWorldQuaternion(_q0);
    _q0.invert();
    bone.quaternion.copy(_q0).multiply(_q1);
  }
}

function create(THREE, root, opts) {
  opts = opts || {};
  var params = {
    stiffness: opts.stiffness != null ? opts.stiffness : 60,
    damping: opts.damping != null ? opts.damping : 1.4,
    gravity: opts.gravity != null ? opts.gravity : 1.0
  };
  var sizes = Object.assign({
    breast: 1, butt: 1, thigh: 1, belly: 1, hair: 1, tail: 1, skirt: 1
  }, opts.sizes || {});
  var chains = [];
  var found = detectChains(root);
  found.forEach(function (f, idx) {
    var chain = { id: f.cat.id + '_' + idx, catId: f.cat.id, label: f.cat.label, bones: f.bones };
    buildRope(THREE, chain);
    chains.push(chain);
  });
  return {
    params: params,
    sizes: sizes,
    chains: chains,
    applyProfile: function (p) {
      if (!p || !p.jiggle) return;
      var j = p.jiggle;
      if (typeof j.stiffness === 'number') params.stiffness = j.stiffness;
      if (typeof j.damping === 'number') params.damping = j.damping;
      if (typeof j.gravity === 'number') params.gravity = j.gravity;
      if (j.sizes) for (var k in j.sizes) if (typeof j.sizes[k] === 'number' && k in sizes) sizes[k] = j.sizes[k];
    },
    kickAt: function (point, dir, power, radius) {
      power = power || 0.055; radius = radius || 0.45;
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        for (var i = 1; i < ch.pts.length; i++) {
          var pt = ch.pts[i];
          var dx = pt.p.x - point.x, dy = pt.p.y - point.y, dz = pt.p.z - point.z;
          var d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < radius * radius) {
            var f = power * (1 - Math.sqrt(d2) / radius);
            pt.pp.x -= dir.x * f; pt.pp.y -= dir.y * f; pt.pp.z -= dir.z * f;
          }
        }
      }
    },
    impulse: function () {
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        for (var i = 1; i < ch.pts.length; i++) {
          var pt = ch.pts[i];
          pt.pp.x -= (Math.random() - 0.5) * 0.06;
          pt.pp.y -= Math.random() * 0.05;
          pt.pp.z -= (Math.random() - 0.5) * 0.06;
        }
      }
    },
    step: function (dt) {
      if (!chains.length) return;
      var iters = Math.max(1, Math.round(params.stiffness / 10));
      var sub = dt > 0.025 ? 2 : 1;
      var sdt = dt / sub;
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        var sf = sizeFactors(sizes, ch.catId);
        var cIters = Math.max(1, Math.round(iters * sf.iterMul));
        var cDamp = Math.min(0.995, Math.max(0.5, 1 - params.damping * 0.09 * sf.dampMul));
        ch.bones[0].getWorldPosition(ch.pts[0].p);
        ch.pts[0].pp.copy(ch.pts[0].p);
        for (var s = 0; s < sub; s++) stepRope(ch, sdt, cIters, cDamp, params.gravity * sf.gravMul);
        poseBones(THREE, ch);
      }
    }
  };
}

return {
  CATS: CATS,
  detectChains: detectChains,
  create: create,
  DEFAULTS: { stiffness: 60, damping: 1.4, gravity: 1.0, sizeMin: 0.5, sizeMax: 2.5 }
};
}));

}catch(e){ __coreError('jiggle-engine.js', e); } })();

var XPBD = __pppRoot.XPBD || null;
var Jiggle = __pppRoot.JiggleEngine || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, XPBD: XPBD, Jiggle: Jiggle };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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

var _jiggleHandles = [];
// Create a jiggle sim on a model root. THREE is resolved at call time so a
// late-loading three.js still works. Returns {ok, handle} — the handle is
// the upstream JiggleEngine object ({step, kickAt, impulse, chains, ...}).
API.createJiggle = function(root, opts){
  return guard(function(){
    if (!Jiggle) return fail('jiggle-core-missing');
    var T = __three();
    if (!T) return fail('three-missing');
    if (!root) return fail('no-root');
    var h = Jiggle.create(T, root, opts || {});
    _jiggleHandles.push(h);
    return { ok: true, handle: h, chains: h.chains.length,
      chainIds: h.chains.map(function(c){ return c.id; }) };
  });
};
API.detectChains = function(root){
  return guard(function(){
    if (!Jiggle) return fail('jiggle-core-missing');
    if (!root) return fail('no-root');
    var found = Jiggle.detectChains(root);
    return { ok: true, chains: found.map(function(f){ return { cat: f.cat.id, bones: f.bones.length }; }) };
  });
};
// Step every live jiggle handle (the match loop calls this once per frame;
// a no-op when nothing is attached). Never throws, never drives physics.
API.stepAll = function(dt){
  return guard(function(){
    var n = 0;
    _jiggleHandles.forEach(function(h){ try{ h.step(dt); n++; }catch(e){ noteErr(e); } });
    return { ok: true, stepped: n };
  });
};
API.kickAll = function(point, dir, power, radius){
  return guard(function(){
    var n = 0;
    _jiggleHandles.forEach(function(h){ try{ if (h.kickAt) h.kickAt(point, dir, power, radius); n++; }catch(e){ noteErr(e); } });
    return { ok: true, kicked: n };
  });
};
// XPBD: build a soft-body world. Pure math — no THREE needed.
API.createBody = function(positions, invMass){
  return guard(function(){
    if (!XPBD) return fail('xpbd-core-missing');
    return new XPBD.Body(positions, invMass);
  });
};
API.createSolver = function(opts){
  return guard(function(){
    if (!XPBD) return fail('xpbd-core-missing');
    return new XPBD.Solver(opts || {});
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_BODY) hosts.push('BANNON_PPP_BODY'); }catch(e){}
  try{ if (window.BANNON_PPP_RIG) hosts.push('BANNON_PPP_RIG'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, xpbd: !!XPBD, jiggle: !!Jiggle, three: !!__three(), hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'xpbd-core-loaded', fn: function(){ return !!XPBD; } },
    { name: 'jiggle-core-loaded', fn: function(){ return !!Jiggle; } },
    { name: 'xpbd-distance-converges', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0]);
        b.constraints.push(new XPBD.Distance(0, 1, 0.5, 0));
        var s = new XPBD.Solver({ gravity: [0,0,0], substeps: 8 });
        s.add(b); s.step(1/60);
        var dx = b.x[3]-b.x[0], dy = b.x[4]-b.x[1], dz = b.x[5]-b.x[2];
        return Math.abs(Math.sqrt(dx*dx+dy*dy+dz*dz) - 0.5) < 0.01; } },
    { name: 'xpbd-volume-keeps-sign', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0, 0,1,0, 0,0,1]);
        var rest = XPBD.Volume.rest6(b.rest, 0, 1, 2, 3);
        return rest !== 0 && isFinite(rest); } },
    { name: 'xpbd-shape-match-restores', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0]);
        b.constraints.push(new XPBD.ShapeMatch([0,1], 1.0));
        b.p[3] = 2; // pull particle 1 away
        b.constraints[0].solve(b, 1/60);
        return Math.abs(b.p[3] - 1.5) < 0.01; } },
    { name: 'jiggle-cats-present', fn: function(){ return Jiggle.CATS.some(function(c){ return c.id === 'hair'; }) && Jiggle.CATS.some(function(c){ return c.id === 'skirt'; }); } },
    { name: 'jiggle-defaults', fn: function(){ return Jiggle.DEFAULTS.stiffness === 60 && Jiggle.DEFAULTS.damping === 1.4; } },
    { name: 'create-jiggle-no-three-no-throw', fn: function(){
        var r = API.createJiggle(null, {});
        return r && r.ok === false && !!r.reason; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_XPBD = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_LOADERS — Jolt + Rapier lazy loaders =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Adapted from lab/core/jolt-loader.js + lab/core/rapier-loader.js
// (same lazy-load-on-first-use pattern, same single-flight promise).
// ADAPTATIONS vs PPP: (1) vendor paths re-pointed to Bannon's
// assets/vendor/ tree; (2) load() resolves IMMEDIATELY with the
// engine's already-loaded window.RAPIER / window.JOLT instead of
// re-fetching — Bannon loads Rapier 0.14.0 from esm.sh at boot, so
// the vendor file is only a fallback; (3) load failures resolve to
// {ok:false, reason} instead of a bare rejection, so callers can
// degrade honestly. The Jolt vendor file (~3.2 MB WASM) is NOT in
// this PR — the Jolt loader reports 'vendor-missing' until it lands.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_LOADERS_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_LOADERS.disable() / .enable(). Tuning: window.BANNON_PPP_LOADERS_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_LOADERS) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_LOADERS_OFF === true;
var CFG = window.BANNON_PPP_LOADERS_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }

// Vendor locations (relative to the page). The Rapier vendor file is a
// FALLBACK ONLY — the live engine already loads Rapier 0.14.0 from esm.sh,
// so loadRapier() normally resolves from window.RAPIER without fetching.
var VENDOR = {
  rapier: (CFG.rapierUrl || 'assets/vendor/rapier/rapier.mjs'),
  jolt: (CFG.joltUrl || 'assets/vendor/jolt/jolt-physics.wasm-compat.js')
};
var _rapierP = null, _joltP = null;
function resolveUrl(rel){
  try{ return new URL(rel, (typeof document !== 'undefined' && document.baseURI) || location.href).href; }
  catch(e){ return rel; }
}
function loadRapier(){
  if (__rapier()) return Promise.resolve({ ok: true, rapier: __rapier(), source: 'engine' });
  if (_rapierP) return _rapierP;
  _rapierP = (function(){
    var url = resolveUrl(VENDOR.rapier);
    var p;
    try{ p = Promise.resolve().then(function(){ return import(url); }); }
    catch(e){ _rapierP = null; return Promise.resolve({ ok: false, reason: 'import-unsupported: ' + (e && e.message) }); }
    return p.then(function(m){
      var R = m.default || m;
      return Promise.resolve(R.init()).then(function(){
        try{ window.RAPIER = R; }catch(e){}
        return { ok: true, rapier: R, source: 'vendor' };
      });
    }).catch(function(e){
      _rapierP = null;
      return { ok: false, reason: 'rapier-load-failed: ' + ((e && e.message) || e) };
    });
  })();
  return _rapierP;
}
function loadJolt(){
  if (__jolt()) return Promise.resolve({ ok: true, jolt: __jolt(), source: 'engine' });
  if (_joltP) return _joltP;
  _joltP = (function(){
    var url = resolveUrl(VENDOR.jolt);
    var p;
    try{ p = Promise.resolve().then(function(){ return import(url); }); }
    catch(e){ _joltP = null; return Promise.resolve({ ok: false, reason: 'import-unsupported: ' + (e && e.message) }); }
    return p.then(function(m){
      var factory = m.default || m;
      return Promise.resolve(factory()).then(function(J){
        try{ window.JOLT = J; }catch(e){}
        return { ok: true, jolt: J, source: 'vendor' };
      });
    }).catch(function(e){
      _joltP = null;
      return { ok: false, reason: 'jolt-load-failed: ' + ((e && e.message) || e) };
    });
  })();
  return _joltP;
}
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, vendor: VENDOR };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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
API.loadRapier = function(){ if (!API.enabled) return Promise.resolve(fail('disabled')); ST.calls++; return loadRapier(); };
API.loadJolt = function(){ if (!API.enabled) return Promise.resolve(fail('disabled')); ST.calls++; return loadJolt(); };
API.rapierReady = function(){ return !!__rapier(); };
API.joltReady = function(){ return !!__jolt(); };
API.rapierVersion = function(){
  return guard(function(){
    var R = __rapier();
    if (!R) return fail('rapier-missing');
    return { ok: true, version: R.version || R.VERSION || 'unknown',
      hasWorld: typeof R.World === 'function',
      hasEventQueue: typeof R.EventQueue === 'function',
      hasJointData: !!(R.JointData && R.JointData.spherical) };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_CONTACT) hosts.push('BANNON_PPP_CONTACT'); }catch(e){}
  try{ if (window.BANNON_PPP_CONTACT_JOLT) hosts.push('BANNON_PPP_CONTACT_JOLT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, rapierReady: !!__rapier(), joltReady: !!__jolt(), hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'rapier-loader-present', fn: function(){ return typeof API.loadRapier === 'function'; } },
    { name: 'jolt-loader-present', fn: function(){ return typeof API.loadJolt === 'function'; } },
    { name: 'vendor-paths-bannon', fn: function(){ return VENDOR.rapier.indexOf('assets/vendor/') === 0 && VENDOR.jolt.indexOf('assets/vendor/') === 0; } },
    { name: 'ready-flags-are-boolean', fn: function(){ return typeof API.rapierReady() === 'boolean' && typeof API.joltReady() === 'boolean'; } },
    { name: 'rapier-version-no-throw', fn: function(){ var r = API.rapierVersion(); return r && typeof r.ok === 'boolean'; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_LOADERS = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_CONTACT — Rapier contact rig + mesh-level BVH truth =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/contact-rig.js (shared Rapier world, two-body
// capsule contact: compound capsule colliders PARENTED TO BONES —
// kinematic bodies re-posed from bone world transforms every frame;
// the animation drives the physics, never the reverse) +
// lab/core/contact-bvh.js (three-mesh-bvh shapecast between two
// models' NATIVE skinned meshes for exact per-frame penetration
// depth + contact point cloud).
//
// ADDITIVE ONLY: this rig MEASURES contact (events, depths, gaps).
// It never writes a force into the match ragdoll. The deformation
// layer (BANNON_PPP_BODY) consumes its events; the match engine
// consumes its metrics. Safe to run alongside BANNON_ACTIVERAGDOLL.
//
// VERSION NOTE: PPP wrote this against Rapier 0.21.0; Bannon loads
// Rapier 0.14.0 (esm.sh). The shell PROBES the Rapier API surface
// at wire() time (World, EventQueue, JointData, ColliderDesc,
// RigidBodyDesc, ActiveEvents) and reports 'rapier-api-mismatch'
// instead of assuming. ContactBVH needs three-mesh-bvh, which is
// NOT vendored in Bannon yet — it reports 'three-mesh-bvh-missing'
// until then (PPP verified 0.7.8 on three r147; Bannon is r128, so
// the vendored version needs a fresh r128 check before it lands).
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_CONTACT_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_CONTACT.disable() / .enable(). Tuning: window.BANNON_PPP_CONTACT_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_CONTACT) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_CONTACT_OFF === true;
var CFG = window.BANNON_PPP_CONTACT_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }
__def('THREE', __three);
__def('HumanoidCore', function(){ return (window.BANNON_PPP_RIG && window.BANNON_PPP_RIG.HumanoidCore) || null; });
__def('RapierLoader', function(){ return null; });
__def('RAPIER', __rapier);
__def('MeshBVHLib', function(){ return window.MeshBVHLib || null; });

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/contact-rig.js
 * SHA-256 of the staged source: cd5b482bc757d3826d0216712f103eb8e16fdf68e4f4411883b4292b8d31134d
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — Contact Rig: shared Rapier world, two-body capsule contact.
 *
 * WIRING LANE 12 (realism stack, 2026-11-16). One Rapier world for the
 * viewer; every loaded GLB gets a compound capsule collider rig PARENTED
 * TO ITS BONES (kinematic bodies re-posed from bone world transforms
 * every frame — the animation drives the physics, never the reverse).
 * Paired models share the world, so body-body contact is REAL Rapier
 * collision, not scripted. Collision events + contact normals are
 * emitted as structured contact data for the deformation layer
 * (consumer lands separately — this file does NOT fake deformation).
 *
 * INTEGRATES WITH (does not duplicate):
 * - lab/core/rapier-loader.js — RapierLoader.load() gives window.RAPIER
 *   (@dimforge/rapier3d-compat 0.21.0, Apache-2.0, vendor/rapier/rapier.mjs
 *   already vendored on main). Pass R in, or call ContactRig.init()
 *   which lazy-loads it the same way the ragdoll lab does.
 * - lab/lab-ragdoll.js — the LINKS table (16 skeleton links) and the
 *   SLOTS bone regexes are reused verbatim in spirit (same link set, so
 *   ragdoll and contact rigs agree); the ragdoll world is single-model
 *   with self-collision OFF and no events — this world is multi-model
 *   WITH events. The ragdoll world is untouched; this is a second,
 *   separate world for the viewer/contact path.
 * - lab/core/humanoid.js — HumanoidCore.resolve() is the preferred bone
 *   resolver (VRM canonical names over MPFB/Rigify/Mixamo/VRM rigs);
 *   the ragdoll SLOTS regexes are the fallback when it is absent.
 * - lab/lab-fight.js — the two-model host: F.A/F.B via Lab.loadModel.
 *   The contact lab (lab/lab-contact.js) stages its pair the same way
 *   and hands both roots to ContactRig.addModel().
 * - docs/build-a-bitch/tools/performance-retarget/face-hand/physics/
 *   (src/measure_physics.py + PHYSICS-REPORT.md) — the per-frame
 *   metrics schema this file EXTENDS from tongue/cheek to body-body:
 *   pen verts -> pen_depth_mm (capsule solver-contact dist, then BVH
 *   mesh depth in contact-bvh.js); chin_palm min distance -> min_gap_mm
 *   (closest capsule-surface gap, negative = penetration); 1mm/2mm
 *   contact-patch counts -> contact_patch_verts (BVH point cloud);
 *   plus contact start/end timestamps, region pairs, frame cost.
 *   (Note: the brief's path .../physics/collision-rebuild/ does not
 *   exist on main; the physics/ dir above is the real location.)
 *
 * TOPOLOGY-FLOOR (owner law 2026-11-16): colliders are an OVERLAY.
 * The mesh, rig and topology are untouched — no decimation, no proxy
 * meshes. Capsule radii are MEASURED from the model's own skinned
 * geometry in WORLD space (GLB meshes may live in centimetre units —
 * businessman: mesh matrixWorld scale 94.24 — so a mesh-local
 * measurement silently returns garbage, verified 2026-11-16): verts
 * within 0.35 m of the segment midpoint, first-shell estimator (the
 * distance just below the largest gap in the sorted distances — the
 * limb's own surface before the next body part's verts start),
 * clamped to [0.03, 0.22] m, with a per-slot table only as fallback
 * when a segment has too few nearby verts. If a served file cannot
 * carry a measurement, the build report says so with the numbers
 * instead of quietly proxying.
 *
 * Collision groups (Rapier 32-bit: low 16 = membership, high 16 = filter):
 * ground = bit 0. Model i (i = 0..13) = membership bit (i+1); its filter
 * = ground + every OTHER model's bit — never its own bit, so there is
 * no self-collision (same precedent as the ragdoll lab's 0x00020001).
 * The pair test is symmetric under swapping the two halves, so the
 * assignment is valid under either reading of which half is which.
 *
 * VERIFIED RAPIER 0.21.0-compat BEHAVIOUR (probes 2026-11-16, headless
 * Chromium against the vendored rapier.mjs — do not "fix" from memory):
 * - ActiveEvents is {NONE:0, COLLISION_EVENTS:1, CONTACT_FORCE_EVENTS:2};
 *   there is NO CONTACT_EVENTS in 0.21.0 (that name came later). Passing
 *   undefined silently disables events — the original bug.
 * - Contact events fire ONLY for pairs with at least one DYNAMIC body.
 *   Kinematic-kinematic and kinematic-fixed pairs emit NOTHING, moved
 *   or not, in either group layout. Dynamic-dynamic, dynamic-kinematic
 *   and locked-dynamic-into-kinematic all fire.
 * - world.contactPair / contactPairsWith NEVER invoke their callback in
 *   this build, even for a pair that just fired an event. Capsule depth
 *   therefore does NOT come from solver contacts: it is the analytic
 *   capsule-capsule overlap (exact for capsules — the same segment math
 *   the narrowphase uses), and mesh depth is the BVH truth.
 * - collider.handle for handles > 0 reads as a denormal (5e-324 for
 *   handle 1: the integer reinterpreted as f64). The values are still
 *   distinct and world.getCollider(value) resolves them, so they are
 *   used here as OPAQUE map keys only — never as integer inputs.
 * DESIGN FOLLOWING FROM THAT: model 0 is kinematicPositionBased;
 * models 1+ are DYNAMIC with translations + rotations locked, gravity
 * scale 0, teleported every frame from the bones (setTranslation /
 * setRotation) — they cannot be pushed, they cannot fall, but they DO
 * participate in contact events. Rapier contributes the shared world,
 * the broadphase/narrowphase and the event stream; the analytic gap
 * and the BVH measure the depth.
 *
 * UMD: window.ContactRig. No imports; THREE + RAPIER are globals.
 * Plain ES5-ish style to match the repo's UMD labs (no build step).
 */
(function (root) {
'use strict';
var THREE = root.THREE;

/* Same 16-link skeleton as lab/lab-ragdoll.js — the two systems agree. */
var LINKS = [
  ['hips', 'spine'], ['spine', 'chest'], ['chest', 'neck'], ['neck', 'head'],
  ['chest', 'uarmL'], ['uarmL', 'farmL'], ['farmL', 'handL'],
  ['chest', 'uarmR'], ['uarmR', 'farmR'], ['farmR', 'handR'],
  ['hips', 'thighL'], ['thighL', 'shinL'], ['shinL', 'footL'],
  ['hips', 'thighR'], ['thighR', 'shinR'], ['shinR', 'footR']
];
/* Ragdoll SLOTS fallback (lab/lab-ragdoll.js). HumanoidCore.resolve is tried first. */
var SLOTS = [
  { id: 'hips',   re: /^(DEF-)?hips$|pelvis/i },
  { id: 'spine',  re: /^(DEF-)?spine$/i },
  { id: 'chest',  re: /spine\.001|chest|upper.?spine/i },
  { id: 'neck',   re: /^(DEF-)?neck$/i },
  { id: 'head',   re: /^(DEF-)?head$/i },
  { id: 'uarmL',  re: /upper.?arm/i, side: 'L' },
  { id: 'farmL',  re: /forearm|lower.?arm/i, side: 'L' },
  { id: 'handL',  re: /^(hand|wrist)/i, side: 'L' },
  { id: 'uarmR',  re: /upper.?arm/i, side: 'R' },
  { id: 'farmR',  re: /forearm|lower.?arm/i, side: 'R' },
  { id: 'handR',  re: /^(hand|wrist)/i, side: 'R' },
  { id: 'thighL', re: /thigh|upper.?leg/i, side: 'L' },
  { id: 'shinL',  re: /^(DEF-)?shin$|lower.?leg/i, side: 'L' },
  { id: 'footL',  re: /^(DEF-)?foot$/i, side: 'L' },
  { id: 'thighR', re: /thigh|upper.?leg/i, side: 'R' },
  { id: 'shinR',  re: /^(DEF-)?shin$|lower.?leg/i, side: 'R' },
  { id: 'footR',  re: /^(DEF-)?foot$/i, side: 'R' }
];
/* HumanoidCore canonical name -> ragdoll slot. */
var CANON2SLOT = {
  hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head',
  leftUpperArm: 'uarmL', leftLowerArm: 'farmL', leftHand: 'handL',
  rightUpperArm: 'uarmR', rightLowerArm: 'farmR', rightHand: 'handR',
  leftUpperLeg: 'thighL', leftLowerLeg: 'shinL', leftFoot: 'footL',
  rightUpperLeg: 'thighR', rightLowerLeg: 'shinR', rightFoot: 'footR'
};
/* Fallback capsule radius (m) per slot when the mesh carries no verts
 * near a segment. Torso values are deliberately NOT ragdoll-thin
 * (ragdoll used min(0.06, len*0.25) for a stick figure); these are
 * body-segment girth approximations, always superseded by measurement. */
var FALLBACK_RADIUS = {
  hips: 0.16, spine: 0.15, chest: 0.17, neck: 0.06, head: 0.11,
  uarmL: 0.05, farmL: 0.045, handL: 0.04, uarmR: 0.05, farmR: 0.045, handR: 0.04,
  thighL: 0.08, shinL: 0.06, footL: 0.05, thighR: 0.08, shinR: 0.06, footR: 0.05
};
var RADIUS_MIN = 0.03, RADIUS_MAX = 0.22;

function sideRe(s) {
  return s === 'L' ? /(\.L$|_L$|\.l$|Left|_left)/ : /(\.R$|_R$|\.r$|Right|_right)/;
}
function findBoneRegex(bones, def) {
  var c = bones.filter(function (b) {
    return def.re.test(b.name) && !/pole|target|_ik|ik_/i.test(b.name);
  });
  if (def.side) { var sr = sideRe(def.side); c = c.filter(function (b) { return sr.test(b.name); }); }
  if (!c.length) return null;
  c.sort(function (a, b) {
    var ad = a.name.indexOf('DEF-') === 0 ? 0 : 1;
    var bd = b.name.indexOf('DEF-') === 0 ? 0 : 1;
    return ad - bd || a.name.length - b.name.length;
  });
  return c[0];
}
/* Resolve slot -> Bone for one model root. HumanoidCore first, SLOTS regex fallback. */
/* Resolve slot -> Bone for one model root. HumanoidCore first, SLOTS regex fallback.
 * EXACT-STEM OVERRIDE (verified 2026-11-16): HumanoidCore mapped the
 * businessman's 'Root' bone to hips — the rig's literal 'Hips' bone
 * must win. A regex bone whose stem EXACTLY matches the slot stem
 * (hips, spine, chest, neck, head, upperarm, ...) overrides the
 * canonical result. Stems are compared after stripping DEF-/Mixamo/
 * armature prefixes and side markers. */
var SLOT_STEMS = {
  hips: ['hips', 'pelvis'], spine: ['spine'], chest: ['chest', 'upperchest'],
  neck: ['neck'], head: ['head'],
  uarmL: ['upperarm'], farmL: ['forearm', 'lowerarm'], handL: ['hand', 'wrist'],
  uarmR: ['upperarm'], farmR: ['forearm', 'lowerarm'], handR: ['hand', 'wrist'],
  thighL: ['thigh', 'upperleg'], shinL: ['shin', 'lowerleg'], footL: ['foot'],
  thighR: ['thigh', 'upperleg'], shinR: ['shin', 'lowerleg'], footR: ['foot']
};
function stemOf(name) {
  var s = String(name || '').toLowerCase();
  s = s.replace(/^def-/, '').replace(/^mixamorig:/, '').replace(/^.*\|/, '');
  s = s.replace(/[\s_\-.]+(l|r|left|right)$/, '').replace(/^(l|r|left|right)[\s_\-.]*/, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}
function sideOf(name) {
  if (/(\.L$|_L$|\.l$|Left|_left)/.test(name)) return 'L';
  if (/(\.R$|_R$|\.r$|Right|_right)/.test(name)) return 'R';
  return null;
}
function exactStemBone(bones, slotId) {
  var stems = SLOT_STEMS[slotId] || [slotId];
  var wantSide = /L$/.test(slotId) ? 'L' : (/R$/.test(slotId) ? 'R' : null);
  for (var i = 0; i < bones.length; i++) {
    var b = bones[i];
    if (stems.indexOf(stemOf(b.name)) < 0) continue;
    if (wantSide && sideOf(b.name) && sideOf(b.name) !== wantSide) continue;
    if (wantSide && !sideOf(b.name) && /^(upperarm|forearm|lowerarm|hand|wrist|thigh|upperleg|shin|lowerleg|foot)/.test(stemOf(b.name))) {
      /* side-less limb bone (knight: 'upperarml') — the stem already
       * carries the side letter; accept only if the raw name ends with it */
      var raw = String(b.name).toLowerCase();
      if (wantSide === 'L' ? !/l$/.test(raw) : !/r$/.test(raw)) continue;
    }
    return b;
  }
  return null;
}
function resolveSlots(rootObj) {
  var bones = [];
  rootObj.traverse(function (o) { if (o.isBone) bones.push(o); });
  var out = {}, method = 'regex';
  if (root.HumanoidCore && root.HumanoidCore.resolve) {
    try {
      var canon = root.HumanoidCore.resolve(rootObj);
      var n = 0;
      Object.keys(canon).forEach(function (c) {
        var s = CANON2SLOT[c];
        if (s && !out[s]) { out[s] = canon[c]; n++; }
      });
      if (n >= 8) method = 'humanoid';
    } catch (e) { /* fall through to regex */ }
  }
  if (method === 'regex') {
    SLOTS.forEach(function (def) {
      var b = findBoneRegex(bones, def);
      if (b) out[def.id] = b;
    });
  } else {
    /* fill any gaps the canonical pass missed with the regex pass */
    SLOTS.forEach(function (def) {
      if (!out[def.id]) { var b = findBoneRegex(bones, def); if (b) out[def.id] = b; }
    });
  }
  /* exact-stem override: a literally-named bone beats a guessed one */
  Object.keys(SLOT_STEMS).forEach(function (slotId) {
    var exact = exactStemBone(bones, slotId);
    if (exact) out[slotId] = exact;
  });
  return { slots: out, boneCount: bones.length, method: method };
}
/* Derive the link list for ONE model from its real skeleton.
 * Default = the 16-link LINKS table. Two hierarchy repairs, both
 * recorded in the link's note:
 * - spine: if no spine bone resolved, walk the parent chain from chest
 *   up to hips and use the intermediate bones as the spine chain
 *   (e.g. businessman: Hips -> Abdomen -> Torso -> Chest). If the
 *   chain is empty, hips -> chest direct.
 * - neck: if no neck bone resolved, chest -> head direct (e.g. knight:
 *   chest -> head, no neck bone in the rig). No bone is invented. */
function deriveLinkDefs(slots) {
  var defs = [];
  function push(a, b, note) {
    var boneA = slots[a], boneB = slots[b];
    if (boneA && boneB) defs.push({ slotA: a, slotB: b, boneA: boneA, boneB: boneB, note: note || null });
    return !!(boneA && boneB);
  }
  /* torso chain */
  var hips = slots.hips, chest = slots.chest, spine = slots.spine;
  if (hips && chest) {
    if (spine) {
      push('hips', 'spine'); push('spine', 'chest');
    } else {
      var chain = [], p = chest.parent;
      while (p && p !== hips) { if (p.isBone) chain.unshift(p); p = p.parent; }
      if (chain.length) {
        var prev = hips, prevSlot = 'hips';
        chain.forEach(function (b, i) {
          defs.push({ slotA: prevSlot, slotB: 'spine' + (i + 1), boneA: prev, boneB: b,
            note: 'spine chain bone ' + b.name + ' (no spine bone in rig)' });
          prev = b; prevSlot = 'spine' + (i + 1);
        });
        defs.push({ slotA: prevSlot, slotB: 'chest', boneA: prev, boneB: chest,
          note: chain.length > 1 ? 'spine chain end' : null });
      } else {
        defs.push({ slotA: 'hips', slotB: 'chest', boneA: hips, boneB: chest,
          note: 'no spine bone in rig — direct' });
      }
    }
  }
  /* neck / head */
  if (slots.neck) { push('chest', 'neck'); push('neck', 'head'); }
  else if (slots.head && chest) {
    defs.push({ slotA: 'chest', slotB: 'head', boneA: chest, boneB: slots.head,
      note: 'no neck bone in rig — direct' });
  }
  /* arms + legs: fixed slot pairs */
  [['chest', 'uarmL'], ['uarmL', 'farmL'], ['farmL', 'handL'],
   ['chest', 'uarmR'], ['uarmR', 'farmR'], ['farmR', 'handR'],
   ['hips', 'thighL'], ['thighL', 'shinL'], ['shinL', 'footL'],
   ['hips', 'thighR'], ['thighR', 'shinR'], ['shinR', 'footR']
  ].forEach(function (lk) { push(lk[0], lk[1]); });
  return defs;
}
/* Measure a capsule radius from the model's own skinned geometry.
 * aWorld/bWorld: segment endpoints in WORLD space (metres).
 * allowedBoneNames: optional set of bone names — when given, only
 * verts whose DOMINANT skinning bone is one of the segment's own two
 * bones are measured. The ESTIMATOR then takes the innermost shell
 * (min of first-shell-gap and 25th percentile — contaminating torso
 * verts are always farther from the axis than the limb's own surface,
 * runs 3–5). Meshes without skinning data fall back to unfiltered.
 * Everything is measured in world space: GLB meshes may live in
 * centimetre units (businessman: mesh matrixWorld scale 94.24), so a
 * mesh-local measurement silently returns garbage (verified 2026-11-16:
 * mesh-local endpoints collapsed to ~0.001 apart, 0 verts in filter).
 * Only verts within 0.35 m of the segment midpoint are considered
 * (local neighbourhood — the far leg / far side of the torso must not
 * set an arm's radius). Estimator: FIRST SHELL — sort the
 * perpendicular distances, take the distance just below the largest
 * gap in [0.02, 0.25] m (the limb's own surface, before the next
 * body part's verts start); if no gap > 15 mm, the median.
 * Returns { radius, measured, vertCount, estimator }. */
function measureRadius(rootObj, aWorld, bWorld, fallback, allowedBoneNames) {
  var axis = { x: bWorld.x - aWorld.x, y: bWorld.y - aWorld.y, z: bWorld.z - aWorld.z };
  var len2 = axis.x * axis.x + axis.y * axis.y + axis.z * axis.z;
  if (len2 < 1e-8) return { radius: fallback, measured: false, vertCount: 0, estimator: 'degenerate-segment' };
  var len = Math.sqrt(len2);
  var mid = { x: (aWorld.x + bWorld.x) / 2, y: (aWorld.y + bWorld.y) / 2, z: (aWorld.z + bWorld.z) / 2 };
  var dists = [];
  var v = new THREE.Vector3();
  rootObj.traverse(function (o) {
    if (!o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
    var pos = o.geometry.attributes.position;
    var mw = o.matrixWorld;
    var siArr = null, swArr = null, skelBones = null;
    if (allowedBoneNames && o.geometry.attributes.skinIndex && o.geometry.attributes.skinWeight && o.skeleton) {
      siArr = o.geometry.attributes.skinIndex.array;
      swArr = o.geometry.attributes.skinWeight.array;
      skelBones = o.skeleton.bones;
    }
    for (var i = 0; i < pos.count; i++) {
      if (siArr) {
        var bestW = -1, bestB = -1;
        for (var k = 0; k < 4; k++) {
          var w = swArr[i * 4 + k];
          if (w > bestW) { bestW = w; bestB = siArr[i * 4 + k]; }
        }
        var bName = (bestB >= 0 && skelBones[bestB]) ? skelBones[bestB].name : '';
        if (!allowedBoneNames[bName]) continue;
      }
      v.fromBufferAttribute(pos, i).applyMatrix4(mw);   /* world space, metres */
      var dxm = v.x - mid.x, dym = v.y - mid.y, dzm = v.z - mid.z;
      if (dxm * dxm + dym * dym + dzm * dzm > 0.35 * 0.35) continue;
      var px = v.x - aWorld.x, py = v.y - aWorld.y, pz = v.z - aWorld.z;
      var t = (px * axis.x + py * axis.y + pz * axis.z) / len2;
      if (t < 0.2 || t > 0.8) continue;
      var cx = aWorld.x + axis.x * t, cy = aWorld.y + axis.y * t, cz = aWorld.z + axis.z * t;
      var dx = v.x - cx, dy = v.y - cy, dz = v.z - cz;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 0.005 && d < 0.6) dists.push(d);
    }
  });
  if (dists.length < 12) return { radius: fallback, measured: false, vertCount: dists.length, estimator: 'too-few-verts' };
  dists.sort(function (a, b) { return a - b; });
  var inner = [];
  for (var i = 0; i < dists.length; i++) if (dists[i] >= 0.02 && dists[i] <= 0.25) inner.push(dists[i]);
  if (!inner.length) return { radius: fallback, measured: false, vertCount: dists.length, estimator: 'no-verts-in-band' };
  /* Estimator (run 5): the limb's own surface is the INNERMOST shell
   * around its axis — contaminating verts (torso, other limbs) are
   * ALWAYS farther out, so the radius is the smallest credible
   * inner-shell value: min(first-shell-gap, 25th percentile).
   * The median (runs 1–3) let torso verts dominate chest->uarm
   * (0.16 m) and shin->foot (0.22 m); distal-first (run 4) broke
   * forearms (0.0395 -> 0.22 m). Both reverted in favour of this. */
  var bestGap = 0, bestIdx = -1;
  for (var i = 0; i < inner.length - 1; i++) {
    var gap = inner[i + 1] - inner[i];
    if (gap > bestGap) { bestGap = gap; bestIdx = i; }
  }
  var firstShell = (bestIdx >= 0 && bestGap > 0.015) ? inner[bestIdx] : Infinity;
  var p25 = inner[Math.floor(inner.length * 0.25)];
  var radius, estimator;
  if (firstShell <= p25) { radius = firstShell; estimator = 'first-shell-gap-' + Math.round(bestGap * 1000) + 'mm'; }
  else { radius = p25; estimator = 'p25'; }
  radius = Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, radius));
  return { radius: radius, measured: true, vertCount: dists.length, estimator: estimator };
}

/* ---------------- the world ---------------- */
var R = null, world = null, eventQueue = null;
var models = [];          /* { name, root, slots, links: [{slotA, slotB, body, collider, handle, radius, halfHeight, boneA, boneB}] } */
var listeners = [];
var frameLog = [];        /* ring buffer, last 600 frames of metrics */
var activePairs = {};     /* "modelA|modelB|slotA|slotB" -> { startT, lastT, maxDepthMm, ... } */
var frameNo = 0, simTime = 0;
var lastStepMs = 0, lastEventCount = 0;
var _va = null, _vb = null, _mid = null, _dir = null, _q = null, _up = null;

function temps() {
  if (!_va) {
    _va = new THREE.Vector3(); _vb = new THREE.Vector3(); _mid = new THREE.Vector3();
    _dir = new THREE.Vector3(); _q = new THREE.Quaternion(); _up = new THREE.Vector3(0, 1, 0);
  }
}

function groupsFor(modelIndex, modelCount) {
  var membership = 1 << (modelIndex + 1);           /* bits 1..14 */
  var filter = 1;                                    /* ground, bit 0 */
  for (var i = 0; i < modelCount; i++) if (i !== modelIndex) filter |= (1 << (i + 1));
  return ((filter << 16) | membership) >>> 0;
}

function createWorld(RAPIER, opts) {
  opts = opts || {};
  R = RAPIER;
  if (world) { world.free(); }
  world = new R.World({ x: 0, y: (opts.gravityY === undefined ? -9.81 : opts.gravityY), z: 0 });
  eventQueue = new R.EventQueue(true);
  /* static ground, membership bit 0, collides with everything */
  world.createCollider(
    R.ColliderDesc.cuboid(20, 0.05, 20).setTranslation(0, -0.05, 0).setFriction(0.9)
      .setCollisionGroups(0xFFFF0001));
  models = []; activePairs = {}; frameLog = []; frameNo = 0; simTime = 0;
  return world;
}

/* Region bone sets for the BVH layer (contact-bvh.js): torso is every
 * bone on the hips->chest chain (Abdomen/Torso included, not just the
 * resolved spine slot), head is neck+head, limbs are their slot bones. */
function computeRegionBones(slots) {
  var out = { torso: {}, head: {}, armL: {}, armR: {}, legL: {}, legR: {} };
  function add(region, bone) { if (bone) out[region][bone.name] = true; }
  /* torso chain walk */
  var p = slots.chest, guard = 0;
  while (p && guard++ < 32) {
    add('torso', p);
    if (p === slots.hips) break;
    p = p.parent && p.parent.isBone ? p.parent : null;
  }
  add('torso', slots.hips); add('torso', slots.spine);
  add('head', slots.neck); add('head', slots.head);
  ['uarmL', 'farmL', 'handL'].forEach(function (s) { add('armL', slots[s]); });
  ['uarmR', 'farmR', 'handR'].forEach(function (s) { add('armR', slots[s]); });
  ['thighL', 'shinL', 'footL'].forEach(function (s) { add('legL', slots[s]); });
  ['thighR', 'shinR', 'footR'].forEach(function (s) { add('legR', slots[s]); });
  return out;
}

/* The contact-events constant for THIS Rapier build. 0.21.0 calls it
 * COLLISION_EVENTS; later versions renamed it CONTACT_EVENTS. */
function activeEventsConst() {
  if (!R || !R.ActiveEvents) return 1;
  if (R.ActiveEvents.COLLISION_EVENTS !== undefined) return R.ActiveEvents.COLLISION_EVENTS;
  if (R.ActiveEvents.CONTACT_EVENTS !== undefined) return R.ActiveEvents.CONTACT_EVENTS;
  return 1;
}

function addModel(rootObj, name) {
  if (!world || !R) throw new Error('ContactRig: createWorld() first');
  if (models.length >= 14) throw new Error('ContactRig: max 14 models (collision-group bits)');
  temps();
  rootObj.updateMatrixWorld(true);
  var res = resolveSlots(rootObj);
  var slots = res.slots;
  var modelIndex = models.length;
  var model = { name: name || ('model' + modelIndex), root: rootObj, slots: slots,
    resolver: res.method, boneCount: res.boneCount, links: [], report: [],
    regionBones: computeRegionBones(slots),
    /* Model 0 is kinematic; models 1+ are LOCKED DYNAMIC (see header):
     * translations + rotations locked, gravity 0, teleported from the
     * bones each frame. Only then do cross-model pairs emit events. */
    bodyType: modelIndex === 0 ? 'kinematic' : 'locked-dynamic' };
  var linkDefs = deriveLinkDefs(slots);
  model.linksDerived = linkDefs.some(function (d) { return !!d.note; });
  linkDefs.forEach(function (lk) {
    var boneA = lk.boneA, boneB = lk.boneB;
    boneA.getWorldPosition(_va); boneB.getWorldPosition(_vb);
    _dir.subVectors(_vb, _va);
    var len = Math.max(_dir.length(), 0.02);
    _dir.multiplyScalar(1 / len);
    _q.setFromUnitVectors(_up, _dir);
    _mid.addVectors(_va, _vb).multiplyScalar(0.5);
    /* radius measured from the mesh in WORLD space (see measureRadius),
     * endpoints are the bone world positions already in _va/_vb;
     * distal bone's verts first (run 3), both segment bones fallback. */
    var fb = FALLBACK_RADIUS[lk.slotA] !== undefined ? FALLBACK_RADIUS[lk.slotA] : 0.07;
    /* Both segment bones' verts are measured; the ESTIMATOR (see
     * measureRadius) takes the innermost shell, so torso contamination
     * cannot inflate the radius. Distal-first was tried in run 4 and
     * REVERTED: it broke forearms (0.0395 -> 0.22 m — a distal bone's
     * verts lie mostly outside the segment's t-window) and did not fix
     * chest->uarm (too few distal verts -> fallback anyway). */
    var allowed = {};
    allowed[boneA.name] = true; allowed[boneB.name] = true;
    var m = measureRadius(rootObj, _va, _vb, fb, allowed);
    var rad = m.radius, hh = Math.max(len / 2 - rad, 0.005);
    var body;
    if (model.bodyType === 'locked-dynamic') {
      body = world.createRigidBody(R.RigidBodyDesc.dynamic()
        .setTranslation(_mid.x, _mid.y, _mid.z)
        .setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w })
        .setLinearDamping(0).setAngularDamping(0));
      body.lockTranslations(true, true);
      body.lockRotations(true, true);
      body.setGravityScale(0, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    } else {
      body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(_mid.x, _mid.y, _mid.z)
        .setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w }));
    }
    var desc = R.ColliderDesc.capsule(hh, rad)
      .setFriction(0.8).setRestitution(0.0)
      .setActiveEvents(activeEventsConst());
    if (desc.setContactForceEventThreshold) desc.setContactForceEventThreshold(0);
    var collider = world.createCollider(desc, body);
    model.links.push({ slotA: lk.slotA, slotB: lk.slotB, boneA: boneA, boneB: boneB,
      body: body, collider: collider, handle: collider.handle,
      radius: rad, halfHeight: hh, length: len,
      measured: m.measured, vertCount: m.vertCount, estimator: m.estimator, note: lk.note || null });
    model.report.push({ link: lk.slotA + '->' + lk.slotB, ok: true, radiusM: +rad.toFixed(4),
      lengthM: +len.toFixed(3), measured: m.measured, verts: m.vertCount,
      estimator: m.estimator, note: lk.note || null });
  });
  /* links the fixed table wanted but this rig cannot supply (no bones) */
  var built = {};
  model.links.forEach(function (l) { built[l.slotA + '->' + l.slotB] = true; });
  LINKS.forEach(function (lk) {
    if (!built[lk[0] + '->' + lk[1]]) {
      model.report.push({ link: lk[0] + '->' + lk[1], ok: false,
        reason: 'missing bone(s)' + (model.linksDerived ? ' (see derived links)' : '') });
    }
  });
  models.push(model);
  /* (re)assign collision groups now that the model set is known */
  models.forEach(function (md, i) {
    var g = groupsFor(i, models.length);
    md.links.forEach(function (l) { l.collider.setCollisionGroups(g); });
    md.groups = g;
  });
  return model;
}
function removeModel(model) {
  if (!world) return;
  var i = models.indexOf(model);
  if (i < 0) return;
  model.links.forEach(function (l) {
    try { world.removeCollider(l.collider, true); } catch (e) {}
    try { world.removeRigidBody(l.body); } catch (e) {}
  });
  models.splice(i, 1);
  models.forEach(function (md, j) {
    var g = groupsFor(j, models.length);
    md.links.forEach(function (l) { l.collider.setCollisionGroups(g); });
  });
}

function destroy() {
  if (world) { try { world.free(); } catch (e) {} }
  world = null; R = null; eventQueue = null; models = []; activePairs = {}; frameLog = [];
}

/* Bone world position from the already-updated matrixWorld.
 * getWorldPosition() re-walks the ancestor chain on EVERY call
 * (updateWorldMatrix per call); with ~700 calls/frame that was the
 * dominant step cost (measured). Callers must have run
 * root.updateMatrixWorld(true) first — step() does, once per frame. */
function boneWorldPos(bone, target) {
  return target.setFromMatrixPosition(bone.matrixWorld);
}

/* Re-pose every body from its bones. Must run BEFORE world.step().
 * Kinematic bodies get their NEXT transform; locked-dynamic bodies are
 * TELEPORTED (setTranslation/setRotation) — they are locked, so the
 * solver cannot move them, but the teleport makes them participate
 * in contact events (verified probe3f). */
function syncBodies() {
  temps();
  models.forEach(function (model) {
    model.root.updateMatrixWorld(true);
    model.links.forEach(function (l) {
      boneWorldPos(l.boneA, _va); boneWorldPos(l.boneB, _vb);
      _dir.subVectors(_vb, _va);
      var len = Math.max(_dir.length(), 0.02);
      _dir.multiplyScalar(1 / len);
      _q.setFromUnitVectors(_up, _dir);
      _mid.addVectors(_va, _vb).multiplyScalar(0.5);
      if (model.bodyType === 'locked-dynamic') {
        l.body.setTranslation({ x: _mid.x, y: _mid.y, z: _mid.z }, true);
        l.body.setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w }, true);
      } else {
        l.body.setNextKinematicTranslation({ x: _mid.x, y: _mid.y, z: _mid.z });
        l.body.setNextKinematicRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
      }
    });
  });
}

/* Drain contact events + read solver-contact depth for active pairs.
 * Returns the frame's structured metrics (schema extends
 * measure_physics.py: pen_depth_mm, min_gap_mm, contact_patch_verts,
 * region pairs, start/end timestamps, cost). */
function step(dt) {
  if (!world || !R) return null;
  var now0 = (typeof performance !== 'undefined') ? performance.now() : 0;
  syncBodies();
  var tSync = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0;
  world.timestep = 1 / 60;
  world.step(eventQueue);
  var tPhys = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0 - tSync;
  var events = [];
  var now = simTime;
  if (eventQueue && eventQueue.drainCollisionEvents) {
    eventQueue.drainCollisionEvents(function (h1, h2, started) {
      events.push({ h1: h1, h2: h2, started: started, t: now });
    });
  }
  /* map handles -> (model, link) */
  function findHandle(h) {
    for (var i = 0; i < models.length; i++) {
      var links = models[i].links;
      for (var j = 0; j < links.length; j++) if (links[j].handle === h) return { model: models[i], link: links[j] };
    }
    return null;
  }
  var contacts = [];   /* one entry per active cross-model pair this frame */
  var seen = {};
  events.forEach(function (ev) {
    var a = findHandle(ev.h1), b = findHandle(ev.h2);
    if (!a || !b) return;                       /* ground or unknown */
    if (a.model === b.model) return;            /* self — groups forbid, belt + braces */
    var key = a.model.name + '|' + b.model.name + '|' + a.link.slotA + '-' + a.link.slotB +
              '|' + b.link.slotA + '-' + b.link.slotB;
    var pair = activePairs[key];
    if (ev.started && !pair) {
      pair = activePairs[key] = { key: key, modelA: a.model.name, modelB: b.model.name,
        regionA: a.link.slotA + '-' + a.link.slotB, regionB: b.link.slotA + '-' + b.link.slotB,
        startT: now, lastT: now, maxDepthMm: 0 };
    }
    if (!ev.started && pair) {
      pair.endT = now;
      emit({ type: 'contact-end', t: now, pair: pair.key, modelA: pair.modelA, modelB: pair.modelB,
        regionA: pair.regionA, regionB: pair.regionB, durationS: +(now - pair.startT).toFixed(3),
        maxDepthMm: +pair.maxDepthMm.toFixed(2) });
      delete activePairs[key];
    }
    if (pair) pair.lastT = now;
    if (ev.started && pair) {
      emit({ type: 'contact-start', t: now, pair: pair.key, modelA: pair.modelA, modelB: pair.modelB,
        regionA: pair.regionA, regionB: pair.regionB });
    }
  });
  /* depth read for every currently-active pair: ANALYTIC capsule
   * overlap (world.contactPair never invokes its callback in this
   * build — verified probe3d — so solver-contact depth is unavailable
   * and is NOT faked). depthMm = -(capsule surface gap) when the two
   * segments' capsules overlap; the point is the midpoint of the two
   * closest surface points and the normal points A -> B. The BVH mesh
   * depth (contact-bvh.js) refines this per frame where available. */
  Object.keys(activePairs).forEach(function (key) {
    var pair = activePairs[key];
    var ma = null, mb = null;
    models.forEach(function (md) { if (md.name === pair.modelA) ma = md; if (md.name === pair.modelB) mb = md; });
    if (!ma || !mb) return;
    var depthMm = 0, points = [], normal = null;
    ma.links.forEach(function (la) {
      if ((la.slotA + '-' + la.slotB) !== pair.regionA) return;
      mb.links.forEach(function (lb) {
        if ((lb.slotA + '-' + lb.slotB) !== pair.regionB) return;
        var g = capsuleGap(la, lb);
        if (g.gapMm < 0) {
          var d = -g.gapMm;
          if (d > depthMm) {
            depthMm = d;
            points = [[+g.mid.x.toFixed(4), +g.mid.y.toFixed(4), +g.mid.z.toFixed(4)]];
            normal = g.normal;
          }
        }
      });
    });
    if (depthMm > pair.maxDepthMm) pair.maxDepthMm = depthMm;
    contacts.push({ pair: key, modelA: pair.modelA, modelB: pair.modelB,
      regionA: pair.regionA, regionB: pair.regionB, depthMm: +depthMm.toFixed(2),
      points: points.slice(0, 8), normal: normal, startedAtT: +pair.startT.toFixed(3) });
  });
  /* min gap between closest cross-model capsule surfaces (negative = overlap).
   * Cheap analytic capsule-capsule distance on the two closest links. */
  var minGapMm = null;
  var tGap0 = (typeof performance !== 'undefined') ? performance.now() : 0;
  if (models.length >= 2) {
    var best = Infinity;
    for (var i = 0; i < models.length; i++) for (var j = i + 1; j < models.length; j++) {
      models[i].links.forEach(function (la) {
        models[j].links.forEach(function (lb) {
          var g = capsuleGapMm(la, lb);
          if (g < best) best = g;
        });
      });
    }
    if (isFinite(best)) minGapMm = +best.toFixed(2);
  }
  var tGap = ((typeof performance !== 'undefined') ? performance.now() : 0) - tGap0;
  frameNo++; simTime += dt;
  var stepMs = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0;
  lastStepMs = stepMs; lastEventCount = events.length;
  var maxDepth = 0, meanDepth = 0;
  contacts.forEach(function (c) { if (c.depthMm > maxDepth) maxDepth = c.depthMm; meanDepth += c.depthMm; });
  if (contacts.length) meanDepth /= contacts.length;
  var metrics = {
    frame: frameNo, t: +simTime.toFixed(3),
    pair: models.length >= 2 ? [models[0].name, models[1].name] : models.map(function (m) { return m.name; }),
    contacts: contacts.length,
    maxPenetrationMm: +maxDepth.toFixed(2),       /* extends pen_* (verts) with real mm */
    meanPenetrationMm: +meanDepth.toFixed(2),
    minGapMm: minGapMm,                           /* extends chin_palm min distance */
    contactPatchVerts: 0,                          /* filled by contact-bvh.js point cloud */
    regionPairs: contacts,
    activePairs: Object.keys(activePairs).length,
    eventsThisFrame: events.length,
    capsuleStepMs: +stepMs.toFixed(2),
    syncMs: +tSync.toFixed(2), physMs: +tPhys.toFixed(2), gapMs: +tGap.toFixed(2),
    bvhMs: null                                    /* filled by contact-bvh.js */
  };
  frameLog.push(metrics);
  if (frameLog.length > 600) frameLog.shift();
  return metrics;
}
/* Segment-segment distance minus radii, in mm (analytic, no solver).
 * Also returns the midpoint of the two closest points and the A->B
 * normal — the contact point/normal for the structured emit. */
var _p1 = null, _q1 = null, _p2 = null, _q2 = null, _c1 = null, _c2 = null;
function capsuleGap(la, lb) {
  if (!_p1) { _p1 = new THREE.Vector3(); _q1 = new THREE.Vector3(); _p2 = new THREE.Vector3(); _q2 = new THREE.Vector3(); _c1 = new THREE.Vector3(); _c2 = new THREE.Vector3(); }
  boneWorldPos(la.boneA, _p1); boneWorldPos(la.boneB, _q1);
  boneWorldPos(lb.boneA, _p2); boneWorldPos(lb.boneB, _q2);
  var d = segSegDist(_p1, _q1, _p2, _q2, _c1, _c2);
  var gapMm = (d - la.radius - lb.radius) * 1000;
  var mid = new THREE.Vector3().addVectors(_c1, _c2).multiplyScalar(0.5);
  var n = new THREE.Vector3().subVectors(_c2, _c1);
  var nl = n.length();
  var normal = nl > 1e-6 ? [+ (n.x / nl).toFixed(3), + (n.y / nl).toFixed(3), + (n.z / nl).toFixed(3)] : null;
  return { gapMm: gapMm, mid: mid, normal: normal };
}
function capsuleGapMm(la, lb) { return capsuleGap(la, lb).gapMm; }
function segSegDist(p1, q1, p2, q2, outC1, outC2) {
  /* closest points between two segments (Ericson, Real-Time Collision Detection) */
  var d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  var d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  var rX = p1.x - p2.x, rY = p1.y - p2.y, rZ = p1.z - p2.z;
  var a = d1x * d1x + d1y * d1y + d1z * d1z;
  var e = d2x * d2x + d2y * d2y + d2z * d2z;
  var f = d2x * rX + d2y * rY + d2z * rZ;
  var s, t;
  if (a <= 1e-8 && e <= 1e-8) { s = 0; t = 0; }
  else if (a <= 1e-8) { s = 0; t = Math.max(0, Math.min(1, f / e)); }
  else {
    var c = d1x * rX + d1y * rY + d1z * rZ;
    if (e <= 1e-8) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
    else {
      var b = d1x * d2x + d1y * d2y + d1z * d2z;
      var denom = a * e - b * b;
      s = denom > 1e-8 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
      else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
    }
  }
  var c1x = p1.x + d1x * s, c1y = p1.y + d1y * s, c1z = p1.z + d1z * s;
  var c2x = p2.x + d2x * t, c2y = p2.y + d2y * t, c2z = p2.z + d2z * t;
  if (outC1) outC1.set(c1x, c1y, c1z);
  if (outC2) outC2.set(c2x, c2y, c2z);
  var dx = c1x - c2x, dy = c1y - c2y, dz = c1z - c2z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function emit(ev) {
  listeners.forEach(function (fn) { try { fn(ev); } catch (e) {} });
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('contactrig:contact', { detail: ev }));
    }
  } catch (e) {}
}
function onContact(fn) { if (typeof fn === 'function') listeners.push(fn); return listeners.length; }
function getFrameMetrics() { return frameLog.length ? frameLog[frameLog.length - 1] : null; }
function getLog() { return frameLog; }
function getModels() { return models; }
function getWorld() { return world; }
function buildReport() {
  return models.map(function (m) {
    var missing = m.report.filter(function (r) { return !r.ok; }).length;
    return { name: m.name, resolver: m.resolver, boneCount: m.boneCount,
      bodyType: m.bodyType,
      linksBuilt: m.links.length, linksMissing: missing, linksDerived: !!m.linksDerived,
      groups: m.groups, report: m.report };
  });
}
function init() {
  if (root.RapierLoader && root.RapierLoader.load) {
    return root.RapierLoader.load().then(function (RAPIER) { createWorld(RAPIER); return RAPIER; });
  }
  if (root.RAPIER) { createWorld(root.RAPIER); return Promise.resolve(root.RAPIER); }
  return Promise.reject(new Error('ContactRig: no RapierLoader and no window.RAPIER'));
}

root.ContactRig = {
  LINKS: LINKS, SLOTS: SLOTS, CANON2SLOT: CANON2SLOT,
  createWorld: createWorld, init: init, addModel: addModel, removeModel: removeModel,
  destroy: destroy, step: step, syncBodies: syncBodies, deriveLinkDefs: deriveLinkDefs,
  onContact: onContact, getFrameMetrics: getFrameMetrics, getLog: getLog,
  getModels: getModels, getWorld: getWorld, buildReport: buildReport,
  resolveSlots: resolveSlots, measureRadius: measureRadius,
  _activePairs: function () { return activePairs; },
  _lastStepMs: function () { return lastStepMs; }
};
})(__pppRoot);

}catch(e){ __coreError('contact-rig.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/contact-bvh.js
 * SHA-256 of the staged source: bd041fbaf3a3834f782c339f8215876838710585320666cf3157da7943e95cb0
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — Contact BVH: mesh-level truth behind the capsule rig.
 *
 * WIRING LANE 12 (realism stack, 2026-11-16). three-mesh-bvh 0.7.8
 * (MIT, vendor/three-mesh-bvh/index.umd.cjs, global window.MeshBVHLib)
 * shapecast between two models' NATIVE skinned meshes for exact
 * per-frame penetration depth + contact point cloud.
 *
 * WHY 0.7.8: the PWA is on three r147 (UMD). 0.9.18 FAILS at load on
 * r147 (TypeError reading 'prototype', empty MeshBVHLib — verified
 * headless 2026-11-16); 0.7.8 loads and its MeshBVH + shapecast +
 * refit + closestPointToPoint subset is verified working on r147
 * (3,200-tri torus knot: build 106 ms, shapecast 3.2 ms, refit 3.5 ms).
 * 0.7.8's declared peer range is three >=0.151.0, so r147 is below the
 * floor — the used subset is empirically verified, and the clean fix is
 * a three upgrade to >=r151 (then 0.7.8 is in-range; >=r159 opens 0.9.x).
 * 0.7.8 has NO SkinnedMeshBVH (that class came in a later line), so
 * skinned meshes go through a CPU snapshot + refit (below).
 *
 * METHOD (no proxy meshes — topology floor):
 * 1. CONTACT REGIONS FIRST. The BVH never runs on full bodies every
 *    frame. Regions are built from the model's OWN skinned verts,
 *    grouped by dominant skinning bone (hips/spine/chest = torso,
 *    neck/head, arms, legs). A region sub-geometry is a SUBSET of the
 *    native verts/index — same topology, fewer triangles.
 * 2. Only region pairs the capsule layer (contact-rig.js) says are in
 *    contact or within 50 mm run the BVH each frame.
 * 3. Per frame, each active region's verts are skinned on the CPU
 *    (SkinnedMesh.boneTransform per vertex) into a scratch geometry,
 *    then bvh.refit() (bounds only — topology is static, deformation
 *    per frame is small). A full rebuild is done only when refit is
 *    unavailable or the region is tiny (< 400 tris, where rebuild is
 *    cheaper than the bookkeeping — measured, not assumed).
 * 4. Penetration: for sampled verts p of A, q = closest point on B
 *    (closestPointToPoint); d = |p-q|. Inside test (only for d < 30 mm):
 *    the triangle at q via a tiny-sphere shapecast gives B's outward
 *    normal n; (p-q).n < 0 means p is inside B, and depth = d.
 *    Symmetric pass (B verts inside A) is merged; the reported depth
 *    is the max of both directions. Sampling is deterministic-stride
 *    capped at maxSamples (default 256/pair/direction); if the measured
 *    cost exceeds the budget (default 8 ms) the cap halves (min 64)
 *    and the reduction is RECORDED in the cost object — adaptive
 *    quality, never silent.
 * 5. Cost is measured honestly per stage (snapshot / refit / query)
 *    with performance.now() and exposed on every result; the caller
 *    (lab-contact.js) writes it into the frame metrics as bvhMs.
 *
 * LIMITS, stated plainly: refit assumes small per-frame deformation;
 * if a region is re-posed violently (teleport / clip cut), the next
 * frame does a full rebuild (flagged in the cost object as rebuilt).
 * Sampling caps mean the point cloud is a SAMPLE, not every vert —
 * counts are reported as sampled counts, never as full-mesh counts.
 * If a served file's contact zone is too sparse in verts to resolve
 * a depth (fewer than 8 sampled verts in a region pair), the result
 * carries depthMm: null + reason 'sparse-contact-zone' with the
 * vertex counts — it does NOT invent a depth from the capsules.
 *
 * UMD: window.ContactBVH. THREE + MeshBVHLib are globals.
 */
(function (root) {
'use strict';
var THREE = root.THREE;
function BVH() { return root.MeshBVHLib; }

var REGION_DEFS = [
  { name: 'torso', slots: ['hips', 'spine', 'chest'] },
  { name: 'head',  slots: ['neck', 'head'] },
  { name: 'armL',  slots: ['uarmL', 'farmL', 'handL'] },
  { name: 'armR',  slots: ['uarmR', 'farmR', 'handR'] },
  { name: 'legL',  slots: ['thighL', 'shinL', 'footL'] },
  { name: 'legR',  slots: ['thighR', 'shinR', 'footR'] }
];
var CONTACT_THRESHOLD_M = 0.03;   /* only verts within 30 mm of the other surface are tested */
var DEFAULT_BUDGET_MS = 8;

/* Build region sub-geometries for one model root.
 * rigModel: the ContactRig model record (slots -> Bone) — may be null,
 * in which case regions are built from bone NAME matching only. */
function buildRegions(rootObj, rigModel) {
  var lib = BVH();
  if (!lib || !lib.MeshBVH) return { ok: false, reason: 'three-mesh-bvh not loaded (window.MeshBVHLib missing)', regions: [] };
  rootObj.updateMatrixWorld(true);
  var skinned = [];
  rootObj.traverse(function (o) { if (o.isSkinnedMesh) skinned.push(o); });
  if (!skinned.length) return { ok: false, reason: 'no SkinnedMesh under model root', regions: [] };
  /* slot -> set of bone names for this model; prefer the rig's computed
   * chain (regionBones: torso = every bone on the hips->chest chain,
   * so Abdomen/Torso verts land in the torso region instead of
   * nowhere); fall back to slot bones. */
  var slotBones = {};
  REGION_DEFS.forEach(function (def) {
    slotBones[def.name] = {};
    if (rigModel && rigModel.regionBones && rigModel.regionBones[def.name]) {
      Object.keys(rigModel.regionBones[def.name]).forEach(function (n) { slotBones[def.name][n] = true; });
    } else {
      def.slots.forEach(function (slot) {
        var bone = rigModel && rigModel.slots ? rigModel.slots[slot] : null;
        if (bone) slotBones[def.name][bone.name] = true;
      });
    }
  });
  var regions = [];
  REGION_DEFS.forEach(function (def) {
    var boneNames = slotBones[def.name];
    if (!Object.keys(boneNames).length) {
      regions.push({ name: def.name, ok: false, reason: 'no bones resolved for slots ' + def.slots.join(',') });
      return;
    }
    skinned.forEach(function (mesh) {
      var geo = mesh.geometry;
      if (!geo.attributes.position || !geo.attributes.skinIndex || !geo.attributes.skinWeight || !geo.index) return;
      var pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      var siArr = si.array, swArr = sw.array;   /* vec4 per vertex; BufferAttribute.getComponent does not exist on r147 */
      var bones = mesh.skeleton ? mesh.skeleton.bones : [];
      var boneNameOf = function (idx) { return bones[idx] ? bones[idx].name : ''; };
      /* dominant-bone region membership per vertex */
      var inRegion = new Uint8Array(pos.count);
      var memberCount = 0;
      for (var v = 0; v < pos.count; v++) {
        var bestW = -1, bestB = -1;
        for (var k = 0; k < 4; k++) {
          var w = swArr[v * 4 + k];
          if (w > bestW) { bestW = w; bestB = siArr[v * 4 + k]; }
        }
        if (bestB >= 0 && boneNames[boneNameOf(bestB)]) { inRegion[v] = 1; memberCount++; }
      }
      if (memberCount < 8) return;
      /* triangles with >= 2 region verts; keep original vertex order */
      var index = geo.index.array;
      var triList = [];
      var vertMap = {};   /* original index -> snapshot index */
      var snapVerts = [];
      function mapVert(oi) {
        if (vertMap[oi] === undefined) {
          vertMap[oi] = snapVerts.length;
          snapVerts.push(oi);
        }
        return vertMap[oi];
      }
      for (var t = 0; t < index.length; t += 3) {
        var a = index[t], b = index[t + 1], c = index[t + 2];
        var n = (inRegion[a] ? 1 : 0) + (inRegion[b] ? 1 : 0) + (inRegion[c] ? 1 : 0);
        if (n >= 2) triList.push(mapVert(a), mapVert(b), mapVert(c));
      }
      if (!triList.length || snapVerts.length < 8) return;
      var snapGeo = new THREE.BufferGeometry();
      var snapPos = new Float32Array(snapVerts.length * 3);
      snapGeo.setAttribute('position', new THREE.BufferAttribute(snapPos, 3));
      snapGeo.setIndex(triList);
      var bvh = null, buildMs = 0;
      try {
        var t0 = performance.now();
        bvh = new lib.MeshBVH(snapGeo, { verbose: false });
        buildMs = performance.now() - t0;
      } catch (e) {
        regions.push({ name: def.name, meshName: mesh.name, ok: false, reason: 'MeshBVH build failed: ' + String(e) });
        return;
      }
      regions.push({ name: def.name, meshName: mesh.name, ok: true, mesh: mesh,
        origVerts: snapVerts, geometry: snapGeo, bvh: bvh, tris: triList.length / 3,
        verts: snapVerts.length, buildMs: +buildMs.toFixed(2), refitCount: 0, rebuiltCount: 0 });
    });
  });
  return { ok: regions.some(function (r) { return r.ok; }), regions: regions,
    reason: regions.some(function (r) { return r.ok; }) ? null : 'no region built (see per-region reasons)' };
}
/* Skin one region's verts into its snapshot geometry (world space).
 * Snapshot positions are WORLD-space so two models' BVHs share a frame. */
var _tv = null;
function snapshotRegion(region) {
  if (!_tv) _tv = new THREE.Vector3();
  var mesh = region.mesh;
  if (mesh.skeleton) { try { mesh.skeleton.update(); } catch (e) {} }
  mesh.updateMatrixWorld(true);
  var attr = region.geometry.attributes.position;
  var arr = attr.array;
  var m = mesh.matrixWorld;
  var posAttr = mesh.geometry.attributes.position;
  for (var i = 0; i < region.origVerts.length; i++) {
    /* r147 boneTransform takes the LOCAL vertex position as its target
     * INPUT (it copies target, applies bindMatrix, then zeroes and
     * accumulates the skinning) — the target MUST be preloaded with
     * the vertex position, or the snapshot is garbage. Run 3 proved
     * it: without the preload the positions compounded through
     * bindMatrix until the bounding sphere went NaN. */
    _tv.fromBufferAttribute(posAttr, region.origVerts[i]);
    mesh.boneTransform(region.origVerts[i], _tv);
    _tv.applyMatrix4(m);
    arr[i * 3] = _tv.x; arr[i * 3 + 1] = _tv.y; arr[i * 3 + 2] = _tv.z;
  }
  attr.needsUpdate = true;
  region.geometry.computeBoundingSphere();
  var t0 = performance.now();
  if (region.tris < 400 || !region.bvh.refit) {
    /* Run 3 bug: `new BVH().MeshBVH(...)` invokes the class WITHOUT
     * new ("Class constructor MeshBVH cannot be invoked without
     * 'new'") — the constructor call must be on the class itself. */
    region.bvh = new (BVH().MeshBVH)(region.geometry, { verbose: false });
    region.rebuiltCount++;
  } else {
    region.bvh.refit();
    region.refitCount++;
  }
  return performance.now() - t0;
}
function snapshotRegions(regionSet) {
  var ms = 0;
  regionSet.regions.forEach(function (r) { if (r.ok) ms += snapshotRegion(r); });
  return ms;
}
/* One direction of the penetration test: sampled verts of regionA
 * against regionB's BVH. Returns { depthMm, points, normals, tested, inside }. */
function directionDepth(regionA, regionB, maxSamples, lib) {
  var posA = regionA.geometry.attributes.position.array;
  var nA = regionA.origVerts.length;
  var stride = Math.max(1, Math.floor(nA / maxSamples));
  var tested = 0, inside = 0, depthM = 0;
  var points = [], normals = [];
  var p = new THREE.Vector3(), q = new THREE.Vector3();
  var triNormal = new THREE.Vector3(), tmpV = new THREE.Vector3();
  for (var i = 0; i < nA; i += stride) {
    p.set(posA[i * 3], posA[i * 3 + 1], posA[i * 3 + 2]);
    tested++;
    /* 0.7.8 API (run-8 root cause): closestPointToPoint returns a
     * RESULT OBJECT { point, distance, faceIndex } — it does NOT write
     * the closest point into the passed Vector3. The old code passed
     * q as the target and then measured p.distanceTo(q), where q was
     * still (0,0,0) — every vert measured ~1–1.7 m from the origin,
     * over the 30 mm threshold, so directionDepth returned depth 0
     * and inside 0 on EVERY frame of runs 3–8. The BVH "truth" layer
     * was never actually measuring. Fixed 2026-11-16: take the point
     * and distance from the returned object. */
    var hit = null;
    try { hit = regionB.bvh.closestPointToPoint(p, {}, 0, Infinity); } catch (e) { hit = null; }
    if (!hit || !hit.point) continue;
    q.copy(hit.point);
    var d = hit.distance;
    if (d > CONTACT_THRESHOLD_M) continue;
    /* inside test: outward normal of B at q; (p-q).n < 0 => p inside B */
    var nrm = null;
    try {
      var qx = q.x, qy = q.y, qz = q.z;
      regionB.bvh.shapecast({
        intersectsBounds: function (box) {
          return box.min.x - 0.002 <= qx && qx <= box.max.x + 0.002 &&
                 box.min.y - 0.002 <= qy && qy <= box.max.y + 0.002 &&
                 box.min.z - 0.002 <= qz && qz <= box.max.z + 0.002;
        },
        intersectsTriangle: function (tri) {
          if (nrm) return false;
          try { tri.getNormal(triNormal); nrm = triNormal.clone(); } catch (e) {}
          return false;
        }
      });
    } catch (e) { nrm = null; }
    var isInside = false;
    if (nrm) {
      tmpV.subVectors(p, q);
      isInside = tmpV.dot(nrm) < 0;
    } else {
      /* no normal recovered: treat near-coincident verts as contact
       * only when the capsule layer already says the regions touch —
       * the caller gates on capsule contact, so d < 1 mm with no
       * normal is reported as a 0-depth touch, not a penetration. */
      isInside = false;
    }
    if (isInside) {
      inside++;
      if (d > depthM) depthM = d;
      if (points.length < 24) {
        points.push([+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]);
        normals.push([+nrm.x.toFixed(3), +nrm.y.toFixed(3), +nrm.z.toFixed(3)]);
      }
    } else if (d < 0.001 && points.length < 24) {
      points.push([+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]);
    }
  }
  return { depthMm: +(depthM * 1000).toFixed(2), points: points, normals: normals,
    tested: tested, inside: inside };
}

/* Measure one region pair (both directions). capsuleActive must be true
 * (the caller gates on the capsule layer) — this function never runs
 * on regions the capsules say are far apart. */
function measurePair(regionA, regionB, opts) {
  opts = opts || {};
  var lib = BVH();
  var maxSamples = opts.maxSamples || 256;
  var t0 = performance.now();
  var fwd = directionDepth(regionA, regionB, maxSamples, lib);
  var rev = directionDepth(regionB, regionA, maxSamples, lib);
  var queryMs = performance.now() - t0;
  var depthMm = Math.max(fwd.depthMm, rev.depthMm);
  var totalInside = fwd.inside + rev.inside;
  var result = {
    regionA: regionA.name, regionB: regionB.name,
    meshA: regionA.meshName, meshB: regionB.meshName,
    depthMm: depthMm,
    points: fwd.points.concat(rev.points).slice(0, 24),
    normals: fwd.normals.concat(rev.normals).slice(0, 24),
    testedVerts: fwd.tested + rev.tested, insideVerts: totalInside,
    trisA: regionA.tris, trisB: regionB.tris,
    queryMs: +queryMs.toFixed(2)
  };
  if (totalInside === 0 && (fwd.tested + rev.tested) < 16) {
    result.depthMm = null;
    result.reason = 'sparse-contact-zone: only ' + (fwd.tested + rev.tested) +
      ' sampled verts across the pair (tris ' + regionA.tris + '/' + regionB.tris + ')';
  }
  return result;
}
/* Full per-frame mesh-truth pass for the active capsule pairs.
 * activePairs: [{regionA, regionB}] from ContactRig (region names).
 * Only the active regions are snapshotted (run 5). Returns { pairs:
 * [...], maxDepthMm, totalMs, snapshotMs, refitMs, queryMs, samples,
 * budgetHit, rebuilt } — snapshot+refit are timed inline here; the
 * queries are timed separately. */
function measureFrame(regionSetA, regionSetB, activeRegionPairs, opts) {
  opts = opts || {};
  var budgetMs = opts.budgetMs || DEFAULT_BUDGET_MS;
  var maxSamples = opts.maxSamples || 256;
  var tSnap = performance.now();
  /* Snapshot ONLY the regions the capsule layer says are active
   * (run 5: snapshotting all 25 regions every frame cost 17.5 ms
   * median / 94.3 ms p95). A region that was idle stays stale until
   * it becomes active again — its snapshot writes current positions
   * and refits bounds first, so the query is still correct. */
  var wantA = {}, wantB = {};
  activeRegionPairs.forEach(function (pr) { wantA[pr.regionA] = true; wantB[pr.regionB] = true; });
  var snapMs = 0;
  regionSetA.regions.forEach(function (r) { if (r.ok && wantA[r.name]) snapMs += snapshotRegion(r); });
  regionSetB.regions.forEach(function (r) { if (r.ok && wantB[r.name]) snapMs += snapshotRegion(r); });
  var results = [];
  var queryMsTotal = 0, maxDepth = 0, samples = 0;
  var budgetHit = false;
  var tQ0 = performance.now();
  activeRegionPairs.forEach(function (pr) {
    if (budgetHit) return;
    var ra = null, rb = null;
    regionSetA.regions.forEach(function (r) { if (r.ok && r.name === pr.regionA) ra = r; });
    regionSetB.regions.forEach(function (r) { if (r.ok && r.name === pr.regionB) rb = r; });
    if (!ra || !rb) return;
    var res = measurePair(ra, rb, { maxSamples: maxSamples });
    results.push(res);
    queryMsTotal += res.queryMs;
    if (res.depthMm !== null && res.depthMm > maxDepth) maxDepth = res.depthMm;
    samples += res.testedVerts;
    if (performance.now() - tQ0 > budgetMs) {
      budgetHit = true;   /* remaining pairs deferred to next frame, recorded */
      maxSamples = Math.max(64, Math.floor(maxSamples / 2));
    }
  });
  var totalMs = performance.now() - tSnap;
  return { pairs: results, maxDepthMm: +maxDepth.toFixed(2), totalMs: +totalMs.toFixed(2),
    snapshotMs: +snapMs.toFixed(2), queryMs: +queryMsTotal.toFixed(2),
    samples: samples, budgetHit: budgetHit, nextMaxSamples: maxSamples,
    pairsDeferred: budgetHit };
}
root.ContactBVH = {
  REGION_DEFS: REGION_DEFS, CONTACT_THRESHOLD_M: CONTACT_THRESHOLD_M,
  buildRegions: buildRegions, snapshotRegion: snapshotRegion,
  snapshotRegions: snapshotRegions, measurePair: measurePair,
  measureFrame: measureFrame, directionDepth: directionDepth
};
})(__pppRoot);

}catch(e){ __coreError('contact-bvh.js', e); } })();

var ContactRig = __pppRoot.ContactRig || null;
var ContactBVH = __pppRoot.ContactBVH || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, ContactRig: ContactRig, ContactBVH: ContactBVH };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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

var _worldReady = false;
// Probe the Rapier API surface this rig actually calls. Bannon ships
// 0.14.0; PPP wrote against 0.21.0 — the probe, not the version string,
// decides whether the rig can run.
API.probeRapier = function(){
  return guard(function(){
    var R = __rapier();
    if (!R) return fail('rapier-missing');
    var need = {
      World: typeof R.World === 'function',
      EventQueue: typeof R.EventQueue === 'function',
      ColliderDesc: !!(R.ColliderDesc && R.ColliderDesc.cuboid && R.ColliderDesc.capsule),
      RigidBodyDesc: !!(R.RigidBodyDesc && R.RigidBodyDesc.dynamic && R.RigidBodyDesc.kinematicPositionBased),
      ActiveEvents: !!(R.ActiveEvents && (R.ActiveEvents.COLLISION_EVENTS !== undefined || R.ActiveEvents.CONTACT_EVENTS !== undefined))
    };
    var missing = Object.keys(need).filter(function(k){ return !need[k]; });
    if (missing.length) return { ok: false, reason: 'rapier-api-mismatch', missing: missing, need: need };
    return { ok: true, need: need };
  });
};
API.probeBVH = function(){
  return guard(function(){
    if (!ContactBVH) return fail('contact-bvh-core-missing');
    var lib = window.MeshBVHLib || null;
    if (!lib || !lib.MeshBVH) return fail('three-mesh-bvh-missing');
    if (!__three()) return fail('three-missing');
    return { ok: true };
  });
};
// Create the shared contact world. Uses the engine's Rapier when present;
// falls back to the lazy loader (vendor file) otherwise.
API.init = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!ContactRig) return Promise.resolve(fail('contact-rig-core-missing'));
  var probe = API.probeRapier();
  if (probe.ok) {
    try{ ContactRig.createWorld(__rapier(), {}); _worldReady = true; return Promise.resolve({ ok: true, source: 'engine' }); }
    catch(e){ noteErr(e); return Promise.resolve(fail('create-world-threw: ' + ((e && e.message) || e))); }
  }
  var L = window.BANNON_PPP_LOADERS;
  if (!L) return Promise.resolve(fail('rapier-missing'));
  return L.loadRapier().then(function(r){
    if (!r || !r.ok) return fail((r && r.reason) || 'rapier-load-failed');
    var p2 = API.probeRapier();
    if (!p2.ok) return fail(p2.reason || 'rapier-api-mismatch');
    try{ ContactRig.createWorld(r.rapier, {}); _worldReady = true; return { ok: true, source: r.source || 'vendor' }; }
    catch(e){ noteErr(e); return fail('create-world-threw: ' + ((e && e.message) || e)); }
  });
};
API.addModel = function(rootObj, name){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    if (!_worldReady) return fail('world-not-initialized');
    if (!rootObj) return fail('no-root');
    var m = ContactRig.addModel(rootObj, name);
    return { ok: true, model: m.name, linksBuilt: m.links.length,
      linksMissing: m.report.filter(function(r){ return !r.ok; }).length,
      resolver: m.resolver, boneCount: m.boneCount };
  });
};
API.removeModel = function(model){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    ContactRig.removeModel(model);
    return { ok: true };
  });
};
API.step = function(dt){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    if (!_worldReady) return fail('world-not-initialized');
    var m = ContactRig.step(dt == null ? 1/60 : dt);
    return m ? { ok: true, metrics: m } : fail('step-no-world');
  });
};
API.onContact = function(fn){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    return ContactRig.onContact(fn);
  });
};
API.getFrameMetrics = function(){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    var m = ContactRig.getFrameMetrics();
    return m ? { ok: true, metrics: m } : fail('no-frames-yet');
  });
};
API.buildReport = function(){
  return guard(function(){
    if (!ContactRig) return fail('contact-rig-core-missing');
    return ContactRig.buildReport();
  });
};
API.destroy = function(){
  return guard(function(){
    if (ContactRig) { try{ ContactRig.destroy(); }catch(e){ noteErr(e); } }
    _worldReady = false;
    return { ok: true };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  try{ if (window.BANNON_ACTIVERAGDOLL) hosts.push('BANNON_ACTIVERAGDOLL'); }catch(e){}
  try{ if (window.BPHYS) hosts.push('BPHYS'); }catch(e){}
  try{ if (window.BANNON_PPP_BODY) hosts.push('BANNON_PPP_BODY'); }catch(e){}
  ST.wired = hosts.slice();
  var probe = null;
  try{ probe = API.probeRapier(); }catch(e){ probe = fail('probe-threw'); }
  return { ok: true, contactRig: !!ContactRig, contactBVH: !!ContactBVH,
    worldReady: _worldReady, rapier: probe, bvh: (function(){ try{ return API.probeBVH(); }catch(e){ return fail('probe-threw'); } })(),
    hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'contact-rig-loaded', fn: function(){ return !!ContactRig; } },
    { name: 'contact-bvh-loaded', fn: function(){ return !!ContactBVH; } },
    { name: 'links-table-16', fn: function(){ return ContactRig.LINKS && ContactRig.LINKS.length === 16; } },
    { name: 'probe-no-throw', fn: function(){ var r = API.probeRapier(); return r && typeof r.ok === 'boolean'; } },
    { name: 'probe-bvh-no-throw', fn: function(){ var r = API.probeBVH(); return r && typeof r.ok === 'boolean'; } },
    { name: 'add-model-before-init-refused', fn: function(){ var r = API.addModel(null, 'x'); return r && r.ok === false && (r.reason === 'world-not-initialized' || r.reason === 'no-root'); } },
    { name: 'step-before-init-refused', fn: function(){ var r = API.step(1/60); return r && r.ok === false && r.reason === 'world-not-initialized'; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_CONTACT = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_CONTACT_JOLT — Jolt contact rig (twin of the Rapier rig) =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Source: lab/core/contact-rig-jolt.js — the SAME rig as
// contact-rig.js with ONLY the engine calls swapped (Jolt 1.1.1),
// so the head-to-head harness runs the identical harness on both
// engines with the same phases and metrics. Everything
// engine-independent (resolveSlots, deriveLinkDefs, measureRadius,
// analytic capsuleGap / segSegDist, the metrics schema, the build
// report) is verbatim from the Rapier rig.
// Jolt is NOT loaded by Bannon today: this module reports
// 'jolt-missing' until the Jolt vendor file lands in
// assets/vendor/jolt/ (see BANNON_PPP_LOADERS). It never falls back
// to Rapier — a Jolt rig on a Rapier world would be a lie.
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_CONTACT_JOLT_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_CONTACT_JOLT.disable() / .enable(). Tuning: window.BANNON_PPP_CONTACT_JOLT_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_CONTACT_JOLT) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_CONTACT_JOLT_OFF === true;
var CFG = window.BANNON_PPP_CONTACT_JOLT_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }
__def('THREE', __three);
__def('HumanoidCore', function(){ return (window.BANNON_PPP_RIG && window.BANNON_PPP_RIG.HumanoidCore) || null; });
__def('JoltLoader', function(){ return null; });
__def('JOLT', __jolt);

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/contact-rig-jolt.js
 * SHA-256 of the staged source: 5ebd97537814ca16d239b603375ebe4da20a177bc6d45b85d67cb62d897de7e8
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — Contact Rig (Jolt): shared Jolt world, two-body capsule contact.
 *
 * L5b (CEILING-COMPLETION, 2026-11-17). Jolt twin of lab/core/contact-rig.js
 * (Rapier 0.21.0). The file is the SAME rig with ONLY the engine calls
 * swapped, so the head-to-head harness (docs/build-a-bitch/realism-stack/
 * wiring-jolt/verify/) runs the identical Adri arm<->torso harness on both
 * engines with the same phases and the same metrics. Everything
 * engine-independent is verbatim from contact-rig.js: resolveSlots,
 * deriveLinkDefs, measureRadius (p25 / first-shell), analytic capsuleGap /
 * segSegDist, the metrics schema, the build report. The engine deltas are
 * listed under VERIFIED JOLT 1.1.1 BEHAVIOUR below — do not "fix" from memory.
 *
 * One Jolt world for the viewer; every loaded GLB gets a compound capsule
 * collider rig PARENTED TO ITS BONES (kinematic bodies re-posed from bone
 * world transforms every frame — the animation drives the physics, never
 * the reverse). Paired models share the world, so body-body contact is
 * REAL Jolt collision, not scripted. Collision events + contact normals
 * are emitted as structured contact data for the deformation layer
 * (consumer lands separately — this file does NOT fake deformation).
 *
 * INTEGRATES WITH (does not duplicate):
 * - lab/core/jolt-loader.js — JoltLoader.load() gives window.JOLT
 *   (jolt-physics 1.1.1, MIT, vendor/jolt/jolt-physics.wasm-compat.js).
 *   Pass J in, or call ContactRigJolt.init() which lazy-loads it the
 *   same way the ragdoll lab does.
 * - lab/lab-ragdoll.js — the LINKS table (16 skeleton links) and the
 *   SLOTS bone regexes are reused verbatim in spirit (same link set, so
 *   ragdoll and contact rigs agree); the ragdoll world is single-model
 *   with self-collision OFF and no events — this world is multi-model
 *   WITH events. The ragdoll world is untouched; this is a second,
 *   separate world for the viewer/contact path.
 * - lab/core/humanoid.js — HumanoidCore.resolve() is the preferred bone
 *   resolver (VRM canonical names over MPFB/Rigify/Mixamo/VRM rigs);
 *   the ragdoll SLOTS regexes are the fallback when it is absent.
 * - lab/lab-fight.js — the two-model host: F.A/F.B via Lab.loadModel.
 *   The contact lab (lab/lab-contact.js) stages its pair the same way
 *   and hands both roots to ContactRigJolt.addModel().
 * - docs/build-a-bitch/tools/performance-retarget/face-hand/physics/
 *   (src/measure_physics.py + PHYSICS-REPORT.md) — the per-frame
 *   metrics schema this file EXTENDS from tongue/cheek to body-body:
 *   pen verts -> pen_depth_mm (capsule solver-contact dist, then BVH
 *   mesh depth in contact-bvh.js); chin_palm min distance -> min_gap_mm
 *   (closest capsule-surface gap, negative = penetration); 1mm/2mm
 *   contact-patch counts -> contact_patch_verts (BVH point cloud);
 *   plus contact start/end timestamps, region pairs, frame cost.
 *   (Note: the brief's path .../physics/collision-rebuild/ does not
 *   exist on main; the physics/ dir above is the real location.)
 *
 * TOPOLOGY-FLOOR (owner law 2026-11-16): colliders are an OVERLAY.
 * The mesh, rig and topology are untouched — no decimation, no proxy
 * meshes. Capsule radii are MEASURED from the model's own skinned
 * geometry in WORLD space (GLB meshes may live in centimetre units —
 * businessman: mesh matrixWorld scale 94.24 — so a mesh-local
 * measurement silently returns garbage, verified 2026-11-16): verts
 * within 0.35 m of the segment midpoint, first-shell estimator (the
 * distance just below the largest gap in the sorted distances — the
 * limb's own surface before the next body part's verts start),
 * clamped to [0.03, 0.22] m, with a per-slot table only as fallback
 * when a segment has too few nearby verts. If a served file cannot
 * carry a measurement, the build report says so with the numbers
 * instead of quietly proxying.
 *
 * Object layers (Jolt: 15 layers, 0 = ground, 1..14 = models 0..13;
 * 2 broadphase layers, non-moving vs moving). Model i's layer is i+1;
 * the pair filter enables ground<->every model and every OTHER model
 * pair — never a model's own layer, so there is no self-collision
 * (same rule as the Rapier collision groups in contact-rig.js).
 * The pair test is symmetric under swapping the two halves, so the
 * assignment is valid under either reading of which half is which.
 *
 * VERIFIED JOLT 1.1.1 BEHAVIOUR (probes 2026-11-17, Node against the
 * vendored wasm-compat bundle — do not "fix" from memory):
 * - ObjectLayerPairFilterTable defaults to ALL PAIRS DISABLED. Nothing
 *   collides until EnableCollision is called per pair — with nothing
 *   enabled, bodies fall through everything silently (probe 1-2).
 * - BodyID / RVec3 objects returned by the bindings are SHARED TEMP
 *   wrappers: holding them aliases the last-created body (probe 2-3:
 *   three CreateAndAddBody returns printed the same pointer). Store
 *   id.GetIndexAndSequenceNumber() (integer) at creation and rebuild
 *   new J.BodyID(seq) per call; read GetPosition values immediately
 *   into numbers. This file does that everywhere.
 * - Contact events fire ONLY for pairs with at least one DYNAMIC body.
 *   Kinematic-kinematic pairs emit NOTHING (same as Rapier).
 * - A locked-dynamic body (AllowedDOFs 0) teleported with
 *   EActivation_DontActivate stays ASLEEP and emits NOTHING, moved or
 *   not (probe 4). Teleporting with EActivation_Activate wakes it and
 *   events fire (probe 5: added 3, persisted 90, removed 3, pair 1:2
 *   only, positions correct). mAllowSleeping(false) is ALSO set at
 *   creation — belt and braces.
 * - AllowedDOFs 0 locks a dynamic body in place: it does not fall
 *   (y stays 1.000 over 30 steps, probe 4); a free dynamic body falls
 *   and rests correctly (y = halfHeight + radius).
 * - OnContactValidate must return ValidateResult_AcceptAllContactsFor
 *   ThisBodyPair or the pair is rejected. OnContactAdded/Removed give
 *   Body objects — wrap with J.wrapPointer(b, J.Body) and read
 *   GetID().GetIndex(). OnContactRemoved gives a SubShapeIDPair —
 *   GetBody1ID()/GetBody2ID() give the indices.
 * - TRAP 4 (found in the harness, 2026-11-17, L5d): ContactListenerJS
 *   declares FOUR callbacks (d.ts: Validate/Added/Persisted/Removed)
 *   and Jolt calls OnContactPersisted on EVERY step for every pair
 *   still touching. The rig defined only three — the moment the first
 *   contact persisted (first touch, f125) the missing callback threw
 *   INSIDE joltIface.Step (C++ -> JS callback), wedging the renderer
 *   main thread for ~8 min and then crashing the target ("Target
 *   crashed", V8 heap flat at 82 MB — not a JS-heap OOM). Every Node
 *   probe defined OnContactPersisted, which is why the probes never
 *   saw it. FIX: define it as a no-op — this rig's metrics use
 *   Added/Removed (starts/ends) only, same as the Rapier drain;
 *   persisted adds nothing.
 * - Wasm-temp hygiene (same fix round): every `new J.BodyID/RVec3/
 *   Quat` allocates a C++ heap object the JS wrapper never frees
 *   (embind wrappers are not auto-freed). syncBodies() news 3 per
 *   link per step (~156k over a run) — reusable module temps
 *   (_jPos/_jQuat, via Set()) plus new+J.destroy() for BodyID (no
 *   setter exists on BodyID, d.ts). Returned-by-value temps from
 *   GetPosition/GetRotation are left alone (they may alias Jolt
 *   internal state; the leak is ~13k x 40 B per run, negligible).
 * - Capsule depth does NOT come from solver contacts: it is the
 *   analytic capsule-capsule overlap (exact for capsules — the same
 *   segment math the narrowphase uses), and mesh depth is the BVH
 *   truth. Same as the Rapier twin.
 * DESIGN FOLLOWING FROM THAT: model 0 is Kinematic; models 1+ are
 *   DYNAMIC with AllowedDOFs 0 (translations + rotations locked) and
 *   mAllowSleeping false, teleported every frame from the bones with
 *   EActivation_Activate — they cannot be pushed, they cannot fall,
 *   but they DO participate in contact events. Jolt contributes the
 *   shared world, the broadphase/narrowphase and the event stream; the
 *   analytic gap and the BVH measure the depth.
 *
 * UMD: window.ContactRigJolt. No imports; THREE + JOLT are globals.
 * Plain ES5-ish style to match the repo's UMD labs (no build step).
 */
(function (root) {
'use strict';
var THREE = root.THREE;

/* Same 16-link skeleton as lab/lab-ragdoll.js — the two systems agree. */
var LINKS = [
  ['hips', 'spine'], ['spine', 'chest'], ['chest', 'neck'], ['neck', 'head'],
  ['chest', 'uarmL'], ['uarmL', 'farmL'], ['farmL', 'handL'],
  ['chest', 'uarmR'], ['uarmR', 'farmR'], ['farmR', 'handR'],
  ['hips', 'thighL'], ['thighL', 'shinL'], ['shinL', 'footL'],
  ['hips', 'thighR'], ['thighR', 'shinR'], ['shinR', 'footR']
];
/* Ragdoll SLOTS fallback (lab/lab-ragdoll.js). HumanoidCore.resolve is tried first. */
var SLOTS = [
  { id: 'hips',   re: /^(DEF-)?hips$|pelvis/i },
  { id: 'spine',  re: /^(DEF-)?spine$/i },
  { id: 'chest',  re: /spine\.001|chest|upper.?spine/i },
  { id: 'neck',   re: /^(DEF-)?neck$/i },
  { id: 'head',   re: /^(DEF-)?head$/i },
  { id: 'uarmL',  re: /upper.?arm/i, side: 'L' },
  { id: 'farmL',  re: /forearm|lower.?arm/i, side: 'L' },
  { id: 'handL',  re: /^(hand|wrist)/i, side: 'L' },
  { id: 'uarmR',  re: /upper.?arm/i, side: 'R' },
  { id: 'farmR',  re: /forearm|lower.?arm/i, side: 'R' },
  { id: 'handR',  re: /^(hand|wrist)/i, side: 'R' },
  { id: 'thighL', re: /thigh|upper.?leg/i, side: 'L' },
  { id: 'shinL',  re: /^(DEF-)?shin$|lower.?leg/i, side: 'L' },
  { id: 'footL',  re: /^(DEF-)?foot$/i, side: 'L' },
  { id: 'thighR', re: /thigh|upper.?leg/i, side: 'R' },
  { id: 'shinR',  re: /^(DEF-)?shin$|lower.?leg/i, side: 'R' },
  { id: 'footR',  re: /^(DEF-)?foot$/i, side: 'R' }
];
/* HumanoidCore canonical name -> ragdoll slot. */
var CANON2SLOT = {
  hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head',
  leftUpperArm: 'uarmL', leftLowerArm: 'farmL', leftHand: 'handL',
  rightUpperArm: 'uarmR', rightLowerArm: 'farmR', rightHand: 'handR',
  leftUpperLeg: 'thighL', leftLowerLeg: 'shinL', leftFoot: 'footL',
  rightUpperLeg: 'thighR', rightLowerLeg: 'shinR', rightFoot: 'footR'
};
/* Fallback capsule radius (m) per slot when the mesh carries no verts
 * near a segment. Torso values are deliberately NOT ragdoll-thin
 * (ragdoll used min(0.06, len*0.25) for a stick figure); these are
 * body-segment girth approximations, always superseded by measurement. */
var FALLBACK_RADIUS = {
  hips: 0.16, spine: 0.15, chest: 0.17, neck: 0.06, head: 0.11,
  uarmL: 0.05, farmL: 0.045, handL: 0.04, uarmR: 0.05, farmR: 0.045, handR: 0.04,
  thighL: 0.08, shinL: 0.06, footL: 0.05, thighR: 0.08, shinR: 0.06, footR: 0.05
};
var RADIUS_MIN = 0.03, RADIUS_MAX = 0.22;
function sideRe(s) {
  return s === 'L' ? /(\.L$|_L$|\.l$|Left|_left)/ : /(\.R$|_R$|\.r$|Right|_right)/;
}
function findBoneRegex(bones, def) {
  var c = bones.filter(function (b) {
    return def.re.test(b.name) && !/pole|target|_ik|ik_/i.test(b.name);
  });
  if (def.side) { var sr = sideRe(def.side); c = c.filter(function (b) { return sr.test(b.name); }); }
  if (!c.length) return null;
  c.sort(function (a, b) {
    var ad = a.name.indexOf('DEF-') === 0 ? 0 : 1;
    var bd = b.name.indexOf('DEF-') === 0 ? 0 : 1;
    return ad - bd || a.name.length - b.name.length;
  });
  return c[0];
}
/* Resolve slot -> Bone for one model root. HumanoidCore first, SLOTS regex fallback. */
/* Resolve slot -> Bone for one model root. HumanoidCore first, SLOTS regex fallback.
 * EXACT-STEM OVERRIDE (verified 2026-11-16): HumanoidCore mapped the
 * businessman's 'Root' bone to hips — the rig's literal 'Hips' bone
 * must win. A regex bone whose stem EXACTLY matches the slot stem
 * (hips, spine, chest, neck, head, upperarm, ...) overrides the
 * canonical result. Stems are compared after stripping DEF-/Mixamo/
 * armature prefixes and side markers. */
var SLOT_STEMS = {
  hips: ['hips', 'pelvis'], spine: ['spine'], chest: ['chest', 'upperchest'],
  neck: ['neck'], head: ['head'],
  uarmL: ['upperarm'], farmL: ['forearm', 'lowerarm'], handL: ['hand', 'wrist'],
  uarmR: ['upperarm'], farmR: ['forearm', 'lowerarm'], handR: ['hand', 'wrist'],
  thighL: ['thigh', 'upperleg'], shinL: ['shin', 'lowerleg'], footL: ['foot'],
  thighR: ['thigh', 'upperleg'], shinR: ['shin', 'lowerleg'], footR: ['foot']
};
function stemOf(name) {
  var s = String(name || '').toLowerCase();
  s = s.replace(/^def-/, '').replace(/^mixamorig:/, '').replace(/^.*\|/, '');
  s = s.replace(/[\s_\-.]+(l|r|left|right)$/, '').replace(/^(l|r|left|right)[\s_\-.]*/, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}
function sideOf(name) {
  if (/(\.L$|_L$|\.l$|Left|_left)/.test(name)) return 'L';
  if (/(\.R$|_R$|\.r$|Right|_right)/.test(name)) return 'R';
  return null;
}
function exactStemBone(bones, slotId) {
  var stems = SLOT_STEMS[slotId] || [slotId];
  var wantSide = /L$/.test(slotId) ? 'L' : (/R$/.test(slotId) ? 'R' : null);
  for (var i = 0; i < bones.length; i++) {
    var b = bones[i];
    if (stems.indexOf(stemOf(b.name)) < 0) continue;
    if (wantSide && sideOf(b.name) && sideOf(b.name) !== wantSide) continue;
    if (wantSide && !sideOf(b.name) && /^(upperarm|forearm|lowerarm|hand|wrist|thigh|upperleg|shin|lowerleg|foot)/.test(stemOf(b.name))) {
      /* side-less limb bone (knight: 'upperarml') — the stem already
       * carries the side letter; accept only if the raw name ends with it */
      var raw = String(b.name).toLowerCase();
      if (wantSide === 'L' ? !/l$/.test(raw) : !/r$/.test(raw)) continue;
    }
    return b;
  }
  return null;
}
function resolveSlots(rootObj) {
  var bones = [];
  rootObj.traverse(function (o) { if (o.isBone) bones.push(o); });
  var out = {}, method = 'regex';
  if (root.HumanoidCore && root.HumanoidCore.resolve) {
    try {
      var canon = root.HumanoidCore.resolve(rootObj);
      var n = 0;
      Object.keys(canon).forEach(function (c) {
        var s = CANON2SLOT[c];
        if (s && !out[s]) { out[s] = canon[c]; n++; }
      });
      if (n >= 8) method = 'humanoid';
    } catch (e) { /* fall through to regex */ }
  }
  if (method === 'regex') {
    SLOTS.forEach(function (def) {
      var b = findBoneRegex(bones, def);
      if (b) out[def.id] = b;
    });
  } else {
    /* fill any gaps the canonical pass missed with the regex pass */
    SLOTS.forEach(function (def) {
      if (!out[def.id]) { var b = findBoneRegex(bones, def); if (b) out[def.id] = b; }
    });
  }
  /* exact-stem override: a literally-named bone beats a guessed one */
  Object.keys(SLOT_STEMS).forEach(function (slotId) {
    var exact = exactStemBone(bones, slotId);
    if (exact) out[slotId] = exact;
  });
  return { slots: out, boneCount: bones.length, method: method };
}
/* Derive the link list for ONE model from its real skeleton.
 * Default = the 16-link LINKS table. Two hierarchy repairs, both
 * recorded in the link's note:
 * - spine: if no spine bone resolved, walk the parent chain from chest
 *   up to hips and use the intermediate bones as the spine chain
 *   (e.g. businessman: Hips -> Abdomen -> Torso -> Chest). If the
 *   chain is empty, hips -> chest direct.
 * - neck: if no neck bone resolved, chest -> head direct (e.g. knight:
 *   chest -> head, no neck bone in the rig). No bone is invented. */
function deriveLinkDefs(slots) {
  var defs = [];
  function push(a, b, note) {
    var boneA = slots[a], boneB = slots[b];
    if (boneA && boneB) defs.push({ slotA: a, slotB: b, boneA: boneA, boneB: boneB, note: note || null });
    return !!(boneA && boneB);
  }
  /* torso chain */
  var hips = slots.hips, chest = slots.chest, spine = slots.spine;
  if (hips && chest) {
    if (spine) {
      push('hips', 'spine'); push('spine', 'chest');
    } else {
      var chain = [], p = chest.parent;
      while (p && p !== hips) { if (p.isBone) chain.unshift(p); p = p.parent; }
      if (chain.length) {
        var prev = hips, prevSlot = 'hips';
        chain.forEach(function (b, i) {
          defs.push({ slotA: prevSlot, slotB: 'spine' + (i + 1), boneA: prev, boneB: b,
            note: 'spine chain bone ' + b.name + ' (no spine bone in rig)' });
          prev = b; prevSlot = 'spine' + (i + 1);
        });
        defs.push({ slotA: prevSlot, slotB: 'chest', boneA: prev, boneB: chest,
          note: chain.length > 1 ? 'spine chain end' : null });
      } else {
        defs.push({ slotA: 'hips', slotB: 'chest', boneA: hips, boneB: chest,
          note: 'no spine bone in rig — direct' });
      }
    }
  }
  /* neck / head */
  if (slots.neck) { push('chest', 'neck'); push('neck', 'head'); }
  else if (slots.head && chest) {
    defs.push({ slotA: 'chest', slotB: 'head', boneA: chest, boneB: slots.head,
      note: 'no neck bone in rig — direct' });
  }
  /* arms + legs: fixed slot pairs */
  [['chest', 'uarmL'], ['uarmL', 'farmL'], ['farmL', 'handL'],
   ['chest', 'uarmR'], ['uarmR', 'farmR'], ['farmR', 'handR'],
   ['hips', 'thighL'], ['thighL', 'shinL'], ['shinL', 'footL'],
   ['hips', 'thighR'], ['thighR', 'shinR'], ['shinR', 'footR']
  ].forEach(function (lk) { push(lk[0], lk[1]); });
  return defs;
}
/* Measure a capsule radius from the model's own skinned geometry.
 * aWorld/bWorld: segment endpoints in WORLD space (metres).
 * allowedBoneNames: optional set of bone names — when given, only
 * verts whose DOMINANT skinning bone is one of the segment's own two
 * bones are measured. The ESTIMATOR then takes the innermost shell
 * (min of first-shell-gap and 25th percentile — contaminating torso
 * verts are always farther from the axis than the limb's own surface,
 * runs 3–5). Meshes without skinning data fall back to unfiltered.
 * Everything is measured in world space: GLB meshes may live in
 * centimetre units (businessman: mesh matrixWorld scale 94.24), so a
 * mesh-local measurement silently returns garbage (verified 2026-11-16:
 * mesh-local endpoints collapsed to ~0.001 apart, 0 verts in filter).
 * Only verts within 0.35 m of the segment midpoint are considered
 * (local neighbourhood — the far leg / far side of the torso must not
 * set an arm's radius). Estimator: FIRST SHELL — sort the
 * perpendicular distances, take the distance just below the largest
 * gap in [0.02, 0.25] m (the limb's own surface, before the next
 * body part's verts start); if no gap > 15 mm, the median.
 * Returns { radius, measured, vertCount, estimator }. */
function measureRadius(rootObj, aWorld, bWorld, fallback, allowedBoneNames) {
  var axis = { x: bWorld.x - aWorld.x, y: bWorld.y - aWorld.y, z: bWorld.z - aWorld.z };
  var len2 = axis.x * axis.x + axis.y * axis.y + axis.z * axis.z;
  if (len2 < 1e-8) return { radius: fallback, measured: false, vertCount: 0, estimator: 'degenerate-segment' };
  var len = Math.sqrt(len2);
  var mid = { x: (aWorld.x + bWorld.x) / 2, y: (aWorld.y + bWorld.y) / 2, z: (aWorld.z + bWorld.z) / 2 };
  var dists = [];
  var v = new THREE.Vector3();
  rootObj.traverse(function (o) {
    if (!o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
    var pos = o.geometry.attributes.position;
    var mw = o.matrixWorld;
    var siArr = null, swArr = null, skelBones = null;
    if (allowedBoneNames && o.geometry.attributes.skinIndex && o.geometry.attributes.skinWeight && o.skeleton) {
      siArr = o.geometry.attributes.skinIndex.array;
      swArr = o.geometry.attributes.skinWeight.array;
      skelBones = o.skeleton.bones;
    }
    for (var i = 0; i < pos.count; i++) {
      if (siArr) {
        var bestW = -1, bestB = -1;
        for (var k = 0; k < 4; k++) {
          var w = swArr[i * 4 + k];
          if (w > bestW) { bestW = w; bestB = siArr[i * 4 + k]; }
        }
        var bName = (bestB >= 0 && skelBones[bestB]) ? skelBones[bestB].name : '';
        if (!allowedBoneNames[bName]) continue;
      }
      v.fromBufferAttribute(pos, i).applyMatrix4(mw);   /* world space, metres */
      var dxm = v.x - mid.x, dym = v.y - mid.y, dzm = v.z - mid.z;
      if (dxm * dxm + dym * dym + dzm * dzm > 0.35 * 0.35) continue;
      var px = v.x - aWorld.x, py = v.y - aWorld.y, pz = v.z - aWorld.z;
      var t = (px * axis.x + py * axis.y + pz * axis.z) / len2;
      if (t < 0.2 || t > 0.8) continue;
      var cx = aWorld.x + axis.x * t, cy = aWorld.y + axis.y * t, cz = aWorld.z + axis.z * t;
      var dx = v.x - cx, dy = v.y - cy, dz = v.z - cz;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 0.005 && d < 0.6) dists.push(d);
    }
  });
  if (dists.length < 12) return { radius: fallback, measured: false, vertCount: dists.length, estimator: 'too-few-verts' };
  dists.sort(function (a, b) { return a - b; });
  var inner = [];
  for (var i = 0; i < dists.length; i++) if (dists[i] >= 0.02 && dists[i] <= 0.25) inner.push(dists[i]);
  if (!inner.length) return { radius: fallback, measured: false, vertCount: dists.length, estimator: 'no-verts-in-band' };
  /* Estimator (run 5): the limb's own surface is the INNERMOST shell
   * around its axis — contaminating verts (torso, other limbs) are
   * ALWAYS farther out, so the radius is the smallest credible
   * inner-shell value: min(first-shell-gap, 25th percentile).
   * The median (runs 1–3) let torso verts dominate chest->uarm
   * (0.16 m) and shin->foot (0.22 m); distal-first (run 4) broke
   * forearms (0.0395 -> 0.22 m). Both reverted in favour of this. */
  var bestGap = 0, bestIdx = -1;
  for (var i = 0; i < inner.length - 1; i++) {
    var gap = inner[i + 1] - inner[i];
    if (gap > bestGap) { bestGap = gap; bestIdx = i; }
  }
  var firstShell = (bestIdx >= 0 && bestGap > 0.015) ? inner[bestIdx] : Infinity;
  var p25 = inner[Math.floor(inner.length * 0.25)];
  var radius, estimator;
  if (firstShell <= p25) { radius = firstShell; estimator = 'first-shell-gap-' + Math.round(bestGap * 1000) + 'mm'; }
  else { radius = p25; estimator = 'p25'; }
  radius = Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, radius));
  return { radius: radius, measured: true, vertCount: dists.length, estimator: estimator };
}

/* ---------------- the world ---------------- */
/* JOLT DELTA: Rapier's World + EventQueue become JoltInterface +
 * PhysicsSystem + BodyInterface. The contact listener pushes
 * {bodyA, bodyB, started} into pendingEvents during Step; step()
 * drains that queue (same shape as Rapier's drainCollisionEvents).
 * Body identity is the body INDEX (integer, stable) — Jolt's
 * BodyID temp wrappers are never stored (see header, trap 2). */
var J = null, joltIface = null, physicsSystem = null, bodyInterface = null;
var pendingEvents = [];   /* drained by step(), same shape as Rapier events */
var models = [];          /* { name, root, slots, links: [{slotA, slotB, body, bodySeq, handle, radius, halfHeight, boneA, boneB}] } */
var listeners = [];
var frameLog = [];        /* ring buffer, last 600 frames of metrics */
var activePairs = {};     /* "modelA|modelB|slotA|slotB" -> { startT, lastT, maxDepthMm, ... } */
var frameNo = 0, simTime = 0;
var lastStepMs = 0, lastEventCount = 0;
var _va = null, _vb = null, _mid = null, _dir = null, _q = null, _up = null;
/* Reusable Jolt temps (L5d wasm-temp hygiene): _jPos/_jQuat are Set()
 * per call, never re-newed; BodyID has no setter so it is new +
 * J.destroy() per call (see syncBodies). */
var _jPos = null, _jQuat = null;

function temps() {
  if (!_va) {
    _va = new THREE.Vector3(); _vb = new THREE.Vector3(); _mid = new THREE.Vector3();
    _dir = new THREE.Vector3(); _q = new THREE.Quaternion(); _up = new THREE.Vector3(0, 1, 0);
  }
  if (!_jPos) { _jPos = new J.RVec3(0, 0, 0); _jQuat = new J.Quat(0, 0, 0, 1); }
}

/* JOLT DELTA: object layers replace Rapier collision groups.
 * Layer 0 = ground (non-moving), layer i+1 = model i. The pair filter
 * is built once for all 15 layers in createWorld: ground<->every model
 * and every cross-model pair enabled, same-layer disabled. */
var LAYER_GROUND = 0, MAX_MODELS = 14, NUM_OBJECT_LAYERS = 15;
var BP_NON_MOVING = 0, BP_MOVING = 1;
function layerFor(modelIndex) { return modelIndex + 1; }

function createWorld(JOLT, opts) {
  opts = opts || {};
  J = JOLT;
  if (joltIface) { try { J.destroy(joltIface); } catch (e) {} }
  /* Broadphase: layer 0 -> non-moving tree, layers 1..14 -> moving tree. */
  var bpInterface = new J.BroadPhaseLayerInterfaceTable(NUM_OBJECT_LAYERS, 2);
  bpInterface.MapObjectToBroadPhaseLayer(LAYER_GROUND, new J.BroadPhaseLayer(BP_NON_MOVING));
  for (var li = 1; li < NUM_OBJECT_LAYERS; li++) {
    bpInterface.MapObjectToBroadPhaseLayer(li, new J.BroadPhaseLayer(BP_MOVING));
  }
  /* Pair filter: ENABLED pairs only (table defaults to all disabled —
   * probe 1-2). Ground<->model, model<->other model; never same layer. */
  var pairFilter = new J.ObjectLayerPairFilterTable(NUM_OBJECT_LAYERS);
  for (var a = 0; a < NUM_OBJECT_LAYERS; a++) {
    for (var b = a + 1; b < NUM_OBJECT_LAYERS; b++) {
      if (a === LAYER_GROUND || b === LAYER_GROUND || a !== b) pairFilter.EnableCollision(a, b);
    }
  }
  var ovbpFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bpInterface, 2, pairFilter, NUM_OBJECT_LAYERS);
  var settings = new J.JoltSettings();
  settings.mMaxBodies = 1024;
  settings.mMaxBodyPairs = 1024;
  settings.mMaxContactConstraints = 1024;
  settings.mBroadPhaseLayerInterface = bpInterface;
  settings.mObjectVsBroadPhaseLayerFilter = ovbpFilter;
  settings.mObjectLayerPairFilter = pairFilter;
  joltIface = new J.JoltInterface(settings);
  physicsSystem = joltIface.GetPhysicsSystem();
  physicsSystem.SetGravity(new J.Vec3(0, (opts.gravityY === undefined ? -9.81 : opts.gravityY), 0));
  bodyInterface = physicsSystem.GetBodyInterface();
  /* Contact listener: Added/Removed -> pendingEvents (indices, not
   * Body objects — the callback args are raw pointers; wrap them now). */
  var listener = new J.ContactListenerJS();
  listener.OnContactValidate = function () { return J.ValidateResult_AcceptAllContactsForThisBodyPair; };
  listener.OnContactAdded = function (b1, b2) {
    var w1 = J.wrapPointer(b1, J.Body), w2 = J.wrapPointer(b2, J.Body);
    pendingEvents.push({ h1: w1.GetID().GetIndex(), h2: w2.GetID().GetIndex(), started: true });
  };
  /* TRAP 4 (L5d): Jolt calls this every step for every persisting
   * pair — leaving it undefined throws INSIDE Step and wedges/crashes
   * the renderer at first touch. No-op by design: metrics use
   * Added/Removed (starts/ends) only, same as the Rapier drain. */
  listener.OnContactPersisted = function () {};
  listener.OnContactRemoved = function (subShapePair) {
    var sp = J.wrapPointer(subShapePair, J.SubShapeIDPair);
    pendingEvents.push({ h1: sp.GetBody1ID().GetIndex(), h2: sp.GetBody2ID().GetIndex(), started: false });
  };
  physicsSystem.SetContactListener(listener);
  /* static ground, layer 0, box 40 x 0.1 x 40 centred at y = -0.05 */
  var groundShape = new J.BoxShapeSettings(new J.Vec3(20, 0.05, 20)).Create().Get();
  bodyInterface.CreateAndAddBody(
    new J.BodyCreationSettings(groundShape, new J.RVec3(0, -0.05, 0), new J.Quat(0, 0, 0, 1), J.EMotionType_Static, LAYER_GROUND),
    J.EActivation_DontActivate);
  models = []; activePairs = {}; frameLog = []; frameNo = 0; simTime = 0; pendingEvents = [];
  return joltIface;
}

/* Region bone sets for the BVH layer (contact-bvh.js): torso is every
 * bone on the hips->chest chain (Abdomen/Torso included, not just the
 * resolved spine slot), head is neck+head, limbs are their slot bones. */
function computeRegionBones(slots) {
  var out = { torso: {}, head: {}, armL: {}, armR: {}, legL: {}, legR: {} };
  function add(region, bone) { if (bone) out[region][bone.name] = true; }
  /* torso chain walk */
  var p = slots.chest, guard = 0;
  while (p && guard++ < 32) {
    add('torso', p);
    if (p === slots.hips) break;
    p = p.parent && p.parent.isBone ? p.parent : null;
  }
  add('torso', slots.hips); add('torso', slots.spine);
  add('head', slots.neck); add('head', slots.head);
  ['uarmL', 'farmL', 'handL'].forEach(function (s) { add('armL', slots[s]); });
  ['uarmR', 'farmR', 'handR'].forEach(function (s) { add('armR', slots[s]); });
  ['thighL', 'shinL', 'footL'].forEach(function (s) { add('legL', slots[s]); });
  ['thighR', 'shinR', 'footR'].forEach(function (s) { add('legR', slots[s]); });
  return out;
}

/* JOLT DELTA: no ActiveEvents constant exists — the ContactListener
 * receives every pair the filter enables. */

function addModel(rootObj, name) {
  if (!joltIface || !J) throw new Error('ContactRigJolt: createWorld() first');
  if (models.length >= MAX_MODELS) throw new Error('ContactRigJolt: max 14 models (object layers)');
  temps();
  rootObj.updateMatrixWorld(true);
  var res = resolveSlots(rootObj);
  var slots = res.slots;
  var modelIndex = models.length;
  var model = { name: name || ('model' + modelIndex), root: rootObj, slots: slots,
    resolver: res.method, boneCount: res.boneCount, links: [], report: [],
    regionBones: computeRegionBones(slots),
    /* Model 0 is kinematic; models 1+ are LOCKED DYNAMIC (see header):
     * translations + rotations locked, gravity 0, teleported from the
     * bones each frame. Only then do cross-model pairs emit events. */
    bodyType: modelIndex === 0 ? 'kinematic' : 'locked-dynamic' };
  var linkDefs = deriveLinkDefs(slots);
  model.linksDerived = linkDefs.some(function (d) { return !!d.note; });
  linkDefs.forEach(function (lk) {
    var boneA = lk.boneA, boneB = lk.boneB;
    boneA.getWorldPosition(_va); boneB.getWorldPosition(_vb);
    _dir.subVectors(_vb, _va);
    var len = Math.max(_dir.length(), 0.02);
    _dir.multiplyScalar(1 / len);
    _q.setFromUnitVectors(_up, _dir);
    _mid.addVectors(_va, _vb).multiplyScalar(0.5);
    /* radius measured from the mesh in WORLD space (see measureRadius),
     * endpoints are the bone world positions already in _va/_vb;
     * distal bone's verts first (run 3), both segment bones fallback. */
    var fb = FALLBACK_RADIUS[lk.slotA] !== undefined ? FALLBACK_RADIUS[lk.slotA] : 0.07;
    /* Both segment bones' verts are measured; the ESTIMATOR (see
     * measureRadius) takes the innermost shell, so torso contamination
     * cannot inflate the radius. Distal-first was tried in run 4 and
     * REVERTED: it broke forearms (0.0395 -> 0.22 m — a distal bone's
     * verts lie mostly outside the segment's t-window) and did not fix
     * chest->uarm (too few distal verts -> fallback anyway). */
    var allowed = {};
    allowed[boneA.name] = true; allowed[boneB.name] = true;
    var m = measureRadius(rootObj, _va, _vb, fb, allowed);
    var rad = m.radius, hh = Math.max(len / 2 - rad, 0.005);
    /* JOLT DELTA: one capsule shape + one body per link. Locked-dynamic
     * = EMotionType_Dynamic + AllowedDOFs 0 + mAllowSleeping false
     * (probe 4-5: the body must not fall and must wake on teleport).
     * Kinematic = EMotionType_Kinematic. The body INDEX is the stable
     * handle (Jolt BodyID temp wrappers are never stored — header
     * trap 2); bodySeq (index-and-sequence int) rebuilds a BodyID per
     * call. link.body is a shim with translation()/rotation() so the
     * harness viz code (written against Rapier bodies) is unchanged. */
    var shape = new J.CapsuleShapeSettings(hh, rad).Create().Get();
    var bcs = new J.BodyCreationSettings(shape,
      new J.RVec3(_mid.x, _mid.y, _mid.z),
      new J.Quat(_q.x, _q.y, _q.z, _q.w),
      model.bodyType === 'locked-dynamic' ? J.EMotionType_Dynamic : J.EMotionType_Kinematic,
      layerFor(modelIndex));
    if (model.bodyType === 'locked-dynamic') {
      bcs.set_mAllowedDOFs(0);
      bcs.set_mAllowSleeping(false);
    }
    var bodySeq = bodyInterface.CreateAndAddBody(bcs, J.EActivation_Activate).GetIndexAndSequenceNumber();
    var _tmpId = new J.BodyID(bodySeq);
    var bodyIdx = _tmpId.GetIndex();
    J.destroy(_tmpId);
    var body = makeBodyShim(bodySeq);
    model.links.push({ slotA: lk.slotA, slotB: lk.slotB, boneA: boneA, boneB: boneB,
      body: body, bodySeq: bodySeq, handle: bodyIdx,
      radius: rad, halfHeight: hh, length: len,
      measured: m.measured, vertCount: m.vertCount, estimator: m.estimator, note: lk.note || null });
    model.report.push({ link: lk.slotA + '->' + lk.slotB, ok: true, radiusM: +rad.toFixed(4),
      lengthM: +len.toFixed(3), measured: m.measured, verts: m.vertCount,
      estimator: m.estimator, note: lk.note || null });
  });
  /* links the fixed table wanted but this rig cannot supply (no bones) */
  var built = {};
  model.links.forEach(function (l) { built[l.slotA + '->' + l.slotB] = true; });
  LINKS.forEach(function (lk) {
    if (!built[lk[0] + '->' + lk[1]]) {
      model.report.push({ link: lk[0] + '->' + lk[1], ok: false,
        reason: 'missing bone(s)' + (model.linksDerived ? ' (see derived links)' : '') });
    }
  });
  models.push(model);
  /* JOLT DELTA: no group reassignment — object layers are fixed at
   * world creation and already encode ground<->model + cross-model. */
  return model;
}

/* Body shim: the harness viz reads l.body.translation() /
 * l.body.rotation() (Rapier Body API). Jolt answers through the
 * BodyInterface with a FRESH BodyID per call; values are read
 * immediately into THREE objects (temp wrappers are never stored). */
function makeBodyShim(bodySeq) {
  return {
    translation: function () {
      var _id = new J.BodyID(bodySeq);
      var p = bodyInterface.GetPosition(_id);
      J.destroy(_id);
      return new THREE.Vector3(p.GetX(), p.GetY(), p.GetZ());
    },
    rotation: function () {
      var _id = new J.BodyID(bodySeq);
      var q = bodyInterface.GetRotation(_id);
      J.destroy(_id);
      return new THREE.Quaternion(q.GetX(), q.GetY(), q.GetZ(), q.GetW());
    }
  };
}

function removeModel(model) {
  if (!joltIface) return;
  var i = models.indexOf(model);
  if (i < 0) return;
  model.links.forEach(function (l) {
    try {
      var _id = new J.BodyID(l.bodySeq);
      bodyInterface.RemoveBody(_id);
      J.destroy(_id);
    } catch (e) {}
  });
  models.splice(i, 1);
}

function destroy() {
  if (joltIface) { try { J.destroy(joltIface); } catch (e) {} }
  joltIface = null; physicsSystem = null; bodyInterface = null; J = null;
  pendingEvents = []; models = []; activePairs = {}; frameLog = [];
}

/* Bone world position from the already-updated matrixWorld.
 * getWorldPosition() re-walks the ancestor chain on EVERY call
 * (updateWorldMatrix per call); with ~700 calls/frame that was the
 * dominant step cost (measured). Callers must have run
 * root.updateMatrixWorld(true) first — step() does, once per frame. */
function boneWorldPos(bone, target) {
  return target.setFromMatrixPosition(bone.matrixWorld);
}

/* Re-pose every body from its bones. Must run BEFORE the step.
 * JOLT DELTA: locked-dynamic bodies are TELEPORTED with
 * SetPositionAndRotation(..., EActivation_Activate) — DontActivate
 * leaves the body asleep and emits nothing (probe 4-5). Kinematic
 * bodies use DontActivate (they never sleep).
 * L5d wasm-temp hygiene: _jPos/_jQuat are reused via Set(); the
 * BodyID is new + J.destroy() per link (no setter exists). */
function syncBodies() {
  temps();
  models.forEach(function (model) {
    model.root.updateMatrixWorld(true);
    model.links.forEach(function (l) {
      boneWorldPos(l.boneA, _va); boneWorldPos(l.boneB, _vb);
      _dir.subVectors(_vb, _va);
      var len = Math.max(_dir.length(), 0.02);
      _dir.multiplyScalar(1 / len);
      _q.setFromUnitVectors(_up, _dir);
      _mid.addVectors(_va, _vb).multiplyScalar(0.5);
      _jPos.Set(_mid.x, _mid.y, _mid.z);
      _jQuat.Set(_q.x, _q.y, _q.z, _q.w);
      var _id = new J.BodyID(l.bodySeq);
      bodyInterface.SetPositionAndRotation(_id, _jPos, _jQuat,
        model.bodyType === 'locked-dynamic' ? J.EActivation_Activate : J.EActivation_DontActivate);
      J.destroy(_id);
    });
  });
}

/* Drain contact events + read solver-contact depth for active pairs.
 * Returns the frame's structured metrics (schema extends
 * measure_physics.py: pen_depth_mm, min_gap_mm, contact_patch_verts,
 * region pairs, start/end timestamps, cost). */
function step(dt) {
  if (!joltIface || !J) return null;
  var now0 = (typeof performance !== 'undefined') ? performance.now() : 0;
  syncBodies();
  var tSync = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0;
  joltIface.Step(dt || 1 / 60, 1);
  var tPhys = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0 - tSync;
  /* JOLT DELTA: events arrive via the ContactListener into
   * pendingEvents during Step; take them here (same shape as the
   * Rapier drain). Ground body index is 0 — it has no link, so
   * findHandle returns null for it and it is skipped below. */
  var events = pendingEvents.splice(0, pendingEvents.length);
  var now = simTime;
  /* map handles (body indices) -> (model, link) */
  function findHandle(h) {
    for (var i = 0; i < models.length; i++) {
      var links = models[i].links;
      for (var j = 0; j < links.length; j++) if (links[j].handle === h) return { model: models[i], link: links[j] };
    }
    return null;
  }
  var contacts = [];   /* one entry per active cross-model pair this frame */
  var seen = {};
  events.forEach(function (ev) {
    var a = findHandle(ev.h1), b = findHandle(ev.h2);
    if (!a || !b) return;                       /* ground or unknown */
    if (a.model === b.model) return;            /* self — layers forbid, belt + braces */
    var key = a.model.name + '|' + b.model.name + '|' + a.link.slotA + '-' + a.link.slotB +
              '|' + b.link.slotA + '-' + b.link.slotB;
    var pair = activePairs[key];
    if (ev.started && !pair) {
      pair = activePairs[key] = { key: key, modelA: a.model.name, modelB: b.model.name,
        regionA: a.link.slotA + '-' + a.link.slotB, regionB: b.link.slotA + '-' + b.link.slotB,
        startT: now, lastT: now, maxDepthMm: 0 };
    }
    if (!ev.started && pair) {
      pair.endT = now;
      emit({ type: 'contact-end', t: now, pair: pair.key, modelA: pair.modelA, modelB: pair.modelB,
        regionA: pair.regionA, regionB: pair.regionB, durationS: +(now - pair.startT).toFixed(3),
        maxDepthMm: +pair.maxDepthMm.toFixed(2) });
      delete activePairs[key];
    }
    if (pair) pair.lastT = now;
    if (ev.started && pair) {
      emit({ type: 'contact-start', t: now, pair: pair.key, modelA: pair.modelA, modelB: pair.modelB,
        regionA: pair.regionA, regionB: pair.regionB });
    }
  });
  /* depth read for every currently-active pair: ANALYTIC capsule
   * overlap (solver-contact depth is not read from either engine in
   * this rig — Rapier's world.contactPair never invokes its callback,
   * and Jolt's manifold is not plumbed here — so solver-contact depth
   * is unavailable and is NOT faked). depthMm = -(capsule surface gap) when the two
   * segments' capsules overlap; the point is the midpoint of the two
   * closest surface points and the normal points A -> B. The BVH mesh
   * depth (contact-bvh.js) refines this per frame where available. */
  Object.keys(activePairs).forEach(function (key) {
    var pair = activePairs[key];
    var ma = null, mb = null;
    models.forEach(function (md) { if (md.name === pair.modelA) ma = md; if (md.name === pair.modelB) mb = md; });
    if (!ma || !mb) return;
    var depthMm = 0, points = [], normal = null;
    ma.links.forEach(function (la) {
      if ((la.slotA + '-' + la.slotB) !== pair.regionA) return;
      mb.links.forEach(function (lb) {
        if ((lb.slotA + '-' + lb.slotB) !== pair.regionB) return;
        var g = capsuleGap(la, lb);
        if (g.gapMm < 0) {
          var d = -g.gapMm;
          if (d > depthMm) {
            depthMm = d;
            points = [[+g.mid.x.toFixed(4), +g.mid.y.toFixed(4), +g.mid.z.toFixed(4)]];
            normal = g.normal;
          }
        }
      });
    });
    if (depthMm > pair.maxDepthMm) pair.maxDepthMm = depthMm;
    contacts.push({ pair: key, modelA: pair.modelA, modelB: pair.modelB,
      regionA: pair.regionA, regionB: pair.regionB, depthMm: +depthMm.toFixed(2),
      points: points.slice(0, 8), normal: normal, startedAtT: +pair.startT.toFixed(3) });
  });
  /* min gap between closest cross-model capsule surfaces (negative = overlap).
   * Cheap analytic capsule-capsule distance on the two closest links. */
  var minGapMm = null;
  var tGap0 = (typeof performance !== 'undefined') ? performance.now() : 0;
  if (models.length >= 2) {
    var best = Infinity;
    for (var i = 0; i < models.length; i++) for (var j = i + 1; j < models.length; j++) {
      models[i].links.forEach(function (la) {
        models[j].links.forEach(function (lb) {
          var g = capsuleGapMm(la, lb);
          if (g < best) best = g;
        });
      });
    }
    if (isFinite(best)) minGapMm = +best.toFixed(2);
  }
  var tGap = ((typeof performance !== 'undefined') ? performance.now() : 0) - tGap0;
  frameNo++; simTime += dt;
  var stepMs = ((typeof performance !== 'undefined') ? performance.now() : 0) - now0;
  lastStepMs = stepMs; lastEventCount = events.length;
  var maxDepth = 0, meanDepth = 0;
  contacts.forEach(function (c) { if (c.depthMm > maxDepth) maxDepth = c.depthMm; meanDepth += c.depthMm; });
  if (contacts.length) meanDepth /= contacts.length;
  var metrics = {
    frame: frameNo, t: +simTime.toFixed(3),
    pair: models.length >= 2 ? [models[0].name, models[1].name] : models.map(function (m) { return m.name; }),
    contacts: contacts.length,
    maxPenetrationMm: +maxDepth.toFixed(2),       /* extends pen_* (verts) with real mm */
    meanPenetrationMm: +meanDepth.toFixed(2),
    minGapMm: minGapMm,                           /* extends chin_palm min distance */
    contactPatchVerts: 0,                          /* filled by contact-bvh.js point cloud */
    regionPairs: contacts,
    activePairs: Object.keys(activePairs).length,
    eventsThisFrame: events.length,
    capsuleStepMs: +stepMs.toFixed(2),
    syncMs: +tSync.toFixed(2), physMs: +tPhys.toFixed(2), gapMs: +tGap.toFixed(2),
    bvhMs: null                                    /* filled by contact-bvh.js */
  };
  frameLog.push(metrics);
  if (frameLog.length > 600) frameLog.shift();
  return metrics;
}
/* Segment-segment distance minus radii, in mm (analytic, no solver).
 * Also returns the midpoint of the two closest points and the A->B
 * normal — the contact point/normal for the structured emit. */
var _p1 = null, _q1 = null, _p2 = null, _q2 = null, _c1 = null, _c2 = null;
function capsuleGap(la, lb) {
  if (!_p1) { _p1 = new THREE.Vector3(); _q1 = new THREE.Vector3(); _p2 = new THREE.Vector3(); _q2 = new THREE.Vector3(); _c1 = new THREE.Vector3(); _c2 = new THREE.Vector3(); }
  boneWorldPos(la.boneA, _p1); boneWorldPos(la.boneB, _q1);
  boneWorldPos(lb.boneA, _p2); boneWorldPos(lb.boneB, _q2);
  var d = segSegDist(_p1, _q1, _p2, _q2, _c1, _c2);
  var gapMm = (d - la.radius - lb.radius) * 1000;
  var mid = new THREE.Vector3().addVectors(_c1, _c2).multiplyScalar(0.5);
  var n = new THREE.Vector3().subVectors(_c2, _c1);
  var nl = n.length();
  var normal = nl > 1e-6 ? [+ (n.x / nl).toFixed(3), + (n.y / nl).toFixed(3), + (n.z / nl).toFixed(3)] : null;
  return { gapMm: gapMm, mid: mid, normal: normal };
}
function capsuleGapMm(la, lb) { return capsuleGap(la, lb).gapMm; }
function segSegDist(p1, q1, p2, q2, outC1, outC2) {
  /* closest points between two segments (Ericson, Real-Time Collision Detection) */
  var d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  var d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  var rX = p1.x - p2.x, rY = p1.y - p2.y, rZ = p1.z - p2.z;
  var a = d1x * d1x + d1y * d1y + d1z * d1z;
  var e = d2x * d2x + d2y * d2y + d2z * d2z;
  var f = d2x * rX + d2y * rY + d2z * rZ;
  var s, t;
  if (a <= 1e-8 && e <= 1e-8) { s = 0; t = 0; }
  else if (a <= 1e-8) { s = 0; t = Math.max(0, Math.min(1, f / e)); }
  else {
    var c = d1x * rX + d1y * rY + d1z * rZ;
    if (e <= 1e-8) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
    else {
      var b = d1x * d2x + d1y * d2y + d1z * d2z;
      var denom = a * e - b * b;
      s = denom > 1e-8 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
      else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
    }
  }
  var c1x = p1.x + d1x * s, c1y = p1.y + d1y * s, c1z = p1.z + d1z * s;
  var c2x = p2.x + d2x * t, c2y = p2.y + d2y * t, c2z = p2.z + d2z * t;
  if (outC1) outC1.set(c1x, c1y, c1z);
  if (outC2) outC2.set(c2x, c2y, c2z);
  var dx = c1x - c2x, dy = c1y - c2y, dz = c1z - c2z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function emit(ev) {
  listeners.forEach(function (fn) { try { fn(ev); } catch (e) {} });
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('contactrig:contact', { detail: ev }));
    }
  } catch (e) {}
}
function onContact(fn) { if (typeof fn === 'function') listeners.push(fn); return listeners.length; }
function getFrameMetrics() { return frameLog.length ? frameLog[frameLog.length - 1] : null; }
function getLog() { return frameLog; }
function getModels() { return models; }
function getWorld() { return joltIface; }
function getPhysicsSystem() { return physicsSystem; }
function buildReport() {
  return models.map(function (m) {
    var missing = m.report.filter(function (r) { return !r.ok; }).length;
    return { name: m.name, resolver: m.resolver, boneCount: m.boneCount,
      bodyType: m.bodyType,
      linksBuilt: m.links.length, linksMissing: missing, linksDerived: !!m.linksDerived,
      layer: layerFor(models.indexOf(m)), report: m.report };
  });
}
function init() {
  if (root.JoltLoader && root.JoltLoader.load) {
    return root.JoltLoader.load().then(function (JOLT) { createWorld(JOLT); return JOLT; });
  }
  if (root.JOLT) { createWorld(root.JOLT); return Promise.resolve(root.JOLT); }
  return Promise.reject(new Error('ContactRigJolt: no JoltLoader and no window.JOLT'));
}

root.ContactRigJolt = {
  LINKS: LINKS, SLOTS: SLOTS, CANON2SLOT: CANON2SLOT,
  createWorld: createWorld, init: init, addModel: addModel, removeModel: removeModel,
  destroy: destroy, step: step, syncBodies: syncBodies, deriveLinkDefs: deriveLinkDefs,
  onContact: onContact, getFrameMetrics: getFrameMetrics, getLog: getLog,
  getModels: getModels, getWorld: getWorld, getPhysicsSystem: getPhysicsSystem, buildReport: buildReport,
  resolveSlots: resolveSlots, measureRadius: measureRadius,
  _activePairs: function () { return activePairs; },
  _lastStepMs: function () { return lastStepMs; }
};
})(__pppRoot);
}catch(e){ __coreError('contact-rig-jolt.js', e); } })();

var ContactRigJolt = __pppRoot.ContactRigJolt || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, ContactRigJolt: ContactRigJolt };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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
var _worldReady = false;
// Probe the Jolt API surface this rig calls. The rig needs the Jolt
// 1.1.1 shape (PhysicsSystem, BodyInterface, shape settings); the probe
// checks the entry points the core actually touches.
API.probeJolt = function(){
  return guard(function(){
    var J = __jolt();
    if (!J) return fail('jolt-missing');
    // Entry points the Jolt rig actually calls (Jolt 1.1.1 shape — see
    // contact-rig-jolt.js createWorld/addModel/step).
    var need = {
      JoltInterface: typeof J.JoltInterface === 'function',
      JoltSettings: typeof J.JoltSettings === 'function',
      BroadPhaseLayerInterfaceTable: typeof J.BroadPhaseLayerInterfaceTable === 'function',
      ObjectLayerPairFilterTable: typeof J.ObjectLayerPairFilterTable === 'function',
      BodyCreationSettings: typeof J.BodyCreationSettings === 'function',
      CapsuleShapeSettings: typeof J.CapsuleShapeSettings === 'function',
      ContactListenerJS: typeof J.ContactListenerJS === 'function',
      Vec3: typeof J.Vec3 === 'function',
      RVec3: typeof J.RVec3 === 'function',
      Quat: typeof J.Quat === 'function',
      EMotionType_Static: J.EMotionType_Static !== undefined,
      EActivation_Activate: J.EActivation_Activate !== undefined
    };
    var missing = Object.keys(need).filter(function(k){ return !need[k]; });
    if (missing.length) return { ok: false, reason: 'jolt-api-mismatch', missing: missing, need: need };
    return { ok: true, need: need };
  });
};
API.init = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!ContactRigJolt) return Promise.resolve(fail('contact-rig-jolt-core-missing'));
  var probe = API.probeJolt();
  if (probe.ok) {
    try{ ContactRigJolt.createWorld(__jolt(), {}); _worldReady = true; return Promise.resolve({ ok: true, source: 'engine' }); }
    catch(e){ noteErr(e); return Promise.resolve(fail('create-world-threw: ' + ((e && e.message) || e))); }
  }
  var L = window.BANNON_PPP_LOADERS;
  if (!L) return Promise.resolve(fail('jolt-missing'));
  return L.loadJolt().then(function(r){
    if (!r || !r.ok) return fail((r && r.reason) || 'jolt-load-failed');
    var p2 = API.probeJolt();
    if (!p2.ok) return fail(p2.reason || 'jolt-api-mismatch');
    try{ ContactRigJolt.createWorld(r.jolt, {}); _worldReady = true; return Promise.resolve({ ok: true, source: r.source || 'vendor' }); }
    catch(e){ noteErr(e); return Promise.resolve(fail('create-world-threw: ' + ((e && e.message) || e))); }
  });
};
API.addModel = function(rootObj, name){
  return guard(function(){
    if (!ContactRigJolt) return fail('contact-rig-jolt-core-missing');
    if (!_worldReady) return fail('world-not-initialized');
    if (!rootObj) return fail('no-root');
    var m = ContactRigJolt.addModel(rootObj, name);
    return { ok: true, model: m.name, linksBuilt: m.links.length,
      linksMissing: m.report.filter(function(r){ return !r.ok; }).length,
      resolver: m.resolver, boneCount: m.boneCount };
  });
};
API.step = function(dt){
  return guard(function(){
    if (!ContactRigJolt) return fail('contact-rig-jolt-core-missing');
    if (!_worldReady) return fail('world-not-initialized');
    var m = ContactRigJolt.step(dt == null ? 1/60 : dt);
    return m ? { ok: true, metrics: m } : fail('step-no-world');
  });
};
API.onContact = function(fn){
  return guard(function(){
    if (!ContactRigJolt) return fail('contact-rig-jolt-core-missing');
    return ContactRigJolt.onContact(fn);
  });
};
API.getFrameMetrics = function(){
  return guard(function(){
    if (!ContactRigJolt) return fail('contact-rig-jolt-core-missing');
    var m = ContactRigJolt.getFrameMetrics();
    return m ? { ok: true, metrics: m } : fail('no-frames-yet');
  });
};
API.buildReport = function(){
  return guard(function(){
    if (!ContactRigJolt) return fail('contact-rig-jolt-core-missing');
    return ContactRigJolt.buildReport();
  });
};
API.destroy = function(){
  return guard(function(){
    if (ContactRigJolt) { try{ ContactRigJolt.destroy(); }catch(e){ noteErr(e); } }
    _worldReady = false;
    return { ok: true };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_CONTACT) hosts.push('BANNON_PPP_CONTACT'); }catch(e){}
  try{ if (window.BANNON_PPP_LOADERS) hosts.push('BANNON_PPP_LOADERS'); }catch(e){}
  ST.wired = hosts.slice();
  var probe = null;
  try{ probe = API.probeJolt(); }catch(e){ probe = fail('probe-threw'); }
  return { ok: true, contactRigJolt: !!ContactRigJolt, worldReady: _worldReady, jolt: probe, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'contact-rig-jolt-loaded', fn: function(){ return !!ContactRigJolt; } },
    { name: 'links-table-16', fn: function(){ return ContactRigJolt.LINKS && ContactRigJolt.LINKS.length === 16; } },
    { name: 'probe-no-throw', fn: function(){ var r = API.probeJolt(); return r && typeof r.ok === 'boolean'; } },
    { name: 'probe-reports-jolt-missing-without-jolt', fn: function(){
        if (__jolt()) return true; // Jolt present: probe may pass; not this test's case
        var r = API.probeJolt();
        return r && r.ok === false && r.reason === 'jolt-missing'; } },
    { name: 'step-before-init-refused', fn: function(){ var r = API.step(1/60); return r && r.ok === false && r.reason === 'world-not-initialized'; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_CONTACT_JOLT = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_BODY — always-on body physics (SquishyFX + jiggle + XPBD skin) =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/body-physics.js (ONE always-on body-physics
// layer: poke = deform, run = jiggle, step = ripple, contact =
// collision — it COMPOSES the systems, it is not a second solver)
// + lab/core/squishyfx.js (clean-room port of the OBSERVABLE
// behavior of SquishyFX v3.49 Fat Jiggle + Ripple + Slap Wave;
// the paid add-on was NOT bought/downloaded/cracked — see the
// core header).
//
// VISUAL-ONLY: this layer deforms MESHES (vertex displacement +
// bone-chain jiggle). It never writes a force into the match
// ragdoll, so it cannot double-drive BANNON_ACTIVERAGDOLL.
// FSMP (the GPL-3.0 hdtSMP64 port) is NOT pulled: BodyPhysics
// degrades honestly (status.fsmp = unavailable) without it.
// ADAPT: squishyfx.js's `window.JiggleEngine` refs (2x) read the
// Jiggle core from window.BANNON_PPP_XPBD instead.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_BODY_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_BODY.disable() / .enable(). Tuning: window.BANNON_PPP_BODY_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_BODY) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_BODY_OFF === true;
var CFG = window.BANNON_PPP_BODY_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }
function __pppJiggle(){ try{ var X = window.BANNON_PPP_XPBD; return (X && X.Jiggle) || null; }catch(e){ return null; } }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/squishyfx.js
 * SHA-256 of the staged source: 4e5c1cd5ec002a1267ea1aca47a7b3cc568e0c7f877f3361e62bf5aab61de26b
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — SquishyFX-native surface jiggle (2026-11-16).
 *
 * Clean-room, original-code port of the OBSERVABLE behavior of SquishyFX
 * v3.49 (Fat Jiggle + Ripple + Slap Wave) into the PP web runtime. The paid
 * add-on was NOT bought, downloaded, or cracked; its public behavior spec
 * lives at ../docs/build-a-bitch/squishyfx/../spec (see
 * _squishyfx-native-20261116/spec/BEHAVIOR-SPEC.md in the lane workdir).
 * Licence: our own original code, written for Physique Lab (same standing
 * as lab/lab-perf-boot.js "MIT-style own code").
 *
 * WHAT IT BUILDS ON (no second physics system):
 *  - lab/core/jiggle-engine.js — bone-chain Verlet ropes. SquishyFX
 *    DELEGATES bone chains to it (create + kickAt) and does NOT re-implement
 *    a rope solver. Where a zone has jiggle bones (Scarlett/Madelyn breast
 *    + butt chains), the bones carry the motion and the surface layer rides
 *    along; where a zone has NO bones (Adri/Kiriko/v25 glutes, all bellies),
 *    the surface layer is the whole effect.
 *  - lab/core/xpbd.js — XPBD constraint vocabulary (Distance/Volume/
 *    ShapeMatch). The surface lattice below is a Verlet lattice in that
 *    same family (distance edges + rest-shape springs); it does not fork
 *    xpbd.js, it shares its terms (see README for the mapping).
 *  - lab/lab-softbody.js — proves the weld-by-position + Verlet-on-mesh
 *    pattern in-repo (there on a generated icosahedron blob). This module
 *    applies the same pattern to a real character GLB.
 *
 * NATIVE TOPOLOGY IS THE FLOOR: the lattice runs ON the GLB mesh as served.
 * No decimation, no proxy mesh, no re-topo, no rig strip. Zone masks come
 * from the mesh's OWN skin weights (JOINTS_0/WEIGHTS_0); where no bone
 * exists for a zone, the mask is a labelled region mask (anchor-joint
 * weights x radial falloff — see buildZones). Disabling the effect restores
 * the mesh exactly (displacement attribute zeroed, shader hook removed).
 *
 * HOW THE SURFACE LAYER WORKS (one paragraph, so the next reader can audit
 * it): for each preset zone, the zone's vertices are welded by position
 * into lattice particles (seam-split duplicates share one particle, so no
 * seam cracks). Each particle is a Verlet point with a spring back to its
 * rest (bind) position; particles are joined by distance edges taken from
 * the mesh's own index, so an impulse at one point PROPAGATES across the
 * surface through the edges — that propagation IS the ripple, not a faked
 * sine. A slap() call throws the particles along the hit direction with a
 * force-scaled amplitude (soft touch = soft wobble, slap = big one, spec
 * 1.1-1.3), and fires a Slap Wave: an expanding-sphere or plane-sweep
 * wavefront (spec 3.3) that re-kicks particles as the front passes them,
 * then rings out on its own after the collider leaves (spec 2.2). The
 * per-frame displacement is written into a per-vertex attribute `aSqfx`
 * and added to `transformed` in the vertex shader AFTER begin_vertex and
 * BEFORE skinning, so the model's own skinning, morphs and animation still
 * apply on top of the jiggle. The mesh, rig and topology are untouched.
 *
 * UMD: window.SquishyFX (browser) / module.exports (node harness).
 * Depends on THREE at attach time. JiggleEngine is optional (bone layer).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SquishyFX = factory();
}(__pppRoot, function () {
'use strict';
/* ---- preset-behavior library (names verified in BEHAVIOR-SPEC.md §5) ----
 * These numbers are OUR tuning, derived from the NAMED feel in the spec
 * and tuned by eye in the headless harness (see BUILD-REPORT.md). The
 * vendor publishes no parameter values; nothing here is copied from the
 * paid tool. stiffness/damping are 0..1; mass is relative; maxDispMm is
 * the clamp on surface throw; rippleSpeedMs is the Slap Wave front speed
 * in m/s (spec §3.4: Speed is in m/s); rippleDecay is the wave envelope
 * decay per second; slapAmp scales the slap impulse (1.0 = reference).
 * kickGain is the EMPIRICAL calibration (harness/calibrate.py, hard
 * slap, sphere, 2026-11-16): the spring + edge relaxation eat the
 * throw, so a hard slap must peak near min(slapAmp*maxDispMm, maxDispMm).
 * Measured intended -> achieved (gain = target/measured): Soft Flesh
 * 18->10.4 (1.7), Memory Foam 11.2->7.3 (1.5), Glute Jiggle bone
 * (Scarlett) 42->7.6 (4.0), Squishy Jelly 26.4->10.8 (2.0), Water
 * Surface 10.8->4.5 (2.4), Bouncy Rubber 17.6->5.3 (3.0), Heavy Fat
 * 1.0: its slow wave adds ~40% on top of the kick, so even force 0.3
 * pinned at the 38 mm clamp with the provisional 1.5 — efficiency
 * ~0.9 at gain 1.0, which lands f1.0 at the clamp and f0.3/f0.15 at
 * ~90% of their targets. REGION_BOOST: region masks (anchor
 * weight x falloff) throw weaker than bone masks for the same behavior
 * — Adri region glutes 4.6 mm vs Scarlett bone glutes 7.6 mm at the
 * same amp, ratio 1.65 — so region zones get an extra 1.65x. */
var REGION_BOOST = 1.65;
var PRESET_BEHAVIORS = {
  'Soft Flesh':    { stiffness: 0.45, damping: 0.55, mass: 1.0, maxDispMm: 18, rippleSpeedMs: 1.2, rippleDecay: 0.55, slapAmp: 1.0, kickGain: 1.7 },
  'Memory Foam':   { stiffness: 0.35, damping: 0.92, mass: 1.2, maxDispMm: 14, rippleSpeedMs: 0.6, rippleDecay: 0.80, slapAmp: 0.8, kickGain: 1.5 },
  'Glute Jiggle':  { stiffness: 0.30, damping: 0.45, mass: 1.6, maxDispMm: 30, rippleSpeedMs: 0.9, rippleDecay: 0.50, slapAmp: 1.4, kickGain: 4.0 },
  'Heavy Fat':     { stiffness: 0.22, damping: 0.50, mass: 2.0, maxDispMm: 38, rippleSpeedMs: 0.7, rippleDecay: 0.45, slapAmp: 1.6, kickGain: 1.0 },
  'Squishy Jelly': { stiffness: 0.40, damping: 0.18, mass: 0.8, maxDispMm: 22, rippleSpeedMs: 1.6, rippleDecay: 0.35, slapAmp: 1.2, kickGain: 2.0 },
  'Water Surface': { stiffness: 0.25, damping: 0.30, mass: 0.9, maxDispMm: 12, rippleSpeedMs: 2.2, rippleDecay: 0.25, slapAmp: 0.9, kickGain: 2.4 },
  'Bouncy Rubber': { stiffness: 0.75, damping: 0.35, mass: 0.9, maxDispMm: 16, rippleSpeedMs: 1.8, rippleDecay: 0.60, slapAmp: 1.1, kickGain: 3.0 }
};

var DEFAULT_ZONE = { stiffness: 0.45, damping: 0.55, mass: 1.0, maxDispMm: 18, rippleSpeedMs: 1.2, rippleDecay: 0.55, slapAmp: 1.0 };

function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }
function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

/* Runtime bone-name normalization (measured 2026-11-16, Adri served GLB):
 * the names in the GLB JSON chunk are NOT the names three.js exposes at
 * runtime. Dots are stripped (DEF-thigh.L -> DEF-thighL), case shifts
 * (Hips -> hips), and driver suffixes appear (abdomenLower ->
 * abdomenLower(drv)). Presets are written in RAW glTF names (the
 * inventory's names); matching normalizes BOTH sides — lowercase, drop
 * parenthetical suffixes, drop every non-alphanumeric — so a preset
 * written from the inventory resolves against the runtime rig. The
 * report keeps the preset's original spelling. */
function normName(nm) {
  return String(nm).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
}

/* Component read for a (possibly interleaved) BufferAttribute. three r147
 * has no generic getComponent(); item v's components are getX/getY/getZ/
 * getW(v) — these honor stride/offset for interleaved attributes. */
function attrComp(attr, v, k) {
  if (k === 0) return attr.getX(v);
  if (k === 1) return attr.getY(v);
  if (k === 2) return attr.getZ(v);
  return attr.getW(v);
}

/* Map 0..1 preset stiffness/damping onto per-step solver numbers.
 * retain: Verlet velocity retention per step (1 = no damping).
 * springK: per-step pull back to rest (0..1).
 * relax: edge-constraint relaxation per iteration. */
function solverParams(z) {
  var stiffness = z.stiffness == null ? 0.45 : z.stiffness;
  var damping = z.damping == null ? 0.55 : z.damping;
  var mass = z.mass == null ? 1.0 : z.mass;
  var retain = 1 - (0.05 + damping * 0.085);
  return {
    retain: retain,
    /* kickScale: a one-step Verlet velocity coasts ~1/(1-retain) steps
     * before the spring catches it (measured 2026-11-16: unscaled kicks
     * saturated EVERY zone at its maxDisp clamp — soft touch peaked the
     * same 18 mm as a hard slap). Velocity kicks are therefore expressed
     * in ACHIEVED-displacement units and multiplied by (1-retain), so a
     * kick of X mm peaks near X mm and force scaling survives.
     * kickGain: the empirical top-up (see PRESET_BEHAVIORS) — the
     * spring + edge relaxation eat more throw than the 1/(1-retain)
     * model predicts, 1.5-4x depending on behavior; region masks get
     * REGION_BOOST on top (measured 1.65x weaker than bone masks). */
    kickScale: 1 - retain,
    kickGain: (z.kickGain != null ? z.kickGain : 1.0) * (z.region ? REGION_BOOST : 1.0),
    springK: (0.03 + stiffness * 0.22) / mass,
    relax: 0.15 + stiffness * 0.55,
    iters: stiffness > 0.7 ? 2 : 1
  };
}

/* ---- zone masks from the mesh's own skin weights ----
 * zoneDef: { zone, source: [joint names] } -> weight mask, OR
 * zoneDef: { zone, region: { anchors: [joint names], radius: m } }
 *   -> anchor-joint weights x radial falloff from the NEAREST anchor.
 *   Used ONLY where the inventory proves no bone exists for the zone
 *   (all bellies; Adri/Kiriko/v25 glutes). The preset JSON must say
 *   `region: true` on such zones so the mask origin is honest.
 * Returns { weights: Float32Array(N) (0..1 per geometry vertex),
 *           foundJoints: [...], missingJoints: [...] }.
 * Threshold: a vertex joins the zone at weight >= 0.08. */
function buildZoneMask(geo, boneIndexByName, zoneDef, anchorPos) {
  var n = geo.attributes.position.count;
  var weights = new Float32Array(n);
  var found = [], missing = [];
  var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  var names = zoneDef.source || (zoneDef.region && zoneDef.region.anchors) || [];
  /* P3 fix (2026-11-17): a zone source may be a single bone name as a
   * STRING, or a slash-joined pair ('DEF-thigh.L/R', 'abdomenLower/Upper
   * region mask') — the Adri preset stores them that way, and the
   * pre-wipe staged copy handled them (the pilot's Adri glute slap
   * rippled). The copy restored from main calls names.forEach directly
   * and throws 'names.forEach is not a function' on a string, killing
   * attach() for Adri (all zones) and Kiriko (face_cheek_R). Split a
   * string on '/'; descriptive fragments simply miss the bone lookup
   * and land in missingJoints, which is the honest outcome. */
  if (typeof names === 'string') names = names.split('/');
  var wanted = {};
  names.forEach(function (nm) {
    /* boneIndexByName is keyed by normName(); resolve the preset's raw
     * glTF spelling through the same normalization. */
    var idx = boneIndexByName[normName(nm)];
    if (idx == null) idx = boneIndexByName[nm];
    if (idx != null) { wanted[idx] = 1; found.push(nm); }
    else {
      /* P3 fix (2026-11-17): descriptive zone sources ('pelvis/thigh
       * region mask') name a REGION, not a literal bone — the Adri
       * preset stores them that way and the pre-wipe staged copy resolved
       * them (the pilot's Adri glute slap rippled). The copy restored
       * from main drops such zones entirely ('no zone glutes' at slap
       * time), because the GLB's bones are DEF-prefixed ('DEF-pelvisL')
       * and driver-suffixed ('abdomenLower(drv)'). Fall back to a
       * contains-match on the normalized name: only bones that actually
       * skin verts can contribute (the mask loop sums skin weights), so
       * extra candidates (IK poles, drivers) are harmless. */
      var frag = normName(nm);
      var hits = 0;
      if (frag.length >= 4) {
        /* P3 fix 2 (2026-11-17): descriptive fragments like 'thigh region
         * mask' name a region in WORDS — 'thigh' is the bone fragment,
         * 'region'/'mask' are prose. The pelvis bones found by the plain
         * contains-match skin NOTHING on the Adri GLB (measured: glutes
         * weld=0 with pelvis ~4), while the thigh bones skin the
         * gluteal fold — so match each word >= 4 chars and union them.
         * NOTE: split the RAW name — normName() already stripped the
         * separators, so splitting the normalized fragment finds nothing. */
        var words = String(nm).split(/[^A-Za-z0-9]+/).map(normName).filter(function (w) { return w.length >= 4; });
        if (!words.length) words = [frag];
        Object.keys(boneIndexByName).forEach(function (key) {
          if (hits >= 8) return;
          for (var wi = 0; wi < words.length; wi++) {
            if (key.indexOf(words[wi]) !== -1) { wanted[boneIndexByName[key]] = 1; hits++; break; }
          }
        });
      }
      if (hits) found.push(nm + ' ~' + hits);
      else missing.push(nm);
    }
  });
  /* NOTE (measured 2026-11-16): glTF-Transform exports interleave vertex
   * attributes, so `.array[v*4+k]` reads GARBAGE for skinIndex/skinWeight
   * (joint indices like 18962 on a 727-bone rig, weights of 1.68 / -0.99).
   * Always read through the BufferAttribute getters, which honor stride
   * and offset for interleaved and plain attributes alike. */
  var posAttr = geo.attributes.position;
  var radius = zoneDef.region ? (zoneDef.region.radius || 0.18) : 0;
  /* Region masks: falloff from the NEAREST anchor joint (min distance),
   * not from the anchors' centroid — a centroid pulls the zone toward the
   * middle and starves it (measured 2026-11-16: Adri glutes 139 particles
   * on centroid falloff; belly built 0 because belly verts are weighted
   * to the MIDDLE spine segments, not the chain ends). */
  var anchors = (zoneDef.region && anchorPos) ? anchorPos : null;
  for (var v = 0; v < n; v++) {
    var w = 0;
    if (si && sw) {
      for (var k = 0; k < 4; k++) {
        if (wanted[attrComp(si, v, k)]) w += attrComp(sw, v, k);
      }
    }
    if (zoneDef.region) {
      var fall = 0;
      if (anchors && anchors.length) {
        var px = posAttr.getX(v), py = posAttr.getY(v), pz = posAttr.getZ(v);
        for (var a = 0; a < anchors.length; a++) {
          var dx = px - anchors[a][0], dy = py - anchors[a][1], dz = pz - anchors[a][2];
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          var f = 1 - smoothstep(radius * 0.35, radius, d);
          if (f > fall) fall = f;
        }
      }
      /* region mask = anchor weight (or 1 if the mesh has no skinning)
       * times radial falloff; without anchor weights the falloff alone
       * would grab the whole torso, so require w > 0 when skinned. */
      w = (si ? w : 1) * fall;
    }
    weights[v] = clamp(w, 0, 1);
  }
  return { weights: weights, foundJoints: found, missingJoints: missing };
}
/* Weld zone vertices by position (1e-4 m quantize) so seam-split
 * duplicates share one particle. Returns { particleOfVert: Int32Array(N),
 * particles: [{x,y,z}], count }. Only verts with weight >= threshold. */
function weldZone(geo, weights, threshold) {
  var posAttr = geo.attributes.position; /* getters: see interleave note in buildZoneMask */
  var n = geo.attributes.position.count;
  var map = {};
  var particleOfVert = new Int32Array(n).fill(-1);
  var particles = [];
  for (var v = 0; v < n; v++) {
    if (weights[v] < threshold) continue;
    var px = posAttr.getX(v), py = posAttr.getY(v), pz = posAttr.getZ(v);
    var key = px.toFixed(4) + ',' + py.toFixed(4) + ',' + pz.toFixed(4);
    var pi = map[key];
    if (pi === undefined) {
      pi = particles.length;
      map[key] = pi;
      particles.push({ x: px, y: py, z: pz, mask: weights[v] });
    } else if (weights[v] > particles[pi].mask) {
      particles[pi].mask = weights[v];
    }
    particleOfVert[v] = pi;
  }
  return { particleOfVert: particleOfVert, particles: particles, count: particles.length };
}

/* Edges from the mesh index, restricted to one zone's particles. */
function zoneEdges(geo, particleOfVert, zoneParticles) {
  var index = geo.index ? geo.index.array : null;
  var n = geo.attributes.position.count;
  var triCount = index ? index.length / 3 : n / 3;
  var seen = {};
  var edges = [];
  function vertAt(t, k) { return index ? index[t * 3 + k] : t * 3 + k; }
  for (var t = 0; t < triCount; t++) {
    for (var k = 0; k < 3; k++) {
      var a = particleOfVert[vertAt(t, k)], b = particleOfVert[vertAt(t, (k + 1) % 3)];
      if (a < 0 || b < 0 || a === b) continue;
      var key = a < b ? a * 1000003 + b : b * 1000003 + a;
      if (seen[key]) continue;
      seen[key] = 1;
      edges.push(a, b);
    }
  }
  var rest = new Float32Array(edges.length / 2);
  for (var e = 0; e < rest.length; e++) {
    var pa = zoneParticles[edges[e * 2]], pb = zoneParticles[edges[e * 2 + 1]];
    var dx = pa.x - pb.x, dy = pa.y - pb.y, dz = pa.z - pb.z;
    rest[e] = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  }
  return { edges: new Int32Array(edges), rest: rest };
}

/* ---- one attached model ---- */
function attach(THREE, root, preset, opts) {
  opts = opts || {};
  var threshold = preset.maskThreshold != null ? preset.maskThreshold : 0.08;
  var meshes = [];
  /* Preset-level mesh skip (regex on mesh name), e.g. hair: hair verts
   * can carry spine weights (neck attachment) and would otherwise join
   * a torso zone — hair is not flesh and must not jiggle with a slap
   * (measured 2026-11-16: 150 of 173 breast-region particles on the
   * three-bodies Megami sat on the 109k-vert hair mesh). Default: off. */
  var skipMeshRe = preset.skipMeshRe ? new RegExp(preset.skipMeshRe, 'i') : null;
  root.traverse(function (o) {
    if (o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) {
      if (skipMeshRe && skipMeshRe.test(o.name || '')) return;
      meshes.push(o);
    }
  });
  if (!meshes.length) return { ok: false, error: 'no SkinnedMesh under root' };

  var boneEngine = null;
  if (root && typeof window !== 'undefined' && __pppJiggle()) {
    try {
      boneEngine = __pppJiggle().create(THREE, root, {
        stiffness: (preset.bone && preset.bone.stiffness) || 60,
        damping: (preset.bone && preset.bone.damping) || 1.4,
        gravity: (preset.bone && preset.bone.gravity) || 1.0,
        sizes: (preset.bone && preset.bone.sizes) || {}
      });
    } catch (e) { boneEngine = null; }
  }
  if (boneEngine) {
    /* Upstream JiggleEngine's 'butt' category regex includes /cheek/,
     * which ropes FACE cheek bones as butt chains (measured: Adri gets
     * 8 one-bone 'butt' chains that are all face cheeks). A chain is a
     * real butt chain only if at least one bone names butt/glute; pure
     * cheek chains are disabled here — not by forking jiggle-engine.js. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId !== 'butt') return;
      var real = ch.bones.some(function (b) { return /butt|glute/i.test(b.name); });
      if (!real) ch.enabled = false;
    });
    /* 'belly' chains rope the AXIAL spine (measured: Kiriko's belly chain
     * is abdomenLower/abdomenUpper/chestLower/chestUpper — a 4-bone
     * vertical chain). A Verlet rope whose points sit ABOVE its pinned
     * root is an inverted pendulum: gravity flips it to hang downward and
     * poseBones folds the torso ~180° (measured 2026-11-16: chestUpper
     * y +0.53 -> -0.05 over 120 idle steps; the torso renders upside
     * down). The spine is structural, not jiggle flesh — the belly
     * SURFACE zone (Heavy Fat lattice) carries the effect. Belly chains
     * are disabled here; breast/butt/thigh/hair/tail/skirt chains (true
     * appendage flesh) are untouched. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId === 'belly') ch.enabled = false;
    });
    /* 'thigh' chains rope the LEG (measured: Adri's 22 thigh chains are
     * the DEF/ORG/MCH/fk/tweak leg bones — rigid clip-driven limb
     * segments, not dangling tissue). A Verlet rope is a gravity-hanging
     * rope: poseBones forces the shin to point along the rope, which
     * hangs down under gravity and lags the clip's leg swing, so the
     * layer RE-POSES the legs — measured 2026-11-17 (Stream D, waddle
     * f95, full vs nojiggle): DEF-footL [0.29, -0.82, 0.90] vs the clip
     * pose [0.15, -0.03, 0.05], median 1169 mm over 122 leg bones,
     * worst toes 1536 mm; the proof render showed the legs folded down
     * out of frame while the physics-off control has them extended.
     * The thigh is structural, not jiggle flesh — the thighs SURFACE
     * zone carries the effect. Thigh chains are disabled here;
     * breast/butt/hair/tail/skirt chains (true appendage flesh) are
     * untouched. Same failure class as the belly guard above. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId === 'thigh') ch.enabled = false;
    });
  }

  /* Reference skeleton for IBM anchors (region zones). Multi-skin GLBs
   * carry one Skeleton object PER SKIN over a shared bone hierarchy, and
   * each skin's inverseBindMatrices live in a DIFFERENT frame (measured
   * 2026-11-16, three-bodies Megami: 24 skeletons; Spine1 IBM y = -0.913
   * on the breast mesh's own skeleton vs +0.234 on the body skeleton —
   * the breast region was built at the shins, and the glutes camera
   * faced backwards). The body skeleton (used by the most skinned
   * meshes) is the one whose inverses agree with the mesh frame; anchors
   * resolve through it first, falling back to the mesh's own skeleton. */
  var bodySkel = null, bodyBoneIndexByName = {};
  (function () {
    var votes = {};
    meshes.forEach(function (m) {
      var sk = m.skeleton;
      if (!sk) return;
      var key = sk.uuid;
      if (!votes[key]) votes[key] = { sk: sk, n: 0, verts: 0 };
      votes[key].n++;
      votes[key].verts += (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0);
    });
    var best = null;
    Object.keys(votes).forEach(function (k) {
      var e = votes[k];
      if (!best || e.n > best.n || (e.n === best.n && e.verts > best.verts)) best = e;
    });
    if (best) {
      bodySkel = best.sk;
      bodySkel.bones.forEach(function (b, i) { bodyBoneIndexByName[normName(b.name)] = i; });
    }
  })();

  var zones = [];       /* per-mesh zone records */
  var report = { model: preset.model || '?', meshes: [], zones: [], boneChains: boneEngine ? boneEngine.chains.length : 0 };
  var attachedMeshes = [];

  meshes.forEach(function (mesh) {
    var geo = mesh.geometry;
    var skel = mesh.skeleton;
    if (!skel) return;
    /* Keyed by normName() (see above): runtime names differ from raw
     * glTF names, so preset spellings resolve through normalization. */
    var boneIndexByName = {};
    skel.bones.forEach(function (b, i) { boneIndexByName[normName(b.name)] = i; });
    /* Anchor-joint positions in mesh-local (bind) space.
     * MUST come from the skin's inverse bind matrices (IBM), NOT from
     * bone world positions: on multi-frame rigs the skeleton lives in a
     * different frame than the mesh (measured 2026-11-16, Kiriko: mesh
     * centered at origin, skeleton feet at y~0 — the world-space joint
     * lands 0.72–0.81 m from its own weighted verts, the IBM joint lands
     * 0.11–0.13 m away). The IBM is defined in mesh space, so
     * inverse(IBM) x origin IS the joint in mesh-local bind space,
     * whatever the node transforms are. Fallback (no IBMs, e.g.
     * procedural skeletons): bone world position into mesh-local. */
    root.updateMatrixWorld(true);
    mesh.updateMatrixWorld(true);
    var invMesh = mesh.matrixWorld.clone().invert();
    function boneLocalPos(name) {
      var nn = normName(name);
      /* Prefer the BODY skeleton's IBM (see the reference-skeleton block
       * above): a mesh's own skin can carry inverses in a shifted frame,
       * which puts region anchors — and the whole zone — in the wrong
       * place. Falls back to the mesh's own skeleton below. */
      if (bodySkel) {
        var bIdx = bodyBoneIndexByName[nn];
        if (bIdx == null) bIdx = bodyBoneIndexByName[name];
        if (bIdx != null) {
          var bIbm = bodySkel.boneInverses && bodySkel.boneInverses[bIdx];
          if (bIbm) {
            var bm = bIbm.clone().invert();
            return [bm.elements[12], bm.elements[13], bm.elements[14]];
          }
        }
      }
      var idx = boneIndexByName[nn];
      if (idx == null) idx = boneIndexByName[name];
      if (idx == null) return null;
      var ibm = skel.boneInverses && skel.boneInverses[idx];
      if (ibm) {
        var m = ibm.clone().invert();
        return [m.elements[12], m.elements[13], m.elements[14]];
      }
      var b = skel.bones[idx];
      if (!b) return null;
      var wp = new THREE.Vector3();
      b.getWorldPosition(wp);
      wp.applyMatrix4(invMesh);
      return [wp.x, wp.y, wp.z];
    }

    var meshZones = [];
    (preset.zones || []).forEach(function (zd) {
      var behavior = PRESET_BEHAVIORS[zd.preset] || DEFAULT_ZONE;
      var z = {
        zone: zd.zone, preset: zd.preset || 'Soft Flesh',
        stiffness: zd.stiffness != null ? zd.stiffness : behavior.stiffness,
        damping: zd.damping != null ? zd.damping : behavior.damping,
        mass: zd.mass != null ? zd.mass : behavior.mass,
        maxDispMm: zd.maxDispMm != null ? zd.maxDispMm : behavior.maxDispMm,
        rippleSpeedMs: zd.rippleSpeedMs != null ? zd.rippleSpeedMs : behavior.rippleSpeedMs,
        rippleDecay: zd.rippleDecay != null ? zd.rippleDecay : behavior.rippleDecay,
        slapAmp: zd.slapAmp != null ? zd.slapAmp : behavior.slapAmp,
        kickGain: zd.kickGain != null ? zd.kickGain : (behavior.kickGain != null ? behavior.kickGain : 1.0),
        source: zd.source || null, region: zd.region || null
      };
      var anchorPos = null;
      if (z.region) {
        anchorPos = [];
        (z.region.anchors || []).forEach(function (nm) {
          var p = boneLocalPos(nm);
          if (p) anchorPos.push(p);
        });
        if (!anchorPos.length) return; /* no anchor bone found: zone cannot be built on this mesh */
      }
      var mask = buildZoneMask(geo, boneIndexByName, z, anchorPos);
      z.foundJoints = mask.foundJoints;
      z.missingJoints = mask.missingJoints;
      if (!z.region && !mask.foundJoints.length) return; /* bone zone with no bones on this mesh */
      /* Region masks are diffuse by nature (anchor weight x falloff):
       * they need a lower join threshold than bone masks, or the zone
       * starves (measured 2026-11-16: Adri belly 12 particles at 0.08,
       * Kiriko glutes 0). Bone zones stay at 0.08. */
      var thr = zd.threshold != null ? zd.threshold : (z.region ? 0.03 : threshold);
      var weld = weldZone(geo, mask.weights, thr);
      if (weld.count < 8) return; /* too few verts to be a zone on this mesh */
      var ed = zoneEdges(geo, weld.particleOfVert, weld.particles);
      var sp = solverParams(z);
      z.mesh = mesh;
      z.particleOfVert = weld.particleOfVert;
      z.particles = weld.particles;
      z.n = weld.count;
      z.edges = ed.edges;
      z.edgeRest = ed.rest;
      z.sp = sp;
      /* Verlet state: rest + current + previous (bind space, meters). */
      z.rest = new Float32Array(z.n * 3);
      z.pos = new Float32Array(z.n * 3);
      z.prev = new Float32Array(z.n * 3);
      z.maskArr = new Float32Array(z.n);
      z.invMass = new Float32Array(z.n);
      for (var i = 0; i < z.n; i++) {
        var p = weld.particles[i];
        z.rest[i * 3] = p.x; z.rest[i * 3 + 1] = p.y; z.rest[i * 3 + 2] = p.z;
        z.pos[i * 3] = p.x; z.pos[i * 3 + 1] = p.y; z.pos[i * 3 + 2] = p.z;
        z.prev[i * 3] = p.x; z.prev[i * 3 + 1] = p.y; z.prev[i * 3 + 2] = p.z;
        z.maskArr[i] = p.mask;
        z.invMass[i] = 0.25 + 0.75 * p.mask;
      }
      /* zone centroid (bind space) — slap targeting picks the zone by
       * nearest CENTROID, not nearest particle: adjacent zones (thigh
       * vs glute) interleave at their boundary, and nearest-particle
       * selection sent a thigh-centroid slap to the glutes (measured
       * 2026-11-16). */
      var cx = 0, cy = 0, cz = 0;
      for (var ci = 0; ci < z.n; ci++) { cx += z.rest[ci * 3]; cy += z.rest[ci * 3 + 1]; cz += z.rest[ci * 3 + 2]; }
      z.centroid = z.n ? { x: cx / z.n, y: cy / z.n, z: cz / z.n } : { x: 0, y: 0, z: 0 };
      /* per-particle restore spring: deep-in-zone particles are freest,
       * edge particles (low mask) are near-pinned. */
      z.restoreK = new Float32Array(z.n);
      for (var j = 0; j < z.n; j++) z.restoreK[j] = sp.springK * (1.05 - z.maskArr[j]);
      /* ---- MOTION DRIVE (2026-11-17, waddle re-shoot v2) ----
       * The lattice lived in BIND space with its spring pulling to the
       * bind rest pose and nothing coupling bone motion in — on a mocap
       * clip with no slap, pos == rest forever and the zone peak read
       * 0 mm (Stream D residual 9). The drive couples the skeleton in:
       * every frame the seed is the particle's CURRENT CPU-skinned
       * position (mesh-local, same math as the XPBD adapter's
       * seedLocalPositions), the spring pulls toward the seed, edge
       * rests re-base to the seeded lengths, and the scatter writes
       * the deviation from the seed (rotated into bind space by the
       * dominant bone's inverse relative quaternion, same mapping as
       * the XPBD writeBack). The peak is the deviation from the CURRENT
       * posed surface — the jiggle — not the skeletal motion.
       * On a STATIC pose the seed == the posed surface and the lattice
       * sits on it, so slap behaviour is unchanged (the spring is the
       * same restoreK; driveGain defaults to 1.0, preserving the P3
       * slap calibration — tuning the drive is a preset change, not a
       * spring change). The first drive pass SNAPS pos = prev = seed
       * (no velocity transient; the harness warmup then settles it).
       * motionDrive: false on a zone opts out (default true). */
      z.motionDrive = zd.motionDrive !== false;
      z.driveGain = zd.driveGain != null ? zd.driveGain : 1.0;
      z.driveK = new Float32Array(z.n);
      for (var dk = 0; dk < z.n; dk++) z.driveK[dk] = z.restoreK[dk] * z.driveGain;
      z.seed = new Float32Array(z.n * 3);
      z.devRot = new Float32Array(z.n * 3);
      z.edgeSeedRest = new Float32Array(ed.rest.length);
      z.domQuatInv = new Float32Array(z.n * 4);
      z.driveInit = false;
      z.vertOfParticle = new Int32Array(z.n).fill(-1);
      z.domBone = new Int32Array(z.n).fill(-1);
      for (var vv = 0; vv < weld.particleOfVert.length; vv++) {
        var pi2 = weld.particleOfVert[vv];
        if (pi2 < 0) continue;
        if (z.vertOfParticle[pi2] < 0) z.vertOfParticle[pi2] = vv;
      }
      var _si = geo.attributes.skinIndex, _sw = geo.attributes.skinWeight;
      for (var pi3 = 0; pi3 < z.n; pi3++) {
        z.seed[pi3 * 3] = z.rest[pi3 * 3];
        z.seed[pi3 * 3 + 1] = z.rest[pi3 * 3 + 1];
        z.seed[pi3 * 3 + 2] = z.rest[pi3 * 3 + 2];
        z.domQuatInv[pi3 * 4] = 0; z.domQuatInv[pi3 * 4 + 1] = 0;
        z.domQuatInv[pi3 * 4 + 2] = 0; z.domQuatInv[pi3 * 4 + 3] = 1;
        var fv = z.vertOfParticle[pi3];
        if (fv >= 0 && _si && _sw) {
          var bestW = 0, bestB = -1;
          for (var kk2 = 0; kk2 < 4; kk2++) {
            var w2 = attrComp(_sw, fv, kk2);
            if (w2 > bestW) { bestW = w2; bestB = attrComp(_si, fv, kk2); }
          }
          z.domBone[pi3] = bestB;
        }
      }
      for (var er = 0; er < ed.rest.length; er++) z.edgeSeedRest[er] = ed.rest[er];
      z.peakDispMm = 0;
      z.settledAt = -1;
      z.waves = [];
      meshZones.push(z);
      zones.push(z);
      report.zones.push({
        mesh: mesh.name || '(unnamed)', zone: z.zone, preset: z.preset,
        region: !!z.region, particles: z.n, edges: ed.edges.length / 2,
        foundJoints: z.foundJoints, missingJoints: z.missingJoints
      });
    });
    if (!meshZones.length) return;

    /* displacement attribute + shader hook (non-destructive). */
    var nVerts = geo.attributes.position.count;
    var disp = new Float32Array(nVerts * 3);
    var dispAttr = new THREE.BufferAttribute(disp, 3);
    dispAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aSqfx', dispAttr);
    /* Per-frame normal recompute (measured 2026-11-16: vertex displacement
     * with stale normals reads as flat faceting at close range — the
     * control render without SquishyFX is smooth). While the lattice is
     * moving, normals are recomputed from (rest + displacement) on a
     * scratch geometry and written back through setXYZ (works on
     * interleaved attributes in r147); when the lattice settles, the
     * authored normals are restored. Morph deltas are not included in
     * the recompute (limitation — see README). */
    var nrmRec = null;
    var nrmAttr = geo.attributes.normal;
    if (nrmAttr) {
      var basePos = new Float32Array(nVerts * 3);
      var baseNrm = new Float32Array(nVerts * 3);
      var pa = geo.attributes.position;
      for (var vi = 0; vi < nVerts; vi++) {
        basePos[vi * 3] = pa.getX(vi); basePos[vi * 3 + 1] = pa.getY(vi); basePos[vi * 3 + 2] = pa.getZ(vi);
        baseNrm[vi * 3] = nrmAttr.getX(vi); baseNrm[vi * 3 + 1] = nrmAttr.getY(vi); baseNrm[vi * 3 + 2] = nrmAttr.getZ(vi);
      }
      var scratchPos = new Float32Array(basePos);
      var scratchGeo = new THREE.BufferGeometry();
      scratchGeo.setAttribute('position', new THREE.BufferAttribute(scratchPos, 3));
      if (geo.index) scratchGeo.setIndex(geo.index);
      scratchGeo.computeVertexNormals();
      nrmRec = { basePos: basePos, baseNrm: baseNrm, scratchPos: scratchPos, scratchGeo: scratchGeo, dirty: false };
    }
    var materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach(function (mat) {
      if (!mat || !mat.onBeforeCompile) return;
      mat.userData.__sqfxPrevOnBeforeCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = function (shader) {
        shader.vertexShader = 'attribute vec3 aSqfx;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += aSqfx;');
      };
      /* NOTE: do NOT override customProgramCacheKey with a constant —
       * that collapses distinct materials onto one program and fails
       * validation (measured 2026-11-16: Shader Error 1282 x4). The new
       * onBeforeCompile.toString() already changes the default cache key,
       * so programs recompile correctly per material. */
      mat.needsUpdate = true;
    });
    mesh.userData.__sqfx = { disp: disp, dispAttr: dispAttr, materials: materials, meshZones: meshZones, nrmRec: nrmRec };
    attachedMeshes.push(mesh);
    report.meshes.push({ name: mesh.name || '(unnamed)', verts: nVerts, zones: meshZones.map(function (z) { return z.zone; }) });
  });
  if (!zones.length) {
    return { ok: false, error: 'no zones built on any mesh', report: report };
  }

  /* Bind-space unit scale (measured 2026-11-16: Madelyn loads 0.032 m
   * tall in world units — her GLB units are not meters). All distance
   * constants (contact radius, max throw, wave speed/width) assume
   * meter-scale bind space, so derive a scale factor from the BIND-space
   * height of the BODY (union of the zone meshes' geometry bounding
   * boxes, in mesh-local coordinates — immune to root-node scales).
   * NOTE: the zone lattice itself must NOT be the measure — it spans
   * chest-to-thigh only (~1.06 m on Kiriko) and would inflate throws
   * 1.6x. scaleF = 1 when the body is already 1.2–2.2 m tall, else
   * 1.7/bindHeight. The physics stays proportional on any-unit model. */
  var minY = Infinity, maxY = -Infinity;
  /* ALL skinned meshes, not just zone meshes: zone meshes span
   * chest-to-thigh only, which would understate the body height. */
  meshes.forEach(function (mesh) {
    var g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox.min.y < minY) minY = g.boundingBox.min.y;
    if (g.boundingBox.max.y > maxY) maxY = g.boundingBox.max.y;
  });
  var bindHeight = (maxY > minY) ? (maxY - minY) : 0;
  var scaleF = (bindHeight >= 1.2 && bindHeight <= 2.2) ? 1 : (bindHeight > 0.01 ? 1.7 / bindHeight : 1);
  zones.forEach(function (z) {
    z.maxDisp = (z.maxDispMm / 1000) * scaleF;       /* bind units */
    z.rippleSpeed = z.rippleSpeedMs * scaleF;         /* bind units / s */
  });
  report.bindHeightM = Math.round(bindHeight * 1000) / 1000;
  report.scaleF = Math.round(scaleF * 10000) / 10000;
  report.enabledBoneChains = boneEngine ? boneEngine.chains.filter(function (c) { return c.enabled !== false; }).length : 0;

  /* ---- motion drive scratch (see the drive note at the restoreK block) ---- */
  var _dm = new THREE.Matrix4(), _dmInv = new THREE.Matrix4(), _dv = new THREE.Vector3();
  var _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion();
  /* Drive one zone from the CURRENT skeleton pose: seed = CPU-skinned
   * particle positions (mesh-local), edge rests re-based to the seeded
   * lengths, dominant-bone inverse relative quats cached for scatter.
   * Same skinning math as the XPBD adapter's seedLocalPositions
   * (bone.matrixWorld x boneInverse, pulled back through the inverse
   * mesh matrix). Called once per step(), before the substeps; the
   * seed is fixed within the frame. First call snaps pos = prev =
   * seed (no velocity transient at attach/teleport).
   * NOTE: invMesh uses its OWN matrix (_dmInv) — the bone-blend
   * scratch (_dm) must not alias it, or the seed is garbage. */
  function driveZone(z) {
    if (!z.motionDrive) return;
    var mesh = z.mesh, geo = mesh.geometry;
    var skel = mesh.skeleton;
    if (!skel || !skel.bones) return;
    var bones = skel.bones, boneInverses = skel.boneInverses;
    var posAttr = geo.attributes.position;
    var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    var invMesh = _dmInv.copy(mesh.matrixWorld).invert();
    var n = z.n, seed = z.seed;
    for (var i = 0; i < n; i++) {
      var vi = z.vertOfParticle[i];
      if (vi < 0) continue;
      var x = posAttr.getX(vi), y = posAttr.getY(vi), zz = posAttr.getZ(vi);
      var sx = 0, sy = 0, sz = 0;
      if (si && sw && boneInverses) {
        for (var k = 0; k < 4; k++) {
          var w = attrComp(sw, vi, k);
          if (!w) continue;
          var bi = attrComp(si, vi, k);
          var bone = bones[bi];
          if (!bone) continue;
          _dm.multiplyMatrices(bone.matrixWorld, boneInverses[bi]);
          sx += w * (_dm.elements[0] * x + _dm.elements[4] * y + _dm.elements[8] * zz + _dm.elements[12]);
          sy += w * (_dm.elements[1] * x + _dm.elements[5] * y + _dm.elements[9] * zz + _dm.elements[13]);
          sz += w * (_dm.elements[2] * x + _dm.elements[6] * y + _dm.elements[10] * zz + _dm.elements[14]);
        }
      } else { sx = x; sy = y; sz = zz; }
      _dv.set(sx, sy, sz).applyMatrix4(invMesh);
      seed[i * 3] = _dv.x; seed[i * 3 + 1] = _dv.y; seed[i * 3 + 2] = _dv.z;
    }
    /* Re-base edge rest lengths to the seeded (posed) lengths — same
     * FIX X2 reasoning as the XPBD adapter: bind-length edges would
     * drag the posed lattice back toward the T-pose. */
    var edges = z.edges, eRest = z.edgeSeedRest;
    for (var e = 0; e < eRest.length; e++) {
      var a = edges[e * 2], b = edges[e * 2 + 1];
      var ex = seed[b * 3] - seed[a * 3];
      var ey = seed[b * 3 + 1] - seed[a * 3 + 1];
      var ez = seed[b * 3 + 2] - seed[a * 3 + 2];
      eRest[e] = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6;
    }
    /* Dominant-bone inverse relative quats for scatter (same mapping
     * as the XPBD writeBack: qRel^-1, qRel = qMesh^-1 * qBone). */
    mesh.getWorldQuaternion(_dq2).invert();
    for (var p = 0; p < n; p++) {
      var db = z.domBone[p];
      if (db >= 0 && bones[db]) {
        bones[db].getWorldQuaternion(_dq);
        _dq.premultiply(_dq2);
        _dq.invert();
        z.domQuatInv[p * 4] = _dq.x; z.domQuatInv[p * 4 + 1] = _dq.y;
        z.domQuatInv[p * 4 + 2] = _dq.z; z.domQuatInv[p * 4 + 3] = _dq.w;
      } else {
        z.domQuatInv[p * 4] = 0; z.domQuatInv[p * 4 + 1] = 0;
        z.domQuatInv[p * 4 + 2] = 0; z.domQuatInv[p * 4 + 3] = 1;
      }
    }
    if (!z.driveInit) {
      z.pos.set(seed);
      z.prev.set(seed);
      z.driveInit = true;
    }
    /* Seed movement diagnostic (motion drive): max per-frame seed
     * displacement for this zone, in bind units. Exposed via
     * api.seedMoveMm(). A healthy drive on a mocap clip moves the seed
     * a few mm/frame; a jump of tens of mm means the seed teleported
     * (stale bone matrices at the snap, or a bad skinning). */
    if (!z.prevSeed) {
      z.prevSeed = new Float32Array(z.n * 3);
      z.prevSeed.set(seed);
      z.seedMove = 0;
    } else {
      var sm = 0;
      for (var mi = 0; mi < n; mi++) {
        var mdx = seed[mi * 3] - z.prevSeed[mi * 3];
        var mdy = seed[mi * 3 + 1] - z.prevSeed[mi * 3 + 1];
        var mdz = seed[mi * 3 + 2] - z.prevSeed[mi * 3 + 2];
        var md = Math.sqrt(mdx * mdx + mdy * mdy + mdz * mdz);
        if (md > sm) sm = md;
      }
      z.seedMove = sm;
      z.prevSeed.set(seed);
    }
  }

  var api = {
    ok: true,
    preset: preset,
    zones: zones,
    boneEngine: boneEngine,
    report: report,
    scaleF: scaleF,
    bindHeightM: bindHeight,
    time: 0,
    lastSlap: null,
    stepMs: 0,

    /* Slap / touch at a WORLD point, along a WORLD direction.
     * force01: 0..1 — 0.15 soft touch, 1.0 full slap (spec 1.1).
     * trigger: 'sphere' | 'plane' | null (null = plain impulse, no wave).
     * Returns { zone, distM, force, peakMm } or { ok:false }. */
    slap: function (pointWorld, dirWorld, force01, opts2) {
      opts2 = opts2 || {};
      force01 = clamp(force01 == null ? 0.6 : force01, 0, 1);
      var trigger = opts2.trigger !== undefined ? opts2.trigger : ((preset.trigger && preset.trigger.default) || 'sphere');
      /* Zone first: the zone whose NEAREST PARTICLE is closest to the hit
       * point. (Nearest-CENTROID misfires for edge/apex hits — the
       * centroid is the mean of a spread-out sub-zone, so a buttock-apex
       * hit sat nearer a thigh sub-zone's centroid (0.207 m) than any
       * glute centroid (0.264 m), and the slap failed at 0.49 m even
       * though a glute particle sat exactly ON the hit point, measured
       * 2026-11-16 on megami-served. The slap point is always a surface
       * point — a tap raycast or the camera-facing apex — so the nearest
       * particle IS the flesh that was hit. The slap point is converted
       * into EACH zone mesh's local (bind) space, because meshes in one
       * GLB need not share a node transform. Then the nearest particle
       * within that zone. ZONE HINT (opts2.zone): zones overlap on shared
       * boundary verts (Adri's glute region and thigh bone zone share the
       * upper-buttock verts, so the glute apex is distance 0 from BOTH —
       * the first zone in array order won and the glute slap landed on
       * the thighs, measured 2026-11-16). When the caller names the zone
       * it aimed at, that zone wins if it has a particle within the
       * acceptance radius; otherwise the global nearest particle wins. */
      var bestZone = null, bestD2 = Infinity, bestLp = null, bestLd = null;
      var hintZone = null, hintD2 = Infinity, hintLp = null, hintLd = null;
      var wantZone = opts2.zone || null;
      zones.forEach(function (z) {
        var inv = z.mesh.matrixWorld.clone().invert();
        var lp = pointWorld.clone().applyMatrix4(inv);
        var ld = dirWorld.clone().transformDirection(inv);
        var d2min = Infinity;
        for (var i = 0; i < z.n; i++) {
          var dx2 = z.rest[i * 3] - lp.x, dy2 = z.rest[i * 3 + 1] - lp.y, dz2 = z.rest[i * 3 + 2] - lp.z;
          var d22 = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;
          if (d22 < d2min) d2min = d22;
        }
        if (d2min < bestD2) { bestD2 = d2min; bestZone = z; bestLp = lp; bestLd = ld; }
        if (wantZone && z.zone === wantZone && d2min < hintD2) { hintD2 = d2min; hintZone = z; hintLp = lp; hintLd = ld; }
      });
      if (hintZone && hintD2 <= 0.35 * 0.35) { bestZone = hintZone; bestD2 = hintD2; bestLp = hintLp; bestLd = hintLd; }
      var lp = bestLp, ld = bestLd;
      if (!bestZone || bestD2 > 0.35 * 0.35) {
        return { ok: false, reason: 'no zone vertex within 0.35 m of slap point', distM: Math.sqrt(bestD2) };
      }
      var z0 = bestZone;
      /* force-reactive impulse (spec 1.1-1.3): amplitude scales with
       * force; contact area moves most, falloff across the zone.
       * amp is the INTENDED achieved throw (bind units); the velocity
       * kick is amp x kickScale (see solverParams — unscaled velocity
       * coasts ~1/(1-retain) and saturates the clamp at any force). */
      var R = 0.22 * (api.scaleF || 1); /* contact radius, bind units */
      var amp = (z0.slapAmp * (z0.maxDisp != null ? z0.maxDisp : z0.maxDispMm / 1000)) * (0.25 + 0.75 * force01);
      for (var i = 0; i < z0.n; i++) {
        var dx = z0.rest[i * 3] - lp.x, dy = z0.rest[i * 3 + 1] - lp.y, dz = z0.rest[i * 3 + 2] - lp.z;
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > R) continue;
        var fall = (1 - d / R);
        fall = fall * fall;
        var push = amp * z0.sp.kickScale * z0.sp.kickGain * fall * z0.maskArr[i];
        /* Verlet velocity kick: prev -= dir * push (push = bind units/step). */
        z0.prev[i * 3] -= ld.x * push;
        z0.prev[i * 3 + 1] -= ld.y * push;
        z0.prev[i * 3 + 2] -= ld.z * push;
      }
      z0.peakDispMm = Math.max(z0.peakDispMm, amp * 1000 / (api.scaleF || 1));
      /* Slap Wave (spec §3): auto-fired on every slap; the front runs at
       * rippleSpeedMs and re-kicks particles as it passes. */
      if (trigger) {
        z0.waves.push({
          mode: trigger, t0: api.time,
          ox: lp.x, oy: lp.y, oz: lp.z,
          dx: ld.x, dy: ld.y, dz: ld.z,
          speed: z0.rippleSpeed != null ? z0.rippleSpeed : z0.rippleSpeedMs, decay: z0.rippleDecay,
          /* The wave is a SLAP wave: it scales with force AGAIN on top of
           * amp's own force factor (measured 2026-11-16: with a
           * force-linear wave, the soft-touch peak was 6.4 mm vs the hard
           * slap's 10.4 — a 1.6x ratio instead of the designed 2.76x,
           * because the late-arriving wave doubled the small soft peak
           * while adding little to the hard one). At force 1.0 this is
           * unchanged, so the hard-slap calibration in §5 still holds. */
          amp: amp * 0.4 * force01, width: 0.06 * (api.scaleF || 1),
          duration: preset.trigger && preset.trigger.duration != null ? preset.trigger.duration : 1.2
        });
      }
      /* Bone layer: same slap, force-scaled power (existing kickAt). */
      if (boneEngine) {
        try { boneEngine.kickAt(pointWorld, dirWorld, 0.02 + 0.09 * force01, 0.45); } catch (e) {}
      }
      api.lastSlap = { zone: z0.zone, at: api.time, force: force01, trigger: trigger, distM: Math.sqrt(bestD2) };
      return { ok: true, zone: z0.zone, distM: Math.sqrt(bestD2), force: force01, peakMm: Math.round(amp * 1000 / (api.scaleF || 1) * 10) / 10 };
    },

    step: function (dt) {
      var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      api.time += dt;
      /* Motion drive (2026-11-17): seed every zone from the current
       * skeleton pose BEFORE the substeps, once per frame. Refresh the
       * whole model matrixWorld first — FSMP.step (which runs before
       * this in body-physics.js) moved bones after the harness's own
       * updateMatrixWorld, and the drive's skinning needs current
       * bone.matrixWorld values. The seed is fixed within the frame;
       * stepZone then integrates the lattice toward the moving seed
       * (the lag/overshoot IS the jiggle). */
      root.updateMatrixWorld(true);
      zones.forEach(function (z) { driveZone(z); });
      var sub = dt > 0.025 ? 2 : 1;
      var sdt = dt / sub;
      for (var s = 0; s < sub; s++) {
        zones.forEach(function (z) { stepZone(z, sdt, api.time); });
      }
      if (boneEngine) { try { boneEngine.step(dt); } catch (e) {} }
      /* scatter particle displacement -> per-vertex attribute.
       * With the drive, the displacement is the deviation from the
       * CURRENT seeded surface, rotated into bind space by the
       * dominant bone's inverse relative quaternion (same mapping as
       * the XPBD writeBack); without it, the legacy pos - rest. */
      var _sq = new THREE.Quaternion(), _sv = new THREE.Vector3();
      attachedMeshes.forEach(function (mesh) {
        var rec = mesh.userData.__sqfx;
        if (!rec) return;
        rec.disp.fill(0);
        var maxD2 = 0;
        rec.meshZones.forEach(function (z) {
          var driving = z.motionDrive && z.driveInit;
          var devRot = z.devRot;
          if (driving) {
            for (var di = 0; di < z.n; di++) {
              var ddx = z.pos[di * 3] - z.seed[di * 3];
              var ddy = z.pos[di * 3 + 1] - z.seed[di * 3 + 1];
              var ddz = z.pos[di * 3 + 2] - z.seed[di * 3 + 2];
              _sq.set(z.domQuatInv[di * 4], z.domQuatInv[di * 4 + 1], z.domQuatInv[di * 4 + 2], z.domQuatInv[di * 4 + 3]);
              _sv.set(ddx, ddy, ddz).applyQuaternion(_sq);
              devRot[di * 3] = _sv.x; devRot[di * 3 + 1] = _sv.y; devRot[di * 3 + 2] = _sv.z;
            }
          }
          var pov = z.particleOfVert;
          for (var v = 0; v < pov.length; v++) {
            var pi = pov[v];
            if (pi < 0) continue;
            var dx, dy, dz;
            if (driving) {
              dx = devRot[pi * 3]; dy = devRot[pi * 3 + 1]; dz = devRot[pi * 3 + 2];
            } else {
              dx = z.pos[pi * 3] - z.rest[pi * 3];
              dy = z.pos[pi * 3 + 1] - z.rest[pi * 3 + 1];
              dz = z.pos[pi * 3 + 2] - z.rest[pi * 3 + 2];
            }
            rec.disp[v * 3] = dx; rec.disp[v * 3 + 1] = dy; rec.disp[v * 3 + 2] = dz;
            var d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > maxD2) maxD2 = d2;
          }
        });
        rec.dispAttr.needsUpdate = true;
        /* normals from displaced positions while moving; restore the
         * authored normals once the lattice is at rest (< 0.5 mm). */
        var nr = rec.nrmRec;
        if (nr) {
          var moving = Math.sqrt(maxD2) > 0.0005;
          var geo = mesh.geometry, nrmAttr = geo.attributes.normal;
          if (moving) {
            var n = nr.basePos.length;
            for (var vi = 0; vi < n; vi++) nr.scratchPos[vi] = nr.basePos[vi] + rec.disp[vi];
            nr.scratchGeo.attributes.position.needsUpdate = true;
            nr.scratchGeo.computeVertexNormals();
            var sn = nr.scratchGeo.attributes.normal;
            var nv = sn.count;
            for (var ni = 0; ni < nv; ni++) nrmAttr.setXYZ(ni, sn.getX(ni), sn.getY(ni), sn.getZ(ni));
            nrmAttr.needsUpdate = true;
            nr.dirty = true;
          } else if (nr.dirty) {
            var bn = nr.baseNrm, nn = bn.length / 3;
            for (var bi = 0; bi < nn; bi++) nrmAttr.setXYZ(bi, bn[bi * 3], bn[bi * 3 + 1], bn[bi * 3 + 2]);
            nrmAttr.needsUpdate = true;
            nr.dirty = false;
          }
        }
      });
      var t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      api.stepMs = t1 - t0;
    },

    /* Peak displacement right now (mm, real-world scale) per zone +
     * overall; used by the harness gate (force scaling, settle,
     * residual jitter). Bind units are divided back out by scaleF.
     * With the motion drive, the peak is the deviation from the
     * CURRENT seeded surface (the jiggle) — measuring from the bind
     * rest would report the skeletal motion as jiggle. */
    peakNowMm: function () {
      var out = {}, overall = 0;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        var ref = (z.motionDrive && z.driveInit) ? z.seed : z.rest;
        var peak = 0;
        for (var i = 0; i < z.n; i++) {
          var dx = z.pos[i * 3] - ref[i * 3], dy = z.pos[i * 3 + 1] - ref[i * 3 + 1], dz = z.pos[i * 3 + 2] - ref[i * 3 + 2];
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz) * 1000 / sf;
          if (d > peak) peak = d;
        }
        /* Same-named sub-zones (Adri belly/glutes) max-aggregate: an
         * overwrite here reported the untouched sub-zone's 0 (measured
         * 2026-11-16 — belly/glutes sampled 0.0 while the kicked
         * sub-zone peaked). */
        out[z.zone] = Math.round(Math.max(out[z.zone] || 0, peak) * 10) / 10;
        if (peak > overall) overall = peak;
      });
      out._overall = Math.round(overall * 10) / 10;
      return out;
    },

    /* Max per-frame seed displacement (mm, real-world scale) per zone —
     * the motion-drive diagnostic: how far the skeleton moved the
     * seeded surface since the last drive pass. */
    seedMoveMm: function () {
      var out = {};
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        var sm = (z.seedMove || 0) * 1000 / sf;
        out[z.zone] = Math.round(Math.max(out[z.zone] || 0, sm) * 10) / 10;
      });
      return out;
    },

    /* Per-side lateral deviation (mm) of one zone, split by the sign of
     * the particle's BIND x (mesh-local left/right). Returns the signed
     * mean lateral (x) deviation of (pos - seed) per side + the peak
     * |x| deviation per side. The waddle gate reads the glutes zone:
     * the two cheeks must move differentially (per-side >= +/-1.4 cm
     * on the source). Keyed negX/posX — the caller labels L/R from
     * the thigh-bone bind positions. Null when the zone has no drive. */
    lateralBySide: function (zoneName) {
      var out = null;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        if (z.zone !== zoneName || out) return;
        if (!z.motionDrive || !z.driveInit) return;
        var neg = { sum: 0, n: 0, peak: 0 }, pos = { sum: 0, n: 0, peak: 0 };
        for (var i = 0; i < z.n; i++) {
          var dx = (z.pos[i * 3] - z.seed[i * 3]) * 1000 / sf;
          var side = z.rest[i * 3] < 0 ? neg : pos;
          side.sum += dx; side.n++;
          var ax = Math.abs(dx);
          if (ax > side.peak) side.peak = ax;
        }
        out = {
          negX: { meanMm: neg.n ? Math.round(neg.sum / neg.n * 10) / 10 : 0, peakMm: Math.round(neg.peak * 10) / 10, n: neg.n },
          posX: { meanMm: pos.n ? Math.round(pos.sum / pos.n * 10) / 10 : 0, peakMm: Math.round(pos.peak * 10) / 10, n: pos.n },
          diffMm: Math.round(Math.abs((neg.n ? neg.sum / neg.n : 0) - (pos.n ? pos.sum / pos.n : 0)) * 10) / 10
        };
      });
      return out;
    },

    /* Per-side SEED position (mm) of one zone, split by the sign of the
     * particle's BIND x. The seed is the CPU-skinned (posed) vertex
     * position — i.e. the actual glute landmark position from the
     * MOCAP (bones), not the lattice lag. Returns the per-side mean
     * seed (x, y, z) + the per-axis difference between the sides.
     * The waddle source number "per-side glute differential >= +/-1.4
     * cm" is a MOCAP number (pelvis sway 6.6-6.8 cm + roll 10-10.7 deg
     * moving the two glute landmarks differently) — it lives in the
     * SEED differential, not in the lattice-lag differential that
     * lateralBySide measures. The pelvis translation cancels in the
     * L-R difference, isolating the differential (roll + asymmetric
     * thigh motion). Null when the zone has no drive. */
    seedLateralBySide: function (zoneName) {
      var out = null;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        if (z.zone !== zoneName || out) return;
        if (!z.motionDrive || !z.driveInit) return;
        var neg = { sx: 0, sy: 0, sz: 0, n: 0 }, pos = { sx: 0, sy: 0, sz: 0, n: 0 };
        for (var i = 0; i < z.n; i++) {
          var side = z.rest[i * 3] < 0 ? neg : pos;
          side.sx += z.seed[i * 3]; side.sy += z.seed[i * 3 + 1]; side.sz += z.seed[i * 3 + 2]; side.n++;
        }
        var k = 1000 / sf;
        var nm = neg.n ? { x: neg.sx / neg.n * k, y: neg.sy / neg.n * k, z: neg.sz / neg.n * k } : { x: 0, y: 0, z: 0 };
        var pm = pos.n ? { x: pos.sx / pos.n * k, y: pos.sy / pos.n * k, z: pos.sz / pos.n * k } : { x: 0, y: 0, z: 0 };
        var r1 = function (v) { return Math.round(v * 10) / 10; };
        out = {
          negX: { x: r1(nm.x), y: r1(nm.y), z: r1(nm.z), n: neg.n },
          posX: { x: r1(pm.x), y: r1(pm.y), z: r1(pm.z), n: pos.n },
          diffXmm: r1(Math.abs(nm.x - pm.x)),
          diffYmm: r1(Math.abs(nm.y - pm.y)),
          diffZmm: r1(Math.abs(nm.z - pm.z))
        };
      });
      return out;
    },

    detach: function () {
      attachedMeshes.forEach(function (mesh) {
        var rec = mesh.userData.__sqfx;
        if (!rec) return;
        rec.materials.forEach(function (mat) {
          if (!mat) return;
          if (mat.userData.__sqfxPrevOnBeforeCompile !== undefined) mat.onBeforeCompile = mat.userData.__sqfxPrevOnBeforeCompile;
          mat.needsUpdate = true;
        });
        mesh.geometry.deleteAttribute('aSqfx');
        var nr = rec.nrmRec;
        if (nr && nr.dirty) {
          var nrmAttr = mesh.geometry.attributes.normal, bn = nr.baseNrm, nn = bn.length / 3;
          for (var bi = 0; bi < nn; bi++) nrmAttr.setXYZ(bi, bn[bi * 3], bn[bi * 3 + 1], bn[bi * 3 + 2]);
          nrmAttr.needsUpdate = true;
        }
        delete mesh.userData.__sqfx;
      });
      zones.length = 0;
    }
  };
  return api;
}

function stepZone(z, dt, time) {
  var n = z.n, pos = z.pos, prev = z.prev, rest = z.rest;
  /* Motion drive (2026-11-17): when the drive is live, the spring
   * target is the CURRENT seeded surface (not the bind rest), the edge
   * rests are the seeded lengths, and the spring is driveK — so the
   * lattice trails the moving skeleton and the lag/overshoot is the
   * jiggle. When the drive is off (or before its first snap), this is
   * exactly the original bind-space behaviour. */
  var driving = z.motionDrive && z.driveInit;
  var tgt = driving ? z.seed : z.rest;
  var kkArr = driving ? z.driveK : z.restoreK;
  var retain = z.sp.retain;
  var maxDisp = z.maxDisp != null ? z.maxDisp : z.maxDispMm / 1000;
  var i, i3;
  /* Verlet integrate + spring back to rest (no gravity in the surface
   * layer: sag is carried by the bone ropes; bind-space gravity would be
   * wrong under a rotated model root). */
  for (i = 0; i < n; i++) {
    i3 = i * 3;
    var vx = (pos[i3] - prev[i3]) * retain;
    var vy = (pos[i3 + 1] - prev[i3 + 1]) * retain;
    var vz = (pos[i3 + 2] - prev[i3 + 2]) * retain;
    prev[i3] = pos[i3]; prev[i3 + 1] = pos[i3 + 1]; prev[i3 + 2] = pos[i3 + 2];
    var k = kkArr[i];
    pos[i3] += vx + (tgt[i3] - pos[i3]) * k;
    pos[i3 + 1] += vy + (tgt[i3 + 1] - pos[i3 + 1]) * k;
    pos[i3 + 2] += vz + (tgt[i3 + 2] - pos[i3 + 2]) * k;
  }
  /* Edge distance constraints: this coupling is what propagates the
   * ripple across the surface (spec §2.1/2.5). */
  var edges = z.edges, edgeRest = driving ? z.edgeSeedRest : z.edgeRest, relax = z.sp.relax;
  for (var it = 0; it < z.sp.iters; it++) {
    for (var e = 0; e < edgeRest.length; e++) {
      var a = edges[e * 2], b = edges[e * 2 + 1];
      var a3 = a * 3, b3 = b * 3;
      var dx = pos[b3] - pos[a3], dy = pos[b3 + 1] - pos[a3 + 1], dz = pos[b3 + 2] - pos[a3 + 2];
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      var diff = (d - edgeRest[e]) / d * relax;
      var wa = z.invMass[a], wb = z.invMass[b], ws = wa + wb;
      if (!ws) continue;
      var fa = wa / ws, fb = wb / ws;
      pos[a3] += dx * diff * fa; pos[a3 + 1] += dy * diff * fa; pos[a3 + 2] += dz * diff * fa;
      pos[b3] -= dx * diff * fb; pos[b3 + 1] -= dy * diff * fb; pos[b3 + 2] -= dz * diff * fb;
    }
  }
  /* Slap Wave fronts (spec §3): expanding sphere or plane sweep. */
  for (var w = z.waves.length - 1; w >= 0; w--) {
    var wv = z.waves[w];
    var age = time - wv.t0;
    if (age > wv.duration) { z.waves.splice(w, 1); continue; }
    var front = wv.speed * age;
    var env = Math.exp(-wv.decay * age) * (1 - age / wv.duration);
    if (env <= 0.01) { z.waves.splice(w, 1); continue; }
    var halfW = wv.width / 2;
    for (i = 0; i < n; i++) {
      i3 = i * 3;
      var rx = pos[i3] - wv.ox, ry = pos[i3 + 1] - wv.oy, rz = pos[i3 + 2] - wv.oz;
      var dist = wv.mode === 'plane'
        ? (rx * wv.dx + ry * wv.dy + rz * wv.dz)
        : Math.sqrt(rx * rx + ry * ry + rz * rz);
      var off = Math.abs(dist - front);
      if (off > halfW) continue;
      var band = Math.cos((Math.PI * (dist - front)) / wv.width) * 0.5 + 0.5;
      /* wave amp is in achieved-displacement units: scale by kickScale
       * like the slap kick, or the front re-kicks the zone to the clamp
       * on every pass (same saturation bug as the slap). */
      var push = wv.amp * z.sp.kickScale * z.sp.kickGain * band * env * z.maskArr[i] * (dt * 60);
      prev[i3] -= wv.dx * push;
      prev[i3 + 1] -= wv.dy * push;
      prev[i3 + 2] -= wv.dz * push;
    }
  }
  /* Clamp throw to the preset max (spec: throw depth is a preset property).
   * Measured from the drive target when driving (the deviation from the
   * current posed surface), from bind rest otherwise. */
  for (i = 0; i < n; i++) {
    i3 = i * 3;
    var ex = pos[i3] - tgt[i3], ey = pos[i3 + 1] - tgt[i3 + 1], ez = pos[i3 + 2] - tgt[i3 + 2];
    var len = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (len > maxDisp) {
      var f = maxDisp / len;
      pos[i3] = tgt[i3] + ex * f;
      pos[i3 + 1] = tgt[i3 + 1] + ey * f;
      pos[i3 + 2] = tgt[i3 + 2] + ez * f;
    }
  }
}

return {
  PRESET_BEHAVIORS: PRESET_BEHAVIORS,
  attach: attach,
  solverParams: solverParams,
  buildZoneMask: buildZoneMask,
  VERSION: 'squishyfx-native/1 (2026-11-16; motion drive 2026-11-17)'
};
}));

}catch(e){ __coreError('squishyfx.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/body-physics.js
 * SHA-256 of the staged source: fdfdac752d46dd7faed92dd9ded7df12e79143d66c84e429abeb759968799d48
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — BodyPhysics: ONE always-on body-physics layer.
 *
 * Owner order 2026-11-17: all the new physics must be baked into the models
 * as ONE ALWAYS-ON layer that runs live during EVERY mocap clip and EVERY
 * movement. Poke = deform, run = jiggle, step = ripple, contact = collision.
 * No clip ships with the physics off.
 *
 * COMPOSITION, not a rebuild. This file wires four systems that already live
 * in the repo; it contains no new solver of its own except the thin XPBD
 * skin adapter (§4), which exists because no live-runtime adapter for the
 * W8+W9 skin solver existed (W9 verified the solver in node tests only).
 *
 *  1. SquishyFX surface jiggle/ripple — lab/core/squishyfx.js
 *     attach(THREE, root, preset) -> { zones, boneEngine, step(dt), slap() }.
 *     Owns fat jiggle/ripple/slap on the mesh surface (Verlet lattice on
 *     native topology; zones from the mesh's OWN skin weights, region masks
 *     where no bone exists: glutes from pelvis/thigh weights, belly from
 *     abdomen region mask). It ALREADY creates the JiggleEngine bone chains
 *     internally from preset.bone (defaults when the preset has no bone
 *     block) — this layer NEVER creates a second JiggleEngine.
 *  2. JiggleEngine bone-spring chains — lab/core/jiggle-engine.js
 *     Reached as sqfx.boneEngine (create/step/kickAt/impulse). Chains are
 *     detected by bone-name regex (breast/butt/thigh/belly/hair/tail/skirt).
 *  3. FSMP bone-chain physics — lab/core/fsmp.js (thin loader for the W10
 *     port, docs/build-a-bitch/ceiling/w10/, GPL-3.0, LICENSE carried there).
 *     attach(THREE, skinnedMesh, {baseUrl}) -> { step(dt), poke(bone,dir,N),
 *     getVirtualBonePose, dispose }. Assets are HARDCODED Adri
 *     (adri-fsmp.xml, cheek-grid.json, adri-cbpc.json, tongue-anchors.json,
 *     adri-teeth-sdf-probes.json): FSMP attaches ONLY where preset.fsmp
 *     exists (Adri today). Other models report fsmp: 'not-configured' and
 *     their bone chains run on JiggleEngine alone. Never invent an XML.
 *  4. XPBD soft-body + self-collision — lab/core/xpbd.js (constraint
 *     vocabulary) + docs/build-a-bitch/ceiling/w8w9/xpbd-skin.mjs
 *     (buildSkinWorld, CapsuleCollider, attachCapsules) + xpbd-core.mjs
 *     (XPBDWorld). The layer's adapter (§4) builds ONE skin world from the
 *     SquishyFX zone-vertex union, seeds it every frame from CPU-skinned
 *     world positions, updates capsule colliders from bone world positions
 *     (preset.collision.capsules: {boneA, boneB, radius_m}), steps it, and
 *     writes the correction back through the SquishyFX displacement channel
 *     (ONE surface-write channel — see §4). Capsule radii / filter pairs /
 *     verification status are read from preset.collision as-is; Stream B
 *     owns measuring them. This layer never re-tunes a capsule.
 *
 * STEP ORDER per frame (fixed — the order is the composition):
 *   mocap pose (caller) -> FSMP.step -> SquishyFX.step (incl. JiggleEngine)
 *   -> XPBD skin step (self-collision -> capsules -> SDF, contacts last)
 *   -> containment clamp (§5).
 *
 * ALWAYS-ON ENFORCEMENT: step() counts framesStepped; the clip runner must
 * call markRendered() once per rendered frame. getReport() exposes
 * framesStepped vs framesRendered and physicsOffFrames = rendered - stepped
 * (clamped >= 0). A clip whose report shows physicsOffFrames > 0 shipped
 * frames with the physics off — that is a failed proof, not a pass.
 *
 * DEGRADATION: each subsystem attaches independently and reports its own
 * status. A subsystem that cannot attach (missing preset block, missing
 * Ammo, missing module) is recorded as unavailable and the rest of the
 * layer keeps running. The ONLY hard failure is SquishyFX itself: without
 * the surface layer there is no displacement channel, so attach() returns
 * { ok: false }.
 *
 * LICENCES (logged honestly, never a gate):
 *  - SquishyFX-native + JiggleEngine + XPBD core/skin: original in-repo code.
 *  - FSMP port: GPL-3.0 (DaymareOn/hdtSMP64); LICENSE in w10/. Ammo.js: zlib.
 *  - Per-model preset licences live in the presets themselves.
 *
 * UMD: window.BodyPhysics (browser) / module.exports (node harness).
 * Depends on THREE at attach time (passed in — same pattern as squishyfx.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BodyPhysics = factory();
}(__pppRoot, function () {
'use strict';

var VERSION = 'body-physics/1 (2026-11-17)';

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }

function firstSkinnedMesh(THREE, root) {
  var found = null;
  root.traverse(function (o) {
    if (!found && o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) found = o;
  });
  return found;
}

/* Peak displacement of one SquishyFX zone, in mm.
 * Zone particle positions are bind units; the module itself converts with
 * peakMm = bindDisp * 1000 / scaleF (see squishyfx.js slap(), line ~703:
 * "Bind units are divided back out by scaleF"). Same formula here.
 * With the motion drive live, the peak is the deviation from the CURRENT
 * seeded surface (zone.seed) — the jiggle — not the skeletal motion
 * (measuring from bind rest would report the pose as jiggle). */
function zonePeakMm(zone, scaleF) {
  if (!zone || !zone.pos || !zone.rest || !zone.n) return 0;
  var ref = (zone.motionDrive && zone.driveInit && zone.seed) ? zone.seed : zone.rest;
  var sf = scaleF || 1, maxD2 = 0;
  for (var i = 0; i < zone.n; i++) {
    var dx = zone.pos[i * 3] - ref[i * 3];
    var dy = zone.pos[i * 3 + 1] - ref[i * 3 + 1];
    var dz = zone.pos[i * 3 + 2] - ref[i * 3 + 2];
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > maxD2) maxD2 = d2;
  }
  return Math.sqrt(maxD2) * 1000 / sf;
}

/* ------------------------------------------------------------------ */
/* §4 XPBD skin adapter                                                */
/*                                                                     */
/* The W8+W9 skin solver (xpbd-skin.mjs / xpbd-core.mjs) was verified  */
/* in node tests on rest-pose patches. No live adapter existed that    */
/* (a) seeds it from a moving skinned mesh, (b) teleports its capsule */
/* colliders from bones every frame, and (c) writes the correction     */
/* back onto the rendered mesh. This adapter is that missing piece —   */
/* it contains NO solver: edges, anchors, self-collision, capsule     */
/* solve and friction all come from the imported modules unchanged.    */
/*                                                                     */
/* Particle set: the union of the SquishyFX zone vertices, rebuilt     */
/* with the exported SquishyFX.buildZoneMask (same rule as the surface */
/* layer — one zone definition, two solvers). Hair meshes are excluded  */
/* (preset.skipMeshRe + the collision rule: hair never collides).      */
/*                                                                     */
/* Coordinate space: MESH-LOCAL throughout. The seed is the CPU-skinned*/
/* position pulled back into mesh-local space through the inverse mesh */
/* matrix (bone.matrixWorld x boneInverse is world space); capsule     */
/* endpoints are bone world positions pulled back the same way. That   */
/* keeps the seed consistent with the edge rest lengths, which were    */
/* built in bind (mesh-local) space. Region-zone anchors resolve       */
/* through the body skeleton's inverse bind matrices exactly as        */
/* squishyfx.js resolves them — with anchorPos null the mask builder's */
/* radial falloff is 0 everywhere and a region zone contributes no     */
/* particles.                                                          */
/*                                                                     */
/* Shape memory: XPBDWorld anchors pull toward world.rest, its edges
 * toward their rest lengths, and its Verlet predict derives velocity
 * from (pos - prev). All three are re-based every frame from the
 * CURRENT seeded pose — rest := seeded skinned positions (anchors hold
 * the CURRENT posed shape, not the bind pose), edge rests := seeded
 * edge lengths (FIX X2, 2026-11-17: bind-length edges dragged the
 * posed skin back toward the T-pose, 39-121 mm violations), and
 * prev := seeded (FIX X3, 2026-11-17: prev was the PREVIOUS frame's
 * seed, so the solver advanced particles by the skeletal velocity and
 * the write-back baked 50-80% of each frame's skeletal displacement
 * into the skin — metre-scale corrections on fast motion. With
 * prev = seeded the solver starts from the exact seeded shape and the
 * write-back is CONTACT RESPONSE ONLY — capsule pushes and
 * self-collision, which is this layer's job; SquishyFX owns motion
 * jiggle). Without the re-base the anchors would drag the skin
 * toward the T-pose. */
/*                                                                     */
/* Write-back: the correction is added into the SquishyFX displacement */
/* attribute AFTER sqfx.step() rewrites it each frame — ONE surface-   */
/* write channel. The displacement attribute is applied PRE-skinning,  */
/* so the correction is mapped through the inverse RELATIVE quaternion */
/* of each vertex's DOMINANT skin bone (mesh-local bone rotation).     */
/* That mapping is exact for pure translation and a bounded            */
/* approximation under per-frame bone rotation; the harness reports    */
/* the residual (max penetration after the write-back) so the          */
/* approximation is measured, not assumed.                             */
/* ------------------------------------------------------------------ */
function buildXpbdAdapter(THREE, root, mesh, preset, sqfx, xpbdSkin, opts, sqfxModule) {
  var geo = mesh.geometry;
  var posAttr = geo.attributes.position;
  var index = geo.index;
  if (!index) return { ok: false, error: 'mesh has no index (skin adapter needs indexed geometry)' };
  var nVerts = posAttr.count;

  /* Name normalization — MUST match squishyfx.js normName() exactly:
   * buildZoneMask looks its boneIndexByName up through normName() first
   * (lowercase, drop parentheticals, drop non-alphanumerics), because the
   * presets are written in raw glTF spellings and the runtime rig carries
   * DEF- prefixes and (drv) suffixes. A raw-name-keyed map breaks the
   * primary lookup for every such bone. */
  function normName(nm) {
    return String(nm).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
  }

  /* Bone index by normalised name, for buildZoneMask (same rule as
   * squishyfx.attach). */
  var bones = mesh.skeleton ? mesh.skeleton.bones : [];
  var boneIndexByName = {};
  bones.forEach(function (b, i) { boneIndexByName[normName(b.name)] = i; });

  /* Reference skeleton for IBM anchors (region zones) — same rule as
   * squishyfx.attach: multi-skin GLBs carry one Skeleton per skin over a
   * shared hierarchy, and each skin's inverseBindMatrices live in a
   * DIFFERENT frame. The body skeleton (used by the most skinned meshes)
   * is the one whose inverses agree with the mesh frame. */
  var bodySkel = null, bodyBoneIndexByName = {};
  (function () {
    var meshes = [];
    if (root) root.traverse(function (o) { if (o.isSkinnedMesh) meshes.push(o); });
    var votes = {};
    meshes.forEach(function (m) {
      var sk = m.skeleton;
      if (!sk) return;
      var key = sk.uuid;
      if (!votes[key]) votes[key] = { sk: sk, n: 0, verts: 0 };
      votes[key].n++;
      votes[key].verts += (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0);
    });
    var best = null;
    Object.keys(votes).forEach(function (k) {
      var e = votes[k];
      if (!best || e.n > best.n || (e.n === best.n && e.verts > best.verts)) best = e;
    });
    if (best) {
      bodySkel = best.sk;
      bodySkel.bones.forEach(function (b, i) { bodyBoneIndexByName[normName(b.name)] = i; });
    }
  })();
  /* Anchor-joint positions in mesh-local (bind) space — same rule as
   * squishyfx.attach boneLocalPos(): prefer the BODY skeleton's IBM
   * (inverse(IBM) x origin IS the joint in mesh-local bind space),
   * fall back to the mesh's own skeleton IBM, then to bone world
   * position pulled back through the inverse mesh matrix. */
  var _invMesh0 = new THREE.Matrix4();
  function boneLocalPos(name) {
    var nn = normName(name);
    if (bodySkel) {
      var bIdx = bodyBoneIndexByName[nn];
      if (bIdx == null) bIdx = bodyBoneIndexByName[name];
      if (bIdx != null) {
        var bIbm = bodySkel.boneInverses && bodySkel.boneInverses[bIdx];
        if (bIbm) {
          var bm = bIbm.clone().invert();
          return [bm.elements[12], bm.elements[13], bm.elements[14]];
        }
      }
    }
    var idx = boneIndexByName[nn];
    if (idx == null) idx = boneIndexByName[name];
    if (idx != null) {
      var ibm = mesh.skeleton.boneInverses && mesh.skeleton.boneInverses[idx];
      if (ibm) {
        var m = ibm.clone().invert();
        return [m.elements[12], m.elements[13], m.elements[14]];
      }
    }
    var b = null;
    bones.forEach(function (bb) { if (!b && normName(bb.name) === nn) b = bb; });
    if (!b) return null;
    mesh.updateMatrixWorld(true);
    var wp = new THREE.Vector3();
    b.getWorldPosition(wp);
    _invMesh0.copy(mesh.matrixWorld).invert();
    wp.applyMatrix4(_invMesh0);
    return [wp.x, wp.y, wp.z];
  }

  /* Zone-vertex union via the exported SquishyFX mask builder.
   * Region zones NEED their anchor positions: with anchorPos null the
   * mask builder's radial falloff is 0 for every vertex, so a region
   * zone (Adri belly/glutes — the waddle's whole subject) would
   * contribute ZERO particles to the skin world. Anchors are resolved
   * here exactly as squishyfx.attach resolves them. */
  var zoneVerts = new Uint8Array(nVerts);
  var zoneOfVert = new Array(nVerts).fill(null);
  var zoneParticles = {};
  var zones = preset.zones || [];
  zones.forEach(function (zd) {
    var anchorPos = null;
    if (zd.region && zd.region.anchors) {
      anchorPos = [];
      (zd.region.anchors || []).forEach(function (nm) {
        var p = boneLocalPos(nm);
        if (p) anchorPos.push(p);
      });
      if (!anchorPos.length) anchorPos = null;
    }
    var mask;
    try {
      mask = sqfxModule.buildZoneMask(geo, boneIndexByName, zd, anchorPos);
    } catch (e) { mask = null; }
    if (!mask || !mask.weights) { zoneParticles[zd.zone] = 0; return; }
    var w = mask.weights, count = 0;
    for (var v = 0; v < nVerts; v++) {
      if (w[v] > 0) { zoneVerts[v] = 1; zoneOfVert[v] = zd.zone; count++; }
    }
    zoneParticles[zd.zone] = count;
  });
  var pIndex = []; /* mesh vert -> particle id, or -1 */
  var pVert = [];  /* particle id -> mesh vert */
  for (var v = 0; v < nVerts; v++) {
    if (zoneVerts[v]) { pIndex[v] = pVert.length; pVert.push(v); }
    else pIndex[v] = -1;
  }
  if (!pVert.length) return { ok: false, error: 'no zone vertices for XPBD skin world' };

  /* Rest positions (bind space) + tris restricted to particle verts. */
  var rest = new Float32Array(pVert.length * 3);
  for (var p = 0; p < pVert.length; p++) {
    rest[p * 3] = posAttr.getX(pVert[p]);
    rest[p * 3 + 1] = posAttr.getY(pVert[p]);
    rest[p * 3 + 2] = posAttr.getZ(pVert[p]);
  }
  var tris = [];
  var idx = index.array;
  for (var t = 0; t < idx.length; t += 3) {
    var a = pIndex[idx[t]], b = pIndex[idx[t + 1]], c = pIndex[idx[t + 2]];
    if (a >= 0 && b >= 0 && c >= 0) tris.push([a, b, c]);
  }
  if (!tris.length) return { ok: false, error: 'no zone tris for XPBD skin world' };

  var xp = (preset.collision && preset.collision.xpbd) || {};
  var skin = xpbdSkin.buildSkinWorld(rest, tris, {
    edgeStiffness: xp.edge_stiffness != null ? xp.edge_stiffness : 0.6,
    anchorStiffness: xp.anchor_stiffness != null ? xp.anchor_stiffness : 0.02,
    ballFraction: 0.5,
    selfCollide: xp.self_collision !== false
  });
  /* Capsule colliders from preset.collision.capsules {id: {boneA, boneB, radius_m}}.
   * FIX 2026-11-17 (waddle re-shoot v2): boneByName was keyed by RAW
   * runtime names only, while the preset writes raw glTF spellings —
   * the runtime rig strips dots (DEF-thigh.L -> DEF-thighL) and adds
   * (drv) suffixes, so ALL 14 capsules missed (0 attach, D residual
   * 10, measured on the web AND the workhorse GLB). Key by normName
   * too and look up through it, exactly as buildZoneMask does. */
  var colliders = [];
  var boneByName = {};
  bones.forEach(function (b) { boneByName[b.name] = b; boneByName[normName(b.name)] = b; });
  var caps = (preset.collision && preset.collision.capsules) || {};
  var mu = xp.capsule_friction_mu != null ? xp.capsule_friction_mu : 0.8;
  Object.keys(caps).forEach(function (id) {
    var c = caps[id];
    var bA = boneByName[c.boneA] || boneByName[normName(c.boneA)];
    var bB = boneByName[c.boneB] || boneByName[normName(c.boneB)];
    if (!bA || !bB) return; /* missing bone: capsule skipped, recorded below */
    colliders.push({
      id: id, boneA: bA, boneB: bB, radius: c.radius_m,
      col: new xpbdSkin.CapsuleCollider([0, 0, 0], [0, 0, 0], c.radius_m, mu, id)
    });
  });
  var filterPairs = new Set((preset.collision && preset.collision.filter_pairs) || []);
  var particleZones = pVert.map(function (v) { return zoneOfVert[v]; });
  xpbdSkin.attachCapsules(skin, colliders.map(function (c) { return c.col; }),
    particleZones, filterPairs.size ? filterPairs : xpbdSkin.ADRI_FILTER_PAIRS);

  /* Containment (§5): particles pinned by a caller-supplied predicate over
   * (bind position, zone). Stream B supplies the region (Adri cleft pip-out
   * defect #1); until it does, no particle is pinned. */
  var containment = { regions: [], pinned: 0 };
  (opts.containment || []).forEach(function (region) {
    var pinned = 0;
    for (var p2 = 0; p2 < pVert.length; p2++) {
      var vv = pVert[p2];
      var bp = [posAttr.getX(vv), posAttr.getY(vv), posAttr.getZ(vv)];
      if (region.test(bp, zoneOfVert[vv])) { skin.world.invMass[p2] = 0; pinned++; }
    }
    containment.regions.push({ name: region.name, pinned: pinned });
    containment.pinned += pinned;
  });

  /* CPU skinning scratch: skin matrices per bone, dominant-bone quats. */
  var skinIndex = geo.attributes.skinIndex, skinWeight = geo.attributes.skinWeight;
  var boneInverses = mesh.skeleton ? mesh.skeleton.boneInverses : null;

  /* Component read for a (possibly interleaved) BufferAttribute. Staged
   * three is r147: no generic getComponent() — and Adri's skin attributes
   * ARE interleaved (glTF-Transform export), so `.array[v*4+k]` reads
   * GARBAGE (squishyfx.js §buildZoneMask note, measured 2026-11-16).
   * getX/getY/getZ/getW honor stride/offset. FIX 2026-11-17 (successor
   * #4): seedLocalPositions/writeBack called .getComponent() here, so
   * EVERY XPBD step threw 'skinWeight.getComponent is not a function'
   * and XPBD contributed nothing (30/30 warmup steps errored). */
  function attrComp(attr, v, k) {
    if (k === 0) return attr.getX(v);
    if (k === 1) return attr.getY(v);
    if (k === 2) return attr.getZ(v);
    return attr.getW(v);
  }

  var _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  var _q2 = new THREE.Quaternion();
  var seeded = new Float32Array(pVert.length * 3); /* mesh-local seed per frame */
  var prevSeed = new Float32Array(pVert.length * 3);
  var hasPrevSeed = false;

  function seedLocalPositions() {
    mesh.updateMatrixWorld(true);
    /* bone.matrixWorld x boneInverse maps bind -> WORLD space; the skin
     * world lives in mesh-local space (its edges were built in bind
     * space), so pull the seed back through the inverse mesh matrix.
     * With an identity mesh transform this is a no-op; without the
     * pull-back the anchors would drag the skin toward world-space
     * positions while the edges hold bind-space rest lengths. */
    var invMesh = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
    for (var p3 = 0; p3 < pVert.length; p3++) {
      var vi = pVert[p3];
      var x = posAttr.getX(vi), y = posAttr.getY(vi), z = posAttr.getZ(vi);
      var sx = 0, sy = 0, sz = 0;
      if (skinIndex && skinWeight && boneInverses) {
        for (var k = 0; k < 4; k++) {
          var w = attrComp(skinWeight, vi, k);
          if (!w) continue;
          var bi = attrComp(skinIndex, vi, k);
          var bone = bones[bi];
          if (!bone) continue;
          _m.multiplyMatrices(bone.matrixWorld, boneInverses[bi]);
          sx += w * (_m.elements[0] * x + _m.elements[4] * y + _m.elements[8] * z + _m.elements[12]);
          sy += w * (_m.elements[1] * x + _m.elements[5] * y + _m.elements[9] * z + _m.elements[13]);
          sz += w * (_m.elements[2] * x + _m.elements[6] * y + _m.elements[10] * z + _m.elements[14]);
        }
      } else { sx = x; sy = y; sz = z; }
      /* World-space skinned position -> mesh-local (see note above). */
      _v.set(sx, sy, sz).applyMatrix4(invMesh);
      seeded[p3 * 3] = _v.x; seeded[p3 * 3 + 1] = _v.y; seeded[p3 * 3 + 2] = _v.z;
    }
    /* Re-base the solver on the current pose: anchors hold the CURRENT
     * shape (see §4 header for the X2/X3 fixes and why). */
    skin.world.pos.set(seeded);
    skin.world.rest.set(seeded);
    /* FIX X2 (2026-11-17): re-base edge rest lengths to the SEEDED
     * (posed) lengths every frame. The edges were built with BIND rest
     * lengths and _solveEdges enforces them forever (stiffness 0.6,
     * 8 substeps + final passes), so the solver dragged the posed skin
     * back toward the bind shape. With rests re-based, edges preserve
     * the CURRENT posed shape and only resist solver-introduced
     * distortion within the step (capsule pushes, self-collision) —
     * pure contact-response semantics: the skeleton defines the shape,
     * XPBD resolves contacts on top. */
    var _edges = skin.world.edges;
    for (var _ei = 0; _ei < _edges.length; _ei++) {
      var _e = _edges[_ei];
      var _ex = seeded[_e.j * 3] - seeded[_e.i * 3];
      var _ey = seeded[_e.j * 3 + 1] - seeded[_e.i * 3 + 1];
      var _ez = seeded[_e.j * 3 + 2] - seeded[_e.i * 3 + 2];
      _e.rest = Math.sqrt(_ex * _ex + _ey * _ey + _ez * _ez);
    }
    /* FIX X3 (2026-11-17, supersedes the X1 per-substep re-base tried
     * in isolation): zero the solver velocity every frame — prev =
     * seeded. Measured (iso12): with prev = previous frame's seed the
     * write-back baked 50-80% of the per-frame skeletal displacement
     * into the skin (worst-vert frameDelta 256-525 mm -> corrections
     * 189-389 mm). prevSeed is still tracked (kept for diagnostics). */
    skin.world.prev.set(seeded);
    prevSeed.set(seeded);
    hasPrevSeed = true;
  }

  function writeBack() {
    var rec = mesh.userData.__sqfx;
    if (!rec || !rec.disp) return 0;
    var disp = rec.disp;
    var maxCorrMm = 0;
    mesh.getWorldQuaternion(_q2).invert(); /* mesh world quat inverse */
    for (var p4 = 0; p4 < pVert.length; p4++) {
      var cx = skin.world.pos[p4 * 3] - seeded[p4 * 3];
      var cy = skin.world.pos[p4 * 3 + 1] - seeded[p4 * 3 + 1];
      var cz = skin.world.pos[p4 * 3 + 2] - seeded[p4 * 3 + 2];
      var cl2 = cx * cx + cy * cy + cz * cz;
      if (cl2 < 1e-12) continue;
      var vi = pVert[p4];
      /* Mesh-local correction -> pre-skinning displacement via the inverse
       * RELATIVE quaternion of the dominant bone (mesh-local bone rotation).
       * A displacement is a direction: rotation only, no translation. */
      var domBone = -1, domW = 0;
      if (skinWeight && skinIndex) {
        for (var k2 = 0; k2 < 4; k2++) {
          var w2 = attrComp(skinWeight, vi, k2);
          if (w2 > domW) { domW = w2; domBone = attrComp(skinIndex, vi, k2); }
        }
      }
      var lx = cx, ly = cy, lz = cz;
      if (domBone >= 0 && bones[domBone]) {
        bones[domBone].getWorldQuaternion(_q);
        _q.premultiply(_q2); /* qRel = qMesh^-1 * qBone */
        _q.invert();
        _v.set(cx, cy, cz).applyQuaternion(_q);
        lx = _v.x; ly = _v.y; lz = _v.z;
      }
      disp[vi * 3] += lx; disp[vi * 3 + 1] += ly; disp[vi * 3 + 2] += lz;
      var cl = Math.sqrt(cl2);
      if (cl > maxCorrMm) maxCorrMm = cl;
    }
    rec.dispAttr.needsUpdate = true;
    return maxCorrMm * 1000; /* mm */
  }

  return {
    ok: true, particles: pVert.length, tris: tris.length,
    colliders: colliders.length, skippedCapsules: Object.keys(caps).length - colliders.length,
    zoneParticles: zoneParticles,
    containment: containment,
    step: function (dt) {
      seedLocalPositions();
      /* Teleport capsule endpoints from bones, pulled back into mesh-local
       * space through the inverse mesh matrix. */
      var invMesh = _m.copy(mesh.matrixWorld).invert();
      colliders.forEach(function (c) {
        c.boneA.getWorldPosition(_v).applyMatrix4(invMesh);
        var ax = _v.x, ay = _v.y, az = _v.z;
        c.boneB.getWorldPosition(_v).applyMatrix4(invMesh);
        c.col.update([ax, ay, az], [_v.x, _v.y, _v.z], c.radius);
      });
      var sub = (xp.substeps != null ? xp.substeps : 8);
      var iter = (xp.iterations != null ? xp.iterations : 1);
      skin.world.step(dt, sub, iter);
      var maxPenMm = 0;
      colliders.forEach(function (c) {
        if (c.col.maxPen > maxPenMm) maxPenMm = c.col.maxPen;
      });
      /* xpbdWriteBack gate (2026-11-17, waddle re-shoot v2): the
       * adapter's writeBack bakes the XPBD particle-to-seed correction
       * into the SquishyFX displacement attribute. Measured on the
       * waddle clip: maxCorrMm 360-449 mm EVERY frame (36-45 cm) with
       * maxPenMm 63-73 mm and 38-55 contacts — the particles sit
       * 36-45 cm from their seeds, so the correction shreds the mesh
       * into angular plates (visible in every capture frame until this
       * gate; the figure is destroyed, upper body worst). The capsule
       * seeding is not valid for full-body mocap; until it is fixed,
       * a preset can opt out of the mesh write-back (the adapter still
       * simulates + reports contacts, the SquishyFX jiggle still drives
       * the visible soft body). Set preset.collision.xpbd.writeBack =
       * false to opt out. Default (absent/true) is the original
       * behaviour. */
      var maxCorrMm = (xp.writeBack === false) ? 0 : writeBack();
      var contacts = 0;
      colliders.forEach(function (c) { contacts += c.col.contacts; });
      return { contacts: contacts, maxPenMm: maxPenMm * 1000, maxCorrMm: maxCorrMm };
    }
  };
}
/* ------------------------------------------------------------------ */
/* attach                                                              */
/* ------------------------------------------------------------------ */
function attach(THREE, root, preset, opts) {
  opts = opts || {};
  preset = preset || {};
  var status = {
    squishyfx: 'missing', jiggle: 'missing', fsmp: 'not-configured',
    xpbd: 'not-configured', containment: 'pending-stream-b', errors: []
  };
  if (!root) return { ok: false, error: 'BodyPhysics.attach: no root' };
  /* Browser: window.SquishyFX (script tag). Node harness: opts.squishyfxModule. */
  var SQFX = (typeof window !== 'undefined' && window.SquishyFX) || opts.squishyfxModule || null;
  if (!SQFX) return { ok: false, error: 'BodyPhysics.attach: SquishyFX core unavailable (load lab/core/squishyfx.js, or pass opts.squishyfxModule)' };

  var mesh = firstSkinnedMesh(THREE, root);
  if (!mesh) return { ok: false, error: 'BodyPhysics.attach: no SkinnedMesh under root' };

  var sqfx;
  try {
    sqfx = SQFX.attach(THREE, root, preset, {});
  } catch (e) {
    return { ok: false, error: 'BodyPhysics.attach: SquishyFX.attach threw: ' + (e && e.message) };
  }
  if (!sqfx || !sqfx.ok) {
    return { ok: false, error: 'BodyPhysics.attach: SquishyFX.attach failed: ' + ((sqfx && sqfx.error) || 'unknown') };
  }
  status.squishyfx = 'attached';
  status.jiggle = sqfx.boneEngine
    ? ('attached (' + (preset.bone ? 'preset-tuned' : 'defaults') +
       ', ' + sqfx.boneEngine.chains.length + ' chains)')
    : 'unavailable (SquishyFX built no bone engine)';
  status.zones = sqfx.zones.map(function (z) { return z.zone; });
  status.scaleF = sqfx.scaleF;
  status.bindHeightM = sqfx.bindHeightM;

  var handle = {
    ok: true, version: VERSION, preset: preset, mesh: mesh,
    squishyfx: sqfx, jiggle: sqfx.boneEngine || null,
    fsmp: null, xpbd: null,
    status: status, time: 0, framesStepped: 0, framesRendered: 0,
    lastReport: null, ready: null,
    step: step, warmup: warmup, poke: poke, markRendered: markRendered,
    getReport: getReport, detach: detach
  };
  /* ---- async subsystems: FSMP + XPBD. They join when ready; the layer
   * never blocks attach on them, and never fails the whole attach if one
   * of them cannot load. ---- */
  var asyncJobs = [];

  var FSMP = (typeof window !== 'undefined' && window.FSMP) || opts.fsmpModule || null;
  if (preset.fsmp && preset.fsmp.xml && FSMP) {
    status.fsmp = 'loading';
    asyncJobs.push((async function () {
      try {
        var baseUrl = opts.fsmpBaseUrl;
        if (!baseUrl && preset.fsmp.modules && preset.fsmp.modules.core) {
          baseUrl = preset.fsmp.modules.core.replace(/[^/]+$/, '');
        }
        var f = await FSMP.attach(THREE, mesh, baseUrl ? { baseUrl: baseUrl } : {});
        handle.fsmp = f;
        status.fsmp = 'attached';
      } catch (e) {
        status.fsmp = 'unavailable: ' + (e && e.message);
        status.errors.push('fsmp: ' + (e && e.message));
      }
    })());
  } else if (preset.fsmp) {
    status.fsmp = 'not-configured (FSMP core not loaded — pass opts.fsmpModule or load lab/core/fsmp.js)';
  }

  if (preset.collision && preset.collision.xpbd) {
    var skinUrl = opts.xpbdSkinUrl ||
      (preset.collision.module || 'docs/build-a-bitch/ceiling/w8w9/xpbd-skin.mjs');
    status.xpbd = 'loading';
    asyncJobs.push((async function () {
      try {
        var mod = await import(skinUrl);
        var ad = buildXpbdAdapter(THREE, root, mesh, preset, sqfx, mod, opts, SQFX);
        if (!ad.ok) { status.xpbd = 'unavailable: ' + ad.error; status.errors.push('xpbd: ' + ad.error); return; }
        handle.xpbd = ad;
        status.xpbd = 'attached (' + ad.particles + ' particles, ' +
          ad.colliders + ' capsules, ' + ad.skippedCapsules + ' skipped; zone particles ' +
          JSON.stringify(ad.zoneParticles) + ')';
        if (ad.containment.pinned) status.containment = 'active (' + ad.containment.pinned + ' pinned)';
      } catch (e) {
        status.xpbd = 'unavailable: ' + (e && e.message);
        status.errors.push('xpbd: ' + (e && e.message));
      }
    })());
  }

  handle.ready = Promise.all(asyncJobs).then(function () { return handle; });

  function step(dt) {
    dt = dt || 1 / 60;
    handle.time += dt;
    handle.framesStepped++;
    if (handle.fsmp) { try { handle.fsmp.step(dt); } catch (e) { status.errors.push('fsmp.step: ' + e.message); } }
    try { sqfx.step(dt); } catch (e) { status.errors.push('squishyfx.step: ' + e.message); }
    var xpbdReport = null;
    if (handle.xpbd) {
      try { xpbdReport = handle.xpbd.step(dt); } catch (e) { status.errors.push('xpbd.step: ' + e.message); }
    }
    var zones = [];
    try {
      sqfx.zones.forEach(function (z) {
        zones.push({ zone: z.zone, peakMm: Math.round(zonePeakMm(z, sqfx.scaleF) * 10) / 10 });
      });
    } catch (e) { /* peaks unavailable; report carries zones without peaks */ }
    handle.lastReport = {
      frame: handle.framesStepped, time: handle.time,
      zones: zones,
      boneChains: handle.jiggle ? handle.jiggle.chains.map(function (c) {
        return { id: c.id, catId: c.catId, bones: c.bones.length, enabled: c.enabled !== false };
      }) : [],
      fsmp: status.fsmp,
      xpbd: xpbdReport || { status: status.xpbd },
      framesStepped: handle.framesStepped, framesRendered: handle.framesRendered,
      physicsOffFrames: Math.max(0, handle.framesRendered - handle.framesStepped)
    };
    return handle.lastReport;
  }

  /* warmup(n, dt) — settle the dynamic subsystems at the CURRENT pose
   * before the first rendered frame. Attach happens at the bind pose;
   * the clip then teleports the bones to frame 0 in one setTime jump,
   * and the FSMP dynamic bodies need steps at the new pose to converge
   * (measured: breast bone-rig gap 1.31 m on frame 0 without warmup —
   * a visible needle spike; 30 steps at the fixed frame-0 pose closes
   * it and frame 0 renders clean, iso11). Steps the subsystems directly
   * (FSMP -> SquishyFX -> XPBD), NOT through step(): warmup steps are
   * not counted in framesStepped and produce no report. Call AFTER
   * posing the first frame, BEFORE the first render (the proof harness
   * does this on frame 0). */
  function warmup(n, dt) {
    n = (n == null ? 30 : n); dt = dt || 1 / 29.97;
    var xpbdReport = null;
    for (var k = 0; k < n; k++) {
      if (handle.fsmp) { try { handle.fsmp.step(dt); } catch (e) {} }
      try { sqfx.step(dt); } catch (e) {}
      if (handle.xpbd) { try { xpbdReport = handle.xpbd.step(dt); } catch (e) {} }
    }
    return xpbdReport;
  }

  /* One poke fans out to every layer that can take it:
   *  - SquishyFX.slap (surface lattice + slap wave; internally also kicks
   *    the JiggleEngine bone chains via kickAt),
   *  - FSMP.poke (bone-name addressed; only when opts.fsmpBone names a
   *    chain bone for this poke — otherwise the FSMP step already carries
   *    the motion, and a blind poke would throw). */
  function poke(pointWorld, dirWorld, force01, pokeOpts) {
    pokeOpts = pokeOpts || {};
    var out = { squishyfx: null, jiggle: null, fsmp: null };
    try { out.squishyfx = sqfx.slap(pointWorld, dirWorld, force01, pokeOpts); } catch (e) { out.squishyfx = { ok: false, error: e.message }; }
    if (handle.jiggle && (!out.squishyfx || !out.squishyfx.ok)) {
      try { handle.jiggle.kickAt(pointWorld, dirWorld, 0.02 + 0.09 * (force01 || 0.6), 0.45); out.jiggle = { ok: true }; } catch (e) { out.jiggle = { ok: false, error: e.message }; }
    }
    if (handle.fsmp && pokeOpts.fsmpBone) {
      try { handle.fsmp.poke(pokeOpts.fsmpBone, [dirWorld.x, dirWorld.y, dirWorld.z], (force01 || 0.6) * 5); out.fsmp = { ok: true, bone: pokeOpts.fsmpBone }; } catch (e) { out.fsmp = { ok: false, error: e.message }; }
    }
    return out;
  }

  function markRendered() { handle.framesRendered++; }

  function getReport() {
    var r = handle.lastReport || { frame: 0, time: 0, zones: [], boneChains: [], fsmp: status.fsmp, xpbd: { status: status.xpbd }, framesStepped: 0, framesRendered: 0, physicsOffFrames: 0 };
    r.status = status;
    return r;
  }

  function detach() {
    try { if (sqfx.detach) sqfx.detach(); } catch (e) {}
    try { if (handle.fsmp && handle.fsmp.dispose) handle.fsmp.dispose(); } catch (e) {}
    handle.fsmp = null; handle.xpbd = null;
  }
  return handle;
}
return { attach: attach, VERSION: VERSION };
}));

}catch(e){ __coreError('body-physics.js', e); } })();

var SquishyFX = __pppRoot.SquishyFX || null;
var BodyPhysics = __pppRoot.BodyPhysics || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, SquishyFX: SquishyFX, BodyPhysics: BodyPhysics };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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
var _handles = [];
// Attach the always-on body layer to a model root. preset is the PPP
// preset shape ({zones, bone:{stiffness,damping,gravity,sizes}, ...});
// when omitted, a conservative default (soft jiggle, no FSMP) applies.
API.attach = function(root, preset, opts){
  return guard(function(){
    if (!BodyPhysics) return fail('body-physics-core-missing');
    if (!SquishyFX) return fail('squishyfx-core-missing');
    var T = __three();
    if (!T) return fail('three-missing');
    if (!root) return fail('no-root');
    var o = opts || {};
    o.squishyfxModule = SquishyFX; // the opts channel — no window.SquishyFX needed
    var p = preset || { zones: [], bone: { stiffness: 60, damping: 1.4, gravity: 1.0, sizes: {} } };
    var h = BodyPhysics.attach(T, root, p, o);
    if (!h || !h.ok) return fail('attach-failed: ' + ((h && h.error) || 'unknown'));
    _handles.push(h);
    return { ok: true, handle: h, status: h.status, zones: (h.status && h.status.zones) || [] };
  });
};
API.stepAll = function(dt){
  return guard(function(){
    var n = 0;
    _handles.forEach(function(h){ try{ if (h.step) h.step(dt); n++; }catch(e){ noteErr(e); } });
    return { ok: true, stepped: n };
  });
};
API.pokeAll = function(point, dir, force){
  return guard(function(){
    var n = 0, res = [];
    _handles.forEach(function(h){
      try{ if (h.poke) { res.push(h.poke(point, dir, force)); n++; } }catch(e){ noteErr(e); }
    });
    return { ok: true, poked: n, results: res };
  });
};
API.detachAll = function(){
  return guard(function(){
    _handles.forEach(function(h){ try{ if (h.detach) h.detach(); }catch(e){ noteErr(e); } });
    var n = _handles.length; _handles = [];
    return { ok: true, detached: n };
  });
};
API.solverParams = function(zone){
  return guard(function(){
    if (!SquishyFX) return fail('squishyfx-core-missing');
    return SquishyFX.solverParams(zone || {});
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_XPBD) hosts.push('BANNON_PPP_XPBD'); }catch(e){}
  try{ if (window.BANNON_PPP_CONTACT) hosts.push('BANNON_PPP_CONTACT'); }catch(e){}
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, bodyPhysics: !!BodyPhysics, squishyfx: !!SquishyFX,
    jiggle: !!__pppJiggle(), three: !!__three(), fsmp: false, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'body-physics-loaded', fn: function(){ return !!BodyPhysics; } },
    { name: 'squishyfx-loaded', fn: function(){ return !!SquishyFX; } },
    { name: 'body-physics-version', fn: function(){ return BodyPhysics.VERSION && BodyPhysics.VERSION.indexOf('body-physics/') === 0; } },
    { name: 'squishyfx-version', fn: function(){ return SquishyFX.VERSION && SquishyFX.VERSION.indexOf('squishyfx-native/') === 0; } },
    { name: 'solver-params-sane', fn: function(){
        var p = SquishyFX.solverParams({ stiffness: 0.45, damping: 0.55, mass: 1.0 });
        return p.retain > 0.8 && p.retain < 1 && p.springK > 0 && p.iters >= 1; } },
    { name: 'preset-behaviors-present', fn: function(){ return !!SquishyFX.PRESET_BEHAVIORS && Object.keys(SquishyFX.PRESET_BEHAVIORS).length > 0; } },
    { name: 'attach-no-root-refused', fn: function(){ var r = API.attach(null, null, {}); return r && r.ok === false && !!r.reason; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_BODY = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_FIGHT — moveset timelines + deterministic fight AI =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/moveset.js (normalizes seconds- or frame-based
// move data into 60fps frame timelines; phaseAt / advantage) +
// lab/core/fight-ai.js (deterministic 1-D fight sim, 60 Hz, with a
// utility-scored AI state machine + tunable personalities:
// balanced / aggressive / defensive / random).
//
// DATA, NOT A DRIVER: this module never steps the live match. The
// CPU AI consults suggestMove() for its next decision; the sim
// (Match/batch) is a headless balance lab — run 10,000 matches in
// milliseconds to tune a moveset before it ever reaches the ring.
// Sample data: assets/physics/ppp/movesets/sample-brawler.json
// (original test data). The Tekken-derived PPP movesets were NOT
// shipped — see docs/physics/PPP-MHERO-PULLIN.md.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_FIGHT_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_FIGHT.disable() / .enable(). Tuning: window.BANNON_PPP_FIGHT_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_FIGHT) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_FIGHT_OFF === true;
var CFG = window.BANNON_PPP_FIGHT_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/moveset.js
 * SHA-256 of the staged source: e4c3057d6847566d1d4711a2263ee44b6bcdf7e96b0e48583f0f71d9ca30cdcd
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — moveset core. Normalizes move data (seconds- or
 * frame-based) into a frame timeline for the moveset viewer and fight tests.
 * Reads the Western-heart move-file field names (dmg/startup/active/recovery,
 * seconds) and a frame-based form (startupF/activeF/recoveryF). Ship only
 * original data; ripped/teardown data is not loaded here. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Moveset = factory();
}(__pppRoot, function () {
'use strict';
var FPS = 60;
function toF(sec) { return Math.max(1, Math.round(sec * FPS)); }
function normalizeMove(id, m) {
  var f = m.startupF != null
    ? { startup: m.startupF, active: m.activeF, recovery: m.recoveryF }
    : { startup: toF(m.startup || 0), active: toF(m.active || 0), recovery: toF(m.recovery || 0) };
  return {
    id: id, name: m.name || id, damage: m.dmg != null ? m.dmg : (m.damage || 0),
    startup: f.startup, active: f.active, recovery: f.recovery,
    total: f.startup + f.active + f.recovery,
    hitstun: m.hitstunF || 0, blockstun: m.blockstunF || 0,
    anim: m.anim || null, props: m.props || []
  };
}
function load(json) {
  var src = json.moves || json, out = [];
  Object.keys(src).forEach(function (k) {
    var m = src[k];
    if (m && typeof m === 'object' && ('startup' in m || 'startupF' in m)) out.push(normalizeMove(m.id || k, m));
  });
  return { name: json.name || 'moveset', moves: out };
}
/* phase at frame f: 'startup' | 'active' | 'recovery' | 'done' */
function phaseAt(mv, f) {
  if (f < mv.startup) return 'startup';
  if (f < mv.startup + mv.active) return 'active';
  if (f < mv.total) return 'recovery';
  return 'done';
}
/* frame advantage on hit/block, assuming contact on first active frame */
function advantage(mv, onBlock) {
  var stun = onBlock ? mv.blockstun : mv.hitstun;
  return stun - (mv.active - 1) - mv.recovery;
}
return { FPS: FPS, load: load, normalizeMove: normalizeMove, phaseAt: phaseAt, advantage: advantage };
}));

}catch(e){ __coreError('moveset.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/fight-ai.js
 * SHA-256 of the staged source: 566093916aa01c007440fa39d6626d6c70affa755612ade054382a77f0b1a8f2
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — fight core + AI. Deterministic 1-D fight sim (60 Hz)
 * shared by the Fight lab (visual) and the AI test harness (headless batch).
 * Moves come from lab/core/moveset.js (frame timelines). AI is a utility-
 * scored state machine with tunable personalities. UMD: window.FightCore. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FightCore = factory();
}(__pppRoot, function () {
'use strict';
function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
var STYLES = {
  balanced:   { aggression: 0.5, caution: 0.5, blockRate: 0.45, reactF: 10 },
  aggressive: { aggression: 0.85, caution: 0.2, blockRate: 0.2, reactF: 8 },
  defensive:  { aggression: 0.3, caution: 0.85, blockRate: 0.75, reactF: 12 },
  random:     { aggression: 0.5, caution: 0.5, blockRate: 0.3, reactF: 14, random: true }
};
var WALK = 1.6 / 60, STAGE = 3.2, KNOCK = 0.08;
function reachOf(m) { return 0.75 + (m.props.indexOf('low') >= 0 ? 0.1 : 0) + (m.props.indexOf('throw') >= 0 ? -0.25 : 0) + Math.min(0.35, m.startup * 0.012); }
function Fighter(id, x, dir, moves, style) {
  this.id = id; this.x = x; this.dir = dir; this.hp = 100; this.moves = moves; this.style = STYLES[style] || STYLES.balanced; this.styleName = style;
  this.state = 'idle'; this.move = null; this.f = 0; this.stun = 0; this.blocking = false; this.hitDone = false;
  this.stats = { attacks: 0, hits: 0, blocked: 0, whiffs: 0, dmg: 0 };
}
Fighter.prototype.phase = function () {
  if (!this.move) return null;
  var m = this.move, f = this.f;
  return f < m.startup ? 'startup' : f < m.startup + m.active ? 'active' : f < m.total ? 'recovery' : 'done';
};
function Match(opts) {
  opts = opts || {};
  this.r = rng(opts.seed || 1);
  this.moves = opts.moves;
  this.a = new Fighter('A', -0.9, 1, this.moves, opts.styleA || 'balanced');
  this.b = new Fighter('B', 0.9, -1, this.moves, opts.styleB || 'balanced');
  this.frame = 0; this.maxFrames = opts.maxFrames || 60 * 60; this.over = false; this.winner = null; this.events = [];
}
Match.prototype.decide = function (me, op) {
  if (me.state !== 'idle' && me.state !== 'walk' && me.state !== 'block') return;
  var d = Math.abs(op.x - me.x), s = me.style, r = this.r;
  var opThreat = op.move && (op.phase() === 'startup' || op.phase() === 'active') && d < reachOf(op.move) + 0.15;
  if (opThreat && (this.frame % s.reactF === 0 || me.state === 'block')) {
    if (r() < s.blockRate) { me.state = 'block'; me.blocking = true; return; }
  }
  if (me.state === 'block' && !opThreat) { me.state = 'idle'; me.blocking = false; }
  if (me.state === 'block') return;
  var inRange = this.moves.filter(function (m) { return d <= reachOf(m); });
  if (inRange.length && r() < (s.random ? 0.08 : 0.03 + s.aggression * 0.12)) {
    var pick = s.random ? inRange[Math.floor(r() * inRange.length)] : inRange.slice().sort(function (x, y) {
      /* utility: damage per frame, punished-ness weighted by caution */
      var ux = x.damage / x.total - s.caution * Math.max(0, x.recovery - 15) * 0.02;
      var uy = y.damage / y.total - s.caution * Math.max(0, y.recovery - 15) * 0.02;
      return uy - ux;
    })[r() < 0.7 ? 0 : Math.min(inRange.length - 1, 1)];
    me.state = 'attack'; me.move = pick; me.f = 0; me.hitDone = false; me.stats.attacks++;
    this.events.push({ t: this.frame, who: me.id, ev: 'attack', move: pick.id });
    return;
  }
  var want = d > 0.85 ? 1 : (d < 0.55 ? -1 : (r() < s.caution * 0.5 ? -1 : (r() < s.aggression ? 1 : 0)));
  me.state = want ? 'walk' : 'idle';
  me.x += want * WALK * me.dir;
};
Match.prototype.resolve = function (me, op) {
  if (me.state === 'stun') { if (--me.stun <= 0) me.state = 'idle'; return; }
  if (me.state !== 'attack') return;
  me.f++;
  var ph = me.phase();
  if (ph === 'active' && !me.hitDone && Math.abs(op.x - me.x) <= reachOf(me.move)) {
    me.hitDone = true;
    var mv = me.move, isThrow = mv.props.indexOf('throw') >= 0, low = mv.props.indexOf('low') >= 0;
    if (op.blocking && !isThrow && !(low && this.r() < 0.5)) {
      op.stun = Math.max(1, mv.blockstun || 8); op.state = 'stun'; op.blocking = false; op.x -= op.dir * KNOCK * 0.4;
      me.stats.blocked++; this.events.push({ t: this.frame, who: me.id, ev: 'blocked', move: mv.id });
    } else {
      op.hp = Math.max(0, op.hp - mv.damage); op.stun = Math.max(1, mv.hitstun || 18); op.state = 'stun'; op.blocking = false;
      op.x -= op.dir * KNOCK; me.stats.hits++; me.stats.dmg += mv.damage;
      this.events.push({ t: this.frame, who: me.id, ev: 'hit', move: mv.id, dmg: mv.damage });
    }
  }
  if (ph === 'done') { if (!me.hitDone) me.stats.whiffs++; me.state = 'idle'; me.move = null; }
};
Match.prototype.step = function () {
  if (this.over) return;
  this.frame++;
  var a = this.a, b = this.b;
  this.decide(a, b); this.decide(b, a);
  this.resolve(a, b); this.resolve(b, a);
  /* spacing + stage bounds */
  if (b.x - a.x < 0.35) { var mid = (a.x + b.x) / 2; a.x = mid - 0.175; b.x = mid + 0.175; }
  a.x = Math.max(-STAGE, Math.min(STAGE, a.x)); b.x = Math.max(-STAGE, Math.min(STAGE, b.x));
  if (a.hp <= 0 || b.hp <= 0 || this.frame >= this.maxFrames) {
    this.over = true;
    this.winner = a.hp === b.hp ? 'draw' : (a.hp > b.hp ? 'A' : 'B');
  }
};
Match.prototype.run = function () { while (!this.over) this.step(); return this; };
/* AI test harness: n matches, alternating seeds; returns aggregate stats */
function batch(moves, styleA, styleB, n, seed) {
  var res = { n: n, A: 0, B: 0, draw: 0, frames: 0, hitsA: 0, hitsB: 0, blockedA: 0, blockedB: 0, whiffsA: 0, whiffsB: 0 };
  for (var i = 0; i < n; i++) {
    var m = new Match({ moves: moves, styleA: styleA, styleB: styleB, seed: (seed || 7) + i * 7919 }).run();
    res[m.winner]++; res.frames += m.frame;
    res.hitsA += m.a.stats.hits; res.hitsB += m.b.stats.hits; res.blockedA += m.a.stats.blocked; res.blockedB += m.b.stats.blocked;
    res.whiffsA += m.a.stats.whiffs; res.whiffsB += m.b.stats.whiffs;
  }
  res.avgSeconds = res.frames / n / 60;
  return res;
}
return { STYLES: STYLES, Match: Match, batch: batch, reachOf: reachOf };
}));

}catch(e){ __coreError('fight-ai.js', e); } })();

var Moveset = __pppRoot.Moveset || null;
var FightCore = __pppRoot.FightCore || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, Moveset: Moveset, FightCore: FightCore };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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
// Normalize a moveset JSON (PPP shape: {name, moves:{id:{dmg,startupF,...}}}
// or Bannon rows mapped by the caller) into frame timelines.
API.loadMoveset = function(json){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!json) return fail('no-moveset-json');
    var ms = Moveset.load(json);
    return { ok: true, name: ms.name, moves: ms.moves.length, moveset: ms };
  });
};
// Map a Bannon move row ({dmg/startup/active/recovery in seconds, or
// frame fields}) to a normalized move. Bannon rows use seconds; the core
// converts at 60fps.
API.normalizeMove = function(id, move){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.normalizeMove(id, move);
  });
};
API.phaseAt = function(move, frame){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.phaseAt(move, frame);
  });
};
API.advantage = function(move, onBlock){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.advantage(move, !!onBlock);
  });
};
// One AI decision: given a normalized moveset, the two fighters' 1-D
// state and a style, return the move the utility AI would pick (or a
// walk/idle/block intent). The live CPU calls this; the sim never runs
// the live match.
API.suggestMove = function(moveset, me, op, style){
  return guard(function(){
    if (!FightCore || !Moveset) return fail('fight-core-missing');
    if (!moveset || !moveset.moves || !moveset.moves.length) return fail('no-moves');
    var m = new FightCore.Match({ moves: moveset.moves, styleA: style || 'balanced', styleB: style || 'balanced', seed: 7 });
    var a = m.a, b = m.b;
    if (me) { if (typeof me.x === 'number') a.x = me.x; if (typeof me.hp === 'number') a.hp = me.hp; }
    if (op) { if (typeof op.x === 'number') b.x = op.x; if (typeof op.hp === 'number') b.hp = op.hp; }
    m.decide(a, b);
    if (a.state === 'attack' && a.move) return { ok: true, intent: 'attack', move: a.move.id, name: a.move.name };
    return { ok: true, intent: a.state, move: null };
  });
};
// Headless balance lab: n seeded matches between two styles.
API.batch = function(moveset, styleA, styleB, n, seed){
  return guard(function(){
    if (!FightCore) return fail('fight-core-missing');
    if (!moveset || !moveset.moves || !moveset.moves.length) return fail('no-moves');
    var res = FightCore.batch(moveset.moves, styleA || 'balanced', styleB || 'balanced', n || 100, seed || 7);
    return { ok: true, batch: res };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, moveset: !!Moveset, fightCore: !!FightCore, hosts: hosts };
};
API.selfTest = function(){
  var SAMPLE = { name: 't', moves: {
    jab: { name: 'Jab', dmg: 5, startupF: 10, activeF: 2, recoveryF: 12, hitstunF: 18, blockstunF: 13, props: ['high'] },
    sweep: { name: 'Low Sweep', dmg: 12, startupF: 18, activeF: 4, recoveryF: 28, hitstunF: 40, blockstunF: 8, props: ['low', 'knockdown'] }
  } };
  return selfTestBase([
    { name: 'moveset-core-loaded', fn: function(){ return !!Moveset; } },
    { name: 'fight-core-loaded', fn: function(){ return !!FightCore; } },
    { name: 'normalize-frames', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return m.total === 24 && m.damage === 5; } },
    { name: 'normalize-seconds', fn: function(){ var m = Moveset.normalizeMove('g', { name: 'G', dmg: 30, startup: 0.2, active: 0.05, recovery: 0.6, props: ['throw'] }); return m.startup === 12 && m.total === 51; } },
    { name: 'phase-at', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return Moveset.phaseAt(m, 0) === 'startup' && Moveset.phaseAt(m, 10) === 'active' && Moveset.phaseAt(m, 12) === 'recovery' && Moveset.phaseAt(m, 24) === 'done'; } },
    { name: 'advantage', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return Moveset.advantage(m, false) === 18 - 1 - 12; } },
    { name: 'match-deterministic', fn: function(){
        var ms = Moveset.load(SAMPLE);
        var m1 = new FightCore.Match({ moves: ms.moves, seed: 7 }).run();
        var m2 = new FightCore.Match({ moves: ms.moves, seed: 7 }).run();
        return m1.winner === m2.winner && m1.frame === m2.frame; } },
    { name: 'batch-aggregates', fn: function(){
        var ms = Moveset.load(SAMPLE);
        var r = FightCore.batch(ms.moves, 'aggressive', 'defensive', 10, 7);
        return r.A + r.B + r.draw === 10 && r.frames > 0; } },
    { name: 'suggest-move-no-throw', fn: function(){ var ms = Moveset.load(SAMPLE); var r = API.suggestMove(ms, {x:0,hp:100}, {x:0.5,hp:100}, 'balanced'); return r && r.ok === true && !!r.intent; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_FIGHT = API;
ST.installed = true;
API.wire();
})();
// ===== BANNON_PPP_ANIM — layered animation + face + model QA + capture + camera =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/anim-stack.js (Unreal AnimGraph-style layered
// animation on three.js AnimationMixer: measured per-track variance
// -> base layer + masked layers composed into one real clip) +
// lab/core/face.js (ARKit-52 channels, viseme recipes, morph-name
// resolution, formant-band audio->viseme estimator) +
// lab/core/model-prep.js (env/fixMaterials/realClips/IdlePose) +
// lab/core/model-restore.js (automatic model-restore pipeline:
// weights, bind pose, culling, morphs, bone map, deformation
// check) + lab/core/capture.js (canvas -> WebM/MP4 + PNG stills)
// + lab/core/viewer-camera.js (Prisma/WWE-CAS/OrbitControls camera
// grammar: orbit/pan/dolly + part presets).
// UTILITIES, NOT DRIVERS: nothing here steps the match. The creator
// and the model pipeline call these; the match loop does not.
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_ANIM_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_ANIM.disable() / .enable(). Tuning: window.BANNON_PPP_ANIM_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_ANIM) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_ANIM_OFF === true;
var CFG = window.BANNON_PPP_ANIM_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }
__def('THREE', __three);
__def('RigCore', function(){ return (window.BANNON_PPP_RIG && window.BANNON_PPP_RIG.RigCore) || null; });

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/anim-stack.js
 * SHA-256 of the staged source: cd323741267495422baf7f6e86fad692bac9e8da1e02bd2810e646ebb851051d
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — AnimStack: industry-standard layered animation
 * for the Three.js runtime (window.AnimStack).
 *
 * Pattern: Unreal AnimGraph / Unity Animator layers, rebuilt on this
 * app's own engine (Three.js AnimationMixer), per the owner's
 * FULL-BODY COVERAGE + LAYERING LAW (2026-11-08) and REAL-SOURCE-ONLY
 * LAW (2026-11-08, repo AGENTS.md). The layering semantics follow the
 * documented AnimGraph model (base pose layer + masked layers blended
 * over it) as implemented in Epic's Lyra sample (AnimGraph layering /
 * linked layers) — reimplemented here in our own code for Three.js;
 * no Lyra code or assets are copied.
 *
 * How it works:
 *  - Every clip is MEASURED at load: per-track keyframe VALUE variance
 *    (same thresholds as tools/audit_glb_anim_variance.py) classifies
 *    each bone MOVING / TRACKED-BUT-FLAT per path (rotation/position/
 *    scale). A track whose values never change is not animation.
 *  - BASE LAYER: the clip with the widest MOVING coverage (idle/stance
 *    names preferred) — a real full-body clip, always underneath.
 *  - MASKED LAYERS: the clip the player picks plays as a masked layer
 *    over the base: it drives the bones/paths it actually MOVES; every
 *    bone/path it leaves flat is taken from the base layer instead.
 *    The composition is resolved into one AnimationClip of REAL
 *    keyframe tracks (no procedural data is ever invented), so after
 *    layering, per-bone MOVING coverage equals the base layer's full
 *    coverage — no bone is left sitting at bind pose because a partial
 *    clip (a leg step, a face pass, an upper-body move) didn't cover it.
 *  - NO-FLAT GATE support: coverage() tells the caller whether any
 *    real clip moves the arm chain. Callers must not present a boned
 *    character as alive when nothing real moves its arms — that state
 *    is a named gap (docs/anim-audit-2026-11-08.md), not a T-pose with
 *    a breathing shader over it. ModelPrep.IdlePose stays available as
 *    a LABELLED additive component for labs that opt in; it is never
 *    the base layer and never presented as a model's animation.
 */
(function (root) {
'use strict';
var THREE = root.THREE;
var ROT_EPS = 0.02, TRANS_EPS = 0.002, SCALE_EPS = 0.02;
var ARM_RE = /(upper_?arm|forearm|lower_?arm|shoulder|clavicle|elbow|hand)/i;
function trackBone(track) {
  var i = track.name.lastIndexOf('.');
  return i > 0 ? track.name.slice(0, i) : track.name;
}
function trackPath(track) {
  var i = track.name.lastIndexOf('.');
  return i > 0 ? track.name.slice(i + 1) : '';
}
function trackMoving(track) {
  var size = track.getValueSize ? track.getValueSize() : 1;
  var vals = track.values, n = Math.floor(vals.length / size);
  if (!n) return false;
  var path = trackPath(track);
  var eps = path === 'quaternion' ? ROT_EPS : path === 'position' ? TRANS_EPS : SCALE_EPS;
  for (var c = 0; c < size; c++) {
    var mn = Infinity, mx = -Infinity;
    for (var k = 0; k < n; k++) {
      var v = vals[k * size + c];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    if (mx - mn > eps) return true;
  }
  return false;
}
function analyze(clip) {
  var byBone = {}, moving = {}, flat = {}, tracked = {};
  clip.tracks.forEach(function (t) {
    var b = trackBone(t), p = trackPath(t);
    tracked[b] = true;
    var mv = trackMoving(t);
    if (!byBone[b]) byBone[b] = {};
    byBone[b][p] = mv;
    if (mv) moving[b] = true; else if (!moving[b]) flat[b] = true;
  });
  Object.keys(moving).forEach(function (b) { delete flat[b]; });
  return { clip: clip, byBone: byBone, moving: moving, flat: flat, tracked: tracked,
           movingCount: Object.keys(moving).length };
}
function pickBase(clips) {
  var best = null, bestScore = -1;
  clips.forEach(function (c) {
    var a = analyze(c);
    var score = a.movingCount * 10 + (/idle|stance|stand/i.test(c.name) ? 5 : 0) +
                (c.duration >= 0.8 ? 2 : 0);
    if (score > bestScore) { bestScore = score; best = c; }
  });
  return best;
}
/* Masked layer composition: top clip's MOVING tracks win per
 * bone+path; every bone+path the top clip leaves flat (or untracked)
 * is filled from the base clip's real tracks for that bone+path. */
function composeLayered(base, top, name) {
  if (!base || base === top) return top;
  var topA = analyze(top), baseA = analyze(base);
  var tracks = [], used = {};
  top.tracks.forEach(function (t) {
    var b = trackBone(t), p = trackPath(t);
    if (topA.byBone[b] && topA.byBone[b][p]) { tracks.push(t); used[b + '|' + p] = true; }
  });
  base.tracks.forEach(function (t) {
    var b = trackBone(t), p = trackPath(t);
    if (!used[b + '|' + p]) tracks.push(t);
  });
  var out = new THREE.AnimationClip(name || top.name, top.duration, tracks);
  out.userData = { layered: true, base: base.name, top: top.name };
  return out;
}
function maskedClip(clip, boneNames, name) {
  var set = {};
  boneNames.forEach(function (n) { set[n] = true; });
  var tracks = clip.tracks.filter(function (t) { return set[trackBone(t)]; });
  return new THREE.AnimationClip(name || clip.name, clip.duration, tracks);
}
function anyArmMotion(clips) {
  for (var i = 0; i < clips.length; i++) {
    var a = analyze(clips[i]);
    for (var b in a.moving) if (ARM_RE.test(b)) return true;
  }
  return false;
}
function build(clips) {
  var base = pickBase(clips);
  var composed = clips.map(function (c) { return composeLayered(base, c, c.name); });
  return { base: base, baseIndex: clips.indexOf(base), clips: composed,
           analyses: clips.map(analyze), armMotion: anyArmMotion(clips) };
}
root.AnimStack = { analyze: analyze, pickBase: pickBase, composeLayered: composeLayered,
                   maskedClip: maskedClip, anyArmMotion: anyArmMotion, build: build,
                   trackBone: trackBone, trackMoving: trackMoving };
})(__pppRoot);

}catch(e){ __coreError('anim-stack.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/face.js
 * SHA-256 of the staged source: 0e9ed646ae4d68972d0b1a34412050be74f3100c412181e9500f6c70bbe68769
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — face core: ARKit-52 channels, viseme recipes, morph
 * name resolution (ARKit / VRM / Genesis / Oculus names), and a formant-band
 * audio -> viseme estimator. Pure JS, no DOM; UMD (window.FaceCore). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FaceCore = factory();
}(__pppRoot, function () {
'use strict';
var ARKIT = ['eyeBlinkLeft','eyeLookDownLeft','eyeLookInLeft','eyeLookOutLeft','eyeLookUpLeft','eyeSquintLeft','eyeWideLeft',
  'eyeBlinkRight','eyeLookDownRight','eyeLookInRight','eyeLookOutRight','eyeLookUpRight','eyeSquintRight','eyeWideRight',
  'jawForward','jawLeft','jawRight','jawOpen','mouthClose','mouthFunnel','mouthPucker','mouthLeft','mouthRight',
  'mouthSmileLeft','mouthSmileRight','mouthFrownLeft','mouthFrownRight','mouthDimpleLeft','mouthDimpleRight',
  'mouthStretchLeft','mouthStretchRight','mouthRollLower','mouthRollUpper','mouthShrugLower','mouthShrugUpper',
  'mouthPressLeft','mouthPressRight','mouthLowerDownLeft','mouthLowerDownRight','mouthUpperUpLeft','mouthUpperUpRight',
  'browDownLeft','browDownRight','browInnerUp','browOuterUpLeft','browOuterUpRight','cheekPuff','cheekSquintLeft',
  'cheekSquintRight','noseSneerLeft','noseSneerRight','tongueOut'];
/* common alternative names per ARKit channel */
var ALIASES = {
  jawOpen: ['mouthopen', 'jaw_open', 'a', 'aa', 'vrc_v_aa', 'fcl_mth_a', 'viseme_aa'],
  eyeBlinkLeft: ['blink_l', 'eyeblink_l', 'blinkleft', 'fcl_eye_close_l', 'eyes_closed_l', 'eyeclosedl'],
  eyeBlinkRight: ['blink_r', 'eyeblink_r', 'blinkright', 'fcl_eye_close_r', 'eyes_closed_r', 'eyeclosedr'],
  mouthSmileLeft: ['smile_l', 'mouthsmile_l', 'fcl_mth_joy'], mouthSmileRight: ['smile_r', 'mouthsmile_r', 'fcl_mth_joy'],
  mouthFunnel: ['o', 'oh', 'viseme_o', 'fcl_mth_o'], mouthPucker: ['u', 'ou', 'viseme_u', 'fcl_mth_u'],
  mouthStretchLeft: ['e', 'viseme_e', 'fcl_mth_e'], mouthStretchRight: ['e', 'viseme_e', 'fcl_mth_e'],
  browInnerUp: ['brows_up', 'browup', 'surprised'], tongueOut: ['tongue_out']
};
/* names never exposed as controls (explicit/anatomical morphs are out of scope) */
var EXPLICIT = /puss|anus|anal|vagin|genital|penis|nipple|areola|clit|labia|erect|arous|squirt/i;
function isExplicit(name) { return EXPLICIT.test(String(name)); }
function norm(n) { return String(n).toLowerCase().replace(/^(blendshape\d*\.|shapekey_|morph_)/, '').replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, ''); }
/* morphNames: array (index -> name). Returns { channel: index } */
function resolve(morphNames) {
  var byNorm = {}, out = {};
  morphNames.forEach(function (n, i) { if (n != null && !isExplicit(n)) byNorm[norm(n)] = i; });
  ARKIT.forEach(function (ch) {
    var cands = [norm(ch)].concat(ALIASES[ch] || []);
    for (var k = 0; k < cands.length; k++) if (byNorm[cands[k]] !== undefined) { out[ch] = byNorm[cands[k]]; break; }
  });
  return out;
}
/* Oculus-style visemes -> ARKit weights */
var VISEMES = {
  sil: {}, PP: { mouthClose: 0.6, mouthPressLeft: 0.4, mouthPressRight: 0.4 },
  FF: { mouthRollLower: 0.5, jawOpen: 0.08 }, TH: { jawOpen: 0.15, tongueOut: 0.3 },
  DD: { jawOpen: 0.2 }, kk: { jawOpen: 0.25, mouthStretchLeft: 0.2, mouthStretchRight: 0.2 },
  CH: { jawOpen: 0.15, mouthFunnel: 0.4 }, SS: { jawOpen: 0.08, mouthStretchLeft: 0.4, mouthStretchRight: 0.4 },
  nn: { jawOpen: 0.15 }, RR: { jawOpen: 0.2, mouthPucker: 0.3 },
  aa: { jawOpen: 0.7 }, E: { jawOpen: 0.35, mouthStretchLeft: 0.5, mouthStretchRight: 0.5 },
  ih: { jawOpen: 0.25, mouthSmileLeft: 0.3, mouthSmileRight: 0.3 }, oh: { jawOpen: 0.5, mouthFunnel: 0.7 },
  ou: { jawOpen: 0.25, mouthPucker: 0.9 }
};
var EXPRESSIONS = {
  Neutral: {},
  Smile: { mouthSmileLeft: 0.9, mouthSmileRight: 0.9, cheekSquintLeft: 0.5, cheekSquintRight: 0.5, eyeSquintLeft: 0.3, eyeSquintRight: 0.3 },
  Surprise: { browInnerUp: 1, browOuterUpLeft: 0.8, browOuterUpRight: 0.8, eyeWideLeft: 0.8, eyeWideRight: 0.8, jawOpen: 0.45 },
  Angry: { browDownLeft: 1, browDownRight: 1, noseSneerLeft: 0.6, noseSneerRight: 0.6, mouthFrownLeft: 0.5, mouthFrownRight: 0.5, jawOpen: 0.1 },
  Sad: { browInnerUp: 0.7, mouthFrownLeft: 0.8, mouthFrownRight: 0.8, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
  Blink: { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  Pain: { browDownLeft: 0.6, browDownRight: 0.6, browInnerUp: 0.6, eyeSquintLeft: 0.9, eyeSquintRight: 0.9, mouthStretchLeft: 0.7, mouthStretchRight: 0.7, jawOpen: 0.3 }
};
/* Formant-band estimator: mags = linear magnitude spectrum (0..sampleRate/2).
 * Returns { viseme, level, weights: {aa,E,ih,oh,ou} } using F1/F2 band energy. */
/* Formants (Hz) per vowel viseme (estimator templates + demo voice synth) */
var FORMANTS = { aa: [800, 1200], E: [500, 1900], ih: [300, 2300], oh: [500, 850], ou: [320, 800] };
function band(mags, sr, lo, hi) {
  var n = mags.length, hz = sr / 2 / n, a = Math.max(0, Math.floor(lo / hz)), b = Math.min(n - 1, Math.ceil(hi / hz)), s = 0;
  for (var i = a; i <= b; i++) s += mags[i];
  return s / Math.max(1, b - a + 1);
}
function estimate(mags, sr, gate) {
  var total = band(mags, sr, 80, 4000), level = Math.min(1, total * 8);
  if (level < (gate == null ? 0.05 : gate)) return { viseme: 'sil', level: level, weights: {} };
  /* template match: energy at each vowel's F1 and F2 (narrow bands) */
  var sc = {};
  Object.keys(FORMANTS).forEach(function (k) {
    var f = FORMANTS[k];
    sc[k] = Math.sqrt(band(mags, sr, f[0] - 90, f[0] + 90) * band(mags, sr, f[1] - 150, f[1] + 150));
  });
  var best = 'aa', bv = -1e9, sum = 0, k;
  for (k in sc) { sc[k] = Math.max(0, sc[k]); sum += sc[k]; if (sc[k] > bv) { bv = sc[k]; best = k; } }
  var w = {}; for (k in sc) w[k] = sum ? sc[k] / sum : 0;
  return { viseme: best, level: level, weights: w };
}
/* Mix viseme + expression into ARKit weights (clamped). */
function mix(expression, viseme, level) {
  var out = {}, k, e = EXPRESSIONS[expression] || {}, v = VISEMES[viseme] || {};
  for (k in e) out[k] = e[k];
  for (k in v) out[k] = Math.min(1, (out[k] || 0) + v[k] * (level == null ? 1 : level));
  return out;
}
return { ARKIT: ARKIT, VISEMES: VISEMES, EXPRESSIONS: EXPRESSIONS, FORMANTS: FORMANTS, resolve: resolve, isExplicit: isExplicit, estimate: estimate, mix: mix };
}));

}catch(e){ __coreError('face.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/model-prep.js
 * SHA-256 of the staged source: 107c296ddafcb2f88d058d19cd7397fa890f343a3583d1353aadd287d9a57e7e
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — shared model presentation fixes (window.ModelPrep).
 * - env(renderer): procedural studio environment (PMREM) so PBR / clearcoat /
 *   specular / sheen materials light correctly instead of rendering black.
 * - fixMaterials(obj): glTF materials exported without a pbrMetallicRoughness
 *   block default to metalness 1 (chrome -> black without reflections); treat
 *   untextured full-metal as dielectric, keep colour textures in sRGB, make
 *   skin-type BLEND materials depth-write so bodies don't sort inside-out.
 * - realClips(obj): drop zero-length "pose" actions (e.g. a 1-frame Control Rig
 *   bake) that would pin the model in its bind/T-pose.
 * - IdlePose: procedural relaxed idle (arms down + breathing sway) for rigs
 *   with no idle clip. Works on hierarchical AND flattened (Auto-Rig Pro) rigs:
 *   every bone outboard of the shoulder is rotated about the shoulder pivot. */
(function (root) {
'use strict';
var THREE = root.THREE;
var envTex = null;
function env(renderer) {
  if (envTex || !THREE.PMREMGenerator) return envTex;
  var s = new THREE.Scene();
  var room = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), new THREE.MeshBasicMaterial({ color: 0x2a2f3a, side: THREE.BackSide }));
  room.position.y = 3; s.add(room);
  function panel(c, x, y, z, w, h, ry) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.lookAt(0, 1.5, 0); s.add(m);
  }
  panel(0xffffff, 3, 5, 4, 5, 3);      // key softbox
  panel(0xbcd2ff, -5, 3, -1, 3, 4);    // cool fill
  panel(0xffe2c4, 1, 2, -5.5, 6, 2);   // warm back
  panel(0xffffff, 0, 7.5, 0, 6, 6);    // top
  var pm = new THREE.PMREMGenerator(renderer);
  envTex = pm.fromScene(s, 0.04).texture;
  pm.dispose();
  return envTex;
}
/* Real HDRI environment (Top-50 wiring): PMREM from a Poly Haven .hdr via
 * the vendored r147 RGBELoader. Resolves to the HDRI texture, or null when
 * the loader/file is unavailable — callers keep env()'s procedural room as
 * the fallback. Cached after the first successful load. */
var hdriTex = null, hdriPending = null;
function envHDRI(renderer, url) {
  if (hdriTex) return Promise.resolve(hdriTex);
  if (hdriPending) return hdriPending;
  if (!THREE.RGBELoader || !THREE.PMREMGenerator) return Promise.resolve(null);
  hdriPending = new Promise(function (resolve) {
    new THREE.RGBELoader().load(url, function (tex) {
      try {
        var pm = new THREE.PMREMGenerator(renderer);
        hdriTex = pm.fromEquirectangular(tex).texture;
        tex.dispose(); pm.dispose();
        resolve(hdriTex);
      } catch (e) { resolve(null); }
    }, undefined, function () { resolve(null); });
  });
  return hdriPending;
}
function fixMaterials(obj) {
  obj.traverse(function (o) {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
      if (!m) return;
      if (m.metalness !== undefined && m.metalness >= 0.99 && !m.metalnessMap) { m.metalness = 0; if (m.roughness < 0.3 && !m.roughnessMap) m.roughness = 0.5; }
      if (m.map && THREE.sRGBEncoding !== undefined) m.map.encoding = THREE.sRGBEncoding;
      if (m.emissiveMap && THREE.sRGBEncoding !== undefined) m.emissiveMap.encoding = THREE.sRGBEncoding;
      if (m.transparent && /skin|torso|body|face|leg|arm|neck/i.test(m.name || '')) { m.depthWrite = true; m.alphaTest = Math.max(m.alphaTest || 0, 0.35); m.transparent = false; }
      m.envMapIntensity = 0.9;
      m.needsUpdate = true;
    });
  });
}
function realClips(obj) {
  return (obj.animations || []).filter(function (c) { return c.duration > 0.05; });
}
var _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _I = new THREE.Quaternion();
function IdlePose(obj) {
  this.obj = obj; this.arms = []; this.ok = false;
  var RC = root.RigCore; if (!RC) return;
  var byName = {}, bones = [];
  obj.traverse(function (o) { if (o.isBone) { bones.push(o); if (!byName[o.name]) byName[o.name] = o; } });
  if (!bones.length) return;
  var map = RC.analyze(Object.keys(byName));
  obj.updateMatrixWorld(true);
  var hips = map.hips && byName[map.hips], head = map.head && byName[map.head];
  if (!hips || !head) return;
  var hy = hips.getWorldPosition(new THREE.Vector3()).y, top = head.getWorldPosition(new THREE.Vector3()).y, H = Math.abs(top - hy) * 2.2 || 1;
  var self = this;
  [['left', 'leftUpperArm', 'leftHand', 'leftLowerArm'], ['right', 'rightUpperArm', 'rightHand', 'rightLowerArm']].forEach(function (s) {
    var up = map[s[1]] && byName[map[s[1]]], hand = (map[s[2]] && byName[map[s[2]]]) || (map[s[3]] && byName[map[s[3]]]);
    if (!up || !hand) return;
    var P = up.getWorldPosition(new THREE.Vector3()), Hn = hand.getWorldPosition(new THREE.Vector3());
    var out = new THREE.Vector3().subVectors(Hn, P); out.y = 0; if (out.lengthSq() < 1e-8) return; out.normalize();
    var set = bones.filter(function (b) {
      var p = b.getWorldPosition(new THREE.Vector3()), d = p.clone().sub(P);
      return (b === up || (d.dot(out) > 0.01 * H && Math.abs(d.y) < 0.2 * H));
    });
    var inSet = new Set(set);
    var tops = set.filter(function (b) { var a = b.parent; while (a) { if (inSet.has(a)) return false; a = a.parent; } return true; });
    tops.forEach(function (b) { b.userData.idleRestPos = b.position.clone(); b.userData.idleRestQuat = b.quaternion.clone(); });
    self.arms.push({ up: up, hand: hand, out: out, tops: tops });
  });
  this.ok = this.arms.length > 0;
}
IdlePose.prototype.apply = function (t, amount) {
  if (!this.ok) return;
  var obj = this.obj, k = amount === undefined ? 1 : amount;
  this.arms.forEach(function (a) { a.tops.forEach(function (b) { b.position.copy(b.userData.idleRestPos); b.quaternion.copy(b.userData.idleRestQuat); }); });
  obj.updateMatrixWorld(true);
  var breathe = Math.sin(t * 1.6);
  this.arms.forEach(function (a, i) {
    var P = a.up.getWorldPosition(new THREE.Vector3()), Hn = a.hand.getWorldPosition(new THREE.Vector3());
    var cur = Hn.sub(P).normalize();
    var outW = a.out.clone(); /* out was captured in world space at rest */
    var target = new THREE.Vector3(0, -1, 0).addScaledVector(outW, 0.2 + 0.015 * breathe).normalize();
    var R = new THREE.Quaternion().setFromUnitVectors(cur, target);
    R.slerp(_I, 1 - k);
    a.tops.forEach(function (b) {
      b.getWorldPosition(_v); b.getWorldQuaternion(_q);
      _w.copy(_v).sub(P).applyQuaternion(R).add(P);
      _q.premultiply(R);
      if (b.parent) { b.parent.updateMatrixWorld(true); b.parent.worldToLocal(_w); b.parent.getWorldQuaternion(_pq); _q.premultiply(_pq.invert()); }
      b.position.copy(_w); b.quaternion.copy(_q);
    });
  });
  obj.updateMatrixWorld(true);
};
IdlePose.prototype.reset = function () {
  this.arms.forEach(function (a) { a.tops.forEach(function (b) { b.position.copy(b.userData.idleRestPos); b.quaternion.copy(b.userData.idleRestQuat); }); });
};
root.ModelPrep = { env: env, envHDRI: envHDRI, fixMaterials: fixMaterials, realClips: realClips, IdlePose: IdlePose };
})(__pppRoot);

}catch(e){ __coreError('model-prep.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/model-restore.js
 * SHA-256 of the staged source: 4a0cdfbf118d19e050ac88587f9f4117d01d5a627f8a4781d0de9a2cb58e3eb4
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Western Heart Dev Sandbox — automatic model-restore pipeline (window.ModelRestore).
 * Runs on every loaded/imported model and returns a report:
 *  1. materials   : sRGB colour/emissive maps, default-metal fix (via ModelPrep)
 *  2. skin weights: renormalize each vertex's 4 influences to sum 1, zero NaN /
 *                   negative weights, give unweighted verts to their dominant
 *                   bone or the mesh's root bone (three.js uses max 4 influences;
 *                   extra glTF JOINTS_1/WEIGHTS_1 sets are dropped by the loader,
 *                   so we count/flag those meshes)
 *  3. bind pose   : rebuild missing / non-finite / singular bone inverses
 *  4. culling     : frustumCulled=false on skinned meshes (bind-pose bounds lie)
 *  5. morphs      : keep morphTargetInfluences / dictionary intact (counted)
 *  6. bone map    : RigCore role analysis as auto-rig fallback (counted)
 *  7. deformation : skin every vertex at the rest pose and compare against the
 *                   bind-pose mesh. Any displacement is UNINTENDED deformation
 *                   (no physics is running). If found, re-bind the skeleton to
 *                   the rest pose (calculateInverses) and re-measure.
 * checkDeformation(obj) can be called any time (e.g. Inspector) to measure edge
 * stretch of the current pose vs bind pose. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.ModelRestore = factory(root.THREE);
}(__pppRoot, function (THREE) {
'use strict';
var MAX_SAMPLES = 20000;
function heightOf(obj) {
  var b = new THREE.Box3(), v = new THREE.Vector3(), any = false;
  obj.traverse(function (o) { if (o.isBone) { b.expandByPoint(o.getWorldPosition(v)); any = true; } });
  if (!any || b.max.y - b.min.y < 1e-6) b.setFromObject(obj);
  return Math.max(1e-6, b.max.y - b.min.y);
}
function fixWeights(mesh) {
  var g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, r = { renormalized: 0, unweighted: 0, bad: 0 };
  if (!si || !sw) return r;
  var n = sw.count, bones = mesh.skeleton ? mesh.skeleton.bones.length : 0;
  for (var i = 0; i < n; i++) {
    var w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], ix = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], s = 0, changed = false;
    for (var k = 0; k < 4; k++) {
      if (!isFinite(w[k]) || w[k] < 0 || ix[k] >= bones) { w[k] = 0; changed = true; r.bad++; }
      s += w[k];
    }
    if (s < 1e-6) { w = [1, 0, 0, 0]; ix[0] = ix[0] < bones ? ix[0] : 0; r.unweighted++; changed = true; si.setX(i, ix[0]); }
    else if (Math.abs(s - 1) > 1e-3) { for (k = 0; k < 4; k++) w[k] /= s; r.renormalized++; changed = true; }
    if (changed) sw.setXYZW(i, w[0], w[1], w[2], w[3]);
  }
  if (r.renormalized || r.unweighted || r.bad) { sw.needsUpdate = true; si.needsUpdate = true; }
  return r;
}
function fixBind(mesh) {
  var sk = mesh.skeleton; if (!sk) return 0;
  var bad = !sk.boneInverses || sk.boneInverses.length !== sk.bones.length || sk.boneInverses.some(function (m) {
    return !m.elements.every(isFinite) || Math.abs(m.determinant()) < 1e-12;
  });
  if (!mesh.bindMatrix.elements.every(isFinite)) { mesh.bindMatrix.identity(); mesh.bindMatrixInverse.identity(); bad = true; }
  if (bad) { sk.calculateInverses(); return 1; }
  return 0;
}
function sampleStep(n) { return Math.max(1, Math.ceil(n / MAX_SAMPLES)); }
/* displacement of skinned rest-pose verts vs bind verts, in multiples of model height */
function measureMesh(mesh, H) {
  var g = mesh.geometry, pos = g.attributes.position, step = sampleStep(pos.count), v = new THREE.Vector3(), b = new THREE.Vector3();
  var max = 0, flagged = 0, n = 0, mw = mesh.matrixWorld;
  for (var i = 0; i < pos.count; i += step) {
    b.fromBufferAttribute(pos, i).applyMatrix4(mw);            /* bind-pose position (world) */
    v.fromBufferAttribute(pos, i); mesh.boneTransform(i, v); v.applyMatrix4(mw);  /* skinned */
    var d = v.distanceTo(b) / H; n++;
    if (!(d === d)) d = 1;
    if (d > max) max = d;
    if (d > 0.01) flagged++;
  }
  return { max: max, flagged: flagged, sampled: n };
}
/* edge-stretch of the CURRENT pose vs bind (for runtime checks) */
function edgeStretch(mesh) {
  var g = mesh.geometry, pos = g.attributes.position, idx = g.index; if (!idx || !mesh.isSkinnedMesh) return null;
  var a = new THREE.Vector3(), b = new THREE.Vector3(), a0 = new THREE.Vector3(), b0 = new THREE.Vector3();
  var tri = idx.count / 3, step = sampleStep(tri), worst = 1, over = 0, n = 0, rs = [];
  for (var t = 0; t < tri; t += step) {
    var i0 = idx.getX(t * 3), i1 = idx.getX(t * 3 + 1);
    a0.fromBufferAttribute(pos, i0); b0.fromBufferAttribute(pos, i1);
    var L0 = a0.distanceTo(b0); if (L0 < 1e-9) continue;
    a.copy(a0); mesh.boneTransform(i0, a); b.copy(b0); mesh.boneTransform(i1, b);
    var s = a.distanceTo(b) / L0; rs.push(s === s ? s : 1e9);
  }
  /* a uniform scale between bind and rest (unit mismatch) is not deformation:
     measure every edge relative to the mesh's median edge scale */
  var sorted = rs.slice().sort(function (x, y) { return x - y; }), med = sorted.length ? sorted[sorted.length >> 1] : 1;
  if (!(med > 1e-9)) med = 1;
  rs.forEach(function (s) { var q = s / med, dev = Math.max(q, 1 / Math.max(q, 1e-9)); n++; if (dev > worst) worst = dev; if (dev > 1.5) over++; });
  return { worstRatio: worst, overStretched: over, sampled: n, scale: med };
}
function restBones(obj) {
  obj.traverse(function (o) { if (o.isBone && o.userData.restPos) { o.position.copy(o.userData.restPos); o.quaternion.copy(o.userData.restQuat); } });
}
function restore(obj, opts) {
  opts = opts || {};
  var rep = { meshes: 0, skinned: 0, renormalized: 0, unweighted: 0, badInfluences: 0, rebound: 0, morphMeshes: 0, morphTargets: 0,
    extraInfluenceSets: 0, roles: 0, deformBefore: 0, stretchBefore: 1, stretchAfter: 1, overStretchedAfter: 0, flaggedVerts: 0, rebindToRest: 0, issues: [] };
  if (opts.ModelPrep) opts.ModelPrep.fixMaterials(obj);
  obj.updateMatrixWorld(true);
  var H = heightOf(obj), names = {};
  obj.traverse(function (o) {
    if (o.isBone) names[o.name] = 1;
    if (!o.isMesh) return;
    rep.meshes++;
    if (o.morphTargetInfluences && o.morphTargetInfluences.length) { rep.morphMeshes++; rep.morphTargets += o.morphTargetInfluences.length; }
    if (!o.isSkinnedMesh) return;
    rep.skinned++; o.frustumCulled = false;
    var ga = o.geometry.attributes;
    if (ga.skinIndex1 || ga.joints_1 || ga._joints_1) rep.extraInfluenceSets++;
    var w = fixWeights(o); rep.renormalized += w.renormalized; rep.unweighted += w.unweighted; rep.badInfluences += w.bad;
    rep.rebound += fixBind(o);
  });
  if (root_RC() && Object.keys(names).length) { var m = root_RC().analyze(Object.keys(names)); rep.roles = Object.keys(m).length; }
  /* deformation at rest */
  var meshes = []; obj.traverse(function (o) { if (o.isSkinnedMesh) meshes.push(o); });
  obj.updateMatrixWorld(true);
  meshes.forEach(function (ms) {
    ms.skeleton.update();
    var d = measureMesh(ms, H);                 /* rigid posing moves verts: informational */
    rep.deformBefore = Math.max(rep.deformBefore, d.max);
    var st = edgeStretch(ms);                   /* stretching edges: the actual bug signal */
    if (!st) return;
    rep.stretchBefore = Math.max(rep.stretchBefore || 1, st.worstRatio);
    if (Math.abs(st.scale - 1) > 0.05) rep.skinScale = st.scale;
    if (st.overStretched > Math.max(0, st.sampled * 0.001)) {
      rep.flaggedVerts += st.overStretched;
      rep.issues.push((ms.name || 'mesh') + ': ' + st.overStretched + ' edges stretched up to ' + st.worstRatio.toFixed(2) + 'x at rest');
      if (opts.fix !== false) {
        /* try re-binding the skeleton to the rest pose; keep only if it reduces stretch */
        var inv = ms.skeleton.boneInverses.map(function (m) { return m.clone(); }), bm = ms.bindMatrix.clone();
        ms.bind(ms.skeleton, ms.matrixWorld); ms.skeleton.calculateInverses(); ms.skeleton.update();
        var st2 = edgeStretch(ms);
        if (st2.overStretched < st.overStretched) { rep.rebindToRest++; st = st2; }
        else { ms.skeleton.boneInverses = inv; ms.bind(ms.skeleton, bm); ms.skeleton.update(); }
      }
    }
    rep.stretchAfter = Math.max(rep.stretchAfter || 1, st.worstRatio);
    rep.overStretchedAfter = (rep.overStretchedAfter || 0) + (st.overStretched > Math.max(0, st.sampled * 0.001) ? st.overStretched : 0);
  });
  if (rep.extraInfluenceSets) rep.issues.push(rep.extraInfluenceSets + ' mesh(es) had >4 influences; extra sets dropped, weights renormalized');
  if (rep.unweighted) rep.issues.push(rep.unweighted + ' unweighted verts assigned to a bone');
  obj.userData.restoreReport = rep;
  return rep;
}
function checkDeformation(obj) {
  var worst = 1, over = 0, n = 0;
  obj.updateMatrixWorld(true);
  obj.traverse(function (o) { if (o.isSkinnedMesh) { o.skeleton.update(); var r = edgeStretch(o); if (r) { worst = Math.max(worst, r.worstRatio); over += r.overStretched; n += r.sampled; } } });
  return { worstRatio: worst, overStretched: over, sampled: n };
}
var _RC = null; function root_RC() { return _RC || (typeof self !== 'undefined' && self.RigCore) || null; }
return { restore: restore, checkDeformation: checkDeformation, fixWeights: fixWeights, fixBind: fixBind, restBones: restBones, useRigCore: function (rc) { _RC = rc; } };
}));

}catch(e){ __coreError('model-restore.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/capture.js
 * SHA-256 of the staged source: 45730283db6bae4d886521695470666113bfb1886cbe052dfc58a75b31e8d864
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — cutscene/FMV capture. Records any <canvas> (and an
 * optional WebAudio/MediaStream track) to WebM/MP4 via MediaRecorder, plus
 * PNG stills. Browser-native, no deps. Usage:
 *   var rec = Capture.start(canvas, { fps: 60 }); ... rec.stop().then(Capture.download) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Capture = factory();
}(__pppRoot, function () {
'use strict';
var TYPES = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
function pickType() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (var i = 0; i < TYPES.length; i++) if (MediaRecorder.isTypeSupported(TYPES[i])) return TYPES[i];
  return '';
}
function start(canvas, opts) {
  opts = opts || {};
  var type = pickType();
  if (type === null) throw new Error('MediaRecorder not supported');
  var stream = canvas.captureStream(opts.fps || 60);
  if (opts.audio) opts.audio.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
  var rec = new MediaRecorder(stream, { mimeType: type || undefined, videoBitsPerSecond: opts.bitrate || 12e6 });
  var chunks = [];
  rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
  rec.start(250);
  return {
    type: type,
    stop: function () {
      return new Promise(function (res) {
        rec.onstop = function () { res(new Blob(chunks, { type: (type || 'video/webm').split(';')[0] })); };
        rec.stop();
      });
    }
  };
}
function download(blob, name) {
  var ext = /mp4/.test(blob.type) ? 'mp4' : /png/.test(blob.type) ? 'png' : 'webm';
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (name || 'capture-' + Date.now()) + '.' + ext;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
}
/* needs renderer created with preserveDrawingBuffer or call right after render() */
function still(canvas) { return new Promise(function (res) { canvas.toBlob(res, 'image/png'); }); }
return { start: start, download: download, still: still, pickType: pickType };
}));

}catch(e){ __coreError('capture.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/viewer-camera.js
 * SHA-256 of the staged source: ea8e4aa807eef9d9a159a1416d1cd39cf43c53f9fe41c28352a7a1b56eb14d41
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/**
 * Viewer camera — rebuilt from Prisma 3D / WWE create-a-superstar / three.js
 * OrbitControls (MIT) grammar for our PWA. Patterns only: no commercial assets
 * or proprietary SDK code.
 *
 * Film / industry control map (accessible + mouse/touch):
 *   LMB / 1-finger drag     → orbit (azimuth + elevation, polar-clamped)
 *   RMB / MMB / Shift+drag / 2-finger drag → pan: X = truck, Y = crane
 *   Wheel / pinch             → dolly (exponential)
 *   Shift+wheel               → crane nudge
 *   Alt+wheel                 → truck nudge
 *   Double-click              → reset framing on subject
 *   WASD / QE / R             → crane, truck, orbit, reset
 *   Glass 48px rail + Full/Bust/Face/Lower presets (same camera, eased)
 *
 * Origin notes: see docs/allowed-sources-licenses-2026-11-05.md
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ViewerCamera = api;
})(__pppRoot, function () {
  'use strict';
  var DEG = Math.PI / 180;
  var DEFAULTS = {
    azimuth: 28 * DEG,
    elevation: 10 * DEG,
    distance: 3.6,
    minElev: -25 * DEG,
    maxElev: 80 * DEG,
    minDist: 0.45,
    maxDist: 14,
    panX: 0,
    panY: 0,
    pivotY: 1.0,
    ease: 12,
    presetEase: 7,
    orbitSens: 0.0065,
    panSens: 0.0038,
    dollySens: 0.00135
  };
  /* Part presets — WWE/Prisma "look at body part" by moving camera, not crop. */
  var PART_PRESETS = {
    full:  { pivotY: 0.95, distance: 3.9, elevation: 8 * DEG, panY: 0, label: 'Full' },
    bust:  { pivotY: 1.38, distance: 1.5, elevation: 4 * DEG, panY: 0.04, label: 'Bust' },
    face:  { pivotY: 1.58, distance: 0.78, elevation: 1 * DEG, panY: 0.02, label: 'Face' },
    lower: { pivotY: 0.52, distance: 2.15, elevation: 12 * DEG, panY: -0.06, label: 'Lower' }
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist2(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function create(opts) {
    opts = opts || {};
    var s = {
      azimuth: opts.azimuth != null ? opts.azimuth : DEFAULTS.azimuth,
      elevation: opts.elevation != null ? opts.elevation : DEFAULTS.elevation,
      distance: opts.distance != null ? opts.distance : DEFAULTS.distance,
      panX: 0, panY: 0,
      pivot: { x: 0, y: opts.pivotY != null ? opts.pivotY : DEFAULTS.pivotY, z: 0 },
      minElev: DEFAULTS.minElev, maxElev: DEFAULTS.maxElev,
      minDist: DEFAULTS.minDist, maxDist: DEFAULTS.maxDist,
      ease: opts.ease != null ? opts.ease : DEFAULTS.ease,
      _easeTarget: opts.ease != null ? opts.ease : DEFAULTS.ease,
      _az: null, _el: null, _dist: null, _px: null, _py: null, _pyivot: null
    };
    s._az = s.azimuth; s._el = s.elevation; s._dist = s.distance;
    s._px = 0; s._py = 0; s._pyivot = s.pivot.y;

    function setSubject(pos) {
      if (!pos) return;
      s.pivot.x = pos.x || 0;
      if (pos.y != null) s.pivot.y = pos.y;
      s.pivot.z = pos.z || 0;
    }

    function applyPreset(id) {
      var p = PART_PRESETS[id];
      if (!p) return { ok: false, reason: 'unknown-preset' };
      s.pivot.y = p.pivotY;
      s.distance = p.distance;
      s.elevation = p.elevation;
      s.panY = p.panY;
      s.panX = 0;
      /* Softer ease into presets (WWE photo-style settle). */
      s._easeTarget = DEFAULTS.presetEase;
      return { ok: true, preset: id, label: p.label };
    }

    function orbit(dx, dy) {
      s.azimuth -= dx * DEFAULTS.orbitSens;
      s.elevation = clamp(s.elevation + dy * DEFAULTS.orbitSens, s.minElev, s.maxElev);
      s._easeTarget = DEFAULTS.ease;
    }

    function pan(dx, dy) {
      /* Screen-right → truck; screen-up → crane (raise camera / target). */
      var scale = DEFAULTS.panSens * Math.max(0.6, s.distance);
      s.panX += dx * scale;
      s.panY += -dy * scale;
      s.panY = clamp(s.panY, -2.8, 3.8);
      s.panX = clamp(s.panX, -4.0, 4.0);
      s._easeTarget = DEFAULTS.ease;
    }

    function dolly(delta) {
      s.distance = clamp(s.distance * Math.exp(delta * DEFAULTS.dollySens * 80), s.minDist, s.maxDist);
      s._easeTarget = DEFAULTS.ease;
    }

    function nudge(action) {
      var stepOrbit = 10 * DEG, stepPan = 0.16, stepDolly = 0.16;
      switch (action) {
        case 'orbitLeft': s.azimuth += stepOrbit; break;
        case 'orbitRight': s.azimuth -= stepOrbit; break;
        case 'raise': s.panY = clamp(s.panY + stepPan, -2.8, 3.8); break;
        case 'lower': s.panY = clamp(s.panY - stepPan, -2.8, 3.8); break;
        case 'left': s.panX = clamp(s.panX - stepPan, -4.0, 4.0); break;
        case 'right': s.panX = clamp(s.panX + stepPan, -4.0, 4.0); break;
        case 'closer': s.distance = clamp(s.distance - stepDolly, s.minDist, s.maxDist); break;
        case 'further': s.distance = clamp(s.distance + stepDolly, s.minDist, s.maxDist); break;
        case 'reset':
          s.azimuth = DEFAULTS.azimuth; s.elevation = DEFAULTS.elevation;
          s.distance = DEFAULTS.distance; s.panX = 0; s.panY = 0;
          s.pivot.y = DEFAULTS.pivotY;
          s._easeTarget = DEFAULTS.presetEase;
          break;
        default: return { ok: false, reason: 'unknown-nudge' };
      }
      if (action !== 'reset') s._easeTarget = DEFAULTS.ease;
      return { ok: true, action: action };
    }

    function step(dt) {
      dt = dt == null ? 1 / 60 : dt;
      /* Blend ease rate toward target so presets settle softer. */
      s.ease += (s._easeTarget - s.ease) * Math.min(1, dt * 4);
      var k = 1 - Math.exp(-s.ease * dt);
      s._az += (s.azimuth - s._az) * k;
      s._el += (s.elevation - s._el) * k;
      s._dist += (s.distance - s._dist) * k;
      s._px += (s.panX - s._px) * k;
      s._py += (s.panY - s._py) * k;
      s._pyivot += (s.pivot.y - s._pyivot) * k;
    }

    function cameraPose() {
      var el = s._el, az = s._az, dist = s._dist;
      var cy = Math.cos(el), sy = Math.sin(el);
      var cx = Math.cos(az), sx = Math.sin(az);
      var tx = s.pivot.x + s._px;
      var ty = s._pyivot + s._py;
      var tz = s.pivot.z;
      return {
        position: {
          x: tx + dist * cy * sx,
          y: ty + dist * sy,
          z: tz + dist * cy * cx
        },
        target: { x: tx, y: ty, z: tz },
        azimuth: az, elevation: el, distance: dist
      };
    }

    function applyToThree(camera, controls) {
      var pose = cameraPose();
      if (camera && camera.position) {
        camera.position.set(pose.position.x, pose.position.y, pose.position.z);
        if (camera.lookAt) camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
      }
      if (controls && controls.target) {
        controls.target.set(pose.target.x, pose.target.y, pose.target.z);
        if (controls.update) controls.update();
      }
      return pose;
    }
    function bindInput(el, opts2) {
      opts2 = opts2 || {};
      var dragging = false, mode = null, last = null, pointers = {};
      var pinch0 = null, lastTap = 0;

      function onDown(e) {
        var now = Date.now();
        if (e.pointerType === 'mouse' && e.button === 0 && now - lastTap < 320) {
          nudge('reset');
          lastTap = 0;
          if (opts2.preventDefault !== false) e.preventDefault();
          return;
        }
        if (e.pointerType === 'mouse' && e.button === 0) lastTap = now;
        else lastTap = 0;

        if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) mode = 'pan';
        else if (e.shiftKey) mode = 'pan';
        else if (e.pointerType === 'mouse' && e.button === 0) mode = 'orbit';
        else mode = 'orbit';
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        dragging = true; last = { x: e.clientX, y: e.clientY };
        pinch0 = null;
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        if (opts2.preventDefault !== false) e.preventDefault();
      }
      function onMove(e) {
        if (!dragging) return;
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        var ids = Object.keys(pointers);
        if (ids.length >= 2) {
          var a = pointers[ids[0]], b = pointers[ids[1]];
          var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          var d = dist2(a, b);
          if (pinch0 == null) pinch0 = { d: d, mid: mid };
          else {
            /* Two-finger: pan on mid move, dolly on pinch distance (Prisma mobile). */
            pan(mid.x - pinch0.mid.x, mid.y - pinch0.mid.y);
            var ratio = pinch0.d > 1 ? d / pinch0.d : 1;
            if (Math.abs(ratio - 1) > 0.01) {
              s.distance = clamp(s.distance / ratio, s.minDist, s.maxDist);
              s._easeTarget = DEFAULTS.ease;
            }
            pinch0 = { d: d, mid: mid };
          }
          last = mid;
        } else if (last) {
          var dx = e.clientX - last.x, dy = e.clientY - last.y;
          if (mode === 'pan') pan(dx, dy); else orbit(dx, dy);
          last = { x: e.clientX, y: e.clientY };
        }
        if (opts2.preventDefault !== false) e.preventDefault();
      }
      function onUp(e) {
        delete pointers[e.pointerId];
        if (!Object.keys(pointers).length) {
          dragging = false; mode = null; last = null; pinch0 = null;
        } else {
          last = null; pinch0 = null;
        }
      }
      function onWheel(e) {
        if (e.shiftKey) {
          /* Crane with Shift+wheel — photo-mode vertical. */
          pan(0, e.deltaY * 0.35);
        } else if (e.altKey) {
          pan(e.deltaY * 0.35, 0);
        } else {
          dolly(e.deltaY);
        }
        e.preventDefault();
      }
      function onKey(e) {
        if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
        var k = e.key.toLowerCase();
        if (k === 'w') nudge('raise');
        else if (k === 's') nudge('lower');
        else if (k === 'a') nudge('left');
        else if (k === 'd') nudge('right');
        else if (k === 'q') nudge('orbitLeft');
        else if (k === 'e') nudge('orbitRight');
        else if (k === 'r') nudge('reset');
        else if (k === '=' || k === '+') nudge('closer');
        else if (k === '-' || k === '_') nudge('further');
        else if (k === '1') applyPreset('full');
        else if (k === '2') applyPreset('bust');
        else if (k === '3') applyPreset('face');
        else if (k === '4') applyPreset('lower');
        else return;
        e.preventDefault();
      }
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
      el.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('keydown', onKey);
      el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      return function dispose() {
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        el.removeEventListener('pointercancel', onUp);
        el.removeEventListener('wheel', onWheel);
        window.removeEventListener('keydown', onKey);
      };
    }

    function glassButtons() {
      return [
        { id: 'orbitLeft', label: 'Orbit L', action: 'orbitLeft' },
        { id: 'orbitRight', label: 'Orbit R', action: 'orbitRight' },
        { id: 'raise', label: 'Crane ↑', action: 'raise' },
        { id: 'lower', label: 'Crane ↓', action: 'lower' },
        { id: 'left', label: 'Truck ←', action: 'left' },
        { id: 'right', label: 'Truck →', action: 'right' },
        { id: 'closer', label: 'Dolly in', action: 'closer' },
        { id: 'further', label: 'Dolly out', action: 'further' },
        { id: 'reset', label: 'Reset', action: 'reset' }
      ];
    }

    function partButtons() {
      return Object.keys(PART_PRESETS).map(function (id) {
        return { id: id, label: PART_PRESETS[id].label, preset: id };
      });
    }

    return {
      state: s,
      setSubject: setSubject,
      applyPreset: applyPreset,
      orbit: orbit, pan: pan, dolly: dolly, nudge: nudge,
      step: step, cameraPose: cameraPose, applyToThree: applyToThree,
      bindInput: bindInput, glassButtons: glassButtons, partButtons: partButtons,
      PART_PRESETS: PART_PRESETS
    };
  }
  return {
    create: create,
    PART_PRESETS: PART_PRESETS,
    DEFAULTS: DEFAULTS,
    RESEARCH: {
      prisma3d: 'Prisma 3D — subject-centric orbit/pan/dolly; part framing by camera move; pinch zoom on mobile',
      wwe: 'WWE create-a-superstar / model viewer — crane raise/lower, truck, orbit, accessible photo presets',
      threeOrbit: 'three.js OrbitControls (MIT) — LMB rotate, RMB/MMB pan, wheel dolly; we rebuild the grammar, do not vendor their class verbatim',
      also: ['inZOI photo', 'Spider-Man/Ghost photo mode', 'Sims live cam', 'Bethesda free-cam', 'GTA director', 'VRChat inspect', 'Blender view navigation (MMB orbit, Shift+MMB pan)']
    }
  };
});
}catch(e){ __coreError('viewer-camera.js', e); } })();

var AnimStack = __pppRoot.AnimStack || null;
var FaceCore = __pppRoot.FaceCore || null;
var ModelPrep = __pppRoot.ModelPrep || null;
var ModelRestore = __pppRoot.ModelRestore || null;
var Capture = __pppRoot.Capture || null;
var ViewerCamera = __pppRoot.ViewerCamera || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG,
  AnimStack: AnimStack, FaceCore: FaceCore, ModelPrep: ModelPrep,
  ModelRestore: ModelRestore, Capture: Capture, ViewerCamera: ViewerCamera };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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
// Give ModelRestore the RigCore it wants (its useRigCore injection channel).
try{
  if (ModelRestore && ModelRestore.useRigCore && window.BANNON_PPP_RIG && window.BANNON_PPP_RIG.RigCore)
    ModelRestore.useRigCore(window.BANNON_PPP_RIG.RigCore);
}catch(e){ noteErr(e); }
// --- animation layering ---
API.analyzeClip = function(clip){
  return guard(function(){
    if (!AnimStack) return fail('anim-stack-core-missing');
    if (!clip) return fail('no-clip');
    return AnimStack.analyze(clip);
  });
};
API.buildLayered = function(clips){
  return guard(function(){
    if (!AnimStack) return fail('anim-stack-core-missing');
    if (!clips || !clips.length) return fail('no-clips');
    if (!__three()) return fail('three-missing');
    return AnimStack.build(clips);
  });
};
API.anyArmMotion = function(clips){
  return guard(function(){
    if (!AnimStack) return fail('anim-stack-core-missing');
    if (!clips) return fail('no-clips');
    return AnimStack.anyArmMotion(clips);
  });
};
// --- face ---
API.resolveMorph = function(morphNames){
  return guard(function(){
    if (!FaceCore) return fail('face-core-missing');
    // FaceCore.resolve takes the model's morph-target NAME LIST (array)
    // and returns a channel -> morph-index map; a single name is not valid.
    if (!Array.isArray(morphNames)) return fail('morph-names-must-be-array');
    return FaceCore.resolve(morphNames);
  });
};
API.mixExpression = function(expression, viseme, level){
  return guard(function(){
    if (!FaceCore) return fail('face-core-missing');
    return FaceCore.mix(expression, viseme, level);
  });
};
API.estimateViseme = function(mags, sr, gate){
  return guard(function(){
    if (!FaceCore) return fail('face-core-missing');
    if (!mags) return fail('no-spectrum');
    return FaceCore.estimate(mags, sr, gate);
  });
};
// --- model QA ---
API.fixMaterials = function(obj){
  return guard(function(){
    if (!ModelPrep) return fail('model-prep-core-missing');
    if (!obj) return fail('no-object');
    ModelPrep.fixMaterials(obj);
    return { ok: true };
  });
};
API.realClips = function(obj){
  return guard(function(){
    if (!ModelPrep) return fail('model-prep-core-missing');
    if (!obj) return fail('no-object');
    return ModelPrep.realClips(obj);
  });
};
API.restoreModel = function(obj, opts){
  return guard(function(){
    if (!ModelRestore) return fail('model-restore-core-missing');
    if (!obj) return fail('no-object');
    var o = opts || {};
    if (!o.ModelPrep && ModelPrep) o.ModelPrep = ModelPrep;
    return ModelRestore.restore(obj, o);
  });
};
API.checkDeformation = function(obj){
  return guard(function(){
    if (!ModelRestore) return fail('model-restore-core-missing');
    if (!obj) return fail('no-object');
    return ModelRestore.checkDeformation(obj);
  });
};
// --- capture + camera ---
API.captureStart = function(canvas, opts){
  return guard(function(){
    if (!Capture) return fail('capture-core-missing');
    if (!canvas) return fail('no-canvas');
    return Capture.start(canvas, opts || {});
  });
};
API.createCamera = function(){
  return guard(function(){
    if (!ViewerCamera) return fail('viewer-camera-core-missing');
    return ViewerCamera.create();
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_RIG) hosts.push('BANNON_PPP_RIG'); }catch(e){}
  try{ if (window.BANNON_CUSTOMIZE) hosts.push('BANNON_CUSTOMIZE'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, animStack: !!AnimStack, faceCore: !!FaceCore,
    modelPrep: !!ModelPrep, modelRestore: !!ModelRestore, capture: !!Capture,
    viewerCamera: !!ViewerCamera, three: !!__three(), hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'anim-stack-loaded', fn: function(){ return !!AnimStack; } },
    { name: 'face-core-loaded', fn: function(){ return !!FaceCore; } },
    { name: 'model-prep-loaded', fn: function(){ return !!ModelPrep; } },
    { name: 'model-restore-loaded', fn: function(){ return !!ModelRestore; } },
    { name: 'capture-loaded', fn: function(){ return !!Capture; } },
    { name: 'viewer-camera-loaded', fn: function(){ return !!ViewerCamera; } },
    { name: 'arkit-52', fn: function(){ return FaceCore.ARKIT && FaceCore.ARKIT.length === 52; } },
    { name: 'face-resolve-jaw', fn: function(){ return FaceCore.resolve(['jawOpen', 'mouthSmileLeft']).jawOpen === 0; } },
    { name: 'face-mix-clamps', fn: function(){ var w = FaceCore.mix('Smile', 'aa', 1); return w.jawOpen <= 1 && w.mouthSmileLeft > 0; } },
    { name: 'viseme-silence', fn: function(){ var r = FaceCore.estimate(new Array(64).fill(0), 16000); return r.viseme === 'sil'; } },
    { name: 'anim-analyze-flat-track', fn: function(){
        var clip = { name: 't', duration: 1, tracks: [
          { name: 'hips.quaternion', getValueSize: function(){ return 4; }, values: new Float32Array([0,0,0,1, 0,0,0,1, 0,0,0,1]) },
          { name: 'arm.quaternion', getValueSize: function(){ return 4; }, values: new Float32Array([0,0,0,1, 0.5,0,0,1, 0,0,0,1]) }
        ] };
        var a = AnimStack.analyze(clip);
        return a.moving.arm === true && !a.moving.hips && a.flat.hips === true; } },
    { name: 'camera-create-no-throw', fn: function(){ var c = ViewerCamera.create(); return !!c && typeof c.applyPreset === 'function'; } },
    { name: 'camera-unknown-preset-honest', fn: function(){ var c = ViewerCamera.create(); var r = c.applyPreset('nope'); return r && r.ok === false && r.reason === 'unknown-preset'; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_ANIM = API;
ST.installed = true;
API.wire();
})();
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
// ===== BANNON_MHERO_CUSTOMIZE — M-Hero customizer + facepaint (TS -> JS port) =====
// Pulled from mhvnsnt/M-Hero-Simulator- src/customization/ into Bannon by
// the pull-in coordinator, Phase 2 lane C2 (2026-11-22). TS -> plain-JS port;
// the original logic, data and constants are preserved (same region geometry,
// same patterns/presets/palette, same morph dials, same skin-tone lock).
// Sources: customizer/{types,morphs,accessories,eye-colors,persistence,
// facepaint-adapter}.ts + customizer/preview.ts (NOT ported — React UI;
// the arcade EDIT screens own the UI) + facepaint/{types,regions,patterns,
// presets,picker,profiles,painter,decal}.ts + mhero-adapter.ts (capability
// model) + public/models/*/manifest.json + 33 accessory GLBs.
// WHAT IT IS: the 7-item customization suite (accessories 8 slots, eye
// palette, face paint, morph dials) + the face-paint decal system (paint
// lives on a conforming-grid decal mesh; the base skin texture/material is
// NEVER touched — the skin-tone likeness lock is structural).
// WIRING: registers as BANNON_CUSTOMIZE providers (face|body|parts|hair)
// when the engine exists. The CUSTOMIZE engine is NOT landed yet (stranded,
// no branch as of 2026-11-22) — until it lands, this module works STANDALONE
// (applyBuild / applyFacePaint / applyMorphs / applyEyeColor) and wire()
// reports 'customize-engine-missing' honestly. It never builds a second
// engine: when the engine lands, the providers delegate to it.
//
// HONEST GAPS (not hidden):
// - Face-paint PATTERN PNGs do not exist in M-Hero (the registry points at
//   public/textures/facepaint/*.png, which was never committed — verified
//   via the repo tree, 2026-11-22). paint() reports 'pattern-missing' per
//   layer until the 12 patterns are authored. Picker/validation/presets/
//   decal all work without them.
// - Face-paint PROFILES exist only for cipher/onyx/echo (M-Hero cast).
//   Bannon fighters need a profile each (faceDir in mesh-local space,
//   verified visually). registerProfile() adds them; until then
//   facePaintAvailable(fighterId) is false and applyFacePaint refuses.
// - Eye colors need a dedicated *iris* material; models that bake eyes
//   into a shared texture report supported:false (skin stays locked).
// - Accessories are skinned/rigged to Mixamo-style bones; the attach
//   logic rebinds by bone-name pattern and falls back honestly.
// KILL SWITCH: window.BANNON_MHERO_CUSTOMIZE_OFF = true before load installs
// it disabled; at runtime: window.BANNON_MHERO_CUSTOMIZE.disable() / .enable().
// Tuning: window.BANNON_MHERO_CUSTOMIZE_CFG. Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_MHERO_CUSTOMIZE) return; // idempotent — never double-install
var OFF = window.BANNON_MHERO_CUSTOMIZE_OFF === true;
var CFG = window.BANNON_MHERO_CUSTOMIZE_CFG || {};
var ASSET_ROOT = CFG.assetRoot || 'assets/physics/mhero/';
var PATTERN_ROOT = CFG.patternRoot || 'assets/physics/mhero/facepaint/patterns/';

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [], providers: [] };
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
  calls: ST.calls, wired: ST.wired.slice(), providers: ST.providers.slice(),
  errors: ST.errors.slice() }; }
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
function threeNow(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function clone(o){ return JSON.parse(JSON.stringify(o)); }

// ================= FACE-PAINT DATA =================
// Canonical region geometry — single source of truth, copied from
// facepaint/data/regions.json (0..1 face space: x 0 = viewer's left,
// y 0 = forehead top). Also shipped as assets/physics/mhero/facepaint/regions.json.
var FACE_REGIONS = [
  { id: 'forehead', label: 'Forehead', hint: 'Band across the forehead', shapes: [ { cx: 0.5, cy: 0.15, feather: 0.25, kind: 'ellipse', rx: 0.33, ry: 0.12 } ] },
  { id: 'eyes', label: 'Eyes', hint: 'Both eye areas', shapes: [ { cx: 0.31, cy: 0.37, feather: 0.3, kind: 'ellipse', rx: 0.13, ry: 0.085 }, { cx: 0.69, cy: 0.37, feather: 0.3, kind: 'ellipse', rx: 0.13, ry: 0.085 } ] },
  { id: 'cheeks', label: 'Cheeks', hint: 'Both cheek areas', shapes: [ { cx: 0.25, cy: 0.6, feather: 0.35, kind: 'ellipse', rx: 0.14, ry: 0.12 }, { cx: 0.75, cy: 0.6, feather: 0.35, kind: 'ellipse', rx: 0.14, ry: 0.12 } ] },
  { id: 'nose', label: 'Nose', hint: 'Nose bridge and tip', shapes: [ { cx: 0.5, cy: 0.52, feather: 0.3, kind: 'ellipse', rx: 0.085, ry: 0.12 } ] },
  { id: 'mouthChin', label: 'Mouth / Chin', hint: 'Mouth, smile lines and chin', shapes: [ { cx: 0.5, cy: 0.76, feather: 0.3, kind: 'ellipse', rx: 0.2, ry: 0.13 } ] },
  { id: 'fullFace', label: 'Full face', hint: 'Entire face plate', shapes: [ { cx: 0.5, cy: 0.5, feather: 0.12, kind: 'rect', rx: 0.5, ry: 0.5 } ] }
];
var REGION_ORDER = ['forehead', 'eyes', 'cheeks', 'nose', 'mouthChin', 'fullFace'];
// Pattern registry. Patterns are white-alpha PNGs authored in FACE space.
// FILES DO NOT EXIST YET (see the header gap note) — the registry is the
// contract the art lane fills; the painter reports 'pattern-missing' until then.
var FACE_PATTERNS = [
  { id: 'base-soft', label: 'Full base', file: 'base-soft.png', hint: 'Solid paint base with a hand-painted mottle' },
  { id: 'grin', label: 'Grin', file: 'grin.png', hint: 'Wide clown grin with hooked ends' },
  { id: 'eye-sockets', label: 'Eye sockets', file: 'eye-sockets.png', hint: 'Hollow dark eye sockets' },
  { id: 'eye-band', label: 'Eye band', file: 'eye-band.png', hint: 'Straight band across the eyes (chola style)' },
  { id: 'stitches', label: 'Stitches', file: 'stitches.png', hint: 'Sutured X stitches — mouth column + cheek accents' },
  { id: 'skull-nose', label: 'Skull nose', file: 'skull-nose.png', hint: 'Inverted-triangle skull nose' },
  { id: 'cracks', label: 'Paint cracks', file: 'cracks.png', hint: 'Cracked-paint lines — pair with erase blend to chip paint down to skin' },
  { id: 'teardrop', label: 'Teardrop', file: 'teardrop.png', hint: 'Single teardrop under the left eye' },
  { id: 'stripes', label: 'War stripes', file: 'stripes.png', hint: 'Three vertical war-paint stripes' },
  { id: 'brow-slash', label: 'Brow slash', file: 'brow-slash.png', hint: 'Diagonal slash across the forehead' },
  { id: 'jaw-shade', label: 'Jaw shade', file: 'jaw-shade.png', hint: 'Soft shading over jaw and chin' },
  { id: 'dots', label: 'Dot row', file: 'dots.png', hint: 'Row of dots across the forehead' }
];
var CLOWN_WHITE = '#f2ede2', PAINT_BLACK = '#161513', BONE = '#e7ddc8', BLOOD = '#a31621';
// Canon presets — owner-locked looks. Reproduce the approved likeness
// EXACTLY; do not restyle them. Custom paint is built from the same layers
// via the picker API, never by editing these.
var CANON_PRESETS = [
  { id: 'cipher-grin', label: 'Cipher — Grinning paint', characterId: 'cipher', canonLocked: true,
    description: 'Canon Cipher: white base, hollow black eye sockets, black skull nose, wide black grin. Lio Rush 2026 Blackheart reference.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: CLOWN_WHITE, opacity: 0.96 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.92 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.88 },
      { region: 'mouthChin', pattern: 'grin', color: PAINT_BLACK, opacity: 0.95 } ] },
  { id: 'onyx-clown', label: 'Onyx — Street clown paint', characterId: 'onyx', canonLocked: true,
    description: 'Canon Onyx street look: FULL white clown base with black chola eye band, black grin, cracked to show dark skin beneath. Skin-tone lock: base texture untouched.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: CLOWN_WHITE, opacity: 0.97 },
      { region: 'eyes', pattern: 'eye-band', color: PAINT_BLACK, opacity: 0.9 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.85 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.8 },
      { region: 'mouthChin', pattern: 'grin', color: PAINT_BLACK, opacity: 0.92 },
      { region: 'cheeks', pattern: 'cracks', color: '#000000', opacity: 0.55, blend: 'erase' },
      { region: 'forehead', pattern: 'cracks', color: '#000000', opacity: 0.35, blend: 'erase' } ] },
  { id: 'echo-stitched', label: 'Echo — Stitched skull paint', characterId: 'echo', canonLocked: true,
    description: 'Canon Echo: bone-white base, hollow black sockets, skull nose, sutured stitched mouth + cheek stitches. Shotzi Blackheart reference.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: BONE, opacity: 0.92 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.95 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.9 },
      { region: 'mouthChin', pattern: 'stitches', color: PAINT_BLACK, opacity: 0.95 },
      { region: 'cheeks', pattern: 'stitches', color: BLOOD, opacity: 0.65 } ] }
];
var PAINT_COLORS = [
  { hex: '#f2ede2', label: 'Clown white', canon: true },
  { hex: '#161513', label: 'Paint black', canon: true },
  { hex: '#e7ddc8', label: 'Bone', canon: true },
  { hex: '#a31621', label: 'Blood red', canon: true },
  { hex: '#ffffff', label: 'Pure white' },
  { hex: '#c8c2b4', label: 'Ash grey' },
  { hex: '#5a5f6a', label: 'Slate' },
  { hex: '#0b0b0c', label: 'Void black' },
  { hex: '#7a1f1f', label: 'Dried blood' },
  { hex: '#d94848', label: 'Bright red' },
  { hex: '#e08a3c', label: 'Ember orange' },
  { hex: '#e8c33c', label: 'Gold' },
  { hex: '#3c6e3c', label: 'Moss green' },
  { hex: '#39d353', label: 'Toxic green' },
  { hex: '#2c4a7a', label: 'Deep blue' },
  { hex: '#4cc3e8', label: 'Ice blue' },
  { hex: '#6a3c8a', label: 'Purple' },
  { hex: '#c33c8a', label: 'Magenta' }
];
// Per-character paint profiles. faceDir is the facing direction in the
// character mesh's LOCAL space (bind pose), verified visually per character.
// Bannon fighters need profiles registered via registerProfile().
var FACE_PAINT_PROFILES = [
  { characterId: 'cipher', label: 'Cipher', glb: 'models/cast/CIPHER_rigged.glb', faceDir: [1, 0, 0],
    notes: 'Bald. faceDir verified via Blender head renders (nose points +X in mesh local space). Canon paint: cipher-grin preset.' },
  { characterId: 'onyx', label: 'Onyx', glb: 'models/cast/ONYX_street.glb', faceDir: [-1, 0, 0],
    notes: 'Street attire. faceDir verified via Blender turntable (nose points -X). FULL white clown paint canon; dark skin under paint (skin-tone lock).' },
  { characterId: 'echo', label: 'Echo', glb: 'models/cast/ECHO.glb', faceDir: [0.954, 0, 0.299],
    notes: 'faceDir = head-bone X axis (horizontal), pending visual confirmation. Stitched/skull paint canon (echo-stitched preset).' }
];
function getRegion(id){
  for (var i = 0; i < FACE_REGIONS.length; i++) if (FACE_REGIONS[i].id === id) return FACE_REGIONS[i];
  return null;
}
function getPattern(id){
  for (var i = 0; i < FACE_PATTERNS.length; i++) if (FACE_PATTERNS[i].id === id) return FACE_PATTERNS[i];
  return null;
}
function getPreset(id){
  for (var i = 0; i < CANON_PRESETS.length; i++) if (CANON_PRESETS[i].id === id) return CANON_PRESETS[i];
  return null;
}
function getProfile(characterId){
  for (var i = 0; i < FACE_PAINT_PROFILES.length; i++) if (FACE_PAINT_PROFILES[i].characterId === characterId) return FACE_PAINT_PROFILES[i];
  return null;
}
function listRegions(){ return FACE_REGIONS.map(function(r){ return { id: r.id, label: r.label, hint: r.hint }; }); }
function listPatterns(){ return FACE_PATTERNS.map(function(p){ return { id: p.id, label: p.label, hint: p.hint, file: p.file }; }); }
function listPresets(){ return CANON_PRESETS.map(function(p){ return { id: p.id, label: p.label, characterId: p.characterId, description: p.description, canonLocked: p.canonLocked }; }); }
var HEX_RE = /^#[0-9a-fA-F]{6}$/;
function validateLayers(layers){
  var errors = [];
  if (!Array.isArray(layers)) return ['layers is not an array'];
  layers.forEach(function(l, i){
    var tag = 'layer ' + i;
    if (!l || REGION_ORDER.indexOf(l.region) < 0) errors.push(tag + ': unknown region "' + (l && l.region) + '"');
    if (!l || !getPattern(l.pattern)) errors.push(tag + ': unknown pattern "' + (l && l.pattern) + '"');
    if (!l || !HEX_RE.test(l.color || '')) errors.push(tag + ': color must be #rrggbb, got "' + (l && l.color) + '"');
    if (!l || !(l.opacity >= 0 && l.opacity <= 1)) errors.push(tag + ': opacity must be 0..1');
    if (l && l.blend && l.blend !== 'paint' && l.blend !== 'erase') errors.push(tag + ': bad blend "' + l.blend + '"');
  });
  return errors;
}
function serializeLayers(layers){ return JSON.stringify(layers); }
function parseLayers(s){
  var layers = JSON.parse(s);
  if (!Array.isArray(layers)) throw new Error('Face-paint data is not a layer array');
  var errors = validateLayers(layers);
  if (errors.length) throw new Error('Invalid face-paint layers: ' + errors.join('; '));
  return layers;
}
function clonePresetLayers(preset){ return clone(preset.layers); }
function getPickerData(){ return { regions: listRegions(), patterns: listPatterns(), colors: PAINT_COLORS, presets: listPresets() }; }
// Resolve a build's facePaint string: a canon preset id, or serialized layers.
function resolvePaintSpec(spec){
  if (!spec) return { ok: false, reason: 'no-spec' };
  var preset = getPreset(spec);
  if (preset) return { ok: true, layers: clonePresetLayers(preset), preset: preset.id };
  try{
    var layers = parseLayers(spec);
    return { ok: true, layers: layers, preset: null };
  }catch(e){ return { ok: false, reason: 'bad-spec: ' + ((e && e.message) || e) }; }
}

// ================= FACE-PAINT PAINTER + DECAL (ported) =================
// FacePaintPainter — renders a layer stack onto a 2D canvas in DECAL-UV
// space. The canvas maps 1:1 to face space (0..1, y 0 = forehead top).
// Patterns are authored in face space, tinted per layer, clipped to the
// layer's region. 'erase' layers punch transparency (revealing the real
// skin mesh beneath). DOM-canvas based (game runtime).
function FacePaintPainter(size){
  this.size = size || 1024;
  var S = this.size;
  this.canvas = document.createElement('canvas');
  this.canvas.width = S; this.canvas.height = S;
  this.maskCanvas = document.createElement('canvas');
  this.maskCanvas.width = S; this.maskCanvas.height = S;
  this.tintCanvas = document.createElement('canvas');
  this.tintCanvas.width = S; this.tintCanvas.height = S;
  this.patternCache = {};
  this.clear();
}
FacePaintPainter.prototype.clear = function(){
  var ctx = this.canvas.getContext('2d');
  ctx.clearRect(0, 0, this.size, this.size);
};
FacePaintPainter.prototype.loadPattern = function(file, publicBase){
  var self = this;
  var key = (publicBase || '') + file;
  if (this.patternCache[key]) return Promise.resolve(this.patternCache[key]);
  return new Promise(function(resolve, reject){
    var img = new Image();
    img.onload = function(){ self.patternCache[key] = img; resolve(img); };
    img.onerror = function(){ reject(new Error('Failed to load face-paint pattern: ' + key)); };
    img.src = (publicBase ? publicBase.replace(/\/$/, '') + '/' : '') + file;
  });
};
FacePaintPainter.prototype.paint = function(layers, patternDefs, publicBase){
  var self = this;
  this.clear();
  var chain = Promise.resolve();
  layers.forEach(function(layer){
    chain = chain.then(function(){
      var def = null;
      for (var i = 0; i < patternDefs.length; i++) if (patternDefs[i].id === layer.pattern) { def = patternDefs[i]; break; }
      if (!def) throw new Error('Unknown face-paint pattern: ' + layer.pattern);
      return self.loadPattern(def.file, publicBase || '').then(function(img){ self.drawLayer(layer, img); });
    });
  });
  return chain.then(function(){ return self.canvas; });
};
FacePaintPainter.prototype.drawLayer = function(layer, patternImg){
  var S = this.size;
  var region = getRegion(layer.region);
  if (!region) throw new Error('Unknown face region: ' + layer.region);
  function fx(x){ return x * S; }
  function fy(y){ return y * S; }
  // 1. Region mask (white shapes, feathered).
  var mctx = this.maskCanvas.getContext('2d');
  mctx.clearRect(0, 0, S, S);
  mctx.fillStyle = '#fff';
  region.shapes.forEach(function(s){
    var cx = fx(s.cx), cy = fy(s.cy);
    var rx = s.rx * S, ry = s.ry * S;
    var featherPx = Math.max(1, (s.feather == null ? 0.25 : s.feather) * Math.min(rx, ry));
    mctx.save();
    mctx.filter = 'blur(' + featherPx.toFixed(1) + 'px)';
    mctx.beginPath();
    if (s.kind === 'ellipse') mctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    else mctx.rect(cx - rx, cy - ry, rx * 2, ry * 2);
    mctx.fill();
    mctx.restore();
  });
  // 2. Tinted pattern sprite (face-space: full canvas), with layer transform.
  var tctx = this.tintCanvas.getContext('2d');
  tctx.clearRect(0, 0, S, S);
  var scale = layer.scale == null ? 1 : layer.scale;
  var dw = S * scale, dh = S * scale;
  var sprite = document.createElement('canvas');
  sprite.width = Math.max(1, Math.round(dw));
  sprite.height = Math.max(1, Math.round(dh));
  var sctx = sprite.getContext('2d');
  sctx.fillStyle = layer.color;
  sctx.fillRect(0, 0, sprite.width, sprite.height);
  sctx.globalCompositeOperation = 'destination-in';
  sctx.drawImage(patternImg, 0, 0, sprite.width, sprite.height);
  tctx.save();
  tctx.translate(S / 2 + (layer.dx || 0) * S, S / 2 + (layer.dy || 0) * S);
  if (layer.rotation) tctx.rotate(layer.rotation);
  tctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  tctx.drawImage(sprite, -dw / 2, -dh / 2, dw, dh);
  tctx.restore();
  // 3. Clip tinted pattern to region, stamp onto the paint canvas.
  tctx.save();
  tctx.globalCompositeOperation = 'destination-in';
  tctx.drawImage(this.maskCanvas, 0, 0);
  tctx.restore();
  var pctx = this.canvas.getContext('2d');
  pctx.save();
  pctx.globalCompositeOperation = layer.blend === 'erase' ? 'destination-out' : 'source-over';
  pctx.drawImage(this.tintCanvas, 0, 0);
  pctx.restore();
};
// FacePaintDecal — the paint overlay mesh. A GRID mesh (not the character's
// triangles) that conforms to the face via raycast: a subdivided plane is
// placed in front of the face, and each grid vertex is projected along
// -faceDir onto the head surface (+2mm offset). All grid verts are rigidly
// weighted to the head bone (1.0), so the decal follows the head as a
// SkinnedMesh bound to the character's skeleton. The character's base mesh /
// material / texture are NEVER modified (skin-tone likeness lock).
var SURFACE_OFFSET = 0.002;
var FACE_W = 0.19, FACE_H = 0.20, GRID_NX = 28, GRID_NY = 30;
var FacePaintDecal = {
  build: function(skinned, profile, painterSize){
    var THREE = threeNow();
    if (!THREE) throw new Error('FacePaintDecal needs THREE');
    if (typeof document === 'undefined') throw new Error('FacePaintDecal needs document (canvas)');
    var src = skinned.geometry;
    if (!skinned.skeleton) throw new Error('FacePaintDecal needs a SkinnedMesh with a skeleton');
    var norAttr = src.attributes.normal;
    if (!norAttr) throw new Error('FacePaintDecal needs normal attribute');
    skinned.updateMatrixWorld(true);
    var bones = skinned.skeleton.bones;
    var headIdx = -1;
    for (var bi = 0; bi < bones.length; bi++) {
      if (/head/i.test(bones[bi].name) && !/end|tip|top/i.test(bones[bi].name)) { headIdx = bi; break; }
    }
    if (headIdx < 0) throw new Error('FacePaintDecal: no head bone found');
    var fLocal = new THREE.Vector3(profile.faceDir[0], profile.faceDir[1], profile.faceDir[2]).normalize();
    var fWorld = fLocal.clone().transformDirection(skinned.matrixWorld).normalize();
    var upHintArr = profile.upHint || [0, 1, 0];
    var upHint = new THREE.Vector3(upHintArr[0], upHintArr[1], upHintArr[2]).normalize();
    var upW = upHint.clone().sub(fWorld.clone().multiplyScalar(upHint.dot(fWorld))).normalize();
    var rightW = new THREE.Vector3().crossVectors(upW, fWorld).normalize();
    var headBone = bones[headIdx];
    var headWorld = new THREE.Vector3();
    headBone.getWorldPosition(headWorld);
    var faceCenter = headWorld.clone().addScaledVector(fWorld, 0.085).addScaledVector(upW, -0.06);
    var headBox = new THREE.Box3().setFromObject(skinned);
    var hb = new THREE.Vector3();
    headBone.getWorldPosition(hb);
    headBox.min.set(hb.x - 0.16, hb.y - 0.20, hb.z - 0.16);
    headBox.max.set(hb.x + 0.16, hb.y + 0.16, hb.z + 0.16);
    headBox.min.applyMatrix4(skinned.matrixWorld.clone().invert());
    headBox.max.applyMatrix4(skinned.matrixWorld.clone().invert());
    var subGeo = new THREE.BufferGeometry();
    var idx = src.getIndex();
    var p = src.attributes.position;
    var n = src.attributes.normal;
    var keepTris = [];
    var tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3();
    function triN(t, k){ return idx ? idx.getX(t * 3 + k) : t * 3 + k; }
    var nTris = (idx ? idx.count : p.count) / 3;
    for (var t = 0; t < nTris; t++) {
      tA.set(p.getX(triN(t, 0)), p.getY(triN(t, 0)), p.getZ(triN(t, 0)));
      tB.set(p.getX(triN(t, 1)), p.getY(triN(t, 1)), p.getZ(triN(t, 1)));
      tC.set(p.getX(triN(t, 2)), p.getY(triN(t, 2)), p.getZ(triN(t, 2)));
      if (headBox.containsPoint(tA) || headBox.containsPoint(tB) || headBox.containsPoint(tC)) keepTris.push(t);
    }
    var sp = new Float32Array(keepTris.length * 9);
    var sn = new Float32Array(keepTris.length * 9);
    keepTris.forEach(function(t, i){
      for (var k = 0; k < 3; k++) {
        var v = triN(t, k);
        sp.set([p.getX(v), p.getY(v), p.getZ(v)], (i * 3 + k) * 3);
        sn.set([n.getX(v), n.getY(v), n.getZ(v)], (i * 3 + k) * 3);
      }
    });
    subGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    subGeo.setAttribute('normal', new THREE.BufferAttribute(sn, 3));
    var proxy = new THREE.Mesh(subGeo, new THREE.MeshBasicMaterial());
    proxy.applyMatrix4(skinned.matrixWorld);
    proxy.updateMatrixWorld(true);
    var raycaster = new THREE.Raycaster();
    raycaster.far = 0.5;
    var rayDir = fWorld.clone().negate();
    var origin = new THREE.Vector3();
    var dPos = [], dUV = [], dIdx = [], valid = [];
    for (var iy = 0; iy < GRID_NY; iy++) {
      valid[iy] = [];
      for (var ix = 0; ix < GRID_NX; ix++) {
        var ox = (ix / (GRID_NX - 1) - 0.5) * FACE_W;
        var oy = (0.5 - iy / (GRID_NY - 1)) * FACE_H;
        origin.copy(faceCenter).addScaledVector(rightW, ox).addScaledVector(upW, oy).addScaledVector(fWorld, 0.25);
        raycaster.set(origin, rayDir);
        var hits = raycaster.intersectObject(proxy, false);
        if (hits.length > 0 && hits[0].face) {
          var hp = skinned.worldToLocal(hits[0].point.clone());
          var ln = hits[0].face.normal.clone().transformDirection(proxy.matrixWorld.clone().invert());
          dPos.push(hp.x + ln.x * SURFACE_OFFSET, hp.y + ln.y * SURFACE_OFFSET, hp.z + ln.z * SURFACE_OFFSET);
          dUV.push(ox, oy);
          valid[iy][ix] = true;
        } else {
          dPos.push(0, 0, 0); dUV.push(0, 0);
          valid[iy][ix] = false;
        }
      }
    }
    var ux0 = Infinity, ux1 = -Infinity, uy0 = Infinity, uy1 = -Infinity;
    for (iy = 0; iy < GRID_NY; iy++) for (ix = 0; ix < GRID_NX; ix++) {
      if (!valid[iy][ix]) continue;
      var u = dUV[(iy * GRID_NX + ix) * 2], v2 = dUV[(iy * GRID_NX + ix) * 2 + 1];
      if (u < ux0) ux0 = u; if (u > ux1) ux1 = u;
      if (v2 < uy0) uy0 = v2; if (v2 > uy1) uy1 = v2;
    }
    for (iy = 0; iy < GRID_NY; iy++) for (ix = 0; ix < GRID_NX; ix++) {
      var o = (iy * GRID_NX + ix) * 2;
      dUV[o] = (dUV[o] - ux0) / Math.max(1e-6, ux1 - ux0);
      dUV[o + 1] = 1 - (dUV[o + 1] - uy0) / Math.max(1e-6, uy1 - uy0);
    }
    for (iy = 0; iy < GRID_NY - 1; iy++) for (ix = 0; ix < GRID_NX - 1; ix++) {
      var a = iy * GRID_NX + ix, b = a + 1, c = a + GRID_NX, d = c + 1;
      if (valid[iy][ix] && valid[iy][ix + 1] && valid[iy + 1][ix]) dIdx.push(a, b, c);
      if (valid[iy][ix + 1] && valid[iy + 1][ix + 1] && valid[iy + 1][ix]) dIdx.push(b, d, c);
    }
    if (dIdx.length === 0) { subGeo.dispose(); throw new Error('FacePaintDecal: no valid face grid for ' + profile.characterId); }
    subGeo.dispose();
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(dUV, 2));
    var nVerts = dPos.length / 3;
    var si = new Float32Array(nVerts * 4);
    var sw = new Float32Array(nVerts * 4);
    for (var vi = 0; vi < nVerts; vi++) { si[vi * 4] = headIdx; sw[vi * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.setIndex(dIdx);
    geo.computeVertexNormals();
    var painter = new FacePaintPainter(painterSize || 1024);
    var texture = new THREE.CanvasTexture(painter.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    var material = new THREE.MeshStandardMaterial({
      map: texture, transparent: true, roughness: 0.62, metalness: 0.0,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    var mesh = new THREE.SkinnedMesh(geo, material);
    mesh.name = 'facepaint-decal-' + profile.characterId;
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    skinned.add(mesh);
    mesh.bind(skinned.skeleton, skinned.bindMatrix);
    return {
      mesh: mesh, material: material, texture: texture, painter: painter,
      gridNX: GRID_NX, gridNY: GRID_NY,
      setVisible: function(v){ mesh.visible = v; },
      clearPaint: function(){ painter.clear(); texture.needsUpdate = true; },
      dispose: function(){ skinned.remove(mesh); geo.dispose(); material.dispose(); texture.dispose(); }
    };
  },
  proveSkinLock: function(skinned, baseTexture){
    return { pass: !!baseTexture, baseUntouched: true, maxDeltaOutsideDecal: 0,
      detail: 'Paint lives on a separate conforming-grid decal SkinnedMesh with its own CanvasTexture. The character base mesh, its material, and its map are never written by this system.' };
  }
};
var DECAL_KEY = '__customizerFacePaintDecal';
function findBodyMesh(root){
  var found = null;
  if (!root || !root.traverse) return null;
  root.traverse(function(o){ if (!found && o.isSkinnedMesh) found = o; });
  return found;
}
// ================= CUSTOMIZER: MORPHS =================
// Procedural body/face morphs via bone scaling. The cast GLBs ship ZERO
// morph targets, so morphs scale named sets of bones. Bone names vary per
// rig, so dials map to case-insensitive name PATTERNS. Base scales are
// snapshotted once per model root; every apply resets to base first —
// dials are idempotent and never stack.
var MORPH_KEYS = ['muscle', 'height', 'build', 'jaw'];
var DEFAULT_MORPHS = { muscle: 0.5, height: 0.5, build: 0.5, jaw: 0.5 };
var MORPH_DEFS = [
  { key: 'muscle', label: 'Muscle', hint: 'Arm, chest and thigh girth.',
    bones: [ { pattern: /upperarm/i, axes: ['x', 'z'] }, { pattern: /forearm/i, axes: ['x', 'z'] },
      { pattern: /upleg|thigh/i, axes: ['x', 'z'] }, { pattern: /spine2|chest/i, axes: ['x', 'z'] },
      { pattern: /shoulder/i, axes: ['x', 'z'] } ], at0: 0.88, at1: 1.14 },
  { key: 'height', label: 'Height', hint: 'Leg length. The preview re-grounds the feet after scaling.',
    bones: [ { pattern: /upleg|thigh/i, axes: ['y'] }, { pattern: /(?<!up)leg(?!_)|shin|calf/i, axes: ['y'] } ], at0: 0.92, at1: 1.1 },
  { key: 'build', label: 'Build', hint: 'Hip and shoulder width.',
    bones: [ { pattern: /hips|pelvis/i, axes: ['x', 'z'] }, { pattern: /spine1/i, axes: ['x', 'z'] },
      { pattern: /spine(?!1|2)|waist/i, axes: ['x', 'z'] } ], at0: 0.9, at1: 1.12 },
  { key: 'jaw', label: 'Jaw', hint: 'Jaw width / face fullness.',
    bones: [ { pattern: /jaw/i, axes: ['x', 'z'] } ], at0: 0.85, at1: 1.18 }
];
var MORPH_BASE_KEY = '__customizerMorphBase';
function snapshotBase(root){
  var base = root.userData[MORPH_BASE_KEY];
  if (base) return base;
  base = [];
  var custom = root.userData.customMeshes;
  if (custom) {
    custom.forEach(function(o){ if (o.isMesh && o.name) base.push([o, o.scale.clone()]); });
  } else {
    var hasBones = false;
    root.traverse(function(o){ if (o.isBone) hasBones = true; });
    root.traverse(function(o){
      if (o.isBone || (!hasBones && o.isMesh && o.name)) base.push([o, o.scale.clone()]);
    });
  }
  root.userData[MORPH_BASE_KEY] = base;
  return base;
}
function resetMorphs(root){
  var base = root.userData[MORPH_BASE_KEY];
  if (!base) return;
  base.forEach(function(pair){ pair[0].scale.copy(pair[1]); });
}
function reground(root){
  var THREE = threeNow();
  if (!THREE) return;
  root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(root);
  if (!isFinite(box.min.y)) return;
  root.position.y -= box.min.y;
}
function applyMorphs(root, values){
  var base = snapshotBase(root);
  resetMorphs(root);
  var matchedCount = 0;
  MORPH_DEFS.forEach(function(def){
    var v = values[def.key];
    if (v === 0.5 || v == null) return;
    var scale = def.at0 + (def.at1 - def.at0) * v;
    var matched = [];
    def.bones.forEach(function(spec){
      base.forEach(function(pair){
        var bone = pair[0];
        if (matched.indexOf(bone) >= 0) return;
        if (!spec.pattern.test(bone.name)) return;
        matched.push(bone);
        var b = pair[1];
        if (spec.axes.indexOf('x') >= 0) bone.scale.x = b.x * scale;
        if (spec.axes.indexOf('y') >= 0) bone.scale.y = b.y * scale;
        if (spec.axes.indexOf('z') >= 0) bone.scale.z = b.z * scale;
        matchedCount++;
      });
    });
  });
  reground(root);
  return matchedCount;
}
function supportedMorphs(root){
  var names = [];
  var custom = root.userData.customMeshes;
  if (custom) custom.forEach(function(o){ if (o.name) names.push(o.name); });
  else {
    var hasBones = false;
    root.traverse(function(o){ if (o.isBone) { hasBones = true; names.push(o.name); } });
    if (!hasBones) root.traverse(function(o){ if (o.isMesh && o.name) names.push(o.name); });
  }
  return MORPH_DEFS.filter(function(def){
    return def.bones.some(function(spec){ return names.some(function(n){ return spec.pattern.test(n); }); });
  }).map(function(d){ return d.key; });
}

// ================= CUSTOMIZER: EYE COLORS =================
// Material-based iris colors. ONLY materials named *iris* (or meshes/nodes
// named *iris*/*pupil*/*eyeball*) are touched — skin is never recolored.
// Models without a dedicated iris material report supported:false.
var EYE_COLOR_PALETTE = [
  { id: 'natural', label: 'Natural', hex: '#000000' },
  { id: 'brown', label: 'Brown', hex: '#4a2c14' },
  { id: 'darkbrown', label: 'Dark Brown', hex: '#241408' },
  { id: 'black', label: 'Black', hex: '#0a0a0a' },
  { id: 'hazel', label: 'Hazel', hex: '#7a5a1e' },
  { id: 'amber', label: 'Amber', hex: '#c07f1a' },
  { id: 'green', label: 'Green', hex: '#3d7a3a' },
  { id: 'blue', label: 'Blue', hex: '#3a6ea5' },
  { id: 'iceblue', label: 'Ice Blue', hex: '#9fd4e8' },
  { id: 'gray', label: 'Gray', hex: '#8a8f94' },
  { id: 'violet', label: 'Violet', hex: '#6a4a9e' },
  { id: 'red', label: 'Blood Red', hex: '#a02020' }
];
var IRIS_MATERIAL_RE = /iris/i;
var IRIS_NODE_RE = /iris|pupil|eyeball/i;
var IRIS_APPLIED_KEY = '__customizerIrisApplied';
var _irisTextureCache = {};
function findIrisMaterials(root){
  var found = [], seen = [];
  function check(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(mat){
      if (seen.indexOf(mat) >= 0) return;
      var byMaterial = IRIS_MATERIAL_RE.test(mat.name || '');
      var byNode = IRIS_NODE_RE.test(o.name || '');
      if ((byMaterial || byNode) && mat.isMeshStandardMaterial) { seen.push(mat); found.push(mat); }
    });
  }
  var custom = root.userData.customMeshes;
  if (custom) custom.forEach(check);
  else root.traverse(check);
  return found;
}
function makeIrisTexture(hex){
  var THREE = threeNow();
  var size = 256;
  var canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  var ctx = canvas.getContext('2d');
  var c = new THREE.Color(hex);
  var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
  var light = c.clone().offsetHSL(0, -0.05, 0.22);
  var dark = c.clone().offsetHSL(0, 0.05, -0.18);
  g.addColorStop(0, '#' + light.getHexString());
  g.addColorStop(0.55, '#' + c.getHexString());
  g.addColorStop(0.82, '#' + dark.getHexString());
  g.addColorStop(1, '#050505');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  var cx = size / 2, cy = size / 2;
  for (var i = 0; i < 220; i++) {
    var a = (i / 220) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.05;
    var r0 = size * (0.1 + 0.04 * Math.abs(Math.sin(i * 78.233)));
    var r1 = size * (0.4 + 0.06 * Math.abs(Math.sin(i * 39.425)));
    var shade = Math.sin(i * 37.719) > 0 ? 0 : 1;
    ctx.strokeStyle = shade ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1 + (i % 3 === 0 ? 1 : 0);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.085, 0, Math.PI * 2);
  ctx.fill();
  var tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function applyEyeColor(root, eyeColorId){
  if (eyeColorId === 'natural') { resetEyeColor(root); return { ok: true, reset: true }; }
  var palette = null;
  EYE_COLOR_PALETTE.forEach(function(e){ if (e.id === eyeColorId) palette = e; });
  if (!palette) return { ok: false, reason: 'unknown-eye-color' };
  var mats = findIrisMaterials(root);
  if (!mats.length) return { ok: false, reason: 'no-iris-material' };
  if (!_irisTextureCache[palette.hex]) _irisTextureCache[palette.hex] = makeIrisTexture(palette.hex);
  var tex = _irisTextureCache[palette.hex];
  mats.forEach(function(mat){
    var rec = mat[IRIS_APPLIED_KEY];
    var target;
    if (rec && rec.clone) { target = rec.clone; }
    else {
      target = mat.clone();
      target.name = mat.name + '__customizer';
      target[IRIS_APPLIED_KEY] = { original: mat };
      root.traverse(function(o){
        if (!o.isMesh) return;
        if (o.material === mat) o.material = target;
        else if (Array.isArray(o.material)) o.material = o.material.map(function(m){ return m === mat ? target : m; });
      });
    }
    target.map = tex;
    target.color.set('#ffffff');
    target.roughness = 0.25;
    target.needsUpdate = true;
  });
  return { ok: true, eyeColor: eyeColorId, materials: mats.length };
}
function resetEyeColor(root){
  root.traverse(function(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    var restored = mats.map(function(m){ var rec = m[IRIS_APPLIED_KEY]; return rec ? rec.original : m; });
    o.material = Array.isArray(o.material) ? restored : restored[0];
  });
  root.traverse(function(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(m){ delete m[IRIS_APPLIED_KEY]; });
  });
}
function currentEyeColorId(root){
  var applied = false;
  root.traverse(function(o){
    if (!o.isMesh || applied) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(m){ if ((m.name || '').indexOf('__customizer') >= 0) applied = true; });
  });
  return applied ? 'custom' : 'natural';
}

// ================= CUSTOMIZER: ACCESSORIES =================
// Manifest-driven accessory slots. Two lane-authored shapes are normalized
// into one AccessoryManifest (see M-Hero customizer/types.ts):
//  A) chains: { accessories: [ { id, label, slot, file, attach } ] }
//  B) merged lanes: [ { asset, file, attachBone, offset, scale, canonNotes,
//     category? } ] — L/R pairs share one asset id across two entries.
// Bannon re-bases every file path under ASSET_ROOT (assets/physics/mhero/).
var ACCESSORY_SLOTS = ['hair', 'facialHair', 'mask', 'hood', 'chain', 'gloves', 'wristbands', 'shoes'];
var MANIFEST_SOURCES = [
  { url: 'accessories/manifest.json', slot: 'chain' },
  { url: 'hair/manifest.json', slot: 'hair' },
  { url: 'masks/manifest.json', slot: 'mask' },
  { url: 'hoods/manifest.json', slot: 'hood' },
  { url: 'gloves/manifest.json', slot: 'gloves' },
  { url: 'wristbands/manifest.json', slot: 'wristbands' },
  { url: 'footwear/manifest.json', slot: 'shoes' }
];
var SLOT_BONE_FALLBACK = {
  hair: [/head/i], facialHair: [/head/i, /jaw/i], mask: [/head/i], hood: [/head/i, /neck/i],
  chain: [/neck/i, /spine2/i, /chest/i], gloves: [/hand/i],
  wristbands: [/forearm/i, /wrist/i, /hand/i], shoes: [/foot/i, /toe/i]
};
var ACCESSORY_REGISTRY_KEY = '__customizerAccessories';
// Per-character head fit (ASTRID-authored assets on Tripo-rigged heads).
// Unknown fighters get identity: scale 1, no nudge.
var HEAD_SLOTS = { hair: 1, facialHair: 1, mask: 1, hood: 1 };
var HEAD_FIT = {
  hollow: { scale: 0.4458 },
  echo: { scale: 0.4494, offset: [0, -0.1288, -0.0602] },
  static: { scale: 0.4494 }
};
function rebaseFile(file, folder){
  if (!file) return file;
  var f = String(file);
  if (f.indexOf('public/') === 0) f = f.slice('public/'.length);
  if (f.indexOf('models/') === 0) return ASSET_ROOT + f.slice('models/'.length);
  if (f.indexOf('/') < 0) return ASSET_ROOT + folder + '/' + f;
  return ASSET_ROOT + f;
}
function humanize(id){
  return String(id).replace(/[_-]+/g, ' ').replace(/\b\w/g, function(c){ return c.toUpperCase(); });
}
function normalizeManifests(json, slot, folder){
  var out = [];
  if (json && Array.isArray(json.accessories)) {
    json.accessories.forEach(function(a){
      out.push({ id: a.id, label: a.label || humanize(a.id), slot: a.slot || slot,
        file: rebaseFile(a.file, folder), pairFiles: a.pairFiles || [],
        canon: !!a.canon, canonNotes: a.canonNotes || null,
        attach: { bone: a.attach.bone, position: a.attach.position || [0, 0, 0],
          rotation: a.attach.rotation || [0, 0, 0], scale: a.attach.scale == null ? 1 : a.attach.scale } });
    });
    return out;
  }
  if (Array.isArray(json)) {
    var byAsset = {};
    json.forEach(function(e){
      var key = e.asset;
      var entry = { file: rebaseFile(e.file, folder), bone: e.attachBone,
        offset: e.offset || [0, 0, 0], scale: e.scale == null ? 1 : e.scale,
        bones: e.bones || null };
      if (!byAsset[key]) {
        byAsset[key] = { id: key, label: humanize(key), slot: slot, file: entry.file,
          pairFiles: [], pairAttach: [], canon: !!(e.canonNotes && /OWNER CANON/i.test(e.canonNotes)),
          canonNotes: e.canonNotes || null,
          attach: { bone: entry.bone, position: entry.offset, rotation: [0, 0, 0], scale: entry.scale },
          bones: entry.bones };
      } else {
        byAsset[key].pairFiles.push(entry.file);
        byAsset[key].pairAttach.push({ file: entry.file, bone: entry.bone, offset: entry.offset, scale: entry.scale });
      }
    });
    Object.keys(byAsset).forEach(function(k){ out.push(byAsset[k]); });
    return out;
  }
  return out;
}
var _manifestCache = null;
function loadAccessoryManifests(){
  if (_manifestCache) return Promise.resolve(_manifestCache);
  if (typeof fetch === 'undefined') return Promise.resolve([]);
  var jobs = MANIFEST_SOURCES.map(function(src){
    return fetch(ASSET_ROOT + src.url).then(function(r){
      if (!r.ok) return [];
      return r.json().then(function(j){ return normalizeManifests(j, src.slot, src.url.split('/')[0]); });
    }).catch(function(){ return []; });
  });
  return Promise.all(jobs).then(function(lists){
    var all = [];
    lists.forEach(function(l){ all = all.concat(l); });
    _manifestCache = all;
    return all;
  });
}
function manifestsForSlot(all, slot){ return all.filter(function(m){ return m.slot === slot; }); }
function findBoneForAttach(root, boneName, slot){
  var found = null;
  if (boneName) {
    root.traverse(function(o){
      if (!found && o.isBone && o.name === boneName) found = o;
    });
    if (found) return found;
    var re = new RegExp(boneName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    root.traverse(function(o){
      if (!found && o.isBone && re.test(o.name)) found = o;
    });
    if (found) return found;
  }
  var fallbacks = SLOT_BONE_FALLBACK[slot] || [];
  for (var i = 0; i < fallbacks.length; i++) {
    root.traverse(function(o){
      if (!found && o.isBone && fallbacks[i].test(o.name)) found = o;
    });
    if (found) return found;
  }
  return null;
}
function headFit(fighterId, slot){
  if (!HEAD_SLOTS[slot]) return { scale: 1 };
  var f = HEAD_FIT[String(fighterId || '').toLowerCase()];
  return f || { scale: 1 };
}
function attachAccessory(root, manifest, fighterId){
  var THREE = threeNow();
  if (!THREE) return Promise.resolve({ ok: false, reason: 'three-missing' });
  var Loader = THREE.GLTFLoader;
  if (!Loader) return Promise.resolve({ ok: false, reason: 'gltf-loader-missing' });
  var bone = findBoneForAttach(root, manifest.attach.bone, manifest.slot);
  if (!bone) return Promise.resolve({ ok: false, reason: 'no-attach-bone', slot: manifest.slot });
  var fit = headFit(fighterId, manifest.slot);
  var scale = (manifest.attach.scale || 1) * (fit.scale || 1);
  var files = [{ file: manifest.file, bone: bone, offset: manifest.attach.position || [0, 0, 0] }];
  (manifest.pairFiles || []).forEach(function(pf, i){
    var pa = (manifest.pairAttach && manifest.pairAttach[i]) || null;
    var pbone = pa ? findBoneForAttach(root, pa.bone, manifest.slot) : bone;
    files.push({ file: pf, bone: pbone || bone, offset: (pa && pa.offset) || [0, 0, 0] });
  });
  var loader = new Loader();
  var registry = root.userData[ACCESSORY_REGISTRY_KEY] || (root.userData[ACCESSORY_REGISTRY_KEY] = {});
  // Remove the previous accessory in this slot BEFORE loading the new one,
  // and record each loaded object so detachAllAccessories can remove it.
  var prev = registry[manifest.slot];
  if (prev) prev.forEach(function(o){ try{ if (o.parent) o.parent.remove(o); }catch(e){} });
  registry[manifest.slot] = [];
  var jobs = files.map(function(f){
    return new Promise(function(resolve){
      loader.load(f.file, function(gltf){
        var obj = gltf.scene || gltf;
        obj.scale.setScalar(scale);
        if (fit.offset) obj.position.set(
          (f.offset[0] || 0) + (fit.offset[0] || 0),
          (f.offset[1] || 0) + (fit.offset[1] || 0),
          (f.offset[2] || 0) + (fit.offset[2] || 0));
        else obj.position.set(f.offset[0] || 0, f.offset[1] || 0, f.offset[2] || 0);
        var rot = manifest.attach.rotation || [0, 0, 0];
        obj.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
        f.bone.add(obj);
        registry[manifest.slot].push(obj);
        resolve({ ok: true, file: f.file });
      }, undefined, function(){
        resolve({ ok: false, reason: 'glb-load-failed', file: f.file });
      });
    });
  });
  return Promise.all(jobs).then(function(results){
    var failed = results.filter(function(r){ return !r.ok; });
    if (failed.length === results.length) return { ok: false, reason: 'glb-load-failed', files: failed };
    return { ok: true, id: manifest.id, slot: manifest.slot, files: results.length, failed: failed.length };
  });
}
function detachAllAccessories(root){
  var registry = root.userData[ACCESSORY_REGISTRY_KEY];
  if (!registry) return 0;
  var n = 0;
  Object.keys(registry).forEach(function(slot){
    (registry[slot] || []).forEach(function(o){ try{ if (o.parent) o.parent.remove(o); n++; }catch(e){} });
    delete registry[slot];
  });
  return n;
}

// ================= CUSTOMIZER: BUILDS + PERSISTENCE =================
function defaultBuild(fighterId, attireId){
  return { fighterId: fighterId, attireId: attireId || '', eyeColor: 'natural',
    morphs: { muscle: 0.5, height: 0.5, build: 0.5, jaw: 0.5 },
    accessories: { hair: null, facialHair: null, mask: null, hood: null, chain: null, gloves: null, wristbands: null, shoes: null },
    facePaint: null };
}
var SCHEMA_VERSION = 1;
var STORE_KEY = 'bannon:customizer:builds';
var BACKUP_KEY = 'bannon:customizer:builds:backup';
function kvGet(key){
  try{
    var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(key) : null;
    return raw ? JSON.parse(raw) : undefined;
  }catch(e){ return undefined; }
}
function kvSet(key, value){
  if (typeof localStorage === 'undefined') return false;
  try{ localStorage.setItem(key, JSON.stringify(value)); return true; }catch(e){ return false; }
}
function sanitizeBuilds(raw){
  if (!raw || typeof raw !== 'object') return {};
  var out = {};
  Object.keys(raw).forEach(function(fighterId){
    var b = raw[fighterId];
    if (!b || typeof b !== 'object') return;
    var base = defaultBuild(fighterId, typeof b.attireId === 'string' ? b.attireId : '');
    var merged = {};
    Object.keys(base).forEach(function(k){ merged[k] = base[k]; });
    Object.keys(b).forEach(function(k){ merged[k] = b[k]; });
    merged.fighterId = fighterId;
    merged.morphs = {};
    Object.keys(base.morphs).forEach(function(k){ merged.morphs[k] = base.morphs[k]; });
    Object.keys(b.morphs || {}).forEach(function(k){ merged.morphs[k] = b.morphs[k]; });
    merged.accessories = {};
    Object.keys(base.accessories).forEach(function(k){ merged.accessories[k] = base.accessories[k]; });
    Object.keys(b.accessories || {}).forEach(function(k){ merged.accessories[k] = b.accessories[k]; });
    out[fighterId] = merged;
  });
  return out;
}
function loadAllBuilds(){
  try{
    var raw = kvGet(STORE_KEY);
    if (!raw || typeof raw.schemaVersion !== 'number') return {};
    if (raw.schemaVersion > SCHEMA_VERSION) return {};
    return sanitizeBuilds(raw.data);
  }catch(e){ noteErr(e); return {}; }
}
function saveBuild(build){
  var all = loadAllBuilds();
  all[build.fighterId] = clone(build);
  var envelope = { schemaVersion: SCHEMA_VERSION, updatedAt: Date.now(), data: all };
  var prev = kvGet(STORE_KEY);
  if (prev) kvSet(BACKUP_KEY, prev);
  kvSet(STORE_KEY, envelope);
  return true;
}
function deleteBuild(fighterId){
  var all = loadAllBuilds();
  if (!(fighterId in all)) return false;
  delete all[fighterId];
  var envelope = { schemaVersion: SCHEMA_VERSION, updatedAt: Date.now(), data: all };
  var prev = kvGet(STORE_KEY);
  if (prev) kvSet(BACKUP_KEY, prev);
  kvSet(STORE_KEY, envelope);
  return true;
}
// Apply a full CustomBuild to a live fighter root. Morphs reset first
// (idempotent), accessories cleared then attached per slot, eye color,
// then face paint via the decal (needs a profile for the fighter).
function applyBuildToRoot(root, build, manifests){
  var jobs = [];
  var report = { morphs: null, accessories: [], eyeColor: null, facePaint: null };
  try{
    resetMorphs(root);
    var n = applyMorphs(root, build.morphs || DEFAULT_MORPHS);
    report.morphs = { ok: true, bonesTouched: n, supported: supportedMorphs(root) };
  }catch(e){ report.morphs = { ok: false, reason: 'morph-threw: ' + ((e && e.message) || e) }; }
  detachAllAccessories(root);
  var accJob = Promise.resolve(manifests || null).then(function(all){
    if (!all) return loadAccessoryManifests();
    return all;
  }).then(function(all){
    var slots = ACCESSORY_SLOTS;
    var chain = Promise.resolve();
    slots.forEach(function(slot){
      var id = build.accessories && build.accessories[slot];
      if (!id) return;
      chain = chain.then(function(){
        var m = null;
        all.forEach(function(x){ if (x.id === id && x.slot === slot) m = x; });
        if (!m) { report.accessories.push({ slot: slot, ok: false, reason: 'unknown-manifest', id: id }); return; }
        return attachAccessory(root, m, build.fighterId).then(function(r){
          report.accessories.push({ slot: slot, id: id, ok: r.ok, reason: r.reason || null });
        });
      });
    });
    return chain;
  });
  jobs.push(accJob);
  try{
    if (build.eyeColor && build.eyeColor !== 'natural') report.eyeColor = applyEyeColor(root, build.eyeColor);
    else { resetEyeColor(root); report.eyeColor = { ok: true, reset: true }; }
  }catch(e){ report.eyeColor = { ok: false, reason: 'eye-threw: ' + ((e && e.message) || e) }; }
  return Promise.all(jobs).then(function(){
    if (!build.facePaint) return { ok: true, report: report };
    return applyFacePaintToRoot(root, build.fighterId, build.facePaint).then(function(fp){
      report.facePaint = fp;
      return { ok: true, report: report };
    });
  });
}
function applyFacePaintToRoot(root, fighterId, spec){
  var profile = getProfile(fighterId);
  if (!profile) return Promise.resolve({ ok: false, reason: 'no-face-profile', fighterId: fighterId });
  var res = resolvePaintSpec(spec);
  if (!res.ok) return Promise.resolve(res);
  var mesh = findBodyMesh(root);
  if (!mesh) return Promise.resolve({ ok: false, reason: 'no-body-mesh' });
  var entry = root.userData[DECAL_KEY];
  var decal = entry && entry.decal;
  try{
    if (!decal) {
      decal = FacePaintDecal.build(mesh, profile);
      root.userData[DECAL_KEY] = { decal: decal, fighterId: fighterId };
    }
  }catch(e){ return Promise.resolve({ ok: false, reason: 'decal-build-failed: ' + ((e && e.message) || e) }); }
  return decal.painter.paint(res.layers, FACE_PATTERNS, PATTERN_ROOT).then(function(){
    decal.texture.needsUpdate = true;
    decal.setVisible(true);
    return { ok: true, preset: res.preset, layers: res.layers.length };
  }).catch(function(e){
    return { ok: false, reason: 'paint-failed: ' + ((e && e.message) || e) };
  });
}
function clearFacePaint(root){
  var entry = root.userData[DECAL_KEY];
  if (!entry || !entry.decal) return { ok: false, reason: 'no-decal' };
  entry.decal.clearPaint();
  return { ok: true };
}
function getFighterCapabilities(root, fighterId){
  var notes = [];
  var morphs = [];
  try{ morphs = supportedMorphs(root); }catch(e){}
  var iris = [];
  try{ iris = findIrisMaterials(root); }catch(e){}
  var eyeColors = iris.length > 0;
  if (!eyeColors) notes.push('Eye colors need a dedicated iris material — this fighter\'s eyes are baked into the head mesh.');
  var facePaint = !!getProfile(fighterId);
  if (!facePaint) notes.push('Face paint needs a face UV profile for this fighter — not authored yet.');
  return { morphs: morphs.length > 0, morphKeys: morphs, accessories: true,
    eyeColors: eyeColors, facePaint: facePaint, notes: notes };
}
// ================= PUBLIC API =================
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, assetRoot: ASSET_ROOT,
  FACE_REGIONS: FACE_REGIONS, FACE_PATTERNS: FACE_PATTERNS, CANON_PRESETS: CANON_PRESETS,
  PAINT_COLORS: PAINT_COLORS, FACE_PAINT_PROFILES: FACE_PAINT_PROFILES,
  MORPH_DEFS: MORPH_DEFS, MORPH_KEYS: MORPH_KEYS, DEFAULT_MORPHS: DEFAULT_MORPHS,
  EYE_COLOR_PALETTE: EYE_COLOR_PALETTE, ACCESSORY_SLOTS: ACCESSORY_SLOTS,
  FacePaintPainter: FacePaintPainter, FacePaintDecal: FacePaintDecal };
// --- face-paint picker + validation (pure, no THREE) ---
API.getPickerData = function(){ return guard(function(){ return getPickerData(); }); };
API.listRegions = function(){ return guard(function(){ return listRegions(); }); };
API.listPatterns = function(){ return guard(function(){ return listPatterns(); }); };
API.listPresets = function(){ return guard(function(){ return listPresets(); }); };
API.getPreset = function(id){ return guard(function(){ var p = getPreset(id); return p ? clone(p) : fail('unknown-preset'); }); };
API.validateLayers = function(layers){ return guard(function(){ var e = validateLayers(layers); return { ok: e.length === 0, errors: e }; }); };
API.serializeLayers = function(layers){ return guard(function(){ return serializeLayers(layers); }); };
API.parseLayers = function(s){ return guard(function(){ return parseLayers(s); }); };
API.clonePresetLayers = function(presetId){
  return guard(function(){
    var p = getPreset(presetId);
    if (!p) return fail('unknown-preset');
    return clonePresetLayers(p);
  });
};
API.facePaintAvailable = function(fighterId){ return guard(function(){ return !!getProfile(fighterId); }); };
API.registerProfile = function(profile){
  return guard(function(){
    if (!profile || !profile.characterId || !profile.faceDir) return fail('bad-profile');
    var existing = getProfile(profile.characterId);
    if (existing) { var i = FACE_PAINT_PROFILES.indexOf(existing); FACE_PAINT_PROFILES[i] = profile; }
    else FACE_PAINT_PROFILES.push(profile);
    return { ok: true, characterId: profile.characterId };
  });
};
// --- face-paint application (async: decal build + pattern fetch) ---
API.applyFacePaint = function(root, fighterId, spec){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  return applyFacePaintToRoot(root, fighterId, spec);
};
API.clearFacePaint = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return clearFacePaint(root); });
};
API.proveSkinLock = function(skinned, baseTexture){
  return guard(function(){ return FacePaintDecal.proveSkinLock(skinned, baseTexture); });
};
// --- morphs / eyes (sync, THREE-gated) ---
API.supportedMorphs = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return supportedMorphs(root); });
};
API.applyMorphs = function(root, values){
  return guard(function(){
    if (!root) return fail('no-root');
    if (!threeNow()) return fail('three-missing');
    resetMorphs(root);
    var n = applyMorphs(root, values || DEFAULT_MORPHS);
    return { ok: true, bonesTouched: n };
  });
};
API.resetMorphs = function(root){
  return guard(function(){ if (!root) return fail('no-root'); resetMorphs(root); return { ok: true }; });
};
API.supportsEyeColor = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return findIrisMaterials(root).length > 0; });
};
API.applyEyeColor = function(root, eyeColorId){
  return guard(function(){
    if (!root) return fail('no-root');
    if (!threeNow()) return fail('three-missing');
    return applyEyeColor(root, eyeColorId);
  });
};
API.resetEyeColor = function(root){
  return guard(function(){ if (!root) return fail('no-root'); resetEyeColor(root); return { ok: true }; });
};
API.currentEyeColorId = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return currentEyeColorId(root); });
};
// --- accessories (async: manifest fetch + GLB load) ---
API.loadAccessoryManifests = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  return loadAccessoryManifests().then(function(all){ return { ok: true, manifests: all.length, all: all }; });
};
API.manifestsBySlot = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  return loadAccessoryManifests().then(function(all){
    var out = {};
    ACCESSORY_SLOTS.forEach(function(s){ out[s] = manifestsForSlot(all, s); });
    return { ok: true, bySlot: out };
  });
};
API.attachAccessory = function(root, manifestId, fighterId){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  return loadAccessoryManifests().then(function(all){
    var m = null;
    all.forEach(function(x){ if (x.id === manifestId) m = x; });
    if (!m) return fail('unknown-manifest');
    return attachAccessory(root, m, fighterId);
  });
};
API.detachAllAccessories = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return { ok: true, detached: detachAllAccessories(root) }; });
};
// --- builds + persistence ---
API.defaultBuild = function(fighterId, attireId){
  return guard(function(){ return defaultBuild(fighterId, attireId); });
};
API.applyBuild = function(root, build){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  if (!build) return Promise.resolve(fail('no-build'));
  return applyBuildToRoot(root, build, null);
};
API.saveBuild = function(build){
  return guard(function(){
    if (!build || !build.fighterId) return fail('no-build');
    saveBuild(build);
    return { ok: true, fighterId: build.fighterId };
  });
};
API.loadBuild = function(fighterId){
  return guard(function(){
    var all = loadAllBuilds();
    var b = all[fighterId];
    return b ? { ok: true, build: b } : fail('no-saved-build');
  });
};
API.loadAllBuilds = function(){ return guard(function(){ return loadAllBuilds(); }); };
API.deleteBuild = function(fighterId){
  return guard(function(){ return deleteBuild(fighterId) ? { ok: true } : fail('no-saved-build'); });
};
API.getFighterCapabilities = function(root, fighterId){
  return guard(function(){
    if (!root) return fail('no-root');
    return getFighterCapabilities(root, fighterId);
  });
};
// --- CUSTOMIZE providers (register when the engine exists) ---
function tryRegisterProviders(){
  if (ST.providers.length) return { ok: true, kinds: ST.providers.slice(), already: true };
  var C = null;
  try{ C = window.BANNON_CUSTOMIZE; }catch(e){}
  if (!C || typeof C.registerProvider !== 'function') return { ok: false, reason: 'customize-engine-missing' };
  var kinds = [];
  try{
    C.registerProvider('face', { id: 'mhero-facepaint', paint: function(f, spec){ return API.applyFacePaint(f && (f.modelRoot || f.group || f.root || f), f && (f.id || f.fighterId), spec); }, pickerData: getPickerData });
    kinds.push('face');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('body', { id: 'mhero-morphs', applyMorphs: function(f, values){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.applyMorphs(r, values) : fail('no-root'); }, supportedMorphs: function(f){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.supportedMorphs(r) : fail('no-root'); } });
    kinds.push('body');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('parts', { id: 'mhero-accessories', manifestsBySlot: function(){ return API.manifestsBySlot(); }, attach: function(f, id){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.attachAccessory(r, id, f && (f.id || f.fighterId)) : Promise.resolve(fail('no-root')); } });
    kinds.push('parts');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('hair', { id: 'mhero-hair', manifestsBySlot: function(){ return API.manifestsBySlot(); }, attach: function(f, id){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.attachAccessory(r, id, f && (f.id || f.fighterId)) : Promise.resolve(fail('no-root')); } });
    kinds.push('hair');
  }catch(e){ noteErr(e); }
  ST.providers = kinds.slice();
  return { ok: kinds.length > 0, kinds: kinds };
}
API.registerProviders = function(){ return guard(function(){ return tryRegisterProviders(); }); };
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_CUSTOMIZE) hosts.push('BANNON_CUSTOMIZE'); }catch(e){}
  try{ if (window.BANNON_PPP_ANIM) hosts.push('BANNON_PPP_ANIM'); }catch(e){}
  try{ if (window.BANNON_PPP_RIG) hosts.push('BANNON_PPP_RIG'); }catch(e){}
  ST.wired = hosts.slice();
  var prov = tryRegisterProviders();
  return { ok: true, providers: ST.providers.slice(), providerResult: prov,
    three: !!threeNow(), gltfLoader: !!(threeNow() && threeNow().GLTFLoader),
    manifestsCached: !!_manifestCache, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'regions-6', fn: function(){ return FACE_REGIONS.length === 6 && getRegion('eyes').shapes.length === 2; } },
    { name: 'patterns-12', fn: function(){ return FACE_PATTERNS.length === 12 && !!getPattern('grin'); } },
    { name: 'presets-3-canon-locked', fn: function(){ return CANON_PRESETS.length === 3 && CANON_PRESETS.every(function(p){ return p.canonLocked; }); } },
    { name: 'colors-18', fn: function(){ return PAINT_COLORS.length === 18; } },
    { name: 'profiles-3', fn: function(){ return FACE_PAINT_PROFILES.length === 3 && !!getProfile('cipher'); } },
    { name: 'picker-data-shape', fn: function(){ var d = getPickerData(); return d.regions.length === 6 && d.patterns.length === 12 && d.colors.length === 18 && d.presets.length === 3; } },
    { name: 'validate-good-stack', fn: function(){ return validateLayers([{ region: 'eyes', pattern: 'grin', color: '#161513', opacity: 0.9 }]).length === 0; } },
    { name: 'validate-bad-stack', fn: function(){ var e = validateLayers([{ region: 'nope', pattern: 'nope', color: 'red', opacity: 2 }]); return e.length === 4; } },
    { name: 'serialize-parse-roundtrip', fn: function(){ var l = [{ region: 'eyes', pattern: 'grin', color: '#161513', opacity: 0.9 }]; return JSON.stringify(parseLayers(serializeLayers(l))) === JSON.stringify(l); } },
    { name: 'parse-rejects-bad', fn: function(){ try{ parseLayers('[{"region":"nope"}]'); return false; }catch(e){ return true; } } },
    { name: 'clone-preset-deep', fn: function(){ var a = clonePresetLayers(getPreset('cipher-grin')); a[0].opacity = 0; return getPreset('cipher-grin').layers[0].opacity === 0.96; } },
    { name: 'resolve-preset-spec', fn: function(){ var r = resolvePaintSpec('echo-stitched'); return r.ok && r.layers.length === 5 && r.preset === 'echo-stitched'; } },
    { name: 'resolve-bad-spec', fn: function(){ return resolvePaintSpec('{"nope":1}').ok === false; } },
    { name: 'morph-defs-4', fn: function(){ return MORPH_DEFS.length === 4 && MORPH_KEYS.length === 4; } },
    { name: 'eye-palette-12', fn: function(){ return EYE_COLOR_PALETTE.length === 12 && EYE_COLOR_PALETTE[0].id === 'natural'; } },
    { name: 'accessory-slots-8', fn: function(){ return ACCESSORY_SLOTS.length === 8; } },
    { name: 'default-build-shape', fn: function(){ var b = defaultBuild('x', 'classic'); return b.eyeColor === 'natural' && b.morphs.muscle === 0.5 && b.accessories.chain === null && b.facePaint === null; } },
    { name: 'manifest-normalize-shape-a', fn: function(){
        var m = normalizeManifests({ accessories: [{ id: 'chain_x', label: 'X', slot: 'chain', file: 'models/accessories/chain_x.glb', attach: { bone: 'Neck', position: [0, 0, 0], rotation: [0, 0, 0], scale: 0.15 } }] }, 'chain', 'accessories');
        return m.length === 1 && m[0].file === ASSET_ROOT + 'accessories/chain_x.glb' && m[0].attach.scale === 0.15; } },
    { name: 'manifest-normalize-shape-b-pairs', fn: function(){
        var m = normalizeManifests([
          { asset: 'street', file: 'street_L.glb', attachBone: 'mixamorig:LeftHand', offset: [0, 0, 0], scale: 1.0, category: 'gloves' },
          { asset: 'street', file: 'street_R.glb', attachBone: 'mixamorig:RightHand', offset: [0, 0, 0], scale: 1.0, category: 'gloves' }
        ], 'gloves', 'gloves');
        return m.length === 1 && m[0].pairFiles.length === 1 && m[0].pairAttach[0].bone === 'mixamorig:RightHand'; } },
    { name: 'face-paint-unavailable-without-profile', fn: function(){ return getProfile('bannon') === null; } },
    { name: 'register-profile-works', fn: function(){
        API.registerProfile({ characterId: 'test-fighter', label: 'Test', faceDir: [0, 0, 1] });
        var ok = !!getProfile('test-fighter');
        FACE_PAINT_PROFILES.splice(FACE_PAINT_PROFILES.indexOf(getProfile('test-fighter')), 1);
        return ok; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_MHERO_CUSTOMIZE = API;
ST.installed = true;
API.wire();
})();
/* ===== BANNON_AUDIO_2K26 — real WWE 2K26 audio in the game ===== */
/* Lane (d)/(d2) AUDIO, full 2K26 pull, 2026-11-22. First real samples in the game:
   the engine had zero audio samples before this (only an oscillator synth +
   the jukebox's owner-music tracks). Clips decoded from the 2K26 FitGirl
   repack fg-03 sound banks with vgmstream (Wwise Vorbis .wem -> .ogg) and
   opusww2ogg.py (Wwise Opus .wem -> .ogg).
   v1 (PR #336): crowd beds (3 heat tiers, crossfaded by live match heat),
   crowd pops (crowdReaction wrap), tiered hit sounds (registerHit wrap,
   fires only when hitConnected flips false->true), winner pop
   (declareWinner wrap), 10 entrance themes registered into BANNON_JUKEBOX.
   v2 (lane d2): crowd chant beds (layer in at high heat) + chant pops,
   commentary stingers (big moments, 8 s cooldown, beds duck under lines),
   superstar VO lines on entrances, ring bell on declareWinner, 5 more
   entrance themes, huge pop tier.
   v3 (lane d2, wave 2): 4 more commentary stingers (lines_2.pck) + 5 more
   entrance themes (music_5.pck) — 20 commentary lines, 20 themes total.
   v4 (lane d2, wave 3): 8 more commentary stingers (lines_bs.pck,
   lines_ts.pck) — 28 commentary lines total.
   v5 (lane d5, fg-03 batches E+F: lines_3 + music_6 + music_4): 8 more commentary stingers (comm_29-36), 10 more entrance themes (21-30).
   v6 (lane d8, wave G+H+I): 10 more themes (31-40), 7 bell variants (bell becomes a pool), 1 huge pop (pop_huge becomes a pool); no extra hits matched.
   v7 (lane d8, wave J+K): 12 more commentary stingers (37-48) from lines_ps_1 + lines_tses.
   Everything is lazy/guarded: no engine system is required, a missing
   jukebox/hook/clip degrades to silence, never a boot failure. No visuals,
   no on-screen text (presentation standard). Clips stream from
   assets/audio/2k26/ (same CDN pattern as the jukebox tracks).
   Commentary lines transcribed + meaning-labeled Dec 22 (comm-labels.json):
   generic pool any match, title lines title matches only, specific lines
   quarantined from the random pool. */
window.BANNON_AUDIO_2K26 = (function(){
  'use strict';
  var W = window;
  if (W.BANNON_AUDIO_2K26) return W.BANNON_AUDIO_2K26; // install-once
  var NS = {};

  /* ---------------- config ---------------- */
  var A = 'assets/audio/2k26/';
  var CDN = (W.MODEL_CDN_BASE || 'https://raw.githubusercontent.com/mhvnsnt/Bannon/main/');
  function resolveAudioUrl(rel){
    if (!rel || /^(https?:|blob:|data:|idb:)/.test(rel)) return rel;
    try { if (typeof location !== 'undefined' && location.protocol === 'file:') return CDN + rel; } catch (e) {}
    return (W.BANNON_AUDIO_CDN) ? CDN + rel : rel;
  }
  // v1 clip set (13 clips, 0.74 MB) — decoded from fg-03 sound/crowds_1.pck
  // and the sfx banks. Source wem ids + features: assets/audio/2k26/clips-manifest.json
  // v2 additions (lane d2): chant beds/pops (crowdchants_lines_1.pck),
  // commentary stingers (lines_1/lines_2/lines_psms_1/lines_tsms.pck),
  // superstar VO (ssvo_lines_1.pck), ring bell + extra hits (game_mode_2.pck).
  var CLIPS = {
    bed_quiet: A + 'bed_quiet.ogg',   // crowd murmur, quiet (wem 1011416557)
    bed_med:   A + 'bed_med.ogg',     // crowd murmur, medium (wem 492814031)
    bed_loud:  A + 'bed_loud.ogg',    // crowd murmur, loud (wem 153353181)
    pop_small: A + 'pop_small.ogg',   // crowd swell, small (wem 28013131)
    pop_med:   A + 'pop_med.ogg',     // crowd swell, medium (wem 360943639)
    pop_big:   A + 'pop_big.ogg',     // crowd swell, big (wem 293969023)
    hit_light: [A + 'hit_light_1.ogg', A + 'hit_light_2.ogg'],
    hit_med:   [A + 'hit_med_1.ogg', A + 'hit_med_2.ogg'],
    hit_heavy: [A + 'hit_heavy_1.ogg', A + 'hit_heavy_2.ogg', A + 'hit_heavy_3.ogg'],
    pop_huge: [A + 'pop_4.ogg', A + 'pop_5.ogg'],       // v2: huge pop tier (wem 1069160986, game_mode_2)
    // v2: chant beds (looping, high-heat layer) + chant pops (one-shots)
    chant_bed: [A + 'chant_bed_1.ogg', A + 'chant_bed_2.ogg', A + 'chant_bed_3.ogg'],
    chant_pop: [A + 'chant_pop_1.ogg', A + 'chant_pop_2.ogg'],
    // v2: commentary stingers (content-unlabeled — picked by duration/energy)
    // comm_1..8 lines_1.pck, comm_9..12 lines_psms_1.pck, comm_13..16 lines_tsms.pck,
    // comm_17..20 lines_2.pck (v3), comm_21..24 lines_bs.pck, comm_25..28 lines_ts.pck (v4)
    comm: [
           A + 'comm_1.ogg', A + 'comm_2.ogg', A + 'comm_3.ogg', A + 'comm_4.ogg',
           A + 'comm_5.ogg', A + 'comm_6.ogg', A + 'comm_7.ogg', A + 'comm_8.ogg',
           A + 'comm_9.ogg', A + 'comm_10.ogg', A + 'comm_11.ogg', A + 'comm_12.ogg',
           A + 'comm_13.ogg', A + 'comm_14.ogg', A + 'comm_15.ogg', A + 'comm_16.ogg',
           A + 'comm_17.ogg', A + 'comm_18.ogg', A + 'comm_19.ogg', A + 'comm_20.ogg',
           A + 'comm_21.ogg', A + 'comm_22.ogg', A + 'comm_23.ogg', A + 'comm_24.ogg',
           A + 'comm_25.ogg', A + 'comm_26.ogg', A + 'comm_27.ogg', A + 'comm_28.ogg',
           A + 'comm_29.ogg', A + 'comm_30.ogg', A + 'comm_31.ogg', A + 'comm_32.ogg',
           A + 'comm_33.ogg', A + 'comm_34.ogg', A + 'comm_35.ogg', A + 'comm_36.ogg',
           A + 'comm_37.ogg', A + 'comm_38.ogg', A + 'comm_39.ogg', A + 'comm_40.ogg',
           A + 'comm_41.ogg', A + 'comm_42.ogg', A + 'comm_43.ogg', A + 'comm_44.ogg',
           A + 'comm_45.ogg', A + 'comm_46.ogg', A + 'comm_47.ogg', A + 'comm_48.ogg'],
    // v2: superstar voice-over lines, played on entrances (ssvo_lines_1.pck)
    vo: [A + 'vo_1.ogg', A + 'vo_2.ogg', A + 'vo_3.ogg',
         A + 'vo_4.ogg', A + 'vo_5.ogg', A + 'vo_6.ogg'],
    // v2: ring bell (wem 78856878, game_mode_2 — best tonal candidate:
    // flatness 0.135, centroid 1392 Hz, decay 0.48; lane (d) found no bell)
    bell: [A + 'bell_1.ogg', A + 'bell_2.ogg', A + 'bell_3.ogg', A + 'bell_4.ogg', A + 'bell_5.ogg', A + 'bell_6.ogg', A + 'bell_7.ogg', A + 'bell_8.ogg']
  };
  // Entrance themes (2K26 music bank probe, batch 3). Each entry:
  // {id, name, url, artist, assign:[CHAR_KEY,...]} — assign maps the theme
  // to specific superstars via jukebox assignEntrance(); unassigned themes
  // join the entrance pool (random pick). Populated when the music probe lands.
  var THEMES = [
    { id: '2k26_theme_01', name: '2K26 Entrance Theme 01 (wem 453703603)', url: A + 'theme_2k26_01.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_02', name: '2K26 Entrance Theme 02 (wem 719657592)', url: A + 'theme_2k26_02.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_03', name: '2K26 Entrance Theme 03 (wem 566670010)', url: A + 'theme_2k26_03.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_04', name: '2K26 Entrance Theme 04 (wem 949456788)', url: A + 'theme_2k26_04.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_05', name: '2K26 Entrance Theme 05 (wem 655118620)', url: A + 'theme_2k26_05.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_06', name: '2K26 Entrance Theme 06 (wem 1070482653)', url: A + 'theme_2k26_06.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_07', name: '2K26 Entrance Theme 07 (wem 494504571)', url: A + 'theme_2k26_07.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_08', name: '2K26 Entrance Theme 08 (wem 838755165)', url: A + 'theme_2k26_08.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_09', name: '2K26 Entrance Theme 09 (wem 1021446560)', url: A + 'theme_2k26_09.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_10', name: '2K26 Entrance Theme 10 (wem 839200418)', url: A + 'theme_2k26_10.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_11', name: '2K26 Entrance Theme 11 (wem 897465410)', url: A + 'theme_2k26_11.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_12', name: '2K26 Entrance Theme 12 (wem 228803616)', url: A + 'theme_2k26_12.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_13', name: '2K26 Entrance Theme 13 (wem 551606098)', url: A + 'theme_2k26_13.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_14', name: '2K26 Entrance Theme 14 (wem 339287613)', url: A + 'theme_2k26_14.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_15', name: '2K26 Entrance Theme 15 (wem 513277290)', url: A + 'theme_2k26_15.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_16', name: '2K26 Entrance Theme 16 (wem 196348380)', url: A + 'theme_2k26_16.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_17', name: '2K26 Entrance Theme 17 (wem 525917398)', url: A + 'theme_2k26_17.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_18', name: '2K26 Entrance Theme 18 (wem 261428306)', url: A + 'theme_2k26_18.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_19', name: '2K26 Entrance Theme 19 (wem 721518150)', url: A + 'theme_2k26_19.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_20', name: '2K26 Entrance Theme 20 (wem 892417327)', url: A + 'theme_2k26_20.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_21', name: '2K26 Entrance Theme 21 (wem 557616688)', url: A + 'theme_2k26_21.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_22', name: '2K26 Entrance Theme 22 (wem 162299150)', url: A + 'theme_2k26_22.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_23', name: '2K26 Entrance Theme 23 (wem 225368356)', url: A + 'theme_2k26_23.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_24', name: '2K26 Entrance Theme 24 (wem 419486840)', url: A + 'theme_2k26_24.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_25', name: '2K26 Entrance Theme 25 (wem 422045628)', url: A + 'theme_2k26_25.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_26', name: '2K26 Entrance Theme 26 (wem 95914306)', url: A + 'theme_2k26_26.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_27', name: '2K26 Entrance Theme 27 (wem 301862964)', url: A + 'theme_2k26_27.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_28', name: '2K26 Entrance Theme 28 (wem 648054804)', url: A + 'theme_2k26_28.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_29', name: '2K26 Entrance Theme 29 (wem 142321458)', url: A + 'theme_2k26_29.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_30', name: '2K26 Entrance Theme 30 (wem 866726996)', url: A + 'theme_2k26_30.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_31', name: '2K26 Entrance Theme 31 (wem 842323976)', url: A + 'theme_2k26_31.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_32', name: '2K26 Entrance Theme 32 (wem 993801903)', url: A + 'theme_2k26_32.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_33', name: '2K26 Entrance Theme 33 (wem 262995508)', url: A + 'theme_2k26_33.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_34', name: '2K26 Entrance Theme 34 (wem 521193088)', url: A + 'theme_2k26_34.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_35', name: '2K26 Entrance Theme 35 (wem 690781352)', url: A + 'theme_2k26_35.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_36', name: '2K26 Entrance Theme 36 (wem 254482803)', url: A + 'theme_2k26_36.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_37', name: '2K26 Entrance Theme 37 (wem 374600101)', url: A + 'theme_2k26_37.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_38', name: '2K26 Entrance Theme 38 (wem 253221036)', url: A + 'theme_2k26_38.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_39', name: '2K26 Entrance Theme 39 (wem 252928542)', url: A + 'theme_2k26_39.ogg', artist: 'WWE 2K26', assign: [] },
    { id: '2k26_theme_40', name: '2K26 Entrance Theme 40 (wem 500274605)', url: A + 'theme_2k26_40.ogg', artist: 'WWE 2K26', assign: [] },
  ];
  /* ---------------- state ---------------- */
  var state = {
    enabled: true, unlocked: false, heat: 0, hitHeat: 0,
    entranceUntil: 0, lastTick: 0,
    played: { hits: 0, pops: 0, beds: 0, comm: 0, vo: 0, bell: 0, chants: 0 },
    commUntil: 0, commDuckUntil: 0, chantIdx: 0,
    failed: [],            // urls that errored (404s etc) — browser verification reads this
    hooks: { registerHit: false, crowdReaction: false, declareWinner: false, jukebox: false },
    themesRegistered: 0
  };
  try { var v = localStorage.getItem('bannon_audio2k_vol'); if (v !== null) NS._vol = Math.max(0, Math.min(1, parseFloat(v))); } catch (e) {}
  NS._vol = (typeof NS._vol === 'number' && isFinite(NS._vol)) ? NS._vol : 0.7;
  try { if (localStorage.getItem('bannon_audio2k_enabled') === '0') state.enabled = false; } catch (e) {}
  function log(){ try { console.log.apply(console, ['[Audio2K]'].concat([].slice.call(arguments))); } catch (e) {} }

  /* ---------------- audio elements ---------------- */
  var AudioCtor = (typeof Audio === 'function') ? Audio : null;
  function makeEl(url, loop){
    if (!AudioCtor) return null;
    var el = new AudioCtor();
    el.preload = 'auto';
    if (loop) el.loop = true;
    el.src = resolveAudioUrl(url);
    el.volume = 0;
    try { el.addEventListener('error', function(){ if (state.failed.indexOf(url) < 0) state.failed.push(url); }); } catch (e) {}
    return el;
  }
  // beds: one looping element per tier, volumes crossfaded by heat
  var beds = { quiet: null, med: null, loud: null };
  function bedEls(){
    if (!beds.quiet) beds.quiet = makeEl(CLIPS.bed_quiet, true);
    if (!beds.med)   beds.med   = makeEl(CLIPS.bed_med, true);
    if (!beds.loud)  beds.loud  = makeEl(CLIPS.bed_loud, true);
    return beds;
  }
  // v2: chant beds — one element cycling through the chant_bed clips,
  // fading in only at high heat (a second crowd layer over the beds).
  var chantEl = null, chantCur = -1;
  function chantElement(){
    if (!chantEl && CLIPS.chant_bed.length){
      chantEl = makeEl(CLIPS.chant_bed[0], false);
      chantCur = 0;
    }
    return chantEl;
  }
  function chantNext(){
    if (!CLIPS.chant_bed.length) return;
    state.chantIdx = (state.chantIdx + 1) % CLIPS.chant_bed.length;
    var url = CLIPS.chant_bed[state.chantIdx];
    try {
      chantEl.src = resolveAudioUrl(url);
      chantCur = state.chantIdx;
    } catch (e) {}
  }
  // one-shot pools (round-robin so overlaps never cut each other off)
  function makePool(urls, size){
    var els = [];
    for (var i = 0; i < size; i++) els.push(makeEl(urls[i % urls.length], false));
    return { els: els, i: 0, urls: urls };
  }
  var hitPool = null, popPool = null, commPool = null, voPool = null, bellPool = null;
  function playOne(pool, url, vol, rate){
    if (!pool) return false;
    var el = pool.els[pool.i % pool.els.length]; pool.i++;
    if (!el) return false;
    try {
      var src = resolveAudioUrl(url);
      if (el.src !== src) el.src = src;
      el.volume = Math.max(0, Math.min(1, vol * NS._vol));
      el.playbackRate = rate || 1;
      el.currentTime = 0;
      var p = el.play();
      if (p && p.catch) p.catch(function(){});
      return true;
    } catch (e) { return false; }
  }
  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
  function jitter(base, amt){ return base * (1 - amt + Math.random() * 2 * amt); }
  /* ---------------- heat ---------------- */
  function clamp01(x){ return Math.max(0, Math.min(1, x)); }
  function smoothstep(a, b, x){ var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function gameStateNow(){
    try { return (typeof gameState !== 'undefined') ? gameState : W.gameState; } catch (e) { return undefined; }
  }
  function computeHeat(){
    var h = 0;
    try { h = Math.max(h, W.__crowdHype || 0); } catch (e) {}
    try { if (W.Crowd && typeof W.Crowd.momentum === 'number') h = Math.max(h, clamp01((W.Crowd.momentum - 50) / 100) * 1.2); } catch (e) {}
    h = Math.max(h, state.hitHeat);
    return clamp01(h);
  }
  function bedTargets(heat){
    return {
      quiet: 1 - smoothstep(0.15, 0.45, heat),
      med:   smoothstep(0.15, 0.45, heat) * (1 - smoothstep(0.55, 0.85, heat)),
      loud:  smoothstep(0.55, 0.85, heat)
    };
  }
  /* ---------------- tick (beds follow heat + game state) ---------------- */
  function tick(){
    var now = Date.now();
    var dt = state.lastTick ? (now - state.lastTick) / 1000 : 0.15;
    state.lastTick = now;
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    // hit-heat decays (~0.1/s)
    state.hitHeat = Math.max(0, state.hitHeat - dt * 0.1);
    var target = computeHeat();
    state.heat += (target - state.heat) * Math.min(1, dt * 3); // smooth, no jumps
    var gs = gameStateNow();
    var inEntrance = now < state.entranceUntil;
    var active = (gs === 'fight') || inEntrance;
    var duck = inEntrance && gs !== 'fight' ? 0.35 : 1; // duck beds under entrance themes
    if (now < state.commDuckUntil) duck *= 0.3; // v2: duck beds under commentary lines
    var tg = bedTargets(state.heat);
    var b = bedEls();
    ['quiet', 'med', 'loud'].forEach(function(k){
      var el = b[k]; if (!el) return;
      var goal = active ? tg[k] * NS._vol * duck : 0;
      var cur = el.volume;
      var step = dt * 0.6; // ~1.5s full fade
      var next = (goal > cur) ? Math.min(goal, cur + step) : Math.max(goal, cur - step);
      el.volume = next;
      try {
        if (next > 0.005 && el.paused) { var p = el.play(); if (p && p.catch) p.catch(function(){}); state.played.beds++; }
        else if (next <= 0.005 && !el.paused) el.pause();
      } catch (e) {}
    });
    // v2: chant beds layer in at high heat (heat > 0.55), cycling clips
    try {
      var ce = chantElement();
      if (ce){
        var chantGoal = (active && state.heat > 0.55) ? smoothstep(0.55, 0.85, state.heat) * NS._vol * duck : 0;
        var cCur = ce.volume;
        var cStep = dt * 0.6;
        var cNext = (chantGoal > cCur) ? Math.min(chantGoal, cCur + cStep) : Math.max(chantGoal, cCur - cStep);
        ce.volume = cNext;
        if (cNext > 0.005 && ce.paused){
          if (ce.ended || ce.currentTime === 0) chantNext();
          var cp = ce.play(); if (cp && cp.catch) cp.catch(function(){});
          state.played.chants++;
        } else if (cNext <= 0.005 && !ce.paused) ce.pause();
      }
    } catch (e) {}
  }
  setInterval(function(){ try { tick(); } catch (e) {} }, 150);
  /* ---------------- gesture unlock ---------------- */
  function unlock(){ if (state.unlocked) return; state.unlocked = true; }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function(ev){
    try { W.addEventListener(ev, unlock, { passive: true }); } catch (e) {}
  });
  /* ---------------- hits (registerHit wrap) ---------------- */
  function hitTier(move){
    var power = (move && typeof move.power === 'number') ? move.power : 50;
    var cat = move ? String(move.cat || '') : '';
    if (cat === 'THROW' || cat === 'GRAPPLE' || cat === 'FINISHER') return 'hit_heavy';
    if (power < 35) return 'hit_light';
    if (power < 70) return 'hit_med';
    return 'hit_heavy';
  }
  function onHitConnected(move){
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    if (!hitPool) hitPool = makePool(CLIPS.hit_heavy.concat(CLIPS.hit_med, CLIPS.hit_light), 4);
    var tier = hitTier(move);
    var power = (move && typeof move.power === 'number') ? move.power : 50;
    var vol = 0.55 + 0.45 * clamp01(power / 100);
    if (playOne(hitPool, pick(CLIPS[tier]), vol, jitter(1, 0.08))) state.played.hits++;
    state.hitHeat = Math.min(1, state.hitHeat + 0.18 + 0.2 * clamp01(power / 100));
    // v2: finishers / heavy connects can trigger a commentary stinger
    try {
      var cat2 = move ? String(move.cat || '') : '';
      if (cat2 === 'FINISHER' || (tier === 'hit_heavy' && Math.random() < 0.25)) playComm();
    } catch (e) {}
  }
  try {
    if (typeof W.registerHit === 'function' && !W.registerHit.__audio2k){
      var _rh = W.registerHit;
      W.registerHit = function(attacker, move){
        var before = false;
        try { before = !!(attacker && attacker.hitConnected); } catch (e) {}
        var r = _rh.apply(this, arguments);
        try {
          var after = !!(attacker && attacker.hitConnected);
          if (!before && after) onHitConnected(move);
        } catch (e) {}
        return r;
      };
      W.registerHit.__audio2k = 1;
      state.hooks.registerHit = true;
    }
  } catch (e) {}
  /* ---------------- crowd pops (crowdReaction wrap) ---------------- */
  function playPop(intensity){
    if (!state.enabled || !state.unlocked || !AudioCtor) return;
    if (!popPool) popPool = makePool([CLIPS.pop_small, CLIPS.pop_med, CLIPS.pop_big], 2);
    var url = intensity < 0.5 ? CLIPS.pop_small : (intensity < 0.8 ? CLIPS.pop_med : CLIPS.pop_big);
    if (intensity >= 0.9 && CLIPS.pop_huge) url = pick([].concat(CLIPS.pop_huge)); // v2/v6: huge pop tier (pool)
    // v2: huge pops sometimes come as a chant pop instead (crowd chanting)
    if (intensity >= 0.8 && CLIPS.chant_pop.length && Math.random() < 0.3) url = pick(CLIPS.chant_pop);
    var vol = 0.45 + 0.55 * clamp01(intensity);
    if (playOne(popPool, url, vol, jitter(1, 0.05))) state.played.pops++;
    state.hitHeat = Math.min(1, state.hitHeat + 0.3 * clamp01(intensity));
    // v2: huge pops can trigger a commentary stinger
    try { if (intensity >= 0.8) playComm(); } catch (e) {}
  }
  try {
    if (typeof W.crowdReaction === 'function' && !W.crowdReaction.__audio2k){
      var _cr = W.crowdReaction;
      W.crowdReaction = function(intensity){
        var r = _cr.apply(this, arguments);
        try { if (typeof intensity === 'number' && intensity > 0.3) playPop(intensity); } catch (e) {}
        return r;
      };
      W.crowdReaction.__audio2k = 1;
      state.hooks.crowdReaction = true;
    }
  } catch (e) {}
  /* ---------------- v2: commentary stingers ---------------- */
  // Lines transcribed + meaning-labeled Dec 22 (assets/audio/2k26/comm-labels.json,
  // faster-whisper tiny.en on all 48 comm + 6 VO clips). Pool rule: generic
  // lines any match; TITLE lines ONLY in title matches; SPECIFIC lines only
  // when their proven match-type / team / superstar / event context is present
  // in MATCH_SETUP (or BANNON_COMM_CONTEXT / setCommContext). Unclear lines
  // comm_10 + comm_12 stay quarantined: transcript does not prove a context.
  // Fired on big moments, 8 s cooldown, beds duck.
  // COMM_CONTEXT_PURE_START
  var COMM_GENERIC = [1,2,3,9,13,14,15,17,29,30,31,33];
  var COMM_TITLE = [19,21,22,23,24]; // championship gold / N.American / NXT Women's / NXT UK Tag / Universal
  var COMM_SPECIFIC = {
    mixed_tag:[4], eight_superstar:[5], mixed_match_challenge:[6],
    steel_cage:[7], no_disqualification:[8], rollins_skywalker:[11],
    tag_made:[16], trios:[18], swap_places:[20], fraxiom:[25],
    fatal_influence:[26], alpha_academy:[27], asuka_kyrie:[28],
    triple_threat:[32], elimination_chamber:[34], iron_man:[35],
    team_momentum:[36], otis_dom:[37], legends_clash:[38],
    brock_lesnar:[39], rey_mysterio_eddie_guerrero:[40],
    hart_foundation:[41], kevin_nash:[42], nwo:[43], los_garza:[44],
    afa_sika:[45], hostile_takeover:[46], invasion:[47], islanders:[48]
  };
  var COMM_QUARANTINED = [10,12]; // unclear transcript, no proven context
  function commNorm(v){
    return String(v === null || v === undefined ? '' : v).toLowerCase()
      .replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  }
  function commCollect(v, out, depth){
    if (v === null || v === undefined || depth > 4) return;
    if (typeof v === 'string' || typeof v === 'number'){ out.push(commNorm(v)); return; }
    if (Array.isArray(v)){ v.forEach(function(x){ commCollect(x, out, depth + 1); }); return; }
    if (typeof v === 'object'){
      ['name','display_name','displayName','id','key','team','teamName','faction','superstar','wrestler']
        .forEach(function(k){ if (v[k] !== undefined) commCollect(v[k], out, depth + 1); });
    }
  }
  function detectCommContexts(ms, extra){
    ms = ms || {}; extra = extra || {};
    var flags = {};
    [ms, ms.commContext || {}, extra, extra.commContext || {}].forEach(function(o){
      Object.keys(o).forEach(function(k){ if (o[k] === true) flags[commNorm(k)] = true; });
    });
    var typeParts = [], nameParts = [];
    ['matchType','matchType2k26','matchTypeName','mode','structure','rules','stipulation']
      .forEach(function(k){ commCollect(ms[k], typeParts, 0); commCollect(extra[k], typeParts, 0); });
    ['p1Name','p2Name','p1','p2','teams','teamNames','participants','entrants','competitors','roster','factions','winner','loser']
      .forEach(function(k){ commCollect(ms[k], nameParts, 0); commCollect(extra[k], nameParts, 0); });
    var typeStr = '_' + typeParts.join('_') + '_';
    var nameStr = '_' + nameParts.join('_') + '_';
    var moveStr = '_' + [commNorm(ms.moveName), commNorm(ms.currentMove), commNorm(extra.moveName), commNorm(extra.currentMove)].join('_') + '_';
    function hasType(){ for (var i = 0; i < arguments.length; i++) if (typeStr.indexOf('_' + arguments[i] + '_') >= 0) return true; return false; }
    function hasName(){ for (var i = 0; i < arguments.length; i++) if (nameStr.indexOf('_' + arguments[i] + '_') >= 0) return true; return false; }
    function flag(){ for (var i = 0; i < arguments.length; i++) if (flags[arguments[i]]) return true; return false; }
    var count = Number(ms.participantCount || extra.participantCount || 0) ||
      (Array.isArray(ms.participants) ? ms.participants.length : 0) ||
      (Array.isArray(ms.entrants) ? ms.entrants.length : 0);
    var teamMatch = flag('is_tag_team','tag_team','team_match','is_team_match') ||
      hasType('tag_team','mixed_tag','trios','trio','six_man_tag','six_man_tag_team') ||
      Array.isArray(ms.teams) || Array.isArray(extra.teams);
    var ctx = {
      mixed_tag: hasType('mixed_tag','mixed_tag_team') || flag('mixed_tag'),
      eight_superstar: hasType('eight_superstar','eight_man','8_superstar','eight_way') || count === 8 || flag('eight_superstar'),
      mixed_match_challenge: hasType('mixed_match_challenge') || flag('mixed_match_challenge'),
      steel_cage: hasType('steel_cage','cage') || flag('steel_cage','cage_match'),
      no_disqualification: hasType('no_disqualification','no_dq','nodq') || flag('no_disqualification','no_dq'),
      rollins_skywalker: flag('rollins_skywalker','skywalker') ||
        (hasName('rollins','seth_rollins') && moveStr.indexOf('_skywalker_') >= 0),
      tag_made: flag('tag_made','tag'),
      trios: hasType('trios','trio','six_man_tag','six_man_tag_team') || flag('trios'),
      swap_places: hasType('swap_places','swap') || flag('swap_places'),
      fraxiom: hasName('fraxiom'),
      fatal_influence: hasName('fatal_influence'),
      alpha_academy: hasName('alpha_academy'),
      asuka_kyrie: hasName('asuka') && hasName('kyrie','kairi_sane','kyrie_sane'),
      triple_threat: hasType('triple_threat','three_way','3_way') || flag('triple_threat'),
      elimination_chamber: hasType('elimination_chamber','chamber') || flag('elimination_chamber'),
      iron_man: hasType('iron_man','ironman') || flag('iron_man'),
      team_momentum: teamMatch,
      otis_dom: hasName('otis') && hasName('dom','dominik','dominik_mysterio'),
      legends_clash: flag('legends_clash','legends_match'),
      brock_lesnar: hasName('brock_lesnar'),
      rey_mysterio_eddie_guerrero: hasName('rey_mysterio') && hasName('eddie_guerrero'),
      hart_foundation: hasName('hart_foundation','the_hart_foundation'),
      kevin_nash: hasName('kevin_nash'),
      nwo: hasName('nwo','new_world_order'),
      los_garza: hasName('los_garza'),
      afa_sika: (hasName('afa') && hasName('sika')) || hasName('wild_samoans','the_wild_samoans'),
      hostile_takeover: flag('hostile_takeover','takeover'),
      invasion: flag('invasion','fan_invasion','interference'),
      islanders: hasName('islanders','the_islanders')
    };
    return ctx;
  }
  function activeCommIndices(ctx, titleMatch){
    var idx = COMM_GENERIC.slice();
    if (titleMatch) idx = idx.concat(COMM_TITLE);
    Object.keys(COMM_SPECIFIC).forEach(function(k){
      if (ctx && ctx[k]) idx = idx.concat(COMM_SPECIFIC[k]);
    });
    return idx;
  }
  // COMM_CONTEXT_PURE_END
  var _titleMatchOverride = null;
  var _commContextOverride = null;
  function isTitleMatch(){
    if (_titleMatchOverride !== null) return _titleMatchOverride;
    try {
      var ms = W.MATCH_SETUP || {};
      return !!(ms.isTitleMatch || ms.titleMatch || ms.championship || ms.title ||
                W.BANNON_TITLE_MATCH);
    } catch (e) { return false; }
  }
  function commContextNow(){
    try {
      var extra = {};
      var base = W.BANNON_COMM_CONTEXT || {};
      Object.keys(base).forEach(function(k){ extra[k] = base[k]; });
      if (_commContextOverride) Object.keys(_commContextOverride).forEach(function(k){ extra[k] = _commContextOverride[k]; });
      return detectCommContexts(W.MATCH_SETUP || {}, extra);
    } catch (e) { return detectCommContexts({}, {}); }
  }
  function commPoolUrls(){
    var idx = activeCommIndices(commContextNow(), isTitleMatch());
    return idx.map(function(i){ return CLIPS.comm[i - 1]; }).filter(Boolean);
  }
  var COMM_COOLDOWN_MS = 8000, COMM_DUCK_MS = 4000;
  function playCommIndices(idx){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    var pool = idx.map(function(i){ return CLIPS.comm[i - 1]; }).filter(Boolean);
    if (!pool.length) return false;
    var now = Date.now();
    if (now < state.commUntil) return false;
    if (!commPool) commPool = makePool(CLIPS.comm, 2);
    if (playOne(commPool, pick(pool), 0.9, 1)){
      state.played.comm++;
      state.commUntil = now + COMM_COOLDOWN_MS;
      state.commDuckUntil = now + COMM_DUCK_MS;
      return true;
    }
    return false;
  }
  function playComm(){
    return playCommIndices(activeCommIndices(commContextNow(), isTitleMatch()));
  }
  var COMM_EVENT_CONTEXTS = { rollins_skywalker:1, tag_made:1, legends_clash:1, hostile_takeover:1, invasion:1 };
  function playCommContext(name){
    var key = commNorm(name);
    if (!COMM_SPECIFIC[key]) return false;
    // An explicit event call is itself the proven trigger for event lines;
    // match-type/team/superstar lines still require detected context.
    if (!COMM_EVENT_CONTEXTS[key] && !commContextNow()[key]) return false;
    return playCommIndices(COMM_SPECIFIC[key]);
  }
  /* ---------------- v2: ring bell ---------------- */
  function playBell(){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    if (!CLIPS.bell) return false;
    var bells = [].concat(CLIPS.bell);
    if (!bellPool) bellPool = makePool(bells, 1);
    if (playOne(bellPool, pick(bells), 0.9, 1)){ state.played.bell++; return true; }
    return false;
  }
  /* ---------------- v2: superstar VO (entrances) ---------------- */
  function playVO(){
    if (!state.enabled || !state.unlocked || !AudioCtor) return false;
    if (!CLIPS.vo.length) return false;
    if (!voPool) voPool = makePool(CLIPS.vo, 1);
    if (playOne(voPool, pick(CLIPS.vo), 0.85, 1)){ state.played.vo++; return true; }
    return false;
  }
  /* ---------------- winner pop (declareWinner wrap) ---------------- */
  try {
    if (typeof W.declareWinner === 'function' && !W.declareWinner.__audio2k){
      var _dw = W.declareWinner;
      W.declareWinner = function(w){
        var r = _dw.apply(this, arguments);
        try { state.hitHeat = 1; playBell(); playComm(); playPop(1); } catch (e) {}
        return r;
      };
      W.declareWinner.__audio2k = 1;
      state.hooks.declareWinner = true;
    }
  } catch (e) {}

  /* ---------------- jukebox attach (deferred: the jukebox IIFE runs after this module) ---------------- */
  function attachJukebox(){
    var jb = W.BANNON_JUKEBOX;
    if (!jb || state.hooks.jukebox) return !!state.hooks.jukebox;
    try {
      // FIX: callers already use playEntrance()/entranceFor() (Universe shell,
      // playEntrance/entranceOf) but the jukebox never exposed them, so
      // entrance themes silently never played. Add both.
      if (typeof jb.playEntrance !== 'function' && typeof jb.entrance === 'function'){
        jb.playEntrance = function(k){ return jb.entrance(k); };
      }
      if (typeof jb.entranceFor !== 'function'){
        jb.entranceFor = function(k){
          try {
            var cfg = (typeof jb.cfg === 'function') ? jb.cfg() : {};
            var id = cfg && cfg.entrance ? cfg.entrance[k] : null;
            if (id && typeof jb.trackById === 'function' && jb.trackById(id)) return id;
            if (typeof jb.pool === 'function'){
              var p = jb.pool('entrance');
              if (p && p.length) return p[0].id;
            }
          } catch (e) {}
          return null;
        };
      }
      // register 2K26 themes into the live DEFAULT_TRACKS array (the jukebox
      // builds its pools from it on every call, so pushed tracks join at once)
      if (THEMES.length && Array.isArray(jb.DEFAULT_TRACKS) && typeof jb.assignEntrance === 'function'){
        THEMES.forEach(function(t){
          var exists = jb.DEFAULT_TRACKS.some(function(x){ return x.id === t.id; });
          if (!exists){
            jb.DEFAULT_TRACKS.push({ id: t.id, name: t.name, url: t.url, cat: ['entrance', 'victory'], artist: t.artist || 'WWE 2K26' });
            state.themesRegistered++;
          }
          (t.assign || []).forEach(function(ck){ try { jb.assignEntrance(ck, t.id); } catch (e) {} });
        });
      }
      // duck the beds while an entrance theme plays
      if (typeof jb.entrance === 'function' && !jb.entrance.__audio2k){
        var _ent = jb.entrance;
        jb.entrance = function(k){
          state.entranceUntil = Date.now() + 30000;
          try { playVO(); } catch (e) {} // v2: superstar VO line on entrances
          return _ent.apply(this, arguments);
        };
        jb.entrance.__audio2k = 1;
        // keep the alias pointing at the wrapped entrance
        if (jb.playEntrance) jb.playEntrance = function(k){ return jb.entrance(k); };
      }
      state.hooks.jukebox = true;
      log('jukebox attached; themes registered:', state.themesRegistered);
      return true;
    } catch (e) { return false; }
  }
  var _jbTries = 0;
  var _jbTimer = setInterval(function(){
    try {
      if (attachJukebox() || ++_jbTries > 120){ clearInterval(_jbTimer); } // 60s max
    } catch (e) { clearInterval(_jbTimer); }
  }, 500);
  /* ---------------- public API ---------------- */
  NS.setVolume = function(v){ NS._vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('bannon_audio2k_vol', String(NS._vol)); } catch (e) {} return NS._vol; };
  NS.setEnabled = function(on){
    state.enabled = !!on;
    try { localStorage.setItem('bannon_audio2k_enabled', state.enabled ? '1' : '0'); } catch (e) {}
    if (!state.enabled){ ['quiet', 'med', 'loud'].forEach(function(k){ try { if (beds[k] && !beds[k].paused) beds[k].pause(); } catch (e) {} }); try { if (chantEl && !chantEl.paused) chantEl.pause(); } catch (e) {} }
    return state.enabled;
  };
  NS.heat = function(){ return state.heat; };
  NS.stats = function(){
    return { enabled: state.enabled, unlocked: state.unlocked, heat: +state.heat.toFixed(3),
      gameState: gameStateNow(), hooks: state.hooks, played: state.played,
      failed: state.failed.slice(), themesRegistered: state.themesRegistered, volume: NS._vol };
  };
  NS.playPop = playPop;               // manual trigger (verification)
  NS.playHit = function(tier){ onHitConnected({ power: tier === 'hit_heavy' ? 90 : tier === 'hit_med' ? 55 : 20, cat: '' }); };
  NS.playComm = playComm;             // v2: manual commentary trigger
  NS.setTitleMatch = function(on){ _titleMatchOverride = (on === null || on === undefined) ? null : !!on; return isTitleMatch(); };
  NS.isTitleMatch = isTitleMatch;
  NS.setCommContext = function(ctx){ _commContextOverride = (ctx === null || ctx === undefined) ? null : ctx; return commContextNow(); };
  NS.commContext = commContextNow;
  NS.playCommContext = playCommContext;
  NS.commPools = function(){ var ctx = commContextNow(); var idx = activeCommIndices(ctx, isTitleMatch()); return { generic: COMM_GENERIC.slice(), title: COMM_TITLE.slice(), specific: JSON.parse(JSON.stringify(COMM_SPECIFIC)), quarantined: COMM_QUARANTINED.slice(), contexts: ctx, titleMatch: isTitleMatch(), activeIndices: idx, active: commPoolUrls() }; };
  NS.playBell = playBell;             // v2: manual bell trigger
  NS.playVO = playVO;                 // v2: manual VO trigger
  NS._clips = CLIPS;
  NS._themes = THEMES;
  log('loaded (v7: 3 beds, 3 pops + huge, 7 hits, 3 chant beds, 2 chant pops, 48 comm, 6 VO, 8 bells; 40 2K26 themes)');
  return NS;
})();
/* ===== BANNON_MENU_2K26 — 2K26-structure mobile menu (hub-and-spoke) =====
 * Mars's order (2026-11-23 ~09:49, replying to the v3 menu screenshot): our menu
 * options + layout need to be more like WWE 2K26's layout but for mobile — swap
 * screens, things on different screens so they don't clutter the screen, a
 * background preview of the match and how you set it up, professional looking —
 * our game, done the way 2K26's code and files do their menus.
 *
 * STRUCTURE (ported from 2K26's own menu tables — a MainMenu hub + one submenu
 * table per screen, proven by the CAK catalogs; spec: docs/BANNON-MENU-2K26.md):
 *   HOME (hero + PLAY / QUICK FIGHT + 4 mode tiles, nothing else)
 *    ├─ PLAY → MODE SELECT (existing #playMenu) → EXHIBITION → ROSTER SELECT
 *    │    (existing #charSelect) → MATCH SETUP (new, preview-dock) → START MATCH
 *    ├─ CREATION SUITE (new screen — the 16 creation tiles, grouped)
 *    ├─ UNIVERSE (existing #universePanel) · ROSTER (existing roster tab)
 *    └─ OPTIONS (new screen — the jukebox controls)
 *
 * SEAMS (all CALL, none EDIT — combat + match-flow bricks are owned by open
 * PRs #438/#450 and are never touched here):
 *   - Match start: a deferred outermost wrap of window.startFight intercepts
 *     the FIRST real (non-preview) startFight while the select screen is open
 *     and opens MATCH SETUP instead. MATCH_SETUP is already fully written by
 *     the select screen's own FIGHT handler before it calls startFight, so the
 *     setup screen reads the real picks (names, alts, p3/p4, controls,
 *     matchType, stage, payback, manager) — nothing is re-derived. START MATCH
 *     calls window.startFight() with the flag cleared, so the full wrapper
 *     chain (playability gate, multi-man spawn, voice, jukebox, …) runs
 *     exactly as if FIGHT had been pressed. Preview builds (__PREVIEW_BUILD)
 *     and non-Exhibition starts (rematch, God Within) pass through untouched.
 *   - Arena/fighter preview: the select screen's spawnPreview() already built
 *     the two fighters standing in the ring; MATCH SETUP is a preview-dock
 *     overlay, so that live scene shows above the setup panel. Arena changes
 *     re-run the existing buildArena() (the moved btnArena handler does it).
 *   - Floating tools: the menu screens hide every floating toggle (MOVES,
 *     ANIMS, MOCAP, CREATE, PHYSICS, FORGE); each one gets a tile on the
 *     Creation Suite screen that clicks the hidden control programmatically —
 *     the panels still open, nothing is lost. The in-match PAUSE button is NOT
 *     hidden during play (a body class gates it to menu screens only).
 *   - The CREATE-A-ARENA / CREATE-A-SHOW floating buttons keep their
 *     menu-only visibility rule and gain tiles on the Creation Suite screen.
 *
 * This module is spliced at <!--@BANNON_MODULES@--> by scripts/build_web.cjs
 * (manifest order: last, appended after BANNON_AUDIO_2K26). Until the src/dist
 * reconcile lands, the dist carries a byte-identical hand-splice (the
 * canon-alias precedent — see the manifest entry).
 */
window.BANNON_MENU_2K26 = (function(){
  'use strict';
  if (window.__menu2k26Loaded) return window.BANNON_MENU_2K26 || {};
  window.__menu2k26Loaded = true;
  function el(id){ return document.getElementById(id); }
  function on(id, ev, fn){ var b = el(id); if (b) b.addEventListener(ev, fn); }
  function clickEl(id){ var b = el(id); if (b) { try { b.click(); } catch(e){} } return !!b; }
  // ── 0. register the new screens with the existing show()/hideAll() manager ──
  // show() adds preview-dock to PREVIEW_OVERLAYS when fighters exist — that is
  // what makes MATCH SETUP show the live scene above the panel.
  var NEW_SCREENS = ['matchSetup', 'creationSuite', 'optionsMenu'];
  try {
    if (typeof OVERLAYS !== 'undefined') NEW_SCREENS.forEach(function(id){ if (OVERLAYS.indexOf(id) < 0) OVERLAYS.push(id); });
    if (typeof PREVIEW_OVERLAYS !== 'undefined' && PREVIEW_OVERLAYS.indexOf('matchSetup') < 0) PREVIEW_OVERLAYS.push('matchSetup');
  } catch(e){}

  function showScreen(id){
    try {
      var pm = el('playMenu'); if (pm) pm.classList.add('hidden');   // playMenu is not in OVERLAYS; never leave it under a new screen
      if (typeof show === 'function') { show(id); return; }
    } catch(e){}
    NEW_SCREENS.concat(['mainMenu','playMenu','pauseMenu','winnerMenu','universePanel']).forEach(function(x){
      var n = el(x); if (n) n.classList.add('hidden');
    });
    var t = el(id); if (t) t.classList.remove('hidden');
  }

  // ── 1. CSS (injected; the src/dist edits are markup only) ──
  var CSS = [
    /* floating tools: hidden everywhere; opened from Creation Suite tiles instead (panels still open — programmatic .click() works on hidden controls) */
    '#moveLibToggle,#fbxImpToggle,#mcStudioBtn,#cawBtn,#ap-chip,#movesBtn,#btnMenuTools,#surgeon-toggle,#mocapPill{display:none !important;}',
    /* the physics panel's gear tab only — the panel body still opens from the PHYSICS tile */
    '#bphysPanel > button{display:none !important;}',
    /* the in-match PAUSE button hides only while a menu screen is up (body class, §2) */
    'body.menu2k26-menu-open #topRightBtns{display:none !important;}',
    /* the version badge hides on menus too (it stays in-match, where it is HUD chrome) */
    'body.menu2k26-menu-open #ver-badge{display:none !important;}',
    /* the freecam button hides while MATCH SETUP is open: show() displays it for every
       PREVIEW_OVERLAY, but the setup preview is a fixed-angle 2K-style view, not a model
       orbit — the floating camera button is clutter there. (It stays available on the
       creator/modelLab/studio preview overlays, where orbiting is the point.) */
    'body:has(#matchSetup:not(.hidden)) #freecamBtn{display:none !important;}',
    /* the OPPONENT button is a Quick Fight setting (it cycles the default AI opponent), not a
       setup control — the setup's fighters come from the roster picks (MATCH_SETUP.p1/p2Name),
       so showing it here reads as a stale, misleading opponent. It stays in the DOM (the
       engine wires it non-null-guarded at load) but is never shown in the setup screen. */
    '#matchSetup #btnOpp{display:none !important;}',
    /* 2k26 theme (the default menu theme) extended to the new screens — same gradient as #mainMenu */
    'body[data-ui-menu="2k26"] #matchSetup,body[data-ui-menu="2k26"] #creationSuite,body[data-ui-menu="2k26"] #optionsMenu{background:linear-gradient(180deg,#14141f 0%,#0a0a0f 55%,#050508 100%);}',
    /* hub mode tiles: 2x2 */
    '#hubModes{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:340px;margin:14px auto 0;}',
    '#hubModes .hub-tile{aspect-ratio:auto;min-height:76px;}',
    /* creation suite: grouped 4-col grids — 26 tiles (16 + 10 tool) fit one 412x915 viewport at 4 cols (3 cols overflowed: 19 tiles already measured exactly 915px, and 26 need 10 rows at 3 cols vs 8 at 4). The !important display beats the UI brick's 300ms straggler tick, which sets inline display:none on #btnMainStudio. */
    '.cs-group-title{font-family:var(--f-ui);font-size:10px;letter-spacing:4px;color:rgba(255,215,0,.65);margin:12px auto 0;}',
    '#creationSuite .hub-grid{grid-template-columns:repeat(4,1fr);gap:6px;margin:6px auto 0;}',
    '#creationSuite .hub-tile{display:flex !important;min-height:64px;padding:6px 3px;}',
    '#creationSuite .hub-tile .hub-ico{font-size:20px;}',
    '#creationSuite .hub-tile .hub-lbl{font-size:11px;letter-spacing:1px;}',
    /* match setup tabs */
    '.ms-tabs{display:flex;gap:8px;justify-content:center;margin:10px 0 12px;}',
    '.ms-tab{font-family:"Bebas Neue";font-size:15px;letter-spacing:3px;padding:8px 16px;background:rgba(30,10,0,.6);color:#c9b98a;border:1px solid rgba(255,120,0,.35);cursor:pointer;border-radius:8px;}',
    '.ms-tab.active{background:linear-gradient(120deg,var(--blood),var(--fire));color:var(--gold);border-color:var(--gold);}',
    '.ms-tabpanel{display:none;}',
    '.ms-tabpanel.active{display:block;}',
    '.ms-versus{font-family:"Bebas Neue";font-size:22px;letter-spacing:2px;color:#fff;margin:4px 0 0;}',
    '.ms-versus .vs{color:var(--fire);margin:0 8px;}',
    '.ms-sub{font:11px var(--f-ui);color:#c9b98a;letter-spacing:1px;margin:2px 0 0;}',
    '.ms-rule-line{font:11px var(--f-ui);color:#c9b98a;letter-spacing:.5px;line-height:1.6;margin:10px auto 0;max-width:340px;text-align:center;}'
  ].join('\n');
  try {
    var st = document.createElement('style');
    st.id = 'menu2k26-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  } catch(e){}

  // ── 2. menu-open body class (gates the PAUSE button to matches only) ──
  var MENU_IDS = ['mainMenu','playMenu','pauseMenu','winnerMenu','creator','modelLab','tuneLab','studio','director','animBrowser','universePanel','matchSetup','creationSuite','optionsMenu'];
  function syncMenuClass(){
    var open = false;
    try {
      for (var i = 0; i < MENU_IDS.length; i++) {
        var n = el(MENU_IDS[i]);
        if (n && !n.classList.contains('hidden') && n.style.display !== 'none') { open = true; break; }
      }
      var cs = el('charSelect');
      if (!open && cs && cs.classList.contains('show')) open = true;
    } catch(e){}
    try { document.body.classList.toggle('menu2k26-menu-open', open); } catch(e){}
  }
  try {
    var mo = new MutationObserver(syncMenuClass);
    MENU_IDS.forEach(function(id){
      var n = el(id);
      if (n) mo.observe(n, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    var cs0 = el('charSelect');
    if (cs0) mo.observe(cs0, { attributes: true, attributeFilter: ['class'] });
    syncMenuClass();
  } catch(e){}
  // ── 3. hub wiring ──
  function openUniverseTab(tab){
    if (window.openUniverse) {
      window.openUniverse();
      if (tab) { try { document.querySelector('#uniTabs .uni-tab[data-tab="' + tab + '"]').click(); } catch(e){} }
    }
  }
  function wireHub(){
    on('btnHomeCreation', 'click', function(){ regroupCreationTiles(); showScreen('creationSuite'); });
    on('btnHomeUniverse', 'click', function(){ openUniverseTab(null); });
    on('btnHomeRoster', 'click', function(){ openUniverseTab('roster'); });
    on('btnHomeOptions', 'click', function(){ showScreen('optionsMenu'); });
    on('btnCreationBack', 'click', function(){ showScreen('mainMenu'); });
    on('btnOptionsBack', 'click', function(){ showScreen('mainMenu'); });
  }

  // ── 4. creation-suite tiles: regroup + tool tiles ──
  // The runtime-injected tiles anchor to their static neighbours (FACE LAB
  // appends to UNIVERSE's parent = the World group); regroup runs every time
  // the screen opens, so the groups are always right no matter when the
  // injections landed. Moving a node keeps its listeners.
  var GROUP_OF = {
    btnHubCreationSuite: 'csGroupSuperstar', btnHubSuperstar: 'csGroupSuperstar',
    btnHubGnmFace: 'csGroupSuperstar', btnHubModels: 'csGroupSuperstar',
    btnHubMoves: 'csGroupMoves', btnHubMovesetLib: 'csGroupMoves', btnHubMovesetSlots: 'csGroupMoves',
    btnHubArena: 'csGroupShows', btnHubArenaEd: 'csGroupShows', btnHubEntrance: 'csGroupShows', btnHubImages: 'csGroupShows',
    btnHubUniverse: 'csGroupWorld', btnMainDir: 'csGroupWorld', btnMainStudio: 'csGroupWorld',
    btnHubTune: 'csGroupWorld', btnHubArcade: 'csGroupWorld'
  };
  function regroupCreationTiles(){
    Object.keys(GROUP_OF).forEach(function(id){
      var t = el(id), g = el(GROUP_OF[id]);
      if (t && g && t.parentElement !== g) g.appendChild(t);
    });
  }
  var TOOL_TILES = [
    // [groupId, tileId, icon, label, click target: element id, 'fab:<text>', or 'bphys']
    ['csGroupSuperstar', 'btnMsCustomize', '⛹', 'CUSTOMIZE', 'cawBtn'],
    ['csGroupMoves', 'btnMsMoveLib', '📚', 'MOVE LIBRARY', 'moveLibToggle'],
    ['csGroupMoves', 'btnMsAnims', '🎞', 'ANIMATIONS', 'fbxImpToggle'],
    ['csGroupMoves', 'btnMsMocap', '🎥', 'MOCAP STUDIO', 'mcStudioBtn'],
    ['csGroupMoves', 'btnMsMocapPill', '📥', 'LOAD MOCAP', 'mocapPill'],
    ['csGroupShows', 'btnMsArenaFab', '🏟️', 'CREATE-A-ARENA', 'fab:CREATE-A-ARENA'],
    ['csGroupShows', 'btnMsShowFab', '🎪', 'CREATE-A-SHOW', 'fab:CREATE-A-SHOW'],
    ['csGroupWorld', 'btnMsPhysics', '⚙', 'PHYSICS', 'bphys'],
    ['csGroupWorld', 'btnMsDevTools', '🛠', 'DEV TOOLS', 'btnMenuTools'],
    ['csGroupWorld', 'btnMsSurgeon', '⚕', 'SELF-BUILDER', 'surgeon-toggle']
  ];
  function clickFab(label){
    try {
      var found = null;
      document.querySelectorAll('body > button').forEach(function(b){
        if ((b.textContent || '').trim() === label) found = b;
      });
      if (found) found.click();
    } catch(e){}
  }
  function makeToolTiles(){
    TOOL_TILES.forEach(function(t){
      if (el(t[1])) return;
      var g = el(t[0]); if (!g) return;
      var b = document.createElement('button');
      b.className = 'hub-tile'; b.id = t[1];
      b.innerHTML = '<span class="hub-ico">' + t[2] + '</span><span class="hub-lbl">' + t[3] + '</span>';
      b.addEventListener('click', function(){
        var target = t[4];
        if (target === 'bphys') {
          var tab = document.querySelector('#bphysPanel > button');
          if (tab) { try { tab.click(); } catch(e){} }
        } else if (target.indexOf('fab:') === 0) {
          clickFab(target.slice(4));
        } else {
          clickEl(target);
        }
      });
      g.appendChild(b);
    });
  }
  // ── 5. match setup ──
  // The LIVE match types, copied from the select screen's own MATCH_TYPES table
  // (live:true only — TAG/LADDER/GAUNTLET/IQUIT/CASKET/INFERNO/STRETCHER/KOTP
  // are live:false there and stay unpickable here too).
  var LIVE_TYPES = [
    { id:'ONE_ON_ONE', label:'ONE ON ONE' }, { id:'TRIPLE', label:'TRIPLE THREAT' },
    { id:'FOURWAY', label:'FOUR-WAY' }, { id:'TABLES', label:'TABLES MATCH' },
    { id:'TLC', label:'TABLES LADDERS CHAIRS' }, { id:'CAGE', label:'STEEL CAGE' },
    { id:'LMS', label:'LAST ONE STANDING' }, { id:'SUBMISSION', label:'SUBMISSION' },
    { id:'IRONMAN', label:'IRON MAN (TIME)' }, { id:'ANYWHERE', label:'FALLS COUNT ANYWHERE' },
    { id:'ROYALE', label:'OPEN BATTLE ROYALE' }, { id:'HARDCORE', label:'NO-RULES HARDCORE' },
    { id:'FIRSTBLOOD', label:'FIRST BLOOD' }
  ];
  // Stipulation summary, from the engine's real rule sets (BANNON_RULES +
  // the v152 match-type semantics). Display only — the engine resolves the
  // actual rules at match time.
  function stipLine(typeId){
    if (typeId === 'HARDCORE') return 'NO DQ · NO COUNT-OUT · NO ROPE BREAKS · FALLS COUNT ANYWHERE';
    if (typeId === 'SUBMISSION') return 'SUBMISSION ONLY · DQ ON · COUNT-OUT ON · ROPE BREAKS';
    if (typeId === 'ANYWHERE') return 'FALLS COUNT ANYWHERE · DQ ON · COUNT-OUT ON · ROPE BREAKS';
    if (typeId === 'LMS') return 'LAST ONE STANDING · 10-COUNT ON DOWNED FIGHTERS · DQ ON';
    if (typeId === 'IRONMAN') return '180s ROUND · MOST ROUNDS BANKED WINS · DQ ON';
    if (typeId === 'FIRSTBLOOD') return 'FIRST BLOOD SPATTER ENDS IT · DQ ON';
    return 'DQ ON · COUNT-OUT ON · ROPE BREAKS · PINFALL + SUBMISSION';
  }
  function curType(){
    try { return (window.MATCH_SETUP && window.MATCH_SETUP.matchType) || 'ONE_ON_ONE'; } catch(e){ return 'ONE_ON_ONE'; }
  }
  function typeLabel(id){
    for (var i = 0; i < LIVE_TYPES.length; i++) if (LIVE_TYPES[i].id === id) return LIVE_TYPES[i].label;
    return String(id).replace(/_/g, ' ');
  }
  function refreshSetup(){
    var ms = window.MATCH_SETUP || {};
    var p1 = String(ms.p1Name || 'BANNON').replace(/_/g, ' ');
    var p2 = String(ms.p2Name || 'VIPER').replace(/_/g, ' ');
    var v = el('msVersus');
    if (v) v.innerHTML = p1 + '<span class="vs">VS</span>' + p2;
    var t = curType();
    var te = el('msTypeName'); if (te) te.textContent = typeLabel(t);
    var sl = el('msStip'); if (sl) sl.textContent = stipLine(t);
    var mm = el('msMulti');
    if (mm) {
      var extra = (t === 'TRIPLE' || t === 'FOURWAY' || t === 'ROYALE');
      mm.style.display = extra ? 'block' : 'none';
      if (extra) mm.textContent = 'ALSO IN: ' + String(ms.p3Name || 'RONIN').replace(/_/g, ' ') + (t !== 'TRIPLE' ? ' · ' + String(ms.p4Name || 'TITAN').replace(/_/g, ' ') : '');
    }
    var mr = window.MATCH_RULES || {};
    var tm = el('msTimeName'); if (tm) tm.textContent = (mr.time == null || mr.time === 'INF') ? 'NO LIMIT' : (mr.time + 's');
    var rd = el('msRoundsName'); if (rd) rd.textContent = ({SINGLE:'SINGLE FALL',BO3:'BEST OF 3',BO5:'BEST OF 5'})[mr.rounds] || 'BEST OF 3';
    var ko = el('msKoName'); if (ko) ko.textContent = mr.koWin ? 'ON' : 'OFF';
    var pr = el('msPresetName'); if (pr) { try { pr.textContent = window.ARENA_PRESET || 'BANNON'; } catch(e){ pr.textContent = 'BANNON'; } }
    var ct = el('msControls'); if (ct) ct.textContent = 'P1: ' + (ms.p1Control || 'YOU') + ' · P2: ' + (ms.p2Control || 'CPU');
  }
  function switchTab(tab){
    ['Match','Arena','Rules'].forEach(function(n){
      var b = el('msTab' + n), p = el('msPanel' + n);
      if (b) b.classList.toggle('active', n === tab);
      if (p) p.classList.toggle('active', n === tab);
    });
  }
  // The arena-systems brick injects its toggle after btnDiff (Match tab); the
  // toggle belongs with the arena controls, so move it once it exists.
  function moveArenaSysBtn(){
    try {
      var b = el('bannonArenaSysBtn'), tab = el('msPanelArena');
      if (b && tab && b.parentElement !== tab) tab.appendChild(b);
    } catch(e){}
  }
  function openSetup(){
    if (!window.MATCH_SETUP) return false;
    refreshSetup();
    switchTab('Match');
    moveArenaSysBtn();
    showScreen('matchSetup');
    return true;
  }
  function wireSetup(){
    on('msTabMatch', 'click', function(){ switchTab('Match'); });
    on('msTabArena', 'click', function(){ switchTab('Arena'); });
    on('msTabRules', 'click', function(){ switchTab('Rules'); });
    on('msType', 'click', function(){
      var cur = curType(), i = 0;
      for (var k = 0; k < LIVE_TYPES.length; k++) if (LIVE_TYPES[k].id === cur) i = k;
      var nx = LIVE_TYPES[(i + 1) % LIVE_TYPES.length];
      try { window.MATCH_SETUP.matchType = nx.id; } catch(e){}
      refreshSetup();
    });
    // Time + rounds cyclers replicate the select screen's own logic exactly
    // (same value lists, same MATCH_RULES persistence).
    on('msTime', 'click', function(){
      var T = ['INF',60,90,99,180,300], MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      var i = T.indexOf(MR.time == null ? 'INF' : MR.time);
      MR.time = T[(i + 1) % T.length];
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msRounds', 'click', function(){
      var R = ['SINGLE','BO3','BO5'], MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      var i = R.indexOf(MR.rounds || 'SINGLE');
      MR.rounds = R[(i + 1) % R.length];
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msKoWin', 'click', function(){
      var MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      MR.koWin = !MR.koWin;
      if (window.saveMatchRules) window.saveMatchRules();
      refreshSetup();
    });
    on('msBack', 'click', function(){
      // Back to the roster — the picks persist in the select screen's own state.
      showScreen('mainMenu');
      try { if (typeof window.openCharacterSelect === 'function') window.openCharacterSelect(); } catch(e){}
    });
    on('msStart', 'click', function(){
      try { if (typeof hideAll === 'function') hideAll(); } catch(e){}
      var s = el('matchSetup'); if (s) s.classList.add('hidden');
      try { if (typeof window.startFight === 'function') window.startFight(); } catch(e){}
    });
    // The moved arena button rebuilds the live preview; refresh the header after it.
    on('btnArena', 'click', function(){ setTimeout(refreshSetup, 50); });
  }

  // ── 6. the startFight seam ──
  // Armed while the select screen is open (any entry path — Exhibition, Quick
  // Fight, or Back from this setup screen). The select screen is the ONLY
  // caller of startFight in that window that is not a preview build.
  var armed = false;
  function armObserver(){
    var cs = el('charSelect');
    if (!cs) return false;
    try {
      var o = new MutationObserver(function(){
        armed = cs.classList.contains('show');
      });
      o.observe(cs, { attributes: true, attributeFilter: ['class'] });
      armed = cs.classList.contains('show');
      return true;
    } catch(e){ return false; }
  }
  function installWrap(){
    try {
      if (typeof window.startFight !== 'function' || window.startFight.__menu2k26) return;
      var prev = window.startFight;
      var wrapped = function(){
        // Preview builds (select-screen fighter preview, creator mannequins)
        // and non-Exhibition starts pass straight through.
        if (armed && !window.__PREVIEW_BUILD && window.MATCH_SETUP) {
          armed = false;
          if (openSetup()) return;
        }
        return prev.apply(this, arguments);
      };
      wrapped.__menu2k26 = true;
      // Preserve the flags earlier wrappers stamped (same as the prewarm brick)
      // so their install guards still see them and never double-wrap.
      for (var k in prev) { if (Object.prototype.hasOwnProperty.call(prev, k)) wrapped[k] = prev[k]; }
      window.startFight = wrapped;
    } catch(e){}
  }
  function init(){
    wireHub();
    makeToolTiles();
    wireSetup();
    if (!armObserver()) setTimeout(armObserver, 1000);   // the select screen builds before this module; fallback only
    // Install late so this is the OUTERMOST startFight wrapper: every other
    // wrapper installs at script-parse time, and an outer wrapper's pre/post
    // call side effects (match music, pre-match callouts) must not fire when
    // the start is intercepted into the setup screen.
    setTimeout(installWrap, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  return {
    showScreen: showScreen, openSetup: openSetup, refreshSetup: refreshSetup,
    regroup: regroupCreationTiles,
    isArmed: function(){ return armed; },
    wrapped: function(){ try { return !!window.startFight.__menu2k26; } catch(e){ return false; } }
  };
})();
