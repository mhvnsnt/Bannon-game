'use strict';
/* SOURCE-EXACT GATE — M-Endorphin quality gate pulled into Bannon
   (owner Dec 18 17:30/17:35/17:39 CST: everything M-Endorphin that
   fixes/corrects animations comes over and stacks onto Bannon models;
   Bannon characters NOT into M-Endorphin; procedural models/ring do not
   come over).

   Port of M-Endorphin quality_gate.py (Dec 17) + evidence-gate revisions
   (Dec 18 more-perfect triage) + Bannon handcuff/behind-back arm check +
   full-animation branch completeness. A move is proof-shown / wired as
   clean ONLY if it passes every FAIL check; failing moves are listed with
   the reason, never shipped hoping nobody notices (owner Dec 17 18:07).

   Guide format (both repos): { name, frames: [{ t, a: {joint:[x,y,z]},
   d: {...}|absent }] }, 15 joints, metres, y up.

   Usage:
     node tools/endorphin/source_exact_gate.cjs            # gate Bannon guides
     node tools/endorphin/source_exact_gate.cjs --self-test
     node tools/endorphin/source_exact_gate.cjs --json out.json
   Exit 0 = ran (guide fails are data), 1 = self-test failure / load error. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JOINTS = ['pelvis', 'chest', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR',
  'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR'];
const SEGS = [['pelvis', 'chest'], ['chest', 'head'], ['shL', 'shR'], ['shL', 'elL'],
  ['elL', 'haL'], ['shR', 'elR'], ['elR', 'haR'], ['hipL', 'kneeL'], ['kneeL', 'footL'],
  ['hipR', 'kneeR'], ['kneeR', 'footR'], ['hipL', 'hipR']];
/* Rendered capsule radii, human proportion (M-Endorphin Dec 17 fix). */
const RAD = { 'pelvis|chest': .155, 'chest|head': .075, 'shL|shR': .09, 'shL|elL': .065,
  'elL|haL': .052, 'shR|elR': .065, 'elR|haR': .052, 'hipL|kneeL': .105,
  'kneeL|footL': .08, 'hipR|kneeR': .105, 'kneeR|footR': .08, 'hipL|hipR': .11 };

/* FAIL thresholds. Evidence-gate revisions (Dec 18 triage, source decides):
   joint_speed fail >32 (20-28 m/s single-spike hand/foot = source strike
   snap, WARN); below_floor fail = pelvis < -0.15 or any joint < -0.30
   (mild limb dip = source, WARN); pelvis penetration fail = sep <0.10
   sustained >=12f or sep0 <0.05 (brief grapple-close = WARN). The strict
   Dec 17 numbers stay as WARN so nothing is silently loosened. */
