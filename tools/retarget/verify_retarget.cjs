#!/usr/bin/env node
/* verify_retarget.cjs — verification harness for the retarget pull.
 *
 * Proves, without a browser: one canonical clip library plays on multiple
 * skeletons, and the baked clips are valid engine clips.
 *
 * Tests:
 *  1. name coverage — all 175 2K26 joint names resolve or drop with a reason
 *  2. identity — retarget onto the canonical skeleton changes nothing
 *  3. CROSS-SKELETON — WG Suplex (attacker) retargeted onto 3 skeletons
 *     (canonical identity-rest, Mixamo-rest, 2K26-style A-pose J_ rig with
 *     different proportions) reproduces the same world-space pose
 *     (bone directions within tolerance at 4 phases)
 *  4. WH round-trip — T3 suplex thrower+victim positions -> rotations -> FK
 *     reproduces the source joint positions
 *  5. AnimIT — sample decoded clip converts (naming, prop-hash drop,
 *     frame-0 re-base, axis remap unit tests)
 *  6. baked clips — all 20 validate, convention margins >= 1.0,
 *     .jgz round-trips byte-identical, __conv stamped
 *  7. root motion — WH clips carry hips travel, WG clips are in-place
 *  8. bind correction — three.ws L/R formula unit tests
 *  9. brick sync — generated brick's inlined core matches retarget-core.js
 *     (skipped with a note if the brick has not been built yet)
 * 10. pair integrity — atk/vic + thrower/victim pairs share timing
 *
 * Usage: node tools/retarget/verify_retarget.cjs [--repo-root <dir>]
 * Exit 0 = all pass. Prints a JSON report to stdout after the summary.
 * Pure Node, no dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const CORE = require('./retarget-core.js');

const argv = process.argv.slice(2);
function argVal(name, def) {
  const i = argv.indexOf(name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
}
const ROOT = path.resolve(argVal('--repo-root', path.join(__dirname, '..', '..')));
/* joint hashes + AnimIT sample: prefer the lane's staging copies (when run
   from the pull package), else the in-repo files (when run from the repo
   after landing: assets/moves/2k26/clip-joint-hashes.json + any clip from
   assets/moves/2k26/clips-animit/ — the flat assets/moves/ paths do not
   exist in-repo; PR #231 landed them under 2k26/. Legacy flat paths are
   still tried last). */
const STAGING = path.join(ROOT, '..', 'staging');
function jointHashesPath() {
  const staged = path.join(STAGING, 'bannon', 'clip-joint-hashes.json');
  if (fs.existsSync(staged)) return staged;
  const live = path.join(ROOT, 'assets', 'moves', '2k26', 'clip-joint-hashes.json');
  if (fs.existsSync(live)) return live;
  return path.join(ROOT, 'assets', 'moves', 'clip-joint-hashes.json');
}
function animitSamplePath() {
  const staged = path.join(STAGING, 'animit', 'sample-small.json');
  if (fs.existsSync(staged)) return staged;
  const dirs = [
    path.join(ROOT, 'assets', 'moves', '2k26', 'clips-animit'),
    path.join(ROOT, 'assets', 'moves', 'clips-animit')
  ];
  for (const dir of dirs) {
    if (fs.existsSync(dir)) {
      const clips = fs.readdirSync(dir).filter(function (f) { return f.endsWith('.json') && f !== 'clips-manifest.json'; }).sort();
      if (clips.length) return path.join(dir, clips[0]);
    }
  }
  return staged; /* will fail loudly with a clear ENOENT */
}

const results = [];
function test(name, fn) {
  try {
    const detail = fn();
    const pass = detail && detail.pass !== false;
    results.push({ name: name, pass: !!pass, detail: detail || {} });
    console.log((pass ? 'PASS' : 'FAIL') + '  ' + name + (detail && detail.note ? ' — ' + detail.note : ''));
    if (!pass && detail) console.log('      ' + JSON.stringify(detail).slice(0, 600));
  } catch (e) {
    results.push({ name: name, pass: false, detail: { error: String(e && e.message || e) } });
    console.log('FAIL  ' + name + ' — exception: ' + (e && e.message));
  }
}
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function angleBetween(u, v) {
  const d = Math.max(-1, Math.min(1, CORE.vDot(CORE.vNorm(u), CORE.vNorm(v))));
  return Math.acos(d) * 180 / Math.PI;
}
/* FK on a NON-identity-rest rig: the child's local offset is the rest
   position difference rotated back into the parent's bind frame
   (inv(restWorld[parent]) * diff) — this is what three.js does with a
   real GLB's local positions, and what fkFrame assumes away (it is only
   exact for identity-rest rigs, which is its documented use). Without
   this, a Mixamo-rest rig's FK is wrong by the bind rotations. */
