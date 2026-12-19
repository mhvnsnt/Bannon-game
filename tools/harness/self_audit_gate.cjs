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

function analyze(rows, opts = {}) {
  const C = { ...DEFAULTS, ...opts };
  const fails = [], warns = [];
  const fail = (kind, frame, who, detail) => fails.push({ kind, frame, who, detail });
  const warn = (kind, frame, who, detail) => warns.push({ kind, frame, who, detail });
  if (!Array.isArray(rows) || rows.length < 10) {
    return { pass: false, fails: [{ kind: 'telemetry', frame: -1, who: '-', detail: `only ${rows ? rows.length : 0} frames` }], warns, stats: {} };
  }
  const nF = Math.max(...rows.map(r => (r.f || []).length));
  const stats = { frames: rows.length, fighters: [] };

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
      limbByState: {}, handcuff: 0, handcuffByState: {}, handcuffOutside: 0, wristFwdMin: 9, wristLatAbsMin: 9,
      strikeFloatFrames: 0, strikeWristCross: 0, facingOppErrMaxDeg: 0, facingOppBadFrames: 0,
      outsideGrapple: { frames: 0, armCrossDeep: 0, limbBehind: 0, floatFrames: 0, jointLimitFrames: 0 } };
    // segment rest lengths = median over the run (the body's own proportions)
    const segLens = SEGMENTS.map(() => []);
    for (const r of rows) { const f = r.f[fi]; if (!f || !f.joints) continue;
      SEGMENTS.forEach(([a, b], si) => { if (f.joints[a] && f.joints[b]) segLens[si].push(dist3(f.joints[a], f.joints[b])); }); }
    const segRest = segLens.map(xs => median(xs));
    const stretchRun = SEGMENTS.map(() => 0), belowRun = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], f = r.f[fi]; if (!f) continue;
      S.states[f.state] = (S.states[f.state] || 0) + 1;
      /* Arm cleanliness (owner 2026-12-18): deep X = both wrists crossed
         >0.12m past chest centre to the opposite side; behind = a wrist
         >0.25m behind the chest plane. Counted per state (grab/lockup X
         can be authored; idle/walk X is the defect). Lateral axis from
         the shoulder line, forward signed by engine facing. */
      if (f.joints && f.joints.J_Wrist_L && f.joints.J_Wrist_R && f.joints.J_Shoulder_L && f.joints.J_Shoulder_R && f.joints.J_Chest) {
        const J = f.joints, sl = J.J_Shoulder_L, sr = J.J_Shoulder_R, ch = J.J_Chest;
        let lx = sl[0] - sr[0], lz = sl[2] - sr[2]; const ln = Math.hypot(lx, lz) || 1; lx /= ln; lz /= ln;
        let fx = lz, fz = -lx;
        if (fx * Math.sin(f.facing || 0) + fz * Math.cos(f.facing || 0) < 0) { fx = -fx; fz = -fz; }
        const lc = q => (q[0] - ch[0]) * lx + (q[2] - ch[2]) * lz;
        const fc = q => (q[0] - ch[0]) * fx + (q[2] - ch[2]) * fz;
        const _cross = lc(J.J_Wrist_L) < -0.12 && lc(J.J_Wrist_R) > 0.12;
        const _behindW = fc(J.J_Wrist_L) < -0.25 || fc(J.J_Wrist_R) < -0.25;
        if (_cross) { S.armCrossDeep++; S.armCrossStates[f.state] = (S.armCrossStates[f.state] || 0) + 1; }
        if (_behindW) S.armBehind++;
        /* HANDCUFF gate (owner 2026-12-18): both wrists behind the chest
           plane, pulled to centre/crossed, below chest height = arms
           cuffed behind the back. Thresholds from offline FK of the
           source clips on the referee hierarchy: broken reskin idle
           wrist fwd -0.08/-0.13 lat -0.02/+0.03; fixed source-exact
           idle fwd +0.11/+0.13 lat +0.29/-0.25; referee bind lat +-0.73.
           fc<-0.02 + centre/crossed separates the two with margin and
           does not trip guard stance (wrists forward) or a one-arm
           hammerlock (single wrist). Grapple states counted, not failed
           (authored holds); outside grapple >2f fails. */
        const _fwL = fc(J.J_Wrist_L), _fwR = fc(J.J_Wrist_R);
        const _lwL = lc(J.J_Wrist_L), _lwR = lc(J.J_Wrist_R);
        S.wristFwdMin = Math.min(S.wristFwdMin, _fwL, _fwR);
        S.wristLatAbsMin = Math.min(S.wristLatAbsMin, Math.abs(_lwL), Math.abs(_lwR));
        const _wristDist = Math.hypot(J.J_Wrist_L[0]-J.J_Wrist_R[0], J.J_Wrist_L[1]-J.J_Wrist_R[1], J.J_Wrist_L[2]-J.J_Wrist_R[2]);
        const _cuff = _fwL < -0.02 && _fwR < -0.02 &&
          J.J_Wrist_L[1] < ch[1] - 0.15 && J.J_Wrist_R[1] < ch[1] - 0.15 &&
          ((_lwL < 0.02 && _lwR > -0.02) || (_wristDist < 0.25 && Math.abs(_lwL) < 0.15 && Math.abs(_lwR) < 0.15));
        if (_cuff) { S.handcuff++; S.handcuffByState[f.state] = (S.handcuffByState[f.state] || 0) + 1;
          if (!/^(grab|grabbed|deliver|falling|down|pinnedDown|pinCover|getup)$/.test(f.state || '')) S.handcuffOutside++; }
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
            fail('below-floor', r.frame, who, `${j} y=${pos[1].toFixed(3)} floor=${floor.toFixed(3)} sustained ${belowRun[j]}f`);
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
      if (rootStep > C.rootJumpFail) fail('root-jump', r.frame, who, `${rootStep.toFixed(3)}m in one frame (${p.x.toFixed(2)},${p.z.toFixed(2)})->(${f.x.toFixed(2)},${f.z.toFixed(2)}) state=${f.state}`);
      else if (rootStep > C.rootJumpWarn) warn('root-jump', r.frame, who, `${rootStep.toFixed(3)}m/frame state=${f.state}`);
      if (f.model && p.model) {
        const ms = Math.hypot(f.model[0] - p.model[0], f.model[2] - p.model[2]);
        if (ms > C.modelJumpFail) fail('model-jump', r.frame, who, `${ms.toFixed(3)}m/frame`);
      }
      // joint discontinuity
      if (f.joints && p.joints) for (const j of Object.keys(f.joints)) {
        if (!p.joints[j] || MARKER_JOINTS.test(j)) continue;
        const d = dist3(f.joints[j], p.joints[j]);
        if (d > S.maxJointStep) { S.maxJointStep = d; S.maxJoint = j; }
        const lim = CORE_JOINTS.test(j) ? C.coreJointFail : C.jointFail;
        if (d > lim) fail('joint-discontinuity', r.frame, who, `${j} ${d.toFixed(3)}m/frame (${(d / dt).toFixed(1)}m/s) state=${f.state} phase=${r.phase}`);
        else if (d > C.jointWarn && CORE_JOINTS.test(j)) warn('joint-discontinuity', r.frame, who, `${j} ${d.toFixed(3)}m/frame`);
      }
      // facing snap (model yaw is what the eye sees; f.facing is engine intent)
      if (f.modelYaw != null && p.modelYaw != null) {
        const dy = Math.abs(wrapA(f.modelYaw - p.modelYaw));
        S.maxFacingStep = Math.max(S.maxFacingStep, dy);
        if (dy > C.facingSnapFail) fail('facing-snap', r.frame, who, `modelYaw ${(dy * 180 / Math.PI).toFixed(1)}deg/frame state=${f.state}`);
        else if (dy > C.facingSnapWarn) warn('facing-snap', r.frame, who, `modelYaw ${(dy * 180 / Math.PI).toFixed(1)}deg/frame`);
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
        if (dw > C.weightDeltaFail) { S.weightPops++;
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
      const PLANTED_STATES = ['idle','walk','run','running','block','guard','attack','grab'];
      if (PLANTED_STATES.includes(f.state) && f.joints && p.joints) for (const foot of ['J_Foot_L', 'J_Foot_R']) {
        const a = p.joints[foot], b = f.joints[foot]; if (!a || !b) continue;
        const floor = C.floorY + (f.zoneY || 0);
        const vy = Math.abs(b[1] - a[1]) / dt;
        if (b[1] < floor + C.plantedY && a[1] < floor + C.plantedY && vy < C.plantedVy)
          S.plantedSlide.push(Math.hypot(b[0] - a[0], b[2] - a[2]) / dt);
      }
    }
    S.plantedSlideMedian = +median(S.plantedSlide).toFixed(3);
    S.plantedSlideP90 = +pct(S.plantedSlide, 0.9).toFixed(3);
    S.plantedFrames = S.plantedSlide.length;
    delete S.plantedSlide;
    S.maxRootStep = +S.maxRootStep.toFixed(3); S.maxJointStep = +S.maxJointStep.toFixed(3);
    S.maxFacingStepDeg = +(S.maxFacingStep * 180 / Math.PI).toFixed(1); delete S.maxFacingStep;
    /* Outside-grapple limb gate (owner 2026-12-18): arms X/behind, float
       and joint-limit folds outside grapple source poses are defects. */
    S.wristFwdMin = +S.wristFwdMin.toFixed(3); S.wristLatAbsMin = +S.wristLatAbsMin.toFixed(3);
    if (S.handcuffOutside > 2) fail('handcuff-outside-grapple', -1, who,
      `both wrists cuffed behind back ${S.handcuffOutside}f outside grapple (byState ${JSON.stringify(S.handcuffByState)})`);
    if (S.outsideGrapple.frames >= 30) {
      const og = S.outsideGrapple;
      if (og.armCrossDeep > 2) fail('limb-cross-outside-grapple', -1, who, `deep X ${og.armCrossDeep}f outside grapple`);
      if (og.limbBehind > Math.max(10, og.frames * 0.08)) fail('limb-behind-outside-grapple', -1, who, `limb behind ${og.limbBehind}/${og.frames}f outside grapple`);
      if (og.floatFrames > 5) fail('float-outside-grapple', -1, who, `both feet float ${og.floatFrames}f idle/walk`);
      if (og.jointLimitFrames > Math.max(10, og.frames * 0.08)) fail('joint-limit-outside-grapple', -1, who, `joint limit ${og.jointLimitFrames}/${og.frames}f outside grapple`);
    }
    if (S.strikeFloatFrames > C.strikeFloatFailFrames)
      fail('strike-feet-float', -1, who, `both toes >${C.strikeFloatToeY}m for ${S.strikeFloatFrames}f during strike (no planted foot)`);
    if (S.facingOppBadFrames > C.facingOppFailFrames)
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
    rows.push({ frame: i, phase: 'walk', gameTimeS: t, harnessWrites: [],
      f: [{ name: 'BANNON', state: 'walk', stateTime: t, x, z: 0, zoneY: 0,
        model: [x, 0, 0], modelYaw: Math.PI / 2, joints,
        clip: { hash: 'WALK', kind: 'loco', t: 1.62 + (t % 1.0), w: 1, rate: 1, dur: 2.62, win: [1.62, 2.62], loop: true },
        prevClip: null }] });
  }
  if (mutate) mutate(rows);
  return rows;
}
function selfTest() {
  const cases = [
    ['clean run passes', synth(), true, null],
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
    ['arm X outside grapple caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].joints.J_Wrist_L[2] = -0.20; r[i].f[0].joints.J_Wrist_R[2] = 0.20; } }), false, 'limb-cross-outside-grapple'],
    ['limb behind outside grapple caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].joints.J_Wrist_L[0] -= 0.6; r[i].f[0].joints.J_Elbow_L[0] -= 0.4; } }), false, 'limb-behind-outside-grapple'],
    ['float idle caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].f[0].state = 'idle'; r[i].f[0].joints.J_Foot_L[1] = 0.35; r[i].f[0].joints.J_Foot_R[1] = 0.35; } }), false, 'float-outside-grapple'],
    ['handcuff behind back caught', synth(r => { for (let i = 0; i < 120; i++) {
        const x = r[i].f[0].joints.J_Chest[0];
        r[i].f[0].joints.J_Wrist_L = [x - 0.10, 1.02, -0.03];
        r[i].f[0].joints.J_Wrist_R = [x - 0.12, 1.02, 0.03];
        r[i].f[0].joints.J_Elbow_L = [x - 0.08, 1.20, 0.24];
        r[i].f[0].joints.J_Elbow_R = [x - 0.08, 1.20, -0.24]; } }), false, 'handcuff-outside-grapple'],
    ['guard wrists forward pass', synth(r => { for (let i = 0; i < 120; i++) {
        const x = r[i].f[0].joints.J_Chest[0];
        r[i].f[0].joints.J_Wrist_L = [x + 0.11, 1.06, 0.29];
        r[i].f[0].joints.J_Wrist_R = [x + 0.13, 1.06, -0.25]; } }), true, null],
    ['strike feet float caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].phase = 'punch'; r[i].f[0].state = 'attack';
      r[i].f[0].joints.J_Toe_L = [r[i].f[0].x, 0.30, 0.13]; r[i].f[0].joints.J_Toe_R = [r[i].f[0].x, 0.30, -0.13]; } }), false, 'strike-feet-float'],
    ['facing away caught', synth(r => { for (let i = 0; i < 120; i++) { r[i].phase = 'punch'; r[i].f[0].facing = Math.PI;
      r[i].f.push({ name: 'VIPER', state: 'idle', stateTime: i / 30, x: r[i].f[0].x + 1, z: 0, zoneY: 0, facing: Math.PI, joints: {} }); } }), false, 'facing-away-opponent'],
    ['loop wrap is legal', synth(r => { for (let i = 0; i < 120; i++) r[i].f[0].clip.t = 1.62 + ((i / 30) % 1.0); }), true, null],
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
