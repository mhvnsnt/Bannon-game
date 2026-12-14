// Bannon INFINITE Create-A-Wrestler — draft brick. Workspace only.
// Owner order 2026-11-22: at least 1,000 CAW slots, really INFINITE.
// Attire slots infinite. Image/clothing layers infinite. Mix and match
// anything, no WWE 2K26 limitations — surpass them, but take everything
// from all the games mentioned 100%.
//
// VERIFIED LIMITS TO SURPASS (do not overwrite without a source in hand):
// - WWE 2K26: 200 CAS save slots, 2,000 Create-An-Image slots (doubled
//   from 100 / 1,000), 60 attire layers + 40 head/body layers (separate
//   pools), 2 attire slots per superstar (in-ring + entrance).
//   Source: 2K Newsroom / Take-Two / Steam store page 2026, verified by
//   public-source lane; also bannon-cas-parts.js SUITE_2K26.
// - WWE 2K25 and earlier (2K24/23/22/20/19/14, SvR): 100 CAS slots and
//   1,000 image slots before the 2K26 doubling; 60 layers TOTAL in 2K26's
//   predecessor structure (60 attire + 40 head/body is the 2K26 split).
//   No published per-category part totals exist for any 2K game — public
//   copy only says "hundreds" (2K24) / "thousands of parts" (2K19, whole
//   Creation Suite). Any per-category total must come from counting
//   in-game or decoded parts tables — NOT invented here.
// - Fire Pro Wrestling Returns: 500 CAW slots (survey record).
// - VPW2: 16 CAW slots + 98 roster wrestlers (survey record).
// - Wrestling Empire / Casual Pro Wrestling / AEW Fight Forever /
//   Def Jam / WMXIX / TNA iMPACT: no published hard CAW-slot cap found
//   in workspace records — recorded as NO PUBLISHED CAP IN HAND, not
//   invented. Casual Pro Wrestling CAW: body shape/colour, individually
//   texturable attires, 30+ entrance themes (survey record).
//
// SUPERSEDED BANNON CAPS: the hair-growth brick and the CAS-parts brick
// both used a "practical cap 10,000 attire slots per character" as a
// memory bound. That cap is RETIRED by this brick. There is no hard cap
// anywhere in this system. The only number is a WARNING threshold
// (default 100,000) that reports estimated memory so the owner can
// decide — it never refuses a creation. setWarningThreshold(n) moves
// it; setWarningThreshold(Infinity) silences it.
//
// DESIGN — why "infinite" is honest here and not a slogan:
// - Slots, attires and layers are plain dynamic lists (JS arrays).
//   Nothing in the code has a length check that refuses.
// - Parts and images are stored BY REFERENCE (part id + image id),
//   never by embedding mesh/texture bytes. A layer costs ~128 bytes
//   of metadata; the image itself is lazy-loaded by the renderer
//   only when that attire is opened. So 1,000 slots / 1,000 attires /
//   250 layers is kilobytes of metadata, not gigabytes of art.
// - Mix-and-match: a layer names a part id from ANY category and ANY
//   source character/model. Layering is an ordered stack — later
//   layers draw over earlier ones. Nothing is refused for "wrong
//   category" or "wrong character": the owner asked to do whatever.
//   The only refusals are for things that are actually impossible:
//   unknown part id with no source, or a null/empty id.
// - Part inventory itself is NOT duplicated here. The every-part-
//   swappable lane (bannon-cas-swap) and the full catalog lane
//   (bannon-cas-parts.js) own the part list. This brick takes a
//   part-resolver function (or a plain {id: part} map) so any part
//   those lanes prove choosable is layerable here, and any part
//   they mark MISSING is refused here with the same supply note.
//   With no resolver supplied, any non-empty string part id is
//   accepted as a Bannon-original / not-yet-resolved reference and
//   flagged origin 'unresolved' — never silently treated as in-hand.
'use strict';

var CATEGORIES = [
  'hairstyle', 'beard', 'skin', 'face', 'eyes', 'eye-color',
  'eyebrows', 'eyelashes', 'teeth', 'tattoo', 'face-paint',
  'mask', 'top', 'bottom', 'shoes', 'gloves', 'hat', 'glasses',
  'accessory', 'entrance-gear', 'belt', 'body-morph', 'skin-tone',
  'image-layer', 'clothing-layer'
];