function fkModel(local, restPos, restQuat, parent, order) {
  var restWorld = CORE.worldRests(restQuat, parent, order);
  var worldQ = {}, worldP = {};
  order.forEach(function (b) {
    var p = parent[b];
    /* undriven bones stay at REST (what the engine does with a real GLB),
       not identity — identity is only correct on an identity-rest rig */
    var lq = local[b] || restQuat[b] || [0, 0, 0, 1];
    if (!p) {
      worldQ[b] = CORE.qNorm(lq);
      worldP[b] = (restPos[b] || [0, 0, 0]).slice();
    } else {
      worldQ[b] = CORE.qMul(worldQ[p], lq);
      var diff = CORE.vSub(restPos[b] || [0, 0, 0], restPos[p] || [0, 0, 0]);
      var off = CORE.qRotVec(CORE.qInv(restWorld[p] || [0, 0, 0, 1]), diff);
      worldP[b] = CORE.vAdd(worldP[p], CORE.qRotVec(worldQ[p], off));
    }
  });
  return { pos: worldP, quat: worldQ };
}

/* bone directions (parent->child unit vectors) from FK positions */
function boneDirections(fkPos) {
  const dirs = {};
  const pairs = [
    ['mixamorigHips', 'mixamorigSpine'], ['mixamorigSpine', 'mixamorigSpine1'],
    ['mixamorigSpine1', 'mixamorigSpine2'], ['mixamorigSpine2', 'mixamorigNeck'],
    ['mixamorigNeck', 'mixamorigHead'],
    ['mixamorigLeftShoulder', 'mixamorigLeftArm'], ['mixamorigLeftArm', 'mixamorigLeftForeArm'],
    ['mixamorigLeftForeArm', 'mixamorigLeftHand'],
    ['mixamorigRightShoulder', 'mixamorigRightArm'], ['mixamorigRightArm', 'mixamorigRightForeArm'],
    ['mixamorigRightForeArm', 'mixamorigRightHand'],
    ['mixamorigLeftUpLeg', 'mixamorigLeftLeg'], ['mixamorigLeftLeg', 'mixamorigLeftFoot'],
    ['mixamorigRightUpLeg', 'mixamorigRightLeg'], ['mixamorigRightLeg', 'mixamorigRightFoot']
  ];
  pairs.forEach(function (pr) {
    const a = fkPos[pr[0]], b = fkPos[pr[1]];
    if (a && b) dirs[pr[0] + '->' + pr[1]] = CORE.vNorm(CORE.vSub(b, a));
  });
  return dirs;
}

