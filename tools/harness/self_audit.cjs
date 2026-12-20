// Self-audit gate for arena_run_proof frames.json (30fps fixed-step).
// Checks: joint discontinuity, clip phase restart, blend weight jump,
// root jump, planted-foot slide, facing snap, arena tint step.
// Usage: node self_audit.cjs <frames.json> [out.json]
const fs = require('fs');
const rows = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const DT = 1 / 30;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const out = { frames: rows.length, fighters: [], tint: {}, worst: [] };
function worst(kind, frame, phase, value, detail) {
  out.worst.push({ kind, frame, phase, value: +value.toFixed(4), detail });
}
for (let fi = 0; fi < 2; fi++) {
  const S = { name: rows[0].f[fi].name, maxJointJump: 0, maxJointJumpAt: null,
    jointJumpsOver15cm: 0, phaseRestarts: [], blendJumps: 0, maxBlendJump: 0,
    maxRootJump: 0, rootJumpsOver12cm: 0, maxFacingSnapDeg: 0, facingSnapsOver25: 0,
    footSlide: { plantedFrames: 0, slideFramesOver0_5ms: 0, maxPlantedSpeed: 0, meanPlantedSpeed: 0 },
    clipKinds: {}, maxGroundSpeed: 0, runClipFrames: 0, jogClipFrames: 0, walkClipFrames: 0 };
  let slideSum = 0;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].f[fi], b = rows[i].f[fi], ph = rows[i].phase;
    // root jump (fighter x/z)
    const rj = Math.hypot(b.x - a.x, b.z - a.z);
    S.maxGroundSpeed = Math.max(S.maxGroundSpeed, rj / DT);
    if (rj > S.maxRootJump) S.maxRootJump = rj;
    if (rj > 0.12) { S.rootJumpsOver12cm++; worst('rootJump', i, ph, rj, S.name); }
    // facing snap (model yaw)
    if (a.modelYaw != null && b.modelYaw != null) {
      const dy = Math.abs(wrap(b.modelYaw - a.modelYaw)) * 180 / Math.PI;
      if (dy > S.maxFacingSnapDeg) S.maxFacingSnapDeg = dy;
      if (dy > 25) { S.facingSnapsOver25++; worst('facingSnapDeg', i, ph, dy, S.name); }
    }
    // joints
    for (const jn in b.joints) {
      const ja = a.joints[jn], jb = b.joints[jn];
      if (!ja || !jb) continue;
      const d = dist3(ja, jb);
      if (d > S.maxJointJump) { S.maxJointJump = d; S.maxJointJumpAt = { frame: i, phase: ph, joint: jn }; }
      if (d > 0.15) { S.jointJumpsOver15cm++; worst('jointJump:' + jn, i, ph, d, S.name); }
    }
    // planted foot slide: foot low (<0.14m) both frames, horizontal speed
    for (const fn of ['J_Foot_L', 'J_Foot_R']) {
      const ja = a.joints[fn], jb = b.joints[fn];
      if (!ja || !jb) continue;
      if (ja[1] < 0.14 && jb[1] < 0.14 && b.clip && b.clip.kind === 'loco') {
        const v = Math.hypot(jb[0] - ja[0], jb[2] - ja[2]) / DT;
        S.footSlide.plantedFrames++; slideSum += v;
        if (v > S.footSlide.maxPlantedSpeed) S.footSlide.maxPlantedSpeed = v;
        if (v > 0.5) S.footSlide.slideFramesOver0_5ms++;
      }
    }
    // clip phase restart: same hash+kind, t goes backwards beyond loop wrap
    const ca = a.clip, cb = b.clip;
    if (cb) {
      S.clipKinds[cb.kind + ':' + cb.hash.slice(0, 8)] = (S.clipKinds[cb.kind + ':' + cb.hash.slice(0, 8)] || 0) + 1;
      if (cb.hash.startsWith('5650EBD5')) S.runClipFrames++;
      if (cb.hash.startsWith('5650ECD5')) S.jogClipFrames++;
      if (cb.hash.startsWith('9DCFBEA9')) S.walkClipFrames++;
    }
    if (ca && cb && ca.hash === cb.hash && ca.kind === cb.kind) {
      const span = cb.win ? cb.win[1] - cb.win[0] : cb.dur;
      let dtClip = cb.t - ca.t;
      if (dtClip < -span / 2) dtClip += span; // loop wrap
      const expect = DT * cb.rate;
      if (Math.abs(dtClip - expect) > 0.045 && Math.abs(cb.rate) > 0.01) {
        S.phaseRestarts.push({ frame: i, phase: ph, hash: cb.hash.slice(0, 8), dtClip: +dtClip.toFixed(4), expect: +expect.toFixed(4) });
        worst('phaseRestart', i, ph, Math.abs(dtClip - expect), S.name + ' ' + cb.hash.slice(0, 8));
      }
      const bw = Math.abs(cb.w - ca.w);
      if (bw > S.maxBlendJump) S.maxBlendJump = bw;
      if (bw > 0.25) { S.blendJumps++; worst('blendJump', i, ph, bw, S.name); }
    }
  }
  if (S.footSlide.plantedFrames) S.footSlide.meanPlantedSpeed = +(slideSum / S.footSlide.plantedFrames).toFixed(3);
  S.maxJointJump = +S.maxJointJump.toFixed(4); S.maxRootJump = +S.maxRootJump.toFixed(4);
  S.maxFacingSnapDeg = +S.maxFacingSnapDeg.toFixed(1); S.maxGroundSpeed = +S.maxGroundSpeed.toFixed(2);
  S.footSlide.maxPlantedSpeed = +S.footSlide.maxPlantedSpeed.toFixed(2);
  out.fighters.push(S);
}
// tint: ambient hex/intensity changes + arena mean colour step
let ambChanges = [], maxArenaStep = 0, maxArenaStepAt = null, maxMeanStep = 0;
for (let i = 1; i < rows.length; i++) {
  const a = rows[i - 1], b = rows[i];
  if (a.amb && b.amb && (a.amb.hex !== b.amb.hex || Math.abs(a.amb.i - b.amb.i) > 0.02))
    ambChanges.push({ frame: i, phase: b.phase, from: a.amb, to: b.amb, preset: b.preset });
  if (a.arenaMean && b.arenaMean) {
    const d = dist3(a.arenaMean, b.arenaMean);
    if (d > maxArenaStep) { maxArenaStep = d; maxArenaStepAt = { frame: i, phase: b.phase, from: a.arenaMean, to: b.arenaMean }; }
  }
  if (a.mean && b.mean) maxMeanStep = Math.max(maxMeanStep, dist3(a.mean, b.mean));
}
out.tint = { ambChanges: ambChanges.slice(0, 40), ambChangeCount: ambChanges.length,
  maxArenaMeanStep: +maxArenaStep.toFixed(1), maxArenaStepAt, maxMeanStep: +maxMeanStep.toFixed(1),
  presets: [...new Set(rows.map(r => r.preset))],
  perfTiers: [...new Set(rows.map(r => r.perfTier))], gfxTiers: [...new Set(rows.map(r => r.gfxTier))] };
