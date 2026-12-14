#!/usr/bin/env node
/* fold_repair.cjs — rebuild the fold-damaged src/modules region to ONE complete copy of every module (2026-12-06).
 *   node tools/fold/fold_repair.cjs <repo-root>     (run once on a tree where the damage is present; it refuses otherwise)
 * See docs/HANDOFF_CURRENT_WORK.md, 2026-12-06 (night), for what each step does and the checks it enforces. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = process.argv[2], MOD = path.join(D, 'src/modules');
const rd = f => fs.readFileSync(path.join(MOD, f), 'utf8').split('\n');
const wr = (f, L) => fs.writeFileSync(path.join(MOD, f), L.join('\n').replace(/\n*$/, '\n'));
const man = JSON.parse(fs.readFileSync(path.join(MOD, 'manifest.json'), 'utf8')).modules.map(m => m.file);
const before = []; man.forEach(f => rd(f).forEach(l => before.push(l)));
const log = [];
// 1. showcase = complete copy from PPP_BODY (1441..2136) + the newer 5-line crowd default from the cut-short file
const P = rd('BANNON_PPP_BODY.js'), S = rd('bannon_showcase_match.js');
const full = P.slice(1440, 2136);
const oldIdx = full.findIndex(l => l.trim() === "var want = crowdMode || '2k';");
const newIdx = S.findIndex(l => l.trim() === "var want = crowdMode || '2k-real';");
if (oldIdx < 4 || newIdx < 4) throw new Error('crowd hunk not found ' + oldIdx + ' ' + newIdx);
const merged = full.slice(0, oldIdx - 4).concat(S.slice(newIdx - 4, newIdx + 1), full.slice(oldIdx + 1));
wr('bannon_showcase_match.js', merged); log.push('showcase: complete copy (' + full.length + ' lines) + newer crowd hunk -> ' + merged.length + ' lines');
// 2. WH_COLLISION starts at its own BEGIN marker
const C = rd('BANNON_WH_COLLISION.js'); const cb = C.findIndex(l => l === '// === BANNON_WH_COLLISION — BEGIN ===');
wr('BANNON_WH_COLLISION.js', C.slice(cb)); log.push('WH_COLLISION: dropped ' + cb + ' shifted lines (showcase middle + a weapons header)');
// 3. JOLT ends at its own close
const J = rd('BANNON_PPP_CONTACT_JOLT.js'); const je = J.findIndex(l => l.trim() === 'API.wire();') + 1;
if (J[je].trim() !== '})();') throw new Error('JOLT close not found');
wr('BANNON_PPP_CONTACT_JOLT.js', J.slice(0, je + 1)); log.push('JOLT: dropped ' + (J.length - je - 1) + ' pasted lines (ladder tail + canon alias copy)');
// 4. PPP_BODY: drop the second run (perf/facepaint/showcase/WH_*) before its own header
const pb = P.findIndex(l => /^\/\* ={3,}\s*BANNON_PPP_BODY|^\/\/ ={3,}\s*BANNON_PPP_BODY|^\/\/ === BANNON_PPP_BODY — BEGIN ===/.test(l)); if (pb < 0) throw new Error("PPP_BODY header not found");
wr('BANNON_PPP_BODY.js', P.slice(pb)); log.push('PPP_BODY: dropped ' + pb + ' lines of the duplicate run');
// 5. modules whose IDENTICAL copy already runs from BANNON_ARENA_2K26.js: stand the dead duplicate down
const AR = rd('BANNON_ARENA_2K26.js'), ARs = new Set(AR.map(l => l.trim()).filter(Boolean));
const stand = man.slice(man.indexOf('BANNON_WH_JIGGLE.js'), man.indexOf('BANNON_ARENA_2K26.js'));
for (const f of stand){ const F = rd(f); const miss = F.map(l => l.trim()).filter(l => l && !ARs.has(l));
  if (miss.length){ log.push('KEPT ' + f + ' (' + miss.length + ' lines not in the arena copy)'); continue; }
  wr(f, ['// ' + f + ' — this module ships from its identical copy inside BANNON_ARENA_2K26.js (the copy that runs live).',
         '// The duplicate that sat here was inside the script block the 2026-12 fold broke, so it never ran; standing it down',
         '// keeps one install of each module. Every line of it is in BANNON_ARENA_2K26.js. See docs/HANDOFF_CURRENT_WORK.md 2026-12-06.']);
  log.push('stood down ' + f + ' (' + F.length + ' lines, all present in the arena copy)'); }
// CHECKS
const after = []; man.forEach(f => rd(f).forEach(l => after.push(l)));
const A2 = new Set(after.map(l => l.trim()).filter(Boolean));
const lost = [...new Set(before.map(l => l.trim()).filter(Boolean))].filter(l => !A2.has(l));
log.push('distinct lines lost: ' + lost.length); lost.forEach(l => log.push('   LOST: ' + l.slice(0, 110)));
const bad = []; for (const f of man){ if (f === 'BANNON_ARENA_2K26.js') continue; try { new vm.Script(rd(f).join('\n'), { filename: f }); } catch (e){ bad.push(f + ': ' + e.message); } }
log.push('module files that are not valid browser scripts: ' + (bad.length ? bad.join(' | ') : 'none'));
console.log(log.join('\n'));