/* ---------- test skeletons ---------- */
function modelRestFromSpec(spec) {
  /* spec: {names: {canon: modelName}, restQuat: {canon: quat}, restPos: {canon: [x,y,z]}, hipHeight} */
  const bones = [];
  CORE.CANON_ORDER.forEach(function (c) {
    if (!spec.names[c]) return;
    const parentCanon = CORE.CANON_PARENT[c];
    bones.push({
      name: spec.names[c],
      parent: parentCanon ? spec.names[parentCanon] || null : null,
      restQuat: (spec.restQuat && spec.restQuat[c]) || [0, 0, 0, 1],
      restPos: (spec.restPos && spec.restPos[c]) || CORE.CANON_REST_POS[c]
    });
  });
  return { bones: bones, hipHeight: spec.hipHeight || 0.95 };
}
function mixamoNames() {
  const m = {};
  CORE.CANON_BONES.forEach(function (b) { m[b] = b; });
  return m;
}
function jNames() {
  /* 2K26-style rig: J_ names for the core bones (fingers omitted — the
     2K26 GLB has them, but the WG clip drives none, so they stay at rest) */
  return {
    mixamorigHips: 'J_Hips', mixamorigSpine: 'J_Spine1', mixamorigSpine1: 'J_Spine2',
    mixamorigSpine2: 'J_Chest', mixamorigNeck: 'J_Neck', mixamorigHead: 'J_Head',
    mixamorigLeftShoulder: 'J_Clavicle_L', mixamorigLeftArm: 'J_Shoulder_L',
    mixamorigLeftForeArm: 'J_Elbow_L', mixamorigLeftHand: 'J_Wrist_L',
    mixamorigRightShoulder: 'J_Clavicle_R', mixamorigRightArm: 'J_Shoulder_R',
    mixamorigRightForeArm: 'J_Elbow_R', mixamorigRightHand: 'J_Wrist_R',
    mixamorigLeftUpLeg: 'J_Leg_L', mixamorigLeftLeg: 'J_Knee_L', mixamorigLeftFoot: 'J_Foot_L',
    mixamorigLeftToeBase: 'J_Toe_L', mixamorigRightUpLeg: 'J_Leg_R',
    mixamorigRightLeg: 'J_Knee_R', mixamorigRightFoot: 'J_Foot_R', mixamorigRightToeBase: 'J_Toe_R'
  };
}
function aPoseRest() {
  /* A-pose: arms hang ~30 deg from vertical (shoulders rotated about Z),
     legs slightly apart. Rest quats are LOCAL (relative to parent). */
  const q = {};
  const s30 = CORE.qFromEulerXYZ(0, 0, -Math.PI / 6); /* left arm down-out */
  const s30r = CORE.qFromEulerXYZ(0, 0, Math.PI / 6);
  q.mixamorigLeftArm = s30;
  q.mixamorigRightArm = s30r;
  q.mixamorigLeftUpLeg = CORE.qFromEulerXYZ(0, 0, -0.06);
  q.mixamorigRightUpLeg = CORE.qFromEulerXYZ(0, 0, 0.06);
  return q;
}
function tallRestPos() {
  const p = {};
  Object.keys(CORE.CANON_REST_POS).forEach(function (b) {
    const v = CORE.CANON_REST_POS[b];
    p[b] = [v[0] * 1.12, v[1] * 1.105, v[2]];
  });
  return p;
}

/* ================= tests ================= */

test('1. name coverage — 175 2K26 joints', function () {
  const hashes = readJson(jointHashesPath()).hash_to_joint;
  const joints = Object.keys(hashes).map(function (h) { return hashes[h]; });
  let resolved = 0, dropped = 0;
  const dropReasons = {};
  const coreMissing = [];
  joints.forEach(function (j) {
    const c = CORE.canonicalBone(j);
    if (c) resolved++;
    else {
      dropped++;
      const r = CORE.dropReason(j);
      dropReasons[r] = (dropReasons[r] || 0) + 1;
    }
  });
  /* every core canonical bone must be reachable from some 2K26 name */
  const reachable = {};
  joints.forEach(function (j) { const c = CORE.canonicalBone(j); if (c) reachable[c] = true; });
  CORE.CANON_CORE.forEach(function (b) { if (!reachable[b]) coreMissing.push(b); });
  return {
    pass: coreMissing.length === 0,
    note: joints.length + ' joints: ' + resolved + ' resolve, ' + dropped + ' drop; core missing: ' + (coreMissing.join(',') || 'none'),
    joints: joints.length, resolved: resolved, dropped: dropped,
    dropReasons: dropReasons, coreMissing: coreMissing
  };
});

test('2. identity — canonical clip on canonical skeleton is unchanged', function () {
  const wg = readJson(path.join(ROOT, 'assets', 'moves', 'retarget-sources', 'wrestling-game', 'wrestling-suplex.json'));
  const canon = CORE.wgToCanonical(wg).clips['wrestling_suplex:atk'];
  const studio = CORE.toStudioClip(canon).clip;
  const rest = modelRestFromSpec({ names: mixamoNames(), hipHeight: 0.95 });
  const out = CORE.retargetStudioClipForModel(studio, rest);
  if (!out.ok) return { pass: false, reason: out.reason };
  let maxDeg = 0;
  studio.keys.forEach(function (k, i) {
    const k2 = out.clip.keys[i];
    Object.keys(k.bones).forEach(function (b) {
      const e1 = k.bones[b], e2 = k2.bones[b];
      if (!e2) return;
      const q1 = CORE.qFromEulerXYZ(e1.rx, e1.ry, e1.rz);
      const q2 = CORE.qFromEulerXYZ(e2.rx, e2.ry, e2.rz);
      maxDeg = Math.max(maxDeg, CORE.qAngleDeg(q1, q2));
    });
  });
  return { pass: maxDeg < 0.05, note: 'max quat deviation ' + maxDeg.toFixed(4) + ' deg over ' + studio.keys.length + ' keys', maxDeg: maxDeg, resolved: out.resolved };
});