const GATE = {
  boneStretchRatio: 1.35,       // any bone >1.35x or <0.65x median
  belowFloorJointM: -0.30,      // evidence fail; warn below -0.10
  belowFloorPelvisM: -0.15,
  facingSnapDegPerFrame: 55,
  jointSpeedMps: 32,            // evidence fail; warn above 20
  rootSpeedMps: 9,
  bodyPenetrationM: 0.24,       // capsule overlap; warn above 0.16
  pelvisSepSustainedM: 0.10, pelvisSepSustainedFrames: 12, pelvisSep0M: 0.05,
  endJointVelMps: 3.0,         // unsettled end = incomplete branch
  contactMinM: 0.35,            // paired: never connects
  guideDtS: 0.034,              // >1/30s = legacy 15 Hz, WARN (re-extract owed)
  handcuffBehindM: 0.25,       // wrist behind chest plane, sustained outside grapple-hold frames
  handcuffCrossM: 0.12,        // both wrists crossed past chest centre
  handcuffFrames: 8            // sustained, not one authored frame
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const ln = a => Math.hypot(a[0], a[1], a[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function closest(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  if (a <= 1e-9 && e <= 1e-9) { s = 0; t = 0; }
  else if (a <= 1e-9) { s = 0; t = Math.max(0, Math.min(1, f / e)); }
  else {
    const c = dot(d1, r);
    if (e <= 1e-9) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
    else {
      const b = dot(d1, d2), dn = a * e - b * b;
      s = dn > 1e-9 ? Math.max(0, Math.min(1, (b * f - c * e) / dn)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
      else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
    }
  }
  return ln(sub([p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s],
                [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t]));
}
function angleDeg(a, b) {
  const d = dot(a, b) / (ln(a) * ln(b) + 1e-9);
  return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI;
}
/* Chest frame: forward = shoulder-line x pelvis->chest, left = shL-shR. */
function chestFrame(p) {
  const side = sub(p.shL, p.shR), up = sub(p.chest, p.pelvis);
  const fwd = [side[1] * up[2] - side[2] * up[1], side[2] * up[0] - side[0] * up[2],
               side[0] * up[1] - side[1] * up[0]];
  const fl = ln(fwd), sl = ln(side);
  if (fl < 1e-6 || sl < 1e-6) return null;
  return { fwd: fwd.map(v => v / fl), left: side.map(v => v / sl) };
}

function checkGuide(g) {
  const fr = (g && g.frames) || [];
  const fails = [], warns = [];
  if (fr.length < 2) return { pass: false, fails: ['empty-guide'], warns, metrics: {} };
  const dt = fr[1].t - fr[0].t;
  const paired = !!(fr[0].a && fr[0].d);
  const ref = {};
  for (const who of ['a', 'd']) {
    if (!fr[0][who]) continue;
    for (const [a, b] of SEGS) {
      const ls = fr.filter(f => f[who]).map(f => ln(sub(f[who][a], f[who][b]))).sort((x, y) => x - y);
      ref[who + a + b] = ls[ls.length >> 1];
    }
  }
  const m = { bone: 0, floor: 0, pelvisFloor: 0, snap: 0, speed: 0, root: 0, pen: 0,
              contactMin: 9, pelvisSepMin: 9, pelvisSep0: null, sepSustained: 0,
              handcuff: { a: 0, d: 0 }, crossX: { a: 0, d: 0 } };
  const prevFace = {}, prevPos = {};
  let sepRun = 0;
  for (let i = 0; i < fr.length; i++) {
    const f = fr[i];
    for (const who of ['a', 'd']) {
      const p = f[who]; if (!p) continue;
      for (const [a, b] of SEGS) {
        const L = ln(sub(p[a], p[b])), r = ref[who + a + b];
        if (r > 0.05) m.bone = Math.max(m.bone, L / r, L / r < 1 ? r / Math.max(L, 1e-6) : 0);
      }
      m.floor = Math.min(m.floor, ...JOINTS.map(j => p[j][1]));
      m.pelvisFloor = Math.min(m.pelvisFloor, p.pelvis[1]);
      const cf = chestFrame(p);
      if (cf) {
        if (prevFace[who]) m.snap = Math.max(m.snap, angleDeg(cf.fwd, prevFace[who]));
        prevFace[who] = cf.fwd;
        /* Handcuff / behind-back (owner Dec 18: arms folding behind back,
           X across chest). Source holds can author a wrist behind for a
           few frames; sustained both-wrist-behind or deep X is the defect.
           Counted, failed only when sustained (GATE.handcuffFrames). */
        const relL = sub(p.haL, p.chest), relR = sub(p.haR, p.chest);
        const behindL = dot(relL, cf.fwd) < -GATE.handcuffBehindM;
        const behindR = dot(relR, cf.fwd) < -GATE.handcuffBehindM;
        if (behindL && behindR) m.handcuff[who]++;
        if (dot(relL, cf.left) < -GATE.handcuffCrossM && dot(relR, cf.left) > GATE.handcuffCrossM) m.crossX[who]++;
      }
      if (prevPos[who] && dt > 0) {
        for (const j of JOINTS) m.speed = Math.max(m.speed, ln(sub(p[j], prevPos[who][j])) / dt);
        m.root = Math.max(m.root, ln(sub(p.pelvis, prevPos[who].pelvis)) / dt);
      }
      prevPos[who] = {}; for (const j of JOINTS) prevPos[who][j] = p[j].slice();
    }
    if (f.a && f.d) {
      const sep = ln(sub(f.a.pelvis, f.d.pelvis));
      if (m.pelvisSep0 == null) m.pelvisSep0 = sep;
      m.pelvisSepMin = Math.min(m.pelvisSepMin, sep);
      sepRun = sep < GATE.pelvisSepSustainedM ? sepRun + 1 : 0;
      m.sepSustained = Math.max(m.sepSustained, sepRun);
      for (const [a, b] of SEGS) for (const [c, d] of SEGS) {
        const dist = closest(f.a[a], f.a[b], f.d[c], f.d[d]);
        m.contactMin = Math.min(m.contactMin, dist);
        m.pen = Math.max(m.pen, RAD[a + '|' + b] + RAD[c + '|' + d] - dist);
      }
    }
  }
  const last = fr[fr.length - 1], prev = fr[fr.length - 2];
  const endVel = dt > 0 ? Math.max(...['a', 'd'].filter(w => last[w])
    .flatMap(w => JOINTS.map(j => ln(sub(last[w][j], prev[w][j])) / dt))) : 0;
  /* Full-animation branch completeness (owner Dec 17: full animation as in
     move list / move creator / moveset-editor preview — setup, move, sell,
     end pose). End must be settled; end pelvis state is reported so a
     setup-only / mid-fall branch is visible, not silently shipped. */
  const endState = w => !last[w] ? null : (last[w].pelvis[1] < 0.45 ? 'down' : last[w].pelvis[1] < 0.75 ? 'low' : 'up');
  if (m.bone > GATE.boneStretchRatio) fails.push(`bone-stretch ${m.bone.toFixed(2)}x`);
  if (m.floor < GATE.belowFloorJointM || m.pelvisFloor < GATE.belowFloorPelvisM)
    fails.push(`below-floor joint ${m.floor.toFixed(2)}m pelvis ${m.pelvisFloor.toFixed(2)}m`);
  else if (m.floor < -0.10) warns.push(`floor-dip ${m.floor.toFixed(2)}m (source limb dip, eye-check)`);
  if (m.snap > GATE.facingSnapDegPerFrame) fails.push(`facing-snap ${m.snap.toFixed(0)}deg`);
  if (m.speed > GATE.jointSpeedMps) fails.push(`joint-speed ${m.speed.toFixed(1)}m/s`);
  else if (m.speed > 20) warns.push(`strike-snap ${m.speed.toFixed(1)}m/s (source-true at 60Hz, eye-check)`);
  if (m.root > GATE.rootSpeedMps) fails.push(`root-jump ${m.root.toFixed(1)}m/s`);
  if (m.pen > GATE.bodyPenetrationM) fails.push(`body-penetration ${m.pen.toFixed(2)}m`);
  else if (m.pen > 0.16) warns.push(`penetration ${m.pen.toFixed(2)}m`);
  if (paired && (m.sepSustained >= GATE.pelvisSepSustainedFrames || (m.pelvisSep0 != null && m.pelvisSep0 < GATE.pelvisSep0M)))
    fails.push(`pelvis-penetration sepMin ${m.pelvisSepMin.toFixed(2)}m sustained ${m.sepSustained}f sep0 ${(m.pelvisSep0 || 0).toFixed(2)}m`);
  if (endVel > GATE.endJointVelMps) fails.push(`end-unsettled ${endVel.toFixed(1)}m/s (incomplete branch)`);
  if (paired && m.contactMin > GATE.contactMinM) fails.push(`no-contact min ${m.contactMin.toFixed(2)}m`);
  for (const who of ['a', 'd']) {
    if (m.handcuff[who] >= GATE.handcuffFrames) fails.push(`handcuff-behind-back ${who} ${m.handcuff[who]}f`);
    if (m.crossX[who] >= GATE.handcuffFrames) fails.push(`arm-X-cross ${who} ${m.crossX[who]}f`);
  }
  if (dt > GATE.guideDtS) warns.push(`legacy-guide-rate dt=${dt.toFixed(3)}s (new guides >=30Hz; re-extract owed)`);
  const r3 = v => Math.round(v * 1000) / 1000;
  return { pass: !fails.length, fails, warns, paired,
    metrics: { bone: r3(m.bone), floor: r3(m.floor), pelvisFloor: r3(m.pelvisFloor),
      snap: Math.round(m.snap * 10) / 10, speed: Math.round(m.speed * 10) / 10,
      root: Math.round(m.root * 10) / 10, pen: r3(m.pen), endVel: Math.round(endVel * 100) / 100,
      contactMin: paired ? r3(m.contactMin) : null,
      pelvisSepMin: paired ? r3(m.pelvisSepMin) : null,
      pelvisSep0: paired ? r3(m.pelvisSep0) : null, dt: Math.round(dt * 10000) / 10000,
      frames: fr.length, endState: { a: endState('a'), d: endState('d') },
      handcuff: m.handcuff, crossX: m.crossX } };
}

/* Exact-pairing classification (file data only, no guessed toggling):
   J_Opponent present -> defender at attacker J_Opponent frame-0 pos+yaw,
   rigid whole trajectory. Else per-frame _root yaw about origin applied
   to both bodies. No exact data -> not-exact, quarantined, never shown
   as paired proof. Mode strings are the registry's own (file-given). */
function pairingClass(mode, paired) {
  if (!paired) return 'single';
  if (!mode) return 'not-exact';
  if (/j_opponent_frame0/.test(mode)) return 'exact-j-opponent-frame0';
  if (/per_frame_rootfix|own_root|shared_space/.test(mode)) return 'exact-per-frame-root-yaw';
  return 'not-exact';
}

function loadBannonGuides(root) {
  const dir = path.join(root, 'assets/moves/2k26/endorphin-guides');
  const out = {};
  for (const [file, global] of [['guides_spear.js', 'GUIDES'], ['guides_wave1.js', 'GUIDES_WAVE1'], ['guides_rope.js', 'ROPE_GUIDES']]) {
    const sandbox = { window: {} }; sandbox.globalThis = sandbox;
    vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), sandbox, { filename: file });
    for (const [k, v] of Object.entries(sandbox.window[global] || {})) out[file + ':' + k] = v;
  }
  return out;
}

function selfTest() {
  const base = { pelvis: [0, .95, 0], chest: [0, 1.3, 0], head: [0, 1.62, 0],
    shL: [0, 1.42, -.2], elL: [.05, 1.15, -.28], haL: [.25, 1.1, -.15],
    shR: [0, 1.42, .2], elR: [.05, 1.15, .28], haR: [.25, 1.1, .15],
    hipL: [0, .9, -.1], kneeL: [.05, .5, -.12], footL: [0, .05, -.12],
    hipR: [0, .9, .1], kneeR: [.05, .5, .12], footR: [0, .05, .12] };
  const shift = (p, dx, dy) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [v[0] + dx, v[1] + dy, v[2]]]));
  const mk = (mut, n) => ({ name: 'synth', frames: Array.from({ length: n || 30 }, (_, i) => {
    const a = JSON.parse(JSON.stringify(base)), d = shift(base, .55, 0);
    if (mut) mut(a, d, i); return { t: i / 60, a, d }; }) });
  const cases = [
    ['clean pair passes', mk(null), true, null],
    ['bone stretch caught', mk((a, d, i) => { if (i > 5) a.haL = [1.4, 1.1, -.15]; }), false, 'bone-stretch'],
    ['below floor caught', mk((a, d, i) => { if (i > 5) { a.pelvis[1] = -.4; } }), false, 'below-floor'],
    ['root jump caught', mk((a, d, i) => { if (i === 15) a.pelvis[0] += .5; }), false, 'root-jump'],
    ['no contact caught', mk((a, d) => { for (const k in d) d[k][0] += 3; }), false, 'no-contact'],
    ['end unsettled caught', mk((a, d, i) => { if (i === 29) a.haR = [.9, 1.6, .15]; }), false, 'end-unsettled'],
    ['handcuff behind-back caught', mk(a => { a.haL = [-.45, 1.0, -.1]; a.haR = [-.45, 1.0, .1]; }), false, 'handcuff-behind-back'],
    ['arm X cross caught', mk(a => { a.haL = [.3, 1.2, .35]; a.haR = [.3, 1.2, -.35]; }), false, 'arm-X-cross'],
    ['pelvis penetration sustained caught', mk((a, d) => { for (const k in d) d[k][0] -= .53; }), false, 'pelvis-penetration'],
    ['legacy 15Hz warned not failed', (() => { const g = mk(null); g.frames.forEach((f, i) => f.t = i / 15); return g; })(), true, null]
  ];
  let bad = 0;
  for (const [name, g, wantPass, wantFail] of cases) {
    const r = checkGuide(g);
    const ok = r.pass === wantPass && (!wantFail || r.fails.some(f => f.startsWith(wantFail)));
    console.log((ok ? 'ok   ' : 'FAIL ') + name + ' -> pass=' + r.pass + ' fails=' + JSON.stringify(r.fails));
    if (!ok) bad++;
  }
  const pc = [['defender_at_attacker_j_opponent_frame0_yaw', true, 'exact-j-opponent-frame0'],
    ['as_is_own_root', true, 'exact-per-frame-root-yaw'], [null, true, 'not-exact'], ['single_actor', false, 'single']];
  for (const [mode, paired, want] of pc) {
    const got = pairingClass(mode, paired);
    console.log((got === want ? 'ok   ' : 'FAIL ') + `pairingClass(${mode},${paired})=${got}`);
    if (got !== want) bad++;
  }
  console.log(bad ? `SELF-TEST FAIL ${bad}` : 'SELF-TEST PASS');
  return bad ? 1 : 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest());
  const root = path.resolve(__dirname, '..', '..');
  const guides = loadBannonGuides(root);
  const res = {};
  for (const [k, g] of Object.entries(guides))
    res[k] = { name: g.name || null, mode: g.alignment_mode || null,
               pairing: pairingClass(g.alignment_mode, !!(g.frames && g.frames[0] && g.frames[0].d)),
               ...checkGuide(g) };
  const vals = Object.values(res);
  const pass = vals.filter(v => v.pass).length;
  const byFail = {};
  for (const v of vals) for (const f of v.fails) byFail[f.split(' ')[0]] = (byFail[f.split(' ')[0]] || 0) + 1;
  console.log(`SOURCE-EXACT GATE (Bannon endorphin-guides): ${pass}/${vals.length} pass; fails by class ${JSON.stringify(byFail)}`);
  for (const [k, v] of Object.entries(res)) if (!v.pass) console.log(' FAIL', v.name || k, v.fails.join('; '));
  const ji = args.indexOf('--json');
  if (ji >= 0) fs.writeFileSync(args[ji + 1], JSON.stringify(res, null, 1));
}
module.exports = { checkGuide, pairingClass, GATE, JOINTS, SEGS };
