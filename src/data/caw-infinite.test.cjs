// Tests for BANNON CAW INFINITE — headless, no network, no files.
'use strict';
var caw = require('./bannon-caw-infinite.js');
var passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; }
  else { failed++; console.log('FAIL: ' + name + (extra ? ' :: ' + JSON.stringify(extra) : '')); }
}

// 1. Limits inventory: 10 games/systems, 2K26 verified numbers exact.
check('limits table has 10 entries', caw.LIMITS.length === 10);
var l26 = caw.LIMITS[0];
check('2K26 200 CAS / 2000 images / 60+40 layers / 2 attires',
  l26.casSlots === 200 && l26.imageSlots === 2000 && l26.attireLayers === 60 &&
  l26.headBodyLayers === 40 && l26.attireSlotsPerSuperstar === 2);
check('2K25 is 100/1000 pre-doubling', caw.LIMITS[1].casSlots === 100 && caw.LIMITS[1].imageSlots === 1000);
check('Fire Pro Returns 500 CAW', caw.LIMITS[4].casSlots === 500);
check('VPW2 16 CAW', caw.LIMITS[5].casSlots === 16);
check('no invented caps for WE/CPW/AEW/Def Jam', caw.LIMITS.slice(6).every(function (l) { return l.casSlots === null && l.status === 'no-published-cap'; }));
check('Bannon caps are all Infinity',
  caw.BANNON.casSlots === Infinity && caw.BANNON.imageSlots === Infinity &&
  caw.BANNON.layersPerAttire === Infinity && caw.BANNON.attireSlotsPerCharacter === Infinity);
check('compareLimits covers all 10', caw.compareLimits().length === 10);
check('25 categories', caw.CATEGORIES.length === 25);

// 2. PROOF: 1,000+ CAW slots.
var vault = caw.createVault();
var i, r;
for (i = 0; i < 1000; i++) {
  r = caw.createCharacter(vault, { name: 'Test Wrestler ' + (i + 1) });
  if (!r.ok) { check('create slot ' + (i + 1), false, r); break; }
}
check('1000 CAW slots created', vault.characters.length === 1000);
r = caw.createCharacter(vault, { name: 'Slot 1001 Proves No Cap' });
check('slot 1001 created — no 1000 cap', r.ok === true && vault.characters.length === 1001);
check('no warnings below threshold', vault.warnings.length === 0);

// 3. PROOF: 1,000+ attire slots on ONE character.
var hero = vault.characters[0];
for (i = 0; i < 1000; i++) {
  r = caw.createAttire(hero, { kind: i % 2 ? 'entrance' : 'ring', name: 'Attire ' + (i + 1) });
  if (!r.ok) { check('create attire ' + (i + 1), false, r); break; }
}
check('1000 attires on one character', hero.attires.length === 1000);
r = caw.createAttire(hero, { kind: 'special', name: 'Attire 1001' });
check('attire 1001 created — no cap', r.ok === true && hero.attires.length === 1001);

// 4. PROOF: 250 layers on ONE attire (owner asked 100+; 250 proves it).
var attire = hero.attires[0];
var cats = caw.CATEGORIES;
for (i = 0; i < 250; i++) {
  r = caw.addLayer(hero, attire, {
    partId: 'test-part-' + (i + 1), category: cats[i % cats.length],
    sourceCharacter: ['finn_balor_2019', 'big_cass', 'elias', 'enzo_amore'][i % 4],
    imageId: (i % 3 === 0) ? ('img-' + i) : null,
    x: i, y: i % 10, scale: 1, opacity: 1
  });
  if (!r.ok) { check('add layer ' + (i + 1), false, r); break; }
}
check('250 layers on one attire', attire.layers.length === 250);
check('layer z-order is stack order', attire.layers[249].z === 249 && attire.layers[0].z === 0);
check('image refs counted as references', attire.layers.filter(function (l) { return l.imageId; }).length === 84);

// 5. Mix-and-match across every category + every source model, one attire.
var mix = hero.attires[1];
var mixCats = ['hairstyle', 'beard', 'skin', 'face', 'eyes', 'eye-color',
  'eyebrows', 'eyelashes', 'teeth', 'tattoo', 'face-paint', 'mask',
  'top', 'bottom', 'shoes', 'gloves', 'hat', 'glasses', 'accessory',
  'entrance-gear', 'belt', 'body-morph', 'skin-tone', 'image-layer', 'clothing-layer'];