test('3. CROSS-SKELETON — one Suplex on 3 skeletons, same pose', function () {
  const wg = readJson(path.join(ROOT, 'assets', 'moves', 'retarget-sources', 'wrestling-game', 'wrestling-suplex.json'));
  const canon = CORE.wgToCanonical(wg).clips['wrestling_suplex:atk'];
  const studio = CORE.toStudioClip(canon).clip;
  const rigs = {
    canonical: modelRestFromSpec({ names: mixamoNames(), hipHeight: 0.95 }),
    mixamoRest: modelRestFromSpec({ names: mixamoNames(), restQuat: CORE.MIXAMO_REST, hipHeight: 0.95 }),
    jRigAPoseTall: modelRestFromSpec({ names: jNames(), restQuat: aPoseRest(), restPos: tallRestPos(), hipHeight: 1.05 })
  };
  const perRig = {};
  Object.keys(rigs).forEach(function (name) {
    const out = CORE.retargetStudioClipForModel(studio, rigs[name]);
    perRig[name] = out;
  });
  const allOk = Object.keys(perRig).every(function (n) { return perRig[n].ok && perRig[n].resolved === 16; });
  /* FK each retargeted clip on its own rest (bind-corrected offsets —
     this is how three.js FKs a real GLB); compare bone directions */
  const phases = [0, 0.33, 0.66, 1].map(function (p) { return Math.round(p * (studio.keys.length - 1)); });
  const dirSets = {};
  Object.keys(rigs).forEach(function (name) {
    const rest = rigs[name];
    const fkRestPos = {};
    const fkRestQuat = {};
    const fkParent = {};
    rest.bones.forEach(function (b) {
      const c = CORE.canonicalBone(b.name);
      if (!c) return;
      fkRestPos[c] = b.restPos;
      fkRestQuat[c] = b.restQuat;
      fkParent[c] = b.parent ? CORE.canonicalBone(b.parent) : null;
    });
    dirSets[name] = phases.map(function (ki) {
      const key = perRig[name].clip.keys[ki];
      const local = {};
      Object.keys(key.bones).forEach(function (raw) {
        const c = CORE.canonicalBone(raw);
        if (!c) return;
        const e = key.bones[raw];
        local[c] = CORE.qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
      });
      const fk = fkModel(local, fkRestPos, fkRestQuat, fkParent, CORE.CANON_ORDER);
      return boneDirections(fk.pos);
    });
  });
  let meanDeg = 0, maxDeg = 0, count = 0;
  ['mixamoRest', 'jRigAPoseTall'].forEach(function (name) {
    phases.forEach(function (_, pi) {
      const a = dirSets.canonical[pi], b = dirSets[name][pi];
      Object.keys(a).forEach(function (k) {
        if (!b[k]) return;
        const d = angleBetween(a[k], b[k]);
        meanDeg += d; maxDeg = Math.max(maxDeg, d); count++;
      });
    });
  });
  meanDeg = count ? meanDeg / count : 999;
  return {
    pass: allOk && meanDeg < 2 && maxDeg < 5,
    note: 'resolved 16/16 on all 3 rigs; mean bone-direction error ' + meanDeg.toFixed(3) + ' deg, max ' + maxDeg.toFixed(3) + ' deg (' + count + ' comparisons)',
    meanDeg: +meanDeg.toFixed(3), maxDeg: +maxDeg.toFixed(3),
    resolved: Object.keys(perRig).map(function (n) { return n + ':' + perRig[n].resolved + '/' + perRig[n].unresolved; }),
    hipScales: Object.keys(perRig).map(function (n) { return n + ':' + perRig[n].hipScale.toFixed(3); })
  };
});

