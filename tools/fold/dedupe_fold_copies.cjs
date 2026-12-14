#!/usr/bin/env node
/*
 * dedupe_fold_copies.cjs — one copy of every system, not two.
 *
 * WHAT WAS WRONG (measured 2026-12-06 with a block-hash census of the shipped file):
 *   84 script blocks ran TWICE, byte-for-byte, and 9 more ran twice as diverged copies. Every
 *   hook those systems install was installed twice (startFight / entrance / per-frame wrappers),
 *   every DOM id in that region existed twice (getElementById binds the first, the second is an
 *   orphan), and the LAST copy to run won the globals — so an edit made to the first copy never
 *   took effect.
 *
 * WHERE THE SECOND COPY CAME FROM:
 *   commit e1de52eba (2026-12-04, "Land the merged source modules matching the shipped build")
 *   grew src/modules/BANNON_ARENA_2K26.js from 295 lines to 36,078. Its lines 297..~22300 are a
 *   snapshot of BANNON_v150.src.html 49222..71640 — the region right after the module marker —
 *   which the src HTML still carries. The module region is spliced at the marker, so the snapshot
 *   ran first and the HTML copy ran second. The snapshot also ends mid-function (the ring GLB
 *   loader), closed artificially with "} })();".
 *   The same file carries the BANNON_ARENA_2K26 module itself twice more (head and tail). Those
 *   two are no-ops: the module sets window.__arena2k26Loaded synchronously and returns early on
 *   any later run, so only the copy in the src HTML (before the marker) has ever executed.
 *
 * WHAT THIS DOES (every step asserts the exact text it expects and refuses on any surprise):
 *   1. BANNON_ARENA_2K26.js keeps ONLY the part that exists nowhere else: the 18 systems from
 *      "// === BANNON_WH_CAPE — END ===" through BANNON_MENU_2K26 (the live copy since the fold
 *      reconstruction). The stale snapshot and the two no-op arena copies go.
 *   2. Edits that were made ONLY to the stale snapshot are ported into the live HTML copy first,
 *      so nothing deliberate is lost:
 *        - FLOOR zone fallback -0.85 -> -1.0668 (the measured 2K26 ringside floor; window.ZONE_Y
 *          itself already says -1.0668) in INTERFERENCE, SHOWTIME, STIP, ENTRANCE_SEQ, PHASE and
 *          two zoneY() helpers;
 *        - BANNON_STIP placed ringside props at a hard-coded FY()-0.85 — 22 cm ABOVE the 2K26
 *          floor; it now reads ZONE_Y.FLOOR like the rest of the game;
 *        - BANNON_BONELOCK "P2 A6": never rein in the HEAD's target (the head was being clamped
 *          from 1.60 to ~1.10 every frame — the head folding into the chest). The live second
 *          copy lacked it, so the fix had never been in effect.
 *   3. Two more copy-paste defects in the live HTML copy, both pure duplicates:
 *        - BANNON_MOVE_VARIANTS: 40 lines of the ring GLB brick (ring3D / syncGlbRopes /
 *          applyRopeColor / setSource) had been spliced INSIDE _varMirror after its `return`.
 *          Dead code, and a second copy of functions that live in BANNON_ROPES_RAPIER.
 *        - BANNON_ROPES_RAPIER: its tail (readCreatorSettings + public API + init + `init();`)
 *          appears twice, identically, so init() ran twice — two rope-build retry timers, two
 *          panel-control timers, two MANIFESTO registrations.
 *   4. Safety net: after porting, the stale snapshot (dollar-unescaped, as the build emits it) is
 *      diffed against the live HTML region; any stale-only line that is not on a short allowlist
 *      (blank, "//", and the three artificial closing lines) aborts the run before anything is
 *      written.
 *
 * USAGE:  node tools/fold/dedupe_fold_copies.cjs [repoRoot]      (then: node scripts/build_web.cjs --force)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const SRC = path.join(ROOT, 'BANNON_v150.src.html');
const ARENA = path.join(ROOT, 'src', 'modules', 'BANNON_ARENA_2K26.js');
const MARKER = '<!--@BANNON_MODULES@-->';

function die(msg) { console.error('REFUSED: ' + msg); process.exit(2); }
function idxAll(lines, text) { const r = []; lines.forEach((l, i) => { if (l === text) r.push(i); }); return r; }
function one(lines, text, what) {
  const r = idxAll(lines, text);
  if (r.length !== 1) die(`${what}: expected exactly 1 line ${JSON.stringify(text.slice(0, 90))}, found ${r.length}`);
  return r[0];
}
// build_web.cjs splices modules with String.prototype.replace, so "$$" in a module file is emitted
// as "$". Compare module text in the form the build actually ships.
const unescapeDollars = (s) => s.replace(/\$\$/g, '$');

let src = fs.readFileSync(SRC, 'utf8').split('\n');
let arena = fs.readFileSync(ARENA, 'utf8').split('\n');

if (arena.length < 5000) die(`BANNON_ARENA_2K26.js is ${arena.length} lines — already deduplicated?`);
const markerAt = one(src, MARKER, 'src marker');

// ---------------------------------------------------------------------------------------------
// 1. Locate the three parts of the arena module file.
const ARENA_HEAD = '/* ===== AI-Studio module: BANNON_ARENA_2K26 ===== */';
const COPY_C_FIRST = '// === BANNON_WH_CAPE — END ===';
const heads = idxAll(arena, ARENA_HEAD);
if (heads.length !== 2 || heads[0] !== 0) die(`expected the arena header at line 1 and once more at the tail, found ${JSON.stringify(heads.map((i) => i + 1))}`);
const tailAt = heads[1];
const cAt = one(arena, COPY_C_FIRST, 'copy C start');
if (!(arena[cAt - 1] === '<script>' && arena[cAt - 2] === '</script>')) die('copy C is not preceded by </script><script>');
if (!(cAt < tailAt)) die('copy C does not precede the tail arena copy');