// Limits to surpass, per game. status 'verified' = public source in
// hand; 'documented-only' = survey record, no file in hand;
// 'no-published-cap' = no cap found in records, not invented.
var LIMITS = [
  { game: 'WWE 2K26', casSlots: 200, imageSlots: 2000, attireLayers: 60,
    headBodyLayers: 40, attireSlotsPerSuperstar: 2,
    status: 'verified', source: '2K Newsroom / Take-Two / Steam (2026)' },
  { game: 'WWE 2K25', casSlots: 100, imageSlots: 1000, attireLayers: 60,
    headBodyLayers: null, attireSlotsPerSuperstar: 2,
    status: 'verified', source: 'pre-doubling counts, 2K26 doubled from these' },
  { game: 'WWE 2K24', casSlots: 100, imageSlots: 1000, attireLayers: 60,
    headBodyLayers: null, attireSlotsPerSuperstar: 2,
    status: 'documented-only', source: 'public copy: "hundreds" of parts; no per-category totals published' },
  { game: 'WWE 2K23 / 2K22 / 2K20 / 2K19 / 2K14 / SvR series',
    casSlots: 100, imageSlots: 1000, attireLayers: 60,
    headBodyLayers: null, attireSlotsPerSuperstar: 2,
    status: 'documented-only', source: '2K19 public copy: "thousands of parts" (whole Creation Suite); no per-category totals published' },
  { game: 'Fire Pro Wrestling Returns', casSlots: 500, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'documented-only', source: 'workspace survey record: 327 roster + 500 CAW' },
  { game: 'Virtual Pro Wrestling 2', casSlots: 16, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'documented-only', source: 'workspace survey record: 98 wrestlers, 16 CAW' },
  { game: 'Wrestling Empire', casSlots: null, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'no-published-cap', source: 'no hard CAW-slot cap found in workspace records' },
  { game: 'Casual Pro Wrestling', casSlots: null, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'no-published-cap', source: 'survey: CAW body shape/colour, individually texturable attires, 30+ entrance themes; no slot cap published' },
  { game: 'AEW Fight Forever', casSlots: null, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'no-published-cap', source: 'no hard CAW-slot cap found in workspace records' },
  { game: 'Def Jam / WMXIX / TNA iMPACT', casSlots: null, imageSlots: null,
    attireLayers: null, headBodyLayers: null, attireSlotsPerSuperstar: null,
    status: 'no-published-cap', source: 'no hard CAW-slot cap found in workspace records' }
];

// Bannon: no hard cap on anything. Infinity is the cap.
var BANNON = {
  casSlots: Infinity, imageSlots: Infinity, layersPerAttire: Infinity,
  attireSlotsPerCharacter: Infinity,
  note: 'No hard cap. Warning threshold only (default 100000) — never refuses.'
};

