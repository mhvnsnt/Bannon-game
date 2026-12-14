/* verify_k26_direct.cjs — FK-verify baked K26 clips against their AnimIT
 * source clips, INDEPENDENTLY of the baker's own checks.
 *
 * For every key frame: FK the source clip (k26-direct module FK on the 2K26
 * rest) and FK the baked clip's bone layer (Euler -> quat, ABSOLUTE, + t
 * offsets, on the same rest), and report the worst joint-position error
 * across ALL mapped bones (not just the 17 pose joints — the bones layer
 * drives all 72). Pass gate: max error < 1 cm at every key.
 *
 * Also reports the interpolation deviation at the midpoint between keys
 * (the engine's sampleBones: smoothstep + linear Euler lerp), which is
 * informational — the 30 fps key spacing keeps it small; a large value
 * would mean keyStep 2 is too coarse for that clip.
 *
 * Usage:
 *   node tools/retarget/verify_k26_direct.cjs --baked-dir assets/moves/clips \
 *     [--only K26_4662_ATK_17926A6C] [--report out.json]
 * The Python cross-check (verify_k26_direct.py) re-derives the source FK
 * with clip_fk.py and compares against this script's baked FK — the two
 * must agree to <1 cm.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const K26 = require('./k26-direct.js');

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([a-z-]+)(?:=(.*))?$/);
    if (!m) continue;
    if (m[2] !== undefined) a[m[1]] = m[2];
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) a[m[1]] = argv[++i];
    else a[m[1]] = true;
  }
  return a;
}
function vLen(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }

/* engine sampleBones, verbatim semantics: smoothstep + linear Euler lerp */
function sampleBonesEngine(clip, t) {
  const ks = clip.keys;
  if (!ks || !ks.length) return null;
  if (ks.length === 1 || t <= ks[0].t) return ks[0].bones || null;
  const last = ks[ks.length - 1];
  if (t >= last.t) return last.bones || null;
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1].t < t) i++;
  const a = ks[i], b = ks[i + 1], ba = a.bones || {}, bb = b.bones || {};
  const span = (b.t - a.t) || 1e-6;
  let f = (t - a.t) / span;
  f = f * f * (3 - 2 * f);
  const kk = {};
  for (const k in ba) kk[k] = 1;
  for (const k in bb) kk[k] = 1;
  const out = {};
  const L = (x, y) => x + (y - x) * f;
  for (const k in kk) {
    const pa = ba[k] || {}, pb = bb[k] || {};
    out[k] = {
      rx: L(pa.rx || 0, pb.rx || 0), ry: L(pa.ry || 0, pb.ry || 0), rz: L(pa.rz || 0, pb.rz || 0),
      tx: L(pa.tx || 0, pb.tx || 0), ty: L(pa.ty || 0, pb.ty || 0), tz: L(pa.tz || 0, pb.tz || 0)
    };
  }
  return out;
}

function fkSource(res, rest, frame) {
  const lQ = {}, lT = {};
  res.mapped.forEach(b => {
    const tr = res.named[b];
    const qi = Math.min(frame, tr.q.length - 1);
    const ti = Math.min(frame, tr.t.length - 1);
    lQ[b] = K26.k26QuatToThree(tr.q[qi]);
    const t3 = K26.k26VecToThree(tr.t[ti] || [0, 0, 0]);
    const rt = rest.restT[b] || [0, 0, 0];
    lT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
  });
  /* J_Root translation stripped, exactly as the bake does — the engine owns
     fighter position; comparing full root travel against stripped would
     report the root travel as a conversion error */
  if (rest.restT.J_Root) lT.J_Root = rest.restT.J_Root.slice();
  return K26.fkFrame26(rest, lQ, lT);
}

function fkBaked(baked, rest, t) {
  const bones = sampleBonesEngine(baked, t);
  const lQ = {}, lT = {};
  Object.keys(bones || {}).forEach(b => {
    const e = bones[b];
    lQ[b] = K26.qFromEulerXYZ(e.rx || 0, e.ry || 0, e.rz || 0);
    const rt = rest.restT[b] || [0, 0, 0];
    lT[b] = [rt[0] + (e.tx || 0), rt[1] + (e.ty || 0), rt[2] + (e.tz || 0)];
  });
  return K26.fkFrame26(rest, lQ, lT);
}

/* Zero-skin-weight marker bones (camera/origin/dock/opponent/FootIK): their
   mid-span swing is invisible (no mesh follows them), so they are excluded
   from the headline midMax and reported separately as markerMax. They stay
   in the key check (exact there). */
const MARKERS = new Set(['J_anim_origin', 'J_Cam_Offset', 'J_Cam1', 'J_Cam2', 'J_Cam1_fov', 'J_Cam2_fov', 'J_Dock', 'J_Opponent', 'J_FootIK_L', 'J_FootIK_R']);