// The arena module as it really runs: the copy in the src HTML just before the marker.
const srcArenaAt = one(src, ARENA_HEAD, 'src-HTML arena copy');
if (!(srcArenaAt < markerAt)) die('src-HTML arena copy is not before the marker');
const guardLine = "if (window.__arena2k26Loaded) return window.BANNON_ARENA_2K26 || {};";
const srcArena = src.slice(srcArenaAt, markerAt).join('\n');
if (!srcArena.includes(guardLine) || !srcArena.includes('window.__arena2k26Loaded = true;')) die('src-HTML arena copy lost its load guard — the module copies would no longer be no-ops');
const norm = (t) => t.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '').join('\n');
// The stale snapshot: from the line after the head arena copy to the </script> before copy C.
const staleStart = arena.indexOf('/* ===== AI-Studio module: BANNON_RULES (salvaged from rescue branch) ===== */');
if (staleStart < 1 || staleStart > 400) die('stale snapshot does not start with BANNON_RULES right after the head arena copy');
const headCopy = unescapeDollars(arena.slice(0, staleStart).join('\n'));
const tailCopy = unescapeDollars(arena.slice(tailAt).join('\n'));
if (norm(headCopy) !== norm(srcArena)) die('arena HEAD copy differs from the src-HTML copy — not a pure duplicate');
if (norm(tailCopy) !== norm(srcArena)) die('arena TAIL copy differs from the src-HTML copy — not a pure duplicate');
const staleEnd = cAt - 2; // exclusive: the </script> line
const stale = unescapeDollars(arena.slice(staleStart, staleEnd).join('\n')).split('\n');
const regionStart = markerAt + 1;
if (src[regionStart] !== stale[0]) die('the src HTML does not continue with BANNON_RULES right after the marker');

// ---------------------------------------------------------------------------------------------
// 2+3. Edit the live HTML copy (bottom-up so earlier indices stay valid).
const edits = [];
function replaceLine(oldText, newLines, expectCount, what) {
  const at = idxAll(src, oldText);
  if (at.length !== expectCount) die(`${what}: expected ${expectCount}x ${JSON.stringify(oldText.slice(0, 90))}, found ${at.length}`);
  for (const i of at) edits.push({ at: i, del: 1, ins: newLines, what });
}
const F = '-1.0668';
replaceLine("    try{ f.zone='FLOOR'; f.zoneY=(window.ZONE_Y?window.ZONE_Y.FLOOR:-0.85); }catch(e){}",
  ["    try{ f.zone='FLOOR'; f.zoneY=(window.ZONE_Y?window.ZONE_Y.FLOOR:" + F + "); }catch(e){}"], 1, 'INTERFERENCE floor');
