// === BANNON_WH_CLOTH_HAIR — BEGIN ===
// Hair + cloth facade over the XPBD engine — VerletSystem compat, ClothSheet capes/skirts, HairChain strands, pipeline auto-attach.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/cloth-hair.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_CLOTH_HAIR_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_CLOTH_HAIR){ try{ console.warn('[BANNON_WH_CLOTH_HAIR] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_CLOTH_HAIR_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_CLOTH_HAIR = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import { XPBDSolver, buildSheet, buildChain, writePositions, CLOTH_LOD_DIST } from './fx/cloth.js') --- */
/* HARD dependency: this facade is useless without the XPBD engine, so a
   missing BANNON_WH_CLOTH_XPBD installs the stub instead of half a module. */
var _XPBD = W.BANNON_WH_CLOTH_XPBD || null;
if (!_XPBD || !_XPBD.XPBDSolver || !_XPBD.buildSheet || !_XPBD.buildChain || !_XPBD.writePositions) { _installStub('xpbd-missing'); return; }
var XPBDSolver = _XPBD.XPBDSolver;
var buildSheet = _XPBD.buildSheet;
var buildChain = _XPBD.buildChain;
var writePositions = _XPBD.writePositions;
var CLOTH_LOD_DIST = _XPBD.CLOTH_LOD_DIST;
/* ============================================================
   WESTERN HEART — Hair + Cloth Physics (browser/Three.js)
   Teardown source: DOA/SF cloth-sim approaches. The teardowns document
   the DESIGN (soft-body secondary motion on hair/costumes) but no
   implementation-level cloth code survived extraction — so this module
   implements the industry-standard approach those games use, adapted for
   the browser.

   Solver (2026-10-23 upgrade): the verlet core below is now a thin
   compatibility facade over game/js/fx/cloth.js — a real XPBD solver
   (ported from jspdown/cloth, MIT) with compliance-based fabric
   stiffness, stretch + bend constraints from mesh topology, and
   graph-colored Gauss-Seidel solving. Public API unchanged:
   VerletSystem / ClothSheet / HairChain / autoAttachCloth keep their
   signatures, so fighter-depth.js and the whole roster pick up the
   upgrade with zero call-site changes.
   Performance (browser-first):
     • Fixed-substep XPBD, typed arrays, particle BUDGETS.
     • Distance LOD: sim sleeps beyond CLOTH_LOD_DIST, resumes on approach.
     • Colliders are analytic spheres/capsules (no mesh collision).
   Pipeline wiring: character pipeline tags meshes via glTF extras ->
   THREE userData.whCloth = { kind:'cloth'|'hair', ...params }. Tag in
   Blender with a custom property `wh_cloth` on the object; the intake
   pipeline copies extras -> userData. autoAttachCloth(scene) finds them.
   ============================================================ */


const CLOTH_SUBSTEPS = 2;
const CLOTH_MAX_PARTICLES = 900; // per-system budget

/* ---------- XPBD core (facade over game/js/fx/cloth.js) ----------
   Same public surface as the old verlet core (addParticle,
   addConstraint, step, pos/prev/invMass/count/constraints, gravity,
   damping, wind) so existing call sites keep working; the physics
   underneath is now XPBD with graph-colored constraint solving. */
class VerletSystem {
  constructor(maxParticles) {
    const n = Math.min(maxParticles, CLOTH_MAX_PARTICLES);
    this.n = n;
    this._solver = new XPBDSolver(n, { substeps: CLOTH_SUBSTEPS, damping: 0.985 });
    this.prev = new Float32Array(n * 3); // compat: pos at previous step
    this.constraints = []; // [ia, ib, rest] — introspection only
    this.gravity = -9.8;
    this.damping = 0.985;
    this.wind = { x: 0, y: 0, z: 0, t: 0 };
  }
  get pos() { return this._solver.pos; }
  get invMass() { return this._solver.invMass; }
  get count() { return this._solver.count; }
  addParticle(x, y, z, invMass = 1) {
    const i = this._solver.addParticle(x, y, z, invMass);
    this.prev.set([x, y, z], i * 3);
    return i;
  }
  addConstraint(a, b, rest = -1) {
    const s = this._solver;
    if (rest < 0) {
      const dx = s.pos[b*3]-s.pos[a*3], dy = s.pos[b*3+1]-s.pos[a*3+1], dz = s.pos[b*3+2]-s.pos[a*3+2];
      rest = Math.sqrt(dx*dx + dy*dy + dz*dz);
    }
    this.constraints.push([a, b, rest]);
    // rigid (compliance 0), matching the old solver's inextensible links
    return s.addConstraint(a, b, 0, rest);
  }
  step(dt, colliders = []) {
    const s = this._solver;
    this.prev.set(s.pos.subarray(0, s.count * 3));
    s.gravity = this.gravity;
    s.damping = this.damping;
    s.wind.x = this.wind.x; s.wind.y = this.wind.y; s.wind.z = this.wind.z;
    s.step(dt, colliders);
    this.wind.t = s.wind.t;
  }
}

