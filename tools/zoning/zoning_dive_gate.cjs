// Zoning dive gate (lane L3) — node tools/zoning/zoning_dive_gate.cjs
// Proves: springboard takeoff velocity drives a ballistic dive arc through
// the real vault->startDive->updateAerial->diveImpact/diveCrash chain for
// all 5 springboard kinds + top/middle-rope dives; apex/landing/transitions
// gated; coil + sprint feed takeoff; apron/corner/inside input decisions;
// rope-lean/grab/climb + whip-over-top-rope transitions recorded.
// Fake Fighter mirrors the shipped method semantics (vault launch heights,
// parametric updateAerial as the non-ballistic fallback, auto-zone landing).
// — Muse Cape (lane L3)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let fails = [], checks = 0;
const chk = (n, c) => { checks++; if (!c) fails.push(n); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

const Z = require('../../src/modules/BANNON_ZONING.js');
chk('selfTest', Z.selfTest().pass);
chk('9 zones / 23 edges', Z.ZONES.length === 9 && Z.EDGES.length === 23);

class FakeFighter {
  constructor() {
    this.x = 2.7; this.z = 0; this.zone = 'RING'; this.zoneY = 0;
    this.state = 'idle'; this.airLift = 0; this.dir = -1; this.isPlayer = true;
    this.spin = 0; this.spinVel = 0; this._opp = { x: 0, z: 0, zone: 'RING', isDown: () => false };
  }
  opponent() { return this._opp; }
  isDown() { return false; }
  updateZone(dt) {}
  zoneAction() {
    if (this.grappling && this.grabTarget) {
      this.grappling = false; this.state = 'deliver'; this.deliverFX = 'ringtoss'; return true;
    }
    return false;
  }
  startClimb(corner, target) { this.state = 'climb'; this._climbTarget = target === 'mid' ? 'midrope' : 'perch'; return true; }
  startDive(type, sb) {
    if (sb && !this._vaultPending) {
      const from = this.zone === 'APRON' ? 'apron' : ((this.airLift || 0) > 0.45 ? 'mid' : 'ring');
      this._vaultPending = { type, from }; this.state = 'vault'; this.stateTime = 0; return;
    }
    this.state = 'dive'; this.stateTime = 0; this.airT = 0; this.diveType = type;
    this.airDur = 0.72; this.spin = 0; this.spinVel = 0;
    this.aerialFrom = { x: this.x, y: (this.airLift || (sb ? 0.2 : 1.85)), z: this.z };
    const opp = this.opponent();
    this.aerialTo = opp ? { x: opp.x, z: opp.z } : { x: this.x + this.dir * 2.5, z: this.z };
    this._diveArc = 1.1; this._sbFrom = null;
  }
  poseVault(dt) {
    this.stateTime += dt;
    const from = this._vaultPending.from;
    const T = from === 'mid' ? 0.22 : from === 'apron' ? 0.36 : 0.30;
    if (this.stateTime >= T) {
      const p = this._vaultPending; this._vaultPending = null;
      this.airLift = from === 'mid' ? 0.75 : from === 'apron' ? 0.85 : 0.95;
      if (from === 'apron') { this.zone = 'RING'; this.zoneY = 0; }
      this._sbFrom = p.from; this.startDive(p.type, false);
    }
  }
  updateAerial(dt) { // shipped parametric arc — must NOT drive ballistic dives
    if (this.state !== 'dive') return;
    this.airT += dt / this.airDur;
    const t = Math.min(1, this.airT);
    this.x = this.aerialFrom.x + (this.aerialTo.x - this.aerialFrom.x) * t;
    this.z = this.aerialFrom.z + (this.aerialTo.z - this.aerialFrom.z) * t;
    this.airLift = Math.max(0, this.aerialFrom.y * (1 - t) + Math.sin(t * Math.PI) * (this._diveArc || 0.7));
    if (t >= 1) this.diveCrash();
  }
  _autoZoneFromPosition() {
    const r = Math.max(Math.abs(this.x), Math.abs(this.z));
    this.zone = r <= 2.98 ? 'RING' : r <= 3.58 ? 'APRON' : 'FLOOR';
    this.zoneY = this.zone === 'FLOOR' ? -1.0668 : 0;
  }
  diveImpact(opp) { this.airLift = 0; this.state = 'idle'; this.diveType = null; this._autoZoneFromPosition(); }
  diveCrash() { this.airLift = 0; this.state = 'idle'; this.diveType = null; this._autoZoneFromPosition(); }
  exitAerial() { this.state = 'idle'; this.airLift = 0; }
  startRopeLean(edge) { this.state = 'ropelean'; this.ropeEdge = edge; return true; }
  startRopeGrab(edge) { this.state = 'ropegrab'; this.ropeEdge = edge; this.ropeGripT = 0; return true; }
  startRopeClimb(level) { this.state = 'ropeclimb'; this.ropeClimbLevel = level; return true; }
}
chk('install', Z.install(FakeFighter) === true);
for (const m of ['updateAerial', 'diveImpact', 'diveCrash', 'startRopeLean', 'startRopeGrab', 'startRopeClimb'])
  chk('wrap ' + m, !!FakeFighter.prototype[m].__zoning);

function fly(f, maxT = 3) {
  let t = 0, midY = null, b = null, sample = null;
  while (t < maxT && (f.state === 'vault' || f.state === 'dive')) {
    if (f.state === 'vault') f.poseVault(1 / 60);
    else {
      if (!b) b = f._zoningBallistic;
      f.updateAerial(1 / 60);
      if (b && f.state === 'dive') sample = { t: b.t, y: f.airLift };
      if (b && midY === null && b.t >= b.T / 2) midY = f.airLift;
    }
    t += 1 / 60;
  }
  return { t, midY, b, sample };
}

const kinds = [
  ['apron', { zone: 'APRON', x: 3.26, z: 0, state: 'idle', airLift: 0 }],
  ['running', { zone: 'RING', x: 2.5, z: 0, state: 'walk', airLift: 0, reboundT: 0.2, running: true, runCharge: 0.9 }],
  ['corner', { zone: 'RING', x: 2.7, z: 2.7, state: 'idle', airLift: 0 }],
  ['rope_grab', { zone: 'RING', x: 2.7, z: 0, state: 'ropegrab', airLift: 0.2, ropeGripT: 0.6 }],
  ['inside', { zone: 'RING', x: 2.6, z: 0, state: 'idle', airLift: 0 }],
];
const report = {};
for (const [kind, props] of kinds) {
  const f = new FakeFighter(); Object.assign(f, props);
  const before = Z.transitions.length;
  f.startDive('CROSSBODY', true);
  chk(kind + ' vault first', f.state === 'vault');
  const { b, sample } = fly(f);
  chk(kind + ' ballistic armed', !!b && b.kind === kind);
  chk(kind + ' takeoff stored', Z.lastSpringboard.kind === kind && Z.lastSpringboard.takeoff.vy > 0);
  chk(kind + ' apexSeen~=apex', b && near(b.apexSeen, b.apex, 0.02));
  chk(kind + ' apex above launch', b && b.apex > b.y0 + 0.4);
  chk(kind + ' airDur=flight T', b && near(f.airDur, b.T, 1e-9));
  chk(kind + ' analytic flight y', b && sample &&
    near(sample.y, b.y0 + b.takeoff.vy * sample.t - 0.5 * b.g * sample.t ** 2, 0.01));
  chk(kind + ' landed idle', f.state === 'idle' && f.airLift === 0);
  chk(kind + ' landing recorded', !!Z.lastLanding && Z.lastLanding.kind === kind &&
    near(Z.lastLanding.apexSeen, b.apex, 0.02));
  const recs = Z.transitions.slice(before);
  chk(kind + ' springboard transition', recs.some(r => r.kind === 'springboard:' + kind && r.ok));
  chk(kind + ' landing transition', recs.some(r => r.from === 'airborne' && r.ok));
  report[kind] = { takeoff: { vh: +b.takeoff.vh.toFixed(2), vy: +b.takeoff.vy.toFixed(2) },
    y0: b.y0, apex: +b.apex.toFixed(2), T: +b.T.toFixed(2),
    landed: Z.lastLanding.zone + '/' + Z.lastLanding.result, x: +f.x.toFixed(2), z: +f.z.toFixed(2) };
}
// sprint + coil actually change flight, not just stored numbers
{
  const mk = (rc) => { const f = new FakeFighter();
    Object.assign(f, { x: 2.5, state: 'walk', reboundT: 0.2, running: true, runCharge: rc });
    f.startDive('CROSSBODY', true); return fly(f).b; };
  chk('sprint vh > jog vh', mk(0.9).takeoff.vh > mk(0.2).takeoff.vh);
  const mkc = (gt) => { const f = new FakeFighter();
    Object.assign(f, { x: 2.7, state: 'ropegrab', airLift: 0.2, ropeGripT: gt });
    f.startDive('CROSSBODY', true); return fly(f).b; };
  chk('coil apex > tap apex', mkc(0.6).apex > mkc(0.25).apex);
}
// crash when target is nowhere near the ballistic landing
{
  const f = new FakeFighter();
  Object.assign(f, { x: 2.6, state: 'idle' });
  f._opp = { x: -2.8, z: 2.8, zone: 'RING', isDown: () => false };
  f.startDive('CROSSBODY', true); fly(f);
  chk('far target crashes (no teleport-home)', Z.lastLanding.result === 'crash');
  report.crash = { x: +f.x.toFixed(2), z: +f.z.toFixed(2), zone: Z.lastLanding.zone };
}
// top / middle rope dives: derived takeoff preserves tuned T + apex
for (const [label, props] of [
  ['top_rope', { state: 'perch', x: 2.83, z: 2.83, airLift: 1.85 }],
  ['middle_rope', { state: 'midrope', x: 2.83, z: 2.83, airLift: 0.95 }],
]) {
  const f = new FakeFighter(); Object.assign(f, props);
  f.startDive('SPLASH', false);
  const b = f._zoningBallistic;
  chk(label + ' ballistic armed', !!b && b.kind === label);
  chk(label + ' T preserved', near(b.T, 0.72, 1e-9));
  chk(label + ' apex preserved', near(b.apex, Math.max(...Array.from({ length: 41 }, (_, i) => {
    const u = i / 40; return props.airLift * (1 - u) + Math.sin(u * Math.PI) * 1.1; })), 0.01));
  fly(f);
  chk(label + ' landed + recorded', f.state === 'idle' && Z.lastLanding.kind === label);
  report[label] = { apex: +b.apex.toFixed(2), T: +b.T.toFixed(2), landed: Z.lastLanding.zone + '/' + Z.lastLanding.result };
}
// rope positions + whip-over-top-rope transitions
{
  const f = new FakeFighter();
  f.startRopeLean({ axis: 'x', sign: 1 });
  chk('rope-lean recorded', f._zoningLast.to === 'rope_lean' && f._zoningLast.ok);
  f.state = 'idle'; f.startRopeGrab({ axis: 'x', sign: 1 });
  chk('rope-grab recorded', f._zoningLast.kind === 'rope-grab' && f._zoningLast.ok);
  f.startRopeClimb('mid');
  chk('rope-climb mid recorded', f._zoningLast.to === 'middle_rope' && f._zoningLast.ok);
  const g = new FakeFighter();
  g.grappling = true; g.grabTarget = { x: 2.5, z: 0, zone: 'RING' };
  g.zoneAction();
  chk('whip-over-top recorded', g.grabTarget._zoningLast &&
    g.grabTarget._zoningLast.to === 'floor' && g.grabTarget._zoningLast.kind === 'whip-over-top-rope');
}
// input decisions: apron / corner / inside + guards
{
  const opp = () => ({ zone: 'RING' });
  const base = { state: 'idle', opponent: opp };
  chk('input apron', Z.springboardInput({ ...base, zone: 'APRON', x: 3.26, z: 0 }, 'kick', true).kind === 'apron');
  chk('input corner', Z.springboardInput({ ...base, zone: 'RING', x: 2.7, z: 2.7 }, 'special', true).kind === 'corner');
  chk('input inside', Z.springboardInput({ ...base, zone: 'RING', x: 2.6, z: 0 }, 'jab', true).kind === 'inside');
  chk('input centre none', Z.springboardInput({ ...base, zone: 'RING', x: 0, z: 0 }, 'jab', true) === null);
  chk('input rebound owned elsewhere', Z.springboardInput({ ...base, zone: 'RING', x: 2.6, z: 0, reboundT: 0.3 }, 'jab', true) === null);
  chk('input floor opp none', Z.springboardInput({ state: 'idle', zone: 'APRON', x: 3.26, z: 0,
    opponent: () => ({ zone: 'FLOOR' }) }, 'jab', true) === null);
}
chk('all transitions legal-path', Z.transitions.every(t => t.ok));

// spliced byte-exact + parity (same contract as lane H splice gate)
const mod = fs.readFileSync(path.join(ROOT, 'src/modules/BANNON_ZONING.js'), 'utf8');
for (const rel of ['BANNON_v150.html', 'index.html', 'public/index.html']) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  chk(rel + ' zoning byte-exact once', html.split(mod).length - 1 === 1);
}
chk('parity dist==index==public',
  fs.readFileSync(path.join(ROOT, 'BANNON_v150.html'), 'utf8') ===
  fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));

console.log(JSON.stringify({ checks, fails, pass: !fails.length, report }, null, 1));
process.exit(fails.length ? 1 : 0);