test('4. WH round-trip — positions -> rotations -> FK reproduces source directions', function () {
  /* The WH skeleton's proportions differ from the canonical rig's, so
     POSITIONS cannot round-trip (an 8 cm mean position gap is proportion,
     not rotation error). The rotation content is the bone DIRECTIONS,
     which are proportion-invariant — those must round-trip. Position
     error is reported as info only. */
  const files = ['t3-2plus4-suplex-thrower.json', 't3-2plus4-suplex-victim.json'];
  const summary = {};
  let worstMeanDeg = 0, worstMaxDeg = 0, worstPosMean = 0;
  files.forEach(function (file) {
    const json = readJson(path.join(ROOT, 'assets', 'moves', 'retarget-sources', 'wh-mocap', file));
    const res = CORE.whToCanonical(json);
    if (!res.ok) throw new Error('wh adapter failed: ' + res.reason);
    const studio = CORE.toStudioClip(res.clip).clip;
    /* source positions in canonical space (same transform as the adapter) */
    const yaw = json.role === 'victim' ? Math.PI / 2 : -Math.PI / 2;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rotY = function (v) { return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]]; };
    const base = json.base || [0, 0, 0];
    const frames = json.frames.map(function (fr) {
      const o = {};
      Object.keys(fr).forEach(function (j) { o[j] = rotY([fr[j][0] - base[0], fr[j][1] - base[1], fr[j][2] - base[2]]); });
      return o;
    });
    /* source bone directions (canonical joint names) */
    const srcDirs = frames.map(function (fr) {
      const canonPos = {};
      Object.keys(fr).forEach(function (j) {
        const cn = CORE.canonicalBone(j);
        if (cn) canonPos[cn] = fr[j];
      });
      return boneDirections(canonPos);
    });
    let degSum = 0, degMax = 0, n = 0, posSum = 0, posN = 0;
    const step = Math.max(1, Math.floor(frames.length / 12));
    for (let fi = 0; fi < frames.length; fi += step) {
      const key = studio.keys[Math.min(fi, studio.keys.length - 1)];
      const local = {};
      Object.keys(key.bones).forEach(function (raw) {
        const cn = CORE.canonicalBone(raw);
        if (!cn) return;
        const e = key.bones[raw];
        local[cn] = CORE.qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
      });
      const fk = CORE.fkFrame(local, CORE.CANON_REST_POS, CORE.CANON_PARENT, CORE.CANON_ORDER, [0, 0, 0]);
      const fkDirs = boneDirections(fk.pos);
      Object.keys(srcDirs[fi]).forEach(function (k) {
        if (!fkDirs[k]) return;
        const d = angleBetween(srcDirs[fi][k], fkDirs[k]);
        degSum += d; degMax = Math.max(degMax, d); n++;
      });
      /* position error (info only — proportions differ) */
      const srcPel = frames[fi].Hips, fkPel = fk.pos.mixamorigHips;
      CORE.CANON_CORE.forEach(function (b) {
        const stream = Object.keys(frames[fi]).find(function (j) { return CORE.canonicalBone(j) === b; });
        if (!stream || !frames[fi][stream] || !fk.pos[b]) return;
        const srcRel = [frames[fi][stream][0] - srcPel[0], frames[fi][stream][1] - srcPel[1], frames[fi][stream][2] - srcPel[2]];
        const fkRel = [fk.pos[b][0] - fkPel[0], fk.pos[b][1] - fkPel[1], fk.pos[b][2] - fkPel[2]];
        posSum += CORE.vLen([srcRel[0] - fkRel[0], srcRel[1] - fkRel[1], srcRel[2] - fkRel[2]]);
        posN++;
      });
    }
    const meanDeg = n ? degSum / n : 999;
    const meanPos = posN ? posSum / posN : 999;
    summary[file] = { meanDeg: +meanDeg.toFixed(3), maxDeg: +degMax.toFixed(3), samples: n, meanPosM_infoOnly: +meanPos.toFixed(3) };
    worstMeanDeg = Math.max(worstMeanDeg, meanDeg);
    worstMaxDeg = Math.max(worstMaxDeg, degMax);
    worstPosMean = Math.max(worstPosMean, meanPos);
  });
  return {
    pass: worstMeanDeg < 2 && worstMaxDeg < 5,
    note: 'mean bone-direction error ' + worstMeanDeg.toFixed(3) + ' deg, max ' + worstMaxDeg.toFixed(3) + ' deg (position mean ' + (worstPosMean * 100).toFixed(1) + ' cm is proportion, info only)',
    detail: summary
  };
});

