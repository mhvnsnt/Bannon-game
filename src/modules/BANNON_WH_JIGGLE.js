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