replaceLine("      f.x = 0; f.z = stageZ() + 1.4; f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : -0.85);",
  ["      f.x = 0; f.z = stageZ() + 1.4; f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : " + F + ");"], 1, 'SHOWTIME floor (stage)');
replaceLine("      try{ f.z = rampMouth(); f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : -0.85); if (f.zoneAction) f.zoneAction(); }catch(e){}",
  ["      try{ f.z = rampMouth(); f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : " + F + "); if (f.zoneAction) f.zoneAction(); }catch(e){}"], 1, 'SHOWTIME floor (ramp)');
const STIP_FLOOR = 'FY()+(window.ZONE_Y?window.ZONE_Y.FLOOR:' + F + ')';
replaceLine("          h.add(own(fitTo(o, 0.95, sp[0], FY()-0.85, sp[1])));    // ringside floor, not the mat",
  ["          h.add(own(fitTo(o, 0.95, sp[0], " + STIP_FLOOR + ", sp[1])));    // ringside floor, not the mat"], 1, 'STIP ringside prop');
replaceLine("          h.add(own(fitTo(o, 0.9, x, FY()-0.85, z)));",
  ["          h.add(own(fitTo(o, 0.9, x, " + STIP_FLOOR + ", z)));"], 1, 'STIP floor prop');
replaceLine("      hh.add(own(fitTo(o, 1.5, -(HX()+1.6), FY()-0.85, -(HZ()+1.6))));",
  ["      hh.add(own(fitTo(o, 1.5, -(HX()+1.6), " + STIP_FLOOR + ", -(HZ()+1.6))));"], 1, 'STIP corner prop');
replaceLine("      h.add(own(fitTo(o, 0.62, x, FY()-0.85, z)));",
  ["      h.add(own(fitTo(o, 0.62, x, " + STIP_FLOOR + ", z)));"], 1, 'STIP small prop');
replaceLine("        f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : -0.85);   // zone and height move together",
  ["        f.zoneY = (window.ZONE_Y ? window.ZONE_Y.FLOOR : " + F + ");   // zone and height move together"], 1, 'STIP fighter floor');
replaceLine('   APRON 0 / FLOOR -0.85.', ['   APRON 0 / FLOOR ' + F + '.'], 1, 'zone doc comment');
replaceLine("  function zoneY(k){ try{ return (window.ZONE_Y && window.ZONE_Y[k] != null) ? window.ZONE_Y[k] : (k==='FLOOR'?-0.85:0); }catch(e){ return 0; } }",
  ["  function zoneY(k){ try{ return (window.ZONE_Y && window.ZONE_Y[k] != null) ? window.ZONE_Y[k] : (k==='FLOOR'?" + F + ":0); }catch(e){ return 0; } }"], 2, 'zoneY() helpers');
replaceLine('   eases between ZONE_Y.RING 0 and ZONE_Y.FLOOR -0.85 at 8/s down and 6/s up, and that is the whole',
  ['   eases between ZONE_Y.RING 0 and ZONE_Y.FLOOR ' + F + ' at 8/s down and 6/s up, and that is the whole'], 1, 'zone easing doc');
replaceLine("               f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y && window.ZONE_Y.FLOOR != null) ? window.ZONE_Y.FLOOR : -0.85;",
  ["               f.zone = 'FLOOR'; f.zoneY = (window.ZONE_Y && window.ZONE_Y.FLOOR != null) ? window.ZONE_Y.FLOOR : " + F + ";"], 1, 'ENTRANCE_SEQ floor');
replaceLine("             (typeof f.y !== 'number' || f.y > -0.4);      // -0.85 is the FLOOR zone, i.e. outside",
  ["             (typeof f.y !== 'number' || f.y > -0.4);      // " + F + " is the FLOOR zone, i.e. outside"], 1, 'PHASE doc');
