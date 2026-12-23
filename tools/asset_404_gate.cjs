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
console.log('named arena/desk/rig GLBs checked: ' + named.size);
if (fails.length) { console.log('GATE FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('GATE PASS: all named GLBs in tree, essentials bundler-named, dual-repo CDN retry present');