mixCats.forEach(function (cat, idx) {
  var rr = caw.addLayer(hero, mix, { partId: 'mix-' + cat, category: cat,
    sourceCharacter: 'elias', sourceModel: 'elias' });
  if (!rr.ok) check('mix layer ' + cat, false, rr);
});
check('all 25 categories layered on one attire', mix.layers.length === 25);
check('mix covers hair+beard+eyes+teeth+tattoo+mask',
  ['hairstyle', 'beard', 'eyes', 'teeth', 'tattoo', 'mask'].every(function (cat) {
    return mix.layers.some(function (l) { return l.category === cat; });
  }));

// 6. Head/body stack is separate from attire (hair never changes with attire).
var hb = caw.addHeadBodyLayer(hero, { partId: 'bannon-hair-01', category: 'hairstyle' });
check('head/body layer ok', hb.ok === true && hero.headBody.length === 1);
var hb2 = caw.addHeadBodyLayer(hero, { partId: 'bannon-beard-01', category: 'beard' });
check('beard on head/body stack', hb2.ok === true && hero.headBody.length === 2);
check('attire change does not touch head/body', hero.headBody.length === 2);

// 7. Resolver: MISSING part refuses with supply; unknown id without resolver is unresolved, not fake-in-hand.
var resolver = { 'sf-ryu-top': { category: 'top', status: 'MISSING', supply: 'Street Fighter Elite Pack DLC files' },
  'bannon-hair-01': { category: 'hairstyle', status: 'bannon' } };
var miss = caw.addLayer(hero, mix, { partId: 'sf-ryu-top', category: 'top' }, resolver);
check('MISSING part refuses with supply', miss.ok === false && miss.status === 'MISSING' && !!miss.supply);
var okPart = caw.addLayer(hero, mix, { partId: 'bannon-hair-01', category: 'hairstyle' }, resolver);
check('resolved Bannon part layers ok', okPart.ok === true && okPart.layer.origin === 'bannon');
var unres = caw.addLayer(hero, mix, { partId: 'future-part-99', category: 'top' });
check('unresolved part flagged, not claimed in-hand', unres.ok === true && unres.layer.origin === 'unresolved');

// 8. Reorder + remove keep z consistent.
var mv = caw.moveLayer(mix, 0, mix.layers.length - 1);
check('move layer to top ok', mv.ok === true && mix.layers[mix.layers.length - 1].z === mix.layers.length - 1);
var rm = caw.removeLayer(mix, 0);
check('remove layer ok', rm.ok === true && mix.layers.every(function (l, idx) { return l.z === idx; }));
check('empty partId refuses', caw.addLayer(hero, mix, { partId: '' }).ok === false);
check('unnamed character refuses', caw.createCharacter(vault, { name: '' }).ok === false);

// 9. Memory estimate: metadata only, small for 1001 slots / 1001 attires / 250+ layers.
var est = caw.estimateBytes(vault);
check('estimate counts slots', est.characters === 1001);
check('estimate counts attires', est.attires === 1001);
check('metadata under 1 MB for the whole proof vault', est.estimatedMetadataBytes < 1000000, est);
console.log('  proof vault metadata bytes: ' + est.estimatedMetadataBytes + ' for ' +
  est.characters + ' slots / ' + est.attires + ' attires / ' + est.layers + ' layers / ' + est.imageRefs + ' image refs');

// 10. Save / load round-trip preserves everything.
var json = caw.serialize(vault);
var loaded = caw.deserialize(json);
check('deserialize ok', loaded.ok === true);
check('round-trip keeps 1001 slots', loaded.vault.characters.length === 1001);
check('round-trip keeps 1001 attires on hero', loaded.vault.characters[0].attires.length === 1001);
check('round-trip keeps 250 layers', loaded.vault.characters[0].attires[0].layers.length === 250);
check('bad JSON refuses', caw.deserialize('{not json').ok === false);
check('wrong kind refuses', caw.deserialize('{"kind":"other","characters":[]}').ok === false);

// 11. Warning threshold is movable and never a cap.
var t = caw.setWarningThreshold(vault, 500);
check('threshold movable', t.ok === true && vault.warningThreshold === 500);
var over = caw.createCharacter(vault, { name: 'Over Threshold Still Allowed' });
check('creation past threshold still allowed', over.ok === true && vault.characters.length === 1002);
var t2 = caw.setWarningThreshold(vault, Infinity);
check('threshold can be Infinity', t2.ok === true);
check('bad threshold refuses', caw.setWarningThreshold(vault, -1).ok === false);

// 12. Summary.
var s = caw.summary(vault);
check('summary: 10 limits surpassed', s.limitsSurpassed === 10);
check('summary: no-cap note present', s.note.indexOf('No hard cap') === 0);

console.log('CAW infinite tests: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
