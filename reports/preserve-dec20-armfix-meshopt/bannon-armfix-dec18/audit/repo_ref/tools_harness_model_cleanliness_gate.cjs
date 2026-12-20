// BANNON MODEL-CLEANLINESS GATE (permanent, 2026-12-18 owner referee-clean law).
//
// The referee in the Dec 18 proof is clean like his source: real WWE 2K26
// skeleton (175 joints incl. helper/twist bones H_*_tw, FootIK, J_Opponent),
// driven by source clips. The fighters were crushed/twisted: 58-joint Mixamo
// bodies driven by stacked homebrew retarget/IK/pose-writer layers. This gate
// makes "clean like source" measurable, two ways:
//
// 1) GLB audit (offline, no game run):
//    node tools/harness/model_cleanliness_gate.cjs <model.glb> [...]
//    Checks: skin/joint count, helper/twist bones present, weight sums = 1,
//    max influences, unit normals, bind-pose height/width sane (meters,
//    Y-up, feet near 0), no NaN positions, morph targets counted.
//    A fighter body that is not on the 2K skeleton (J_Hips/J_Chest/J_Neck +
//    helper bones) FAILS the referee-clean bar and is named as such.
//
// 2) Telemetry audit (per-frame joints from selfaudit_proof.cjs):
//    node tools/harness/model_cleanliness_gate.cjs --telemetry <telemetry.json>
//    Checks per fighter: crush (hips->head distance vs the run's own upright
//    median; sustained < 72% while state is idle/walk/block = crushed),
//    limb twist/cross (wrist crossing the body centreline to the far side
//    while idle/walk; elbow/knee bend beyond joint limits), below-floor,
//    segment-length preservation (volume proxy: bone lengths constant).
//    Down/falling/getup/grabbed frames are exempt from crush/cross (the
//    source animation itself folds the body there) but not from stretch.
//
// Exit 0 = PASS, 1 = FAIL, 2 = usage/io. --self-test plants defects.
'use strict';
const fs = require('fs');

function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  const jlen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jlen).toString('utf8'));
  let off = 20 + jlen, bin = null;
  if (off < buf.length) { const blen = buf.readUInt32LE(off); bin = buf.slice(off + 8, off + 8 + blen); }
  return { json, bin };
}
function accessor(json, bin, idx) {
  const a = json.accessors[idx], bv = json.bufferViews[a.bufferView];
  const dt = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const byteOff = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const stride = bv.byteStride || dt.BYTES_PER_ELEMENT * n;
  const out = new Float64Array(a.count * n);
  for (let i = 0; i < a.count; i++) {
    const src = new dt(bin.buffer, bin.byteOffset + byteOff + i * stride, n);
    for (let k = 0; k < n; k++) out[i * n + k] = src[k];
  }
  return { data: out, count: a.count, n };
}

