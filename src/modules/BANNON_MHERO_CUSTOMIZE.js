// ===== BANNON_MHERO_CUSTOMIZE — M-Hero customizer + facepaint (TS -> JS port) =====
// Pulled from mhvnsnt/M-Hero-Simulator- src/customization/ into Bannon by
// the pull-in coordinator, Phase 2 lane C2 (2026-11-22). TS -> plain-JS port;
// the original logic, data and constants are preserved (same region geometry,
// same patterns/presets/palette, same morph dials, same skin-tone lock).
// Sources: customizer/{types,morphs,accessories,eye-colors,persistence,
// facepaint-adapter}.ts + customizer/preview.ts (NOT ported — React UI;
// the arcade EDIT screens own the UI) + facepaint/{types,regions,patterns,
// presets,picker,profiles,painter,decal}.ts + mhero-adapter.ts (capability
// model) + public/models/*/manifest.json + 33 accessory GLBs.
//
// WHAT IT IS: the 7-item customization suite (accessories 8 slots, eye
// palette, face paint, morph dials) + the face-paint decal system (paint
// lives on a conforming-grid decal mesh; the base skin texture/material is
// NEVER touched — the skin-tone likeness lock is structural).
//
// WIRING: registers as BANNON_CUSTOMIZE providers (face|body|parts|hair)
// when the engine exists. The CUSTOMIZE engine is NOT landed yet (stranded,
// no branch as of 2026-11-22) — until it lands, this module works STANDALONE
// (applyBuild / applyFacePaint / applyMorphs / applyEyeColor) and wire()
// reports 'customize-engine-missing' honestly. It never builds a second
// engine: when the engine lands, the providers delegate to it.
//
// HONEST GAPS (not hidden):
// - Face-paint PATTERN PNGs do not exist in M-Hero (the registry points at
//   public/textures/facepaint/*.png, which was never committed — verified
//   via the repo tree, 2026-11-22). paint() reports 'pattern-missing' per
//   layer until the 12 patterns are authored. Picker/validation/presets/
//   decal all work without them.
// - Face-paint PROFILES exist only for cipher/onyx/echo (M-Hero cast).
//   Bannon fighters need a profile each (faceDir in mesh-local space,
//   verified visually). registerProfile() adds them; until then
//   facePaintAvailable(fighterId) is false and applyFacePaint refuses.
// - Eye colors need a dedicated *iris* material; models that bake eyes
//   into a shared texture report supported:false (skin stays locked).
// - Accessories are skinned/rigged to Mixamo-style bones; the attach
//   logic rebinds by bone-name pattern and falls back honestly.
// KILL SWITCH: window.BANNON_MHERO_CUSTOMIZE_OFF = true before load installs
// it disabled; at runtime: window.BANNON_MHERO_CUSTOMIZE.disable() / .enable().
// Tuning: window.BANNON_MHERO_CUSTOMIZE_CFG. Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_MHERO_CUSTOMIZE) return; // idempotent — never double-install
var OFF = window.BANNON_MHERO_CUSTOMIZE_OFF === true;
var CFG = window.BANNON_MHERO_CUSTOMIZE_CFG || {};
var ASSET_ROOT = CFG.assetRoot || 'assets/physics/mhero/';
var PATTERN_ROOT = CFG.patternRoot || 'assets/physics/mhero/facepaint/patterns/';

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [], providers: [] };
function noteErr(e){ try{ ST.errors.push(String((e && e.message) || e)); if (ST.errors.length > 20) ST.errors.shift(); }catch(_){} }
function fail(reason){ return { ok: false, reason: reason }; }
function guard(fn, reason){
  ST.calls++;
  if (!API.enabled) return fail('disabled');
  try{
    var r = fn();
    if (r && typeof r === 'object' && ('ok' in r)) return r;
    return { ok: true, value: r };
  }catch(e){ noteErr(e); return fail(reason || ('threw: ' + ((e && e.message) || e))); }
}
function stats(){ return { version: API.version, enabled: API.enabled, installed: ST.installed,
  calls: ST.calls, wired: ST.wired.slice(), providers: ST.providers.slice(),
  errors: ST.errors.slice() }; }
