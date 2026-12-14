/* k26-direct.js — DIRECT WWE 2K26 AnimIT clip -> engine STUDIO clip converter.
 *
 * The retarget core (retarget-core.js) routes AnimIT clips through the
 * canonical 52-bone skeleton, which DROPS fingers, toes and markers: 123 of
 * the 175 2K26 joints fall out of the canonical set. That is the right path
 * for cross-skeleton retargeting (one library, any rig) — but for 2K26
 * clips playing on 2K26 models it throws away motion the source actually
 * drives. Mars's rule: every joint the source animation drives must move.
 *
 * This module is the direct path: same skeleton on both sides (the AnimIT
 * 166 is a strict subset of the universal 175; the 9 extra are face joints
 * no body clip drives), so the conversion is a pure basis change + FK pose
 * layer, no fitting, no IK, no re-proportioning. Proven by the Toxin strike
 * lane's Blender probe: posed joint world positions match independent
 * Python FK to 0.00 cm worst-case (see bannon-toxin-perfected/strikes/
 * RETARGET_REPORT.md §2-§3 + clip_fk.py, the ground truth this mirrors).
 *
 * Semantics (clips-manifest.json conventions, verified against the data):
 *   - rotations are ABSOLUTE LOCAL quaternions [w,x,y,z] (they REPLACE the
 *     rest local rotation; they are not deltas)
 *   - translations are OFFSETS from the rest local translation (cm)
 *   - 2K26 space: +X left, -Y up, -Z forward, centimetres
 *   - Mg = diag(1,-1,-1) (180 deg about X, a proper rotation, det +1):
 *       R_gltf = Mg @ R_2k @ Mg^T   <=> quat (w,x,y,z) -> (w,x,-y,-z)
 *       t_gltf = Mg @ t_2k * 0.01   <=> (x,y,z) -> (x,-y,-z) * 0.01
 *   - the fixed GLB's rest pose equals the 2K26 rest conjugated by Mg
 *     (max rotation error 0.000002 deg, translation 0.000000 cm, all 166)
 *
 * STUDIO output (engine format, cf. retarget-core toStudioClip):
 *   { dur, keys: [{ t, pose, bones, morphs }], __conv: true, __retarget }
 *   bones: Euler XYZ radians of the remapped local quat + t offsets (m).
 *     Convention ABSOLUTE: the Euler IS the local rotation (the engine's
 *     clip block copies it straight onto the bone; rest is NOT composed).
 *     ROOT RE-BASE: J_Root is baked as IDENTITY and J_Root's children
 *     (J_Hips + the 8 markers) carry their WORLD transforms. The AnimIT
 *     root snaps 180 deg in one frame whenever the character turns past
 *     the root's facing, while the hips counter-rotate — the body is
 *     continuous but the root/hips split flips, and the engine's linear
 *     Euler lerp swings the extremities metres off mid-span. The split is
 *     arbitrary (only the world pose matters), so the re-base removes the
 *     discontinuity without changing the FK. J_Root translation is
 *     stripped (the engine owns fighter position); the hips t keeps the
 *     local slide/bob (as a world-relative offset after the re-base).
 *     Euler continuity: each key's Euler is picked (from the two XYZ
 *     solutions, 2pi-unwrapped) closest to the previous key, so the
 *     engine's linear lerp tracks the motion instead of swinging through
 *     a gimbal branch flip.
 *   pose: FK joint positions, pelvis-anchored + shoulder-scaled, J-space
 *     (forward +X, up +Y, left +Z) — the same shape as the engine's
 *     poseFromLandmarks, so the J layer tracks the bones instead of standing
 *     at NEUTRAL while the mesh suplexes.
 *
 * Dependency-free UMD (Node + browser). The baker (bake_k26_direct.cjs) is
 * the Node entry point; the verifier (verify_k26_direct.cjs) FK-checks the
 * baked clips against the source clips.
 */