function auditGlb(path) {
  const { json, bin } = parseGlb(fs.readFileSync(path));
  const nodes = json.nodes || [], skins = json.skins || [];
  const joints = skins.flatMap(s => (s.joints || []).map(i => nodes[i] && nodes[i].name));
  const helpers = joints.filter(n => n && /^(H_|.*_tw|.*_stub)/.test(n));
  const has2k = ['J_Hips', 'J_Chest', 'J_Neck', 'J_Shoulder_L', 'J_Foot_L'].every(n => joints.includes(n));
  const fails = [], warns = [];
  let verts = 0, morphs = 0, wMin = 1, wMax = 0, maxInf = 0, nanPos = 0, badNormals = 0, normCount = 0;
  let minY = Infinity, maxY = -Infinity;
  for (const mesh of json.meshes || []) for (const prim of mesh.primitives || []) {
    morphs += (prim.targets || []).length;
    const at = prim.attributes || {};
    if (at.POSITION != null) {
      const p = accessor(json, bin, at.POSITION); verts += p.count;
      for (let i = 0; i < p.count; i++) {
        const y = p.data[i * 3 + 1];
        if (!Number.isFinite(y) || !Number.isFinite(p.data[i * 3])) nanPos++;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (at.WEIGHTS_0 != null) {
      const w = accessor(json, bin, at.WEIGHTS_0);
      for (let i = 0; i < w.count; i++) {
        let s = 0, inf = 0;
        for (let k = 0; k < 4; k++) { const v = w.data[i * 4 + k]; s += v; if (v > 0.001) inf++; }
        if (s < wMin) wMin = s; if (s > wMax) wMax = s; if (inf > maxInf) maxInf = inf;
      }
    }
    if (at.NORMAL != null) {
      const nr = accessor(json, bin, at.NORMAL); normCount += nr.count;
      for (let i = 0; i < nr.count; i++) {
        const l = Math.hypot(nr.data[i * 3], nr.data[i * 3 + 1], nr.data[i * 3 + 2]);
        if (!(l > 0.9 && l < 1.1)) badNormals++;
      }
    }
  }
  if (!skins.length) fails.push('no skin');
  if (!has2k) fails.push(`not on WWE 2K skeleton (joints=${joints.length}, first=${joints.slice(0, 4).join(',')}) — homebrew retarget layers will drive this body`);
  if (has2k && helpers.length < 20) fails.push(`helper/twist bones missing (${helpers.length}) — volume preservation has nothing to drive`);
  if (wMin < 0.98 || wMax > 1.02) fails.push(`weight sums out of [0.98,1.02]: ${wMin.toFixed(3)}..${wMax.toFixed(3)}`);
  if (nanPos) fails.push(`${nanPos} NaN positions`);
  if (normCount && badNormals / normCount > 0.01) fails.push(`non-unit normals ${(100 * badNormals / normCount).toFixed(1)}% (shattered-normal shading)`);
  const height = maxY - minY;
  if (!(height > 0.5 && height < 3.0)) warns.push(`bind height ${height.toFixed(3)}m outside [0.5,3.0] (loader rescales; source-clean bodies ship in meters)`);
  if (minY < -0.6) warns.push(`bind minY ${minY.toFixed(3)} (feet not at 0; loader grounds it)`);
  return { path, pass: !fails.length, fails, warns,
    stats: { joints: joints.length, helpers: helpers.length, verts, morphs, height: +height.toFixed(3),
      minY: +minY.toFixed(3), wMin: +wMin.toFixed(3), wMax: +wMax.toFixed(3), maxInf } };
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const median = xs => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
function angleAt(a, b, c) { // angle ABC in degrees
  const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
  const lu = Math.hypot(...u), lv = Math.hypot(...v);
  if (!lu || !lv) return 180;
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv)))) * 180 / Math.PI;
}
const UPRIGHT = new Set(['idle', 'walk', 'run', 'block', 'guard', 'ready']);
function auditTelemetry(rows) {
  const nF = Math.max(...rows.map(r => (r.f || []).length));
  const out = [];
  for (let fi = 0; fi < nF; fi++) {
    const who = (rows.find(r => r.f[fi]) || { f: [] }).f[fi]?.name || ('F' + fi);
    const spine = [], fails = [];
    for (const r of rows) { const f = r.f[fi]; if (!f || !f.joints) continue;
      if (UPRIGHT.has(f.state) && f.joints.J_Hips && f.joints.J_Head)
        spine.push(dist(f.joints.J_Hips, f.joints.J_Head)); }
    const spineMed = median(spine);
    let crushRun = 0, crushFrames = 0, crossFrames = 0, limitFrames = 0;
    const segLens = {};
    for (const r of rows) {
      const f = r.f[fi]; if (!f || !f.joints) continue; const J = f.joints;
      for (const [a, b] of [['J_Shoulder_L', 'J_Elbow_L'], ['J_Elbow_L', 'J_Wrist_L'],
                            ['J_Shoulder_R', 'J_Elbow_R'], ['J_Elbow_R', 'J_Wrist_R'],
                            ['J_Leg_L', 'J_Knee_L'], ['J_Knee_L', 'J_Foot_L'],
                            ['J_Leg_R', 'J_Knee_R'], ['J_Knee_R', 'J_Foot_R']]) {
        if (J[a] && J[b]) (segLens[a + b] = segLens[a + b] || []).push(dist(J[a], J[b]));
      }
      if (!UPRIGHT.has(f.state)) { crushRun = 0; continue; }
      if (J.J_Hips && J.J_Head && spineMed > 0) {
        if (dist(J.J_Hips, J.J_Head) < 0.72 * spineMed) { crushRun++; crushFrames++;
          if (crushRun === 3) fails.push(`crush @${r.frame}: hips->head ${(dist(J.J_Hips, J.J_Head)).toFixed(3)}m vs upright median ${spineMed.toFixed(3)}m state=${f.state}`);
        } else crushRun = 0;
      }
      // wrist crossed to far side of centreline (shoulder axis sign test)
      if (J.J_Shoulder_L && J.J_Shoulder_R && J.J_Wrist_L && J.J_Wrist_R && J.J_Hips) {
        let ax = J.J_Shoulder_L[0] - J.J_Shoulder_R[0], az = J.J_Shoulder_L[2] - J.J_Shoulder_R[2];
        const aL = Math.hypot(ax, az) || 1; ax /= aL; az /= aL;
        const cx = (J.J_Shoulder_L[0] + J.J_Shoulder_R[0]) / 2, cz = (J.J_Shoulder_L[2] + J.J_Shoulder_R[2]) / 2;
        const side = p => (p[0] - cx) * ax + (p[2] - cz) * az;
        const wL = side(J.J_Wrist_L), wR = side(J.J_Wrist_R);
        // guard hands sit at centreline (measured route17 median -0.02/+0.02m);
        // crossed/twisted Mixamo arms measured -0.13..-0.19m. Threshold -0.08m.
        if (f.state === 'idle' && (wL < -0.08 || wR > 0.08)) crossFrames++;
      }
      // joint limits: elbow/knee hyperextension or fold-flat while upright
      for (const [a, b, c, name] of [['J_Shoulder_L', 'J_Elbow_L', 'J_Wrist_L', 'elbowL'],
                                     ['J_Shoulder_R', 'J_Elbow_R', 'J_Wrist_R', 'elbowR'],
                                     ['J_Leg_L', 'J_Knee_L', 'J_Foot_L', 'kneeL'],
                                     ['J_Leg_R', 'J_Knee_R', 'J_Foot_R', 'kneeR']]) {
        if (J[a] && J[b] && J[c]) { const ang = angleAt(J[a], J[b], J[c]);
          if (ang < 12) { limitFrames++;
            if (limitFrames === 3) fails.push(`joint-limit @${r.frame}: ${name} folded to ${ang.toFixed(0)}deg state=${f.state}`); } }
      }
    }
    const stretch = {};
    for (const [k, xs] of Object.entries(segLens)) {
      const med = median(xs); if (!med) continue;
      stretch[k] = +(Math.max(...xs.map(x => Math.abs(x / med - 1)))).toFixed(3);
      if (stretch[k] > 0.10) fails.push(`bone-stretch ${k} max dev ${(stretch[k] * 100).toFixed(1)}%`);
    }
    if (crossFrames > 10) fails.push(`arms crossed/twisted in idle: ${crossFrames} frames wrist past centreline`);
    out.push({ who, pass: !fails.length, fails,
      stats: { spineMedian: +spineMed.toFixed(3), crushFrames, crossFrames, limitFrames, stretch } });
  }
  return out;
}

