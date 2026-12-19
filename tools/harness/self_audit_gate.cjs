// BANNON SELF-AUDIT GATE (permanent, 2026-12-17 owner order via core-fix lane).
//
// Purpose: a proof video is not proof if the body is being reset under the
// camera. This gate reads per-frame telemetry sampled from the RUNNING game
// (tools/harness/selfaudit_proof.cjs) and fails the run on discontinuity:
//   joint discontinuity/reset · clip phase restart · state restart ·
//   blend-weight pops · root jumps · foot slide · facing snap ·
//   bone stretch · below-floor · NaN joints · harness writes during capture.
//
// Thresholds are grounded in how the game is actually set up (WWE 2K26 file
// setup as wired here): 2K26 clips are 60 fps, ANIMFIX crossfades are
// 0.12-0.25 s (fade/fadeLoco/fadeOut in BANNON_ANIMFIX CFG), turn rate is
// capped at 7.0 rad/s in ANIMFIX apply(), run clip native speed 4.37 m/s,
// game run speed ~2.43 m/s, capture step is a fixed 1/30 game-second.
// A joint/root moving faster than those physical caps in one capture frame
// is a reset/teleport, not animation.
//
// Usage:
//   node tools/harness/self_audit_gate.cjs <telemetry.json> [--strict]
//   node tools/harness/self_audit_gate.cjs --self-test   (adversarial: plants
//        every defect class in synthetic telemetry and requires detection,
//        plus a clean run that must pass)
// Exit 0 = PASS, 1 = FAIL, 2 = usage/io error. --strict makes WARN fail too.
//
// ARM/TWIST/GHOST GATE v2 (owner 2026-12-18 22:07 verdict: handcuffed hands
// behind backs, candy-wrapper twist, legs random, ghost reactions PASSED
// the old gate; correction 22:08: layers corrected+stacked on the 2K26
// base, never deleted). Why the old gate was blind (audit A): wrist fail
// only <-0.25m behind the CHEST plane (hunch moves the plane forward,
// hands at butt read -0.12..-0.22), elbow -0.28 calibrated from the
// defective guard median, 8%-of-frames allowances, cross needed BOTH
// wrists >0.12 past centre, no twist detection (segment length is blind
// to twist), no reaction causality, missing joints silently skipped, and
// the verdict was not hash-bound to the footage. v2: pelvis plane (hunch
// cannot move it), sustained-run detection in seconds (dt-aware, NO %
// allowance), single-wrist cross + forearm proximity, twist/candy from
// joint world quaternions + helper distribution + ring area, ghost
// reaction = react entry with no opponent strike/grapple/contact/hp cause
// in the prior 0.35s, layer-stack before/after deltas naming the layer
// that introduces a defect, loco band flicker, fail-closed on missing
// joints/quats. Thresholds calibrated on offline FK of the source 2K26
// clips before/after RIG_2K_TNORM (tools/harness/arm_fk_audit.py): broken
// idle both wrists behind pelvis 281/281f, fixed 0; legit loco swing is
// single-wrist, so pair-behind sustains 0.2s and single/elbow-behind fail
// in idle/block/guard; retail forearm twist -11.6..+11.6deg over 33,236
// clips, knee twist +-2-3deg (audit C), so 70-95deg twist limits are
// defect-only, never authored motion.
'use strict';
const fs = require('fs');

const DEFAULTS = {
  floorY: 0,               // ring mat height in fighter space
  // root (fighter x/z) displacement per capture frame
  rootJumpWarn: 0.22,      // m/frame @30fps = 6.6 m/s (above run clip native)
  rootJumpFail: 0.35,      // 10.5 m/s: no locomotion/throw entry does this
  modelJumpFail: 0.40,     // model container xz jump
  // world joint displacement per frame (hands punch fast; heads/hips do not)
  jointWarn: 0.34,         // 10.2 m/s
  jointFail: 0.55,         // 16.5 m/s
  coreJointFail: 0.34,     // hips/chest/head: 10.2 m/s is already a reset
  // clip phase: expected advance = rate*dt (lock-driven clips excluded)
  phaseJumpTol: 0.06,      // s beyond expected advance
  phaseRestartTol: 0.02,   // s backwards (not at a loop wrap) = restart
  // blend weights: fastest fade in the game is 0.12 s => 0.278/frame @30fps
  weightDeltaFail: 0.36,
  weightRangeEps: 0.001,
  prevDropWeight: 0.08,    // outgoing clip vanished above this weight = pop
  // facing: ANIMFIX caps model yaw at 7 rad/s => 0.233 rad/frame @30fps
  facingSnapWarn: 0.30,
  facingSnapFail: 0.45,
  // foot slide while planted (foot near mat, not rising/falling fast)
  plantedY: 0.09,
  plantedVy: 0.6,          // m/s
  slideWarnMedian: 0.30,   // m/s median planted-foot horizontal speed
  slideFailMedian: 0.55,
  slideFailP90: 1.60,
  // bone stretch vs the run's own median segment length
  stretchWarn: 0.05,
  stretchFail: 0.10,
  stretchFailFrames: 3,    // sustained, not one IK frame
  belowFloorTol: 0.035,    // m under mat before it counts (toe/sole thickness)
  belowFloorFailFrames: 2,
  // CONVERGENCE Wave 1 (2026-12-18, Top Rope -> Bannon): strike-feet +
  // facing-vs-opponent + wrist-cross during strike, from Top Rope
  // anatomy_guard (anatomy66.js: footCheck floatMaxM 0.03/sinkMaxM 0.02
  // sole-vs-canvas while planted; LIMITS measured from 33,236 2K26 clips).
  // Bannon telemetry samples toe joints (mat-contact point), so the float
  // arm is both-toes-up; sink arm is the existing below-floor class.
  strikeFloatToeY: 0.20,   // both toes this high in punch phase = no plant
  strikeFloatFailFrames: 10,
  facingOppFailDeg: 75,    // attacker facing away from opponent in strike/grapple
  facingOppFailFrames: 15,
  // arm/twist/ghost v2 (calibration in header)
  sustainS: 0.2,           // sustained defect run that fails (no % allowance)
  wristBehindPair: -0.04,  // BOTH wrists behind pelvis plane = handcuff
  wristBehindSingle: -0.08,
  elbowBehindPelvis: -0.14,
  crossPastCentre: 0.05,   // single wrist past centreline (old: both >0.12)
  forearmTouch: 0.07,      // forearm-forearm proximity with a cross
  elbowFoldMin: 25, elbowFoldMax: 173, kneeHyperext: 175,
  twistUpperArm: 35, twistForearm: 80, twistThigh: 35, // deg sustained, BIND-RELATIVE prox-frame: source FK upperarm/thigh axial=0 (pure hinge), forearm pronation max 69 (walk); old absolute wrong-frame metric failed referee idle (123>95)
  spineTwistMax: 55, kneeLiftIdleY: 0.85, ghostWindowS: 0.35,
  locoFlickerDwellS: 0.25, locoFlickerMax: 6, // band changes w/ short dwell
};
const CORE_JOINTS = /^(J_Hips|J_Pelvis|J_Spine|J_Chest|J_Neck|J_Head)/;
// 2K26 placement markers, not body joints: J_Root/J_Dock/J_Opponent/
// J_Cam_Offset/J_FootIK_*/J_anim_origin sit ON the ground plane by design
// (measured 2026-12-18: J_Root y=-0.04..-0.44 on clean 2K-rig bodies).
// Excluded from below-floor/discontinuity; container jumps stay gated by
// model-jump, NaN still fails for every joint.
const MARKER_JOINTS = /^(J_Root|J_Dock|J_Opponent|J_Cam|J_FootIK|J_anim_origin|vector)/;
const SEGMENTS = [
  ['J_Hips', 'J_Spine1'], ['J_Spine1', 'J_Spine2'], ['J_Spine2', 'J_Chest'],
  ['J_Chest', 'J_Neck'], ['J_Neck', 'J_Head'],
  ['J_Shoulder_L', 'J_Elbow_L'], ['J_Elbow_L', 'J_Wrist_L'],
  ['J_Shoulder_R', 'J_Elbow_R'], ['J_Elbow_R', 'J_Wrist_R'],
  ['J_Leg_L', 'J_Knee_L'], ['J_Knee_L', 'J_Foot_L'],
  ['J_Leg_R', 'J_Knee_R'], ['J_Knee_R', 'J_Foot_R'],
  ['J_Thigh_L', 'J_Knee_L'], ['J_Thigh_R', 'J_Knee_R'],
  ['J_UpperArm_L', 'J_Elbow_L'], ['J_UpperArm_R', 'J_Elbow_R'],
];
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const median = xs => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
const pct = (xs, p) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
// quaternion [x,y,z,w] swing-twist angle of dist vs prox around segment
// axis, BIND-RELATIVE. qRel lives in prox-local space, so the world axis
// is rotated into prox space first (old code projected onto world axis:
// measured twist changed with facing, hinge flexion read as candy).
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot = (q, v) => { const [x,y,z,w] = q;
  const ix = w*v[0]+y*v[2]-z*v[1], iy = w*v[1]+z*v[0]-x*v[2],
        iz = w*v[2]+x*v[1]-y*v[0], iw = -x*v[0]-y*v[1]-z*v[2];
  return [ix*w+iw*-x+iy*-z-iz*-y, iy*w+iw*-y+iz*-x-ix*-z, iz*w+iw*-z+ix*-y-iy*-x]; };