test('5. AnimIT — sample clip converts + axis unit tests', function () {
  const clip = readJson(animitSamplePath());
  const hashes = readJson(jointHashesPath()).hash_to_joint;
  const res = CORE.animitToCanonical(clip, hashes);
  if (!res.ok) return { pass: false, reason: res.reason };
  const c = res.clip;
  /* frame-0 re-base: frame-0 quats must be ~identity after conversion */
  let maxF0 = 0;
  Object.keys(c.tracks).forEach(function (b) {
    maxF0 = Math.max(maxF0, CORE.qAngleDeg(c.tracks[b][0], [0, 0, 0, 1]));
  });
  const studio = CORE.toStudioClip(c);
  /* axis unit tests */
  const qx = CORE.qFromEulerXYZ(Math.PI / 2, 0, 0); /* +90 about X */
  const qxT = CORE.k26QuatToThree(qx);
  const xOk = CORE.qAngleDeg(qxT, qx) < 0.01; /* X rotation commutes with the X-flip */
  const qy = CORE.qFromEulerXYZ(0, Math.PI / 2, 0);
  const qyT = CORE.k26QuatToThree(qy);
  const qyExpect = CORE.qFromEulerXYZ(0, -Math.PI / 2, 0);
  const yOk = CORE.qAngleDeg(qyT, qyExpect) < 0.01; /* Y rotation flips sign */
  const vOk = JSON.stringify(CORE.k26VecToThree([1, 2, 3])) === JSON.stringify([1, -2, -3]);
  const propDropped = c.meta.dropped.some(function (d) { return d.reason === 'unnamed-hash'; });
  return {
    pass: studio.ok && maxF0 < 0.1 && xOk && yOk && vOk && propDropped,
    note: c.meta.mapped.length + ' tracks mapped, ' + c.meta.dropped.length + ' dropped (incl. prop hash: ' + propDropped + '); frame-0 max ' + maxF0.toFixed(3) + ' deg; axis tests X:' + xOk + ' Y:' + yOk + ' vec:' + vOk,
    mapped: c.meta.mapped.length, dropped: c.meta.dropped,
    frame0MaxDeg: +maxF0.toFixed(4), dur: c.dur, fps: c.fps,
    rootMotion: c.meta.rootMotion, restBasis: c.meta.restBasis
  };
});

test('6. baked clips — all 20 validate, margins >= 1.0, .jgz round-trips', function () {
  const manifest = readJson(path.join(ROOT, 'assets', 'moves', 'retarget-manifest.json'));
  let bad = [];
  manifest.clips.forEach(function (entry) {
    const file = path.join(ROOT, 'assets', 'moves', 'clips', entry.name + '.json');
    const clip = readJson(file);
    const v = CORE.validateStudioClip(clip);
    if (!v.ok) bad.push(entry.name + ':invalid:' + v.reason);
    if (clip.__conv !== true) bad.push(entry.name + ':missing-conv-stamp');
    if (entry.convention.margin < 1.0) bad.push(entry.name + ':margin-' + entry.convention.margin);
    const gz = fs.readFileSync(file + '.jgz');
    const plain = fs.readFileSync(file);
    if (!zlib.gunzipSync(gz).equals(plain)) bad.push(entry.name + ':jgz-mismatch');
    const h = crypto.createHash('sha256').update(plain).digest('hex');
    if (h !== entry.sha256) bad.push(entry.name + ':sha-mismatch');
  });
  return {
    pass: bad.length === 0 && manifest.clips.length === 20,
    note: manifest.clips.length + ' clips, ' + bad.length + ' problems' + (bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''),
    problems: bad
  };
});

test('7. root motion — WH travels, WG is in-place', function () {
  function hipsRange(name) {
    const clip = readJson(path.join(ROOT, 'assets', 'moves', 'clips', name + '.json'));
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], any = false;
    clip.keys.forEach(function (k) {
      const h = (k.bones || {}).mixamorigHips;
      if (!h) return;
      any = true;
      for (let i = 0; i < 3; i++) {
        const v = [h.tx || 0, h.ty || 0, h.tz || 0][i];
        mn[i] = Math.min(mn[i], v); mx[i] = Math.max(mx[i], v);
      }
    });
    const span = any ? Math.sqrt((mx[0] - mn[0]) ** 2 + (mx[1] - mn[1]) ** 2 + (mx[2] - mn[2]) ** 2) : 0;
    return { spanM: +span.toFixed(3), range: { min: mn, max: mx } };
  }
  const wh = hipsRange('WH_T3_SUPLEX_VICTIM');
  const whT = hipsRange('WH_T3_SUPLEX_THROWER');
  const wg = hipsRange('WG_SUPLEX_ATK');
  return {
    pass: wh.spanM > 0.3 && wg.spanM === 0,
    note: 'WH victim hips travel ' + wh.spanM + ' m, thrower ' + whT.spanM + ' m, WG suplex atk ' + wg.spanM + ' m (in-place, as documented)',
    whVictim: wh, whThrower: whT, wgAtk: wg
  };
});

