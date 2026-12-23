// Zoning splice gate — node tools/zoning/zoning_splice_gate.cjs (from repo root)
// Proves lane H: BANNON_ZONING is manifest-listed, spliced byte-exact into
// dist/index/public, and its Fighter wraps record legal transitions for the
// existing controls (zone button, climb, dive, springboard variants).
// — Muse Cape (lane H)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let fails = [], checks = 0;
const chk = (n, c) => { checks++; if (!c) fails.push(n); };

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/modules/manifest.json'), 'utf8'));
const names = (manifest.modules || []).map((m) => m.file);
chk('manifest has BANNON_ZONING once', names.filter((f) => f === 'BANNON_ZONING.js').length === 1);
chk('manifest zoning last (after Fighter def + earlier wraps)', names[names.length - 1] === 'BANNON_ZONING.js');
chk('manifest 45 modules', names.length === 45);

const mod = fs.readFileSync(path.join(ROOT, 'src/modules/BANNON_ZONING.js'), 'utf8');
for (const rel of ['BANNON_v150.html', 'index.html', 'public/index.html']) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const hits = html.split(mod).length - 1;
  chk(rel + ' contains zoning module byte-exact once', hits === 1);
  chk(rel + ' no modules marker line left', !html.includes('\n<!--@BANNON_MODULES@-->\n'));
}
const dist = fs.readFileSync(path.join(ROOT, 'BANNON_v150.html'), 'utf8');
const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const pub = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
chk('parity dist==index==public', dist === idx && dist === pub);

const Z = require('../../src/modules/BANNON_ZONING.js');
chk('adapter selfTest', Z.selfTest().pass);
chk('9 zones / 23 edges', Z.ZONES.length === 9 && Z.EDGES.length === 23);

// Fake Fighter with the real method signatures/semantics the adapter wraps.
class FakeFighter {
  constructor() { this.x = 2.7; this.z = 0; this.zone = 'RING'; this.zoneY = 0;
    this.state = 'idle'; this.airLift = 0; this.dir = 1; this.isPlayer = true; }
  opponent() { return { x: 0, z: 0 }; }
  updateZone(dt) { /* movement-driven ring->apron, as updateZone push-out does */
    if (this._pushOut) { this.zone = 'APRON'; this.x = 3.26; this._pushOut = false; } }
  zoneAction() { // zone button: ring->apron->floor->apron
    if (this.zone === 'RING') { this.zone = 'APRON'; this.x = 3.26; return true; }
    if (this.zone === 'APRON') { this.zone = 'FLOOR'; this.x = 3.93; this.zoneY = -1.0668; return true; }
    this.zone = 'APRON'; this.x = 3.26; this.zoneY = 0; return true; }
  startClimb(corner, target) { this.state = 'climb'; this.perchCorner = corner;
    this._climbTarget = target === 'mid' ? 'midrope' : 'perch'; return true; }
  startDive(type, sb) { this.state = sb ? 'vault' : 'dive'; this.diveType = type; }
  exitAerial() { this.state = 'idle'; this.airLift = 0; }
}
chk('install wraps fake Fighter', Z.install(FakeFighter) === true);
chk('install idempotent', Z.install(FakeFighter) === true);
chk('wraps marked __zoning', !!FakeFighter.prototype.updateZone.__zoning &&
  !!FakeFighter.prototype.zoneAction.__zoning && !!FakeFighter.prototype.startClimb.__zoning &&
  !!FakeFighter.prototype.startDive.__zoning);

const f = new FakeFighter();
f._pushOut = true; f.updateZone(1 / 60);            // ring -> apron (movement)
chk('movement ring->apron recorded', f._zoningLast && f._zoningLast.from === 'ring' &&
  f._zoningLast.to === 'apron' && f._zoningLast.direct);
f.zoneAction();                                      // apron -> floor (zone button)
chk('zone-button apron->floor', f._zoningLast.to === 'floor' && f._zoningLast.direct);
f.zoneAction();                                      // floor -> apron
chk('zone-button floor->apron', f._zoningLast.from === 'floor' && f._zoningLast.to === 'apron' && f._zoningLast.direct);
f.zone = 'RING'; f.x = 2.7; f.z = 2.7; f.state = 'idle';
f.startClimb({ x: 2.83, z: 2.83 }, 'mid');           // corner -> middle_rope via turnbuckle
chk('climb to middle via path', f._zoningLast.to === 'middle_rope' && f._zoningLast.ok &&
  (f._zoningLast.path || []).includes('turnbuckle'));
f.state = 'midrope'; f.airLift = 0.95;
f.startClimb({ x: 2.83, z: 2.83 }, 'top');           // middle -> top
chk('climb middle->top direct', f._zoningLast.from === 'middle_rope' &&
  f._zoningLast.to === 'top_rope' && f._zoningLast.direct);
f.state = 'perch'; f.airLift = 1.85;
f.startDive('SPLASH', false);                        // top_rope -> airborne dive
chk('top dive recorded', f._zoningLast.from === 'top_rope' && f._zoningLast.to === 'airborne' && f._zoningLast.direct);

// Springboard variants via existing startDive(sb=true) rebound/vault entry.
const variants = [
  ['apron', { zone: 'APRON', x: 3.26, z: 0, state: 'idle', airLift: 0 }],
  ['running', { zone: 'RING', x: 2.5, z: 0, state: 'walk', airLift: 0, reboundT: 0.2, running: true }],
  ['corner', { zone: 'RING', x: 2.7, z: 2.7, state: 'idle', airLift: 0 }],
  ['rope_grab', { zone: 'RING', x: 2.5, z: 0, state: 'idle', airLift: 0.8 }],
  ['inside', { zone: 'RING', x: 1, z: 0, state: 'idle', airLift: 0 }],
];
for (const [kind, props] of variants) {
  const g = new FakeFighter(); Object.assign(g, props);
  g.startDive('CROSSBODY', true);
  chk('springboard ' + kind, Z.lastSpringboard && Z.lastSpringboard.kind === kind &&
    Z.lastSpringboard.takeoff.vy > 0 && g._zoningLast.to === 'airborne' && g._zoningLast.ok);
}
// Rope impulse on rebound through updateZone wrap.
const h = new FakeFighter(); h.x = 2.9; h.z = 0; h.reboundT = 0.28;
h.updateZone(1 / 60);
chk('rope impulse on rebound', Z.ropes.east.maxDeflection() >= 0 &&
  Z.ropes.east.nodes.some((n) => n.v !== 0));
chk('all recorded transitions have a legal path', Z.transitions.every((t) => t.ok));
chk('transitions recorded >= 10', Z.transitions.length >= 10);

console.log(JSON.stringify({ checks, transitions: Z.transitions.length,
  lastSpringboard: Z.lastSpringboard && Z.lastSpringboard.kind, fails, pass: !fails.length }));
process.exit(fails.length ? 1 : 0);
