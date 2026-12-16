#!/usr/bin/env node
/*
 * endo_guide_batch_check.cjs — automated batch check of the 85-guide
 * M-Endorphin registry (owner Dec 15 2026: MOD base, no hand-inspecting
 * moves one by one; this pipeline flags failures only).
 *
 * Loads, generically (object-keyed or array), all guides from:
 *   assets/moves/2k26/endorphin-guides/guides_spear.js  (window.GUIDES)
 *   assets/moves/2k26/endorphin-guides/guides_wave1.js  (window.GUIDES_WAVE1)
 *   assets/moves/2k26/endorphin-guides/guides_rope.js   (window.ROPE_GUIDES)
 * Guide space: x forward, y up, z right. Each guide:
 *   { name, move_id, frames: [{ t, a: {joint:[x,y,z]}, d: {...}|absent }] }
 * Names / motion ids are reported exactly as given in the files.
 *
 * Per guide it computes: load/parse ok, frame count, duration, paired
 * (defender `d` present) vs single, joint completeness for the 15 guide
 * joints on both sides, finite coords, monotonic t, segment-length sanity
 * (upper arm / forearm / thigh / shin within 0.1-0.6 m, no zero/NaN),
 * pelvis height range (flag below -0.05 m or above 3 m), attacker-defender
 * facing at frame 0 for paired guides (defender pelvis ahead of attacker
 * in +x), min attacker hand/head to defender pelvis/chest distance over
 * the clip (paired guides flag if min > 1.2 m: no contact), and max joint
 * speed (flag > 25 m/s spikes). Pass/fail per guide with reasons.
 *
 * Writes docs/ENDO_WAVE2_BATCH_CHECK.md and docs/ENDO_WAVE2_BATCH_CHECK.json
 * and prints the exact counts plus the failure list. Exit code 0 when the
 * check itself ran (guide failures are data, reported, not a crash);
 * 1 only if a registry file cannot be loaded/parsed at all.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const GUIDE_DIR = path.join(ROOT, 'assets/moves/2k26/endorphin-guides');
const REGISTRIES = [
  { file: 'guides_spear.js', global: 'GUIDES' },
  { file: 'guides_wave1.js', global: 'GUIDES_WAVE1' },
  { file: 'guides_rope.js', global: 'ROPE_GUIDES' },
];
const OUT_MD = path.join(ROOT, 'docs/ENDO_WAVE2_BATCH_CHECK.md');
const OUT_JSON = path.join(ROOT, 'docs/ENDO_WAVE2_BATCH_CHECK.json');

const JOINTS = [
  'pelvis', 'chest', 'head',
  'shL', 'elL', 'haL', 'shR', 'elR', 'haR',
  'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR',
];
const SEGMENTS = [
  ['upperArmL', 'shL', 'elL'], ['forearmL', 'elL', 'haL'],
  ['upperArmR', 'shR', 'elR'], ['forearmR', 'elR', 'haR'],
  ['thighL', 'hipL', 'kneeL'], ['shinL', 'kneeL', 'footL'],
  ['thighR', 'hipR', 'kneeR'], ['shinR', 'kneeR', 'footR'],
];
const SEG_MIN = 0.1, SEG_MAX = 0.6;          // metres
const PELVIS_Y_MIN = -0.05, PELVIS_Y_MAX = 3; // metres
const CONTACT_MAX = 1.2;                      // metres, paired only
const SPEED_MAX = 25;                         // m/s

const r4 = (n) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.round(n * 10000) / 10000);
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((c) => typeof c === 'number' && Number.isFinite(c));
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

function loadRegistry(reg) {
  const filePath = path.join(GUIDE_DIR, reg.file);
  const result = { file: `assets/moves/2k26/endorphin-guides/${reg.file}`, global: reg.global, loads_ok: false, guide_count: 0, error: null, entries: [] };
  let code;
  try {
    code = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    result.error = `read failed: ${e.message}`;
    return result;
  }
  const sandbox = { window: {} };
  sandbox.globalThis = sandbox;
  try {
    vm.runInNewContext(code, sandbox, { filename: reg.file });
  } catch (e) {
    result.error = `parse/run failed: ${e.message}`;
    return result;
  }
  const data = sandbox.window[reg.global] !== undefined ? sandbox.window[reg.global] : sandbox[reg.global];
  if (data === undefined || data === null || typeof data !== 'object') {
    result.error = `global ${reg.global} missing or not an object/array`;
    return result;
  }
  result.loads_ok = true;
  if (Array.isArray(data)) {
    result.entries = data.map((guide, i) => ({ key: String(i), guide }));
  } else {
    result.entries = Object.keys(data).map((key) => ({ key, guide: data[key] }));
  }
  result.guide_count = result.entries.length;
  return result;
}

function checkGuide(reg, key, guide) {
  const reasons = [];
  const g = {
    registry_file: `assets/moves/2k26/endorphin-guides/${reg.file}`,
    registry_global: reg.global,
    registry_key: key,
    name: guide && typeof guide.name === 'string' ? guide.name : null,
    move_id: guide && guide.move_id !== undefined ? String(guide.move_id) : null,
    loads_ok: true,
    frame_count: 0,
    t_start: null, t_end: null, duration_s: null,
    paired: false,
    joint_completeness: { attacker_complete: false, defender_complete: null, missing: [] },
    finite_coords: false,
    monotonic_t: false,
    segment_lengths_m: {},
    pelvis_height_m: { attacker: null, defender: null, overall: null },
    facing_frame0: null,
    contact: null,
    max_joint_speed: null,
    pass: false,
    reasons,
  };

  if (!guide || typeof guide !== 'object') { reasons.push('guide entry is not an object'); return g; }
  if (!g.name) reasons.push('missing file-given name');
  if (!g.move_id) reasons.push('missing move_id');
  const frames = guide.frames;
  if (!Array.isArray(frames) || frames.length === 0) { reasons.push('frames missing or empty'); return g; }
  g.frame_count = frames.length;
  if (frames.length < 2) reasons.push(`frame_count ${frames.length} < 2`);

  // Paired = defender present in any frame; a paired guide must carry `d`
  // in every frame (partial defender is a completeness failure).
  const framesWithD = frames.filter((f) => f && f.d && typeof f.d === 'object').length;
  g.paired = framesWithD > 0;
  if (g.paired && framesWithD !== frames.length) {
    reasons.push(`defender present in only ${framesWithD}/${frames.length} frames`);
  }

  // Time: finite + strictly monotonic.
  let monotonic = true, prevT = null;
  frames.forEach((f, i) => {
    const t = f ? f.t : undefined;
    if (typeof t !== 'number' || !Number.isFinite(t)) {
      monotonic = false;
      reasons.push(`frame ${i}: t missing or non-finite`);
    } else {
      if (prevT !== null && !(t > prevT)) {
        monotonic = false;
        reasons.push(`t not strictly increasing at frame ${i} (${prevT} -> ${t})`);
      }
      prevT = t;
    }
  });
  g.monotonic_t = monotonic;
  if (typeof frames[0].t === 'number' && typeof frames[frames.length - 1].t === 'number') {
    g.t_start = r4(frames[0].t);
    g.t_end = r4(frames[frames.length - 1].t);
    g.duration_s = r4(frames[frames.length - 1].t - frames[0].t);
  }

  // Joint completeness + finite coords, both sides, every frame.
  const missing = new Set();
  let nonFinite = 0, firstNonFinite = null;
  let attackerComplete = true, defenderComplete = g.paired ? true : null;
  const sides = g.paired ? ['a', 'd'] : ['a'];
  frames.forEach((f, i) => {
    for (const side of sides) {
      const body = f ? f[side] : undefined;
      if (!body || typeof body !== 'object') {
        if (side === 'a') attackerComplete = false; else defenderComplete = false;
        missing.add(`${side}:<whole body> frame ${i}`);
        continue;
      }
      for (const j of JOINTS) {
        if (!(j in body)) {
          if (side === 'a') attackerComplete = false; else defenderComplete = false;
          missing.add(`${side}.${j}`);
        } else if (!isVec3(body[j])) {
          nonFinite++;
          if (!firstNonFinite) firstNonFinite = `${side}.${j} frame ${i}: ${JSON.stringify(body[j])}`;
        }
      }
    }
  });
  g.joint_completeness = {
    attacker_complete: attackerComplete,
    defender_complete: defenderComplete,
    missing: [...missing].sort(),
  };
  if (!attackerComplete) reasons.push(`attacker joint incompleteness: ${[...missing].filter((m) => m.startsWith('a')).join(', ')}`);
  if (g.paired && !defenderComplete) reasons.push(`defender joint incompleteness: ${[...missing].filter((m) => m.startsWith('d')).join(', ')}`);
  g.finite_coords = nonFinite === 0;
  if (nonFinite > 0) reasons.push(`${nonFinite} non-finite/malformed joint coords (first: ${firstNonFinite})`);

  // Segment-length sanity, every frame, both sides.
  const segStats = {};
  for (const [segName] of SEGMENTS) segStats[segName] = { min: Infinity, max: -Infinity, violations: 0, worst: null };
  frames.forEach((f, i) => {
    for (const side of sides) {
      const body = f ? f[side] : undefined;
      if (!body) continue;
      for (const [segName, j1, j2] of SEGMENTS) {
        if (!isVec3(body[j1]) || !isVec3(body[j2])) continue; // already flagged above
        const len = dist(body[j1], body[j2]);
        const s = segStats[segName];
        if (len < s.min) s.min = len;
        if (len > s.max) s.max = len;
        if (!(len >= SEG_MIN && len <= SEG_MAX)) {
          s.violations++;
          const excess = len < SEG_MIN ? SEG_MIN - len : len - SEG_MAX;
          if (!s.worst || excess > s.worst.excess) {
            s.worst = { side, frame: i, t: typeof f.t === 'number' ? r4(f.t) : null, length_m: r4(len), excess };
          }
        }
      }
    }
  });
  for (const [segName] of SEGMENTS) {
    const s = segStats[segName];
    g.segment_lengths_m[segName] = {
      min: s.min === Infinity ? null : r4(s.min),
      max: s.max === -Infinity ? null : r4(s.max),
      violations: s.violations,
      worst: s.worst ? { side: s.worst.side, frame: s.worst.frame, t: s.worst.t, length_m: s.worst.length_m } : null,
    };
    if (s.violations > 0) {
      reasons.push(`segment ${segName} outside ${SEG_MIN}-${SEG_MAX} m in ${s.violations} frame-side(s), worst ${s.worst.length_m} m (${s.worst.side}, frame ${s.worst.frame})`);
    }
  }

  // Pelvis height range per side + overall.
  const pelvisRange = (side) => {
    let min = Infinity, max = -Infinity;
    for (const f of frames) {
      const p = f && f[side] ? f[side].pelvis : undefined;
      if (isVec3(p)) { if (p[1] < min) min = p[1]; if (p[1] > max) max = p[1]; }
    }
    return min === Infinity ? null : { min: r4(min), max: r4(max) };
  };
  g.pelvis_height_m.attacker = pelvisRange('a');
  g.pelvis_height_m.defender = g.paired ? pelvisRange('d') : null;
  const ranges = [g.pelvis_height_m.attacker, g.pelvis_height_m.defender].filter(Boolean);
  g.pelvis_height_m.overall = ranges.length
    ? { min: Math.min(...ranges.map((x) => x.min)), max: Math.max(...ranges.map((x) => x.max)) }
    : null;
  for (const [label, range] of [['attacker', g.pelvis_height_m.attacker], ['defender', g.pelvis_height_m.defender]]) {
    if (!range) continue;
    if (range.min < PELVIS_Y_MIN) reasons.push(`${label} pelvis height min ${range.min} m below ${PELVIS_Y_MIN} m`);
    if (range.max > PELVIS_Y_MAX) reasons.push(`${label} pelvis height max ${range.max} m above ${PELVIS_Y_MAX} m`);
  }

  // Facing at frame 0 (paired): defender pelvis ahead of attacker in +x.
  if (g.paired) {
    const a0 = frames[0] && frames[0].a ? frames[0].a.pelvis : undefined;
    const d0 = frames[0] && frames[0].d ? frames[0].d.pelvis : undefined;
    if (isVec3(a0) && isVec3(d0)) {
      g.facing_frame0 = {
        attacker_pelvis: a0.map(r4), defender_pelvis: d0.map(r4),
        dx_m: r4(d0[0] - a0[0]), dz_m: r4(d0[2] - a0[2]),
        defender_ahead_plus_x: d0[0] > a0[0],
      };
      if (!(d0[0] > a0[0])) {
        reasons.push(`facing frame0: defender pelvis not ahead of attacker in +x (dx=${g.facing_frame0.dx_m} m)`);
      }
    } else {
      reasons.push('facing frame0: pelvis missing/non-finite at frame 0');
    }
  }

  // Contact metric (paired): min attacker hand/head to defender pelvis/chest.
  if (g.paired) {
    let best = null;
    frames.forEach((f, i) => {
      if (!f || !f.a || !f.d) return;
      for (const aj of ['haL', 'haR', 'head']) {
        for (const dj of ['pelvis', 'chest']) {
          if (!isVec3(f.a[aj]) || !isVec3(f.d[dj])) continue;
          const d = dist(f.a[aj], f.d[dj]);
          if (!best || d < best.min_dist_m) {
            best = { min_dist_m: r4(d), frame: i, t: typeof f.t === 'number' ? r4(f.t) : null, pair: `a.${aj}->d.${dj}` };
          }
        }
      }
    });
    g.contact = best;
    if (!best) reasons.push('contact: no measurable attacker hand/head to defender pelvis/chest pair');
    else if (best.min_dist_m > CONTACT_MAX) reasons.push(`no-contact: min attacker hand/head to defender pelvis/chest ${best.min_dist_m} m > ${CONTACT_MAX} m`);
  }

  // Max joint speed over consecutive frames, both sides.
  let maxSpeed = null;
  for (let i = 1; i < frames.length; i++) {
    const f0 = frames[i - 1], f1 = frames[i];
    if (!f0 || !f1 || typeof f0.t !== 'number' || typeof f1.t !== 'number') continue;
    const dt = f1.t - f0.t;
    if (!(dt > 0)) continue; // non-monotonic t already flagged
    for (const side of sides) {
      if (!f0[side] || !f1[side]) continue;
      for (const j of JOINTS) {
        if (!isVec3(f0[side][j]) || !isVec3(f1[side][j])) continue;
        const v = dist(f0[side][j], f1[side][j]) / dt;
        if (!maxSpeed || v > maxSpeed.speed_mps) {
          maxSpeed = { speed_mps: r4(v), side, joint: j, frame: i, t: r4(f1.t) };
        }
      }
    }
  }
  g.max_joint_speed = maxSpeed;
  if (maxSpeed && maxSpeed.speed_mps > SPEED_MAX) {
    reasons.push(`joint speed spike ${maxSpeed.speed_mps} m/s > ${SPEED_MAX} m/s (${maxSpeed.side}.${maxSpeed.joint}, frame ${maxSpeed.frame})`);
  }

  g.pass = reasons.length === 0;
  return g;
}

function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/\|/g, '\\|'); }

function main() {
  const registries = REGISTRIES.map(loadRegistry);
  const guides = [];
  for (const reg of registries) {
    const meta = REGISTRIES.find((x) => x.global === reg.global);
    for (const { key, guide } of reg.entries) guides.push(checkGuide(meta, key, guide));
  }

  const passed = guides.filter((g) => g.pass);
  const failed = guides.filter((g) => !g.pass);
  const paired = guides.filter((g) => g.paired);
  const single = guides.filter((g) => !g.paired);
  const summary = {
    checked: guides.length,
    passed: passed.length,
    failed: failed.length,
    paired: paired.length,
    single: single.length,
    paired_passed: paired.filter((g) => g.pass).length,
    paired_failed: paired.filter((g) => !g.pass).length,
    single_passed: single.filter((g) => g.pass).length,
    single_failed: single.filter((g) => !g.pass).length,
    per_registry: registries.map((reg) => {
      const mine = guides.filter((g) => g.registry_global === reg.global);
      return {
        file: reg.file, global: reg.global, loads_ok: reg.loads_ok, error: reg.error,
        checked: mine.length,
        passed: mine.filter((g) => g.pass).length,
        failed: mine.filter((g) => !g.pass).length,
        paired: mine.filter((g) => g.paired).length,
        single: mine.filter((g) => !g.paired).length,
      };
    }),
  };

  const report = {
    generated_at: new Date().toISOString(),
    script: 'scripts/endo_guide_batch_check.cjs',
    guide_space: 'x forward, y up, z right (metres, seconds)',
    joints: JOINTS,
    thresholds: {
      segment_length_m: [SEG_MIN, SEG_MAX],
      pelvis_height_m: [PELVIS_Y_MIN, PELVIS_Y_MAX],
      contact_max_m_paired: CONTACT_MAX,
      max_joint_speed_mps: SPEED_MAX,
      facing_frame0: 'defender pelvis x > attacker pelvis x (paired only)',
    },
    summary,
    failures: failed.map((g) => ({
      name: g.name, move_id: g.move_id, registry_file: g.registry_file,
      registry_global: g.registry_global, registry_key: g.registry_key,
      paired: g.paired, reasons: g.reasons,
    })),
    guides,
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2) + '\n');

  const L = [];
  L.push('# M-Endorphin guide registry — automated batch check (Wave 2)');
  L.push('');
  L.push('Automated pipeline over the whole 85-guide registry; failures flagged only,');
  L.push('no hand-inspecting moves one by one. Names and motion ids are exactly as');
  L.push('given in the files. Guide space: x forward, y up, z right (metres, seconds).');
  L.push('');
  L.push(`- Script: \`scripts/endo_guide_batch_check.cjs\``);
  L.push(`- Generated: ${report.generated_at}`);
  L.push('- Machine-readable report: `docs/ENDO_WAVE2_BATCH_CHECK.json`');
  L.push('');
  L.push('## Exact counts');
  L.push('');
  L.push(`- Checked: **${summary.checked}**`);
  L.push(`- Passed: **${summary.passed}**`);
  L.push(`- Failed: **${summary.failed}**`);
  L.push(`- Paired (defender present): **${summary.paired}** (${summary.paired_passed} passed, ${summary.paired_failed} failed)`);
  L.push(`- Single (no defender): **${summary.single}** (${summary.single_passed} passed, ${summary.single_failed} failed)`);
  L.push('');
  L.push('| Registry file | Global | Loads/parses | Checked | Passed | Failed | Paired | Single |');
  L.push('|---|---|---|---:|---:|---:|---:|---:|');
  for (const r of summary.per_registry) {
    L.push(`| \`${r.file}\` | \`${r.global}\` | ${r.loads_ok ? 'ok' : `FAILED: ${esc(r.error)}`} | ${r.checked} | ${r.passed} | ${r.failed} | ${r.paired} | ${r.single} |`);
  }
  L.push('');
  L.push('## Checks and thresholds (per guide)');
  L.push('');
  L.push('- Loads/parses; frame count; duration (last t − first t); paired vs single.');
  L.push(`- Joint completeness, both sides, every frame: ${JOINTS.join(', ')}.`);
  L.push('- Finite coords (every joint a finite [x,y,z]); strictly monotonic t.');
  L.push(`- Segment lengths (upper arm, forearm, thigh, shin; both sides, every frame) within ${SEG_MIN}–${SEG_MAX} m, no zero/NaN.`);
  L.push(`- Pelvis height range per side; flag below ${PELVIS_Y_MIN} m or above ${PELVIS_Y_MAX} m.`);
  L.push('- Paired only: facing at frame 0 — defender pelvis ahead of attacker in +x.');
  L.push(`- Paired only: contact — min attacker haL/haR/head to defender pelvis/chest over the clip; flag if min > ${CONTACT_MAX} m (no-contact).`);
  L.push(`- Max joint speed over consecutive frames, both sides; flag > ${SPEED_MAX} m/s.`);
  L.push('');
  L.push(`## Failures (${failed.length})`);
  L.push('');
  if (failed.length === 0) {
    L.push('None. Every guide passed every check above.');
  } else {
    L.push('| File-given name | Motion id | Registry | Paired/single | Reason(s) |');
    L.push('|---|---|---|---|---|');
    for (const g of failed) {
      L.push(`| ${esc(g.name)} | ${esc(g.move_id)} | \`${g.registry_global}\` | ${g.paired ? 'paired' : 'single'} | ${esc(g.reasons.join('; '))} |`);
    }
  }
  L.push('');
  L.push('## All guides');
  L.push('');
  L.push('| File-given name | Motion id | Registry | Paired/single | Frames | Duration (s) | Pelvis y min–max (m) | Contact min (m) | Max joint speed (m/s) | Verdict |');
  L.push('|---|---|---|---|---:|---:|---|---:|---:|---|');
  for (const g of guides) {
    const pelvis = g.pelvis_height_m.overall ? `${g.pelvis_height_m.overall.min}–${g.pelvis_height_m.overall.max}` : 'n/a';
    const contact = g.contact ? `${g.contact.min_dist_m} (${esc(g.contact.pair)}, f${g.contact.frame})` : 'n/a';
    const speed = g.max_joint_speed ? `${g.max_joint_speed.speed_mps} (${g.max_joint_speed.side}.${g.max_joint_speed.joint}, f${g.max_joint_speed.frame})` : 'n/a';
    L.push(`| ${esc(g.name)} | ${esc(g.move_id)} | \`${g.registry_global}\` | ${g.paired ? 'paired' : 'single'} | ${g.frame_count} | ${g.duration_s === null ? 'n/a' : g.duration_s} | ${pelvis} | ${contact} | ${speed} | ${g.pass ? 'PASS' : 'FAIL'} |`);
  }
  L.push('');
  fs.writeFileSync(OUT_MD, L.join('\n'));

  console.log(`checked=${summary.checked} passed=${summary.passed} failed=${summary.failed} paired=${summary.paired} single=${summary.single}`);
  for (const r of summary.per_registry) {
    console.log(`${r.global} (${r.file}): loads_ok=${r.loads_ok} checked=${r.checked} passed=${r.passed} failed=${r.failed} paired=${r.paired} single=${r.single}${r.error ? ` error=${r.error}` : ''}`);
  }
  for (const g of failed) {
    console.log(`FAIL ${JSON.stringify(g.name)} ${g.move_id} [${g.registry_global}/${g.registry_key}] ${g.paired ? 'paired' : 'single'}: ${g.reasons.join('; ')}`);
  }
  console.log(`wrote ${path.relative(ROOT, OUT_MD)} and ${path.relative(ROOT, OUT_JSON)}`);

  if (registries.some((r) => !r.loads_ok)) process.exitCode = 1;
}

main();
