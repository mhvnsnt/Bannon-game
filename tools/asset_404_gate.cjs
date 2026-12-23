#!/usr/bin/env node
/* asset_404_gate.cjs — lane L1 gate: START MATCH / RING FAILED 404 class.
   Every GLB the ring kit, arena parts, commentary desk and default rigs name
   must (a) exist in the repo tree, (b) be named in the bundler essential list,
   and (c) have a dual-repo CDN retry in its loader (local -> Bannon-game raw
   -> Bannon raw). Run from repo root: node tools/asset_404_gate.cjs [root]
   Exit 0 = PASS, 1 = FAIL with each missing item named. — Muse Cape (lane L1) */
const fs = require('fs'); const path = require('path');
const ROOT = process.argv[2] || path.dirname(__dirname);
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let fails = [];
const src = read('BANNON_v150.src.html');
const dist = read('BANNON_v150.html');
const bundler = read('scripts/bundle_apk_assets.cjs');
// 1. arena GLBS dicts + desk refs resolve in-tree
const arena = 'assets/reference/wwe2k26/glb/arena/';
let named = new Set();
for (const m of src.matchAll(/var GLBS = \{([\s\S]*?)\n\};/g))
  for (const g of m[1].matchAll(/'([^']+\.glb)'/g)) named.add(arena + g[1]);
for (const g of src.matchAll(/'(desk_[^']+\.glb)'/g)) named.add(arena + g[1]);
named.add('assets/characters/bannon/bannon_2k26rig.glb');
named.add('assets/characters/viper/viper_2k26rig.glb');
for (const p of named) if (!fs.existsSync(path.join(ROOT, p))) fails.push('MISSING IN TREE: ' + p);
// 2. essential subset is bundler-named (loud-fail list)
for (const p of ['assets/characters/bannon/bannon_2k26rig.glb','assets/characters/viper/viper_2k26rig.glb',
  arena+'desk_cone_standing.glb', arena+'desk_booker_seated.glb', arena+'desk_wade_seated.glb',
  arena+'9383_chain_link_fence.glb', arena+'ring_mat.glb'])
  if (!bundler.includes(p)) fails.push('NOT IN BUNDLER ESSENTIAL_GLBS: ' + p);
if (!bundler.includes('ESSENTIAL GLB MISSING FROM CHECKOUT')) fails.push('bundler silent-skip not removed');
// 3. dual-repo CDN retry in fighter + ring/desk loaders, src and dist
for (const [label, html] of [['src', src], ['dist', dist]]) {
  const game = (html.match(/raw\.githubusercontent\.com\/mhvnsnt\/Bannon-game\/main\//g) || []).length;
  if (game < 5) fails.push(label + ': Bannon-game CDN retry sites = ' + game + ' (want >=5: fighter+3 stem+desk)');
}
// 4. lane Q2: 32 crowd LOD0 + 7 arena preset GLBs in tree + bundler-essential,
//    dual-repo retry in crowd/arena loaders (src and dist). — Muse Cape (Q2)
const crowd32 = ['M_00', 'M_00_h1', 'M_00_h2', 'M_01', 'M_01_h1', 'M_01_h2', 'M_02', 'M_02_h1', 'M_02_h2', 'M_03', 'M_03_h1', 'M_03_h2', 'M_04', 'M_04_h1', 'M_04_h2', 'M_05', 'M_05_h1', 'M_05_h2', 'M_06', 'M_06_h1', 'M_06_h2', 'F_00', 'F_00_h1', 'F_01', 'F_01_h1', 'F_02', 'F_02_h1', 'F_03', 'F_03_h1', 'C_00', 'C_01', 'C_02'].map(c => 'assets/reference/wwe2k26/glb/audience/' + c + '_textured.glb');
const arena7 = ['arstadium00029', 'arfloor00062', 'arstadium00022', 'arstadium00011', 'arentrance00105', 'arceilinglight00007', 'arentrance00018'].map(a => 'assets/reference/wwe2k19/glb/arenas/' + a + '.glb')
  .concat(['arena2k26', 'arena2k26_lod', 'fleetcenter_new__bakedfile01', 'header__bakedfile01', 'curtain__bakedfile01', 'wall_l__bakedfile01', 'wall_r__bakedfile01'].map(a => 'assets/models/2k26/arena/' + a + '.glb'));
for (const p of crowd32.concat(arena7)) {
  if (!fs.existsSync(path.join(ROOT, p))) fails.push('MISSING IN TREE (Q2): ' + p);
  if (!bundler.includes(p)) fails.push('NOT IN BUNDLER ESSENTIAL_GLBS (Q2): ' + p);
}
for (const [label, html] of [['src', src], ['dist', dist]]) {
  const q2 = (html.match(/lane Q2: local 404/g) || []).length;
  if (q2 < 4) fails.push(label + ': Q2 dual-repo retry sites = ' + q2 + ' (want >=4: crowd LOD0+LOD, arena loadGLB+texmap)');
  for (const stem of ['arstadium00029', 'arfloor00062', 'arstadium00022', 'arstadium00011', 'arentrance00105', 'arceilinglight00007', 'arentrance00018'])
    if (!html.includes("'" + stem + "'")) fails.push(label + ': arena preset stem missing: ' + stem);
}
console.log('Q2 crowd+arena GLBs checked: ' + (crowd32.length + arena7.length) + ' (32 crowd + 7 arena 2K19 + 7 arena 2K26)');
console.log('named arena/desk/rig GLBs checked: ' + named.size);
if (fails.length) { console.log('GATE FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('GATE PASS: all named GLBs in tree, essentials bundler-named (incl. Q2 32 crowd + 7+7 arena), dual-repo CDN retry present');