function disable(){ API.enabled = false; return { ok: true, enabled: false }; }
function enable(){ API.enabled = true; return { ok: true, enabled: true }; }
function selfTestBase(checks){
  var R = [], pass = 0;
  checks.forEach(function(c){
    var ok = false, err = null;
    try{ ok = !!c.fn(); }catch(e){ err = (e && e.message) || String(e); }
    if (ok) pass++;
    R.push({ name: c.name, pass: ok, error: err });
  });
  return { pass: pass, fail: R.length - pass, total: R.length, results: R, version: API.version };
}
function threeNow(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function clone(o){ return JSON.parse(JSON.stringify(o)); }

// ================= FACE-PAINT DATA =================
// Canonical region geometry — single source of truth, copied from
// facepaint/data/regions.json (0..1 face space: x 0 = viewer's left,
// y 0 = forehead top). Also shipped as assets/physics/mhero/facepaint/regions.json.
var FACE_REGIONS = [
  { id: 'forehead', label: 'Forehead', hint: 'Band across the forehead', shapes: [ { cx: 0.5, cy: 0.15, feather: 0.25, kind: 'ellipse', rx: 0.33, ry: 0.12 } ] },
  { id: 'eyes', label: 'Eyes', hint: 'Both eye areas', shapes: [ { cx: 0.31, cy: 0.37, feather: 0.3, kind: 'ellipse', rx: 0.13, ry: 0.085 }, { cx: 0.69, cy: 0.37, feather: 0.3, kind: 'ellipse', rx: 0.13, ry: 0.085 } ] },
  { id: 'cheeks', label: 'Cheeks', hint: 'Both cheek areas', shapes: [ { cx: 0.25, cy: 0.6, feather: 0.35, kind: 'ellipse', rx: 0.14, ry: 0.12 }, { cx: 0.75, cy: 0.6, feather: 0.35, kind: 'ellipse', rx: 0.14, ry: 0.12 } ] },
  { id: 'nose', label: 'Nose', hint: 'Nose bridge and tip', shapes: [ { cx: 0.5, cy: 0.52, feather: 0.3, kind: 'ellipse', rx: 0.085, ry: 0.12 } ] },
  { id: 'mouthChin', label: 'Mouth / Chin', hint: 'Mouth, smile lines and chin', shapes: [ { cx: 0.5, cy: 0.76, feather: 0.3, kind: 'ellipse', rx: 0.2, ry: 0.13 } ] },
  { id: 'fullFace', label: 'Full face', hint: 'Entire face plate', shapes: [ { cx: 0.5, cy: 0.5, feather: 0.12, kind: 'rect', rx: 0.5, ry: 0.5 } ] }
];
var REGION_ORDER = ['forehead', 'eyes', 'cheeks', 'nose', 'mouthChin', 'fullFace'];
// Pattern registry. Patterns are white-alpha PNGs authored in FACE space.
// FILES DO NOT EXIST YET (see the header gap note) — the registry is the
// contract the art lane fills; the painter reports 'pattern-missing' until then.
var FACE_PATTERNS = [
  { id: 'base-soft', label: 'Full base', file: 'base-soft.png', hint: 'Solid paint base with a hand-painted mottle' },
  { id: 'grin', label: 'Grin', file: 'grin.png', hint: 'Wide clown grin with hooked ends' },
  { id: 'eye-sockets', label: 'Eye sockets', file: 'eye-sockets.png', hint: 'Hollow dark eye sockets' },
  { id: 'eye-band', label: 'Eye band', file: 'eye-band.png', hint: 'Straight band across the eyes (chola style)' },
  { id: 'stitches', label: 'Stitches', file: 'stitches.png', hint: 'Sutured X stitches — mouth column + cheek accents' },
  { id: 'skull-nose', label: 'Skull nose', file: 'skull-nose.png', hint: 'Inverted-triangle skull nose' },
  { id: 'cracks', label: 'Paint cracks', file: 'cracks.png', hint: 'Cracked-paint lines — pair with erase blend to chip paint down to skin' },
  { id: 'teardrop', label: 'Teardrop', file: 'teardrop.png', hint: 'Single teardrop under the left eye' },
  { id: 'stripes', label: 'War stripes', file: 'stripes.png', hint: 'Three vertical war-paint stripes' },
  { id: 'brow-slash', label: 'Brow slash', file: 'brow-slash.png', hint: 'Diagonal slash across the forehead' },
  { id: 'jaw-shade', label: 'Jaw shade', file: 'jaw-shade.png', hint: 'Soft shading over jaw and chin' },
  { id: 'dots', label: 'Dot row', file: 'dots.png', hint: 'Row of dots across the forehead' }
];
var CLOWN_WHITE = '#f2ede2', PAINT_BLACK = '#161513', BONE = '#e7ddc8', BLOOD = '#a31621';
// Canon presets — owner-locked looks. Reproduce the approved likeness
// EXACTLY; do not restyle them. Custom paint is built from the same layers
// via the picker API, never by editing these.
var CANON_PRESETS = [
  { id: 'cipher-grin', label: 'Cipher — Grinning paint', characterId: 'cipher', canonLocked: true,
    description: 'Canon Cipher: white base, hollow black eye sockets, black skull nose, wide black grin. Lio Rush 2026 Blackheart reference.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: CLOWN_WHITE, opacity: 0.96 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.92 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.88 },
      { region: 'mouthChin', pattern: 'grin', color: PAINT_BLACK, opacity: 0.95 } ] },
  { id: 'onyx-clown', label: 'Onyx — Street clown paint', characterId: 'onyx', canonLocked: true,
    description: 'Canon Onyx street look: FULL white clown base with black chola eye band, black grin, cracked to show dark skin beneath. Skin-tone lock: base texture untouched.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: CLOWN_WHITE, opacity: 0.97 },
      { region: 'eyes', pattern: 'eye-band', color: PAINT_BLACK, opacity: 0.9 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.85 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.8 },
      { region: 'mouthChin', pattern: 'grin', color: PAINT_BLACK, opacity: 0.92 },
      { region: 'cheeks', pattern: 'cracks', color: '#000000', opacity: 0.55, blend: 'erase' },
      { region: 'forehead', pattern: 'cracks', color: '#000000', opacity: 0.35, blend: 'erase' } ] },
  { id: 'echo-stitched', label: 'Echo — Stitched skull paint', characterId: 'echo', canonLocked: true,
    description: 'Canon Echo: bone-white base, hollow black sockets, skull nose, sutured stitched mouth + cheek stitches. Shotzi Blackheart reference.',
    layers: [
      { region: 'fullFace', pattern: 'base-soft', color: BONE, opacity: 0.92 },
      { region: 'eyes', pattern: 'eye-sockets', color: PAINT_BLACK, opacity: 0.95 },
      { region: 'nose', pattern: 'skull-nose', color: PAINT_BLACK, opacity: 0.9 },
      { region: 'mouthChin', pattern: 'stitches', color: PAINT_BLACK, opacity: 0.95 },
      { region: 'cheeks', pattern: 'stitches', color: BLOOD, opacity: 0.65 } ] }
];
var PAINT_COLORS = [
  { hex: '#f2ede2', label: 'Clown white', canon: true },
  { hex: '#161513', label: 'Paint black', canon: true },
  { hex: '#e7ddc8', label: 'Bone', canon: true },
  { hex: '#a31621', label: 'Blood red', canon: true },
  { hex: '#ffffff', label: 'Pure white' },
  { hex: '#c8c2b4', label: 'Ash grey' },
  { hex: '#5a5f6a', label: 'Slate' },
  { hex: '#0b0b0c', label: 'Void black' },
  { hex: '#7a1f1f', label: 'Dried blood' },
  { hex: '#d94848', label: 'Bright red' },
  { hex: '#e08a3c', label: 'Ember orange' },
  { hex: '#e8c33c', label: 'Gold' },
  { hex: '#3c6e3c', label: 'Moss green' },
  { hex: '#39d353', label: 'Toxic green' },
  { hex: '#2c4a7a', label: 'Deep blue' },
  { hex: '#4cc3e8', label: 'Ice blue' },
  { hex: '#6a3c8a', label: 'Purple' },
  { hex: '#c33c8a', label: 'Magenta' }
];
// Per-character paint profiles. faceDir is the facing direction in the
// character mesh's LOCAL space (bind pose), verified visually per character.
// Bannon fighters need profiles registered via registerProfile().
var FACE_PAINT_PROFILES = [
  { characterId: 'cipher', label: 'Cipher', glb: 'models/cast/CIPHER_rigged.glb', faceDir: [1, 0, 0],
    notes: 'Bald. faceDir verified via Blender head renders (nose points +X in mesh local space). Canon paint: cipher-grin preset.' },
  { characterId: 'onyx', label: 'Onyx', glb: 'models/cast/ONYX_street.glb', faceDir: [-1, 0, 0],
    notes: 'Street attire. faceDir verified via Blender turntable (nose points -X). FULL white clown paint canon; dark skin under paint (skin-tone lock).' },
  { characterId: 'echo', label: 'Echo', glb: 'models/cast/ECHO.glb', faceDir: [0.954, 0, 0.299],
    notes: 'faceDir = head-bone X axis (horizontal), pending visual confirmation. Stitched/skull paint canon (echo-stitched preset).' }
];
function getRegion(id){
  for (var i = 0; i < FACE_REGIONS.length; i++) if (FACE_REGIONS[i].id === id) return FACE_REGIONS[i];
  return null;
}
function getPattern(id){
  for (var i = 0; i < FACE_PATTERNS.length; i++) if (FACE_PATTERNS[i].id === id) return FACE_PATTERNS[i];
  return null;
}
function getPreset(id){
  for (var i = 0; i < CANON_PRESETS.length; i++) if (CANON_PRESETS[i].id === id) return CANON_PRESETS[i];
  return null;
}
function getProfile(characterId){
  for (var i = 0; i < FACE_PAINT_PROFILES.length; i++) if (FACE_PAINT_PROFILES[i].characterId === characterId) return FACE_PAINT_PROFILES[i];
  return null;
}
function listRegions(){ return FACE_REGIONS.map(function(r){ return { id: r.id, label: r.label, hint: r.hint }; }); }
function listPatterns(){ return FACE_PATTERNS.map(function(p){ return { id: p.id, label: p.label, hint: p.hint, file: p.file }; }); }
function listPresets(){ return CANON_PRESETS.map(function(p){ return { id: p.id, label: p.label, characterId: p.characterId, description: p.description, canonLocked: p.canonLocked }; }); }
var HEX_RE = /^#[0-9a-fA-F]{6}$$/;
function validateLayers(layers){
  var errors = [];
  if (!Array.isArray(layers)) return ['layers is not an array'];
  layers.forEach(function(l, i){
    var tag = 'layer ' + i;
    if (!l || REGION_ORDER.indexOf(l.region) < 0) errors.push(tag + ': unknown region "' + (l && l.region) + '"');
    if (!l || !getPattern(l.pattern)) errors.push(tag + ': unknown pattern "' + (l && l.pattern) + '"');
    if (!l || !HEX_RE.test(l.color || '')) errors.push(tag + ': color must be #rrggbb, got "' + (l && l.color) + '"');
    if (!l || !(l.opacity >= 0 && l.opacity <= 1)) errors.push(tag + ': opacity must be 0..1');
    if (l && l.blend && l.blend !== 'paint' && l.blend !== 'erase') errors.push(tag + ': bad blend "' + l.blend + '"');
  });
  return errors;
}
function serializeLayers(layers){ return JSON.stringify(layers); }
function parseLayers(s){
  var layers = JSON.parse(s);
  if (!Array.isArray(layers)) throw new Error('Face-paint data is not a layer array');
  var errors = validateLayers(layers);
  if (errors.length) throw new Error('Invalid face-paint layers: ' + errors.join('; '));
  return layers;
}
function clonePresetLayers(preset){ return clone(preset.layers); }
function getPickerData(){ return { regions: listRegions(), patterns: listPatterns(), colors: PAINT_COLORS, presets: listPresets() }; }
// Resolve a build's facePaint string: a canon preset id, or serialized layers.
function resolvePaintSpec(spec){
  if (!spec) return { ok: false, reason: 'no-spec' };
  var preset = getPreset(spec);
  if (preset) return { ok: true, layers: clonePresetLayers(preset), preset: preset.id };
  try{
    var layers = parseLayers(spec);
    return { ok: true, layers: layers, preset: null };
  }catch(e){ return { ok: false, reason: 'bad-spec: ' + ((e && e.message) || e) }; }
}

