/* BANNON RETARGET CORE v1.0.0 — dependency-free universal retargeting core.
 *
 * One clip library plays on any skeleton. This module is the single source of
 * truth for the retarget math; it is used BOTH by the offline baker
 * (bake_retarget_clips.cjs, Node) and by the live brick
 * (tools/bricks-2k26/BANNON_RETARGET.html, inlined by build_brick.cjs).
 * Never hand-edit the brick's copy — rebuild it. sync_check.cjs verifies the
 * two copies are identical.
 *
 * Design (assembled from measured, pulled-in parts — see docs/RETARGET-PULL.md):
 *  - Canonical skeleton: 52 Mixamo-spelled bones, identity local rest quats,
 *    T-pose rest positions (meters). The baked library is authored against
 *    this rest, so a canonical clip IS the pose (ABSOLUTE convention).
 *  - Name canonicalization: J_ rig map is the owner's own translation layer
 *    (mhvnsnt/Bannon tools/mocap/move_sheet.py ALT_BONE_NAMES, via
 *    Brutal-Fist v10 boneNameMap.mjs). three.ws canonicalizer rules for the
 *    Mixamo/VRM/Daz/Blender/Unreal families (Apache-2.0, @three-ws/retarget).
 *  - Bind correction: three.ws q' = L.q.R with L = Rt.WT^-1.WS.Rs^-1 and
 *    R = WS^-1.WT (world-rest aware), falling back to the ClipRetarget form
 *    q' = (Rt.Rs^-1).q when no world rests exist.
 *  - Cross-rest retarget: world-delta method (source WORLD-frame delta
 *    D = WA.WS^-1 applied on the left of the target world rest,
 *    TA = D.WT, then parent-chain inversion). This is the three.ws
 *    q' = L.q.R formula in world-quat form (the harness cross-checks the
 *    two formulations to 0.0000 deg). It preserves the world-space pose
 *    (bone directions) exactly when rest positions match; the local-frame
 *    variant (TA = WT.WS^-1.WA) preserves joint angles instead and
 *    misplaces limbs by up to 180 deg on Mixamo rests — do not "simplify"
 *    the composition order. The Brutal-Fist bind-relative contract
 *    q(t) = q_bind.q_src(0)^-1.q_src(t) is the local-frame form, kept as
 *    rebaseTrack for compatibility; the AnimIT path re-bases in world
 *    space (rebaseClipWorld) instead.
 *  - Root motion: hips translation rescaled by hip height (three.ws
 *    hipScale, clamped 0.2-5).
 *
 * Conventions (read before touching):
 *  - Quaternions are [x, y, z, w] arrays, Hamilton product, three.js order
 *    (q1*q2 applies q2 first). Euler is XYZ radians, three.js convention.
 *  - Canonical space is three.js world space: right-handed, Y-up, character
 *    faces +Z, character's left is +X.
 *  - The engine's STUDIO clip format is {dur, keys:[{t, pose, bones,
 *    morphs}]} with bones as {rx,ry,rz,sc,sx,sy,sz,tx,ty,tz} (Euler radians +
 *    translation offsets + scale). Baked clips are ABSOLUTE convention:
 *    the clip block sets bone locals directly (clipAbs=true via
 *    clip_conventions.json for library clips, via a stamped __conv=true for
 *    per-model retargeted copies).
 *  - Nothing here throws on bad input: public functions return
 *    {ok:false, reason} (or null where noted) and the caller decides.
 *    Internal helpers may assume valid input; every public entry validates.
 */