function twistDeg(qProx, qDist, axis, bindRelInv) {
  let q = qmul([-qProx[0], -qProx[1], -qProx[2], qProx[3]], qDist);
  if (bindRelInv) q = qmul(q, bindRelInv);
  axis = qrot([-qProx[0], -qProx[1], -qProx[2], qProx[3]], axis);
  const d = q[0]*axis[0] + q[1]*axis[1] + q[2]*axis[2];
  const tw = [axis[0]*d, axis[1]*d, axis[2]*d, q[3]];
  const l = Math.hypot(...tw); if (l < 1e-6) return 0;
  const ang = 2 * Math.acos(Math.min(1, Math.abs(tw[3] / l))) * 180 / Math.PI;
  return ang > 180 ? 360 - ang : ang;
}
function segDist(p1, p2, p3, p4) { // sampled min segment-segment distance
  let m = 1e9;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const a = p1.map((v, k) => v + (p2[k] - v) * i / 8), b = p3.map((v, k) => v + (p4[k] - v) * j / 8);
    m = Math.min(m, Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]));
  } return m;
}
const GRAPPLE_STATES = /^(grab|grabbed|deliver|falling|down|pinnedDown|pinCover|getup|climb|ropeclimb|turnbuckleClimb)$/;
const REACT_STATES = /^(flinch|stumble|stagger|hurt|falling|down|react|pinnedDown|stun)$/; // union arm60+armfix

