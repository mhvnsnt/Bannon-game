#!/usr/bin/env node
/* build_brick.cjs — assemble tools/bricks-2k26/BANNON_RETARGET.html from
 *   tools/retarget/retarget-core.js (inlined verbatim between markers)
 *   tools/retarget/brick-wrapper.js (the window.BANNON_RETARGET API)
 *
 * Usage: node tools/retarget/build_brick.cjs [--repo-root <dir>]
 * Never hand-edit the brick's inlined core — edit retarget-core.js and
 * rebuild. sync_check.cjs verifies the two copies are identical.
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
const CORE_FILE = path.join(ROOT, 'tools', 'retarget', 'retarget-core.js');
const WRAPPER_FILE = path.join(ROOT, 'tools', 'retarget', 'brick-wrapper.js');
const OUT_FILE = path.join(ROOT, 'tools', 'bricks-2k26', 'BANNON_RETARGET.html');

const core = fs.readFileSync(CORE_FILE, 'utf8');
const wrapper = fs.readFileSync(WRAPPER_FILE, 'utf8');
const coreSha = crypto.createHash('sha256').update(core).digest('hex');

const html = '<!-- BANNON_RETARGET brick v1.0.0 — universal move retargeting.\n' +
  '     One clip library plays on any skeleton (canonical 52-bone Mixamo\n' +
  '     rest -> per-model retarget at first use, cached). Fills the\n' +
  '     BANNON_CLIPS2K26 toBannonClip seam (AnimIT 2K26 clips).\n' +
  '     Kill switch: window.BANNON_RETARGET_ENABLED = false.\n' +
  '     Built by tools/retarget/build_brick.cjs — never hand-edit the\n' +
  '     inlined core; edit tools/retarget/retarget-core.js and rebuild.\n' +
  '     Core sha256: ' + coreSha + '\n' +
  '     Append AFTER the BANNON_CLIPS2K26 brick in BANNON_v150.html. -->\n' +
  '<script>\n' +
  '/*=== RETARGET CORE (inlined from tools/retarget/retarget-core.js) ===*/\n' +
  core +
  '/*=== END RETARGET CORE ===*/\n' +
  '\n' +
  '/*=== BRICK WRAPPER (tools/retarget/brick-wrapper.js) ===*/\n' +
  wrapper +
  '/*=== END BRICK WRAPPER ===*/\n' +
  '</script>\n';

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, html);
console.log('wrote ' + path.relative(ROOT, OUT_FILE) + ' (' + html.length + ' bytes, core sha256 ' + coreSha.slice(0, 12) + '...)');