test('8. bind correction — three.ws L/R formula', function () {
  /* source rest identity, target rest = 90 deg about Z on the arm:
     q' = L.q with L = Rt.Rs^-1 = Rt. A source identity quat becomes Rt. */
  const rt = CORE.qFromEulerXYZ(0, 0, Math.PI / 2);
  const corr = CORE.bindCorrection([0, 0, 0, 1], rt, null, null);
  const out = CORE.correctQuat([0, 0, 0, 1], corr);
  const ok1 = CORE.qAngleDeg(out, rt) < 0.01;
  /* with world rests: L = Rt.WT^-1.WS.Rs^-1, R = WS^-1.WT. Take
     Rs=Rt=I, WS=I, WT = 90 deg about X: L = WT^-1, R = WT.
     q' = WT^-1.q.WT — conjugation by WT. Identity stays identity. */
  const wt = CORE.qFromEulerXYZ(Math.PI / 2, 0, 0);
  const corr2 = CORE.bindCorrection([0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], wt);
  const out2 = CORE.correctQuat([0, 0, 0, 1], corr2);
  const ok2 = CORE.qAngleDeg(out2, [0, 0, 0, 1]) < 0.01;
  /* identity rests -> null correction */
  const corr3 = CORE.bindCorrection([0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1]);
  const ok3 = corr3 === null;
  return { pass: ok1 && ok2 && ok3, note: 'rest-only:' + ok1 + ' world-aware:' + ok2 + ' identity-null:' + ok3 };
});

test('9. brick sync — inlined core matches retarget-core.js', function () {
  const brickPath = path.join(ROOT, 'tools', 'bricks-2k26', 'BANNON_RETARGET.html');
  if (!fs.existsSync(brickPath)) {
    return { pass: true, note: 'SKIPPED — brick not built yet (run build_brick.cjs)', skipped: true };
  }
  const brick = fs.readFileSync(brickPath, 'utf8');
  const core = fs.readFileSync(path.join(__dirname, 'retarget-core.js'), 'utf8');
  const startMarker = '/*=== RETARGET CORE (inlined from tools/retarget/retarget-core.js) ===*/';
  const endMarker = '/*=== END RETARGET CORE ===*/';
  const s = brick.indexOf(startMarker);
  const e = brick.indexOf(endMarker);
  if (s < 0 || e < 0 || e <= s) return { pass: false, reason: 'core block markers not found in brick' };
  const inlined = brick.slice(s + startMarker.length + 1, e); /* +1: the \n after the marker */
  const h1 = crypto.createHash('sha256').update(inlined).digest('hex');
  const h2 = crypto.createHash('sha256').update(core).digest('hex');
  return { pass: h1 === h2 && inlined === core, note: h1 === h2 ? 'exact bytes match' : 'MISMATCH — rebuild the brick', inlinedSha: h1.slice(0, 12), moduleSha: h2.slice(0, 12) };
});

