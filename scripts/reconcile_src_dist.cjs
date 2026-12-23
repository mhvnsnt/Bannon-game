#!/usr/bin/env node
/**
 * reconcile_src_dist.cjs — repair a desynced BANNON_v150.src.html / BANNON_v150.html pair
 * WITHOUT LOSING WORK FROM EITHER SIDE, or refuse and say exactly why.
 *
 *   node scripts/reconcile_src_dist.cjs            dry run: measure + report, writes nothing
 *   node scripts/reconcile_src_dist.cjs --write    apply (only if the result is provably lossless)
 *
 * WHY THIS EXISTS (measured 2026-11-20). scripts/build_web.cjs made BANNON_v150.html a BUILD OUTPUT
 * of BANNON_v150.src.html + src/modules/*.js on 2026-09-02 (58ed2fd, byte-identical at the time).
 * From the next day on, agents kept editing BANNON_v150.html directly — earlier Claude sessions
 * first (grip IK, pose ledger, FOOTIK, BANNON_PHASE, the normals fix), then everyone. By 2026-11-20:
 *     committed dist 63,179 lines, fresh build of src 60,639 lines
 *     shipping.yml "Built engine is not stale" (build_web.cjs --check)  -> RED on main
 * and the obvious "fix", running `node scripts/build_web.cjs`, silently DELETES ~2,540 lines of
 * shipped work that only ever reached the dist (KayKit crowd/props, the quantised-normal guard,
 * ...). A plain two-way diff cannot tell you which side is right: it showed 119 lines "only in src"
 * that looked like lost work and were not.
 *
 * THE METHOD — a real three-way merge from the last commit where the build contract held:
 *   1. BASE   walk history newest-first for the most recent commit where build(src) == dist.
 *   2. OURS   the committed dist (what ships today).
 *   3. THEIRS a fresh build of the committed src + modules.
 *   4. git merge-file --diff3. A line the dist changed and the src did not -> the dist's version.
 *      A line the src added that the dist never got -> kept. Both changed it -> CONFLICT -> refuse.
 *   5. Regenerate src from the merged dist by putting the module marker back where the modules
 *      were spliced, and prove build(new src) is BYTE-IDENTICAL to the merged dist.
 * If the merged dist differs from the committed dist (the src carried work that never shipped),
 * this REPORTS it and refuses unless --apply-src-changes is given, because that changes the game
 * the phone receives and deserves a human look in a PR.
 *
 * Exit codes: 0 clean (or nothing to do) · 2 conflicts · 3 src carries unshipped work (needs
 * --apply-src-changes) · 4 cannot locate the module block / no base found · 1 usage/IO error.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.dirname(__dirname);
const SRC_REL = 'BANNON_v150.src.html';
const OUT_REL = 'BANNON_v150.html';
const MOD_REL = 'src/modules';
const MARKER = '<!--@BANNON_MODULES@-->\n';   // must match scripts/build_web.cjs exactly

const WRITE = process.argv.includes('--write');
const APPLY_SRC = process.argv.includes('--apply-src-changes');

const git = (args, opts = {}) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30, ...opts });
const showAt = (rev, rel) => {
  try { return git(['show', `${rev}:${rel}`], { stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch (_) { return null; }
};

/** Module list in MANIFEST order (never readdir order — same rule as build_web.cjs). */
function modulesAt(readFile) {
  const manifest = readFile(`${MOD_REL}/manifest.json`);
  if (manifest === null) return [];
  const files = (JSON.parse(manifest).modules || []).map((m) => m.file);
  return files.map((f) => {
    const body = readFile(`${MOD_REL}/${f}`);
    if (body === null) throw new Error(`manifest names ${f} but it is missing`);
    return body;
  });
}
// Literal splice (lane F, 2026-12-22): string replacement would interpret
// $$/$&/$1 in module code; modules are true source, splice byte-literal.
const buildFrom = (src, mods) => {
  if (!src.includes(MARKER)) return null;
  const joined = mods.join('');
  return src.replace(MARKER, () => joined);
};

function readWorking(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
}

// ── 0. current state ────────────────────────────────────────────────────────────────────────────
const curSrc = readWorking(SRC_REL);
const curDist = readWorking(OUT_REL);
if (curSrc === null || curDist === null) { console.error(`missing ${SRC_REL} or ${OUT_REL}`); process.exit(1); }
const curMods = modulesAt(readWorking);
const curBuild = buildFrom(curSrc, curMods);
if (curBuild === null) { console.error(`${SRC_REL} has no module marker — refusing to guess.`); process.exit(4); }
if (curBuild === curDist) {
  console.log(`IN SYNC — build(src) is byte-identical to ${OUT_REL} (${curDist.split('\n').length} lines). Nothing to do.`);
  process.exit(0);
}
console.log(`DESYNCED — committed ${OUT_REL} ${curDist.split('\n').length} lines, fresh build ${curBuild.split('\n').length} lines.`);

