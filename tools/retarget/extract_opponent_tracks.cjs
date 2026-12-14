/* extract_opponent_tracks.cjs — J_Opponent paired-move tracks for Bannon.
 *
 * The baked K26 clips are pelvis-anchored (pelvis constant [0,0.9,0] in every
 * key): they carry the body SHAPE but no root position. The receiver's
 * per-frame position during a paired move lives ONLY in the source AnimIT
 * clips, on the J_Opponent marker joint (a child of J_Root whose local
 * transform is the opponent's placement in the attacker's root frame).
 *
 * This tool extracts, per bound grapple segment (LIFT/CARRY/DELIVER):
 *   - the victim's root offset in the attacker's ANCHOR frame (the attacker's
 *     root frame at the grab-connect frame — the engine's attacker never turns
 *     during a grapple, so the track is expressed in the frame the engine
 *     holds, and the capture's attacker turn is folded into the victim path),
 *   - the victim's facing relative to the attacker's anchor facing,
 *   - the victim's root lift from the VIC clip's J_Hips world height
 *     (J_Opponent's own Y is unreliable: 4022's is ground-projected at 0 for
 *     every frame — the suplex lift lives on J_Hips, PR #148's finding).
 *
 * Method notes (all measured, see the validation report this prints):
 *   - J_Opponent world == VIC J_Root world + a CONSTANT offset (15409: 1.289 m,
 *     4022: 1.271 m, constant to <1 mm across the whole clip): the two clips
 *     share axes, the VIC frame is the ATK frame translated to the victim's
 *     start. The relative yaw matches exactly too (ATK yaw + J_Opp local yaw
 *     == VIC J_Root yaw at every probed frame).
 *   - J_Root can SNAP 180 deg in one frame (the baker's root re-base note), so
 *     everything is computed from WORLD transforms (FK with the source root,
 *     unstripped) and re-expressed in the anchor frame — never from locals.
 *   - 3 of the 10 K26 grapple motions have NO J_Opponent track in either clip
 *     (11753, 11752, 50199): their tracks are SYNTHESIZED from the VIC clip's
 *     J_Root trajectory, anchored at the median grab-connect dock measured on
 *     the 7 native motions. The trajectory SHAPE is exact capture data; only
 *     the constant anchor is estimated (reported per track).
 *   - Heights use the VIC J_Hips world Y with the correct FK (rest + offset
 *     locals, exactly as animitToStudioDirect builds them).
 *   - Offsets are scaled by the baker's per-frame shoulder scale (poseFromFk's
 *     sc), so the track matches the baked pose proportions.
 *
 * Usage (from the repo root):
 *   node tools/retarget/extract_opponent_tracks.cjs \
 *     [--clips-dir assets/moves/2k26/clips-animit] \
 *     [--out assets/moves/2k26/k26-opponent-tracks.json] [--report <path>]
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

/* --- small vector/quat helpers (three-space, [x,y,z,w] quats) --- */
function qMul(a, b) {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz];
}
function qConj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function qRotVec(q, v) {
  const r = qMul(qMul(q, [v[0], v[1], v[2], 0]), qConj(q));
  return [r[0], r[1], r[2]];
}
function yawOf(q) { // yaw about +Y, three-space, radians
  const [x, y, z, w] = q;
  return Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + z * z));
}
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function threePosToJ(p) { return [p[2], p[1], p[0]]; } // (fwd,up,left)
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function roundN(v, n) { const p = Math.pow(10, n); return Math.round(v * p) / p; }

/* Bound grapple segments: baked ATK clip -> {atkHash, vicHash, kind}.
 * From tools/retarget/bricks/BANNON_K26_COMBAT.js (GRAPPLES + NEW_POSITIONS).
 * 50079 uses the native phase clips (lift/carry/deliver as separate captures);
 * the rest use LIFT/DLV segments split at the receiver's apex frame.
 * 130/132 breakers are full clips (no VIC for 132; 130 pairs by frame count). */
