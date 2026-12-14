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
//
// Jolt is NOT loaded by Bannon today: this module reports
// 'jolt-missing' until the Jolt vendor file lands in
// assets/vendor/jolt/ (see BANNON_PPP_LOADERS). It never falls back
// to Rapier — a Jolt rig on a Rapier world would be a lie.
//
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
  { id: 'hips',   re: /^(DEF-)?hips$$|pelvis/i },
  { id: 'spine',  re: /^(DEF-)?spine$$/i },
  { id: 'chest',  re: /spine\.001|chest|upper.?spine/i },
  { id: 'neck',   re: /^(DEF-)?neck$$/i },
  { id: 'head',   re: /^(DEF-)?head$$/i },
  { id: 'uarmL',  re: /upper.?arm/i, side: 'L' },
  { id: 'farmL',  re: /forearm|lower.?arm/i, side: 'L' },
  { id: 'handL',  re: /^(hand|wrist)/i, side: 'L' },
  { id: 'uarmR',  re: /upper.?arm/i, side: 'R' },
  { id: 'farmR',  re: /forearm|lower.?arm/i, side: 'R' },
  { id: 'handR',  re: /^(hand|wrist)/i, side: 'R' },
  { id: 'thighL', re: /thigh|upper.?leg/i, side: 'L' },
  { id: 'shinL',  re: /^(DEF-)?shin$$|lower.?leg/i, side: 'L' },
  { id: 'footL',  re: /^(DEF-)?foot$$/i, side: 'L' },
  { id: 'thighR', re: /thigh|upper.?leg/i, side: 'R' },
  { id: 'shinR',  re: /^(DEF-)?shin$$|lower.?leg/i, side: 'R' },
  { id: 'footR',  re: /^(DEF-)?foot$$/i, side: 'R' }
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
  return s === 'L' ? /(\.L$$|_L$$|\.l$$|Left|_left)/ : /(\.R$$|_R$$|\.r$$|Right|_right)/;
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
  s = s.replace(/[\s_\-.]+(l|r|left|right)$$/, '').replace(/^(l|r|left|right)[\s_\-.]*/, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}
