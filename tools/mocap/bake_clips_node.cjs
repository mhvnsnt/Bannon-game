#!/usr/bin/env node
/*
 * bake_clips_node.cjs — Node runner for the SAME bake as bake_clips.cjs.
 *
 * Why: bake_clips.cjs runs the real game page in headless Chromium and calls
 * the game's own extractClipFromGLTF. On this machine (2026-12-15) the game
 * page's main thread starves page.evaluate for minutes per clip and attempts
 * time out (falling idle: both copies timeout 180s), so the browser route
 * cannot finish a 29-clip bake here.
 *
 * This runner changes ONLY the host, not the conversion:
 *   - three r128 + FBXLoader + fflate: the game's vendored copies
 *     (assets/vendor/), loaded verbatim.
 *   - extractClipFromGLTF / NEUTRAL / MOCAP_BONE_MAP / _interpTrack:
 *     sliced verbatim out of BANNON_v150.src.html at runtime (markers below),
 *     never copy-pasted, so the bake follows the shipped extractor.
 *   - compaction: R4/compactClip sliced verbatim out of bake_clips.cjs.
 *   - best-track pick, root-copy fallback, rig/T-pose skip: same rules as
 *     the patched bake_clips.cjs.
 * Proof it is the same bake (2026-12-15, docs/MOCAP_BAKE_2026-12-15.md):
 * Node-baked BOXING is identical (after gunzip) to the landed
 * assets/moves/clips/BOXING.json.jgz, and WALKING/RUNNING/JUMPING_UP/
 * STAND_TO_COVER__2_ are identical to the browser-baked outputs.
 *
 * Usage (from repo root):
 *   node tools/mocap/bake_clips_node.cjs --only="Body Block,walking" \
 *        [--mocap-dir=assets/mocap] [--out-dir=assets/moves/clips]
 * Writes <KEY>.json per baked clip + bake-index.json in the out dir.
 * Gzip to <KEY>.json.jgz is the landing step (loader fetches .jgz first).
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const flag = (k, d) => { const a = argv.find(s => s.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ONLY = (flag('only', '') || '').split(',').map(s => s.trim()).filter(Boolean);
const MOCAP_DIR = path.resolve(REPO, flag('mocap-dir', 'assets/mocap'));
const OUT_DIR = path.resolve(REPO, flag('out-dir', 'assets/moves/clips'));
if (!ONLY.length) { console.error('usage: --only="stem,stem,..."'); process.exit(2); }

function sliceBetween(src, startMarker, endMarker, label) {
  const a = src.indexOf(startMarker);
  if (a < 0) throw new Error('marker not found: ' + label + ' start');
  const b = src.indexOf(endMarker, a);
  if (b < 0) throw new Error('marker not found: ' + label + ' end');
  return src.slice(a, b + endMarker.length);
}

/* ---- vendored three r128 + FBXLoader, verbatim ---- */
global.self = global; global.window = global;
// FBXLoader touches document only for embedded textures (arcee G1); a minimal
// stub lets parse proceed so the animation verdict is measured, not assumed.
const _el = () => ({ getContext: () => null, style: {}, width: 0, height: 0,
  addEventListener: () => {}, removeEventListener: () => {}, setAttribute: () => {} });
global.document = global.document || { createElement: _el, createElementNS: _el };
global.Image = global.Image || class { constructor() { this.addEventListener = () => {}; } };
const vendor = path.join(REPO, 'assets', 'vendor');
for (const f of ['fflate.min.js', 'three.min.js', 'FBXLoader.js'])
  vm.runInThisContext(fs.readFileSync(path.join(vendor, f), 'utf8'), { filename: f });
if (!global.THREE || !THREE.FBXLoader) throw new Error('vendored THREE/FBXLoader failed to load');