/* ---------- cloth sheet (capes, skirts, sashes) ---------- */
/* Builds a pinned-top grid cloth on the XPBD engine: rigid stretch
   constraints on mesh edges + compliance bend constraints on
   adjacent-triangle hinges (proper fabric drape — cotton default).
   writeTo(geometry) copies sim positions into a THREE.BufferGeometry's
   position attribute each frame. */
class ClothSheet {
  constructor(cols, rows, width, height, pinTop = true) {
    this.cols = cols; this.rows = rows;
    const built = buildSheet(cols, rows, width, height, {
      pinTop, fabric: 'cotton', substeps: CLOTH_SUBSTEPS,
    });
    this.sys = built.solver;
    this.idx = built.idx;
    this.sleeping = false;
  }
  /* origin: THREE.Vector3-ish world anchor; returns Float32Array positions */
  step(dt, origin, colliders, cameraDist) {
    this.sleeping = cameraDist > CLOTH_LOD_DIST;
    if (this.sleeping) return;
    this.sys.step(dt, colliders);
  }
  /* Copy sim -> geometry positions with an origin offset. geometry must
     have exactly cols*rows vertices in row-major order. */
  writeTo(positionAttr, ox, oy, oz) {
    writePositions(this.sys, positionAttr, ox, oy, oz);
  }
}

/* ---------- hair chains (ponytails, long hair, tassels) ---------- */
/* XPBD chain on the hair fabric preset: rigid stretch links + soft
   skip-one bend constraints so strands curve instead of kinking.
   Root is pinned to a moving anchor (the head bone) via pinTo — the
   caller sets it from the bone's world position each frame and the
   chain follows with physical lag. */
class HairChain {
  constructor(segments, segLen, thickness = 1) {
    this.segLen = segLen;
    const built = buildChain(segments, segLen, { fabric: 'hair', substeps: CLOTH_SUBSTEPS });
    this.sys = built.solver;
    this.idx = built.idx;
    this.thickness = thickness;
    this.root = { x: 0, y: 0, z: 0 };
    this._rootPlaced = false;
  }
  setRoot(x, y, z) {
    const s = this.sys;
    if (!this._rootPlaced) {
      // First placement: rigid-translate the whole strand to the anchor
      // instead of stretching the root link across the scene — no whip
      // injected on attach; the strand starts hanging from the bone.
      const i0 = this.idx[0] * 3;
      const dx = x - s.pos[i0], dy = y - s.pos[i0+1], dz = z - s.pos[i0+2];
      for (const i of this.idx) { s.pos[i*3] += dx; s.pos[i*3+1] += dy; s.pos[i*3+2] += dz; }
      this._rootPlaced = true;
    }
    this.root = { x, y, z };
    s.pinTo(this.idx[0], x, y, z);
  }
  step(dt, colliders = []) { this.sys.step(dt, colliders); }
  /* Strand points for tube/line rendering (world space). */
  points() {
    const out = [], { pos } = this.sys;
    for (const i of this.idx) out.push([pos[i*3], pos[i*3+1], pos[i*3+2]]);
    return out;
  }
}

/* ---------- pipeline auto-attach ---------- */
/* Scan a loaded character scene for userData.whCloth tags and build sims.
   Tag format (glTF extras -> userData):
     { kind:'cloth', cols, rows, width, height }  -> ClothSheet
     { kind:'hair', strands:[{segments, segLen}], rootBone:'head' } */
function autoAttachCloth(scene) {
  const attached = [];
  scene.traverse(o => {
    const tag = o.userData && o.userData.whCloth;
    if (!tag) return;
    if (tag.kind === 'cloth') {
      attached.push({ object: o, sim: new ClothSheet(tag.cols||8, tag.rows||10, tag.width||0.6, tag.height||0.9), tag });
    } else if (tag.kind === 'hair') {
      const chains = (tag.strands||[{segments:8,segLen:0.06}]).map(s => new HairChain(s.segments, s.segLen));
      attached.push({ object: o, chains, tag, rootBone: tag.rootBone || 'head' });
    }
  });
  return attached;
}

/* --- BANNON BINDING --- */
// Hair + cloth facade over the XPBD engine — VerletSystem compat, ClothSheet capes/skirts, HairChain strands, pipeline auto-attach.
var _stats = { installedAt: 0, attached: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, attached: _stats.attached,
    exports: ['VerletSystem', 'ClothSheet', 'HairChain', 'autoAttachCloth', 'autoAttach'] };
}

/* BANNON ADDITION: accept userData.bannonCloth as an alias for WH's
   userData.whCloth tag (same shape), so Bannon-side tagging works
   without renaming. WH's autoAttachCloth itself is untouched. */