function analyze(rows, opts = {}) {
  const C = { ...DEFAULTS, ...opts };
  const fails = [], warns = [];
  const fail = (kind, frame, who, detail) => fails.push({ kind, frame, who, detail });
  const warn = (kind, frame, who, detail) => warns.push({ kind, frame, who, detail });
  if (!Array.isArray(rows) || rows.length < 10) {
    return { pass: false, fails: [{ kind: 'telemetry', frame: -1, who: '-', detail: `only ${rows ? rows.length : 0} frames` }], warns, stats: {} };
  }
  const nF = Math.max(...rows.map(r => (r.f || []).length));
  const dts = [];
  for (let i = 1; i < rows.length; i++)
    if (rows[i].gameTimeS != null && rows[i - 1].gameTimeS != null)
      dts.push(rows[i].gameTimeS - rows[i - 1].gameTimeS);
  const dtMed = dts.length ? median(dts.filter(x => x > 0)) : 1 / 30;
  // dt-aware thresholds (arm60 gate): defaults are per-frame @30fps; 60Hz
  // telemetry halves per-frame displacement limits (clamped).
  const dtScale = Math.max(0.25, Math.min(2, dtMed / (1 / 30)));
  const stats = { frames: rows.length, fighters: [], dtMedianS: +dtMed.toFixed(4),
    sampleHz: +(1 / dtMed).toFixed(1) };

  // harness writes during capture: any per-frame position/state/key write by
  // the harness invalidates the proof (that was corefix_proof2's idle pin +
  // keydown redispatch). One-time staging before frame 0 is disclosed, legal.
  for (const r of rows) {
    if (r.harnessWrites && r.harnessWrites.length)
      fail('harness-reset', r.frame, 'harness', `writes during capture: ${r.harnessWrites.join(',')}`);
  }

  for (let fi = 0; fi < nF; fi++) {
    const who = (rows.find(r => r.f[fi]) || { f: [] }).f[fi]?.name || ('F' + fi);
    const S = { name: who, maxRootStep: 0, maxJointStep: 0, maxJoint: null, maxFacingStep: 0,
      plantedSlide: [], belowFloor: {}, stretchMax: {}, clipRestarts: 0, stateRestarts: 0,
      weightPops: 0, states: {}, armCrossDeep: 0, armBehind: 0, armCrossStates: {}, limbBehind: 0, floatFrames: 0, jointLimitFrames: 0,
      limbByState: {}, strikeFloatFrames: 0, strikeWristCross: 0, facingOppErrMaxDeg: 0, facingOppBadFrames: 0, outsideGrapple: { frames: 0, armCrossDeep: 0, limbBehind: 0, floatFrames: 0, jointLimitFrames: 0 },
      handcuff: 0, handcuffByState: {}, handcuffOutside: 0, wristPelvisFwdMin: 9,
      missingJointFrames: 0, missingQuatFrames: 0, ghostReactions: 0,
      uncausedAttacks: 0, locoHashChanges: 0, locoFlicker: 0, twistMaxDeg: {},
      layerIntroduced: {}, armGate: {}, wristFwdMin: 9, wristLatAbsMin: 9, handcuffChestOutside: 0 };
    // sustained-run detector (seconds, dt-aware): a defect flag held for
    // >= sustainS fails once per run. Replaces every %-of-frames allowance.
    const runs = {};
    const flagRun = (kind, on, sustainS, frame, detail) => {
      const R = runs[kind] || (runs[kind] = { t: 0, start: frame, reported: false });
      if (!on) { R.t = 0; R.reported = false; return; }
      if (R.t === 0) R.start = frame;
      R.t += dtNow;
      if (R.t >= sustainS && !R.reported) { R.reported = true;
        fail(kind, R.start, who, `${detail} sustained ${R.t.toFixed(2)}s from frame ${R.start}`); }
      if (on) S.armGate[kind] = (S.armGate[kind] || 0) + 1;
    };
    let dtNow = 1 / 30;
    // segment rest lengths = median over the run (the body's own proportions)
    const segLens = SEGMENTS.map(() => []);
    for (const r of rows) { const f = r.f[fi]; if (!f || !f.joints) continue;
      SEGMENTS.forEach(([a, b], si) => { if (f.joints[a] && f.joints[b]) segLens[si].push(dist3(f.joints[a], f.joints[b])); }); }
    const segRest = segLens.map(xs => median(xs));
    const stretchRun = SEGMENTS.map(() => 0), belowRun = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], f = r.f[fi]; if (!f) continue;
      dtNow = (r.gameTimeS != null && rows[i - 1] && rows[i - 1].gameTimeS != null)
        ? Math.min(0.1, Math.max(1e-4, r.gameTimeS - rows[i - 1].gameTimeS)) : (1 / 30);
      S.states[f.state] = (S.states[f.state] || 0) + 1;
      // fail-closed: a frame with no wrist/hips/chest telemetry is a blind
      // gate, never a pass (old gate silently skipped missing joints).
      const _core = ['J_Hips','J_Chest','J_Shoulder_L','J_Elbow_L','J_Wrist_L','J_Shoulder_R','J_Elbow_R','J_Wrist_R'];
      if (!f.joints || _core.some(j => !f.joints[j])) S.missingJointFrames++;
      if (!f.jointQuats || !f.jointQuats.J_Shoulder_L || !f.jointQuats.J_Elbow_L || !f.jointQuats.J_Elbow_R)
        S.missingQuatFrames++;
      /* Arm cleanliness (owner 2026-12-18): deep X = both wrists crossed
         >0.12m past chest centre to the opposite side; behind = a wrist
         >0.25m behind the chest plane. Counted per state (grab/lockup X
         can be authored; idle/walk X is the defect). Lateral axis from
         the shoulder line, forward signed by engine facing. */
      if (f.joints && f.joints.J_Wrist_L && f.joints.J_Wrist_R && f.joints.J_Shoulder_L && f.joints.J_Shoulder_R && f.joints.J_Chest) {
        const J = f.joints, sl = J.J_Shoulder_L, sr = J.J_Shoulder_R, ch = J.J_Chest;
        let lx = sl[0] - sr[0], lz = sl[2] - sr[2]; const ln = Math.hypot(lx, lz) || 1; lx /= ln; lz /= ln;
        let fx = lz, fz = -lx;
        // Engine forward convention (index.html Fighter.forward):
        // {x:cos(facing), z:-sin(facing)}. Signing against (sin,cos)
        // measured the right-hand vector and false-failed clean guard
        // arms as handcuffed (2026-12-19 contradiction, solved).
        if (fx * Math.cos(f.facing || 0) + fz * -Math.sin(f.facing || 0) < 0) { fx = -fx; fz = -fz; }
        const lc = q => (q[0] - ch[0]) * lx + (q[2] - ch[2]) * lz;
        const fc = q => (q[0] - ch[0]) * fx + (q[2] - ch[2]) * fz;
        const _cross = lc(J.J_Wrist_L) < -0.12 && lc(J.J_Wrist_R) > 0.12;
        const _behindW = fc(J.J_Wrist_L) < -0.25 || fc(J.J_Wrist_R) < -0.25;
        if (_cross) { S.armCrossDeep++; S.armCrossStates[f.state] = (S.armCrossStates[f.state] || 0) + 1; }
        if (_behindW) S.armBehind++;
        /* HANDCUFF chest-centre (arm60 lane, union): both wrists behind
           chest plane, pulled to centre/crossed, below chest = cuffed.
           FK: broken idle fwd -0.08/-0.13 lat -0.02/+0.03; fixed idle
           fwd +0.11/+0.13 lat +0.29/-0.25. Grapple counted, not failed. */
        const _fwL = fc(J.J_Wrist_L), _fwR = fc(J.J_Wrist_R);
        const _lw0L = lc(J.J_Wrist_L), _lw0R = lc(J.J_Wrist_R);
        S.wristFwdMin = Math.min(S.wristFwdMin, _fwL, _fwR);
        S.wristLatAbsMin = Math.min(S.wristLatAbsMin, Math.abs(_lw0L), Math.abs(_lw0R));
        const _wristDist = Math.hypot(J.J_Wrist_L[0]-J.J_Wrist_R[0], J.J_Wrist_L[1]-J.J_Wrist_R[1], J.J_Wrist_L[2]-J.J_Wrist_R[2]);
        const _cuffChest = _fwL < -0.02 && _fwR < -0.02 &&
          J.J_Wrist_L[1] < ch[1] - 0.15 && J.J_Wrist_R[1] < ch[1] - 0.15 &&
          ((_lw0L < 0.02 && _lw0R > -0.02) || (_wristDist < 0.25 && Math.abs(_lw0L) < 0.15 && Math.abs(_lw0R) < 0.15));
        if (_cuffChest && !GRAPPLE_STATES.test(f.state || '')) S.handcuffChestOutside++;
        /* Behind-body limbs / float / joint limits (owner 2026-12-18):
           elbow or wrist behind chest plane, knee behind hip plane;
           both ankles >20cm up while idle/walk = float; elbow/knee angle
           >175deg hyperextended or <8deg folded shut. */
        /* Elbow threshold -0.28 (deep fold): elbows naturally sit ~-0.23
           behind the chest plane in a guard stance (measured out5:
           stumble/idle median elbow -0.23 with wrists forward); the
           owner defect is wrist behind / elbow folded deep behind. */
        const _limbBehind = fc(J.J_Elbow_L) < -0.28 || fc(J.J_Elbow_R) < -0.28 || _behindW;
        if (_limbBehind) S.limbBehind++;
        /* Float = both TOES >12cm up in idle/walk (ankle height varies by
           body proportions: BANNON ankle rest 0.19 vs VIPER 0.11 measured;
           toe is the mat-contact point). Fallback to ankles >0.28. */
        const _float = (f.state === 'idle' || (f.state === 'walk' && !(f.clip && f.clip.kind === 'loco'))) &&
          ((J.J_Toe_L && J.J_Toe_R) ? (J.J_Toe_L[1] > 0.12 && J.J_Toe_R[1] > 0.12)
                                    : (J.J_Foot_L && J.J_Foot_R && J.J_Foot_L[1] > 0.28 && J.J_Foot_R[1] > 0.28));
        if (_float) S.floatFrames++;
        const ang = (a, b, c) => { if (!a || !b || !c) return 90;
          const v1 = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], v2 = [c[0]-b[0], c[1]-b[1], c[2]-b[2]];
          const d = (v1[0]*v2[0]+v1[1]*v2[1]+v1[2]*v2[2]) / ((Math.hypot(...v1)||1) * (Math.hypot(...v2)||1));
          return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI; };
        const angs = [ang(J.J_Shoulder_L, J.J_Elbow_L, J.J_Wrist_L), ang(J.J_Shoulder_R, J.J_Elbow_R, J.J_Wrist_R),
                      ang(J.J_Leg_L, J.J_Knee_L, J.J_Foot_L), ang(J.J_Leg_R, J.J_Knee_R, J.J_Foot_R)];
        const _jlim = angs.some(x => x > 175 || x < 8);
        if (_jlim) S.jointLimitFrames++;
        /* ARM GATE v2 (pelvis plane: hunched chest hid hands at butt).
           Forward from the shoulder line signed by facing; origin = hips,
           which hunch cannot move. f.cause = authored-contact tag for
           THIS frame (grapple contact, rope, env), not a state exemption. */
        const hips = J.J_Hips || ch;
        const fp = q => (q[0] - hips[0]) * fx + (q[2] - hips[2]) * fz;
        const _upright = !GRAPPLE_STATES.test(f.state || '') && !f.cause;
        const _idleLike = /^(idle|block|guard)$/.test(f.state || '');
        const _wpL = fp(J.J_Wrist_L), _wpR = fp(J.J_Wrist_R);
        S.wristPelvisFwdMin = Math.min(S.wristPelvisFwdMin, _wpL, _wpR);
        /* GATE-CLEAR 2026-12-19: pelvis cuff = owner defect (centre/deep),
           aligned with limbGuard + chest-centre definition. Raw both-behind-
           pelvis counted normal run arm-swing (wrists wide lat +-0.12..0.22,
           elbows forward, shallow -0.045..-0.157) as handcuff 11f. Broken
           idle calibration (lat -0.02/+0.03 centre) still caught; deep pair
           (<-0.16 both) and both-elbows-behind (<-0.10) still caught. */
        const _cuffCentre = (_lw0L < 0.02 && _lw0R > -0.02) ||
          (_wristDist < 0.25 && Math.abs(_lw0L) < 0.15 && Math.abs(_lw0R) < 0.15);
        const _cuffDeep = _wpL < -0.16 && _wpR < -0.16;
        const _cuffElbow = J.J_Elbow_L && J.J_Elbow_R && fp(J.J_Elbow_L) < -0.10 && fp(J.J_Elbow_R) < -0.10;
        const _cuff = _wpL < C.wristBehindPair && _wpR < C.wristBehindPair &&
          J.J_Wrist_L[1] < ch[1] - 0.15 && J.J_Wrist_R[1] < ch[1] - 0.15 &&
          (_cuffCentre || _cuffDeep || _cuffElbow);
        if (_cuff) { S.handcuff++; S.handcuffByState[f.state] = (S.handcuffByState[f.state] || 0) + 1;
          if (!GRAPPLE_STATES.test(f.state || '')) S.handcuffOutside++; }
        flagRun('handcuff-pair-pelvis', _upright && _cuff, C.sustainS, r.frame,
          `state=${f.state} wristPelvisFwd L=${_wpL.toFixed(2)} R=${_wpR.toFixed(2)}`);
        flagRun('hand-behind-torso', _idleLike && !f.cause &&
          (_wpL < C.wristBehindSingle || _wpR < C.wristBehindSingle), C.sustainS, r.frame,
          `state=${f.state} wristPelvisFwd L=${_wpL.toFixed(2)} R=${_wpR.toFixed(2)}`);
        flagRun('elbow-behind-torso', _idleLike && !f.cause && J.J_Elbow_L && J.J_Elbow_R &&
          (fp(J.J_Elbow_L) < C.elbowBehindPelvis || fp(J.J_Elbow_R) < C.elbowBehindPelvis),
          C.sustainS, r.frame, `state=${f.state}`);
        const _lwL = lc(J.J_Wrist_L), _lwR = lc(J.J_Wrist_R);
        flagRun('arm-cross-touch', _upright && (_lwL < -C.crossPastCentre || _lwR > C.crossPastCentre) &&
          J.J_Elbow_L && J.J_Elbow_R &&
          segDist(J.J_Elbow_L, J.J_Wrist_L, J.J_Elbow_R, J.J_Wrist_R) < C.forearmTouch,
          0.15, r.frame, `state=${f.state} wristLat L=${_lwL.toFixed(2)} R=${_lwR.toFixed(2)}`);
        flagRun('hands-clasped-low', (f.state === 'idle' || f.state === 'walk') && !f.cause &&
          Math.abs(_lwL) < 0.08 && Math.abs(_lwR) < 0.08 &&
          J.J_Wrist_L[1] < hips[1] - 0.05 && J.J_Wrist_R[1] < hips[1] - 0.05,
          C.sustainS, r.frame, `state=${f.state}`);
        flagRun('elbow-fold', _upright && (angs[0] < C.elbowFoldMin || angs[1] < C.elbowFoldMin ||
          angs[0] > C.elbowFoldMax || angs[1] > C.elbowFoldMax), C.sustainS, r.frame,
          `state=${f.state} elbowAng=${angs[0].toFixed(0)}/${angs[1].toFixed(0)}`);
        flagRun('knee-hyperext', _upright && (angs[2] > C.kneeHyperext || angs[3] > C.kneeHyperext),
          C.sustainS, r.frame, `state=${f.state} kneeAng=${angs[2].toFixed(0)}/${angs[3].toFixed(0)}`);
        if (J.J_Leg_L && J.J_Leg_R) {
          const sp = [ch[0]-hips[0], ch[1]-hips[1], ch[2]-hips[2]];
          const spl = Math.hypot(...sp) || 1; const u = sp.map(x => x / spl);
          const perp = v => { const d = v[0]*u[0]+v[1]*u[1]+v[2]*u[2];
            const p = [v[0]-d*u[0], v[1]-d*u[1], v[2]-d*u[2]];
            const l = Math.hypot(...p) || 1; return p.map(x => x / l); };
          const _sa = perp([sl[0]-sr[0], sl[1]-sr[1], sl[2]-sr[2]]);
          const _sb = perp([J.J_Leg_L[0]-J.J_Leg_R[0], J.J_Leg_L[1]-J.J_Leg_R[1], J.J_Leg_L[2]-J.J_Leg_R[2]]);
          const _cr = [_sa[1]*_sb[2]-_sa[2]*_sb[1], _sa[2]*_sb[0]-_sa[0]*_sb[2], _sa[0]*_sb[1]-_sa[1]*_sb[0]];
          const spineTw = Math.abs(Math.atan2(_cr[0]*u[0]+_cr[1]*u[1]+_cr[2]*u[2],
            _sa[0]*_sb[0]+_sa[1]*_sb[1]+_sa[2]*_sb[2])) * 180 / Math.PI;
          S.spineTwistMaxDeg = Math.max(S.spineTwistMaxDeg || 0, +spineTw.toFixed(0));
          flagRun('spine-twist', _upright && spineTw > C.spineTwistMax, C.sustainS, r.frame,
            `state=${f.state} spineTwist=${spineTw.toFixed(0)}deg`);
        }
        flagRun('leg-random-lift', f.state === 'idle' && !f.cause && J.J_Knee_L && J.J_Knee_R &&
          (J.J_Knee_L[1] > C.kneeLiftIdleY || J.J_Knee_R[1] > C.kneeLiftIdleY), 0.15, r.frame,
          `kneeY=${J.J_Knee_L ? J.J_Knee_L[1].toFixed(2) : '?'}/${J.J_Knee_R ? J.J_Knee_R[1].toFixed(2) : '?'}`);
        // twist / candy-wrapper from joint world quaternions (any state:
        // authored grapple still may not candy-wrap)
        const Q = f.jointQuats || {};
        const twistCheck = (prox, dist, a, b, lim, kind) => {
          if (!Q[prox] || !Q[dist] || !J[a] || !J[b]) { flagRun(kind, false, C.sustainS, r.frame, ''); return; }
          const ax = [J[b][0]-J[a][0], J[b][1]-J[a][1], J[b][2]-J[a][2]];
          const al = Math.hypot(...ax) || 1;
          const bri = f.bindRelInv && f.bindRelInv[kind];
          if (!bri) { S.missingBindFrames = (S.missingBindFrames || 0) + 1; return; }
          const t = twistDeg(Q[prox], Q[dist], ax.map(x => x / al), bri);
          S.twistMaxDeg[kind] = Math.max(S.twistMaxDeg[kind] || 0, +t.toFixed(0));
          flagRun(kind, t > lim, C.sustainS, r.frame, `state=${f.state} twist=${t.toFixed(0)}deg>${lim}`);
        };
        twistCheck('J_Shoulder_L', 'J_Elbow_L', 'J_Shoulder_L', 'J_Elbow_L', C.twistUpperArm, 'candy-twist-upperarm-l');
        twistCheck('J_Shoulder_R', 'J_Elbow_R', 'J_Shoulder_R', 'J_Elbow_R', C.twistUpperArm, 'candy-twist-upperarm-r');
        twistCheck('J_Elbow_L', 'J_Wrist_L', 'J_Elbow_L', 'J_Wrist_L', C.twistForearm, 'candy-twist-forearm-l');
        twistCheck('J_Elbow_R', 'J_Wrist_R', 'J_Elbow_R', 'J_Wrist_R', C.twistForearm, 'candy-twist-forearm-r');
        twistCheck('J_Leg_L', 'J_Knee_L', 'J_Leg_L', 'J_Knee_L', C.twistThigh, 'candy-twist-thigh-l');
        twistCheck('J_Leg_R', 'J_Knee_R', 'J_Leg_R', 'J_Knee_R', C.twistThigh, 'candy-twist-thigh-r');
        if (f.twistHelpers) for (const [k, v] of Object.entries(f.twistHelpers))
          flagRun('twist-helper-range', v < -0.1 || v > 1.1, C.sustainS, r.frame, `${k}=${v}`);
        if (f.ringAreas) for (const [k, v] of Object.entries(f.ringAreas))
          flagRun('candy-volume-loss', v < 0.55, C.sustainS, r.frame, `${k}=${v}`);
        // sustained replacements for the old % allowances (outside grapple)
        flagRun('limb-behind-sustained', _upright && _limbBehind, 0.35, r.frame, `state=${f.state}`);
        flagRun('joint-limit-sustained', _upright && _jlim, C.sustainS, r.frame, `state=${f.state}`);
        flagRun('float-sustained', _float, C.sustainS, r.frame, `state=${f.state}`);
        flagRun('limb-cross-sustained', _upright && _cross, 0.15, r.frame, `state=${f.state}`);
        /* Layer-stack (owner 22:08): each layer emits wrist before/after;
           the gate names the layer that moves a wrist behind the pelvis
           plane. Base-clean + layer-dirty = FAIL, layer named. */
        if (Array.isArray(f.layers)) for (const L of f.layers) {
          if (!L.before || !L.after) continue;
          for (const w of ['J_Wrist_L', 'J_Wrist_R']) {
            if (!L.before[w] || !L.after[w]) continue;
            const b = fp(L.before[w]), a = fp(L.after[w]);
            const bad = b >= C.wristBehindSingle && a < C.wristBehindSingle && _upright;
            if (bad) S.layerIntroduced[L.name] = (S.layerIntroduced[L.name] || 0) + 1;
            flagRun('layer-introduced-behind:' + L.name, bad, 0.1, r.frame,
              `layer ${L.name} moved ${w} ${b.toFixed(2)}->${a.toFixed(2)} behind pelvis state=${f.state}`);
          }
        }
        /* Per-state + outside-grapple split (owner 2026-12-18): grapple
           source poses may legitimately cross/behind during lift/carry;
           idle/walk/attack/react may not. Outside counts are gated. */
        const _ls = S.limbByState[f.state] = S.limbByState[f.state] ||
          { frames: 0, armCrossDeep: 0, limbBehind: 0, floatFrames: 0, jointLimitFrames: 0 };
        _ls.frames++; if (_cross) _ls.armCrossDeep++; if (_limbBehind) _ls.limbBehind++;
        if (_float) _ls.floatFrames++; if (_jlim) _ls.jointLimitFrames++;
        // CONVERGENCE strike-feet/wrist (Top Rope anatomy_guard port):
        if (r.phase === 'punch' || f.state === 'attack') {
          if (J.J_Toe_L && J.J_Toe_R && J.J_Toe_L[1] > C.strikeFloatToeY && J.J_Toe_R[1] > C.strikeFloatToeY) S.strikeFloatFrames++;
          if (_cross) S.strikeWristCross++;
        }
        if (!/^(grab|grabbed|deliver|falling|down|pinnedDown|pinCover|getup)$/.test(f.state || '')) {
          S.outsideGrapple.frames++;
          if (_cross) S.outsideGrapple.armCrossDeep++;
          if (_limbBehind) S.outsideGrapple.limbBehind++;
          if (_float) S.outsideGrapple.floatFrames++;
          if (_jlim) S.outsideGrapple.jointLimitFrames++;
        }
      }
      // CONVERGENCE facing-vs-opponent (Top Rope facing gate port):
      // Fighter.facing = atan2(-dz,dx) (game convention, src line ~13700).
      if (fi === 0 && r.f[1] && ['punch','grapple','lift'].includes(r.phase) && f.facing != null) {
        const o = r.f[1], want = Math.atan2(-(o.z - f.z), o.x - f.x);
        const err = Math.abs(wrapA(f.facing - want)) * 180 / Math.PI;
        if (err > S.facingOppErrMaxDeg) S.facingOppErrMaxDeg = +err.toFixed(1);
        if (err > C.facingOppFailDeg) S.facingOppBadFrames++;
      }
      const p = i > 0 ? rows[i - 1].f[fi] : null;
      const dt = (r.gameTimeS != null && rows[i - 1] && rows[i - 1].gameTimeS != null)
        ? Math.max(1e-4, r.gameTimeS - rows[i - 1].gameTimeS) : (1 / 30);
      // NaN / below floor / stretch (single-frame checks)
      if (f.joints) for (const [j, pos] of Object.entries(f.joints)) {
        if (!pos.every(Number.isFinite)) { fail('nan-joint', r.frame, who, j); continue; }
        const floor = C.floorY + (f.zoneY || 0);
        if (!MARKER_JOINTS.test(j) && pos[1] < floor - C.belowFloorTol) {
          belowRun[j] = (belowRun[j] || 0) + 1;
          S.belowFloor[j] = Math.min(S.belowFloor[j] ?? 0, +(pos[1] - floor).toFixed(3));
          if (belowRun[j] === C.belowFloorFailFrames)
            fail('below-floor', r.frame, who, `${j} y=${pos[1].toFixed(3)} floor=${floor.toFixed(3)} state=${f.state} sustained ${belowRun[j]}f`);
        } else belowRun[j] = 0;
      }
      if (f.joints) SEGMENTS.forEach(([a, b], si) => {
        if (!f.joints[a] || !f.joints[b] || !(segRest[si] > 0.05)) return;
        const ratio = dist3(f.joints[a], f.joints[b]) / segRest[si];
        const dev = Math.abs(ratio - 1);
        const key = `${a}->${b}`;
        if (dev > (S.stretchMax[key] || 0)) S.stretchMax[key] = +dev.toFixed(3);
        if (dev > C.stretchFail) { stretchRun[si]++;
          if (stretchRun[si] === C.stretchFailFrames)
            fail('bone-stretch', r.frame, who, `${key} ratio=${ratio.toFixed(3)} sustained ${stretchRun[si]}f`);
        } else { if (dev > C.stretchWarn && stretchRun[si] === 0) warn('bone-stretch', r.frame, who, `${key} ratio=${ratio.toFixed(3)}`); stretchRun[si] = 0; }
      });
      if (!p) continue;
      // root jump (fighter placement) + model container jump
      const rootStep = Math.hypot(f.x - p.x, f.z - p.z);
      S.maxRootStep = Math.max(S.maxRootStep, rootStep);
      if (rootStep > C.rootJumpFail * dtScale) fail('root-jump', r.frame, who, `${rootStep.toFixed(3)}m in one frame (${p.x.toFixed(2)},${p.z.toFixed(2)})->(${f.x.toFixed(2)},${f.z.toFixed(2)}) state=${f.state}`);
      else if (rootStep > C.rootJumpWarn * dtScale) warn('root-jump', r.frame, who, `${rootStep.toFixed(3)}m/frame state=${f.state}`);
      if (f.model && p.model) {
        const ms = Math.hypot(f.model[0] - p.model[0], f.model[2] - p.model[2]);
        if (ms > C.modelJumpFail * dtScale) fail('model-jump', r.frame, who, `${ms.toFixed(3)}m/frame`);
      }
      // joint discontinuity
      if (f.joints && p.joints) for (const j of Object.keys(f.joints)) {
        if (!p.joints[j] || MARKER_JOINTS.test(j)) continue;
        const d = dist3(f.joints[j], p.joints[j]);
        if (d > S.maxJointStep) { S.maxJointStep = d; S.maxJoint = j; }
        const lim = (CORE_JOINTS.test(j) ? C.coreJointFail : C.jointFail) * dtScale;
        if (d > lim) fail('joint-discontinuity', r.frame, who, `${j} ${d.toFixed(3)}m/frame (${(d / dt).toFixed(1)}m/s) state=${f.state} phase=${r.phase}`);
        else if (d > C.jointWarn * dtScale && CORE_JOINTS.test(j)) warn('joint-discontinuity', r.frame, who, `${j} ${d.toFixed(3)}m/frame`);
      }
      // facing snap (model yaw is what the eye sees; f.facing is engine intent)
      if (f.modelYaw != null && p.modelYaw != null) {
        const dy = Math.abs(wrapA(f.modelYaw - p.modelYaw));
        S.maxFacingStep = Math.max(S.maxFacingStep, dy);
        if (dy > C.facingSnapFail * dtScale) fail('facing-snap', r.frame, who, `modelYaw ${(dy * 180 / Math.PI).toFixed(1)}deg/frame state=${f.state}`);
        else if (dy > C.facingSnapWarn * dtScale) warn('facing-snap', r.frame, who, `modelYaw ${(dy * 180 / Math.PI).toFixed(1)}deg/frame`);
      }
      // state restart: same state, its clock went backwards (re-entered
      // without leaving). A real re-entry passes through another state or an
      // input marker row; a silent same-state clock reset is a restart.
      if (f.state === p.state && f.stateTime != null && p.stateTime != null &&
          f.stateTime < p.stateTime - 0.02 && !r.input &&
          !/^(ropelean|ropegrab)$/.test(f.state) && // rope lean auto-springs at 0.7s; held input re-leans between samples (legal re-entry)
          f.stage === p.stage && f.attackKey === p.attackKey && !(f.hp != null && p.hp != null && f.hp < p.hp)) { // hp drop = hit re-entry, legal
        S.stateRestarts++;
        fail('state-restart', r.frame, who, `${f.state} stateTime ${p.stateTime.toFixed(3)}->${f.stateTime.toFixed(3)}`);
      }
      // clip phase + blend weights (ANIMFIX cur/prev slots)
      const slot = (a, b, label) => {
        if (!a) return;
        if (a.w < -C.weightRangeEps || a.w > 1 + C.weightRangeEps)
          fail('blend-weight', r.frame, who, `${label} w=${a.w} out of [0,1]`);
        if (!b || b.hash !== a.hash || b.kind !== a.kind) return;
        if (a.act != null && b.act != null && a.act !== b.act) return; // different clip instance (next punch, same pool hash): not a phase jump of one clip
        const dw = Math.abs(a.w - b.w);
        if (dw > C.weightDeltaFail * dtScale) { S.weightPops++;
          fail('blend-weight', r.frame, who, `${label} ${a.kind}:${a.hash} w ${b.w.toFixed(2)}->${a.w.toFixed(2)} in one frame`); }
        if (a.lock) return; // progress-locked (getup/action): phase is driven
        const adv = a.t - b.t;
        const winEnd = a.win ? a.win[1] : a.dur, winStart = a.win ? a.win[0] : 0;
        // legal wrap only if the new phase is where the loop arithmetic puts
        // it (a restart to window start mid-window must not hide as a wrap)
        const span = winEnd - winStart;
        const predicted = span > 0 ? winStart + (((b.t + (a.rate || 1) * dt - winStart) % span) + span) % span : a.t; // signed: backpedal loco runs rate<0
        const wrapped = a.loop && ((b.t > winEnd - 0.25) || (b.t < winStart + 0.25)) && Math.abs(a.t - predicted) < 0.09; // forward or backpedal (rate<0) wrap
        if (!wrapped && (a.rate || 1) >= 0 && adv < -C.phaseRestartTol) { S.clipRestarts++;
          fail('clip-phase-restart', r.frame, who, `${label} ${a.kind}:${a.hash} t ${b.t.toFixed(3)}->${a.t.toFixed(3)} (no loop wrap)`); }
        else if (!wrapped && Math.abs(adv - (a.rate || 1) * dt) > C.phaseJumpTol && !a.out && Math.abs(adv) > C.phaseJumpTol) {
          fail('clip-phase-jump', r.frame, who, `${label} ${a.kind}:${a.hash} t +${adv.toFixed(3)}s in ${dt.toFixed(3)}s at rate ${a.rate}`); }
      };
      slot(f.clip, p.clip, 'cur'); slot(f.prevClip, p.prevClip, 'prev');
      // outgoing clip dropped while still carrying weight and incoming not full
      if (p.prevClip && !f.prevClip && p.prevClip.w > C.prevDropWeight &&
          !(f.clip && f.clip.w >= 0.999) && !(p.clip && p.clip.hash === p.prevClip.hash)) {
        // legal only if it became cur (same hash promoted) — checked above
        fail('blend-weight', r.frame, who, `prev ${p.prevClip.kind}:${p.prevClip.hash} dropped at w=${p.prevClip.w.toFixed(2)} while cur w=${f.clip ? f.clip.w.toFixed(2) : 'none'}`);
      }
      // foot slide while planted: only standing states plant feet; a down/
      // pinned/getup/falling/grabbed body's feet drag by design and are not
      // slide (measured 2026-12-18: VIPER pinned 300f gave median 4.0 m/s)
      // GATE2 planted definition: 'grab' removed — grapple footwork is
      // authored stepping/shuffle (measured 7m/s at foot y<0.09 during
      // lift/carry), not a planted foot sliding. Standing/loco/attack
      // states still measured; self-test adversarial case covers walk.
      const PLANTED_STATES = ['idle','walk','run','running','block','guard','attack'];
      if (PLANTED_STATES.includes(f.state) && f.joints && p.joints) for (const foot of ['J_Foot_L', 'J_Foot_R']) {
        const a = p.joints[foot], b = f.joints[foot]; if (!a || !b) continue;
        const floor = C.floorY + (f.zoneY || 0);
        const vy = Math.abs(b[1] - a[1]) / dt;
        if (b[1] < floor + C.plantedY && a[1] < floor + C.plantedY && vy < C.plantedVy) {
          const _sp = Math.hypot(b[0] - a[0], b[2] - a[2]) / dt;
          S.plantedSlide.push(_sp);
          (S._plantedByState = S._plantedByState || {})[f.state] = (S._plantedByState[f.state] || []).concat(_sp); // GATE4 diagnostic only
        }
      }
    }
    S.plantedSlideMedian = +median(S.plantedSlide).toFixed(3);
    S.plantedSlideP90 = +pct(S.plantedSlide, 0.9).toFixed(3);
    S.plantedFrames = S.plantedSlide.length;
    delete S.plantedSlide;
    if (S._plantedByState) { S.plantedByState = {}; for (const k in S._plantedByState) { const arr = S._plantedByState[k];
      S.plantedByState[k] = { n: arr.length, p90: +pct(arr, 0.9).toFixed(3), max: +Math.max(...arr).toFixed(3) }; }
      delete S._plantedByState; } // GATE4 diagnostic only, thresholds untouched
    S.maxRootStep = +S.maxRootStep.toFixed(3); S.maxJointStep = +S.maxJointStep.toFixed(3);
    S.maxFacingStepDeg = +(S.maxFacingStep * 180 / Math.PI).toFixed(1); delete S.maxFacingStep;
    /* Outside-grapple counts stay as STATS; the FAILS are the sustained
       runs above (handcuff-pair-pelvis, limb-behind-sustained, ...), so
       8% of a route can no longer be handcuffed and still PASS. */
    if (S.handcuffOutside > 10) fail('handcuff-outside-grapple', -1, who,
      `both wrists cuffed behind back ${S.handcuffOutside}f outside grapple (byState ${JSON.stringify(S.handcuffByState)})`);
    S.wristFwdMin = +S.wristFwdMin.toFixed(3); S.wristLatAbsMin = +S.wristLatAbsMin.toFixed(3);
    if (S.handcuffChestOutside > 2) fail('handcuff-chest-outside-grapple', -1, who,
      `both wrists cuffed behind chest centre ${S.handcuffChestOutside}f outside grapple`);
    // fail-closed telemetry (gate blind = FAIL, never skip)
    if (S.missingJointFrames > rows.length * 0.01)
      fail('telemetry-missing-joints', -1, who,
        `${S.missingJointFrames}/${rows.length}f missing wrist/hips/chest — gate blind, fail-closed`);
    if (S.missingQuatFrames > rows.length * 0.01)
      fail('telemetry-missing-quats', -1, who,
        `${S.missingQuatFrames}/${rows.length}f missing jointQuats — twist gate blind, fail-closed`);
    if ((S.missingBindFrames || 0) > rows.length * 0.01)
      fail('telemetry-missing-bind', -1, who,
        `${S.missingBindFrames}/${rows.length}f missing bindRelInv — twist gate blind, fail-closed`);
    // ghost reactions + uncaused attacks (cause ledger, audit A): a react
    // entry needs opponent strike/grapple in range, a contact/env cause
    // tag, or an hp drop in the prior ghostWindowS. State alone is not a
    // cause (REACT_STATES bound clips on state alone = ghost reactions).
    for (let i = 1; i < rows.length; i++) {
      const f = rows[i].f[fi], p = rows[i - 1].f[fi]; if (!f || !p) continue;
      const t0 = rows[i].gameTimeS != null ? rows[i].gameTimeS : i / 30;
      const caused = winS => rows.some((r, j) => {
        const rt = r.gameTimeS != null ? r.gameTimeS : j / 30;
        if (rt < t0 - winS || rt > t0) return false;
        const me = r.f[fi], o = r.f[1 - fi];
        if (me && me.cause) return true;
        if (me && p.hp != null && me.hp != null && me.hp < p.hp) return true;
        if (me && (me.grappling || me.stage > 0)) return true;
        if (o && (/^(attack|grab|grabbed|deliver|pinCover)$/.test(o.state || '') || o.grappling)) {
          const d = Math.hypot((o.x || 0) - (f.x || 0), (o.z || 0) - (f.z || 0));
          if (d < 1.8) return true;
        }
        return false;
      });
      if (REACT_STATES.test(f.state || '') && !REACT_STATES.test(p.state || '') &&
          !/^(climb|ropelean|ropegrab|dive|grab|grabbed|deliver)$/.test(p.state || '') &&
          !caused(C.ghostWindowS)) {
        S.ghostReactions++;
        const opp = rows[i].f[1 - fi];
        fail('ghost-reaction', rows[i].frame, who,
          `${p.state}->${f.state} no opponent strike/grapple/contact/hp cause in prior ${C.ghostWindowS}s oppState=${opp && opp.state}`);
      }
      if (f.state === 'attack' && p.state !== 'attack') {
        const inputNear = rows.some((r, j) => {
          const rt = r.gameTimeS != null ? r.gameTimeS : j / 30;
          return rt >= t0 - 0.25 && rt <= t0 && (r.input || (r.f[fi] && r.f[fi].aiDecision));
        });
        if (!inputNear) { S.uncausedAttacks++;
          fail('uncaused-attack', rows[i].frame, who, 'attack entry with no input/AI-decision event in prior 0.25s'); }
      }
    }
    // loco band flicker: walk/jog/run/strafe hash churn with short dwell
    // reads as random legs. Legit band changes dwell; flicker does not.
    {
      let lastHash = null, lastChangeT = null;
      for (let i = 0; i < rows.length; i++) {
        const f = rows[i].f[fi]; if (!f || !f.clip || f.clip.kind !== 'loco') continue;
        const t = rows[i].gameTimeS != null ? rows[i].gameTimeS : i / 30;
        if (lastHash && f.clip.hash !== lastHash) {
          S.locoHashChanges++;
          if (lastChangeT != null && t - lastChangeT < C.locoFlickerDwellS) S.locoFlicker++;
          lastChangeT = t;
        } else if (!lastHash) lastChangeT = t;
        lastHash = f.clip.hash;
      }
      if (S.locoFlicker > C.locoFlickerMax)
        fail('loco-band-flicker', -1, who,
          `${S.locoFlicker} loco band changes with dwell <${C.locoFlickerDwellS}s (${S.locoHashChanges} changes total)`);
      // arm60 union: >8 loco clip changes inside any 1s window = flicker
      { let lh = null; const times = []; let reported = false;
        for (let i = 0; i < rows.length; i++) { const f = rows[i].f[fi];
          if (!f || !f.clip || f.clip.kind !== 'loco' || !/^(walk|run|running|strafe)$/.test(f.state || '')) continue;
          const tNow = rows[i].gameTimeS != null ? rows[i].gameTimeS : i * dtMed;
          if (lh && f.clip.hash !== lh) { times.push(tNow);
            while (times.length && times[0] < tNow - 1) times.shift();
            if (times.length > 8 && !reported) { reported = true;
              fail('loco-band-flicker-window', rows[i].frame, who, `${times.length} loco clip changes in 1s state=${f.state}`); } }
          lh = f.clip.hash; } }
    }
    if (S.strikeFloatFrames * dtMed > C.strikeFloatFailFrames / 30)
      fail('strike-feet-float', -1, who, `both toes >${C.strikeFloatToeY}m for ${S.strikeFloatFrames}f during strike (no planted foot)`);
    if (S.facingOppBadFrames * dtMed > C.facingOppFailFrames / 30)
      fail('facing-away-opponent', -1, who, `facing >${C.facingOppFailDeg}deg off opponent ${S.facingOppBadFrames}f in strike/grapple (max ${S.facingOppErrMaxDeg}deg)`);
    if (S.plantedFrames >= 30) {
      if (S.plantedSlideMedian > C.slideFailMedian || S.plantedSlideP90 > C.slideFailP90)
        fail('foot-slide', -1, who, `planted median ${S.plantedSlideMedian}m/s p90 ${S.plantedSlideP90}m/s over ${S.plantedFrames}f`);
      else if (S.plantedSlideMedian > C.slideWarnMedian)
        warn('foot-slide', -1, who, `planted median ${S.plantedSlideMedian}m/s p90 ${S.plantedSlideP90}m/s`);
    }
    stats.fighters.push(S);
  }
  // collapse identical consecutive fails (same kind+who within 5 frames)
  const collapse = list => { const out = []; for (const e of list) {
    const last = out[out.length - 1];
    if (last && last.kind === e.kind && last.who === e.who && e.frame >= 0 && e.frame - last.frame <= 5) { last.count = (last.count || 1) + 1; last.lastFrame = e.frame; }
    else out.push({ ...e }); } return out; };
  const F = collapse(fails), W = collapse(warns);
  return { pass: F.length === 0, fails: F, warns: W, stats,
    failCount: fails.length, warnCount: warns.length };
}