// ── 1. find the last commit where the build contract held ──────────────────────────────────────
const revs = git(['log', '--format=%H', '--', SRC_REL, OUT_REL, MOD_REL]).trim().split('\n').filter(Boolean);
let base = null;
for (const rev of revs) {
  const s = showAt(rev, SRC_REL);
  const d = showAt(rev, OUT_REL);
  if (s === null || d === null) continue;
  let mods;
  try { mods = modulesAt((rel) => showAt(rev, rel)); } catch (_) { continue; }
  if (buildFrom(s, mods) === d) { base = { rev, dist: d }; break; }
}
if (!base) { console.error('no commit found where build(src) == dist — cannot establish a merge base.'); process.exit(4); }
console.log(`base: ${git(['log', '-1', '--format=%h %cs %s', base.rev]).trim()}`);

// ── 2-4. three-way merge ────────────────────────────────────────────────────────────────────────
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bannon-reconcile-'));
const F = { ours: path.join(tmp, 'dist.html'), base: path.join(tmp, 'base.html'), theirs: path.join(tmp, 'srcbuild.html') };
fs.writeFileSync(F.ours, curDist);
fs.writeFileSync(F.base, base.dist);
fs.writeFileSync(F.theirs, curBuild);
const mf = spawnSync('git', ['merge-file', '-p', '--diff3', '-L', 'dist', '-L', 'base', '-L', 'src-build', F.ours, F.base, F.theirs],
  { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 });
if (mf.status === null || mf.status < 0) { console.error('git merge-file failed:', mf.stderr); process.exit(1); }
const merged = mf.stdout;
if (mf.status > 0) {
  const out = path.join(tmp, 'merged_with_conflicts.html');
  fs.writeFileSync(out, merged);
  console.error(`CONFLICTS: ${mf.status} hunk(s) changed differently on both sides. Nothing written.`);
  console.error(`  inspect: ${out}  (search for "<<<<<<< dist")`);
  process.exit(2);
}

// transparency: classify what a naive regen-from-dist would have dropped from src
const baseSet = new Set(base.dist.split('\n'));
const distSet = new Set(curDist.split('\n'));
const srcOnly = curBuild.split('\n').filter((l) => l.trim() && !distSet.has(l));
const superseded = srcOnly.filter((l) => baseSet.has(l)).length;
console.log(`src-only lines: ${srcOnly.length} — ${superseded} existed at base (the dist deliberately changed them), ` +
  `${srcOnly.length - superseded} are new src work.`);

let newDist = curDist;
if (merged !== curDist) {
  const diff = spawnSync('diff', ['-u', F.ours, '-'], { input: merged, encoding: 'utf8', maxBuffer: 1 << 30 }).stdout;
  console.log('the src carries work the shipped dist never received:\n' + diff.split('\n').slice(0, 60).join('\n'));
  if (!APPLY_SRC) {
    console.error('\nREFUSING: applying this changes the game the phone receives. Review the hunks above, then ' +
      're-run with --apply-src-changes (in a PR).');
    process.exit(3);
  }
  newDist = merged;
}

// ── 5. regenerate src and prove the round trip ─────────────────────────────────────────────────
const injected = curMods.join('');
if (!injected) { console.error('zero modules: the marker position cannot be recovered from the dist.'); process.exit(4); }
const hits = newDist.split(injected).length - 1;
if (hits !== 1) { console.error(`module block occurs ${hits} times in the dist — refusing to guess where it goes.`); process.exit(4); }
const newSrc = newDist.replace(injected, MARKER);
if (buildFrom(newSrc, curMods) !== newDist || newSrc.split(MARKER).length !== 2) {
  console.error('round trip is not byte-exact — refusing.'); process.exit(4);
}
console.log(`OK — regenerated src ${newSrc.split('\n').length} lines; build(src) is byte-identical to the dist.` +
  (newDist === curDist ? ' The shipped dist is unchanged.' : ' The dist gains the src-only work above.'));

if (!WRITE) { console.log('dry run — re-run with --write to apply.'); process.exit(0); }
fs.writeFileSync(path.join(ROOT, SRC_REL), newSrc);
if (newDist !== curDist) fs.writeFileSync(path.join(ROOT, OUT_REL), newDist);
console.log(`wrote ${SRC_REL}${newDist !== curDist ? ' and ' + OUT_REL : ''}. Verify: node scripts/build_web.cjs --check`);
