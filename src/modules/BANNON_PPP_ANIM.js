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
//
// UTILITIES, NOT DRIVERS: nothing here steps the match. The creator
// and the model pipeline call these; the match loop does not.
//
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
function norm(n) { return String(n).toLowerCase().replace(/^(blendshape\d*\.|shapekey_|morph_)/, '').replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$$/g, ''); }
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
