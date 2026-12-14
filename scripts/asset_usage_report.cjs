#!/usr/bin/env node
/* asset_usage_report.cjs — how much of the BANNON asset library the playable build actually has.
 *
 *   node scripts/asset_usage_report.cjs [--json]
 *
 * Counts, never estimates:
 *   - GLBs the shipped code names (assets/asset-manifest.json, 805) — present in this repo vs not
 *   - roster characters whose DEFAULT body is present (CHAR_MODEL_DEFAULTS in the src HTML)
 *   - motion clips (assets/moves/clips) and decoded 2K26 clips (assets/moves/2k26/clips-animit)
 *     present here vs in the archive's tree (archive counts are the archive tree, recorded below)
 * The archive totals come from the mhvnsnt/Bannon tree at 0070f393 (2026-12-14), measured with the
 * GitHub trees API; they are constants here because the archive cannot be cloned whole (101.7 GB).
 */
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname);
const ARCHIVE = {
  ref: 'mhvnsnt/Bannon@0070f393 (2026-12-14)',
  clips: { files: 1636, mb: 306.3 },
  animit: { files: 31521, mb: 23019 },
  models: { files: 2007, mb: 4917 },
  characters: { files: 140, mb: 2034 },
};
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/asset-manifest.json'), 'utf8'));
let have = 0, haveB = 0, missB = 0;
for (const f of man.files){ const p = path.join(ROOT, f.path); if (fs.existsSync(p) && fs.statSync(p).size === f.bytes){ have++; haveB += f.bytes; } else missB += f.bytes; }
const src = fs.readFileSync(path.join(ROOT, 'BANNON_v150.src.html'), 'utf8');
const a = src.indexOf('const CHAR_MODEL_DEFAULTS'), b = src.indexOf('\n};', a);
const re = /^\s*([A-Z0-9_]+)\s*:\s*\{\s*url\s*:\s*'([^']+)'/gm; let m; const D = []; const s = src.slice(a, b);
while ((m = re.exec(s))) D.push([m[1], m[2]]);
const dPresent = D.filter(([k, u]) => fs.existsSync(path.join(ROOT, u)));
const count = (dir, ext) => { try{ return fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).length; }catch(e){ return 0; } };
const du = dir => { let t = 0; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })){ const q = path.join(d, e.name); if (e.isDirectory()) walk(q); else t += fs.statSync(q).size; } }; try{ walk(path.join(ROOT, dir)); }catch(e){} return t; };
const R = {
  archive: ARCHIVE.ref,
  referencedGlbs: { total: man.files.length, present: have, presentMB: +(haveB / 1e6).toFixed(0), missingMB: +(missB / 1e6).toFixed(0) },
  rosterDefaults: { total: D.length, present: dPresent.length },
  clips: { present: count('assets/moves/clips', '.jgz'), archive: ARCHIVE.clips.files },
  animit2k26: { present: count('assets/moves/2k26/clips-animit', '.jgz'), archive: ARCHIVE.animit.files },
  repoAssetsMB: +(du('assets') / 1e6).toFixed(0),
};
if (process.argv.includes('--json')) { console.log(JSON.stringify(R, null, 1)); process.exit(0); }
console.log('archive: ' + R.archive);
console.log(`GLBs named by the code      ${have} / ${man.files.length} present (${R.referencedGlbs.presentMB} MB here, ${R.referencedGlbs.missingMB} MB still in the archive)`);
console.log(`roster default bodies       ${dPresent.length} / ${D.length} present (the rest fall back to their archetype body)`);
console.log(`motion clips                ${R.clips.present} / ${R.clips.archive}`);
console.log(`decoded 2K26 clips          ${R.animit2k26.present} / ${R.animit2k26.archive}`);
console.log(`assets/ in this repo        ${R.repoAssetsMB} MB`);
