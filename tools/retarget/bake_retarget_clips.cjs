#!/usr/bin/env node
/* bake_retarget_clips.cjs — offline baker for the pulled-in real moves.
 *
 * Reads the vendored source JSONs under assets/moves/retarget-sources/
 * and bakes them into engine STUDIO clips under assets/moves/clips/:
 *   wrestling-game (mhvnsnt/wrestling-game moves/wrestling/*.json):
 *     6 moves x {atk, vic} -> WG_<MOVE>_ATK / WG_<MOVE>_VIC (12 clips)
 *   wh-mocap-viewer (mhvnsnt/wh-mocap-viewer clips/*.json):
 *     T3+T7 x {Winding Nut, Suplex} x {thrower, victim} -> WH_* (8 clips)
 *
 * Also writes:
 *   assets/moves/clips/<NAME>.json.jgz   (gzip of the exact .json bytes —
 *     the engine's __clipJsonFetch tries .jgz first; same convention as the
 *     existing library)
 *   assets/moves/clip_conventions.retarget-patch.json (20 entries to merge
 *     into clip_conventions.json — measured, see measureConvention)
 *   assets/moves/clips_available.retarget-patch.json (20 names for the
 *     clips_available.json generator)
 *   assets/moves/retarget-manifest.json (provenance + bake report)
 *
 * Usage: node tools/retarget/bake_retarget_clips.cjs [--repo-root <dir>]
 * Defaults to the repo root (three levels up from this script). Pure Node,
 * no dependencies. Deterministic: no timestamps in clip files.
 *
 * What this does NOT bake: the 6 wrestling-game FBX files (43 MB, root
 * motion lives there — the JSONs carry rotations only) and the AnimIT
 * 2K26 clips (97 clips, 71 MB — converted at runtime by the retarget
 * brick's toBannonClip, which is the CLIPS2K26 seam). See
 * docs/RETARGET-PULL.md for both.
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
const SRC_WG = path.join(ROOT, 'assets', 'moves', 'retarget-sources', 'wrestling-game');
const SRC_WH = path.join(ROOT, 'assets', 'moves', 'retarget-sources', 'wh-mocap');
const OUT_CLIPS = path.join(ROOT, 'assets', 'moves', 'clips');

const WG_MOVE_NAMES = {
  wrestling_suplex: 'SUPLEX', wrestling_german: 'GERMAN_SUPLEX',
  wrestling_chokeslam: 'CHOKESLAM', wrestling_ddt: 'DDT',
  wrestling_tombstone: 'TOMBSTONE', wrestling_brainbuster: 'BRAINBUSTER'
};

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj));
  return file;
}

function main() {
  const report = { baked: [], failed: [], collisions: [] };
  const conventions = {};
  const names = [];
  const sources = [];

  /* existing clip names (collision guard) */
  let existing = new Set();
  const availPath = path.join(ROOT, 'assets', 'moves', 'clips_available.json');
  if (fs.existsSync(availPath)) {
    try {
      const avail = readJson(availPath);
      (avail.names || []).forEach((n) => existing.add(n));
    } catch (e) { /* missing/unparseable: the guard just can't run */ }
  }

  function bakeOne(studioName, canonRes, sourceFile, pair) {
    if (!canonRes.ok || !canonRes.clip) {
      report.failed.push({ name: studioName, reason: canonRes.reason || 'adapter-failed', source: sourceFile });
      return;
    }
    if (existing.has(studioName)) {
      report.collisions.push(studioName);
      return;
    }
    const baked = CORE.toStudioClip(canonRes.clip);
    if (!baked.ok || !baked.clip) {
      report.failed.push({ name: studioName, reason: baked.reason || 'bake-failed', source: sourceFile });
      return;
    }
    const valid = CORE.validateStudioClip(baked.clip);
    if (!valid.ok) {
      report.failed.push({ name: studioName, reason: 'invalid:' + valid.reason, source: sourceFile });
      return;
    }
    const conv = CORE.measureConvention(baked.clip, canonRes.clip);
    const jsonBytes = JSON.stringify(baked.clip);
    const outFile = path.join(OUT_CLIPS, studioName + '.json');
    fs.mkdirSync(OUT_CLIPS, { recursive: true });
    fs.writeFileSync(outFile, jsonBytes);
    fs.writeFileSync(outFile + '.jgz', zlib.gzipSync(Buffer.from(jsonBytes, 'utf8')));
    conventions[studioName] = {
      absolute: conv.absolute, margin: conv.margin,
      offsetScore: conv.offsetScore, absoluteScore: conv.absoluteScore,
      meanOffsetScore: conv.meanOffsetScore, meanAbsoluteScore: conv.meanAbsoluteScore,
      source: 'retarget-brick-generated'
    };
    names.push(studioName);
    report.baked.push({
      name: studioName, source: path.relative(ROOT, sourceFile),
      dur: canonRes.clip.dur, frames: canonRes.clip.times.length,
      fps: Math.round(canonRes.clip.fps * 10) / 10,
      bones: valid.stats.bones, keys: valid.stats.keys,
      mapped: canonRes.clip.meta.mapped, dropped: canonRes.clip.meta.dropped,
      convention: conv, pair: pair || null,
      bytes: jsonBytes.length,
      sha256: crypto.createHash('sha256').update(jsonBytes).digest('hex')
    });
  }

  /* --- wrestling-game: 6 moves x atk/vic --- */
  const wgFiles = fs.readdirSync(SRC_WG).filter((f) => f.endsWith('.json')).sort();
  wgFiles.forEach((file) => {
    const full = path.join(SRC_WG, file);
    const json = readJson(full);
    sources.push({ repo: 'mhvnsnt/wrestling-game', path: 'moves/wrestling/' + file, bytes: fs.statSync(full).size, sha256: sha256(full) });
    const res = CORE.wgToCanonical(json);
    if (!res.ok) { report.failed.push({ name: file, reason: res.reason, source: file }); return; }
    Object.keys(res.clips).forEach((key) => {
      const c = res.clips[key];
      const move = WG_MOVE_NAMES[c.meta.clipId] || c.meta.clipId.toUpperCase();
      const role = c.meta.role === 'atk' ? 'ATK' : 'VIC';
      const studioName = 'WG_' + move + '_' + role;
      bakeOne(studioName, { ok: true, clip: c }, full,
        { pairId: 'WG_' + move, role: role, other: 'WG_' + move + '_' + (role === 'ATK' ? 'VIC' : 'ATK') });
    });
  });

  /* --- wh-mocap-viewer: 8 paired clips --- */
  const whFiles = fs.readdirSync(SRC_WH).filter((f) => /^(t3|t7)-.*\.json$/.test(f)).sort();
  whFiles.forEach((file) => {
    const full = path.join(SRC_WH, file);
    const json = readJson(full);
    sources.push({ repo: 'mhvnsnt/wh-mocap-viewer', path: 'clips/' + file, bytes: fs.statSync(full).size, sha256: sha256(full) });
    const m = file.match(/^(t[37])-(1plus3-winding-nut|2plus4-suplex)-(thrower|victim)\.json$/);
    if (!m) { report.failed.push({ name: file, reason: 'unrecognized-filename', source: file }); return; }
    const move = m[2] === '1plus3-winding-nut' ? 'WINDING_NUT' : 'SUPLEX';
    const studioName = 'WH_' + m[1].toUpperCase() + '_' + move + '_' + m[3].toUpperCase();
    const res = CORE.whToCanonical(json);
    bakeOne(studioName, res, full,
      { pairId: 'WH_' + m[1].toUpperCase() + '_' + move, role: m[3],
        other: 'WH_' + m[1].toUpperCase() + '_' + move + '_' + (m[3] === 'thrower' ? 'VICTIM' : 'THROWER'),
        pairFrame: 'thrower base (0,0,0) facing +X; victim base (+1.0,0,0) facing -X (wh manifest)' });
  });

  /* --- patches + manifest --- */
  writeJson(path.join(ROOT, 'assets', 'moves', 'clip_conventions.retarget-patch.json'),
    { _note: 'Merge into assets/moves/clip_conventions.json under "clips" (20 entries). Measured by retarget-core measureConvention: pose-reproduction vs the source clip on a Mixamo-rest rig at 4 phases; margin = max-joint-error(offset) - max-joint-error(absolute) in meters (mean scores also recorded). Scale differs from clip_truth.cjs — see docs/RETARGET-PULL.md. The engine applies rows with margin >= 1.0. Belt-and-suspenders: the baked clips also carry __conv=true in the file itself.',
      clips: conventions });
  writeJson(path.join(ROOT, 'assets', 'moves', 'clips_available.retarget-patch.json'),
    { _note: 'Feed to the clips_available.json generator (20 new names).', names: names.sort() });
  const manifest = {
    format: 'bannon-retarget-manifest/1',
    core: CORE.VERSION,
    note: 'Provenance + bake report for the retarget pull (2026-11-21). License facts only; see docs/RETARGET-PULL.md.',
    sources: sources,
    clips: report.baked,
    failed: report.failed,
    collisions: report.collisions,
    counts: { baked: report.baked.length, failed: report.failed.length, collisions: report.collisions.length },
    limits: [
      'WG JSONs carry rotations only — no root translation (it stays in the 6 FBX files, 43 MB, not vendored; fetch from mhvnsnt/wrestling-game moves/wrestling/*.fbx). Baked WG clips are in-place.',
      'WH position streams carry no twist — converted rotations are swing-only; end bones (head/hands/feet/toes) keep rest orientation.',
      'WH pair frame: the two roles are baked as separate per-fighter clips; the match code owns the 1.0 m pair spacing (see pairFrame in each pair entry).',
      'AnimIT 2K26 clips are NOT pre-baked here — they convert at runtime via BANNON_RETARGET.toBannonClip (frame-0 re-base until real 2K26 rest quats are pulled).'
    ]
  };
  writeJson(path.join(ROOT, 'assets', 'moves', 'retarget-manifest.json'), manifest);

  console.log('baked: ' + report.baked.length + '  failed: ' + report.failed.length + '  collisions: ' + report.collisions.length);
  report.failed.forEach((f) => console.log('  FAILED ' + f.name + ': ' + f.reason));
  report.collisions.forEach((n) => console.log('  COLLISION (skipped): ' + n));
  report.baked.forEach((b) => console.log('  ' + b.name + '  ' + b.frames + 'f  ' + b.dur.toFixed(2) + 's  ' +
    b.bones + ' bones  margin ' + b.convention.margin + '  ' + Math.round(b.bytes / 1024) + 'KB'));
  if (report.failed.length || report.collisions.length) process.exitCode = 1;
}

main();