function maxErr(fkA, fkB, joints) {
  let mx = 0, worst = null;
  joints.forEach(j => {
    if (!fkA.pos[j] || !fkB.pos[j]) return;
    const d = vLen(vSub(fkA.pos[j], fkB.pos[j]));
    if (d > mx) { mx = d; worst = j; }
  });
  return { max: mx, worst };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = args['repo-root'] ? path.resolve(args['repo-root']) : path.resolve(__dirname, '..', '..');
  const bakedDir = path.resolve(args['baked-dir'] || path.join(repoRoot, 'assets/moves/clips'));
  const clipsDir = path.resolve(args['clips-dir'] || path.join(repoRoot, 'assets/moves/2k26/clips-animit'));
  const only = args.only ? new Set(args.only.split(',')) : null;
  const gate = args.gate ? parseFloat(args.gate) : 0.01; /* 1 cm */

  const hashes = readJson(path.join(repoRoot, 'assets/moves/2k26/clip-joint-hashes.json'));
  const skeleton = readJson(path.join(repoRoot, 'tools/retarget/skeleton_ref_26.json'));
  const rest = K26.loadRest26(skeleton);
  const manifest = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-baked-manifest.json'));

  const results = [];
  let fail = 0;
  for (const entry of manifest.clips) {
    if (only && !only.has(entry.name)) continue;
    const baked = readJson(path.join(bakedDir, entry.name + '.json'));
    const src = readJson(path.join(clipsDir, entry.clipHash + '.json'));
    const res = K26.resolveClip(src, hashes);
    const joints = res.mapped;
    const bodyJoints = joints.filter(j => !MARKERS.has(j));
    const markerJoints = joints.filter(j => MARKERS.has(j));
    const f0 = entry.frameRange[0];
    const fps = res.fps || 60;
    let keyMax = 0, keyWorst = null, keyWorstT = 0;
    let bodyKeyMax = 0, bodyKeyWorst = null, bodyKeyWorstT = 0;
    let midMax = 0, midWorst = null, midWorstT = 0;
    let markerMax = 0, markerWorst = null;
    baked.keys.forEach(key => {
      const frame = f0 + Math.round(key.t * fps);
      const a = fkSource(res, rest, frame);
      const b = fkBaked(baked, rest, key.t);
      const e = maxErr(a, b, joints);
      if (e.max > keyMax) { keyMax = e.max; keyWorst = e.worst; keyWorstT = key.t; }
      const eb = maxErr(a, b, bodyJoints);
      if (eb.max > bodyKeyMax) { bodyKeyMax = eb.max; bodyKeyWorst = eb.worst; bodyKeyWorstT = key.t; }
    });
    /* interpolation deviation: midpoint between each adjacent key pair */
    for (let i = 0; i < baked.keys.length - 1; i++) {
      const tMid = (baked.keys[i].t + baked.keys[i + 1].t) / 2;
      const frame = f0 + tMid * fps;
      const fLo = Math.floor(frame), fHi = Math.ceil(frame);
      const aLo = fkSource(res, rest, fLo), aHi = fkSource(res, rest, fHi);
      const frac = frame - fLo;
      const a = { pos: {} };
      joints.forEach(j => {
        if (!aLo.pos[j] || !aHi.pos[j]) return;
        a.pos[j] = [
          aLo.pos[j][0] + (aHi.pos[j][0] - aLo.pos[j][0]) * frac,
          aLo.pos[j][1] + (aHi.pos[j][1] - aLo.pos[j][1]) * frac,
          aLo.pos[j][2] + (aHi.pos[j][2] - aLo.pos[j][2]) * frac
        ];
      });
      const b = fkBaked(baked, rest, tMid);
      const e = maxErr(a, b, bodyJoints);
      if (e.max > midMax) { midMax = e.max; midWorst = e.worst; midWorstT = tMid; }
      const em = maxErr(a, b, markerJoints);
      if (em.max > markerMax) { markerMax = em.max; markerWorst = em.worst; }
    }
    /* gate on ALL joints (body + markers): a marker key error is still a
       converter bug — the z-translation typo showed up on J_anim_origin
       first. bodyKeyMax is reported separately for diagnosis. */
    const pass = keyMax < gate;
    if (!pass) fail++;
    results.push({
      name: entry.name, kind: entry.kind || 'full',
      keyMaxCm: Math.round(keyMax * 10000) / 100,
      keyWorst, keyWorstT,
      bodyKeyMaxCm: Math.round(bodyKeyMax * 10000) / 100,
      bodyKeyWorst, bodyKeyWorstT,
      midMaxCm: Math.round(midMax * 10000) / 100,
      midWorst, midWorstT,
      markerMaxCm: Math.round(markerMax * 10000) / 100,
      markerWorst,
      pass
    });
    console.log(`${pass ? 'PASS' : 'FAIL'} ${entry.name} bodyKeyMax=${(bodyKeyMax * 100).toFixed(2)}cm (${bodyKeyWorst}@${bodyKeyWorstT}s) keyMax=${(keyMax * 100).toFixed(2)}cm (${keyWorst}) midMax=${(midMax * 100).toFixed(2)}cm (${midWorst}@${midWorstT}s) markerMax=${(markerMax * 100).toFixed(2)}cm (${markerWorst})`);
  }

  if (args.report) fs.writeFileSync(path.resolve(args.report), JSON.stringify(results, null, 1));
  const worstKey = Math.max(...results.map(r => r.keyMaxCm), 0);
  const worstBodyKey = Math.max(...results.map(r => r.bodyKeyMaxCm), 0);
  const worstMid = Math.max(...results.map(r => r.midMaxCm), 0);
  const worstMarker = Math.max(...results.map(r => r.markerMaxCm), 0);
  console.log(`\n${results.length} clips verified, ${fail} failures, worst body key error ${worstBodyKey.toFixed(2)} cm (worst incl. markers ${worstKey.toFixed(2)} cm), worst mid-key interpolation deviation ${worstMid.toFixed(2)} cm (body joints), worst marker deviation ${worstMarker.toFixed(2)} cm (zero-weight, invisible)`);
  if (fail) process.exit(1);
}

main();