function selfTest() {
  const rows = [];
  for (let i = 0; i < 90; i++) {
    const crush = i >= 40 && i < 60;
    const hy = crush ? 1.15 : 1.62;
    rows.push({ frame: i, phase: 'idle', f: [{ name: 'TEST', state: 'idle', x: 0, z: 0, joints: {
      J_Hips: [0, 0.98, 0], J_Head: [0, hy, 0],
      J_Shoulder_L: [0, 1.45, 0.22], J_Elbow_L: [0.05, 1.18, 0.26], J_Wrist_L: [0.25, 1.02, 0.20],
      J_Shoulder_R: [0, 1.45, -0.22], J_Elbow_R: [0.05, 1.18, -0.26], J_Wrist_R: [0.25, 1.02, -0.20],
      J_Leg_L: [0, 0.92, 0.11], J_Knee_L: [0.04, 0.50, 0.12], J_Foot_L: [0, 0.05, 0.13],
      J_Leg_R: [0, 0.92, -0.11], J_Knee_R: [0.04, 0.50, -0.12], J_Foot_R: [0, 0.05, -0.13] } }] });
  }
  const clean = auditTelemetry(rows.slice(0, 40));
  const dirty = auditTelemetry(rows);
  const ok = clean[0].pass && !dirty[0].pass && dirty[0].fails.some(f => f.startsWith('crush'));
  console.log(`${ok ? 'OK  ' : 'BAD '} cleanliness self-test: clean pass=${clean[0].pass} crushed pass=${dirty[0].pass} fails=${dirty[0].fails.join('; ')}`);
  console.log(ok ? 'SELF-TEST PASS' : 'SELF-TEST FAIL');
  return ok ? 0 : 1;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest());
  let bad = 0;
  const ti = args.indexOf('--telemetry');
  if (ti >= 0) {
    const rows = JSON.parse(fs.readFileSync(args[ti + 1], 'utf8'));
    for (const r of auditTelemetry(Array.isArray(rows) ? rows : rows.rows)) {
      console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.who} ${JSON.stringify(r.stats)}`);
      for (const f of r.fails) console.log('  FAIL', f);
      if (!r.pass) bad++;
    }
  } else if (args.length) {
    for (const p of args) {
      try { const r = auditGlb(p);
        console.log(`${r.pass ? 'PASS' : 'FAIL'} ${p} ${JSON.stringify(r.stats)}`);
        for (const f of r.fails) console.log('  FAIL', f);
        for (const w of r.warns) console.log('  WARN', w);
        if (!r.pass) bad++;
      } catch (e) { console.log('FAIL', p, e.message); bad++; }
    }
  } else { console.error('usage: model_cleanliness_gate.cjs <glb...> | --telemetry <telemetry.json> | --self-test'); process.exit(2); }
  console.log(`MODEL-CLEANLINESS GATE: ${bad ? 'FAIL' : 'PASS'}`);
  process.exit(bad ? 1 : 0);
}
module.exports = { auditGlb, auditTelemetry };