out.worst.sort((x, y) => y.value - x.value);
out.worst = out.worst.slice(0, 30);
// gate verdicts (named, not hidden)
const f0 = out.fighters[0];
out.gate = {
  jointReset: f0.jointJumpsOver15cm === 0 ? 'PASS' : 'FAIL(' + f0.jointJumpsOver15cm + ' jumps>15cm, max ' + f0.maxJointJump + 'm)',
  phaseRestart: f0.phaseRestarts.length === 0 ? 'PASS' : 'FAIL(' + f0.phaseRestarts.length + ')',
  blend: f0.blendJumps === 0 ? 'PASS' : 'FAIL(' + f0.blendJumps + ')',
  rootJump: f0.rootJumpsOver12cm === 0 ? 'PASS' : 'FAIL(' + f0.rootJumpsOver12cm + ', max ' + f0.maxRootJump + 'm)',
  facingSnap: f0.facingSnapsOver25 === 0 ? 'PASS' : 'FAIL(' + f0.facingSnapsOver25 + ', max ' + f0.maxFacingSnapDeg + 'deg)',
  footSlide: (f0.footSlide.meanPlantedSpeed < 0.35 && f0.footSlide.slideFramesOver0_5ms < f0.footSlide.plantedFrames * 0.25)
    ? 'PASS' : 'FAIL(mean ' + f0.footSlide.meanPlantedSpeed + 'm/s, ' + f0.footSlide.slideFramesOver0_5ms + '/' + f0.footSlide.plantedFrames + ' planted >0.5m/s)',
  tintStep: (out.tint.ambChangeCount === 0 && out.tint.maxArenaMeanStep < 18) ? 'PASS'
    : 'FAIL(ambChanges ' + out.tint.ambChangeCount + ', maxArenaMeanStep ' + out.tint.maxArenaMeanStep + ')',
  runClip: f0.runClipFrames > 30 ? 'PASS(' + f0.runClipFrames + 'f)' : 'FAIL(run clip ' + f0.runClipFrames + 'f, jog ' + f0.jogClipFrames + 'f, maxGround ' + f0.maxGroundSpeed + 'm/s)'
};
console.log(JSON.stringify(out, null, 1));
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