/* ---- game's own extractor, sliced verbatim from shipped source ---- */
const srcHtml = fs.readFileSync(path.join(REPO, 'BANNON_v150.src.html'), 'utf8');
const extractorCode = [
  sliceBetween(srcHtml, 'const NEUTRAL = {', '};', 'NEUTRAL'),
  "const clone = (p)=>{const o={}; for(const j in p) o[j]=p[j].slice(); return o;};",
  sliceBetween(srcHtml, 'const MOCAP_BONE_MAP = {', '};', 'MOCAP_BONE_MAP'),
  sliceBetween(srcHtml, 'function _mocapKey(rawName){', '\n  }', '_mocapKey'),
  sliceBetween(srcHtml, 'function mapExternalBone(rawName){', '\n  }', 'mapExternalBone'),
  sliceBetween(srcHtml, 'function _interpTrack(track, t){', '\n  }', '_interpTrack'),
  sliceBetween(srcHtml, 'window.extractClipFromGLTF = function(gltfAnim, opts){', '\n  };', 'extractClipFromGLTF'),
  'global.__NEUTRAL = NEUTRAL;',
].join('\n');
vm.runInThisContext(extractorCode, { filename: 'extractClipFromGLTF (from BANNON_v150.src.html)' });
const neutral = global.__NEUTRAL;
console.log('NEUTRAL carries ' + Object.keys(neutral).length + ' joints (THREE r' + THREE.REVISION + ')');

/* ---- compaction, sliced verbatim from bake_clips.cjs ---- */
const bakeSrc = fs.readFileSync(path.join(__dirname, 'bake_clips.cjs'), 'utf8');
vm.runInThisContext(
  sliceBetween(bakeSrc, 'const R4 = (n) => {', '\n};', 'R4') + '\n' +
  sliceBetween(bakeSrc, 'function compactClip(clip, neutral) {', '\n}\n', 'compactClip') +
  '\nglobal.__compactClip = compactClip;',
  { filename: 'compactClip (from bake_clips.cjs)' });
const compactClip = global.__compactClip;
const keyOf = base => String(base).toUpperCase().replace(/[^A-Z0-9]/g, '_');

function candidates(base) {
  return [path.join(MOCAP_DIR, 'drive', base + '.fbx'),
          path.join(MOCAP_DIR, base + '.fbx'),
          path.join(MOCAP_DIR, 'open', base + '.fbx')].filter(p => fs.existsSync(p));
}
function tryBake(file) {
  const buf = fs.readFileSync(file);
  let obj;
  try { obj = new THREE.FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ''); }
  catch (e) { return { err: 'parse: ' + String(e.message || e).slice(0, 80) }; }
  if (!obj.animations || !obj.animations.length) return { err: 'no animation track' };
  const anim = obj.animations.slice().sort((a, b) =>
    (b.tracks.length - a.tracks.length) || (b.duration - a.duration))[0];
  if (!anim.tracks.length) return { err: 'no animation track' };
  if (anim.duration < 0.1) return { err: 'duration ' + anim.duration.toFixed(3) + 's - rig/T-pose, not a capture' };
  const clip = global.extractClipFromGLTF(anim, obj);
  const bones = new Set();
  (clip.keys || []).forEach(k => Object.keys(k.bones || {}).forEach(b => bones.add(b)));
  return { clip, boneCount: bones.size, dur: anim.duration, tracks: anim.tracks.length };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const index = {}; let ok = 0, fail = 0;
for (const base of ONLY) {
  const cands = candidates(base);
  if (!cands.length) { fail++; console.log('SKIP  ' + base + '  (no FBX on disk)'); continue; }
  let done = null;
  for (const cand of cands) {
    const r = tryBake(cand);
    const rel = path.relative(REPO, cand).split(path.sep).join('/');
    if (r.err || r.boneCount < 8) {
      console.log('RETRY ' + base + ' via ' + rel + ' failed (' +
        (r.err || ('only ' + r.boneCount + ' bones')) + ')' +
        (cand === cands[cands.length - 1] ? '' : ', trying next copy'));
      done = r; continue;
    }
    const compact = compactClip(r.clip, neutral);
    const key = keyOf(base), text = JSON.stringify(compact);
    fs.writeFileSync(path.join(OUT_DIR, key + '.json'), text);
    index[key] = { file: key + '.json', bytes: text.length, dur: compact.dur,
                   keys: compact.keys.length, bones: r.boneCount, src: rel,
                   srcBytes: fs.statSync(cand).size };
    console.log('BAKE  ' + base + '  ' + rel + ' -> ' + key + '.json  dur ' +
      compact.dur + ' keys ' + compact.keys.length + ' bones ' + r.boneCount +
      ' ' + text.length + ' B');
    ok++; done = r; break;
  }
  if (!done || done.err || done.boneCount < 8) {
    fail++; console.log('SKIP  ' + base + '  (' + ((done && done.err) || 'no usable copy') + ')');
  }
}
fs.writeFileSync(path.join(OUT_DIR, 'bake-index.json'), JSON.stringify(index, null, 1));
console.log(ok + ' baked, ' + fail + ' skipped');
process.exit(ok ? 0 : 1);