replaceLine('        if (jb.tgt){', [
  "        // P2 A6: never rein in the HEAD's target. The head target is re-set by the pose",
  "        // every frame; clamping it onto a sphere around the parent's CURRENT pos drags",
  "        // the pose down whenever the neck pos lags (the neck was never posed, so it lagged",
  "        // by ~0.5 m and the head target was clamped 1.60 -> ~1.10 every frame — the A6",
  "        // fold, proven live by p2_a6_head_probe.cjs). The POS clamp above stays for every",
  "        // bone including the head: the rendered head still cannot stretch away from the",
  "        // neck, and a runaway target self-corrects on the next frame because the pose",
  "        // re-sets it. Only the target re-in is skipped, and only for the head.",
  "        if (jb.tgt && b !== 'head'){"], 1, 'BONELOCK head target');

// MOVE_VARIANTS: the misplaced ring-brick block inside _varMirror.
{
  const first = '  container.userData.baseY=container.position.y;';
  const at = idxAll(src, first).filter((i) => src[i - 1] === '  return out;');
  if (at.length !== 1) die(`misplaced ring block: expected 1 site after "  return out;", found ${at.length}`);
  const s = at[0];
  let e = s;
  while (e < s + 80 && !(src[e] === '}' && src[e + 1].startsWith('function _varRetime('))) e++;
  if (src[e] !== '}' || src[e - 1] !== '  updateRopeStatus();') die('misplaced ring block: did not end at setSource -> _varRetime as expected');
  const blk = src.slice(s, e).join('\n');
  for (const must of ['ring3D=container', 'function syncGlbRopes(){', 'function applyRopeColor(){', 'function setSource(src){'])
    if (!blk.includes(must)) die('misplaced ring block lacks ' + must);
  // every function it carries must also exist, whole, in the ropes brick further down
  for (const fn of ['function syncGlbRopes(){', 'function applyRopeColor(){', 'function setSource(src){'])
    if (idxAll(src, fn).length < 2) die('misplaced ring block holds the ONLY copy of ' + fn + ' — not a duplicate');
  edits.push({ at: s, del: e - s, ins: [], what: 'MOVE_VARIANTS: misplaced ring-brick block (' + (e - s) + ' lines)' });
}

// ROPES_RAPIER: the duplicated tail.
{
  const starts = idxAll(src, 'function readCreatorSettings(){');
  if (starts.length !== 2) die(`ROPES_RAPIER tail: expected 2x readCreatorSettings, found ${starts.length}`);
  const [a, b] = starts;
  const len = b - a;
  const A = src.slice(a, b), B = src.slice(b, b + len);
  if (A.join('\n') !== B.join('\n')) die('ROPES_RAPIER tail: the two blocks are not identical');
  if (A[A.length - 1] !== 'init();' || src[b + len] !== '})();') die('ROPES_RAPIER tail: unexpected block shape');
  edits.push({ at: a, del: len, ins: [], what: 'ROPES_RAPIER: duplicated tail (' + len + ' lines, init() ran twice)' });
}