test('10. pair integrity — WG pairs share timing; WH pair deltas reported', function () {
  /* WG pairs come from one source clip each, so they MUST share timing.
     WH pairs are separate source clips with different native durations
     (the T7 thrower is 40f/0.67s, the victim 130-138f — the thrower's part
     of the move is short; see the wh manifest) — stretching them would
     distort the motion, so the delta is REPORTED, not gated. The match
     code plays both from t=0 and holds the finished role's last pose. */
  const manifest = readJson(path.join(ROOT, 'assets', 'moves', 'retarget-manifest.json'));
  const byName = {};
  manifest.clips.forEach(function (c) { byName[c.name] = c; });
  const problems = [];
  const whDeltas = [];
  const seen = {};
  manifest.clips.forEach(function (c) {
    if (!c.pair || !c.pair.other) return;
    const other = byName[c.pair.other];
    if (!other) { problems.push(c.name + ':missing-pair-' + c.pair.other); return; }
    const key = [c.name, c.pair.other].sort().join('<>');
    if (seen[key]) return;
    seen[key] = true;
    const dd = Math.abs(c.dur - other.dur);
    if (c.name.indexOf('WG_') === 0) {
      if (dd > 0.01) problems.push(c.name + ':dur-mismatch-vs-' + c.pair.other);
      if (c.frames !== other.frames) problems.push(c.name + ':frame-mismatch-vs-' + c.pair.other);
    } else {
      whDeltas.push(c.pair.pairId + ': ' + c.dur.toFixed(2) + 's vs ' + other.dur.toFixed(2) + 's (delta ' + dd.toFixed(2) + 's, source-native)');
    }
  });
  return {
    pass: problems.length === 0,
    note: (problems.length ? problems.join('; ') : 'WG pairs exact') + '; WH deltas: ' + whDeltas.join(' | '),
    problems: problems, whPairDeltas: whDeltas
  };
});

test('8b. cross-check — retargetFrame == three.ws bindCorrection per bone', function () {
  /* Two independent formulations of the same retarget must agree:
     retargetFrame (world-delta) vs bindCorrection/correctQuat (the
     per-bone three.ws L/R conjugation). Any disagreement is a bug in one
     of them. Tested on a 3-bone chain with large, non-commuting rests. */
  const parent = { a: null, b: 'a', c: 'b' };
  const order = ['a', 'b', 'c'];
  const srcLocalRest = {
    a: [0, 0, 0, 1], b: CORE.qFromEulerXYZ(0.3, 0, 0), c: CORE.qFromEulerXYZ(0, 0.5, 0)
  };
  const tgtLocalRest = {
    a: CORE.qFromEulerXYZ(0, 0, 1.2), b: CORE.qFromEulerXYZ(0, -0.9, 0.4), c: CORE.qFromEulerXYZ(1.0, 0.2, -0.3)
  };
  const srcLocal = {
    a: CORE.qFromEulerXYZ(0.1, 0.7, -0.2), b: CORE.qFromEulerXYZ(-0.4, 0.3, 0.9), c: CORE.qFromEulerXYZ(0.8, -0.1, 0.5)
  };
  const viaFrame = CORE.retargetFrame(srcLocal,
    { local: srcLocalRest, parent: parent, order: order },
    { local: tgtLocalRest, parent: parent, order: order });
  const srcWorldRest = CORE.worldRests(srcLocalRest, parent, order);
  const tgtWorldRest = CORE.worldRests(tgtLocalRest, parent, order);
  /* per-bone three.ws: correct each local, then re-chain to world and
     compare WORLD quats (the local forms differ by construction — the
     L/R conjugation acts on locals, retargetFrame on worlds — but the
     resulting world poses must be identical). */
  const viaBindLocal = {};
  order.forEach(function (b) {
    const corr = CORE.bindCorrection(srcLocalRest[b], tgtLocalRest[b], srcWorldRest[b], tgtWorldRest[b]);
    viaBindLocal[b] = CORE.correctQuat(srcLocal[b], corr);
  });
  function chainWorld(local) {
    const w = {};
    order.forEach(function (b) { w[b] = parent[b] ? CORE.qMul(w[parent[b]], local[b]) : CORE.qNorm(local[b]); });
    return w;
  }
  const wFrame = chainWorld(viaFrame);
  const wBind = chainWorld(viaBindLocal);
  let maxDeg = 0;
  order.forEach(function (b) { maxDeg = Math.max(maxDeg, CORE.qAngleDeg(wFrame[b], wBind[b])); });
  return { pass: maxDeg < 0.01, note: 'max world-quat disagreement ' + maxDeg.toFixed(4) + ' deg', maxDeg: maxDeg };
});

/* ================= summary ================= */
const passed = results.filter(function (r) { return r.pass; }).length;
console.log('\n' + passed + '/' + results.length + ' tests pass');
const report = {
  format: 'bannon-retarget-verification/1',
  core: CORE.VERSION,
  passed: passed, total: results.length,
  results: results
};
console.log(JSON.stringify(report, null, 1).slice(0, 200) + ' ... (full report object returned)');
if (passed !== results.length) process.exitCode = 1;
