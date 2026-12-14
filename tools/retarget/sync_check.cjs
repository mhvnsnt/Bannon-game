#!/usr/bin/env node
/* sync_check.cjs — verify the brick's inlined core is byte-identical to
 * tools/retarget/retarget-core.js. Run after any core edit:
 *   node tools/retarget/build_brick.cjs && node tools/retarget/sync_check.cjs
 * Exit 0 = in sync. Also run by verify_retarget.cjs (test 9).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const argv = process.argv.slice(2);
function argVal(name, def) {
  const i = argv.indexOf(name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
}
const ROOT = path.resolve(argVal('--repo-root', path.join(__dirname, '..', '..')));
const BRICK = path.join(ROOT, 'tools', 'bricks-2k26', 'BANNON_RETARGET.html');
const CORE_FILE = path.join(ROOT, 'tools', 'retarget', 'retarget-core.js');

if (!fs.existsSync(BRICK)) {
  console.log('SYNC CHECK: brick not built yet (' + path.relative(ROOT, BRICK) + ' missing) — run build_brick.cjs');
  process.exit(1);
}
const brick = fs.readFileSync(BRICK, 'utf8');
const core = fs.readFileSync(CORE_FILE, 'utf8');
const startMarker = '/*=== RETARGET CORE (inlined from tools/retarget/retarget-core.js) ===*/';
const endMarker = '/*=== END RETARGET CORE ===*/';
const s = brick.indexOf(startMarker);
const e = brick.indexOf(endMarker);
if (s < 0 || e < 0 || e <= s) {
  console.log('SYNC CHECK: FAIL — core block markers not found in brick');
  process.exit(1);
}
const inlined = brick.slice(s + startMarker.length + 1, e);
const h1 = crypto.createHash('sha256').update(inlined).digest('hex');
const h2 = crypto.createHash('sha256').update(core).digest('hex');
if (inlined === core) {
  console.log('SYNC CHECK: OK — inlined core matches retarget-core.js (sha256 ' + h2.slice(0, 12) + '...)');
} else {
  console.log('SYNC CHECK: FAIL — inlined core differs from retarget-core.js');
  console.log('  inlined sha256: ' + h1);
  console.log('  module  sha256: ' + h2);
  console.log('  Rebuild: node tools/retarget/build_brick.cjs');
  process.exit(1);
}