// ---- adversarial self-test -------------------------------------------------
function synth(mutate) {
  const rows = [];
  for (let i = 0; i < 120; i++) {
    const t = i / 30, x = -1.5 + Math.min(1.2, t * 0.5);
    const joints = {
      J_Hips: [x, 0.97, 0], J_Spine1: [x, 1.12, 0], J_Spine2: [x, 1.27, 0],
      J_Chest: [x, 1.42, 0], J_Neck: [x, 1.55, 0], J_Head: [x, 1.70, 0],
      J_Shoulder_L: [x, 1.50, 0.22], J_Elbow_L: [x + 0.05, 1.22, 0.26], J_Wrist_L: [x + 0.25, 1.05, 0.20],
      J_Shoulder_R: [x, 1.50, -0.22], J_Elbow_R: [x + 0.05, 1.22, -0.26], J_Wrist_R: [x + 0.25, 1.05, -0.20],
      J_Leg_L: [x, 0.92, 0.11], J_Knee_L: [x + 0.04, 0.50, 0.12], J_Foot_L: [x - 0.1, 0.04, 0.13],
      J_Leg_R: [x, 0.92, -0.11], J_Knee_R: [x + 0.04, 0.50, -0.12], J_Foot_R: [x + 0.15, 0.04, -0.13],
    };
    const jointQuats = {};
    for (const j in joints) jointQuats[j] = [0, 0, 0, 1];
    rows.push({ frame: i, phase: 'walk', gameTimeS: t, harnessWrites: [],
      input: i === 0 ? 'd' : null,
      f: [{ name: 'BANNON', state: 'walk', stateTime: t, x, z: 0, zoneY: 0,
        hp: 10000, facing: 0, grappling: false, stage: 0,
        model: [x, 0, 0], modelYaw: 0, joints, jointQuats,
        bindRelInv: Object.fromEntries(['candy-twist-upperarm-l','candy-twist-upperarm-r',
          'candy-twist-forearm-l','candy-twist-forearm-r','candy-twist-thigh-l','candy-twist-thigh-r']
          .map(k => [k, [0, 0, 0, 1]])),
        clip: { hash: 'WALK', kind: 'loco', t: 1.62 + (t % 1.0), w: 1, rate: 1, dur: 2.62, win: [1.62, 2.62], loop: true },
        prevClip: null }] });
  }
  if (mutate) mutate(rows);
  return rows;
}
// Real engine convention (2026-12-19): facing=0 => forward +x,
// left shoulder at -z, right at +z. The old synth declared facing=PI/2
// for a +x-facing body, so the self-test passed while real clean guard
// telemetry false-failed as handcuffed. These cases pin the real frame.
function synthReal(mutate) {
  return synth(rows => {
    for (const r of rows) { const f = r.f[0]; f.facing = 0; f.modelYaw = 0;
      for (const j in f.joints) f.joints[j][2] = -f.joints[j][2]; }
    if (mutate) mutate(rows);
  });
}
function selfTest() {
  const cases = [
    ['clean run passes', synth(), true, null],
    ['real-convention clean guard passes (facing=0, left shoulder -z)', synthReal(r => {
      for (let i = 0; i < 120; i++) r[i].f[0].state = 'idle'; }), true, null],
    ['real-convention planted handcuff caught', synthReal(r => {
      for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'idle';
        f.joints.J_Wrist_L = [f.x - 0.16, 0.95, -0.10]; f.joints.J_Wrist_R = [f.x - 0.16, 0.95, 0.10];
        f.joints.J_Elbow_L = [f.x - 0.10, 1.15, -0.24]; f.joints.J_Elbow_R = [f.x - 0.10, 1.15, 0.24]; } }),
      false, 'handcuff-pair-pelvis'],
    ['root reset caught', synth(r => { for (let i = 60; i < 120; i++) { r[i].f[0].x = -1.5; r[i].f[0].model[0] = -1.5;
      for (const j in r[i].f[0].joints) r[i].f[0].joints[j][0] -= 1.2; } }), false, 'root-jump'],
    ['joint reset caught', synth(r => { r[60].f[0].joints.J_Head[1] += 0.8; }), false, 'joint-discontinuity'],
    ['clip phase restart caught', synth(r => { for (let i = 60; i < 120; i++) r[i].f[0].clip.t -= 0.5; }), false, 'clip-phase-restart'],
    ['state restart caught', synth(r => { for (let i = 60; i < 120; i++) r[i].f[0].stateTime -= 1.5; }), false, 'state-restart'],
    ['blend weight pop caught', synth(r => { r[60].f[0].clip.w = 0.1; }), false, 'blend-weight'],
    ['prev drop caught', synth(r => { for (let i = 0; i < 60; i++) { r[i].f[0].prevClip = { hash: 'IDLE', kind: 'idle', t: i / 30, w: 0.5, rate: 1, dur: 3, loop: true }; r[i].f[0].clip.w = 0.5; }
      for (let i = 60; i < 120; i++) r[i].f[0].clip.w = 0.55; }), false, 'blend-weight'],
    ['facing snap caught', synth(r => { for (let i = 60; i < 120; i++) r[i].f[0].modelYaw += 1.2; }), false, 'facing-snap'],
    ['bone stretch caught', synth(r => { for (let i = 60; i < 70; i++) r[i].f[0].joints.J_Wrist_L[0] += 0.12; }), false, 'bone-stretch'],
    ['below floor caught', synth(r => { for (let i = 60; i < 70; i++) r[i].f[0].joints.J_Foot_L[1] = -0.12; }), false, 'below-floor'],
    ['harness write caught', synth(r => { r[10].harnessWrites = ['fighters[0].x=-1.5']; }), false, 'harness-reset'],
    ['foot slide caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].joints.J_Foot_L[0] = -1.5 + i * 0.03; r[i].f[0].joints.J_Foot_R[0] = -1.5 + i * 0.03; } }), false, 'foot-slide'],
    // GATE2: grapple footwork (grab stepping/shuffle) is not planted slide;
    // the walk case above must still catch real planted slide.
    ['grab stepping not planted slide', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'grab';
      const st = 0.15 * Math.sin(i * 0.9);
      f.joints.J_Foot_L[0] = f.x - 0.1 + st; f.joints.J_Foot_R[0] = f.x + 0.15 - st;
      f.joints.J_Knee_L[0] = f.x + 0.04 + st * 0.5; f.joints.J_Knee_R[0] = f.x + 0.04 - st * 0.5; } }), true, null],
    ['arm X outside grapple caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].joints.J_Wrist_L[2] = -0.20; r[i].f[0].joints.J_Wrist_R[2] = 0.20; } }), false, 'arm-cross-touch'],
    ['limb behind outside grapple caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].joints.J_Wrist_L[0] -= 0.6; r[i].f[0].joints.J_Elbow_L[0] -= 0.4; } }), false, 'limb-behind-sustained'],
    ['float idle caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].state = 'idle'; r[i].f[0].joints.J_Foot_L[1] = 0.35; r[i].f[0].joints.J_Foot_R[1] = 0.35; } }), false, 'float-sustained'],
    ['strike feet float caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].phase = 'punch'; r[i].f[0].state = 'attack';
      r[i].f[0].joints.J_Toe_L = [r[i].f[0].x, 0.30, 0.13]; r[i].f[0].joints.J_Toe_R = [r[i].f[0].x, 0.30, -0.13]; } }), false, 'strike-feet-float'],
    ['facing away caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].phase = 'punch'; r[i].f[0].facing = Math.PI;
      r[i].f.push({ name: 'VIPER', state: 'idle', stateTime: i / 30, x: r[i].f[0].x + 1, z: 0, zoneY: 0, facing: Math.PI, joints: {} }); } }), false, 'facing-away-opponent'],
    ['loop wrap is legal', synth(r => { for (let i = 0; i < 120; i++) r[i].f[0].clip.t = 1.62 + ((i / 30) % 1.0); }), true, null],
    // ---- v2 adversarial (owner 22:07 defects; old gate PASSed these) ----
    ['handcuff pair idle caught (old gate PASS)', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'idle';
      f.joints.J_Wrist_L = [f.x - 0.16, 0.95, 0.10]; f.joints.J_Wrist_R = [f.x - 0.16, 0.95, -0.10];
      f.joints.J_Elbow_L = [f.x - 0.10, 1.15, 0.24]; f.joints.J_Elbow_R = [f.x - 0.10, 1.15, -0.24]; } }), false, 'handcuff-pair-pelvis'],
    ['single hand behind idle caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'idle';
      f.joints.J_Wrist_L = [f.x - 0.18, 0.95, 0.12]; } }), false, 'hand-behind-torso'],
    ['brief swing behind passes (sustain)', synth(r => { for (let i = 60; i < 62; i++) { const f = r[i].f[0];
      f.joints.J_Wrist_L = [f.x - 0.16, 0.95, 0.10]; f.joints.J_Wrist_R = [f.x - 0.16, 0.95, -0.10]; } }), true, null],
    ['hands clasped low caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'idle';
      f.joints.J_Wrist_L = [f.x + 0.18, 0.82, 0.03]; f.joints.J_Wrist_R = [f.x + 0.18, 0.82, -0.03]; } }), false, 'hands-clasped-low'],
    ['candy twist forearm caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
      const a = [f.joints.J_Wrist_L[0]-f.joints.J_Elbow_L[0], f.joints.J_Wrist_L[1]-f.joints.J_Elbow_L[1], f.joints.J_Wrist_L[2]-f.joints.J_Elbow_L[2]];
      const l = Math.hypot(...a), s = Math.sin(2.09 / 2) / l; // 120deg about forearm axis
      f.jointQuats.J_Wrist_L = [a[0]*s, a[1]*s, a[2]*s, Math.cos(2.09 / 2)]; } }), false, 'candy-twist-forearm-l'],
    ['ghost reaction caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
      r[i].f.push({ name: 'VIPER', state: 'idle', stateTime: i / 30, x: f.x + 2.5, z: 0, zoneY: 0, hp: 9000,
        facing: Math.PI, joints: Object.fromEntries(Object.entries(f.joints).map(([j,p]) => [j, [f.x + 2.5 - (p[0] - f.x), p[1], -p[2]]])), jointQuats: f.jointQuats, bindRelInv: f.bindRelInv });
      if (i >= 60) { r[i].f[1].state = 'stumble'; r[i].f[1].stateTime = (i - 60) / 30; } } }), false, 'ghost-reaction'],
    ['caused reaction passes', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
      r[i].f.push({ name: 'VIPER', state: 'idle', stateTime: i / 30, x: f.x + 0.9, z: 0, zoneY: 0, hp: i >= 60 ? 8800 : 9000,
        facing: Math.PI, joints: Object.fromEntries(Object.entries(f.joints).map(([j,p]) => [j, [f.x + 0.9 - (p[0] - f.x), p[1], -p[2]]])), jointQuats: f.jointQuats, bindRelInv: f.bindRelInv });
      if (i >= 55 && i < 60) { f.state = 'attack'; f.stateTime = (i - 55) / 30; }
      if (i === 54) r[i].input = 'j';
      if (i >= 60) { r[i].f[1].state = 'stumble'; r[i].f[1].stateTime = (i - 60) / 30; } } }), true, null],
    ['layer introduces behind caught+named', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
      f.layers = [{ name: 'grip', before: { J_Wrist_L: [f.x + 0.25, 1.05, 0.20] },
        after: { J_Wrist_L: [f.x - 0.20, 1.05, 0.20] } }]; } }), false, 'layer-introduced-behind:grip'],
    ['missing wrist telemetry fail-closed', synth(r => { for (let i = 0; i < 120; i++) delete r[i].f[0].joints.J_Wrist_L; }), false, 'telemetry-missing-joints'],
    ['missing quats fail-closed', synth(r => { for (let i = 0; i < 120; i++) r[i].f[0].jointQuats = {}; }), false, 'telemetry-missing-quats'],
    ['leg random lift idle caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0]; f.state = 'idle';
      f.joints.J_Knee_L[1] = 0.95; } }), false, 'leg-random-lift'],
    ['loco band flicker caught', synth(r => { for (let i = 0; i < 120; i++)
      r[i].f[0].clip.hash = (Math.floor(i / 3) % 2) ? 'WALK' : 'JOG'; }), false, 'loco-band-flicker'],
    ['uncaused attack caught', synth(r => { for (let i = 60; i < 120; i++) { r[i].f[0].state = 'attack';
      r[i].f[0].stateTime = (i - 60) / 30; } }), false, 'uncaused-attack'],
    // ---- arm60 union cases ----
    ['handcuff chest-centre caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
        const x = f.joints.J_Chest[0]; f.state = 'idle';
        f.joints.J_Wrist_L = [x - 0.10, 1.02, -0.03]; f.joints.J_Wrist_R = [x - 0.12, 1.02, 0.03];
        f.joints.J_Elbow_L = [x - 0.08, 1.20, 0.24]; f.joints.J_Elbow_R = [x - 0.08, 1.20, -0.24]; } }), false, 'handcuff-chest-outside-grapple'],
    ['guard wrists forward pass', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
        const x = f.joints.J_Chest[0];
        f.joints.J_Wrist_L = [x + 0.11, 1.06, 0.29]; f.joints.J_Wrist_R = [x + 0.13, 1.06, -0.25]; } }), true, null],
    ['waist X cross-touch caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
        const x = f.joints.J_Chest[0]; f.state = 'idle';
        f.joints.J_Elbow_L = [x + 0.05, 1.15, 0.26]; f.joints.J_Wrist_L = [x + 0.10, 1.00, -0.10];
        f.joints.J_Elbow_R = [x + 0.05, 1.15, -0.26]; f.joints.J_Wrist_R = [x + 0.10, 1.02, 0.10]; } }), false, 'arm-cross-touch'],
    ['candy twist upperarm caught', synth(r => { for (let i = 0; i < 120; i++) { const f = r[i].f[0];
        const a = f.joints.J_Shoulder_L, bb = f.joints.J_Elbow_L;
        const ax = [bb[0]-a[0], bb[1]-a[1], bb[2]-a[2]]; const al = Math.hypot(...ax);
        const s120 = Math.sin(60 * Math.PI / 180), c120 = Math.cos(60 * Math.PI / 180);
        f.jointQuats.J_Elbow_L = [ax[0]/al*s120, ax[1]/al*s120, ax[2]/al*s120, c120]; } }), false, 'candy-twist-upperarm-l'],
  ];
  let bad = 0;
  for (const [name, rows, wantPass, kind] of cases) {
    const res = analyze(rows);
    const ok = res.pass === wantPass && (!kind || res.fails.some(e => e.kind === kind));
    console.log(`${ok ? 'OK  ' : 'BAD '} ${name}: pass=${res.pass}` +
      (res.fails.length ? ' fails=' + res.fails.map(e => `${e.kind}@${e.frame}`).join(',') : ''));
    if (!ok) bad++;
  }
  console.log(bad ? `SELF-TEST FAIL (${bad})` : 'SELF-TEST PASS');
  return bad ? 1 : 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest());
  const file = args.find(a => !a.startsWith('--'));
  if (!file) { console.error('usage: self_audit_gate.cjs <telemetry.json> [--strict] | --self-test'); process.exit(2); }
  let data; try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { console.error('cannot read telemetry:', e.message); process.exit(2); }
  const rows = Array.isArray(data) ? data : data.rows;
  const res = analyze(rows);
  console.log(JSON.stringify(res, null, 1));
  const strict = args.includes('--strict');
  console.log(`SELF-AUDIT GATE: ${res.pass && (!strict || !res.warns.length) ? 'PASS' : 'FAIL'} ` +
    `(${res.failCount} fail events, ${res.warnCount} warn events, ${res.stats.frames} frames)`);
  process.exit(res.pass && (!strict || !res.warns.length) ? 0 : 1);
}
module.exports = { analyze, DEFAULTS };