// Module files that ALSO sit inline in the src HTML, byte-identical: the build splices the module at
// the marker AND the inline <script> runs it again later. BANNON_ACTIVERAGDOLL's guard is a
// closure-local `_installed`, so the second copy re-wrapped BPHYS.stepAR/buildAR and the grabs on
// top of the first; BANNON_EUPHORIA's ST.installed is closure-local too. The module file is the
// source (build contract), so the inline copy goes and a one-line pointer stays.
for (const name of ['BANNON_MOVEMENT', 'BANNON_ACTIVERAGDOLL', 'BANNON_EUPHORIA']) {
  const file = path.join(ROOT, 'src', 'modules', name + '.js');
  const M = unescapeDollars(fs.readFileSync(file, 'utf8')).split('\n');
  while (M.length && M[M.length - 1] === '') M.pop();
  const hits = [];
  for (let i = src.indexOf(M[0]); i >= 0 && i < src.length; i = src.indexOf(M[0], i + 1)) {
    let ok = true; for (let k = 1; k < M.length; k++) if (src[i + k] !== M[k]) { ok = false; break; }
    if (ok) hits.push(i);
  }
  if (hits.length !== 1) die(`${name}: expected exactly 1 byte-identical inline copy, found ${hits.length}`);
  const i = hits[0];
  let s = i - 1;
  while (s > i - 6 && src[s] !== '<script>' && /^\s*\/\//.test(src[s])) s--;
  let e = i + M.length;
  while (e < i + M.length + 3 && src[e].trim() === '') e++;
  if (src[s] !== '<script>' || src[e] !== '</script>') die(`${name}: inline copy is not a whole <script> block of its own`);
  if (s < regionStart + 23000) die(`${name}: inline copy sits inside the region being compared — refusing`);
  edits.push({ at: s, del: e - s + 1, what: `${name}: byte-identical inline copy (${M.length} lines, ran twice)`,
    ins: [`<!-- ${name} runs from src/modules/${name}.js (manifest). A byte-identical inline copy here made it install twice; removed 2026-12-06 by tools/fold/dedupe_fold_copies.cjs -->`] });
}

// Two more pre-existing duplicates of the same kind, both dead on arrival:
//  - BANNON_LATE_BODIES appears twice, code-identical (only comment wording differs); the second
//    copy returns at `if (window.BANNON_LATE_BODIES) return;`, so it never did anything.
//  - BANNON_ITEMS is defined in the AI-Studio block and again, code-identical, in the MDickie
//    legacy block 480 lines later; the first object is overwritten before anything reads it.
const codeOnly = (ls) => ls.map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//')).join('\n');
{
  const KEY = '  window.BANNON_LATE_BODIES = { stats: function(){ return Object.assign({}, ST); } };';
  const at = idxAll(src, KEY);
  if (at.length !== 2) die(`LATE_BODIES: expected 2 copies, found ${at.length}`);
  const block = (i) => { let s = i; while (src[s] !== '<script>') s--; let e = i; while (src[e] !== '</script>') e++; return [s, e]; };
  const [s1, e1] = block(at[0]), [s2, e2] = block(at[1]);
  if (codeOnly(src.slice(s1, e1 + 1)) !== codeOnly(src.slice(s2, e2 + 1))) die('LATE_BODIES: the two copies differ in code, not just comments');
  if (!src.slice(s2, e2).some((l) => l.trim() === 'if (window.BANNON_LATE_BODIES) return;')) die('LATE_BODIES: second copy has no load guard — would not be a no-op');
  edits.push({ at: s2, del: e2 - s2 + 1, dup: true, what: 'BANNON_LATE_BODIES: inert second copy (' + (e2 - s2 + 1) + ' lines)',
    ins: ['<!-- BANNON_LATE_BODIES: a code-identical second copy stood here and returned at its load guard; removed 2026-12-06 by tools/fold/dedupe_fold_copies.cjs -->'] });
}
{
  const HDR = '/* ===== AI-Studio module: BANNON_ITEMS (salvaged from rescue branch) ===== */';
  const h = one(src, HDR, 'AI-Studio ITEMS');
  if (src[h + 1] !== 'window.BANNON_ITEMS = (function(){') die('AI-Studio ITEMS: unexpected first line');
  let e = h + 2; while (src[e] !== '})();') e++;
  const defs = idxAll(src, 'window.BANNON_ITEMS = (function(){');
  if (defs.length !== 2 || defs[0] !== h + 1) die(`ITEMS: expected 2 definitions with the AI-Studio one first, found ${defs.length}`);
  let e2 = defs[1] + 1; while (src[e2] !== '})();') e2++;
  if (codeOnly(src.slice(h + 1, e + 1)) !== codeOnly(src.slice(defs[1], e2 + 1))) die('ITEMS: the two definitions differ in code');
  for (let k = e + 1; k < defs[1]; k++) if (src[k].includes('BANNON_ITEMS') && !src[k].trim().startsWith('BANNON_ITEMS,')) die('ITEMS: something reads BANNON_ITEMS between the two definitions (line ' + (k + 1) + ')');
  edits.push({ at: h, del: e - h + 1, dup: true, what: 'BANNON_ITEMS: overwritten first definition (' + (e - h + 1) + ' lines)',
    ins: ['/* BANNON_ITEMS is defined once, in the MDickie legacy block below (a code-identical copy here was overwritten before use; removed 2026-12-06). */'] });
}

// apply bottom-up
edits.sort((x, y) => y.at - x.at);
for (let i = 1; i < edits.length; i++) if (edits[i].at + edits[i].del > edits[i - 1].at) die('overlapping edits: ' + edits[i].what + ' / ' + edits[i - 1].what);
const probe = src.slice();
for (const e of edits) if (!e.dup) probe.splice(e.at, e.del, ...e.ins);
for (const e of edits) src.splice(e.at, e.del, ...e.ins);

// ---------------------------------------------------------------------------------------------
// 4. Safety net: nothing in the stale snapshot may be lost unless it is on the allowlist.
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dedupe-'));
  const fa = path.join(tmp, 'stale.js'), fb = path.join(tmp, 'live.js');
  fs.writeFileSync(fa, stale.join('\n') + '\n');
  // compare against the live region (marker+1 .. same span + the growth from edits, generously)
  // the net runs on the ported copy BEFORE the pure-duplicate removals (dup:true), which by design
  // delete lines the stale snapshot also has
  fs.writeFileSync(fb, probe.slice(regionStart, regionStart + stale.length + 1200).join('\n') + '\n');
  let out = '';
  try { out = execFileSync('diff', ['-B', '-w', fa, fb], { maxBuffer: 1 << 28 }).toString(); }
  catch (e) { out = (e.stdout || '').toString(); }
  fs.rmSync(tmp, { recursive: true, force: true });
  const lost = out.split('\n').filter((l) => l.startsWith('< ')).map((l) => l.slice(2));
  const ALLOW = new Set(['//', '}', '  }', '})();']);
  const bad = lost.filter((l) => !ALLOW.has(l.trim() === '' ? '' : l.trimEnd()) && l.trim() !== '');
  if (bad.length) { console.error(bad.slice(0, 20).join('\n')); die(bad.length + ' stale-only line(s) would be lost (shown above) — port them first'); }
  console.log('safety net: stale-only lines left after porting = ' + lost.length + ' (all on the allowlist: ' + JSON.stringify([...new Set(lost.map((l) => l.trim()))]) + ')');
}