function autoAttach(scene){
  try{
    if (!_enabled) return _fail('disabled');
    if (!scene || typeof scene.traverse !== 'function') return _fail('bad-scene');
    var aliased = 0;
    scene.traverse(function(o){
      if (!o.userData) return;
      if (!o.userData.whCloth && o.userData.bannonCloth) { o.userData.whCloth = o.userData.bannonCloth; aliased++; }
    });
    var attached = autoAttachCloth(scene);
    _stats.attached += attached.length;
    return { ok: true, attached: attached, aliased: aliased };
  }catch(e){ return _fail('attach-failed', { detail: String(e && e.message || e) }); }
}

function createSheet(cols, rows, width, height, pinTop){
  try{
    if (!_enabled) return _fail('disabled');
    return { ok: true, sheet: new ClothSheet(cols, rows, width, height, pinTop) };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function createChain(segments, segLen, thickness){
  try{
    if (!_enabled) return _fail('disabled');
    return { ok: true, chain: new HairChain(segments, segLen, thickness) };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var vs = new VerletSystem(10);
    var a = vs.addParticle(0, 0, 0, 0);
    var b = vs.addParticle(0, -0.1, 0, 1);
    vs.addConstraint(a, b);
    for (var i = 0; i < 30; i++) vs.step(1 / 60, []);
    var dx = vs.pos[b * 3] - vs.pos[a * 3], dy = vs.pos[b * 3 + 1] - vs.pos[a * 3 + 1], dz = vs.pos[b * 3 + 2] - vs.pos[a * 3 + 2];
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    chk('VerletSystem holds its constraint', Math.abs(d - 0.1) < 0.01, 'd=' + d.toFixed(3));
  }catch(e){ chk('VerletSystem', false, String(e)); }
  try{
    var sheet = new ClothSheet(4, 5, 0.6, 0.9, true);
    var y0 = sheet.sys.pos[sheet.idx[19] * 3 + 1];
    for (var i = 0; i < 30; i++) sheet.step(1 / 60, { x: 0, y: 0, z: 0 }, [], 1);
    var y1 = sheet.sys.pos[sheet.idx[19] * 3 + 1];
    chk('ClothSheet drapes (free hem falls)', y1 < y0, 'y ' + y0.toFixed(3) + ' -> ' + y1.toFixed(3));
  }catch(e){ chk('ClothSheet', false, String(e)); }
  try{
    var sheet2 = new ClothSheet(4, 5, 0.6, 0.9, true);
    sheet2.step(1 / 60, { x: 0, y: 0, z: 0 }, [], CLOTH_LOD_DIST + 5);
    chk('ClothSheet sleeps past LOD distance', sheet2.sleeping === true);
  }catch(e){ chk('ClothSheet LOD', false, String(e)); }
  try{
    var chain = new HairChain(8, 0.06);
    chain.setRoot(0, 2, 0);
    for (var i = 0; i < 30; i++) chain.step(1 / 60, []);
    var pts = chain.points();
    var rootOk = Math.abs(pts[0][0]) < 1e-6 && Math.abs(pts[0][1] - 2) < 1e-6;
    var tipFell = pts[8][1] < pts[0][1];
    chk('HairChain root stays pinned, tip hangs', rootOk && tipFell, 'tip y=' + pts[8][1].toFixed(3));
  }catch(e){ chk('HairChain', false, String(e)); }
  try{
    // fake scene: one cloth-tagged object, one bannonCloth-tagged object
    function fakeObj(tag){ return { userData: tag, children: [] }; }
    var objs = [fakeObj({ whCloth: { kind: 'cloth', cols: 4, rows: 5 } }), fakeObj({ bannonCloth: { kind: 'hair', strands: [{ segments: 4, segLen: 0.05 }] } })];
    var scene = { traverse: function(fn){ for (var i = 0; i < objs.length; i++) fn(objs[i]); } };
    var r = autoAttach(scene);
    chk('autoAttach reads whCloth + bannonCloth tags', r.ok && r.attached.length === 2 && r.aliased === 1,
      'attached=' + (r.attached ? r.attached.length : 0) + ' aliased=' + r.aliased);
  }catch(e){ chk('autoAttach', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  CLOTH_SUBSTEPS: CLOTH_SUBSTEPS,
  CLOTH_MAX_PARTICLES: CLOTH_MAX_PARTICLES,
  CLOTH_LOD_DIST: CLOTH_LOD_DIST,
  VerletSystem: VerletSystem,
  ClothSheet: ClothSheet,
  HairChain: HairChain,
  autoAttachCloth: autoAttachCloth,
  autoAttach: autoAttach,
  createSheet: createSheet,
  createChain: createChain,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_CLOTH_HAIR = NS;

})();
// === BANNON_WH_CLOTH_HAIR — END ===