(function (global, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    global.BANNON_K26_DIRECT = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
'use strict';

var VERSION = '1.1.0';
var IDENTITY_Q = [0, 0, 0, 1];
var EPS = 1e-9;

/* ---------------- math (three.js r128 verbatim where noted) ---------------- */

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
/* The two XYZ-Euler solutions for one rotation: (rx,ry,rz) and
   (rx+pi, pi-ry, rz+pi) represent the SAME rotation (R = Rx Ry Rz;
   Rx(pi) and Rz(pi) conjugate Ry back onto itself). The closed-form
   extraction can flip between them from one key to the next while the
   source quat is smooth — a gimbal branch switch, invisible at
   keys (both triples are exact) but catastrophic mid-span (the engine
   lerps Euler linearly, so the joint swings through the flip: the
   overhand punch's J_Root flipped (pi,1.45,pi)->(2pi,1.38,2pi) and the
   head deviated 3.27 m mid-span). Pick the solution closest to the
   previous key (after 2pi-unwrapping each candidate). */
function eulerFromQuatXYZContinuous(q, prev) {
  var a = eulerFromQuatXYZ(q);
  var b = [a[0] + Math.PI, Math.PI - a[1], a[2] + Math.PI];
  if (!prev) return a;
  var TWO_PI = Math.PI * 2;
  function unwrap(e) {
    return [
      e[0] + TWO_PI * Math.round((prev[0] - e[0]) / TWO_PI),
      e[1] + TWO_PI * Math.round((prev[1] - e[1]) / TWO_PI),
      e[2] + TWO_PI * Math.round((prev[2] - e[2]) / TWO_PI)
    ];
  }
  function dist(e) {
    var dx = e[0] - prev[0], dy = e[1] - prev[1], dz = e[2] - prev[2];
    return dx * dx + dy * dy + dz * dz;
  }
  var ua = unwrap(a), ub = unwrap(b);
  return dist(ub) < dist(ua) ? ub : ua;
}
function qFromEulerZYX(rx, ry, rz) {
  var qx = [Math.sin(rx / 2), 0, 0, Math.cos(rx / 2)];
  var qy = [0, Math.sin(ry / 2), 0, Math.cos(ry / 2)];
  var qz = [0, 0, Math.sin(rz / 2), Math.cos(rz / 2)];
  return qMul(qz, qMul(qy, qx));
}
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vLen(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function roundN(v, dp) {
  var p = Math.pow(10, dp);
  var r = Math.round(v * p) / p;
  return r === 0 ? 0 : r; /* avoid -0 in baked JSON */
}

/* ---------------- 2K26 -> three.js basis change (Mg) ---------------- */
/* Mg = diag(1,-1,-1). As a quat conjugation by r=(1,0,0,0): q' = r.q.r^-1
   = (w,x,-y,-z). The direct component form is identical (verified: the
   conjugation expands to exactly this); the direct form is used. */
/* Input q is [w,x,y,z] (AnimIT order); output is [x,y,z,w] (three.js order).
   Mg remap: (w,x,y,z) -> (w,x,-y,-z), so [x,y,z,w] = [x,-y,-z,w]. */
function k26QuatToThree(q) { return [q[1], -q[2], -q[3], q[0]]; }
function k26VecToThree(v) { return [v[0], -v[1], -v[2]]; }

/* FNV-1a 64 of a bone name — the clip hash function (same as the AnimIT
   porter, animit/app/Porter/engine/k26/k26.py). BigInt; returns null when
   BigInt is unavailable (browser fallback: the caller passes resolved
   names). Hex string, uppercase, zero-padded to 16. */
function fnv1a64Hex(name) {
  try {
    if (typeof BigInt === 'undefined') return null;
    var h = BigInt('0xcbf29ce484222325');
    var prime = BigInt('0x100000001b3');
    var mask = BigInt('0xffffffffffffffff');
    var bytes = [];
    for (var i = 0; i < name.length; i++) {
      var c = name.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
    }
    for (var j = 0; j < bytes.length; j++) {
      h = ((h ^ BigInt(bytes[j])) * prime) & mask;
    }
    var s = h.toString(16).toUpperCase();
    while (s.length < 16) s = '0' + s;
    return s;
  } catch (e) { return null; }
}

/* ---------------- 2K26 rest (skeleton_ref_26.json) ---------------- */
/* Input JSON: { name: { parent: name|null,
   transform: [tx,ty,tz, rx,ry,rz] } } — t in cm, r ZYX Euler radians.
   Output: topological order + rest locals in BOTH spaces:
   restT2k (cm), restQ2k (quat [x,y,z,w]), restT (m, glTF), restQ (quat, glTF). */
function loadRest26(skeletonJson) {
  var parent = {}, order = [], seen = {};
  var restT2k = {}, restQ2k = {}, restT = {}, restQ = {};
  function visit(n) {
    if (seen[n]) return;
    seen[n] = true;
    var p = skeletonJson[n] && skeletonJson[n].parent;
    if (p && skeletonJson[p]) visit(p);
    order.push(n);
  }
  Object.keys(skeletonJson).forEach(visit);
  order.forEach(function (n) {
    var b = skeletonJson[n];
    parent[n] = b.parent || null;
    var tr = b.transform || [0, 0, 0, 0, 0, 0];
    restT2k[n] = [tr[0], tr[1], tr[2]];
    restQ2k[n] = qFromEulerZYX(tr[3], tr[4], tr[5]);
    /* glTF rest: conjugate by Mg (t: (x,-y,-z) cm->m; q: (w,x,-y,-z)). */
    var t3 = k26VecToThree(restT2k[n]);
    restT[n] = [t3[0] / 100, t3[1] / 100, t3[2] / 100];
    var q = restQ2k[n]; /* [x,y,z,w] */
    restQ[n] = [q[0], -q[1], -q[2], q[3]];
  });
  return {
    parent: parent, order: order,
    restT2k: restT2k, restQ2k: restQ2k, restT: restT, restQ: restQ,
    count: order.length
  };
}

/* ---------------- clip resolution ---------------- */
/* Resolve an AnimIT clip's hash-keyed tracks to named bones.
   jointHashes: {HASH_UPPER: jointName} (assets/moves/2k26/clip-joint-hashes.json).
   Returns { named: {bone: {t: [[x,y,z]...] cm, q: [[w,x,y,z]...]}},
             mapped: [bone...], dropped: [{bone, reason}], frames, fps }.
   t forward-fills nulls (the k26.py masked-translation rule); a track whose
   t is entirely null starts at [0,0,0]. */
function resolveClip(clip, jointHashes) {
  var out = { named: {}, mapped: [], dropped: [], frames: 0, fps: 60 };
  if (!clip || !clip.bones) return out;
  out.frames = clip.frames || 0;
  out.fps = clip.fps || 60;
  /* clip-joint-hashes.json wraps the map in hash_to_joint; accept both shapes */
  var hashes = (jointHashes && jointHashes.hash_to_joint) ? jointHashes.hash_to_joint : (jointHashes || {});
  clip.bones.forEach(function (bone) {
    var joint = bone.joint || hashes[String(bone.hash || '').toUpperCase()];
    if (!joint) { out.dropped.push({ bone: String(bone.hash), reason: 'unnamed-hash' }); return; }
    var t = [], last = null, first = null;
    (bone.t || []).forEach(function (v) {
      if (v !== null && v !== undefined) { last = v; if (!first) first = v; }
      t.push(last);
    });
    if (!first) first = [0, 0, 0];
    for (var i = 0; i < t.length; i++) if (!t[i]) t[i] = first;
    var q = (bone.q || []).map(function (qv) {
      return (qv && qv.length === 4 && isFinite(qv[0]) && isFinite(qv[1]) && isFinite(qv[2]) && isFinite(qv[3]))
        ? qv : [1, 0, 0, 0];
    });
    if (!q.length) { out.dropped.push({ bone: joint, reason: 'no-keys' }); return; }
    out.named[joint] = { t: t, q: q };
    out.mapped.push(joint);
  });
  return out;
}

/* ---------------- FK in three.js space ---------------- */
/* localQ/localT: {bone: quat [x,y,z,w] / [x,y,z] m} — clip locals for driven
   bones, rest for the rest. Roots (parent null) sit at their local transform;
   children compose through the parent world. Returns {pos, quat} world. */
function fkFrame26(rest, localQ, localT) {
  var worldQ = {}, worldP = {};
  rest.order.forEach(function (b) {
    var p = rest.parent[b];
    var lq = localQ[b] || rest.restQ[b];
    var lt = localT[b] || rest.restT[b];
    if (!p) {
      worldQ[b] = qNorm(lq);
      worldP[b] = [lt[0], lt[1], lt[2]];
    } else {
      worldQ[b] = qMul(worldQ[p], lq);
      worldP[b] = vAdd(worldP[p], qRotVec(worldQ[p], lt));
    }
  });
  return { pos: worldP, quat: worldQ };
}

/* ---------------- STUDIO pose layer ---------------- */
/* Engine NEUTRAL pose (BANNON_v150.html STUDIO block) — the pose layer's rest
   values, meters, J-space (forward +X, up +Y, left +Z). Copied from
   retarget-core.js so the two bakers agree exactly. */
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
/* 2K26 bone -> J-space pose joint (the engine's BONE_MAP_EXACT 2K rows:
   J_Spine1->Spine, J_Spine2->Spine1, J_Chest->Spine2; J_Wrist is the hand). */
var POSE_JOINTS_2K = {
  J_Hips: 'pelvis', J_Spine1: 'spineLow', J_Spine2: 'spineMid',
  J_Chest: 'chest', J_Head: 'head',
  J_Clavicle_L: 'clavL', J_Shoulder_L: 'shL', J_Elbow_L: 'elL', J_Wrist_L: 'haL',
  J_Clavicle_R: 'clavR', J_Shoulder_R: 'shR', J_Elbow_R: 'elR', J_Wrist_R: 'haR',
  J_Leg_L: 'hipL', J_Knee_L: 'knL', J_Foot_L: 'ftL',
  J_Leg_R: 'hipR', J_Knee_R: 'knR', J_Foot_R: 'ftR'
};
/* three-space (facing +Z, left +X) -> J-space (forward +X, up +Y, left +Z):
   v_J = (v_c.z, v_c.y, v_c.x). Same axis correspondence as retarget-core's
   canonPosToJ (the 2K26 forward is -Z in 2K space, +Z after Mg). */
function threePosToJ(p) { return [p[2], p[1], p[0]]; }

/* FK world positions -> STUDIO pose dict. Pelvis-anchored (root travel stays
   out of the pose — it rides on the hips bone offset), shoulder-scaled
   exactly like toStudioClip / poseFromLandmarks. */
function poseFromFk(fkPos) {
  var pel = fkPos.J_Hips;
  var neutralW = vLen(vSub(NEUTRAL.shL, NEUTRAL.shR));
  var fkShoulderW = vLen(vSub(fkPos.J_Shoulder_L || [0, 0, 0], fkPos.J_Shoulder_R || [0, 0, 0]));
  var sc = fkShoulderW > EPS ? neutralW / fkShoulderW : 1;
  sc = clamp(sc, 0.5, 2.0);
  var pose = {};
  Object.keys(NEUTRAL).forEach(function (j) { pose[j] = NEUTRAL[j].slice(); });
  Object.keys(POSE_JOINTS_2K).forEach(function (b) {
    var j = POSE_JOINTS_2K[b];
    var p = fkPos[b];
    if (!p || !pel) return;
    var rel = vSub(p, pel);
    var jp = threePosToJ([rel[0] * sc, rel[1] * sc, rel[2] * sc]);
    var aP = NEUTRAL.pelvis;
    pose[j] = [roundN(aP[0] + jp[0], 4), roundN(aP[1] + jp[1], 4), roundN(aP[2] + jp[2], 4)];
  });
  return pose;
}

/* ---------------- engine interpolation (for densification checks) ---------------- */
/* sampleBones, verbatim engine semantics (BANNON_v150.src.html): smoothstep
   on the span fraction + linear lerp of each Euler/t component. The
   verifier keeps its own independent copy; this one serves the baker. */
function sampleBonesEngine(keys, t) {
  if (!keys || !keys.length) return null;
  if (keys.length === 1 || t <= keys[0].t) return keys[0].bones || null;
  var last = keys[keys.length - 1];
  if (t >= last.t) return last.bones || null;
  var i = 0;
  while (i < keys.length - 1 && keys[i + 1].t < t) i++;
  var a = keys[i], b = keys[i + 1], ba = a.bones || {}, bb = b.bones || {};
  var span = (b.t - a.t) || 1e-6;
  var f = (t - a.t) / span;
  f = f * f * (3 - 2 * f);
  var kk = {}, k;
  for (k in ba) kk[k] = 1;
  for (k in bb) kk[k] = 1;
  var out = {};
  for (k in kk) {
    var pa = ba[k] || {}, pb = bb[k] || {};
    var L = function (x, y) { return x + (y - x) * f; };
    out[k] = {
      rx: L(pa.rx || 0, pb.rx || 0), ry: L(pa.ry || 0, pb.ry || 0), rz: L(pa.rz || 0, pb.rz || 0),
      tx: L(pa.tx || 0, pb.tx || 0), ty: L(pa.ty || 0, pb.ty || 0), tz: L(pa.tz || 0, pb.tz || 0)
    };
  }
  return out;
}
/* Marker bones (zero skin weight): excluded from the densification metric. */
var MARKER_BONES = {
  J_anim_origin: 1, J_Cam_Offset: 1, J_Cam1: 1, J_Cam2: 1,
  J_Cam1_fov: 1, J_Cam2_fov: 1, J_Dock: 1, J_Opponent: 1,
  J_FootIK_L: 1, J_FootIK_R: 1
};

/* ---------------- direct conversion ---------------- */
/* AnimIT clip -> engine STUDIO clip, direct (no canonical intermediate).
   opts: { keyStep (default 2 — 30 fps keys from 60 fps source; the engine
     smoothsteps between keys), frameStart, frameEnd (segment range),
     name, source }.
   Every driven bone lands in every key (the engine's sampleBones lerps
   missing bones toward 0, which would be wrong for ABSOLUTE locals).
   tx/ty/tz are emitted only when non-zero (|v| >= 0.0005 m); sc/sx/sy/sz
   are always 1 and omitted (sampleBones defaults them). J_Root translation
   is stripped (see header); J_Root rotation is kept. */
function animitToStudioDirect(clip, jointHashes, rest, opts) {
  var out = { ok: false, reason: null, clip: null, meta: null };
  try {
    opts = opts || {};
    if (!clip || !clip.bones || !clip.bones.length) { out.reason = 'bad-shape'; return out; }
    if (!rest || !rest.order || !rest.order.length) { out.reason = 'no-rest'; return out; }
    var res = resolveClip(clip, jointHashes);
    if (!res.mapped.length) { out.reason = 'no-mapped-tracks'; return out; }
    var frames = res.frames;
    var fps = res.fps || 60;
    var f0 = opts.frameStart != null ? opts.frameStart : 0;
    var f1 = opts.frameEnd != null ? opts.frameEnd : frames - 1;
    f0 = Math.max(0, Math.min(f0, frames - 1));
    f1 = Math.max(f0, Math.min(f1, frames - 1));
    var step = opts.keyStep != null ? opts.keyStep : 2;
    if (!(step >= 1)) step = 1;
    var keyFrames = [];
    for (var f = f0; f <= f1; f += step) keyFrames.push(f);
    if (keyFrames[keyFrames.length - 1] !== f1) keyFrames.push(f1);
    var dur = (f1 - f0) / fps;
    /* Euler continuity: the engine lerps Euler linearly between keys, so a
       2pi wrap OR a gimbal branch flip between adjacent keys (the same
       rotation, a different triple) would swing the joint through a huge
       arc mid-span. eulerFromQuatXYZContinuous picks the triple closest to
       the previous key; the engine's sin/cos-based qFromEulerXYZ handles
       values outside [-pi, pi]. Without this, the chop's toe deviates
       2.01 m mid-span and the overhand punch's head 3.27 m. */
    function buildKeys(frames) {
      var prevEuler = {};
      var out = [];
      frames.forEach(function (fr) {
      /* source locals (three.js space), root translation stripped — the
         engine owns fighter position, so the FK here is the baked-clip FK */
      var localQ = {}, localT = {};
      res.mapped.forEach(function (b) {
        var tr = res.named[b];
        var qi = Math.min(fr, tr.q.length - 1);
        var ti = Math.min(fr, tr.t.length - 1);
        localQ[b] = k26QuatToThree(tr.q[qi]);
        var t3 = k26VecToThree(tr.t[ti] || [0, 0, 0]);
        var rt = rest.restT[b] || [0, 0, 0];
        localT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
      });
      if (rest.restT.J_Root) localT.J_Root = rest.restT.J_Root.slice();
      var fk = fkFrame26(rest, localQ, localT);
      /* ROOT RE-BASE. The AnimIT root snaps 180 deg in one frame whenever
         the character turns past the root's facing (running forearm f76:
         J_Root ry jumps -180 deg while J_Hips counter-rotates +179 deg).
         The BODY is continuous through the snap — only the root/hips split
         flips — but the engine lerps Euler linearly, so mid-span the root
         sits at -90 deg and the hips at +90 deg and the composition swings
         the extremities metres off (fingertip 2.1 m mid-span). The split is
         arbitrary: only the world pose matters. So the baked clip carries
         J_Root as IDENTITY and J_Root's children (J_Hips + the 8 markers)
         carry their WORLD transforms (rotation from the FK, t = world pos
         minus rest local pos — J_Root rest is identity at the origin, so
         rest local == rest world for its children). The baked FK is
         identical to the source FK (root t stripped); the locals are now
         continuous everywhere, so the mid-span lerp tracks the motion. */
      var bones = {};
      res.mapped.forEach(function (b) {
        var e, off = null;
        if (b === 'J_Root') {
          e = [0, 0, 0];
        } else if (rest.parent[b] === 'J_Root') {
          e = eulerFromQuatXYZContinuous(fk.quat[b], prevEuler[b]);
          var wp = fk.pos[b], rt2 = rest.restT[b] || [0, 0, 0];
          off = [wp[0] - rt2[0], wp[1] - rt2[1], wp[2] - rt2[2]];
        } else {
          var tr2 = res.named[b];
          var qi2 = Math.min(fr, tr2.q.length - 1);
          var ti2 = Math.min(fr, tr2.t.length - 1);
          e = eulerFromQuatXYZContinuous(k26QuatToThree(tr2.q[qi2]), prevEuler[b]);
          var t3b = k26VecToThree(tr2.t[ti2] || [0, 0, 0]);
          off = [t3b[0] / 100, t3b[1] / 100, t3b[2] / 100];
        }
        prevEuler[b] = e;
        var entry = { rx: roundN(e[0], 4), ry: roundN(e[1], 4), rz: roundN(e[2], 4) };
        if (off) {
          if (Math.abs(off[0]) >= 0.0005) entry.tx = roundN(off[0], 4);
          if (Math.abs(off[1]) >= 0.0005) entry.ty = roundN(off[1], 4);
          if (Math.abs(off[2]) >= 0.0005) entry.tz = roundN(off[2], 4);
        }
        bones[b] = entry;
      });
      out.push({
        t: roundN((fr - f0) / fps, 4),
        pose: poseFromFk(fk.pos),
        bones: bones,
        morphs: {}
      });
      });
      return out;
    }
    var keys = buildKeys(keyFrames);
    /* ADAPTIVE DENSIFICATION. Even with continuous Euler, a fast limb (a
       victim's flailing arm mid-throw) can deviate ~60 cm at the midpoint
       of a 1/30 s span — the Euler lerp is not the true rotation path.
       Check every span's mid deviation (source FK at the mid frame vs the
       engine-interpolated baked FK); where a body joint exceeds maxMidErr
       (default 0.20 m), insert the mid source frame as a key. One pass
       suffices: spans are 2 frames at most, so insertion leaves 1-frame
       spans. Markers are excluded (zero skin weight, invisible). */
    var maxMidErr = opts.maxMidErr != null ? opts.maxMidErr : 0.20;
    var extra = [];
    for (var si = 0; si < keys.length - 1; si++) {
      var fa = keyFrames[si], fb = keyFrames[si + 1];
      var fm = Math.round((fa + fb) / 2);
      if (fm <= fa || fm >= fb) continue;
      var tMid = (keys[si].t + keys[si + 1].t) / 2;
      var sQ = {}, sT = {};
      res.mapped.forEach(function (b) {
        var tr = res.named[b];
        var qi = Math.min(fm, tr.q.length - 1);
        var ti = Math.min(fm, tr.t.length - 1);
        sQ[b] = k26QuatToThree(tr.q[qi]);
        var t3 = k26VecToThree(tr.t[ti] || [0, 0, 0]);
        var rt = rest.restT[b] || [0, 0, 0];
        sT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
      });
      if (rest.restT.J_Root) sT.J_Root = rest.restT.J_Root.slice();
      var sFk = fkFrame26(rest, sQ, sT);
      var midBones = sampleBonesEngine(keys, tMid);
      var bQ = {}, bT = {};
      Object.keys(midBones || {}).forEach(function (b) {
        var e = midBones[b];
        bQ[b] = qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
        var rt = rest.restT[b] || [0, 0, 0];
        bT[b] = [rt[0] + (e.tx || 0), rt[1] + (e.ty || 0), rt[2] + (e.tz || 0)];
      });
      var bFk = fkFrame26(rest, bQ, bT);
      var mx = 0;
      res.mapped.forEach(function (j) {
        if (MARKER_BONES[j]) return;
        if (!sFk.pos[j] || !bFk.pos[j]) return;
        var d = vLen(vSub(sFk.pos[j], bFk.pos[j]));
        if (d > mx) mx = d;
      });
      if (mx > maxMidErr) extra.push(fm);
    }
    var insertedKeys = 0;
    if (extra.length) {
      keyFrames = keyFrames.concat(extra).sort(function (a, b) { return a - b; });
      keys = buildKeys(keyFrames);
      insertedKeys = extra.length;
    }
    var studio = { dur: roundN(dur, 4), keys: keys };
    studio.__retarget = {
      core: 'k26-direct/' + VERSION,
      source: 'animit-2k26-direct',
      clipId: opts.name || clip.clip_hash || 'animit-clip',
      clipHash: clip.clip_hash || null,
      motionId: clip.motion_id != null ? clip.motion_id : null,
      moveName: clip.move_name || null,
      convention: 'absolute',
      mapped: res.mapped,
      dropped: res.dropped,
      keyStep: step,
      insertedKeys: insertedKeys,
      maxMidErr: maxMidErr,
      frameRange: [f0, f1],
      frames: frames,
      fps: fps,
      rootTranslation: 'stripped-J_Root (engine owns fighter position); J_Root rotation identity, J_Root children carry world transforms (root re-base)'
    };
    studio.__conv = true; /* ABSOLUTE — the engine's __clipConvention honors this */
    out.clip = studio;
    out.meta = {
      mapped: res.mapped, dropped: res.dropped,
      frames: frames, fps: fps, keyFrames: keyFrames.length,
      insertedKeys: insertedKeys,
      frameRange: [f0, f1], dur: dur
    };
    out.ok = true;
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

/* ---------------- convention measurement ---------------- */
/* Margin = max-joint-error(offset) - max-joint-error(absolute) in metres,
   FK on the 2K26 rest at 4 phases of the baked clip, vs the SOURCE clip FK
   at the same times. Absolute must be ~0 (the baked Euler IS the pose);
   offset composes rest a second time and must be large. Mirrors
   retarget-core.measureConvention's method (pose-reproduction, not the
   clip_truth.cjs scale). */
function measureConventionDirect(studioClip, clip, jointHashes, rest) {
  var out = { absolute: true, margin: 0, offsetScore: 0, absoluteScore: 0,
              meanOffsetScore: 0, meanAbsoluteScore: 0, phases: [] };
  try {
    var res = resolveClip(clip, jointHashes);
    var fps = res.fps || 60;
    var f0 = (studioClip.__retarget && studioClip.__retarget.frameRange)
      ? studioClip.__retarget.frameRange[0] : 0;
    var keys = studioClip.keys || [];
    if (!keys.length || !res.mapped.length) return out;
    var phases = [0, 0.33, 0.66, 1];
    var maxOff = 0, maxAbs = 0, sumOff = 0, sumAbs = 0, n = 0;
    var joints = Object.keys(POSE_JOINTS_2K);
    phases.forEach(function (ph) {
      var ki = Math.round(ph * (keys.length - 1));
      var key = keys[ki];
      var fr = Math.round(f0 + key.t * fps); /* source frame for this key */
      /* source FK at this key's source frame — with J_Root translation
         stripped, exactly as the bake does (the engine owns fighter
         position; comparing full root travel against stripped would
         report the root travel as an absolute error) */
      var srcQ = {}, srcT = {};
      res.mapped.forEach(function (b) {
        var tr = res.named[b];
        var qi = Math.min(fr, tr.q.length - 1);
        var ti = Math.min(fr, tr.t.length - 1);
        srcQ[b] = k26QuatToThree(tr.q[qi]);
        var t3 = k26VecToThree(tr.t[ti] || [0, 0, 0]);
        var rt = rest.restT[b] || [0, 0, 0];
        srcT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
      });
      if (rest.restT.J_Root) srcT.J_Root = rest.restT.J_Root.slice();
      var srcFk = fkFrame26(rest, srcQ, srcT);
      /* baked FK, both conventions */
      [true, false].forEach(function (absolute) {
        var bQ = {}, bT = {};
        Object.keys(key.bones || {}).forEach(function (b) {
          var e = key.bones[b];
          var q = qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
          bQ[b] = absolute ? q : qMul(rest.restQ[b] || IDENTITY_Q, q);
          var rt = rest.restT[b] || [0, 0, 0];
          bT[b] = [rt[0] + (e.tx || 0), rt[1] + (e.ty || 0), rt[2] + (e.tz || 0)];
        });
        var bFk = fkFrame26(rest, bQ, bT);
        var mx = 0, sum = 0, cnt = 0;
        joints.forEach(function (j) {
          if (!srcFk.pos[j] || !bFk.pos[j]) return;
          var d = vLen(vSub(srcFk.pos[j], bFk.pos[j]));
          if (d > mx) mx = d;
          sum += d; cnt++;
        });
        if (absolute) { if (mx > maxAbs) maxAbs = mx; sumAbs += (cnt ? sum / cnt : 0); }
        else { if (mx > maxOff) maxOff = mx; sumOff += (cnt ? sum / cnt : 0); }
        n++;
      });
      out.phases.push({ phase: ph, key: ki });
    });
    out.absoluteScore = maxAbs;
    out.offsetScore = maxOff;
    out.margin = maxOff - maxAbs;
    out.meanAbsoluteScore = sumAbs / phases.length;
    out.meanOffsetScore = sumOff / phases.length;
    out.absolute = out.margin >= 1.0;
    return out;
  } catch (e) { out.reason = 'exception:' + (e && e.message); return out; }
}

return {
  VERSION: VERSION,
  NEUTRAL: NEUTRAL, POSE_JOINTS_2K: POSE_JOINTS_2K,
  qNorm: qNorm, qMul: qMul, qRotVec: qRotVec,
  qFromEulerXYZ: qFromEulerXYZ, eulerFromQuatXYZ: eulerFromQuatXYZ,
  eulerFromQuatXYZContinuous: eulerFromQuatXYZContinuous,
  qFromEulerZYX: qFromEulerZYX,
  k26QuatToThree: k26QuatToThree, k26VecToThree: k26VecToThree,
  fnv1a64Hex: fnv1a64Hex,
  loadRest26: loadRest26, resolveClip: resolveClip,
  fkFrame26: fkFrame26, poseFromFk: poseFromFk,
  sampleBonesEngine: sampleBonesEngine, MARKER_BONES: MARKER_BONES,
  animitToStudioDirect: animitToStudioDirect,
  measureConventionDirect: measureConventionDirect,
  clamp: clamp, roundN: roundN
};
});