// ---------------------------------------------------------------------------------------------
// 1 (write). The module file keeps copy C only, with a header that says where everything went.
const header = [
  '// BANNON_ARENA_2K26.js — what this file holds (dedupe_fold_copies.cjs, 2026-12-06)',
  '//   The 18 systems from BANNON_WH_JIGGLE through BANNON_MENU_2K26 (incl. the PPP_* body set), which',
  '//   live ONLY here. The BANNON_ARENA_2K26 module itself lives in BANNON_v150.src.html just before',
  '//   the module marker — the only copy that ever ran (it returns early on any later run via',
  '//   window.__arena2k26Loaded). Commit e1de52eba had also pasted a 22k-line snapshot of the src',
  '//   HTML into this file, so ~90 systems ran twice; that snapshot is gone and its few unique edits',
  '//   were ported into the live HTML copy. Edit those systems in BANNON_v150.src.html.',
];
const newArena = header.concat(arena.slice(cAt - 2, tailAt));
while (newArena.length && newArena[newArena.length - 1].trim() === '') newArena.pop();

fs.writeFileSync(SRC, src.join('\n'));
fs.writeFileSync(ARENA, newArena.join('\n') + '\n');
console.log('BANNON_ARENA_2K26.js: ' + arena.length + ' -> ' + (newArena.length + 1) + ' lines (dropped: stale snapshot ' + (staleEnd - staleStart) + ' lines, 2 no-op arena copies)');
for (const e of edits.slice().reverse()) console.log('  src HTML line ' + (e.at + 1) + ': ' + e.what + (e.del ? ' (-' + e.del + ')' : '') + (e.ins.length ? ' (+' + e.ins.length + ')' : ''));
console.log('done. now: node scripts/build_web.cjs --force   (the dist changes by design)');