const SEGMENTS = [
  // [baked ATK clip, atkHash, vicHash, kind]
  // 50079 phase clips (as bound by BANNON_K26_COMBAT): the victim is supine
  // with a ground-referenced root in these fragments (head 0.06 / hips 0.38 at
  // the lift's end — the upside-down carry SHAPE, but the root never leaves
  // the floor). Height for these comes from the engine's procedural carry
  // (heightSource 'procedural'); x/z/yaw + impact timing still come from the
  // capture. The FULL 465-frame pair below is the true standing-grapple
  // powerbomb (victim 1.02 -> 1.76 m apex -> mat at f300).
  ['K26_50079_ATK_9E3A0591', '9E3A059159A4446D', '3ED7D199B06498AE', 'lift'],
  ['K26_50079_ATK_9E557491', '9E55749159BBC8C2', '3EBCC299B04DB779', 'carry'],
  ['K26_50079_ATK_9E557391', '9E55739159BBC70F', '3EBCBF99B04DB260', 'deliver'],
  ['K26_50079_ATK_LIFT_9E557591', '9E55759159BBCA75', '3EBCC199B04DB5C6', 'lift'],
  ['K26_50079_ATK_DLV_9E557591', '9E55759159BBCA75', '3EBCC199B04DB5C6', 'deliver'],
  ['K26_50199_ATK_LIFT_EFBEF315', 'EFBEF3154604A164', 'FA7AB72F830253B7', 'lift'],
  ['K26_50199_ATK_DLV_EFBEF315', 'EFBEF3154604A164', 'FA7AB72F830253B7', 'deliver'],
  ['K26_4022_ATK_LIFT_5C4DB777', '5C4DB7777A3038D2', 'A7904B6E8756D5A1', 'lift'],
  ['K26_4022_ATK_DLV_5C4DB777', '5C4DB7777A3038D2', 'A7904B6E8756D5A1', 'deliver'],
  ['K26_15409_ATK_LIFT_05F95E44', '05F95E44A08C8A1B', '50681A2CD7EAFF28', 'lift'],
  ['K26_15409_ATK_DLV_05F95E44', '05F95E44A08C8A1B', '50681A2CD7EAFF28', 'deliver'],
  ['K26_50005_ATK_LIFT_3F0EEAFD', '3F0EEAFDFD146E5E', '89E4FEF509DF12CD', 'lift'],
  ['K26_50005_ATK_DLV_3F0EEAFD', '3F0EEAFDFD146E5E', '89E4FEF509DF12CD', 'deliver'],
  ['K26_11753_ATK_LIFT_2EC4C909', '2EC4C90934E7E5D5', 'CD7915118A083CA6', 'lift'],
  ['K26_11753_ATK_DLV_2EC4C909', '2EC4C90934E7E5D5', 'CD7915118A083CA6', 'deliver'],
  ['K26_50378_ATK_LIFT_227EDA00', '227EDA005FAB61C7', '6C8115E896ADDE74', 'lift'],
  ['K26_50378_ATK_DLV_227EDA00', '227EDA005FAB61C7', '6C8115E896ADDE74', 'deliver'],
  ['K26_50552_ATK_LIFT_4535B296', '4535B29607195F35', 'E59CFE9E5DAB4A86', 'lift'],
  ['K26_50552_ATK_DLV_4535B296', '4535B29607195F35', 'E59CFE9E5DAB4A86', 'deliver'],
  ['K26_11752_ATK_LIFT_E8F92FF7', 'E8F92FF74DEE25F6', '489163EEF75B6125', 'lift'],
  ['K26_11752_ATK_DLV_E8F92FF7', 'E8F92FF74DEE25F6', '489163EEF75B6125', 'deliver'],
  ['K26_1294_ATK_LIFT_A9338FF6', 'A9338FF6FCF11BD4', 'B3EF541139EECE27', 'lift'],
  ['K26_1294_ATK_DLV_A9338FF6', 'A9338FF6FCF11BD4', 'B3EF541139EECE27', 'deliver'],
  // breakers (full clips; 132 has no VIC — ground-level, lift stays 0)
  ['K26_130_ATK_3B0E224C', '3B0E224C7915113E', '85E4364385DFB5AD', 'full'],
  ['K26_132_ATK_3DE78AB6', '3DE78AB6642334E4', null, 'full'],
  ['K26_132_ATK_3E067FB6', '3E067FB6643DD2C2', null, 'full'],
  ['K26_132_ATK_48A34DD0', '48A34DD0A120E584', null, 'full'],
  ['K26_132_ATK_48A34ED0', '48A34ED0A120E737', null, 'full'],
];

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = args['repo-root'] ? path.resolve(args['repo-root']) : path.resolve(__dirname, '..', '..');
  const clipsDir = path.resolve(args['clips-dir'] || path.join(repoRoot, 'assets/moves/2k26/clips-animit'));
  const outPath = path.resolve(args.out || path.join(repoRoot, 'assets/moves/2k26/k26-opponent-tracks.json'));
  const reportPath = args.report ? path.resolve(args.report) : null;
  const keyStep = args['key-step'] ? parseInt(args['key-step'], 10) : 2;

  const hashes = readJson(path.join(repoRoot, 'assets/moves/2k26/clip-joint-hashes.json'));
  const skeleton = readJson(path.join(repoRoot, 'tools/retarget/skeleton_ref_26.json'));
  const manifest = readJson(path.join(repoRoot, 'assets/moves/2k26/k26-baked-manifest.json'));
  const rest = K26.loadRest26(skeleton);
  console.log('rest: ' + rest.count + ' joints');

  const bakedByName = {};
  manifest.clips.forEach(c => { bakedByName[c.name] = c; });

  const NEUTRAL = K26.NEUTRAL;
  const neutralW = Math.hypot(NEUTRAL.shL[0] - NEUTRAL.shR[0], NEUTRAL.shL[1] - NEUTRAL.shR[1], NEUTRAL.shL[2] - NEUTRAL.shR[2]);

  const clipCache = {};
  function loadResolved(hash) {
    if (!clipCache[hash]) {
      const clip = readJson(path.join(clipsDir, hash + '.json'));
      clipCache[hash] = K26.resolveClip(clip, hashes);
    }
    return clipCache[hash];
  }

  /* Full FK at frame f (source root NOT stripped — the world trajectory is
   * what the anchor math needs). Locals exactly as animitToStudioDirect
   * builds them: q absolute, t = rest + offset. */
  function fkAt(res, f) {
    const localQ = {}, localT = {};
    res.mapped.forEach(function (b) {
      const tr = res.named[b];
      const qi = Math.min(f, tr.q.length - 1);
      const ti = Math.min(f, tr.t.length - 1);
      localQ[b] = K26.k26QuatToThree(tr.q[qi]);
      const t3 = K26.k26VecToThree(tr.t[ti] || [0, 0, 0]);
      const rt = rest.restT[b] || [0, 0, 0];
      localT[b] = [rt[0] + t3[0] / 100, rt[1] + t3[1] / 100, rt[2] + t3[2] / 100];
    });
    return K26.fkFrame26(rest, localQ, localT);
  }
  function shoulderScale(fk) {
    const L = fk.pos.J_Shoulder_L, R = fk.pos.J_Shoulder_R;
    if (!L || !R) return 1;
    const w = Math.hypot(L[0] - R[0], L[1] - R[1], L[2] - R[2]);
    if (!(w > 1e-6)) return 1;
    return clamp(neutralW / w, 0.5, 2.0);
  }

  /* Per-motion pre-pass: FK the full ATK + VIC clips once (keyStep frames),
   * find the anchor frame, measure the dock, validate the J_Opp <-> VIC link. */
  const motions = {}; // motionId -> {atk, vic, hasOpp, anchor, ...}
  const report = { motions: {}, tracks: {}, errors: [] };

  // group segments by (motion, ATK clip) — 50079's phases are separate
  // captures sharing one motionId, each with its own anchor frame.
  const byMotion = {};
  SEGMENTS.forEach(function (s) {
    const baked = bakedByName[s[0]];
    if (!baked) { report.errors.push('no baked entry for ' + s[0]); return; }
    const key = baked.motionId + '|' + s[1];
    (byMotion[key] = byMotion[key] || []).push(s);
  });

  Object.keys(byMotion).forEach(function (key) {
    const segs = byMotion[key];
    const mid = segs[0][0] && bakedByName[segs[0][0]].motionId;
    const atkHash = segs[0][1], vicHash = segs[0][2];
    const atk = loadResolved(atkHash);
    const vic = vicHash ? loadResolved(vicHash) : null;
    const frames = atk.frames;
    const hasOpp = !!atk.named.J_Opponent;
    const m = { atkHash, vicHash, frames, hasOpp, segs: segs.map(s => s[0]) };

    // FK the full clip at keyStep (for the anchor + validation + heights)
    const fkA = [], fkV = [];
    for (let f = 0; f < frames; f += keyStep) {
      fkA.push({ f, fk: fkAt(atk, f) });
      if (vic) fkV.push({ f, fk: fkAt(vic, f) });
    }
    m.fkA = fkA; m.fkV = fkV;

    // Anchor frame: native = first frame the fighters are within 0.8 m
    // (grab connects); synth = 15 frames before the victim's hips start
    // rising (the lift begins at the grab).
    let anchor = 0;
    if (hasOpp) {
      for (let i = 0; i < fkA.length; i++) {
        const o = fkA[i].fk.pos.J_Opponent, r = fkA[i].fk.pos.J_Root;
        if (!o || !r) continue;
        const d = Math.hypot(o[0] - r[0], o[2] - r[2]);
        if (d < 0.8) { anchor = fkA[i].f; break; }
      }
    } else if (vic) {
      const h0 = fkV.length && fkV[0].fk.pos.J_Hips ? fkV[0].fk.pos.J_Hips[1] : 0;
      let liftAt = frames - 1;
      for (let i = 0; i < fkV.length; i++) {
        const h = fkV[i].fk.pos.J_Hips;
        if (h && h[1] > h0 + 0.05) { liftAt = fkV[i].f; break; }
      }
      // the lift begins when the attacker has stopped approaching, so the
      // lift-start frame IS the anchor (no -15: an earlier anchor puts the
      // reference frame mid-approach and shifts the whole track forward).
      anchor = liftAt;
    }
    m.anchor = anchor;
    const afk = fkAt(atk, anchor);
    m.anchorRootPos = afk.pos.J_Root;
    m.anchorRootQuat = afk.quat.J_Root;
    m.anchorYaw = yawOf(afk.quat.J_Root);

    // Native validation: J_Opp world vs VIC J_Root world (constant offset?)
    if (hasOpp && vic) {
      let maxDev = 0, base = null, yOffs = [];
      for (let i = 0; i < fkA.length; i++) {
        const o = fkA[i].fk.pos.J_Opponent, r = fkA[i].fk.pos.J_Root;
        const vr = fkV[i] ? fkV[i].fk.pos.J_Root : null;
        if (!o || !vr) continue;
        const d = vSub(o, vr);
        if (!base) base = d;
        const dev = Math.hypot(d[0] - base[0], d[1] - base[1], d[2] - base[2]);
        if (dev > maxDev) maxDev = dev;
        yOffs.push(d[1]);
      }
      yOffs.sort((a, b) => a - b);
      m.oppVicOffset = base;
      m.oppVicMaxDev = maxDev;
      m.yOff = yOffs.length ? yOffs[Math.floor(yOffs.length / 2)] : 0;
      // dock: J_Opp local at the anchor (three-space, meters)
      const oLocal = atk.named.J_Opponent.t[Math.min(anchor, atk.named.J_Opponent.t.length - 1)];
      m.dockThree = K26.k26VecToThree(oLocal || [0, 0, 0]).map(v => v / 100);
      m.dockJ = threePosToJ(m.dockThree);
    }
    // Hips height series (VIC) for the lift + impact frames
    if (vic) {
      m.hips = fkV.map(e => ({ f: e.f, y: e.fk.pos.J_Hips ? e.fk.pos.J_Hips[1] : null }));
      const hA = fkAt(vic, anchor).pos.J_Hips;
      m.hipsAnchor = hA ? hA[1] : null;
    }
    // Height source: 'hips' normally (the VIC clip's J_Hips world Y is the
    // true victim height). 'procedural' when the clip is a ground-referenced
    // phase fragment: the victim's body is in an upside-down carry shape
    // (head well below the hips) while the hips stay near the floor — the
    // capture's root never leaves the ground, so the height must come from
    // the engine's procedural carry, not the capture. (50079's phases; the
    // full 465-frame pair is a true 'hips' clip.) 'none' when there is no
    // VIC clip at all (132 breakers): no height data, the engine keeps its
    // own height and the track drives x/z/yaw only.
    let heightSource = vic ? 'hips' : 'none';
    if (vic) {
      const samples = [0, Math.floor(frames / 2), frames - 1];
      for (let si = 0; si < samples.length; si++) {
        const fk = fkAt(vic, samples[si]);
        const h = fk.pos.J_Hips ? fk.pos.J_Hips[1] : 99;
        const hd = fk.pos.J_Head ? fk.pos.J_Head[1] : 99;
        if (h < 0.6 && hd < h - 0.15) { heightSource = 'procedural'; break; }
      }
    }
    m.heightSource = heightSource;
    motions[key] = m;
    report.motions[key] = {
      atkHash, vicHash, frames, hasOpp, anchor, heightSource,
      oppVicMaxDev: m.oppVicMaxDev != null ? roundN(m.oppVicMaxDev, 4) : null,
      yOff: m.yOff != null ? roundN(m.yOff, 4) : null,
      dockJ: m.dockJ ? m.dockJ.map(v => roundN(v, 3)) : null
    };
    console.log('motion ' + mid + ' frames=' + frames + ' hasOpp=' + hasOpp +
      ' anchor=' + anchor +
      (m.oppVicMaxDev != null ? ' oppVicDev=' + m.oppVicMaxDev.toFixed(4) + 'm yOff=' + m.yOff.toFixed(3) : '') +
      (m.dockJ ? ' dockJ=[' + m.dockJ.map(v => v.toFixed(2)).join(',') + ']' : ''));
  });

  // Median dock (J-space) across native motions — the anchor for synth tracks.
  const docks = Object.keys(motions).map(k => motions[k].dockJ).filter(Boolean);
  function median(a) { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }
  const dockMedian = docks.length ? [median(docks.map(d => d[0])), median(docks.map(d => d[1])), median(docks.map(d => d[2]))] : [0.65, 0, 0];
  console.log('dock median (J-space): [' + dockMedian.map(v => v.toFixed(3)).join(', ') + '] from ' + docks.length + ' native motions');

  // Synth anchor constant: T_const per motion so the VIC-root trajectory lands
  // on the median dock at the anchor frame.
  Object.keys(motions).forEach(function (mid) {
    const m = motions[mid];
    if (m.hasOpp || !m.vicHash) return;
    const vic = loadResolved(m.vicHash);
    const vRootA = fkAt(vic, m.anchor).pos.J_Root;
    // desired victim world pos at anchor = anchor root pos + R_anchor * dockMedian(three)
    const dockThree = [dockMedian[2], dockMedian[1], dockMedian[0]]; // J->three swap
    const want = [
      m.anchorRootPos[0] + qRotVec(m.anchorRootQuat, dockThree)[0],
      m.anchorRootPos[1] + qRotVec(m.anchorRootQuat, dockThree)[1],
      m.anchorRootPos[2] + qRotVec(m.anchorRootQuat, dockThree)[2]];
    m.synthT = vSub(want, vRootA);
    report.motions[mid].synthT = m.synthT.map(v => roundN(v, 3));
    console.log('motion ' + mid + ' SYNTH anchor T=[' + m.synthT.map(v => v.toFixed(2)).join(',') + ']');
  });

  /* --- emit one track per segment --- */
  const tracks = {};
  SEGMENTS.forEach(function (s) {
    const name = s[0], kind = s[3];
    const baked = bakedByName[name];
    if (!baked) return;
    const mid = baked.motionId;
    const m = motions[mid + '|' + s[1]];
    const atk = loadResolved(m.atkHash);
    const vic = m.vicHash ? loadResolved(m.vicHash) : null;
    const f0 = baked.frameRange[0], f1 = baked.frameRange[1];
    const fps = 60;
    const keyFrames = [];
    for (let f = f0; f <= f1; f += keyStep) keyFrames.push(f);
    if (keyFrames[keyFrames.length - 1] !== f1) keyFrames.push(f1);

    // yaw unwrap state (per track, starting at the segment's first key)
    let prevYaw = null;
    const keys = [];
    let scSum = 0, maxHips = -1e9, apexFrame = f0;
    const hipsSeries = []; // raw VIC hips Y — the timing signal (apex/impact)
    keyFrames.forEach(function (f) {
      const fk = fkAt(atk, f);
      const sc = shoulderScale(fk);
      scSum += sc;
      // victim world position
      let oppW, yawVic;
      if (m.hasOpp) {
        oppW = fk.pos.J_Opponent;
        yawVic = yawOf(fk.quat.J_Opponent);
      } else if (vic) {
        const fkv = fkAt(vic, f);
        const vr = fkv.pos.J_Root;
        oppW = [vr[0] + m.synthT[0], vr[1] + m.synthT[1], vr[2] + m.synthT[2]];
        yawVic = yawOf(fkv.quat.J_Root);
      } else {
        oppW = fk.pos.J_Opponent; // breaker with no VIC: J_Opp only
        yawVic = yawOf(fk.quat.J_Opponent);
      }
      // anchor-relative, three-space
      const rel = vSub(oppW, m.anchorRootPos);
      const relA = qRotVec(qConj(m.anchorRootQuat), rel);
      const j = threePosToJ(relA);
      // height from the VIC hips (absolute world Y, corrected by the frame Y offset)
      // — unless this clip is a ground-referenced phase fragment, where the
      // engine's procedural carry owns the height (lift stays null).
      let liftY = null, hipsRaw = null;
      if (vic) {
        const fkv = fkAt(vic, f);
        const h = fkv.pos.J_Hips ? fkv.pos.J_Hips[1] - (m.yOff || 0) : null;
        hipsRaw = h;
        if (h != null && m.heightSource === 'hips') liftY = h * sc - 0.9; // engine root Y above the floor
      }
      // (x, liftY, z) — x/z from J_Opp, y from the hips (or null = procedural)
      const p = [roundN(j[0] * sc, 4), liftY == null ? null : roundN(liftY, 4), roundN(j[2] * sc, 4)];
      // yaw: victim world yaw minus the anchor yaw, unwrapped; engine facing
      // delta is the NEGATIVE (the x/z swap in threePosToJ negates yaw).
      let yawRel = yawVic - m.anchorYaw;
      if (prevYaw != null) {
        while (yawRel - prevYaw > Math.PI) yawRel -= 2 * Math.PI;
        while (yawRel - prevYaw < -Math.PI) yawRel += 2 * Math.PI;
      }
      prevYaw = yawRel;
      keys.push({ t: roundN((f - f0) / fps, 4), p: p, yaw: roundN(-yawRel, 4) });
      if (hipsRaw != null) {
        hipsSeries.push({ f: f, y: hipsRaw });
        if (hipsRaw > maxHips) { maxHips = hipsRaw; apexFrame = f; }
      }
    });
    // De-step the yaw: the source root yaw SNAPS (the baker's re-base note)
    // when a character turns — 130-180 deg in one key while the body stays
    // continuous. A real turn cannot exceed ~6 deg/key in this data, so any
    // step over 45 deg is a measurement jump: remove it by shifting all
    // subsequent keys by the step (the post-snap values, shifted, continue
    // the pre-snap trend exactly — verified on 15409 DLV). The correction
    // carries across the LIFT->DLV boundary (they share the split frame),
    // so the boundary yaw stays continuous.
    let corr = m.yawCorr || 0, nSteps = 0;
    for (let i = 1; i < keys.length; i++) {
      const stepped = keys[i].yaw + corr, prev = keys[i - 1].yaw;
      const step = stepped - prev;
      if (Math.abs(step) > 0.785) { corr -= step; nSteps++; }
      keys[i].yaw = roundN(keys[i].yaw + corr, 4);
    }
    m.yawCorr = corr;
    // impact frame (deliver/full only): the steepest downward hips velocity
    // after the apex, gated at 0.5 m/s so rising or flat curves (130's
    // stand-up, 132's ground level) report no impact. The timing signal is
    // real even for procedural-height tracks (the phase deliver's slam is a
    // genuine hips drop, just ground-referenced).
    let impactFrame = null, landFrame = null;
    if ((kind === 'deliver' || kind === 'full') && hipsSeries.length > 1) {
      let maxDrop = 0;
      for (let i = 1; i < hipsSeries.length; i++) {
        if (hipsSeries[i].f <= apexFrame) continue;
        const v = (hipsSeries[i].y - hipsSeries[i - 1].y) / ((hipsSeries[i].f - hipsSeries[i - 1].f) / fps);
        if (-v > maxDrop) { maxDrop = -v; impactFrame = hipsSeries[i].f; }
      }
      if (maxDrop < 0.5) impactFrame = null;
      for (let i = 0; i < hipsSeries.length; i++) {
        if (hipsSeries[i].f > apexFrame && hipsSeries[i].y <= 0.25) { landFrame = hipsSeries[i].f; break; }
      }
    }
    const meanSc = scSum / keyFrames.length;
    tracks[name] = {
      motionId: mid, moveName: baked.moveName || null, kind: kind,
      frameRange: [f0, f1], fps: fps, keyStep: keyStep,
      source: m.hasOpp ? 'j-opponent' : (vic ? 'vic-root-synth' : 'j-opponent'),
      heightSource: m.heightSource,
      anchorFrame: m.anchor, meanSc: roundN(meanSc, 4),
      apexFrame: apexFrame, impactFrame: impactFrame, landFrame: landFrame,
      keys: keys
    };
    report.tracks[name] = {
      kind, frames: [f0, f1], keys: keys.length, source: tracks[name].source,
      heightSource: m.heightSource,
      anchorFrame: m.anchor, meanSc: roundN(meanSc, 4),
      apexFrame, impactFrame, landFrame,
      yawStepsRemoved: nSteps,
      maxHips: maxHips > -1e8 ? roundN(maxHips, 3) : null,
      firstP: keys[0].p, lastP: keys[keys.length - 1].p
    };
    console.log('track ' + name + ' keys=' + keys.length + ' h=' + m.heightSource +
      ' apex=' + apexFrame + ' impact=' + impactFrame + ' land=' + landFrame +
      ' yawSteps=' + nSteps +
      ' maxHips=' + (maxHips > -1e8 ? maxHips.toFixed(2) : 'n/a') + 'm');
  });

  // Re-base the 50079 phase chain: each phase clip was captured (or re-based)
  // at the origin, so the carry's first key must equal the lift's last key
  // and the deliver's first must equal the carry's last — otherwise the
  // victim teleports at the phase boundary. A rigid horizontal transform
  // (yaw rotation + x/z translation; y untouched — the lift is absolute).
  const PHASE_CHAIN = ['K26_50079_ATK_9E3A0591', 'K26_50079_ATK_9E557491', 'K26_50079_ATK_9E557391'];
  for (let ci = 1; ci < PHASE_CHAIN.length; ci++) {
    const prev = tracks[PHASE_CHAIN[ci - 1]], next = tracks[PHASE_CHAIN[ci]];
    if (!prev || !next) continue;
    const pLast = prev.keys[prev.keys.length - 1], nFirst = next.keys[0];
    const dYawEngine = pLast.yaw - nFirst.yaw; // engine facing delta to add
    const a = -dYawEngine; // three-space rotation (the x/z swap negates yaw)
    const ca = Math.cos(a), sa = Math.sin(a);
    function rotJ(p) { // rotate a J-space [fwd,up,left] offset about +Y by a
      const tx = p[2], tz = p[0]; // J -> three: (left, up, fwd)
      const rx = tx * ca + tz * sa, rz = -tx * sa + tz * ca;
      return [rz, p[1], rx]; // three -> J
    }
    const nFirstR = rotJ(nFirst.p);
    const dx = pLast.p[0] - nFirstR[0], dz = pLast.p[2] - nFirstR[2];
    next.keys.forEach(function (k) {
      const r = rotJ(k.p);
      k.p = [roundN(r[0] + dx, 4), r[1], roundN(r[2] + dz, 4)];
      k.yaw = roundN(k.yaw + dYawEngine, 4);
    });
    report.tracks[PHASE_CHAIN[ci]].rebase = { dYaw: roundN(dYawEngine, 4), dx: roundN(dx, 3), dz: roundN(dz, 3) };
    console.log('re-based ' + PHASE_CHAIN[ci] + ' onto ' + PHASE_CHAIN[ci - 1] +
      ': dYaw=' + dYawEngine.toFixed(3) + ' dx=' + dx.toFixed(3) + ' dz=' + dz.toFixed(3));
  }

  const out = {
    format: 'k26-opponent-tracks/1',
    generated: new Date().toISOString(),
    source: 'AnimIT 2K26 source clips (assets/moves/2k26/clips-animit/) — J_Opponent FK + VIC J_Hips height',
    tool: 'tools/retarget/extract_opponent_tracks.cjs',
    conventions: 'keys: t seconds from the segment start; p = victim root offset in the ATTACKER-ANCHOR frame, J-space meters [forward, up, left], shoulder-scaled like the baked pose; y is the engine root lift above the floor (hips height x scale - 0.9); yaw = engine facing delta (radians) to add to the attacker facing. The engine blends this track in over the first 25% of the LIFT (the capture starts 1.28 m apart; the engine starts docked).',
    dockMedianJ: dockMedian.map(v => roundN(v, 3)),
    tracks: tracks
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
  console.log('wrote ' + outPath + ' (' + Object.keys(tracks).length + ' tracks, ' +
    fs.statSync(outPath).size + ' bytes)');
  if (reportPath) {
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log('report -> ' + reportPath);
  }
  if (report.errors.length) {
    console.error('ERRORS:'); report.errors.forEach(e => console.error('  ' + e));
    process.exitCode = 1;
  }
}

main();
