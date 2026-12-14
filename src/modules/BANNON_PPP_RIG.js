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
  ['hips', /^(hips?|pelvis|root)$$/],
  ['chest', /^(chest|upper_?chest|spine_?0?[23]|spine_00[23])$$/], ['spine', /^spine(_?0?[01])?$$/],
  ['neck', /^neck/], ['head', /^head$$/],
  ['upperArm', /^(upper_?arm|arm)$$/], ['lowerArm', /^(lower_?arm|fore_?arm)$$/], ['hand', /^hand$$/],
  ['upperLeg', /^(upper_?leg|thigh|up_?leg)$$/], ['lowerLeg', /^(lower_?leg|shin|calf|leg)$$/], ['foot', /^(foot|ankle)$$/],
  ['shoulder', /^(shoulder|clavicle)$$/], ['tail', /^tail/]
];
function stripPrefix(name) {
  return String(name).replace(/^(mixamorig\d*:?|DEF-|ORG-|MCH-|CC_Base_|Bip0?1_?)/i, '').replace(/[._]?x$$/, '');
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
  var m = n.match(/[._ -](l|r|left|right)$$/i) || n.match(/^(l|r)[._ -]/i);
  if (m) { side = m[1][0].toLowerCase() === 'l' ? 'left' : 'right'; n = n.replace(m[0], ''); }
  else if (/^left/i.test(n)) { side = 'left'; n = n.slice(4); }
  else if (/^right/i.test(n)) { side = 'right'; n = n.slice(5); }
  else {
    var g = n.match(/^(.*[a-z])([LlRr])$$/);
    if (g && roleOf(g[1])) { side = g[2].toLowerCase() === 'l' ? 'left' : 'right'; n = g[1]; }
  }
  if (!m && !side) n = n.replace(/^spine(\d{3})$$/i, 'spine_$$1');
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
  if (side && /^(toe|toes|ball|foot_toes)$$/.test(base)) return side + 'Toes';
  if (base === 'chest') return 'chest';
  if (base === 'upper_chest') return 'upperChest';
  if (/^spine/.test(base)) return '__spine__'; // assigned by chain depth in resolve()
  if (side) {
    var fm = base.match(/^(?:f_)?(thumb|index|middle|ring|little|pinky)[._]?0?([1-4])$$/);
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