(function (global, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { global.BANNON_RETARGET_CORE = api; }
  if (typeof global !== 'undefined') global.BANNON_RETARGET_CORE = api;
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

var VERSION = '1.0.0';
var IDENTITY_Q = [0, 0, 0, 1];
var EPS = 1e-9;

/* ------------------------------------------------------------------ */
/* small math: quaternions + vectors as plain arrays                   */
/* ------------------------------------------------------------------ */

function qClone(q) { return [q[0], q[1], q[2], q[3]]; }
function qNorm(q) {
  var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  if (!(l > EPS)) return [0, 0, 0, 1];
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function qIsFinite(q) {
  return q && q.length === 4 && isFinite(q[0]) && isFinite(q[1]) && isFinite(q[2]) && isFinite(q[3]);
}
/* Hamilton product, three.js order: qMul(a,b) = a*b (b applied first). */
function qMul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
}
function qInv(q) { /* unit-quat inverse = conjugate */
  var n = qNorm(q);
  return [-n[0], -n[1], -n[2], n[3]];
}
function qAngleDeg(a, b) {
  var d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
  if (d > 1) d = 1;
  return 2 * Math.acos(d) * 180 / Math.PI;
}
/* three.js Quaternion.setFromEuler, XYZ order, verbatim formula. */
function qFromEulerXYZ(rx, ry, rz) {
  var c1 = Math.cos(rx / 2), c2 = Math.cos(ry / 2), c3 = Math.cos(rz / 2);
  var s1 = Math.sin(rx / 2), s2 = Math.sin(ry / 2), s3 = Math.sin(rz / 2);
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3
  ];
}
/* three.js Euler.setFromQuaternion, XYZ order, verbatim formula. */
function eulerFromQuatXYZ(q) {
  var n = qNorm(q);
  var x = n[0], y = n[1], z = n[2], w = n[3];
  var m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - z * w), m13 = 2 * (x * z + y * w);
  var m22 = 1 - 2 * (x * x + z * z), m23 = 2 * (y * z - x * w);
  var m32 = 2 * (y * z + x * w), m33 = 1 - 2 * (x * x + y * y);
  var ry = Math.asin(Math.max(-1, Math.min(1, m13)));
  var rx, rz;
  if (Math.abs(m13) < 0.9999999) {
    rx = Math.atan2(-m23, m33);
    rz = Math.atan2(-m12, m11);
  } else {
    rx = Math.atan2(m32, m22);
    rz = 0;
  }
  return [rx, ry, rz];
}
/* three.js Quaternion.setFromUnitVectors, verbatim (incl. opposite-vector path). */
function qFromUnitVectors(u, v) {
  var r = u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + 1;
  var q;
  if (r < 1e-8) {
    r = 0;
    if (Math.abs(u[0]) > Math.abs(u[2])) q = [-u[1], u[0], 0, r];
    else q = [0, -u[2], u[1], r];
  } else {
    q = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
      r
    ];
  }
  return qNorm(q);
}
function qRotVec(q, v) {
  var n = qNorm(q);
  var x = n[0], y = n[1], z = n[2], w = n[3];
  var tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + (y * tz - z * ty),
    v[1] + w * ty + (z * tx - x * tz),
    v[2] + w * tz + (x * ty - y * tx)
  ];
}
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vLen(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function vNorm(a) {
  var l = vLen(a);
  if (!(l > EPS)) return [0, 0, 0];
  return [a[0] / l, a[1] / l, a[2] / l];
}
function vCross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
/* rotation matrix from orthonormal basis columns -> quaternion (three.js style). */
function qFromBasis(cx, cy, cz) {
  /* matrix columns cx, cy, cz; m11=cx[0], m21=cx[1], m31=cx[2], ... */
  var m11 = cx[0], m21 = cx[1], m31 = cx[2];
  var m12 = cy[0], m22 = cy[1], m32 = cy[2];
  var m13 = cz[0], m23 = cz[1], m33 = cz[2];
  var tr = m11 + m22 + m33, q;
  if (tr > 0) {
    var s = Math.sqrt(tr + 1) * 2;
    q = [(m32 - m23) / s, (m13 - m31) / s, (m21 - m12) / s, 0.25 * s];
  } else if (m11 > m22 && m11 > m33) {
    var s2 = Math.sqrt(1 + m11 - m22 - m33) * 2;
    q = [0.25 * s2, (m12 + m21) / s2, (m13 + m31) / s2, (m32 - m23) / s2];
  } else if (m22 > m33) {
    var s3 = Math.sqrt(1 + m22 - m11 - m33) * 2;
    q = [(m12 + m21) / s3, 0.25 * s3, (m23 + m32) / s3, (m13 - m31) / s3];
  } else {
    var s4 = Math.sqrt(1 + m33 - m11 - m22) * 2;
    q = [(m13 + m31) / s4, (m23 + m32) / s4, 0.25 * s4, (m21 - m12) / s4];
  }
  return qNorm(q);
}
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function roundN(v, dp) {
  var p = Math.pow(10, dp);
  var r = Math.round(v * p) / p;
  return r === 0 ? 0 : r; /* avoid -0 in baked JSON */
}

/* ------------------------------------------------------------------ */
/* canonical skeleton: 52 Mixamo-spelled bones, identity rest, T-pose  */
/* ------------------------------------------------------------------ */
/* Mixamo-spelled runtime names (Brutal-Fist boneNameMap.mjs
   RUNTIME_BONE_NAMES + the three.ws finger set). */

var CANON_CORE = [
  'mixamorigHips', 'mixamorigSpine', 'mixamorigSpine1', 'mixamorigSpine2',
  'mixamorigNeck', 'mixamorigHead',
  'mixamorigLeftShoulder', 'mixamorigLeftArm', 'mixamorigLeftForeArm', 'mixamorigLeftHand',
  'mixamorigRightShoulder', 'mixamorigRightArm', 'mixamorigRightForeArm', 'mixamorigRightHand',
  'mixamorigLeftUpLeg', 'mixamorigLeftLeg', 'mixamorigLeftFoot', 'mixamorigLeftToeBase',
  'mixamorigRightUpLeg', 'mixamorigRightLeg', 'mixamorigRightFoot', 'mixamorigRightToeBase'
];
var FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
var CANON_FINGERS = [];
(function () {
  var sides = ['Left', 'Right'];
  for (var s = 0; s < 2; s++) for (var f = 0; f < 5; f++) for (var seg = 1; seg <= 3; seg++)
    CANON_FINGERS.push('mixamorig' + sides[s] + 'Hand' + FINGERS[f] + seg);
})();
var CANON_BONES = CANON_CORE.concat(CANON_FINGERS);

var CANON_PARENT = {
  mixamorigHips: null,
  mixamorigSpine: 'mixamorigHips', mixamorigSpine1: 'mixamorigSpine', mixamorigSpine2: 'mixamorigSpine1',
  mixamorigNeck: 'mixamorigSpine2', mixamorigHead: 'mixamorigNeck',
  mixamorigLeftShoulder: 'mixamorigSpine2', mixamorigLeftArm: 'mixamorigLeftShoulder',
  mixamorigLeftForeArm: 'mixamorigLeftArm', mixamorigLeftHand: 'mixamorigLeftForeArm',
  mixamorigRightShoulder: 'mixamorigSpine2', mixamorigRightArm: 'mixamorigRightShoulder',
  mixamorigRightForeArm: 'mixamorigRightArm', mixamorigRightHand: 'mixamorigRightForeArm',
  mixamorigLeftUpLeg: 'mixamorigHips', mixamorigLeftLeg: 'mixamorigLeftUpLeg',
  mixamorigLeftFoot: 'mixamorigLeftLeg', mixamorigLeftToeBase: 'mixamorigLeftFoot',
  mixamorigRightUpLeg: 'mixamorigHips', mixamorigRightLeg: 'mixamorigRightUpLeg',
  mixamorigRightFoot: 'mixamorigRightLeg', mixamorigRightToeBase: 'mixamorigRightFoot'
};
(function () {
  var sides = ['Left', 'Right'];
  for (var s = 0; s < 2; s++) for (var f = 0; f < 5; f++) {
    var h = 'mixamorig' + sides[s] + 'Hand';
    CANON_PARENT[h + FINGERS[f] + '1'] = h;
    CANON_PARENT[h + FINGERS[f] + '2'] = h + FINGERS[f] + '1';
    CANON_PARENT[h + FINGERS[f] + '3'] = h + FINGERS[f] + '2';
  }
})();

/* T-pose rest positions, meters, canonical space (facing +Z, left +X).
   Proportions are Mixamo-average; they drive FK pose baking + verification,
   never the bone rotations. Finger positions are approximate (fingers extend
   along the arm axis in T-pose). */
var CANON_REST_POS = {
  mixamorigHips: [0, 0.95, 0],
  mixamorigSpine: [0, 1.06, 0], mixamorigSpine1: [0, 1.19, 0], mixamorigSpine2: [0, 1.32, 0],
  mixamorigNeck: [0, 1.46, 0], mixamorigHead: [0, 1.57, 0],
  mixamorigLeftShoulder: [0.11, 1.43, 0], mixamorigLeftArm: [0.21, 1.43, 0],
  mixamorigLeftForeArm: [0.48, 1.43, 0], mixamorigLeftHand: [0.73, 1.43, 0],
  mixamorigRightShoulder: [-0.11, 1.43, 0], mixamorigRightArm: [-0.21, 1.43, 0],
  mixamorigRightForeArm: [-0.48, 1.43, 0], mixamorigRightHand: [-0.73, 1.43, 0],
  mixamorigLeftUpLeg: [0.10, 0.88, 0], mixamorigLeftLeg: [0.10, 0.48, 0],
  mixamorigLeftFoot: [0.10, 0.09, 0.03], mixamorigLeftToeBase: [0.10, 0.05, 0.15],
  mixamorigRightUpLeg: [-0.10, 0.88, 0], mixamorigRightLeg: [-0.10, 0.48, 0],
  mixamorigRightFoot: [-0.10, 0.09, 0.03], mixamorigRightToeBase: [-0.10, 0.05, 0.15]
};
(function () {
  /* fingers: fan out from the hand along +X (left) / -X (right), slight Z fan. */
  var zoff = { Thumb: 0.06, Index: 0.03, Middle: 0, Ring: -0.03, Pinky: -0.05 };
  var xbase = { Thumb: 0.75, Index: 0.79, Middle: 0.80, Ring: 0.79, Pinky: 0.77 };
  var sides = [['Left', 1], ['Right', -1]];
  for (var s = 0; s < 2; s++) for (var f = 0; f < 5; f++) {
    var name = FINGERS[f], dir = sides[s][1], h = 'mixamorig' + sides[s][0] + 'Hand';
    for (var seg = 1; seg <= 3; seg++)
      CANON_REST_POS[h + name + seg] = [
        dir * (xbase[name] + (seg - 1) * 0.035), 1.43, zoff[name] * dir * (name === 'Thumb' ? 1 : 1)
      ];
  }
})();

/* Parent-first order for chain walks. */
var CANON_ORDER = (function () {
  var order = [], done = {};
  function visit(b) {
    if (done[b]) return;
    var p = CANON_PARENT[b];
    if (p) visit(p);
    done[b] = true; order.push(b);
  }
  CANON_BONES.forEach(visit);
  return order;
})();

/* Canonical rest local quats: identity for every bone. The baked library is
   authored against this rest, so a canonical clip IS the pose. */
function canonRestLocal() {
  var r = {};
  CANON_BONES.forEach(function (b) { r[b] = [0, 0, 0, 1]; });
  return r;
}

/* Mixamo rest quats (three.ws CANONICAL_REST, @three-ws/retarget 0.1.2,
   Apache-2.0 — the real Mixamo bind pose). Used ONLY by the convention
   measurement + verification rigs, never baked into clips. */
var MIXAMO_REST = {
  'mixamorigHead': [-0.117069, 0.0, 0.0, 0.993124],
  'mixamorigHips': [0.001074, 0.0, 0.0, 0.999999],
  'mixamorigLeftArm': [-0.00309, 0.080181, -0.025042, 0.996461],
  'mixamorigLeftFoot': [0.552374, 0.000252, 0.003654, 0.833589],
  'mixamorigLeftForeArm': [-0.0, 0.0, 0.012369, 0.999923],
  'mixamorigLeftHand': [-0.001291, 0.002538, 0.010116, 0.999945],
  'mixamorigLeftHandIndex1': [0.028803, 0.011362, 0.055966, 0.997952],
  'mixamorigLeftHandIndex2': [-0.005195, 0.014315, 0.000216, 0.999884],
  'mixamorigLeftHandIndex3': [-0.001315, -0.016941, -0.006458, 0.999835],
  'mixamorigLeftHandMiddle1': [0.027533, -0.031608, 0.016931, 0.998978],
  'mixamorigLeftHandMiddle2': [-0.001268, 0.001047, -0.004466, 0.999989],
  'mixamorigLeftHandMiddle3': [-0.00158, 0.001835, 0.003804, 0.99999],
  'mixamorigLeftHandPinky1': [0.009345, -0.073774, -0.042078, 0.996343],
  'mixamorigLeftHandPinky2': [-0.0019, 0.000277, 0.000497, 0.999998],
  'mixamorigLeftHandPinky3': [-0.001416, -0.005595, -0.004607, 0.999973],
  'mixamorigLeftHandRing1': [0.018208, -0.03436, -0.036855, 0.998564],
  'mixamorigLeftHandRing2': [-0.000657, 0.015477, 0.010035, 0.99983],
  'mixamorigLeftHandRing3': [0.001816, -0.0031, 0.007205, 0.999968],
  'mixamorigLeftHandThumb1': [0.190023, -0.058826, 0.347878, 0.916194],
  'mixamorigLeftHandThumb2': [0.018014, -0.020969, -0.220636, 0.974964],
  'mixamorigLeftHandThumb3': [-0.014499, 0.034662, 0.0116, 0.999227],
  'mixamorigLeftLeg': [-0.022988, -0.000661, 8e-05, 0.999736],
  'mixamorigLeftShoulder': [0.518171, 0.513439, -0.482993, 0.484353],
  'mixamorigLeftToeBase': [0.236522, 0.000664, -0.002051, 0.971624],
  'mixamorigLeftUpLeg': [-5e-05, 0.003257, 0.999995, -0.000392],
  'mixamorigNeck': [0.222511, -0.0, -0.0, 0.97493],
  'mixamorigRightArm': [-0.00309, -0.080182, 0.025042, 0.996461],
  'mixamorigRightFoot': [0.552374, -0.000252, -0.003654, 0.833589],
  'mixamorigRightForeArm': [-0.0, 0.0, -0.012369, 0.999923],
  'mixamorigRightHand': [-0.001291, -0.002538, -0.010116, 0.999945],
  'mixamorigRightHandIndex1': [0.028803, -0.011362, -0.055966, 0.997952],
  'mixamorigRightHandIndex2': [-0.005195, -0.014315, -0.000216, 0.999884],
  'mixamorigRightHandIndex3': [-0.001315, 0.016941, 0.006458, 0.999835],
  'mixamorigRightHandMiddle1': [0.027533, 0.031608, -0.016931, 0.998978],
  'mixamorigRightHandMiddle2': [-0.001268, -0.001047, 0.004466, 0.999989],
  'mixamorigRightHandMiddle3': [-0.00158, -0.001835, -0.003804, 0.99999],
  'mixamorigRightHandPinky1': [0.009345, 0.073774, 0.042078, 0.996343],
  'mixamorigRightHandPinky2': [-0.0019, -0.000277, -0.000497, 0.999998],
  'mixamorigRightHandPinky3': [-0.001416, 0.005595, 0.004607, 0.999973],
  'mixamorigRightHandRing1': [0.018208, 0.03436, 0.036855, 0.998564],
  'mixamorigRightHandRing2': [-0.000657, -0.015477, -0.010035, 0.99983],
  'mixamorigRightHandRing3': [0.001816, 0.0031, -0.007205, 0.999968],
  'mixamorigRightHandThumb1': [0.190023, 0.058826, -0.347878, 0.916194],
  'mixamorigRightHandThumb2': [0.018014, 0.020969, 0.220636, 0.974964],
  'mixamorigRightHandThumb3': [-0.014499, -0.034662, -0.0116, 0.999227],
  'mixamorigRightLeg': [-0.022988, 0.000661, -8e-05, 0.999736],
  'mixamorigRightShoulder': [0.518171, -0.513439, 0.482993, 0.484353],
  'mixamorigRightToeBase': [0.236522, -0.000664, 0.002051, 0.971624],
  'mixamorigRightUpLeg': [4.9e-05, 0.003257, 0.999995, 0.000392],
  'mixamorigSpine': [-0.018333, -0.0, 0.0, 0.999832],
  'mixamorigSpine1': [-0.038156, 0.0, 0.0, 0.999272],
  'mixamorigSpine2': [-0.056998, 0.0, -0.0, 0.998374]
};

/* ------------------------------------------------------------------ */
/* name canonicalization                                               */
/* ------------------------------------------------------------------ */
/* normalize: lowercase, strip separators, strip rig prefixes.
   Mirrors Bannon's own __normBoneKey + __buildBoneNorm prefix list, plus the
   three.ws canonicalizer's prefix handling. */

function normalizeName(name) {
  return String(name || '').toLowerCase()
    .replace(/^mixamorig\d*[:._-]*/i, '')
    .replace(/^bip0?1[:._-]?/i, '')
    .replace(/^armature[:._/-]?/i, '')
    .replace(/^(def|org|mch)[:._-]/i, '')
    .replace(/^cc_base_/i, '')
    .replace(/^joint[:._-]/i, '')
    .replace(/[^a-z0-9]/g, '');
}

/* The owner's J_ rig map (Bannon tools/mocap/move_sheet.py ALT_BONE_NAMES,
   via Brutal-Fist v10 boneNameMap.mjs). The two correspondences a name alone
   would not settle: J_Clavicle is the clavicle and J_Shoulder is the UPPER
   ARM; J_Knee is the SHIN. Root is deliberately NOT mapped — in these clips
   it is the world transform, and mapping it onto the hips spins the body. */
var J_MAP = {
  jhips: 'mixamorigHips',
  jspine1: 'mixamorigSpine', jspine2: 'mixamorigSpine1', jchest: 'mixamorigSpine2',
  jneck: 'mixamorigNeck', jhead: 'mixamorigHead',
  jclaviclel: 'mixamorigLeftShoulder', jclavicler: 'mixamorigRightShoulder',
  jshoulderl: 'mixamorigLeftArm', jshoulderr: 'mixamorigRightArm',
  jelbowl: 'mixamorigLeftForeArm', jelbowr: 'mixamorigRightForeArm',
  jwristl: 'mixamorigLeftHand', jwristr: 'mixamorigRightHand',
  jthighl: 'mixamorigLeftUpLeg', jthighr: 'mixamorigRightUpLeg',
  jlegl: 'mixamorigLeftUpLeg', jlegr: 'mixamorigRightUpLeg',
  jkneel: 'mixamorigLeftLeg', jkneer: 'mixamorigRightLeg',
  janklel: 'mixamorigLeftFoot', jankler: 'mixamorigRightFoot',
  jfootl: 'mixamorigLeftFoot', jfootr: 'mixamorigRightFoot',
  jtoel: 'mixamorigLeftToeBase', jtoer: 'mixamorigRightToeBase',
  /* 2K26 fingers: F1/F2/F3 map 1:1 onto Mixamo segments; F0 (metacarpal) and
     _stub tips have no Mixamo slot and are dropped (reported, not silent). */
  jindexf1l: 'mixamorigLeftHandIndex1', jindexf2l: 'mixamorigLeftHandIndex2', jindexf3l: 'mixamorigLeftHandIndex3',
  jindexf1r: 'mixamorigRightHandIndex1', jindexf2r: 'mixamorigRightHandIndex2', jindexf3r: 'mixamorigRightHandIndex3',
  jmiddlef1l: 'mixamorigLeftHandMiddle1', jmiddlef2l: 'mixamorigLeftHandMiddle2', jmiddlef3l: 'mixamorigLeftHandMiddle3',
  jmiddlef1r: 'mixamorigRightHandMiddle1', jmiddlef2r: 'mixamorigRightHandMiddle2', jmiddlef3r: 'mixamorigRightHandMiddle3',
  jringf1l: 'mixamorigLeftHandRing1', jringf2l: 'mixamorigLeftHandRing2', jringf3l: 'mixamorigLeftHandRing3',
  jringf1r: 'mixamorigRightHandRing1', jringf2r: 'mixamorigRightHandRing2', jringf3r: 'mixamorigRightHandRing3',
  jpinkyf1l: 'mixamorigLeftHandPinky1', jpinkyf2l: 'mixamorigLeftHandPinky2', jpinkyf3l: 'mixamorigLeftHandPinky3',
  jpinkyf1r: 'mixamorigRightHandPinky1', jpinkyf2r: 'mixamorigRightHandPinky2', jpinkyf3r: 'mixamorigRightHandPinky3',
  jthumbf1l: 'mixamorigLeftHandThumb1', jthumbf2l: 'mixamorigLeftHandThumb2', jthumbf3l: 'mixamorigLeftHandThumb3',
  jthumbf1r: 'mixamorigRightHandThumb1', jthumbf2r: 'mixamorigRightHandThumb2', jthumbf3r: 'mixamorigRightHandThumb3'
};

/* wrestling-game camelCase rig (16 joints, mhvnsnt/wrestling-game). */
var WG_MAP = {
  hips: 'mixamorigHips', spine: 'mixamorigSpine', chest: 'mixamorigSpine2', head: 'mixamorigHead',
  upperarml: 'mixamorigLeftArm', upperarmr: 'mixamorigRightArm',
  lowerarml: 'mixamorigLeftForeArm', lowerarmr: 'mixamorigRightForeArm',
  handl: 'mixamorigLeftHand', handr: 'mixamorigRightHand',
  upperlegl: 'mixamorigLeftUpLeg', upperlegr: 'mixamorigRightUpLeg',
  lowerlegl: 'mixamorigLeftLeg', lowerlegr: 'mixamorigRightLeg',
  footl: 'mixamorigLeftFoot', footr: 'mixamorigRightFoot'
};

/* Schwarzerblitz Armature_ rig (Brutal-Fist v10 boneNameMap.mjs). NOTE the
   _L/_R suffixes are MIRRORED on this rig per the game's own bones.txt —
   Armature_Arm_R drives the LEFT arm. Mapped as the authors' anatomy says. */
var SB_MAP = {
  armaturehips: 'mixamorigHips', armaturespine: 'mixamorigSpine', armaturetorso: 'mixamorigSpine2',
  armatureneck: 'mixamorigNeck', armaturehead: 'mixamorigHead',
  armaturearmr: 'mixamorigLeftArm', armaturearml: 'mixamorigRightArm',
  armatureforearmr: 'mixamorigLeftForeArm', armatureforearml: 'mixamorigRightForeArm',
  armaturewristr: 'mixamorigLeftHand', armaturewristl: 'mixamorigRightHand',
  armaturelegr: 'mixamorigLeftUpLeg', armaturelegl: 'mixamorigRightUpLeg',
  armaturelegr001: 'mixamorigLeftLeg', armaturelegl001: 'mixamorigRightLeg',
  armaturefootr: 'mixamorigLeftFoot', armaturefootl: 'mixamorigRightFoot',
  armaturefootr001: 'mixamorigLeftToeBase', armaturefootl001: 'mixamorigRightToeBase'
};

/* Cross-family aliases: plain anatomical / Daz / Blender / Unreal / VRM
   spellings, keyed by normalized name. (three.ws canonicalizer coverage,
   curated to the bones Bannon drives; the full table ships in the vendored
   @three-ws/retarget dist for the ESM path.) */
var EXTRA_MAP = {
  pelvis: 'mixamorigHips', torso: 'mixamorigSpine2', abdomen: 'mixamorigSpine', skull: 'mixamorigHead',
  spine01: 'mixamorigSpine', spine02: 'mixamorigSpine1', spine03: 'mixamorigSpine2',
  spine1: 'mixamorigSpine1', spine2: 'mixamorigSpine2',
  leftshoulder: 'mixamorigLeftShoulder', rightshoulder: 'mixamorigRightShoulder',
  shoulderl: 'mixamorigLeftShoulder', shoulderr: 'mixamorigRightShoulder',
  claviclel: 'mixamorigLeftShoulder', clavicler: 'mixamorigRightShoulder',
  collarleft: 'mixamorigLeftShoulder', collarright: 'mixamorigRightShoulder',
  lshldr: 'mixamorigLeftShoulder', rshldr: 'mixamorigRightShoulder',
  leftarm: 'mixamorigLeftArm', rightarm: 'mixamorigRightArm',
  upperarml: 'mixamorigLeftArm', upperarmr: 'mixamorigRightArm',
  arml: 'mixamorigLeftArm', armr: 'mixamorigRightArm',
  lupperarm: 'mixamorigLeftArm', rupperarm: 'mixamorigRightArm',
  upperarm: 'mixamorigLeftArm',
  leftforearm: 'mixamorigLeftForeArm', rightforearm: 'mixamorigRightForeArm',
  forearml: 'mixamorigLeftForeArm', forearmr: 'mixamorigRightForeArm',
  lowerarml: 'mixamorigLeftForeArm', lowerarmr: 'mixamorigRightForeArm',
  lforearm: 'mixamorigLeftForeArm', rforearm: 'mixamorigRightForeArm',
  lefthand: 'mixamorigLeftHand', righthand: 'mixamorigRightHand',
  handl: 'mixamorigLeftHand', handr: 'mixamorigRightHand',
  lhand: 'mixamorigLeftHand', rhand: 'mixamorigRightHand',
  leftupleg: 'mixamorigLeftUpLeg', rightupleg: 'mixamorigRightUpLeg',
  thighl: 'mixamorigLeftUpLeg', thighr: 'mixamorigRightUpLeg',
  lthigh: 'mixamorigLeftUpLeg', rthigh: 'mixamorigRightUpLeg',
  uplegl: 'mixamorigLeftUpLeg', uplegr: 'mixamorigRightUpLeg',
  leftleg: 'mixamorigLeftLeg', rightleg: 'mixamorigRightLeg',
  calfl: 'mixamorigLeftLeg', calfr: 'mixamorigRightLeg',
  shinl: 'mixamorigLeftLeg', shinr: 'mixamorigRightLeg',
  lshin: 'mixamorigLeftLeg', rshin: 'mixamorigRightLeg',
  lowerlegl: 'mixamorigLeftLeg', lowerlegr: 'mixamorigRightLeg',
  leftfoot: 'mixamorigLeftFoot', rightfoot: 'mixamorigRightFoot',
  footl: 'mixamorigLeftFoot', footr: 'mixamorigRightFoot',
  lfoot: 'mixamorigLeftFoot', rfoot: 'mixamorigRightFoot',
  lefttoebase: 'mixamorigLeftToeBase', righttoebase: 'mixamorigRightToeBase',
  toel: 'mixamorigLeftToeBase', toer: 'mixamorigRightToeBase',
  ltoe: 'mixamorigLeftToeBase', rtoe: 'mixamorigRightToeBase',
  balll: 'mixamorigLeftToeBase', ballr: 'mixamorigRightToeBase'
};

/* Deliberately unmapped: never a canonical bone. Returned as null with the
   reason recorded by callers (dropped, not silent). */
var DROP_NAMES = {
  root: 'world-transform', janimorigin: 'origin-null', jopponent: 'opponent-null',
  jdock: 'dock-null', jfootikl: 'ik-target', jfootikr: 'ik-target',
  jcam1: 'camera', jcam2: 'camera', jcamoffset: 'camera', jcam1fov: 'camera', jcam2fov: 'camera',
  jjaw: 'face', jeye: 'face', jeyel: 'face', jeyer: 'face',
  jupperteeth: 'face', jlowerteeth: 'face',
  jtongue1: 'face', jtongue2: 'face', jtongue3: 'face', jtongue4: 'face'
};

/* Resolve any source bone name to its canonical Mixamo-spelled bone, or null.
   Order: exact canonical name, J_ map, Schwarzerblitz map, WG map, extra
   aliases. Prefix-stripped retry covers namespace spellings
   (mixamorig:LeftArm, mixamorig9Hips, Armature_Hips). */
function canonicalBone(name) {
  if (!name || typeof name !== 'string') return null;
  var raw = name;
  /* already canonical (incl. namespace spellings) */
  var canon = raw.replace(/^mixamorig[0-9:._-]*(?=[A-Z])/, 'mixamorig');
  if (CANON_BONES.indexOf(canon) !== -1) return canon;
  /* unprefixed canonical spelling (LeftArm, Hips, LeftHandIndex1, ...) */
  if (CANON_BONES.indexOf('mixamorig' + raw) !== -1) return 'mixamorig' + raw;
  /* raw key (no prefix strip): the J_ and Schwarzerblitz maps are keyed WITH
     their prefixes, and the Schwarzerblitz _L/_R mirror must win over the
     generic armr->RightArm alias — so these two maps go first. */
  var rawKey = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (SB_MAP[rawKey]) return SB_MAP[rawKey];
  if (J_MAP[rawKey]) return J_MAP[rawKey];
  var key = normalizeName(raw);
  if (J_MAP[key]) return J_MAP[key];
  if (WG_MAP[key]) return WG_MAP[key];
  if (EXTRA_MAP[key]) return EXTRA_MAP[key];
  /* strip a leading j_ (2K26) / armature / bip prefix and retry once */
  var stripped = key.replace(/^(j|armature|bip\d*)/, '');
  if (stripped !== key) {
    if (EXTRA_MAP[stripped]) return EXTRA_MAP[stripped];
    if (WG_MAP[stripped]) return WG_MAP[stripped];
  }
  /* _l/_r and .L/.R suffix forms collapse to the same key after normalize */
  return null;
}

function dropReason(name) {
  var key = normalizeName(name);
  var rawKey = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (DROP_NAMES[key] || DROP_NAMES[rawKey]) return DROP_NAMES[key] || DROP_NAMES[rawKey];
  var noJ = rawKey.replace(/^j/, '');
  if (DROP_NAMES[noJ]) return DROP_NAMES[noJ];
  if (key.indexOf('stub') !== -1) return 'stub-tip';
  if (key.charAt(0) === 'h' && /^(h_|h)[a-z]/.test(name.toLowerCase().replace(/[^a-z]/g, '')) && key !== 'head' && key !== 'hips') {
    /* 2K26 H_* helper/volume/jiggle joints (H_Pec, H_Lat, H_Delt, H_Knee_...):
       driven by the engine's secondary-motion pass, never by clips. */
    if (/^h[a-z]/.test(key) && name.charAt(0) === 'H' && name.charAt(1) === '_') return 'helper-joint';
  }
  if (/^(jindexf0|jmiddlef0|jringf0|jpinkyf0)/.test(key)) return 'metacarpal-no-slot';
  return 'no-canonical-bone';
}

/* ------------------------------------------------------------------ */
/* axis remap: WWE 2K26 (AnimIT) space -> canonical three.js space     */
/* ------------------------------------------------------------------ */
/* 2K26 axes per the CLIPS2K26 brick: +X left, -Y up, -Z forward.
   Canonical three.js: character faces +Z, left is +X, up is +Y.
   The basis change is M = diag(1,-1,-1) — a proper rotation (det +1),
   180 degrees about X. Vectors map (x,y,z) -> (x,-y,-z); quaternions are
   conjugated by r = (1,0,0,0): q' = r.q.r^-1.
   LIVE-CHECK NOTE: this mapping is derived from the documented axis
   statement + three.js Y-up right-handed space and is unit-tested for
   internal consistency (round-trip identity, known-rotation mapping).
   It has NOT been verified against a rendered 2K26 model yet — the first
   landed AnimIT conversion must be eye-checked on a real 2K26 GLB; if the
   figure faces backward or mirrors, the fix is AXIS_MAP (one constant). */
var K26_AXIS_Q = [1, 0, 0, 0];
var K26_AXIS_Q_INV = [-1, 0, 0, 0];
function k26VecToThree(v) { return [v[0], -v[1], -v[2]]; }
function k26QuatToThree(q) {
  return qMul(qMul(K26_AXIS_Q, qNorm(q)), K26_AXIS_Q_INV);
}
function threeVecToK26(v) { return [v[0], -v[1], -v[2]]; }
function threeQuatToK26(q) {
  return qMul(qMul(K26_AXIS_Q_INV, qNorm(q)), K26_AXIS_Q);
}

/* ------------------------------------------------------------------ */
/* bind correction + world-delta retarget                              */
/* ------------------------------------------------------------------ */
/* three.ws bindCorrections, dependency-free form.
   With world rests: L = Rt.WT^-1.WS.Rs^-1, R = WS^-1.WT, q' = L.q.R.
   Without: L = Rt.Rs^-1, q' = L.q. Identity corrections return nulls. */
function bindCorrection(rs, rt, ws, wt) {
  var L = null, R = null;
  if (ws && wt) {
    L = qMul(qMul(qMul(rt, qInv(wt)), ws), qInv(rs));
    R = qMul(qInv(ws), wt);
    if (1 - Math.abs(R[3]) < 1e-6) R = null;
  } else {
    L = qMul(rt, qInv(rs));
  }
  if (1 - Math.abs(L[3]) < 1e-6) L = null;
  if (!L && !R) return null;
  return { L: L, R: R };
}
function correctQuat(q, corr) {
  if (!corr) return qNorm(q);
  var out = qNorm(q);
  if (corr.L) out = qMul(corr.L, out);
  if (corr.R) out = qMul(out, corr.R);
  return qNorm(out);
}

/* Chain local rest quats into world rest quats (parent-first order). */
function worldRests(localRest, parentMap, order) {
  var world = {};
  order.forEach(function (b) {
    var p = parentMap[b];
    var lq = localRest[b] || IDENTITY_Q;
    world[b] = p ? qMul(world[p] || IDENTITY_Q, lq) : qNorm(lq);
  });
  return world;
}

/* Retarget ONE pose frame across rests (world-delta method — the three.ws
   formula q' = L.q.R in world-quat form).
   srcLocal: {canonBone: quat} source absolute local quats (missing = rest).
   srcRest/tgtRest: {local: {bone: quat}, parent: {bone: parent|null},
   order: [bones parent-first]}.
   Returns {canonBone: quat} target absolute local quats.
   Method per bone: D = WA.WS^-1 (source world-frame delta from rest),
   TA = D.WT (same world delta applied to the target world rest),
   TL = TA_parent^-1.TA (back to target local).
   Composition order matters: the delta is a WORLD-space rotation, so it
   goes on the LEFT of the target rest. (The local-frame variant
   TA = WT.WS^-1.WA preserves joint angles, not the world pose — with
   Mixamo rests the thigh alone is 180 deg off rest, so the local variant
   misplaces limbs by up to 180 deg; the harness cross-checks this function
   against bindCorrection/correctQuat, the per-bone three.ws form, and
   against FK bone directions on 3 rigs.) For an identity-rest source this
   reduces to D = WA; for target == source rest it is the identity. */
function retargetFrame(srcLocal, srcRest, tgtRest) {
  var srcWorldRest = worldRests(srcRest.local, srcRest.parent, srcRest.order);
  var tgtWorldRest = worldRests(tgtRest.local, tgtRest.parent, tgtRest.order);
  var srcWorldAnim = {}, tgtWorldAnim = {}, out = {};
  srcRest.order.forEach(function (b) {
    var p = srcRest.parent[b];
    var lq = srcLocal[b] || srcRest.local[b] || IDENTITY_Q;
    srcWorldAnim[b] = p ? qMul(srcWorldAnim[p], lq) : qNorm(lq);
  });
  tgtRest.order.forEach(function (b) {
    var p = tgtRest.parent[b];
    var wa = srcWorldAnim[b] || srcWorldRest[b] || IDENTITY_Q;
    var d = qMul(wa, qInv(srcWorldRest[b] || IDENTITY_Q));
    var ta = qMul(d, tgtWorldRest[b] || IDENTITY_Q);
    tgtWorldAnim[b] = ta;
    out[b] = p ? qMul(qInv(tgtWorldAnim[p]), ta) : qNorm(ta);
  });
  return out;
}

/* Bind-relative re-base, LOCAL-delta form (Brutal-Fist locked contract):
   q(t) = q_bind.q_src(0)^-1.q_src(t). Preserves each bone's LOCAL rotation
   relative to its frame 0 — correct when the source and target rests share
   bone frames, an approximation otherwise. The AnimIT path does NOT use
   this: it re-bases in WORLD space via retargetFrame (frame-0 world rests
   -> identity), which preserves the world pose across the 2K26 rest's
   ~180 deg bone-frame flips. Kept for the TS bridge (which re-implements
   Brutal-Fist's applyBindRelativeQuaternionTracks verbatim) and for clips
   whose source/target rests are frame-matched. */
function rebaseTrack(quats, qBind) {
  if (!quats || !quats.length) return [];
  var q0inv = qInv(quats[0]);
  var bind = qBind || IDENTITY_Q;
  return quats.map(function (q) { return qNorm(qMul(qMul(bind, q0inv), q)); });
}

/* World-space re-base of a whole clip: the clip's frame-0 (or provided
   rest) locals define the source rest; retargetFrame moves every frame
   onto the target rest (identity for the canonical library). This is the
   correct re-base when the source rest's bone frames differ from the
   target's (2K26 frame-0 locals sit ~180 deg from identity). */
function rebaseClipWorld(tracks, frames, restLocals, parentMap, order) {
  var srcRest = { local: restLocals, parent: parentMap, order: order };
  var tgtRest = { local: {}, parent: parentMap, order: order };
  order.forEach(function (b) { tgtRest.local[b] = IDENTITY_Q; });
  var out = {};
  Object.keys(tracks).forEach(function (b) { out[b] = []; });
  for (var i = 0; i < frames; i++) {
    var srcLocal = {};
    Object.keys(tracks).forEach(function (b) {
      var t = tracks[b];
      srcLocal[b] = t[Math.min(i, t.length - 1)];
    });
    var rebased = retargetFrame(srcLocal, srcRest, tgtRest);
    Object.keys(tracks).forEach(function (b) { out[b].push(rebased[b] || IDENTITY_Q); });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* forward kinematics                                                  */
/* ------------------------------------------------------------------ */
/* FK one frame: localQuats {bone: quat} + restPos + parent + rootOffset
   -> {bone: [x,y,z]} world positions + {bone: quat} world quats.
   restPos are absolute rest positions (canonical T-pose). rootOffset is
   added to the root bone's rest position (hips translation). */
function fkFrame(localQuats, restPos, parentMap, order, rootOffset) {
  var worldQ = {}, worldP = {};
  order.forEach(function (b) {
    var p = parentMap[b];
    var lq = localQuats[b] || IDENTITY_Q;
    var rp = restPos[b] || [0, 0, 0];
    if (!p) {
      worldQ[b] = qNorm(lq);
      worldP[b] = vAdd(rp, rootOffset || [0, 0, 0]);
    } else {
      worldQ[b] = qMul(worldQ[p], lq);
      var off = vSub(rp, restPos[p] || [0, 0, 0]);
      worldP[b] = vAdd(worldP[p], qRotVec(worldQ[p], off));
    }
  });
  return { pos: worldP, quat: worldQ };
}

/* ------------------------------------------------------------------ */
/* positions -> rotations (wh-mocap-viewer position streams)           */
/* ------------------------------------------------------------------ */
/* A position stream carries no twist: each chained bone gets the minimal
   (swing-only) rotation taking its rest direction to its animated
   direction; the hips get a full basis from the torso + hip axes; end
   bones (head/hands/feet/toes) keep rest orientation. This is the inverse
   of wh-mocap-viewer tools/fk-export.mjs (which FKs quats -> positions).
   frames: [{joint: [x,y,z]}...] in CANONICAL space (yaw already applied).
   Returns {tracks: {canonBone: [quat...]}, rootPos: [[x,y,z]...],
   meta: {bones, frames, dropped}} — rootPos is the Hips world position per
   frame (caller subtracts frame 0 for the bone offset). */
var POS_CHILD = {
  mixamorigSpine: 'mixamorigSpine1', mixamorigSpine1: 'mixamorigSpine2',
  mixamorigSpine2: 'mixamorigNeck', mixamorigNeck: 'mixamorigHead',
  mixamorigLeftShoulder: 'mixamorigLeftArm', mixamorigLeftArm: 'mixamorigLeftForeArm',
  mixamorigLeftForeArm: 'mixamorigLeftHand',
  mixamorigRightShoulder: 'mixamorigRightArm', mixamorigRightArm: 'mixamorigRightForeArm',
  mixamorigRightForeArm: 'mixamorigRightHand',
  mixamorigLeftUpLeg: 'mixamorigLeftLeg', mixamorigLeftLeg: 'mixamorigLeftFoot',
  mixamorigLeftFoot: 'mixamorigLeftToeBase',
  mixamorigRightUpLeg: 'mixamorigRightLeg', mixamorigRightLeg: 'mixamorigRightFoot',
  mixamorigRightFoot: 'mixamorigRightToeBase'
};
function rotationsFromPositions(frames, joints) {
  var result = { tracks: {}, rootPos: [], meta: { bones: 0, frames: frames.length, dropped: [] } };
  if (!frames || !frames.length) return result;
  /* joint-name -> canonical map for this stream (names are already canonical-ish) */
  var cmap = {};
  joints.forEach(function (j) {
    var c = canonicalBone(j);
    if (c) cmap[j] = c;
    else result.meta.dropped.push(j);
  });
  /* rest directions (canonical T-pose, world space) */
  var restDir = {};
  Object.keys(POS_CHILD).forEach(function (b) {
    var ch = POS_CHILD[b];
    restDir[b] = vNorm(vSub(CANON_REST_POS[ch], CANON_REST_POS[b]));
  });
  var inv = {}; /* canonical -> stream joint name */
  Object.keys(cmap).forEach(function (j) { inv[cmap[j]] = j; });
  function posAt(frame, canonBone) {
    var j = inv[canonBone];
    if (!j) return null;
    var p = frame[j];
    return p && p.length === 3 ? p : null;
  }
  CANON_BONES.forEach(function (b) { result.tracks[b] = []; });
  frames.forEach(function (frame) {
    /* hips basis: up = hips->spine (the DIRECT child — using hips->chest
       misaligns the hips->spine segment by up to ~23 deg when the spine
       curves, e.g. a folded victim), left = right-leg -> left-leg.
       Falls back to hips->chest if the spine joint is missing. */
    var hipsP = posAt(frame, 'mixamorigHips');
    var spineP = posAt(frame, 'mixamorigSpine') || posAt(frame, 'mixamorigSpine2');
    var legL = posAt(frame, 'mixamorigLeftUpLeg');
    var legR = posAt(frame, 'mixamorigRightUpLeg');
    var worldQ = {};
    if (hipsP && spineP && legL && legR) {
      var up = vNorm(vSub(spineP, hipsP));
      var left = vNorm(vSub(legL, legR));
      if (vLen(up) > EPS && vLen(left) > EPS) {
        var fwd = vNorm(vCross(left, up));
        var up2 = vCross(fwd, left);
        worldQ.mixamorigHips = qFromBasis(left, up2, fwd);
      }
    }
    if (!worldQ.mixamorigHips) worldQ.mixamorigHips = [0, 0, 0, 1];
    /* chained bones, parent-first: minimal swing from rest direction */
    CANON_ORDER.forEach(function (b) {
      if (b === 'mixamorigHips') return;
      var ch = POS_CHILD[b];
      var bp = posAt(frame, b);
      var cp = ch ? posAt(frame, ch) : null;
      if (bp && cp && restDir[b]) {
        var animDir = vNorm(vSub(cp, bp));
        if (vLen(animDir) > EPS) worldQ[b] = qFromUnitVectors(restDir[b], animDir);
      }
      if (!worldQ[b]) {
        var p = CANON_PARENT[b];
        worldQ[b] = p ? (worldQ[p] || IDENTITY_Q) : IDENTITY_Q;
      }
    });
    /* world -> local, parent-first */
    CANON_ORDER.forEach(function (b) {
      var p = CANON_PARENT[b];
      var local = p ? qMul(qInv(worldQ[p] || IDENTITY_Q), worldQ[b] || IDENTITY_Q) : qNorm(worldQ[b] || IDENTITY_Q);
      result.tracks[b].push(qNorm(local));
    });
    result.rootPos.push(hipsP ? hipsP.slice() : CANON_REST_POS.mixamorigHips.slice());
  });
  result.meta.bones = Object.keys(cmap).length;
  return result;
}

/* ------------------------------------------------------------------ */
/* canonical clip shape + adapters                                     */
/* ------------------------------------------------------------------ */
/* Canonical clip: {name, dur, fps, times:[s...],
 *   tracks: {canonBone: [quat...]},            (absolute local quats,
 *                                                canonical identity rest)
 *   rootPos: [[x,y,z]...] | null,              (hips world pos per frame,
 *                                                canonical space; null = in-place)
 *   meta: {source, mapped:[canonBone...], dropped:[{bone, reason}],
 *          roles?, pairId?}} */

function canonicalClipFromTracks(name, dur, times, tracks, rootPos, meta) {
  return {
    name: name, dur: dur,
    fps: (times && times.length > 1) ? (times.length - 1) / Math.max(dur, 1e-6) : 0,
    times: times || [], tracks: tracks || {}, rootPos: rootPos || null,
    meta: meta || {}
  };
}

/* wrestling-game JSON: {clips: {id: {dur, times, atk: {joint: [quat...]},
   vic: {...}}}} — 16-joint quats, identity rest (measured: every joint is
   identity at t=0), NO root translation (stays in the FBX). */
function wgToCanonical(json) {
  var out = { ok: false, reason: null, clips: {} };
  try {
    if (!json || !json.clips) { out.reason = 'bad-shape'; return out; }
    var ids = Object.keys(json.clips);
    if (!ids.length) { out.reason = 'no-clips'; return out; }
    ids.forEach(function (id) {
      var c = json.clips[id];
      ['atk', 'vic'].forEach(function (role) {
        var src = c[role];
        if (!src) return;
        var tracks = {}, mapped = [], dropped = [];
        Object.keys(src).forEach(function (joint) {
          var canon = canonicalBone(joint);
          var qs = src[joint] || [];
          if (!canon) { dropped.push({ bone: joint, reason: dropReason(joint) }); return; }
          tracks[canon] = qs.map(function (q) { return qIsFinite(q) ? qNorm(q) : [0, 0, 0, 1]; });
          mapped.push(canon);
        });
        out.clips[id + ':' + role] = canonicalClipFromTracks(
          id + '_' + role, c.dur || 0, c.times || [], tracks, null,
          { source: 'wrestling-game', clipId: id, role: role, mapped: mapped, dropped: dropped,
            rootMotion: 'none-in-json' });
      });
    });
    out.ok = true;
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* wh-mocap-viewer JSON: wh-mocap-clip/1 position streams. Frames are world
   joint positions in the pair frame (thrower base (0,0,0) facing +X, victim
   base (+1.0,0,0) facing -X). Base-subtract, yaw into canonical facing
   (thrower -90 deg, victim +90 deg about Y), then positions -> rotations. */
function rotYVec(v, theta) {
  var c = Math.cos(theta), s = Math.sin(theta);
  return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
}
function whToCanonical(json) {
  var out = { ok: false, reason: null, clip: null };
  try {
    if (!json || json.format !== 'wh-mocap-clip/1' || !json.frames || !json.frames.length) {
      out.reason = 'bad-shape'; return out;
    }
    var role = json.role || 'thrower';
    var yaw = role === 'victim' ? Math.PI / 2 : -Math.PI / 2;
    var base = json.base || [0, 0, 0];
    var frames = json.frames.map(function (fr) {
      var o = {};
      Object.keys(fr).forEach(function (j) {
        var p = fr[j];
        if (p && p.length === 3) o[j] = rotYVec(vSub(p, base), yaw);
      });
      return o;
    });
    var conv = rotationsFromPositions(frames, json.joints || Object.keys(frames[0] || {}));
    var fps = json.srcFps || 30;
    var dur = frames.length / fps;
    var times = frames.map(function (_, i) { return i / fps; });
    /* hips bone offset = root world pos minus canonical rest hips pos */
    var restHips = CANON_REST_POS.mixamorigHips;
    var rootOff = conv.rootPos.map(function (p) { return vSub(p, restHips); });
    out.clip = canonicalClipFromTracks(
      json.id || 'wh-clip', dur, times, conv.tracks, rootOff,
      { source: 'wh-mocap-viewer', clipId: json.id, role: role, game: json.game,
        move: json.move, moveName: json.moveName, sourceClip: json.sourceClip,
        mapped: Object.keys(conv.tracks).filter(function (b) { return conv.tracks[b].length; }),
        dropped: conv.meta.dropped.map(function (j) { return { bone: j, reason: dropReason(j) }; }),
        rootMotion: 'hips-world-pos', pairFrameYawDeg: yaw * 180 / Math.PI,
        twist: 'lost-positions-have-no-twist', endBones: 'rest-orientation' });
    out.ok = true;
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* AnimIT decoded 2K26 clip: {frames, fps, duration_s, bones: [{hash, t, q}]}
   (or the BANNON_CLIPS2K26 loadClipAnim record wrapping it in .clip).
   Tracks are absolute local quats in 2K26 space + cm translation offsets.
   Conversion: name via jointHashes, axis remap to three-space, re-base onto
   the canonical identity rest (frame 0 stands in for rest unless opts.rest
   supplies real 2K26 rest quats — the upgrade path), hips t -> root motion.
   Unnamed hashes (the known prop/IK hash per clip) are dropped, reported. */
function animitToCanonical(input, jointHashes, opts) {
  var out = { ok: false, reason: null, clip: null };
  try {
    opts = opts || {};
    var clip = (input && input.clip) ? input.clip : input;
    if (!clip || !clip.ok || !clip.bones || !clip.bones.length) { out.reason = 'bad-shape'; return out; }
    var hashes = jointHashes || {};
    var frames = clip.frames || 0;
    var fps = clip.fps || 60;
    var dur = clip.duration_s || (frames / fps);
    var times = [];
    for (var i = 0; i < frames; i++) times.push(i / fps);
    var tracks = {}, mapped = [], dropped = [];
    var rootOff = null;
    clip.bones.forEach(function (bone) {
      var joint = bone.joint || hashes[String(bone.hash || '').toUpperCase()];
      if (!joint) { dropped.push({ bone: String(bone.hash), reason: 'unnamed-hash' }); return; }
      var canon = canonicalBone(joint);
      if (!canon) { dropped.push({ bone: joint, reason: dropReason(joint) }); return; }
      var qs = (bone.q || []).map(function (q) { return qIsFinite(q) ? k26QuatToThree(q) : [0, 0, 0, 1]; });
      if (!qs.length) { dropped.push({ bone: joint, reason: 'no-keys' }); return; }
      tracks[canon] = qs;
      mapped.push(canon);
      if (canon === 'mixamorigHips' && bone.t) {
        rootOff = bone.t.map(function (t) {
          var v = k26VecToThree([t[0] || 0, t[1] || 0, t[2] || 0]);
          return [v[0] / 100, v[1] / 100, v[2] / 100]; /* cm -> m */
        });
      }
    });
    /* world-space re-base onto the canonical identity rest: the source
       rest is the provided rest (opts.rest, per-bone LOCAL quats) or the
       clip's own frame 0. NOT a per-track local re-base — the 2K26 rest's
       bone frames sit ~180 deg from identity, so only the world form
       preserves the pose (see rebaseClipWorld / retargetFrame). */
    if (mapped.length) {
      var restLocals = {};
      mapped.forEach(function (canon) {
        restLocals[canon] = (opts.rest && opts.rest[canon]) || tracks[canon][0] || IDENTITY_Q;
      });
      tracks = rebaseClipWorld(tracks, frames, restLocals, CANON_PARENT, CANON_ORDER);
    }
    out.clip = canonicalClipFromTracks(
      clip.clip_hash || clip.move_name || 'animit-clip', dur, times, tracks, rootOff,
      { source: 'animit-2k26', clipHash: clip.clip_hash, motionId: clip.motion_id,
        moveName: clip.move_name, mapped: mapped, dropped: dropped,
        restBasis: opts.rest ? 'provided-rest-world-rebase' : 'frame-0-world-rebase',
        rootMotion: rootOff ? 'hips-t-offsets-cm' : 'none' });
    out.ok = mapped.length > 0;
    if (!out.ok) out.reason = 'no-mapped-tracks';
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* Bannon authored keys[] Euler motion ({dur, keys:[{t, bones:{bone:
   {rx,ry,rz}}}]} — the 973-clip library's format, cf. BannonClipRuntime).
   Forward-fills missing bones per key (last known quat, else identity). */
function bannonKeysToCanonical(motion, name) {
  var out = { ok: false, reason: null, clip: null };
  try {
    if (!motion || !motion.keys || !motion.keys.length) { out.reason = 'bad-shape'; return out; }
    var times = motion.keys.map(function (k) { return k.t || 0; });
    var tracks = {}, mapped = [], dropped = [], last = {};
    motion.keys.forEach(function (key) {
      var bones = key.bones || {};
      Object.keys(bones).forEach(function (raw) {
        var canon = canonicalBone(raw);
        if (!canon) {
          if (!dropped.some(function (d) { return d.bone === raw; }))
            dropped.push({ bone: raw, reason: dropReason(raw) });
          return;
        }
        if (!tracks[canon]) { tracks[canon] = []; mapped.push(canon); }
        var e = bones[raw];
        last[canon] = qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
      });
      /* forward-fill every mapped bone at this key */
      mapped.forEach(function (canon) {
        tracks[canon].push(last[canon] || [0, 0, 0, 1]);
      });
    });
    out.clip = canonicalClipFromTracks(
      name || 'bannon-keys', motion.dur || 0, times, tracks, null,
      { source: 'bannon-keys-euler', mapped: mapped, dropped: dropped, rootMotion: 'none-in-keys' });
    out.ok = mapped.length > 0;
    if (!out.ok) out.reason = 'no-mapped-tracks';
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* ------------------------------------------------------------------ */
/* STUDIO clip baker                                                   */
/* ------------------------------------------------------------------ */
/* Engine NEUTRAL pose (BANNON_v150.html STUDIO block) — the pose layer's
   rest values, meters, J-space (forward +X, up +Y, left +Z). */
var NEUTRAL = {
  pelvis: [0, 0.90, 0], chest: [0.06, 1.28, 0], head: [0.05, 1.64, 0],
  shL: [0.02, 1.34, 0.21], haL: [0.30, 1.34, 0.12],
  shR: [0.02, 1.34, -0.21], haR: [0.26, 1.42, -0.10],
  hipL: [0, 0.82, 0.13], ftL: [0.05, 0.05, 0.15],
  hipR: [0, 0.82, -0.13], ftR: [0.05, 0.05, -0.15],
  elL: [0.14, 1.024, 0.232], elR: [0.14, 0.968, -0.232],
  knL: [0.04, 0.46, 0.16], knR: [0.04, 0.46, -0.16],
  clavL: [0.02, 1.33, 0.13], clavR: [0.02, 1.33, -0.13],
  spineLow: [0, 1.04, 0], spineMid: [0.03, 1.20, 0]
};
/* Canonical bone -> J-space pose joint (engine MOCAP_BONE_MAP, same mapping). */
var POSE_JOINTS = {
  mixamorigHips: 'pelvis', mixamorigSpine: 'spineLow', mixamorigSpine1: 'spineMid',
  mixamorigSpine2: 'chest', mixamorigHead: 'head',
  mixamorigLeftShoulder: 'clavL', mixamorigLeftArm: 'shL', mixamorigLeftForeArm: 'elL',
  mixamorigLeftHand: 'haL', mixamorigRightShoulder: 'clavR', mixamorigRightArm: 'shR',
  mixamorigRightForeArm: 'elR', mixamorigRightHand: 'haR',
  mixamorigLeftUpLeg: 'hipL', mixamorigLeftLeg: 'knL', mixamorigLeftFoot: 'ftL',
  mixamorigRightUpLeg: 'hipR', mixamorigRightLeg: 'knR', mixamorigRightFoot: 'ftR'
};
/* Canonical three-space (facing +Z, left +X) -> J-space (forward +X, up +Y,
   left +Z): v_J = (v_c.z, v_c.y, v_c.x). Same axis correspondence as the
   engine's own poseFromLandmarks comment (forward=+x, up=+y, lateral=+z).
   POSE_MIRROR flips lateral if a live check ever shows the J targets
   mirrored (the engine's own MOCAP import has the same mirror flag). */
var POSE_MIRROR = false;
function canonPosToJ(p) {
  var z = POSE_MIRROR ? -p[0] : p[0];
  return [p[2], p[1], z];
}

/* Bake a canonical clip into the engine's STUDIO format:
   {dur, keys:[{t, pose, bones, morphs}]}.
   bones: Euler XYZ radians + hips tx/ty/tz root motion (meters).
   pose: FK positions, pelvis-anchored + shoulder-width scaled exactly like
   the engine's poseFromLandmarks (so the J layer tracks the bones instead
   of standing at NEUTRAL while the mesh suplexes). Root travel stays out
   of pose (pelvis-anchored) and rides on the hips bone offset, matching
   how extractClipFromGLTF splits position tracks from pose.
   Convention: ABSOLUTE (identity-rest locals ARE the pose). */
function toStudioClip(canonClip, opts) {
  var out = { ok: false, reason: null, clip: null };
  try {
    opts = opts || {};
    if (!canonClip || !canonClip.times || !canonClip.times.length || !canonClip.tracks) {
      out.reason = 'bad-shape'; return out;
    }
    var n = canonClip.times.length;
    var shoulderW = vLen(vSub(CANON_REST_POS.mixamorigLeftArm, CANON_REST_POS.mixamorigRightArm));
    var neutralW = vLen(vSub(NEUTRAL.shL, NEUTRAL.shR));
    var keys = [];
    for (var i = 0; i < n; i++) {
      var local = {};
      Object.keys(canonClip.tracks).forEach(function (b) {
        var arr = canonClip.tracks[b];
        if (arr && arr.length) local[b] = arr[Math.min(i, arr.length - 1)];
      });
      var rootOff = (canonClip.rootPos && canonClip.rootPos[i]) ? canonClip.rootPos[i] : [0, 0, 0];
      /* bones dict: Euler XYZ + root motion on hips */
      var bones = {};
      Object.keys(local).forEach(function (b) {
        var e = eulerFromQuatXYZ(local[b]);
        bones[b] = {
          rx: roundN(e[0], 4), ry: roundN(e[1], 4), rz: roundN(e[2], 4),
          sc: 1, sx: 1, sy: 1, sz: 1, tx: 0, ty: 0, tz: 0
        };
      });
      if (bones.mixamorigHips && (rootOff[0] || rootOff[1] || rootOff[2])) {
        bones.mixamorigHips.tx = roundN(rootOff[0], 4);
        bones.mixamorigHips.ty = roundN(rootOff[1], 4);
        bones.mixamorigHips.tz = roundN(rootOff[2], 4);
      }
      /* pose: FK, pelvis-anchored, shoulder-scaled (poseFromLandmarks shape) */
      var fk = fkFrame(local, CANON_REST_POS, CANON_PARENT, CANON_ORDER, [0, 0, 0]);
      var pel = fk.pos.mixamorigHips;
      var fkShoulderW = vLen(vSub(fk.pos.mixamorigLeftArm || CANON_REST_POS.mixamorigLeftArm,
        fk.pos.mixamorigRightArm || CANON_REST_POS.mixamorigRightArm));
      var sc = fkShoulderW > EPS ? neutralW / fkShoulderW : 1;
      /* clamp the scale — a crossed-arms frame must not blow the pose up */
      sc = clamp(sc, 0.5, 2.0);
      var pose = {};
      Object.keys(NEUTRAL).forEach(function (j) { pose[j] = NEUTRAL[j].slice(); });
      Object.keys(POSE_JOINTS).forEach(function (b) {
        var j = POSE_JOINTS[b];
        var p = fk.pos[b];
        if (!p || !pel) return;
        var rel = vSub(p, pel);
        var jp = canonPosToJ([rel[0] * sc, rel[1] * sc, rel[2] * sc]);
        var aP = NEUTRAL.pelvis;
        pose[j] = [roundN(aP[0] + jp[0], 4), roundN(aP[1] + jp[1], 4), roundN(aP[2] + jp[2], 4)];
      });
      keys.push({ t: roundN(canonClip.times[i], 4), pose: pose, bones: bones, morphs: {} });
    }
    var clip = { dur: canonClip.dur, keys: keys };
    clip.__retarget = {
      core: VERSION, source: (canonClip.meta && canonClip.meta.source) || 'unknown',
      clipId: (canonClip.meta && canonClip.meta.clipId) || canonClip.name,
      convention: 'absolute',
      mapped: (canonClip.meta && canonClip.meta.mapped) || [],
      dropped: (canonClip.meta && canonClip.meta.dropped) || []
    };
    /* convention stamp the engine's __clipConvention honors directly */
    clip.__conv = true;
    out.clip = clip;
    out.ok = true;
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* ------------------------------------------------------------------ */
/* per-model retarget: one library clip -> one skeleton                */
/* ------------------------------------------------------------------ */
/* modelRest: {bones: [{name, parent, restQuat, restPos}], hipHeight}
   (extracted from the live THREE model by the brick: restQuat/restPos from
   bone.userData, falling back to the bind pose). The clip's canonical
   bones are re-keyed to the model's real bone names and bind-corrected
   onto the model's rest via the world-delta method; pose + root motion
   are rescaled by hip height (three.ws hipScale, clamped 0.2-5).
   Returns {ok, clip, resolved, unresolved, dropped, hipScale, reason}.
   Never mutates the input clip. Never throws. */
function retargetStudioClipForModel(studioClip, modelRest, opts) {
  var out = { ok: false, reason: null, clip: null, resolved: 0, unresolved: 0, dropped: [], hipScale: 1 };
  try {
    opts = opts || {};
    if (!studioClip || !studioClip.keys || !studioClip.keys.length) { out.reason = 'bad-clip'; return out; }
    if (!modelRest || !modelRest.bones || !modelRest.bones.length) { out.reason = 'no-model-rest'; return out; }
    /* canonical -> model bone (first model bone canonicalizing to it) */
    var canonToModel = {}, modelCanon = {};
    modelRest.bones.forEach(function (b) {
      var c = canonicalBone(b.name);
      if (!c) return;
      if (!canonToModel[c]) canonToModel[c] = b.name;
      modelCanon[b.name] = c;
    });
    if (!canonToModel.mixamorigHips) { out.reason = 'model-has-no-hips'; return out; }
    /* target rest in canonical terms */
    var tgtLocal = {}, tgtParent = {}, tgtOrder = [];
    var byName = {};
    modelRest.bones.forEach(function (b) { byName[b.name] = b; });
    CANON_ORDER.forEach(function (c) {
      var mName = canonToModel[c];
      if (!mName) return;
      var b = byName[mName];
      tgtLocal[c] = (b.restQuat && qIsFinite(b.restQuat)) ? qNorm(b.restQuat) : [0, 0, 0, 1];
      /* parent: nearest canonical ancestor present in the model */
      var p = CANON_PARENT[c], tp = null;
      while (p) {
        if (canonToModel[p]) { tp = p; break; }
        p = CANON_PARENT[p];
      }
      tgtParent[c] = tp;
      tgtOrder.push(c);
    });
    var srcRest = { local: canonRestLocal(), parent: CANON_PARENT, order: CANON_ORDER };
    var tgtRest = { local: tgtLocal, parent: tgtParent, order: tgtOrder };
    /* hip scale: target hip height vs canonical (0.95 m) */
    var hipScale = 1;
    if (modelRest.hipHeight && modelRest.hipHeight > 0.05) {
      hipScale = clamp(modelRest.hipHeight / 0.95, 0.2, 5);
    }
    out.hipScale = hipScale;
    var resolved = {}, dropped = [];
    var keys = studioClip.keys.map(function (key) {
      /* studio bones (Euler) -> source local quats (canonical) */
      var srcLocal = {};
      Object.keys(key.bones || {}).forEach(function (raw) {
        var canon = canonicalBone(raw);
        if (!canon) {
          if (!dropped.some(function (d) { return d.bone === raw; }))
            dropped.push({ bone: raw, reason: dropReason(raw) });
          return;
        }
        var e = key.bones[raw];
        srcLocal[canon] = qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
        if (canon === 'mixamorigHips') srcLocal.__hipsT = [e.tx || 0, e.ty || 0, e.tz || 0];
      });
      var tgtLocalQ = retargetFrame(srcLocal, srcRest, tgtRest);
      var bones = {};
      Object.keys(tgtLocalQ).forEach(function (canon) {
        if (!(canon in srcLocal)) return; /* only bones the clip drives */
        var mName = canonToModel[canon];
        if (!mName) return;
        var e = eulerFromQuatXYZ(tgtLocalQ[canon]);
        bones[mName] = {
          rx: roundN(e[0], 4), ry: roundN(e[1], 4), rz: roundN(e[2], 4),
          sc: 1, sx: 1, sy: 1, sz: 1, tx: 0, ty: 0, tz: 0
        };
        resolved[canon] = true;
      });
      /* hips root motion, rescaled */
      var hipsT = srcLocal.__hipsT;
      var hipsName = canonToModel.mixamorigHips;
      if (hipsT && hipsName && bones[hipsName]) {
        bones[hipsName].tx = roundN(hipsT[0] * hipScale, 4);
        bones[hipsName].ty = roundN(hipsT[1] * hipScale, 4);
        bones[hipsName].tz = roundN(hipsT[2] * hipScale, 4);
      }
      /* pose: rescale relative positions by hipScale (pelvis-anchored) */
      var pose = {};
      Object.keys(key.pose || {}).forEach(function (j) {
        var p = key.pose[j], aP = NEUTRAL.pelvis;
        pose[j] = [
          roundN(aP[0] + (p[0] - aP[0]) * hipScale, 4),
          roundN(aP[1] + (p[1] - aP[1]) * hipScale, 4),
          roundN(aP[2] + (p[2] - aP[2]) * hipScale, 4)
        ];
      });
      return { t: key.t, pose: pose, bones: bones, morphs: key.morphs || {} };
    });
    /* unresolved = clip bones with no model counterpart */
    var clipBones = {};
    studioClip.keys.forEach(function (key) {
      Object.keys(key.bones || {}).forEach(function (raw) { clipBones[raw] = true; });
    });
    Object.keys(clipBones).forEach(function (raw) {
      var canon = canonicalBone(raw);
      if (!canon) return; /* already in dropped */
      if (!canonToModel[canon] && !dropped.some(function (d) { return d.bone === raw; }))
        dropped.push({ bone: raw, reason: 'no-model-bone' });
    });
    var clip = { dur: studioClip.dur, keys: keys };
    clip.__retarget = {
      core: VERSION, source: 'per-model-retarget',
      from: (studioClip.__retarget && studioClip.__retarget.clipId) || null,
      convention: 'absolute', hipScale: hipScale,
      resolved: Object.keys(resolved), dropped: dropped
    };
    clip.__conv = true; /* ABSOLUTE — the engine's __clipConvention honors this */
    out.clip = clip;
    out.resolved = Object.keys(resolved).length;
    out.unresolved = dropped.length;
    out.dropped = dropped;
    out.ok = out.resolved > 0;
    if (!out.ok) out.reason = 'no-bones-resolved';
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* ------------------------------------------------------------------ */
/* validation + convention measurement                                 */
/* ------------------------------------------------------------------ */

function validateStudioClip(clip) {
  var stats = { keys: 0, bones: 0, finite: true, dur: 0 };
  if (!clip || typeof clip !== 'object') return { ok: false, reason: 'not-a-clip', stats: stats };
  if (!isFinite(clip.dur) || !(clip.dur > 0)) return { ok: false, reason: 'bad-dur', stats: stats };
  if (!clip.keys || !clip.keys.length) return { ok: false, reason: 'no-keys', stats: stats };
  stats.dur = clip.dur;
  stats.keys = clip.keys.length;
  var boneSet = {};
  for (var i = 0; i < clip.keys.length; i++) {
    var k = clip.keys[i];
    if (!k || !isFinite(k.t)) return { ok: false, reason: 'bad-key-t', stats: stats };
    var bones = k.bones || {};
    for (var b in bones) {
      boneSet[b] = true;
      var e = bones[b];
      var vals = [e.rx, e.ry, e.rz, e.sc, e.sx, e.sy, e.sz, e.tx, e.ty, e.tz];
      for (var v = 0; v < vals.length; v++)
        if (vals[v] != null && !isFinite(vals[v])) { stats.finite = false; return { ok: false, reason: 'non-finite', stats: stats }; }
    }
    var pose = k.pose || {};
    for (var j in pose) {
      var p = pose[j];
      if (!p || p.length !== 3 || !isFinite(p[0]) || !isFinite(p[1]) || !isFinite(p[2])) {
        stats.finite = false; return { ok: false, reason: 'non-finite-pose', stats: stats };
      }
    }
  }
  stats.bones = Object.keys(boneSet).length;
  if (!stats.bones) return { ok: false, reason: 'no-bones', stats: stats };
  return { ok: true, reason: null, stats: stats };
}

/* Structural convention test (clip_truth.cjs method, pose-reproduction
   variant — thigh-down breaks on throws, where the victim is SUPPOSED to
   be upside down). FK the source canonical clip on the canonical rig, then
   FK the baked STUDIO clip on a Mixamo-rest rig under BOTH readings
   (absolute: local = clip quat; offset: local = rest * clip quat) and
   measure joint-position error vs the source pose at 4 phases.
   margin = max-joint-error(offset) - max-joint-error(absolute), in meters.
   Max (not mean): the wrong reading's defect is a limb displaced ~1.7 m
   (toes through the body), which the mean (~0.4 m) understates — and the
   engine's 1.0 apply-threshold is a "is the decision unambiguous" gate,
   which a >1 m worst-joint displacement unambiguously satisfies. Both the
   max scores (offsetScore/absoluteScore) and the mean scores
   (meanOffsetScore/meanAbsoluteScore) are reported so the scale is never
   mistaken for clip_truth.cjs's differently-scaled scores. */
function measureConvention(studioClip, canonClip) {
  var fallback = { absolute: true, margin: 0, offsetScore: 0, absoluteScore: 0, phases: 0 };
  try {
    if (!studioClip || !canonClip) return fallback;
    var n = canonClip.times.length;
    if (!n) return fallback;
    var phases = [0, 0.33, 0.66, 1].map(function (p) {
      return Math.min(n - 1, Math.round(p * (n - 1)));
    });
    var bones = CANON_CORE;
    var errAbs = 0, errOff = 0, count = 0, maxAbs = 0, maxOff = 0;
    phases.forEach(function (fi) {
      /* source pose (canonical identity rest) */
      var srcLocal = {};
      Object.keys(canonClip.tracks).forEach(function (b) {
        var arr = canonClip.tracks[b];
        if (arr && arr.length) srcLocal[b] = arr[Math.min(fi, arr.length - 1)];
      });
      var srcFK = fkFrame(srcLocal, CANON_REST_POS, CANON_PARENT, CANON_ORDER, [0, 0, 0]);
      /* studio clip at the same phase (nearest key) */
      var ki = Math.min(studioClip.keys.length - 1,
        Math.round(fi / Math.max(1, n - 1) * (studioClip.keys.length - 1)));
      var key = studioClip.keys[ki];
      var absLocal = {}, offLocal = {};
      Object.keys(key.bones || {}).forEach(function (raw) {
        var canon = canonicalBone(raw);
        if (!canon) return;
        var e = key.bones[raw];
        var q = qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
        absLocal[canon] = q;
        var rest = MIXAMO_REST[canon] || IDENTITY_Q;
        offLocal[canon] = qMul(rest, q);
      });
      var fkAbs = fkFrame(absLocal, CANON_REST_POS, CANON_PARENT, CANON_ORDER, [0, 0, 0]);
      var fkOff = fkFrame(offLocal, CANON_REST_POS, CANON_PARENT, CANON_ORDER, [0, 0, 0]);
      bones.forEach(function (b) {
        if (!srcFK.pos[b] || !fkAbs.pos[b] || !fkOff.pos[b]) return;
        var ea = vLen(vSub(fkAbs.pos[b], srcFK.pos[b]));
        var eo = vLen(vSub(fkOff.pos[b], srcFK.pos[b]));
        errAbs += ea; errOff += eo;
        if (ea > maxAbs) maxAbs = ea;
        if (eo > maxOff) maxOff = eo;
        count++;
      });
    });
    if (!count) return fallback;
    var aScore = errAbs / count, oScore = errOff / count;
    return {
      absolute: maxAbs < maxOff,
      margin: roundN(maxOff - maxAbs, 3),
      offsetScore: roundN(maxOff, 3),
      absoluteScore: roundN(maxAbs, 3),
      meanOffsetScore: roundN(oScore, 3),
      meanAbsoluteScore: roundN(aScore, 3),
      phases: phases.length
    };
  } catch (e) { return fallback; }
}

/* ------------------------------------------------------------------ */
/* exports                                                             */
/* ------------------------------------------------------------------ */

return {
  VERSION: VERSION,
  /* math */
  qMul: qMul, qInv: qInv, qNorm: qNorm, qClone: qClone, qIsFinite: qIsFinite,
  qAngleDeg: qAngleDeg, qFromEulerXYZ: qFromEulerXYZ, eulerFromQuatXYZ: eulerFromQuatXYZ,
  qFromUnitVectors: qFromUnitVectors, qRotVec: qRotVec, qFromBasis: qFromBasis,
  vSub: vSub, vAdd: vAdd, vScale: vScale, vLen: vLen, vNorm: vNorm, vCross: vCross, vDot: vDot,
  /* skeleton + names */
  CANON_BONES: CANON_BONES, CANON_CORE: CANON_CORE, CANON_FINGERS: CANON_FINGERS,
  CANON_PARENT: CANON_PARENT, CANON_ORDER: CANON_ORDER, CANON_REST_POS: CANON_REST_POS,
  MIXAMO_REST: MIXAMO_REST, NEUTRAL: NEUTRAL, POSE_JOINTS: POSE_JOINTS,
  canonicalBone: canonicalBone, dropReason: dropReason, normalizeName: normalizeName,
  canonRestLocal: canonRestLocal,
  /* axis + correction + retarget */
  k26VecToThree: k26VecToThree, k26QuatToThree: k26QuatToThree,
  threeVecToK26: threeVecToK26, threeQuatToK26: threeQuatToK26,
  bindCorrection: bindCorrection, correctQuat: correctQuat,
  worldRests: worldRests, retargetFrame: retargetFrame, rebaseTrack: rebaseTrack,
  rebaseClipWorld: rebaseClipWorld,
  fkFrame: fkFrame, rotationsFromPositions: rotationsFromPositions,
  /* adapters + baker + per-model */
  canonicalClipFromTracks: canonicalClipFromTracks,
  wgToCanonical: wgToCanonical, whToCanonical: whToCanonical,
  animitToCanonical: animitToCanonical, bannonKeysToCanonical: bannonKeysToCanonical,
  toStudioClip: toStudioClip, retargetStudioClipForModel: retargetStudioClipForModel,
  validateStudioClip: validateStudioClip, measureConvention: measureConvention,
  canonPosToJ: canonPosToJ
};

});
