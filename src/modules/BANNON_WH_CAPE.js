// === BANNON_WH_CAPE — BEGIN ===
// Cape-cloth tuning layer — root-to-hem stiffness falloff params + a dependency-free verlet cape chain with torso-sphere collision.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/cape-cloth.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_CAPE_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_CAPE){ try{ console.warn('[BANNON_WH_CAPE] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_CAPE_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_CAPE = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — Cape cloth upgrade layer (E28)
   Existing solvers stay untouched: game/js/cloth-hair.js (XPBD
   sheet/hair), game/js/springbones.js (VRM-style spring chains),
   game/js/softbody.js. This module is the CAPE-JONES-CAPE
   configuration + a dependency-free chain solver the caller can
   use for the cape, so the cape gets its own tuning instead of
   sharing breast/hair defaults:
     • anchor at the neck/shoulders (cape top), free hem;
     • stiffness FALLS toward the hem (top holds shape, hem flows);
     • gravity + wind response; hem never penetrates the torso
       sphere (analytic collider, same approach as cloth-hair.js).
   The springbones.js call site (documented in the lane doc) is:
   build a SpringChain over the cape bones with capeChainParams()
   per-joint values. This file does not import THREE, so its math
   is Node-testable; the THREE binding lives in springbones.js.
   ============================================================ */

// Per-joint spring params for a cape chain of `joints` joints,
// root (neck) -> tip (hem). Stiffness falls root->tip, drag rises
// slightly (hem settles instead of whipping).
function capeChainParams(joints) {
  const out = [];
  for (let i = 0; i < joints; i++) {
    const t = joints <= 1 ? 0 : i / (joints - 1);
    out.push({
      joint: i,
      stiffness: 0.95 - t * 0.45, // 0.95 at neck -> 0.50 at hem
      dragForce: 0.25 + t * 0.25, // 0.25 -> 0.50
      gravityPower: 0.6,
      hitRadius: 0.06,
    });
  }
  return out;
}

// Pure verlet chain step (dependency-free): points = [[x,y,z]...],
// prev = previous positions, restLengths per segment, anchorIndex
// stays fixed (neck attachment). Returns new positions.
function stepCapeChain(points, prev, restLengths, { gravity = -9.81, dt = 1 / 60, damping = 0.98, wind = [0, 0, 0], torsoSphere = null } = {}) {
  const next = points.map((p, i) => (i === 0 ? [...p] : [
    p[0] + (p[0] - prev[i][0]) * damping + wind[0] * dt * dt,
    p[1] + (p[1] - prev[i][1]) * damping + gravity * dt * dt + wind[1] * dt * dt,
    p[2] + (p[2] - prev[i][2]) * damping + wind[2] * dt * dt,
  ]));
  // Constraint passes: hold segment lengths, keep anchor fixed.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < next.length; i++) {
      const a = next[i - 1], b = next[i];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const len = Math.hypot(...d) || 1;
      const diff = (len - restLengths[i - 1]) / len;
      if (i - 1 === 0) { // anchor fixed: move only the free end
        b[0] -= d[0] * diff; b[1] -= d[1] * diff; b[2] -= d[2] * diff;
      } else {
        for (let c = 0; c < 3; c++) { a[c] += d[c] * diff * 0.5; b[c] -= d[c] * diff * 0.5; }
      }
    }
  }
  // Torso collision: push points out of the torso sphere.
  if (torsoSphere) {
    const [cx, cy, cz, r] = torsoSphere;
    for (let i = 1; i < next.length; i++) {
      const p = next[i];
      const d = [p[0] - cx, p[1] - cy, p[2] - cz];
      const len = Math.hypot(...d);
      if (len < r && len > 0) {
        for (let c = 0; c < 3; c++) p[c] = [cx, cy, cz][c] + (d[c] / len) * r;
      }
    }
  }
  return next;
}

/* --- BANNON BINDING --- */
// Cape-cloth tuning layer — root-to-hem stiffness falloff params + a dependency-free verlet cape chain with torso-sphere collision.
var _stats = { installedAt: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    exports: ['capeChainParams', 'stepCapeChain'] };
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var p = capeChainParams(5);
    chk('capeChainParams falls root->hem', p.length === 5 && p[0].stiffness > p[4].stiffness && p[0].dragForce < p[4].dragForce,
      'stiff ' + p[0].stiffness.toFixed(2) + ' -> ' + p[4].stiffness.toFixed(2));
  }catch(e){ chk('capeChainParams', false, String(e)); }
  try{
    var pts = [[0, 1.6, 0], [0, 1.4, 0], [0, 1.2, 0], [0, 1.0, 0]];
    var prev = pts.map(function(p){ return p.slice(); });
    var rest = [0.2, 0.2, 0.2];
    var next = stepCapeChain(pts, prev, rest, { gravity: -9.81, dt: 1 / 60 });
    var anchored = next[0][0] === 0 && next[0][1] === 1.6;
    var lenOk = true;
    for (var i = 1; i < next.length; i++) {
      var dx = next[i][0] - next[i - 1][0], dy = next[i][1] - next[i - 1][1], dz = next[i][2] - next[i - 1][2];
      if (Math.abs(Math.sqrt(dx * dx + dy * dy + dz * dz) - 0.2) > 0.01) lenOk = false;
    }
    chk('stepCapeChain holds the anchor + segment lengths', anchored && lenOk);
  }catch(e){ chk('stepCapeChain', false, String(e)); }
  try{
    var pts2 = [[0, 1.6, 0], [0, 1.4, 0.05], [0, 1.2, 0], [0, 1.0, 0]];
    var prev2 = pts2.map(function(p){ return p.slice(); });
    var next2 = stepCapeChain(pts2, prev2, [0.2, 0.2, 0.2], { gravity: -9.81, dt: 1 / 60, torsoSphere: [0, 1.3, 0, 0.25] });
    var outside = true;
    for (var i = 1; i < next2.length; i++) {
      var ddx = next2[i][0] - 0, ddy = next2[i][1] - 1.3, ddz = next2[i][2] - 0;
      if (Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) < 0.249) outside = false;
    }
    chk('stepCapeChain keeps the hem out of the torso sphere', outside);
  }catch(e){ chk('stepCapeChain torso', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  capeChainParams: capeChainParams,
  stepCapeChain: stepCapeChain,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_CAPE = NS;

})();
// === BANNON_WH_CAPE — END ===