function sideOf(name) {
  if (/(\.L$$|_L$$|\.l$$|Left|_left)/.test(name)) return 'L';
  if (/(\.R$$|_R$$|\.r$$|Right|_right)/.test(name)) return 'R';
  return null;
}
function exactStemBone(bones, slotId) {
  var stems = SLOT_STEMS[slotId] || [slotId];
  var wantSide = /L$$/.test(slotId) ? 'L' : (/R$$/.test(slotId) ? 'R' : null);
  for (var i = 0; i < bones.length; i++) {
    var b = bones[i];
    if (stems.indexOf(stemOf(b.name)) < 0) continue;
    if (wantSide && sideOf(b.name) && sideOf(b.name) !== wantSide) continue;
    if (wantSide && !sideOf(b.name) && /^(upperarm|forearm|lowerarm|hand|wrist|thigh|upperleg|shin|lowerleg|foot)/.test(stemOf(b.name))) {
      /* side-less limb bone (knight: 'upperarml') — the stem already
       * carries the side letter; accept only if the raw name ends with it */
      var raw = String(b.name).toLowerCase();
      if (wantSide === 'L' ? !/l$$/.test(raw) : !/r$$/.test(raw)) continue;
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
  return {
    VERSION: '1.0.0',
    SOURCE_GAME: 'WWE 2K25',
    tryLadderFinisher: tryLadderFinisher,
    canLadderFinisher: gate,
    aiShouldLadderFinisher: aiShouldLadderFinisher,
    assign: assign,
    ladderFinisherName: ladderFinisherName,
    diveTypeForFinisher: diveTypeForFinisher,
    DEFAULTS: DEFAULTS,
    TUNING: { DIVE_RANGE: DIVE_RANGE, FIN_TOPUP: FIN_TOPUP, SIG_TOPUP: SIG_TOPUP,
              HEIGHT_MULT: HEIGHT_MULT, FIN_POW: FIN_POW, SIG_POW: SIG_POW }
  };
})();
/* ===== BANNON_CANON_MODEL_ALIAS — canon character -> real-model wiring =====
 * Fixes the PR #232 wiring-audit critical finding: waves 2/3a/3c + #198/#215/
 * #216 wired 33 newly-modeled characters under their MODEL keys (SCOTT_HALL,
 * RANDY_ORTON, ...) while the canon characters the player picks (Vato, Drake
 * Vane, The Saint, ...) had no link to those models and still showed the
 * procedural body — and the select screen listed BOTH entries. Only Grave
 * (canon key == model key) was wired end to end.
 *
 * This brick is the single source of truth for canon->model: a 39-row alias
 * table (source: the audit's MODEL-key -> canon mapping, taken from each
 * wave's model_sources canon_name). It does NOT move or copy any model rows —
 * it resolves at read time, so a wave that updates a model row is picked up
 * with no change here.
 *
 *   35 aliases are LIVE today (the canon key has a roster entry on
 *   muse/web-upgrade): VATO, DRAKE_VANE, THE_SAINT, FINN_MAC, JUDAS_MESSIAH,
 *   BIG_CASH, AARON_REINER, TOXIN, THE_BOULDER, RONALD_SLUMP_JR,
 *   MOKK_GNARLY, SOMBRA_NEGRA, THE_MATADOR, JOHN_FORD, RAZOR, THE_EXAM,
 *   PAPA_BONES, THE_AERIALIST, THE_PHENOM, GUNNER, JACK_SLADE,
 *   BIG_DAWG_TITUS, THE_ALGORITHM, SAM_KENNEDY, THE_ANIMAL, BIG_LG,
 *   SECRETARY_OF_DEFENSE, MAROON, JACK_CRIPPLER, THE_HITMAN, BILL_DOZER,
 *   THE_DOGG, JETT_GNARLY, LUNA_GNARLY,
 *   HYDE.
 *   4 are FORWARD: the canon key has no roster entry yet (GOLIATH,
 *   THE_BASTARD, DONNY_JR, CHIEF_RED_CLOUD). They fire the moment a roster entry lands — the
 *   dedup guard below keeps the model entry visible until then, so nothing
 *   disappears early.
 *
 * Wraps (all delegate to the original first — an explicit row under the canon
 * key, or a user-saved binding, always wins over the alias):
 *   charModelFor(ck)  — canon key with no direct row resolves to the model
 *                       key's default row, so picking Vato loads the Scott
 *                       Hall GLB as the default attire. Procedural stays the
 *                       LAST attire (altsFor's own order), never the default.
 *   altsFor(name)     — canon key with no GLB attires of its own returns the
 *                       model key's attire list (Default + alts + MDickie +
 *                       Retro-procedural-last, exactly as the model sees it).
 *   altModelUrl(k,id) — an alt id looked up under the canon key falls back
 *                       to the model key's list.
 *   ROSTER_ALL()      — a model-key row is hidden ONLY when its canon key is
 *                       also in the roster (the dedup). Model keys with no
 *                       canon entry (THE_MIZ, the 9 unapproved proposals,
 *                       AUSTIN_THEORY) stay visible and pickable.
 * Deferred (DOMContentLoaded — the model_sources brick that defines
 * CHAR_TARGET_HEIGHT / __targetHeightFor runs AFTER this module):
 *   CHAR_TARGET_HEIGHT rows are copied model->canon, and __targetHeightFor
 *   is wrapped to resolve through the alias, so the canon character's model
 *   is scaled to the model's target height instead of the 1.78 m fallback.
 *
 * NOT covered here (documented follow-up, see docs/CANON_MODEL_ALIAS.md):
 * the BANNON_FRONTEND IIFE reads CHAR_MODEL_DEFAULTS directly for its
 * per-character MODEL cycler, so under a canon key it shows Default +
 * Procedural only (Default still spawns the real model; attires are reachable
 * via the ATTIRE cycler). Fixing that means editing
 * tools/frontend/bricks/BANNON_FRONTEND.js + re-running inject_frontend.py.
 *
 * DONNY JR. NOTE: there is no DONNY_JR roster entry anywhere — the pickable
 * character is RONALD_SLUMP_JR (canon, "The Wild Card"), and his moveset
 * already sits under RONALD_SLUMP_JR, which is the CORRECT key (the moveset
 * lookup is DB.sets[key(fighter name)] — renaming the set to DONNY_JR would
 * orphan it). So the live alias is RONALD_SLUMP_JR -> RIC_FLAIR, and
 * DONNY_JR -> RIC_FLAIR is a defensive forward alias for the model_sources
 * canon key. Whether the roster character itself should be RENAMED to Donny
 * Jr. is Mars's naming call, not a wiring fix.
 * THE ALGORITHM NOTE: LOGAN_PAUL is the primary (Book 6 lists Logan Paul
 * first, and the character's voice is the streamer). AUSTIN_THEORY is his
 * own character now (Mars's 2026-11-21 split ruling), not a second half of
 * the Algorithm — he stays as his own pickable model entry.
 * THE AERIALIST NOTE: THE_AERIALIST -> OSPREAY per Mars's 2026-11-21 split
 * ruling (Ospreay IS the Aerialist; the Ricochet mapping was pre-split).
 * RICOCHET is his own character now, canon name TBD — his moveset stays
 * under his own key and is NOT attached to the Aerialist.
 */
(function(){
  'use strict';
  // Guard: the build splices each module once, but a double-eval (dev reload,
  // harness re-run) must not double-wrap the engine functions.
  if(window.__canonAliasInstalled) return;
  window.__canonAliasInstalled = true;

  // Canon key -> model key. Keys are the engine's UPPER_SNAKE form.
  var CANON_MODEL_ALIAS = {
    VATO: 'SCOTT_HALL',
    DRAKE_VANE: 'RANDY_ORTON',
    THE_SAINT: 'CM_PUNK',
    FINN_MAC: 'FINN_BALOR',
    JUDAS_MESSIAH: 'CHRIS_JERICHO',
    BIG_CASH: 'KEVIN_NASH',
    AARON_REINER: 'SCOTT_STEINER',
    TOXIN: 'STING',
    THE_BOULDER: 'THE_ROCK',
    GOLIATH: 'BIG_E',
    RAZOR: 'EDGE',
    JOHN_FORD: 'JOHN_CENA',
    THE_BASTARD: 'PAC',
    THE_EXAM: 'TEST',
    PAPA_BONES: 'BOOGEYMAN',
    THE_AERIALIST: 'OSPREAY',
    THE_PHENOM: 'AJ_STYLES',
    GUNNER: 'KARL_ANDERSON',
    RONALD_SLUMP_JR: 'RIC_FLAIR',
    DONNY_JR: 'RIC_FLAIR',
    JACK_SLADE: 'CACTUS_JACK',
    BIG_DAWG_TITUS: 'TITUS_ONEIL',
    THE_ALGORITHM: 'LOGAN_PAUL',
    MOKK_GNARLY: 'MATT_HARDY',
    SOMBRA_NEGRA: 'DAMIAN_PRIEST',
    THE_MATADOR: 'PENTAGON_JR',
    SAM_KENNEDY: 'SHANE_MCMAHON',
    THE_ANIMAL: 'ROAD_WARRIOR_ANIMAL',
    BIG_LG: 'LUKE_GALLOWS',
    SECRETARY_OF_DEFENSE: 'BRADSHAW',
    MAROON: 'FAROOQ',
    JACK_CRIPPLER: 'CHRIS_BENOIT',
    THE_HITMAN: 'BRET_HART',
    BILL_DOZER: 'GOLDBERG',
    THE_DOGG: 'ROAD_DOGG',
    JETT_GNARLY: 'JEFF_HARDY',
    LUNA_GNARLY: 'LITA',
    CHIEF_RED_CLOUD: 'RED_CLOUD',
    HYDE: 'ABYSS'
  };
  window.CANON_MODEL_ALIAS = CANON_MODEL_ALIAS;

  // Reverse map: model key -> canon keys that claim it (RIC_FLAIR has two).
  var MODEL_TO_CANON = {};
  Object.keys(CANON_MODEL_ALIAS).forEach(function(canon){
    var m = CANON_MODEL_ALIAS[canon];
    (MODEL_TO_CANON[m] = MODEL_TO_CANON[m] || []).push(canon);
  });

  // Same transform the engine uses (charModelKey): name -> UPPER_SNAKE key.
  function keyOf(name){
    return String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '_');
  }

  // --- 1. charModelFor: picking a canon character loads its real model ---
  if(typeof charModelFor === 'function'){
    var origCharModelFor = charModelFor;
    window.charModelFor = function(ck){
      var direct = origCharModelFor(ck);
      if(direct) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(ck)];
      if(mk && mk !== keyOf(ck)) return origCharModelFor(mk);
      return null;
    };
  }

  // --- 2. altsFor: the canon character gets the model's attire list ---
  if(typeof window.altsFor === 'function'){
    var origAltsFor = window.altsFor;
    window.altsFor = function(name){
      var direct = origAltsFor(name);
      var hasGlb = direct.some(function(a){ return !!a.glb; });
      if(hasGlb) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(name)];
      if(mk && mk !== keyOf(name)) return origAltsFor(mk);
      return direct;
    };
  }

  // --- 3. altModelUrl: alt ids resolve under the model key too ---
  if(typeof window.altModelUrl === 'function'){
    var origAltModelUrl = window.altModelUrl;
    window.altModelUrl = function(charKey, altId){
      var direct = origAltModelUrl(charKey, altId);
      if(direct) return direct;
      var mk = CANON_MODEL_ALIAS[keyOf(charKey)];
      if(mk && mk !== keyOf(charKey)) return origAltModelUrl(mk, altId);
      return null;
    };
  }

  // --- 4. ROSTER_ALL: one entry per character (dedup, guarded) ---
  // A model-key row is hidden ONLY when at least one of its canon keys is
  // present in the roster. Until a canon key gets a roster entry, its model
  // entry stays visible and pickable — nothing disappears early.
  if(typeof window.ROSTER_ALL === 'function'){
    var origROSTER_ALL = window.ROSTER_ALL;
    window.ROSTER_ALL = function(){
      var list = origROSTER_ALL();
      var present = {};
      list.forEach(function(c){ present[c.name] = true; });
      return list.filter(function(c){
        var canons = MODEL_TO_CANON[c.name];
        if(!canons) return true;
        return !canons.some(function(canon){ return !!present[canon]; });
      });
    };
  }

  // --- 5. Deferred: target heights (model_sources brick runs after us) ---
  function applyHeightAlias(){
    try{
      var heights = window.CHAR_TARGET_HEIGHT;
      if(heights){
        Object.keys(CANON_MODEL_ALIAS).forEach(function(canon){
          var mk = CANON_MODEL_ALIAS[canon];
          if(heights[canon] == null && heights[mk] != null){
            heights[canon] = heights[mk];
          }
        });
      }
    }catch(e){ /* heights stay at the 1.78 m fallback; never break boot */ }
    try{
      if(typeof window.__targetHeightFor === 'function' && !window.__targetHeightFor.__canonAlias){
        var origTHF = window.__targetHeightFor;
        var wrapped = function(side){
          var t = origTHF(side);
          if(t) return t;
          try{
            var f = (typeof fighterFor === 'function') ? fighterFor(side) : null;
            var k = f && (typeof charModelKey === 'function') ? charModelKey(f) : null;
            var mk = k && CANON_MODEL_ALIAS[k];
            var h = mk && window.CHAR_TARGET_HEIGHT ? window.CHAR_TARGET_HEIGHT[mk] : 0;
            return (h && isFinite(h) && h > 0) ? h : 0;
          }catch(e2){ return 0; }
        };
        wrapped.__canonAlias = true;
        window.__targetHeightFor = wrapped;
      }
    }catch(e){ /* same: never break boot */ }
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', applyHeightAlias);
  }else{
    applyHeightAlias();
  }
})();