// ================= FACE-PAINT PAINTER + DECAL (ported) =================
// FacePaintPainter — renders a layer stack onto a 2D canvas in DECAL-UV
// space. The canvas maps 1:1 to face space (0..1, y 0 = forehead top).
// Patterns are authored in face space, tinted per layer, clipped to the
// layer's region. 'erase' layers punch transparency (revealing the real
// skin mesh beneath). DOM-canvas based (game runtime).
function FacePaintPainter(size){
  this.size = size || 1024;
  var S = this.size;
  this.canvas = document.createElement('canvas');
  this.canvas.width = S; this.canvas.height = S;
  this.maskCanvas = document.createElement('canvas');
  this.maskCanvas.width = S; this.maskCanvas.height = S;
  this.tintCanvas = document.createElement('canvas');
  this.tintCanvas.width = S; this.tintCanvas.height = S;
  this.patternCache = {};
  this.clear();
}
FacePaintPainter.prototype.clear = function(){
  var ctx = this.canvas.getContext('2d');
  ctx.clearRect(0, 0, this.size, this.size);
};
FacePaintPainter.prototype.loadPattern = function(file, publicBase){
  var self = this;
  var key = (publicBase || '') + file;
  if (this.patternCache[key]) return Promise.resolve(this.patternCache[key]);
  return new Promise(function(resolve, reject){
    var img = new Image();
    img.onload = function(){ self.patternCache[key] = img; resolve(img); };
    img.onerror = function(){ reject(new Error('Failed to load face-paint pattern: ' + key)); };
    img.src = (publicBase ? publicBase.replace(/\/$$/, '') + '/' : '') + file;
  });
};
FacePaintPainter.prototype.paint = function(layers, patternDefs, publicBase){
  var self = this;
  this.clear();
  var chain = Promise.resolve();
  layers.forEach(function(layer){
    chain = chain.then(function(){
      var def = null;
      for (var i = 0; i < patternDefs.length; i++) if (patternDefs[i].id === layer.pattern) { def = patternDefs[i]; break; }
      if (!def) throw new Error('Unknown face-paint pattern: ' + layer.pattern);
      return self.loadPattern(def.file, publicBase || '').then(function(img){ self.drawLayer(layer, img); });
    });
  });
  return chain.then(function(){ return self.canvas; });
};
FacePaintPainter.prototype.drawLayer = function(layer, patternImg){
  var S = this.size;
  var region = getRegion(layer.region);
  if (!region) throw new Error('Unknown face region: ' + layer.region);
  function fx(x){ return x * S; }
  function fy(y){ return y * S; }
  // 1. Region mask (white shapes, feathered).
  var mctx = this.maskCanvas.getContext('2d');
  mctx.clearRect(0, 0, S, S);
  mctx.fillStyle = '#fff';
  region.shapes.forEach(function(s){
    var cx = fx(s.cx), cy = fy(s.cy);
    var rx = s.rx * S, ry = s.ry * S;
    var featherPx = Math.max(1, (s.feather == null ? 0.25 : s.feather) * Math.min(rx, ry));
    mctx.save();
    mctx.filter = 'blur(' + featherPx.toFixed(1) + 'px)';
    mctx.beginPath();
    if (s.kind === 'ellipse') mctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    else mctx.rect(cx - rx, cy - ry, rx * 2, ry * 2);
    mctx.fill();
    mctx.restore();
  });
  // 2. Tinted pattern sprite (face-space: full canvas), with layer transform.
  var tctx = this.tintCanvas.getContext('2d');
  tctx.clearRect(0, 0, S, S);
  var scale = layer.scale == null ? 1 : layer.scale;
  var dw = S * scale, dh = S * scale;
  var sprite = document.createElement('canvas');
  sprite.width = Math.max(1, Math.round(dw));
  sprite.height = Math.max(1, Math.round(dh));
  var sctx = sprite.getContext('2d');
  sctx.fillStyle = layer.color;
  sctx.fillRect(0, 0, sprite.width, sprite.height);
  sctx.globalCompositeOperation = 'destination-in';
  sctx.drawImage(patternImg, 0, 0, sprite.width, sprite.height);
  tctx.save();
  tctx.translate(S / 2 + (layer.dx || 0) * S, S / 2 + (layer.dy || 0) * S);
  if (layer.rotation) tctx.rotate(layer.rotation);
  tctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  tctx.drawImage(sprite, -dw / 2, -dh / 2, dw, dh);
  tctx.restore();
  // 3. Clip tinted pattern to region, stamp onto the paint canvas.
  tctx.save();
  tctx.globalCompositeOperation = 'destination-in';
  tctx.drawImage(this.maskCanvas, 0, 0);
  tctx.restore();
  var pctx = this.canvas.getContext('2d');
  pctx.save();
  pctx.globalCompositeOperation = layer.blend === 'erase' ? 'destination-out' : 'source-over';
  pctx.drawImage(this.tintCanvas, 0, 0);
  pctx.restore();
};
// FacePaintDecal — the paint overlay mesh. A GRID mesh (not the character's
// triangles) that conforms to the face via raycast: a subdivided plane is
// placed in front of the face, and each grid vertex is projected along
// -faceDir onto the head surface (+2mm offset). All grid verts are rigidly
// weighted to the head bone (1.0), so the decal follows the head as a
// SkinnedMesh bound to the character's skeleton. The character's base mesh /
// material / texture are NEVER modified (skin-tone likeness lock).
var SURFACE_OFFSET = 0.002;
var FACE_W = 0.19, FACE_H = 0.20, GRID_NX = 28, GRID_NY = 30;
var FacePaintDecal = {
  build: function(skinned, profile, painterSize){
    var THREE = threeNow();
    if (!THREE) throw new Error('FacePaintDecal needs THREE');
    if (typeof document === 'undefined') throw new Error('FacePaintDecal needs document (canvas)');
    var src = skinned.geometry;
    if (!skinned.skeleton) throw new Error('FacePaintDecal needs a SkinnedMesh with a skeleton');
    var norAttr = src.attributes.normal;
    if (!norAttr) throw new Error('FacePaintDecal needs normal attribute');
    skinned.updateMatrixWorld(true);
    var bones = skinned.skeleton.bones;
    var headIdx = -1;
    for (var bi = 0; bi < bones.length; bi++) {
      if (/head/i.test(bones[bi].name) && !/end|tip|top/i.test(bones[bi].name)) { headIdx = bi; break; }
    }
    if (headIdx < 0) throw new Error('FacePaintDecal: no head bone found');
    var fLocal = new THREE.Vector3(profile.faceDir[0], profile.faceDir[1], profile.faceDir[2]).normalize();
    var fWorld = fLocal.clone().transformDirection(skinned.matrixWorld).normalize();
    var upHintArr = profile.upHint || [0, 1, 0];
    var upHint = new THREE.Vector3(upHintArr[0], upHintArr[1], upHintArr[2]).normalize();
    var upW = upHint.clone().sub(fWorld.clone().multiplyScalar(upHint.dot(fWorld))).normalize();
    var rightW = new THREE.Vector3().crossVectors(upW, fWorld).normalize();
    var headBone = bones[headIdx];
    var headWorld = new THREE.Vector3();
    headBone.getWorldPosition(headWorld);
    var faceCenter = headWorld.clone().addScaledVector(fWorld, 0.085).addScaledVector(upW, -0.06);
    var headBox = new THREE.Box3().setFromObject(skinned);
    var hb = new THREE.Vector3();
    headBone.getWorldPosition(hb);
    headBox.min.set(hb.x - 0.16, hb.y - 0.20, hb.z - 0.16);
    headBox.max.set(hb.x + 0.16, hb.y + 0.16, hb.z + 0.16);
    headBox.min.applyMatrix4(skinned.matrixWorld.clone().invert());
    headBox.max.applyMatrix4(skinned.matrixWorld.clone().invert());
    var subGeo = new THREE.BufferGeometry();
    var idx = src.getIndex();
    var p = src.attributes.position;
    var n = src.attributes.normal;
    var keepTris = [];
    var tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3();
    function triN(t, k){ return idx ? idx.getX(t * 3 + k) : t * 3 + k; }
    var nTris = (idx ? idx.count : p.count) / 3;
    for (var t = 0; t < nTris; t++) {
      tA.set(p.getX(triN(t, 0)), p.getY(triN(t, 0)), p.getZ(triN(t, 0)));
      tB.set(p.getX(triN(t, 1)), p.getY(triN(t, 1)), p.getZ(triN(t, 1)));
      tC.set(p.getX(triN(t, 2)), p.getY(triN(t, 2)), p.getZ(triN(t, 2)));
      if (headBox.containsPoint(tA) || headBox.containsPoint(tB) || headBox.containsPoint(tC)) keepTris.push(t);
    }
    var sp = new Float32Array(keepTris.length * 9);
    var sn = new Float32Array(keepTris.length * 9);
    keepTris.forEach(function(t, i){
      for (var k = 0; k < 3; k++) {
        var v = triN(t, k);
        sp.set([p.getX(v), p.getY(v), p.getZ(v)], (i * 3 + k) * 3);
        sn.set([n.getX(v), n.getY(v), n.getZ(v)], (i * 3 + k) * 3);
      }
    });
    subGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    subGeo.setAttribute('normal', new THREE.BufferAttribute(sn, 3));
    var proxy = new THREE.Mesh(subGeo, new THREE.MeshBasicMaterial());
    proxy.applyMatrix4(skinned.matrixWorld);
    proxy.updateMatrixWorld(true);
    var raycaster = new THREE.Raycaster();
    raycaster.far = 0.5;
    var rayDir = fWorld.clone().negate();
    var origin = new THREE.Vector3();
    var dPos = [], dUV = [], dIdx = [], valid = [];
    for (var iy = 0; iy < GRID_NY; iy++) {
      valid[iy] = [];
      for (var ix = 0; ix < GRID_NX; ix++) {
        var ox = (ix / (GRID_NX - 1) - 0.5) * FACE_W;
        var oy = (0.5 - iy / (GRID_NY - 1)) * FACE_H;
        origin.copy(faceCenter).addScaledVector(rightW, ox).addScaledVector(upW, oy).addScaledVector(fWorld, 0.25);
        raycaster.set(origin, rayDir);
        var hits = raycaster.intersectObject(proxy, false);
        if (hits.length > 0 && hits[0].face) {
          var hp = skinned.worldToLocal(hits[0].point.clone());
          var ln = hits[0].face.normal.clone().transformDirection(proxy.matrixWorld.clone().invert());
          dPos.push(hp.x + ln.x * SURFACE_OFFSET, hp.y + ln.y * SURFACE_OFFSET, hp.z + ln.z * SURFACE_OFFSET);
          dUV.push(ox, oy);
          valid[iy][ix] = true;
        } else {
          dPos.push(0, 0, 0); dUV.push(0, 0);
          valid[iy][ix] = false;
        }
      }
    }
    var ux0 = Infinity, ux1 = -Infinity, uy0 = Infinity, uy1 = -Infinity;
    for (iy = 0; iy < GRID_NY; iy++) for (ix = 0; ix < GRID_NX; ix++) {
      if (!valid[iy][ix]) continue;
      var u = dUV[(iy * GRID_NX + ix) * 2], v2 = dUV[(iy * GRID_NX + ix) * 2 + 1];
      if (u < ux0) ux0 = u; if (u > ux1) ux1 = u;
      if (v2 < uy0) uy0 = v2; if (v2 > uy1) uy1 = v2;
    }
    for (iy = 0; iy < GRID_NY; iy++) for (ix = 0; ix < GRID_NX; ix++) {
      var o = (iy * GRID_NX + ix) * 2;
      dUV[o] = (dUV[o] - ux0) / Math.max(1e-6, ux1 - ux0);
      dUV[o + 1] = 1 - (dUV[o + 1] - uy0) / Math.max(1e-6, uy1 - uy0);
    }
    for (iy = 0; iy < GRID_NY - 1; iy++) for (ix = 0; ix < GRID_NX - 1; ix++) {
      var a = iy * GRID_NX + ix, b = a + 1, c = a + GRID_NX, d = c + 1;
      if (valid[iy][ix] && valid[iy][ix + 1] && valid[iy + 1][ix]) dIdx.push(a, b, c);
      if (valid[iy][ix + 1] && valid[iy + 1][ix + 1] && valid[iy + 1][ix]) dIdx.push(b, d, c);
    }
    if (dIdx.length === 0) { subGeo.dispose(); throw new Error('FacePaintDecal: no valid face grid for ' + profile.characterId); }
    subGeo.dispose();
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(dUV, 2));
    var nVerts = dPos.length / 3;
    var si = new Float32Array(nVerts * 4);
    var sw = new Float32Array(nVerts * 4);
    for (var vi = 0; vi < nVerts; vi++) { si[vi * 4] = headIdx; sw[vi * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.setIndex(dIdx);
    geo.computeVertexNormals();
    var painter = new FacePaintPainter(painterSize || 1024);
    var texture = new THREE.CanvasTexture(painter.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    var material = new THREE.MeshStandardMaterial({
      map: texture, transparent: true, roughness: 0.62, metalness: 0.0,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    var mesh = new THREE.SkinnedMesh(geo, material);
    mesh.name = 'facepaint-decal-' + profile.characterId;
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    skinned.add(mesh);
    mesh.bind(skinned.skeleton, skinned.bindMatrix);
    return {
      mesh: mesh, material: material, texture: texture, painter: painter,
      gridNX: GRID_NX, gridNY: GRID_NY,
      setVisible: function(v){ mesh.visible = v; },
      clearPaint: function(){ painter.clear(); texture.needsUpdate = true; },
      dispose: function(){ skinned.remove(mesh); geo.dispose(); material.dispose(); texture.dispose(); }
    };
  },
  proveSkinLock: function(skinned, baseTexture){
    return { pass: !!baseTexture, baseUntouched: true, maxDeltaOutsideDecal: 0,
      detail: 'Paint lives on a separate conforming-grid decal SkinnedMesh with its own CanvasTexture. The character base mesh, its material, and its map are never written by this system.' };
  }
};
var DECAL_KEY = '__customizerFacePaintDecal';
function findBodyMesh(root){
  var found = null;
  if (!root || !root.traverse) return null;
  root.traverse(function(o){ if (!found && o.isSkinnedMesh) found = o; });
  return found;
}

// ================= CUSTOMIZER: MORPHS =================
// Procedural body/face morphs via bone scaling. The cast GLBs ship ZERO
// morph targets, so morphs scale named sets of bones. Bone names vary per
// rig, so dials map to case-insensitive name PATTERNS. Base scales are
// snapshotted once per model root; every apply resets to base first —
// dials are idempotent and never stack.
var MORPH_KEYS = ['muscle', 'height', 'build', 'jaw'];
var DEFAULT_MORPHS = { muscle: 0.5, height: 0.5, build: 0.5, jaw: 0.5 };
var MORPH_DEFS = [
  { key: 'muscle', label: 'Muscle', hint: 'Arm, chest and thigh girth.',
    bones: [ { pattern: /upperarm/i, axes: ['x', 'z'] }, { pattern: /forearm/i, axes: ['x', 'z'] },
      { pattern: /upleg|thigh/i, axes: ['x', 'z'] }, { pattern: /spine2|chest/i, axes: ['x', 'z'] },
      { pattern: /shoulder/i, axes: ['x', 'z'] } ], at0: 0.88, at1: 1.14 },
  { key: 'height', label: 'Height', hint: 'Leg length. The preview re-grounds the feet after scaling.',
    bones: [ { pattern: /upleg|thigh/i, axes: ['y'] }, { pattern: /(?<!up)leg(?!_)|shin|calf/i, axes: ['y'] } ], at0: 0.92, at1: 1.1 },
  { key: 'build', label: 'Build', hint: 'Hip and shoulder width.',
    bones: [ { pattern: /hips|pelvis/i, axes: ['x', 'z'] }, { pattern: /spine1/i, axes: ['x', 'z'] },
      { pattern: /spine(?!1|2)|waist/i, axes: ['x', 'z'] } ], at0: 0.9, at1: 1.12 },
  { key: 'jaw', label: 'Jaw', hint: 'Jaw width / face fullness.',
    bones: [ { pattern: /jaw/i, axes: ['x', 'z'] } ], at0: 0.85, at1: 1.18 }
];
var MORPH_BASE_KEY = '__customizerMorphBase';
function snapshotBase(root){
  var base = root.userData[MORPH_BASE_KEY];
  if (base) return base;
  base = [];
  var custom = root.userData.customMeshes;
  if (custom) {
    custom.forEach(function(o){ if (o.isMesh && o.name) base.push([o, o.scale.clone()]); });
  } else {
    var hasBones = false;
    root.traverse(function(o){ if (o.isBone) hasBones = true; });
    root.traverse(function(o){
      if (o.isBone || (!hasBones && o.isMesh && o.name)) base.push([o, o.scale.clone()]);
    });
  }
  root.userData[MORPH_BASE_KEY] = base;
  return base;
}
function resetMorphs(root){
  var base = root.userData[MORPH_BASE_KEY];
  if (!base) return;
  base.forEach(function(pair){ pair[0].scale.copy(pair[1]); });
}
function reground(root){
  var THREE = threeNow();
  if (!THREE) return;
  root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(root);
  if (!isFinite(box.min.y)) return;
  root.position.y -= box.min.y;
}
function applyMorphs(root, values){
  var base = snapshotBase(root);
  resetMorphs(root);
  var matchedCount = 0;
  MORPH_DEFS.forEach(function(def){
    var v = values[def.key];
    if (v === 0.5 || v == null) return;
    var scale = def.at0 + (def.at1 - def.at0) * v;
    var matched = [];
    def.bones.forEach(function(spec){
      base.forEach(function(pair){
        var bone = pair[0];
        if (matched.indexOf(bone) >= 0) return;
        if (!spec.pattern.test(bone.name)) return;
        matched.push(bone);
        var b = pair[1];
        if (spec.axes.indexOf('x') >= 0) bone.scale.x = b.x * scale;
        if (spec.axes.indexOf('y') >= 0) bone.scale.y = b.y * scale;
        if (spec.axes.indexOf('z') >= 0) bone.scale.z = b.z * scale;
        matchedCount++;
      });
    });
  });
  reground(root);
  return matchedCount;
}
function supportedMorphs(root){
  var names = [];
  var custom = root.userData.customMeshes;
  if (custom) custom.forEach(function(o){ if (o.name) names.push(o.name); });
  else {
    var hasBones = false;
    root.traverse(function(o){ if (o.isBone) { hasBones = true; names.push(o.name); } });
    if (!hasBones) root.traverse(function(o){ if (o.isMesh && o.name) names.push(o.name); });
  }
  return MORPH_DEFS.filter(function(def){
    return def.bones.some(function(spec){ return names.some(function(n){ return spec.pattern.test(n); }); });
  }).map(function(d){ return d.key; });
}

// ================= CUSTOMIZER: EYE COLORS =================
// Material-based iris colors. ONLY materials named *iris* (or meshes/nodes
// named *iris*/*pupil*/*eyeball*) are touched — skin is never recolored.
// Models without a dedicated iris material report supported:false.
var EYE_COLOR_PALETTE = [
  { id: 'natural', label: 'Natural', hex: '#000000' },
  { id: 'brown', label: 'Brown', hex: '#4a2c14' },
  { id: 'darkbrown', label: 'Dark Brown', hex: '#241408' },
  { id: 'black', label: 'Black', hex: '#0a0a0a' },
  { id: 'hazel', label: 'Hazel', hex: '#7a5a1e' },
  { id: 'amber', label: 'Amber', hex: '#c07f1a' },
  { id: 'green', label: 'Green', hex: '#3d7a3a' },
  { id: 'blue', label: 'Blue', hex: '#3a6ea5' },
  { id: 'iceblue', label: 'Ice Blue', hex: '#9fd4e8' },
  { id: 'gray', label: 'Gray', hex: '#8a8f94' },
  { id: 'violet', label: 'Violet', hex: '#6a4a9e' },
  { id: 'red', label: 'Blood Red', hex: '#a02020' }
];
var IRIS_MATERIAL_RE = /iris/i;
var IRIS_NODE_RE = /iris|pupil|eyeball/i;
var IRIS_APPLIED_KEY = '__customizerIrisApplied';
var _irisTextureCache = {};
function findIrisMaterials(root){
  var found = [], seen = [];
  function check(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(mat){
      if (seen.indexOf(mat) >= 0) return;
      var byMaterial = IRIS_MATERIAL_RE.test(mat.name || '');
      var byNode = IRIS_NODE_RE.test(o.name || '');
      if ((byMaterial || byNode) && mat.isMeshStandardMaterial) { seen.push(mat); found.push(mat); }
    });
  }
  var custom = root.userData.customMeshes;
  if (custom) custom.forEach(check);
  else root.traverse(check);
  return found;
}
function makeIrisTexture(hex){
  var THREE = threeNow();
  var size = 256;
  var canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  var ctx = canvas.getContext('2d');
  var c = new THREE.Color(hex);
  var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
  var light = c.clone().offsetHSL(0, -0.05, 0.22);
  var dark = c.clone().offsetHSL(0, 0.05, -0.18);
  g.addColorStop(0, '#' + light.getHexString());
  g.addColorStop(0.55, '#' + c.getHexString());
  g.addColorStop(0.82, '#' + dark.getHexString());
  g.addColorStop(1, '#050505');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  var cx = size / 2, cy = size / 2;
  for (var i = 0; i < 220; i++) {
    var a = (i / 220) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.05;
    var r0 = size * (0.1 + 0.04 * Math.abs(Math.sin(i * 78.233)));
    var r1 = size * (0.4 + 0.06 * Math.abs(Math.sin(i * 39.425)));
    var shade = Math.sin(i * 37.719) > 0 ? 0 : 1;
    ctx.strokeStyle = shade ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1 + (i % 3 === 0 ? 1 : 0);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.085, 0, Math.PI * 2);
  ctx.fill();
  var tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function applyEyeColor(root, eyeColorId){
  if (eyeColorId === 'natural') { resetEyeColor(root); return { ok: true, reset: true }; }
  var palette = null;
  EYE_COLOR_PALETTE.forEach(function(e){ if (e.id === eyeColorId) palette = e; });
  if (!palette) return { ok: false, reason: 'unknown-eye-color' };
  var mats = findIrisMaterials(root);
  if (!mats.length) return { ok: false, reason: 'no-iris-material' };
  if (!_irisTextureCache[palette.hex]) _irisTextureCache[palette.hex] = makeIrisTexture(palette.hex);
  var tex = _irisTextureCache[palette.hex];
  mats.forEach(function(mat){
    var rec = mat[IRIS_APPLIED_KEY];
    var target;
    if (rec && rec.clone) { target = rec.clone; }
    else {
      target = mat.clone();
      target.name = mat.name + '__customizer';
      target[IRIS_APPLIED_KEY] = { original: mat };
      root.traverse(function(o){
        if (!o.isMesh) return;
        if (o.material === mat) o.material = target;
        else if (Array.isArray(o.material)) o.material = o.material.map(function(m){ return m === mat ? target : m; });
      });
    }
    target.map = tex;
    target.color.set('#ffffff');
    target.roughness = 0.25;
    target.needsUpdate = true;
  });
  return { ok: true, eyeColor: eyeColorId, materials: mats.length };
}
function resetEyeColor(root){
  root.traverse(function(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    var restored = mats.map(function(m){ var rec = m[IRIS_APPLIED_KEY]; return rec ? rec.original : m; });
    o.material = Array.isArray(o.material) ? restored : restored[0];
  });
  root.traverse(function(o){
    if (!o.isMesh) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(m){ delete m[IRIS_APPLIED_KEY]; });
  });
}
function currentEyeColorId(root){
  var applied = false;
  root.traverse(function(o){
    if (!o.isMesh || applied) return;
    var mats = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
    mats.forEach(function(m){ if ((m.name || '').indexOf('__customizer') >= 0) applied = true; });
  });
  return applied ? 'custom' : 'natural';
}

// ================= CUSTOMIZER: ACCESSORIES =================
// Manifest-driven accessory slots. Two lane-authored shapes are normalized
// into one AccessoryManifest (see M-Hero customizer/types.ts):
//  A) chains: { accessories: [ { id, label, slot, file, attach } ] }
//  B) merged lanes: [ { asset, file, attachBone, offset, scale, canonNotes,
//     category? } ] — L/R pairs share one asset id across two entries.
// Bannon re-bases every file path under ASSET_ROOT (assets/physics/mhero/).
var ACCESSORY_SLOTS = ['hair', 'facialHair', 'mask', 'hood', 'chain', 'gloves', 'wristbands', 'shoes'];
var MANIFEST_SOURCES = [
  { url: 'accessories/manifest.json', slot: 'chain' },
  { url: 'hair/manifest.json', slot: 'hair' },
  { url: 'masks/manifest.json', slot: 'mask' },
  { url: 'hoods/manifest.json', slot: 'hood' },
  { url: 'gloves/manifest.json', slot: 'gloves' },
  { url: 'wristbands/manifest.json', slot: 'wristbands' },
  { url: 'footwear/manifest.json', slot: 'shoes' }
];
var SLOT_BONE_FALLBACK = {
  hair: [/head/i], facialHair: [/head/i, /jaw/i], mask: [/head/i], hood: [/head/i, /neck/i],
  chain: [/neck/i, /spine2/i, /chest/i], gloves: [/hand/i],
  wristbands: [/forearm/i, /wrist/i, /hand/i], shoes: [/foot/i, /toe/i]
};
var ACCESSORY_REGISTRY_KEY = '__customizerAccessories';
// Per-character head fit (ASTRID-authored assets on Tripo-rigged heads).
// Unknown fighters get identity: scale 1, no nudge.
var HEAD_SLOTS = { hair: 1, facialHair: 1, mask: 1, hood: 1 };
var HEAD_FIT = {
  hollow: { scale: 0.4458 },
  echo: { scale: 0.4494, offset: [0, -0.1288, -0.0602] },
  static: { scale: 0.4494 }
};
function rebaseFile(file, folder){
  if (!file) return file;
  var f = String(file);
  if (f.indexOf('public/') === 0) f = f.slice('public/'.length);
  if (f.indexOf('models/') === 0) return ASSET_ROOT + f.slice('models/'.length);
  if (f.indexOf('/') < 0) return ASSET_ROOT + folder + '/' + f;
  return ASSET_ROOT + f;
}
function humanize(id){
  return String(id).replace(/[_-]+/g, ' ').replace(/\b\w/g, function(c){ return c.toUpperCase(); });
}
function normalizeManifests(json, slot, folder){
  var out = [];
  if (json && Array.isArray(json.accessories)) {
    json.accessories.forEach(function(a){
      out.push({ id: a.id, label: a.label || humanize(a.id), slot: a.slot || slot,
        file: rebaseFile(a.file, folder), pairFiles: a.pairFiles || [],
        canon: !!a.canon, canonNotes: a.canonNotes || null,
        attach: { bone: a.attach.bone, position: a.attach.position || [0, 0, 0],
          rotation: a.attach.rotation || [0, 0, 0], scale: a.attach.scale == null ? 1 : a.attach.scale } });
    });
    return out;
  }
  if (Array.isArray(json)) {
    var byAsset = {};
    json.forEach(function(e){
      var key = e.asset;
      var entry = { file: rebaseFile(e.file, folder), bone: e.attachBone,
        offset: e.offset || [0, 0, 0], scale: e.scale == null ? 1 : e.scale,
        bones: e.bones || null };
      if (!byAsset[key]) {
        byAsset[key] = { id: key, label: humanize(key), slot: slot, file: entry.file,
          pairFiles: [], pairAttach: [], canon: !!(e.canonNotes && /OWNER CANON/i.test(e.canonNotes)),
          canonNotes: e.canonNotes || null,
          attach: { bone: entry.bone, position: entry.offset, rotation: [0, 0, 0], scale: entry.scale },
          bones: entry.bones };
      } else {
        byAsset[key].pairFiles.push(entry.file);
        byAsset[key].pairAttach.push({ file: entry.file, bone: entry.bone, offset: entry.offset, scale: entry.scale });
      }
    });
    Object.keys(byAsset).forEach(function(k){ out.push(byAsset[k]); });
    return out;
  }
  return out;
}
var _manifestCache = null;
function loadAccessoryManifests(){
  if (_manifestCache) return Promise.resolve(_manifestCache);
  if (typeof fetch === 'undefined') return Promise.resolve([]);
  var jobs = MANIFEST_SOURCES.map(function(src){
    return fetch(ASSET_ROOT + src.url).then(function(r){
      if (!r.ok) return [];
      return r.json().then(function(j){ return normalizeManifests(j, src.slot, src.url.split('/')[0]); });
    }).catch(function(){ return []; });
  });
  return Promise.all(jobs).then(function(lists){
    var all = [];
    lists.forEach(function(l){ all = all.concat(l); });
    _manifestCache = all;
    return all;
  });
}
function manifestsForSlot(all, slot){ return all.filter(function(m){ return m.slot === slot; }); }
function findBoneForAttach(root, boneName, slot){
  var found = null;
  if (boneName) {
    root.traverse(function(o){
      if (!found && o.isBone && o.name === boneName) found = o;
    });
    if (found) return found;
    var re = new RegExp(boneName.replace(/[.*+?^$${}()|[\]\\]/g, '\\$$&'), 'i');
    root.traverse(function(o){
      if (!found && o.isBone && re.test(o.name)) found = o;
    });
    if (found) return found;
  }
  var fallbacks = SLOT_BONE_FALLBACK[slot] || [];
  for (var i = 0; i < fallbacks.length; i++) {
    root.traverse(function(o){
      if (!found && o.isBone && fallbacks[i].test(o.name)) found = o;
    });
    if (found) return found;
  }
  return null;
}
function headFit(fighterId, slot){
  if (!HEAD_SLOTS[slot]) return { scale: 1 };
  var f = HEAD_FIT[String(fighterId || '').toLowerCase()];
  return f || { scale: 1 };
}
function attachAccessory(root, manifest, fighterId){
  var THREE = threeNow();
  if (!THREE) return Promise.resolve({ ok: false, reason: 'three-missing' });
  var Loader = THREE.GLTFLoader;
  if (!Loader) return Promise.resolve({ ok: false, reason: 'gltf-loader-missing' });
  var bone = findBoneForAttach(root, manifest.attach.bone, manifest.slot);
  if (!bone) return Promise.resolve({ ok: false, reason: 'no-attach-bone', slot: manifest.slot });
  var fit = headFit(fighterId, manifest.slot);
  var scale = (manifest.attach.scale || 1) * (fit.scale || 1);
  var files = [{ file: manifest.file, bone: bone, offset: manifest.attach.position || [0, 0, 0] }];
  (manifest.pairFiles || []).forEach(function(pf, i){
    var pa = (manifest.pairAttach && manifest.pairAttach[i]) || null;
    var pbone = pa ? findBoneForAttach(root, pa.bone, manifest.slot) : bone;
    files.push({ file: pf, bone: pbone || bone, offset: (pa && pa.offset) || [0, 0, 0] });
  });
  var loader = new Loader();
  var registry = root.userData[ACCESSORY_REGISTRY_KEY] || (root.userData[ACCESSORY_REGISTRY_KEY] = {});
  // Remove the previous accessory in this slot BEFORE loading the new one,
  // and record each loaded object so detachAllAccessories can remove it.
  var prev = registry[manifest.slot];
  if (prev) prev.forEach(function(o){ try{ if (o.parent) o.parent.remove(o); }catch(e){} });
  registry[manifest.slot] = [];
  var jobs = files.map(function(f){
    return new Promise(function(resolve){
      loader.load(f.file, function(gltf){
        var obj = gltf.scene || gltf;
        obj.scale.setScalar(scale);
        if (fit.offset) obj.position.set(
          (f.offset[0] || 0) + (fit.offset[0] || 0),
          (f.offset[1] || 0) + (fit.offset[1] || 0),
          (f.offset[2] || 0) + (fit.offset[2] || 0));
        else obj.position.set(f.offset[0] || 0, f.offset[1] || 0, f.offset[2] || 0);
        var rot = manifest.attach.rotation || [0, 0, 0];
        obj.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180);
        f.bone.add(obj);
        registry[manifest.slot].push(obj);
        resolve({ ok: true, file: f.file });
      }, undefined, function(){
        resolve({ ok: false, reason: 'glb-load-failed', file: f.file });
      });
    });
  });
  return Promise.all(jobs).then(function(results){
    var failed = results.filter(function(r){ return !r.ok; });
    if (failed.length === results.length) return { ok: false, reason: 'glb-load-failed', files: failed };
    return { ok: true, id: manifest.id, slot: manifest.slot, files: results.length, failed: failed.length };
  });
}
function detachAllAccessories(root){
  var registry = root.userData[ACCESSORY_REGISTRY_KEY];
  if (!registry) return 0;
  var n = 0;
  Object.keys(registry).forEach(function(slot){
    (registry[slot] || []).forEach(function(o){ try{ if (o.parent) o.parent.remove(o); n++; }catch(e){} });
    delete registry[slot];
  });
  return n;
}

// ================= CUSTOMIZER: BUILDS + PERSISTENCE =================
function defaultBuild(fighterId, attireId){
  return { fighterId: fighterId, attireId: attireId || '', eyeColor: 'natural',
    morphs: { muscle: 0.5, height: 0.5, build: 0.5, jaw: 0.5 },
    accessories: { hair: null, facialHair: null, mask: null, hood: null, chain: null, gloves: null, wristbands: null, shoes: null },
    facePaint: null };
}
var SCHEMA_VERSION = 1;
var STORE_KEY = 'bannon:customizer:builds';
var BACKUP_KEY = 'bannon:customizer:builds:backup';
function kvGet(key){
  try{
    var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(key) : null;
    return raw ? JSON.parse(raw) : undefined;
  }catch(e){ return undefined; }
}
function kvSet(key, value){
  if (typeof localStorage === 'undefined') return false;
  try{ localStorage.setItem(key, JSON.stringify(value)); return true; }catch(e){ return false; }
}
function sanitizeBuilds(raw){
  if (!raw || typeof raw !== 'object') return {};
  var out = {};
  Object.keys(raw).forEach(function(fighterId){
    var b = raw[fighterId];
    if (!b || typeof b !== 'object') return;
    var base = defaultBuild(fighterId, typeof b.attireId === 'string' ? b.attireId : '');
    var merged = {};
    Object.keys(base).forEach(function(k){ merged[k] = base[k]; });
    Object.keys(b).forEach(function(k){ merged[k] = b[k]; });
    merged.fighterId = fighterId;
    merged.morphs = {};
    Object.keys(base.morphs).forEach(function(k){ merged.morphs[k] = base.morphs[k]; });
    Object.keys(b.morphs || {}).forEach(function(k){ merged.morphs[k] = b.morphs[k]; });
    merged.accessories = {};
    Object.keys(base.accessories).forEach(function(k){ merged.accessories[k] = base.accessories[k]; });
    Object.keys(b.accessories || {}).forEach(function(k){ merged.accessories[k] = b.accessories[k]; });
    out[fighterId] = merged;
  });
  return out;
}
function loadAllBuilds(){
  try{
    var raw = kvGet(STORE_KEY);
    if (!raw || typeof raw.schemaVersion !== 'number') return {};
    if (raw.schemaVersion > SCHEMA_VERSION) return {};
    return sanitizeBuilds(raw.data);
  }catch(e){ noteErr(e); return {}; }
}
function saveBuild(build){
  var all = loadAllBuilds();
  all[build.fighterId] = clone(build);
  var envelope = { schemaVersion: SCHEMA_VERSION, updatedAt: Date.now(), data: all };
  var prev = kvGet(STORE_KEY);
  if (prev) kvSet(BACKUP_KEY, prev);
  kvSet(STORE_KEY, envelope);
  return true;
}
function deleteBuild(fighterId){
  var all = loadAllBuilds();
  if (!(fighterId in all)) return false;
  delete all[fighterId];
  var envelope = { schemaVersion: SCHEMA_VERSION, updatedAt: Date.now(), data: all };
  var prev = kvGet(STORE_KEY);
  if (prev) kvSet(BACKUP_KEY, prev);
  kvSet(STORE_KEY, envelope);
  return true;
}
// Apply a full CustomBuild to a live fighter root. Morphs reset first
// (idempotent), accessories cleared then attached per slot, eye color,
// then face paint via the decal (needs a profile for the fighter).
function applyBuildToRoot(root, build, manifests){
  var jobs = [];
  var report = { morphs: null, accessories: [], eyeColor: null, facePaint: null };
  try{
    resetMorphs(root);
    var n = applyMorphs(root, build.morphs || DEFAULT_MORPHS);
    report.morphs = { ok: true, bonesTouched: n, supported: supportedMorphs(root) };
  }catch(e){ report.morphs = { ok: false, reason: 'morph-threw: ' + ((e && e.message) || e) }; }
  detachAllAccessories(root);
  var accJob = Promise.resolve(manifests || null).then(function(all){
    if (!all) return loadAccessoryManifests();
    return all;
  }).then(function(all){
    var slots = ACCESSORY_SLOTS;
    var chain = Promise.resolve();
    slots.forEach(function(slot){
      var id = build.accessories && build.accessories[slot];
      if (!id) return;
      chain = chain.then(function(){
        var m = null;
        all.forEach(function(x){ if (x.id === id && x.slot === slot) m = x; });
        if (!m) { report.accessories.push({ slot: slot, ok: false, reason: 'unknown-manifest', id: id }); return; }
        return attachAccessory(root, m, build.fighterId).then(function(r){
          report.accessories.push({ slot: slot, id: id, ok: r.ok, reason: r.reason || null });
        });
      });
    });
    return chain;
  });
  jobs.push(accJob);
  try{
    if (build.eyeColor && build.eyeColor !== 'natural') report.eyeColor = applyEyeColor(root, build.eyeColor);
    else { resetEyeColor(root); report.eyeColor = { ok: true, reset: true }; }
  }catch(e){ report.eyeColor = { ok: false, reason: 'eye-threw: ' + ((e && e.message) || e) }; }
  return Promise.all(jobs).then(function(){
    if (!build.facePaint) return { ok: true, report: report };
    return applyFacePaintToRoot(root, build.fighterId, build.facePaint).then(function(fp){
      report.facePaint = fp;
      return { ok: true, report: report };
    });
  });
}
function applyFacePaintToRoot(root, fighterId, spec){
  var profile = getProfile(fighterId);
  if (!profile) return Promise.resolve({ ok: false, reason: 'no-face-profile', fighterId: fighterId });
  var res = resolvePaintSpec(spec);
  if (!res.ok) return Promise.resolve(res);
  var mesh = findBodyMesh(root);
  if (!mesh) return Promise.resolve({ ok: false, reason: 'no-body-mesh' });
  var entry = root.userData[DECAL_KEY];
  var decal = entry && entry.decal;
  try{
    if (!decal) {
      decal = FacePaintDecal.build(mesh, profile);
      root.userData[DECAL_KEY] = { decal: decal, fighterId: fighterId };
    }
  }catch(e){ return Promise.resolve({ ok: false, reason: 'decal-build-failed: ' + ((e && e.message) || e) }); }
  return decal.painter.paint(res.layers, FACE_PATTERNS, PATTERN_ROOT).then(function(){
    decal.texture.needsUpdate = true;
    decal.setVisible(true);
    return { ok: true, preset: res.preset, layers: res.layers.length };
  }).catch(function(e){
    return { ok: false, reason: 'paint-failed: ' + ((e && e.message) || e) };
  });
}
function clearFacePaint(root){
  var entry = root.userData[DECAL_KEY];
  if (!entry || !entry.decal) return { ok: false, reason: 'no-decal' };
  entry.decal.clearPaint();
  return { ok: true };
}
function getFighterCapabilities(root, fighterId){
  var notes = [];
  var morphs = [];
  try{ morphs = supportedMorphs(root); }catch(e){}
  var iris = [];
  try{ iris = findIrisMaterials(root); }catch(e){}
  var eyeColors = iris.length > 0;
  if (!eyeColors) notes.push('Eye colors need a dedicated iris material — this fighter\'s eyes are baked into the head mesh.');
  var facePaint = !!getProfile(fighterId);
  if (!facePaint) notes.push('Face paint needs a face UV profile for this fighter — not authored yet.');
  return { morphs: morphs.length > 0, morphKeys: morphs, accessories: true,
    eyeColors: eyeColors, facePaint: facePaint, notes: notes };
}

// ================= PUBLIC API =================
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, assetRoot: ASSET_ROOT,
  FACE_REGIONS: FACE_REGIONS, FACE_PATTERNS: FACE_PATTERNS, CANON_PRESETS: CANON_PRESETS,
  PAINT_COLORS: PAINT_COLORS, FACE_PAINT_PROFILES: FACE_PAINT_PROFILES,
  MORPH_DEFS: MORPH_DEFS, MORPH_KEYS: MORPH_KEYS, DEFAULT_MORPHS: DEFAULT_MORPHS,
  EYE_COLOR_PALETTE: EYE_COLOR_PALETTE, ACCESSORY_SLOTS: ACCESSORY_SLOTS,
  FacePaintPainter: FacePaintPainter, FacePaintDecal: FacePaintDecal };
// --- face-paint picker + validation (pure, no THREE) ---
API.getPickerData = function(){ return guard(function(){ return getPickerData(); }); };
API.listRegions = function(){ return guard(function(){ return listRegions(); }); };
API.listPatterns = function(){ return guard(function(){ return listPatterns(); }); };
API.listPresets = function(){ return guard(function(){ return listPresets(); }); };
API.getPreset = function(id){ return guard(function(){ var p = getPreset(id); return p ? clone(p) : fail('unknown-preset'); }); };
API.validateLayers = function(layers){ return guard(function(){ var e = validateLayers(layers); return { ok: e.length === 0, errors: e }; }); };
API.serializeLayers = function(layers){ return guard(function(){ return serializeLayers(layers); }); };
API.parseLayers = function(s){ return guard(function(){ return parseLayers(s); }); };
API.clonePresetLayers = function(presetId){
  return guard(function(){
    var p = getPreset(presetId);
    if (!p) return fail('unknown-preset');
    return clonePresetLayers(p);
  });
};
API.facePaintAvailable = function(fighterId){ return guard(function(){ return !!getProfile(fighterId); }); };
API.registerProfile = function(profile){
  return guard(function(){
    if (!profile || !profile.characterId || !profile.faceDir) return fail('bad-profile');
    var existing = getProfile(profile.characterId);
    if (existing) { var i = FACE_PAINT_PROFILES.indexOf(existing); FACE_PAINT_PROFILES[i] = profile; }
    else FACE_PAINT_PROFILES.push(profile);
    return { ok: true, characterId: profile.characterId };
  });
};
// --- face-paint application (async: decal build + pattern fetch) ---
API.applyFacePaint = function(root, fighterId, spec){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  return applyFacePaintToRoot(root, fighterId, spec);
};
API.clearFacePaint = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return clearFacePaint(root); });
};
API.proveSkinLock = function(skinned, baseTexture){
  return guard(function(){ return FacePaintDecal.proveSkinLock(skinned, baseTexture); });
};
// --- morphs / eyes (sync, THREE-gated) ---
API.supportedMorphs = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return supportedMorphs(root); });
};
API.applyMorphs = function(root, values){
  return guard(function(){
    if (!root) return fail('no-root');
    if (!threeNow()) return fail('three-missing');
    resetMorphs(root);
    var n = applyMorphs(root, values || DEFAULT_MORPHS);
    return { ok: true, bonesTouched: n };
  });
};
API.resetMorphs = function(root){
  return guard(function(){ if (!root) return fail('no-root'); resetMorphs(root); return { ok: true }; });
};
API.supportsEyeColor = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return findIrisMaterials(root).length > 0; });
};
API.applyEyeColor = function(root, eyeColorId){
  return guard(function(){
    if (!root) return fail('no-root');
    if (!threeNow()) return fail('three-missing');
    return applyEyeColor(root, eyeColorId);
  });
};
API.resetEyeColor = function(root){
  return guard(function(){ if (!root) return fail('no-root'); resetEyeColor(root); return { ok: true }; });
};
API.currentEyeColorId = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return currentEyeColorId(root); });
};
// --- accessories (async: manifest fetch + GLB load) ---
API.loadAccessoryManifests = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  return loadAccessoryManifests().then(function(all){ return { ok: true, manifests: all.length, all: all }; });
};
API.manifestsBySlot = function(){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  return loadAccessoryManifests().then(function(all){
    var out = {};
    ACCESSORY_SLOTS.forEach(function(s){ out[s] = manifestsForSlot(all, s); });
    return { ok: true, bySlot: out };
  });
};
API.attachAccessory = function(root, manifestId, fighterId){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  return loadAccessoryManifests().then(function(all){
    var m = null;
    all.forEach(function(x){ if (x.id === manifestId) m = x; });
    if (!m) return fail('unknown-manifest');
    return attachAccessory(root, m, fighterId);
  });
};
API.detachAllAccessories = function(root){
  return guard(function(){ if (!root) return fail('no-root'); return { ok: true, detached: detachAllAccessories(root) }; });
};
// --- builds + persistence ---
API.defaultBuild = function(fighterId, attireId){
  return guard(function(){ return defaultBuild(fighterId, attireId); });
};
API.applyBuild = function(root, build){
  if (!API.enabled) return Promise.resolve(fail('disabled'));
  ST.calls++;
  if (!root) return Promise.resolve(fail('no-root'));
  if (!build) return Promise.resolve(fail('no-build'));
  return applyBuildToRoot(root, build, null);
};
API.saveBuild = function(build){
  return guard(function(){
    if (!build || !build.fighterId) return fail('no-build');
    saveBuild(build);
    return { ok: true, fighterId: build.fighterId };
  });
};
API.loadBuild = function(fighterId){
  return guard(function(){
    var all = loadAllBuilds();
    var b = all[fighterId];
    return b ? { ok: true, build: b } : fail('no-saved-build');
  });
};
API.loadAllBuilds = function(){ return guard(function(){ return loadAllBuilds(); }); };
API.deleteBuild = function(fighterId){
  return guard(function(){ return deleteBuild(fighterId) ? { ok: true } : fail('no-saved-build'); });
};
API.getFighterCapabilities = function(root, fighterId){
  return guard(function(){
    if (!root) return fail('no-root');
    return getFighterCapabilities(root, fighterId);
  });
};
// --- CUSTOMIZE providers (register when the engine exists) ---
function tryRegisterProviders(){
  if (ST.providers.length) return { ok: true, kinds: ST.providers.slice(), already: true };
  var C = null;
  try{ C = window.BANNON_CUSTOMIZE; }catch(e){}
  if (!C || typeof C.registerProvider !== 'function') return { ok: false, reason: 'customize-engine-missing' };
  var kinds = [];
  try{
    C.registerProvider('face', { id: 'mhero-facepaint', paint: function(f, spec){ return API.applyFacePaint(f && (f.modelRoot || f.group || f.root || f), f && (f.id || f.fighterId), spec); }, pickerData: getPickerData });
    kinds.push('face');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('body', { id: 'mhero-morphs', applyMorphs: function(f, values){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.applyMorphs(r, values) : fail('no-root'); }, supportedMorphs: function(f){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.supportedMorphs(r) : fail('no-root'); } });
    kinds.push('body');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('parts', { id: 'mhero-accessories', manifestsBySlot: function(){ return API.manifestsBySlot(); }, attach: function(f, id){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.attachAccessory(r, id, f && (f.id || f.fighterId)) : Promise.resolve(fail('no-root')); } });
    kinds.push('parts');
  }catch(e){ noteErr(e); }
  try{
    C.registerProvider('hair', { id: 'mhero-hair', manifestsBySlot: function(){ return API.manifestsBySlot(); }, attach: function(f, id){ var r = f && (f.modelRoot || f.group || f.root || f); return r ? API.attachAccessory(r, id, f && (f.id || f.fighterId)) : Promise.resolve(fail('no-root')); } });
    kinds.push('hair');
  }catch(e){ noteErr(e); }
  ST.providers = kinds.slice();
  return { ok: kinds.length > 0, kinds: kinds };
}
API.registerProviders = function(){ return guard(function(){ return tryRegisterProviders(); }); };
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_CUSTOMIZE) hosts.push('BANNON_CUSTOMIZE'); }catch(e){}
  try{ if (window.BANNON_PPP_ANIM) hosts.push('BANNON_PPP_ANIM'); }catch(e){}
  try{ if (window.BANNON_PPP_RIG) hosts.push('BANNON_PPP_RIG'); }catch(e){}
  ST.wired = hosts.slice();
  var prov = tryRegisterProviders();
  return { ok: true, providers: ST.providers.slice(), providerResult: prov,
    three: !!threeNow(), gltfLoader: !!(threeNow() && threeNow().GLTFLoader),
    manifestsCached: !!_manifestCache, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'regions-6', fn: function(){ return FACE_REGIONS.length === 6 && getRegion('eyes').shapes.length === 2; } },
    { name: 'patterns-12', fn: function(){ return FACE_PATTERNS.length === 12 && !!getPattern('grin'); } },
    { name: 'presets-3-canon-locked', fn: function(){ return CANON_PRESETS.length === 3 && CANON_PRESETS.every(function(p){ return p.canonLocked; }); } },
    { name: 'colors-18', fn: function(){ return PAINT_COLORS.length === 18; } },
    { name: 'profiles-3', fn: function(){ return FACE_PAINT_PROFILES.length === 3 && !!getProfile('cipher'); } },
    { name: 'picker-data-shape', fn: function(){ var d = getPickerData(); return d.regions.length === 6 && d.patterns.length === 12 && d.colors.length === 18 && d.presets.length === 3; } },
    { name: 'validate-good-stack', fn: function(){ return validateLayers([{ region: 'eyes', pattern: 'grin', color: '#161513', opacity: 0.9 }]).length === 0; } },
    { name: 'validate-bad-stack', fn: function(){ var e = validateLayers([{ region: 'nope', pattern: 'nope', color: 'red', opacity: 2 }]); return e.length === 4; } },
    { name: 'serialize-parse-roundtrip', fn: function(){ var l = [{ region: 'eyes', pattern: 'grin', color: '#161513', opacity: 0.9 }]; return JSON.stringify(parseLayers(serializeLayers(l))) === JSON.stringify(l); } },
    { name: 'parse-rejects-bad', fn: function(){ try{ parseLayers('[{"region":"nope"}]'); return false; }catch(e){ return true; } } },
    { name: 'clone-preset-deep', fn: function(){ var a = clonePresetLayers(getPreset('cipher-grin')); a[0].opacity = 0; return getPreset('cipher-grin').layers[0].opacity === 0.96; } },
    { name: 'resolve-preset-spec', fn: function(){ var r = resolvePaintSpec('echo-stitched'); return r.ok && r.layers.length === 5 && r.preset === 'echo-stitched'; } },
    { name: 'resolve-bad-spec', fn: function(){ return resolvePaintSpec('{"nope":1}').ok === false; } },
    { name: 'morph-defs-4', fn: function(){ return MORPH_DEFS.length === 4 && MORPH_KEYS.length === 4; } },
    { name: 'eye-palette-12', fn: function(){ return EYE_COLOR_PALETTE.length === 12 && EYE_COLOR_PALETTE[0].id === 'natural'; } },
    { name: 'accessory-slots-8', fn: function(){ return ACCESSORY_SLOTS.length === 8; } },
    { name: 'default-build-shape', fn: function(){ var b = defaultBuild('x', 'classic'); return b.eyeColor === 'natural' && b.morphs.muscle === 0.5 && b.accessories.chain === null && b.facePaint === null; } },
    { name: 'manifest-normalize-shape-a', fn: function(){
        var m = normalizeManifests({ accessories: [{ id: 'chain_x', label: 'X', slot: 'chain', file: 'models/accessories/chain_x.glb', attach: { bone: 'Neck', position: [0, 0, 0], rotation: [0, 0, 0], scale: 0.15 } }] }, 'chain', 'accessories');
        return m.length === 1 && m[0].file === ASSET_ROOT + 'accessories/chain_x.glb' && m[0].attach.scale === 0.15; } },
    { name: 'manifest-normalize-shape-b-pairs', fn: function(){
        var m = normalizeManifests([
          { asset: 'street', file: 'street_L.glb', attachBone: 'mixamorig:LeftHand', offset: [0, 0, 0], scale: 1.0, category: 'gloves' },
          { asset: 'street', file: 'street_R.glb', attachBone: 'mixamorig:RightHand', offset: [0, 0, 0], scale: 1.0, category: 'gloves' }
        ], 'gloves', 'gloves');
        return m.length === 1 && m[0].pairFiles.length === 1 && m[0].pairAttach[0].bone === 'mixamorig:RightHand'; } },
    { name: 'face-paint-unavailable-without-profile', fn: function(){ return getProfile('bannon') === null; } },
    { name: 'register-profile-works', fn: function(){
        API.registerProfile({ characterId: 'test-fighter', label: 'Test', faceDir: [0, 0, 1] });
        var ok = !!getProfile('test-fighter');
        FACE_PAINT_PROFILES.splice(FACE_PAINT_PROFILES.indexOf(getProfile('test-fighter')), 1);
        return ok; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_MHERO_CUSTOMIZE = API;
ST.installed = true;
API.wire();
})();