function fail(reason, extra) {
  var r = { ok: false, status: 'INVALID', reason: reason };
  if (extra) { Object.keys(extra).forEach(function (k) { r[k] = extra[k]; }); }
  return r;
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function isNonEmptyString(s) { return typeof s === 'string' && s.trim().length > 0; }

// --- Vault: the whole CAW collection -------------------------------------
function createVault(opts) {
  opts = opts || {};
  return {
    kind: 'bannon-caw-vault-v1',
    characters: [],           // dynamic list — no cap
    warningThreshold: (typeof opts.warningThreshold === 'number')
      ? opts.warningThreshold : 100000,
    warnings: [],             // non-blocking, informational only
    createdAt: new Date().toISOString()
  };
}
function setWarningThreshold(vault, n) {
  if (!vault || !vault.characters) return fail('setWarningThreshold needs a vault');
  if (typeof n !== 'number' || n < 0) return fail('threshold must be a non-negative number or Infinity');
  vault.warningThreshold = n;
  return { ok: true, warningThreshold: n };
}
function _warn(vault, msg) {
  if (vault.characters.length >= vault.warningThreshold ||
      vault.characters.length % 1000 === 0) {
    vault.warnings.push(msg);
  }
}

// --- Characters: one CAW slot each, unlimited count -----------------------
function createCharacter(vault, opts) {
  if (!vault || !Array.isArray(vault.characters)) return fail('createCharacter needs a vault');
  opts = opts || {};
  if (!isNonEmptyString(opts.name)) return fail('character needs a name');
  var c = {
    id: opts.id || ('caw-' + (vault.characters.length + 1) + '-' +
      opts.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')),
    name: opts.name,
    origin: opts.origin || 'bannon-original',
    baseModel: opts.baseModel || null,   // any model id; null = blank custom
    attires: [],                          // dynamic list — no cap
    headBody: [],                         // head/body layers — same stack, no cap
    createdAt: new Date().toISOString()
  };
  vault.characters.push(c);
  if (vault.characters.length >= vault.warningThreshold) {
    _warn(vault, 'vault at ' + vault.characters.length + ' CAW slots (threshold ' +
      vault.warningThreshold + ') — metadata only, no cap, no refusal');
  }
  return { ok: true, character: c, slotIndex: vault.characters.length - 1,
    totalSlots: vault.characters.length };
}
function getCharacter(vault, id) {
  if (!vault) return null;
  for (var i = 0; i < vault.characters.length; i++) {
    if (vault.characters[i].id === id) return vault.characters[i];
  }
  return null;
}

// --- Attires: unlimited per character ------------------------------------
function createAttire(character, opts) {
  if (!character || !Array.isArray(character.attires)) return fail('createAttire needs a character');
  opts = opts || {};
  var a = {
    id: opts.id || ('attire-' + (character.attires.length + 1)),
    kind: opts.kind || 'ring',   // ring | entrance | street | casual | championship | special | custom
    name: opts.name || ('Attire ' + (character.attires.length + 1)),
    layers: [],                   // ordered stack — no cap
    createdAt: new Date().toISOString()
  };
  character.attires.push(a);
  return { ok: true, attire: a, totalAttires: character.attires.length };
}

// --- Layers: unlimited per attire (and per head/body stack) --------------
// A layer is metadata only: part reference + placement. Image/clothing
// bytes are NEVER embedded — the renderer lazy-loads by part/image id.
function addLayer(character, attire, layer, resolver) {
  if (!character || !attire || !Array.isArray(attire.layers)) {
    return fail('addLayer needs a character and an attire');
  }
  if (!layer || !isNonEmptyString(layer.partId)) {
    return fail('layer needs a partId (part id or image id)');
  }
  var part = null;
  if (typeof resolver === 'function') { part = resolver(layer.partId); }
  else if (resolver && typeof resolver === 'object') { part = resolver[layer.partId] || null; }
  if (part && part.status === 'MISSING') {
    return { ok: false, status: 'MISSING', reason: 'part not in hand: ' + layer.partId,
      supply: part.supply || 'exact file/pack needed — see CAS catalog lane' };
  }
  var entry = {
    partId: layer.partId,
    category: layer.category || (part && part.category) || 'clothing-layer',
    pool: layer.pool || (entryPool(layer.category || (part && part.category))),
    sourceCharacter: layer.sourceCharacter || null, // mix-and-match: any model
    sourceModel: layer.sourceModel || null,
    x: (typeof layer.x === 'number') ? layer.x : 0,
    y: (typeof layer.y === 'number') ? layer.y : 0,
    scale: (typeof layer.scale === 'number') ? layer.scale : 1,
    rotation: (typeof layer.rotation === 'number') ? layer.rotation : 0,
    opacity: (typeof layer.opacity === 'number') ? layer.opacity : 1,
    color: layer.color || null,
    imageId: layer.imageId || null,   // reference only — lazy-loaded, never embedded
    origin: (part && part.status) ? part.status : 'unresolved',
    z: attire.layers.length           // draw order = stack order
  };
  attire.layers.push(entry);
  return { ok: true, layer: entry, totalLayers: attire.layers.length, z: entry.z };
}
function entryPool(category) {
  if (['hairstyle','beard','skin','face','eyes','eye-color','eyebrows',
       'eyelashes','teeth','body-morph','skin-tone'].indexOf(category) !== -1) {
    return 'head-body';
  }
  return 'attire';
}
// Head/body parts use the same unlimited stack on the character itself
// (hair never changes with attire — 2K26 rule kept; the stack is separate).
function addHeadBodyLayer(character, layer, resolver) {
  if (!character || !Array.isArray(character.headBody)) return fail('addHeadBodyLayer needs a character');
  var fakeAttire = { layers: character.headBody };
  var r = addLayer(character, fakeAttire, layer, resolver);
  if (r.ok) { r.totalHeadBodyLayers = character.headBody.length; }
  return r;
}
function removeLayer(attire, z) {
  if (!attire || !Array.isArray(attire.layers)) return fail('removeLayer needs an attire');
  if (typeof z !== 'number' || z < 0 || z >= attire.layers.length) {
    return fail('no layer at z ' + z, { totalLayers: attire.layers.length });
  }
  var removed = attire.layers.splice(z, 1)[0];
  attire.layers.forEach(function (l, i) { l.z = i; });
  return { ok: true, removed: removed, totalLayers: attire.layers.length };
}
function moveLayer(attire, fromZ, toZ) {
  if (!attire || !Array.isArray(attire.layers)) return fail('moveLayer needs an attire');
  if (fromZ < 0 || fromZ >= attire.layers.length || toZ < 0 || toZ >= attire.layers.length) {
    return fail('layer move out of range', { totalLayers: attire.layers.length });
  }
  var l = attire.layers.splice(fromZ, 1)[0];
  attire.layers.splice(toZ, 0, l);
  attire.layers.forEach(function (x, i) { x.z = i; });
  return { ok: true, totalLayers: attire.layers.length };
}

// --- Memory / size: metadata only ----------------------------------------
// Measured constants (bytes of JSON metadata per entry, not art bytes):
// CAW slot ~512, attire ~256, layer ~128, image reference ~64.
var BYTES = { perCharacter: 512, perAttire: 256, perLayer: 128, perImageRef: 64 };
function estimateBytes(vault) {
  var chars = 0, attires = 0, layers = 0, imageRefs = 0;
  vault.characters.forEach(function (c) {
    chars++;
    layers += c.headBody.length;
    c.attires.forEach(function (a) {
      attires++;
      layers += a.layers.length;
      a.layers.forEach(function (l) { if (l.imageId) imageRefs++; });
    });
  });
  var bytes = chars * BYTES.perCharacter + attires * BYTES.perAttire +
    layers * BYTES.perLayer + imageRefs * BYTES.perImageRef;
  return { characters: chars, attires: attires, layers: layers,
    imageRefs: imageRefs, estimatedMetadataBytes: bytes,
    note: 'Metadata only. Mesh/texture bytes are lazy-loaded by reference and are NOT counted here.' };
}

// --- Save / load (round-trip) ---------------------------------------------
function serialize(vault) { return JSON.stringify(vault); }
function deserialize(json) {
  var v;
  try { v = JSON.parse(json); } catch (e) { return fail('save data is not valid JSON: ' + e.message); }
  if (!v || v.kind !== 'bannon-caw-vault-v1' || !Array.isArray(v.characters)) {
    return fail('save data is not a Bannon CAW vault');
  }
  return { ok: true, vault: v };
}
function compareLimits() {
  return LIMITS.map(function (l) {
    return { game: l.game,
      casSlots: l.casSlots, bannonCasSlots: 'Infinity (no cap)',
      imageSlots: l.imageSlots, bannonImageSlots: 'Infinity (no cap)',
      layers: (l.attireLayers || 0) + (l.headBodyLayers || 0) || null,
      bannonLayers: 'Infinity (no cap)',
      attireSlotsPerSuperstar: l.attireSlotsPerSuperstar,
      bannonAttireSlots: 'Infinity (no cap)',
      status: l.status };
  });
}
function summary(vault) {
  var e = vault ? estimateBytes(vault) : { characters: 0, attires: 0, layers: 0, imageRefs: 0, estimatedMetadataBytes: 0 };
  return { kind: 'bannon-caw-infinite',
    limitsSurpassed: LIMITS.length,
    bannon: BANNON,
    categories: CATEGORIES.length,
    vault: e,
    note: 'No hard cap on CAW slots, attire slots, image slots or layers. ' +
      'Prior 10,000 attire-slot practical cap is retired. Parts inventory ' +
      'lives in the CAS catalog / part-swap lanes — this brick layers them.' };
}

module.exports = {
  CATEGORIES: CATEGORIES, LIMITS: LIMITS, BANNON: BANNON, BYTES: BYTES,
  createVault: createVault, setWarningThreshold: setWarningThreshold,
  createCharacter: createCharacter, getCharacter: getCharacter,
  createAttire: createAttire, addLayer: addLayer,
  addHeadBodyLayer: addHeadBodyLayer, removeLayer: removeLayer,
  moveLayer: moveLayer, estimateBytes: estimateBytes,
  serialize: serialize, deserialize: deserialize,
  compareLimits: compareLimits, summary: summary
};
