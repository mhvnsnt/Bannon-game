// === BANNON_WH_GRABHOLD — BEGIN ===
// Grab-hold — clean-room per-hand grip model: grab a limb, grip drains over time, victim struggle drains faster, both-hands slows drain, throw release with limb-leverage impulse scaling.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/grab-hold.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_GRABHOLD_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_GRABHOLD){ try{ console.warn('[BANNON_WH_GRABHOLD] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_GRABHOLD_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_GRABHOLD = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* GRAB-HOLD + RAGDOLL BEHAVIOUR (clean-room, 2026-10-23).
   Design study: a physics brawler's per-hand grip / limb-target / struggle /
   throw-release model. Reimplemented from the idea; no code copied. Drives
   the existing active ragdoll via plain impulses — works with physics.js. */
const LIMBS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
class GrabHold {
  constructor(opts = {}) { this.maxGrip = opts.maxGrip ?? 1; this.drain = opts.drain ?? 0.35; this.hands = { L: null, R: null }; this.grip = { L: 0, R: 0 }; }
  grab(hand, target, limb = 'torso') {
    if (!LIMBS.includes(limb) || this.hands[hand]) return false;
    this.hands[hand] = { target, limb }; this.grip[hand] = this.maxGrip; return true;
  }
  /* struggle: victim mashing (0..1) drains grip faster; both hands = 40% slower drain */
  update(dt, struggle = 0) {
    const both = this.hands.L && this.hands.R; const out = [];
    for (const h of ['L', 'R']) if (this.hands[h]) {
      this.grip[h] -= dt * this.drain * (1 + 2 * struggle) * (both ? 0.6 : 1);
      if (this.grip[h] <= 0) { out.push({ hand: h, ...this.hands[h], reason: 'broken' }); this.hands[h] = null; this.grip[h] = 0; }
    }
    return out;
  }
  holding() { return !!(this.hands.L || this.hands.R); }
  /* throw: release all, impulse scales with grip left and limb leverage */
  release(dir = { x: 1, y: 0.5, z: 0 }, power = 8) {
    const lev = { head: 1.1, torso: 1, armL: .8, armR: .8, legL: 1.25, legR: 1.25 };
    const res = [];
    for (const h of ['L', 'R']) if (this.hands[h]) {
      const k = power * (0.4 + 0.6 * this.grip[h]) * lev[this.hands[h].limb];
      res.push({ target: this.hands[h].target, limb: this.hands[h].limb, impulse: { x: dir.x * k, y: dir.y * k, z: dir.z * k } });
      this.hands[h] = null; this.grip[h] = 0;
    }
    return res;
  }
}
/* Apply to a cannon-es/jolt-style body if present; no-op otherwise. */
function applyRelease(results, bodyOf) {
  for (const r of results) { const b = bodyOf && bodyOf(r.target, r.limb); if (b && b.applyImpulse) b.applyImpulse(r.impulse); }
  return results.length;
}

/* --- BANNON BINDING --- */
// Grab-hold — clean-room per-hand grip model: grab a limb, grip drains over time, victim struggle drains faster, both-hands slows drain, throw release with limb-leverage impulse scaling.
var CFG = {
  drain: 0.35,        // grip/sec drained at rest (WH default)
  maxGrip: 1,
  throwPower: 8,      // WH default release power (N·s scale — Rapier bodies here are light; tune per feel)
  autoThrowRelease: true, // fire the release impulse when the attacker's grappleStage hits 4 / state 'deliver'
  struggleScale: 0.8, // victim stamina01 -> struggle 0..0.8 (proxy until mash input wires in)
  debug: false
};
try{
  if (W.BANNON_WH_GRABHOLD_CFG && typeof W.BANNON_WH_GRABHOLD_CFG === 'object') {
    for (var _k in W.BANNON_WH_GRABHOLD_CFG) CFG[_k] = W.BANNON_WH_GRABHOLD_CFG[_k];
  }
}catch(e){}
/* WH limb -> engine _ar.byName segment (SEG names, BPHYS buildAR). */
var LIMB_SEG = { head: 'head', torso: 'torso', armL: 'lArmL', armR: 'lArmR', legL: 'lLegL', legR: 'lLegR' };
var _stats = { installedAt: 0, grabs: 0, breaks: 0, throws: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
var _pairs = []; // [{ attacker, victim, hold, stage }]
var _listeners = [];

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, pairs: _pairs.length,
    exports: ['LIMBS', 'GrabHold', 'applyRelease', 'LIMB_SEG'] };
}
function stamina01(f){
  try{
    if (!f || f.stamina == null) return 0.5;
    var s = f.stamina;
    if (s > 1.5) s = s / 100;
    return Math.max(0, Math.min(1, s));
  }catch(e){ return 0.5; }
}
function fname(f){ try{ return (f && f.opts && f.opts.name) || ''; }catch(e){ return ''; } }
function emit(ev){
  for (var i = 0; i < _listeners.length; i++) { try{ _listeners[i](ev); }catch(e){} }
}
function onEvent(cb){
  if (typeof cb !== 'function') return _fail('bad-listener');
  _listeners.push(cb);
  return { ok: true, listeners: _listeners.length };
}
function offEvent(cb){
  var n0 = _listeners.length;
  _listeners = _listeners.filter(function(l){ return l !== cb; });
  return { ok: true, removed: n0 - _listeners.length };
}
function pairFor(attacker){
  for (var i = 0; i < _pairs.length; i++) if (_pairs[i].attacker === attacker) return _pairs[i];
  return null;
}
function limbForPos(pos){
  var p = String(pos || '').toUpperCase();
  if (p.indexOf('ARM') !== -1 || p.indexOf('SHOULDER') !== -1) return 'armR';
  if (p.indexOf('LEG') !== -1 || p.indexOf('KNEE') !== -1 || p.indexOf('ANKLE') !== -1) return 'legR';
  if (p.indexOf('HEAD') !== -1 || p.indexOf('NECK') !== -1) return 'head';
  return 'torso';
}
/* Called when the engine starts a grab (hub wraps startGrab/startGroundLift
   and calls this AFTER the original returns true). Both hands grip: left on
   the torso, right on the limb the grapple position names. */
function onGrab(attacker, victim){
  try{
    if (!_enabled) return _fail('disabled');
    if (!attacker || !victim) return _fail('bad-fighters');
    var existing = pairFor(attacker);
    if (existing) return { ok: true, reason: 'already-tracking', pair: existing };
    var hold = new GrabHold({ maxGrip: CFG.maxGrip, drain: CFG.drain });
    var pos = null;
    try{ pos = attacker.grapplePos || null; }catch(e){}
    hold.grab('L', victim, 'torso');
    hold.grab('R', victim, limbForPos(pos));
    var pair = { attacker: attacker, victim: victim, hold: hold, stage: 0 };
    try{ pair.stage = attacker.grappleStage || 0; }catch(e){}
    _pairs.push(pair);
    _stats.grabs++;
    return { ok: true, pair: pair };
  }catch(e){ return _fail('grab-failed', { detail: String(e && e.message || e) }); }
}
/* Per-frame update (hub.step). Struggle is a stamina proxy until the mash
   input wires in. A broken grip is ADVISORY: the engine's stepGrapple
   _gripStrain still decides the real break — this module emits the event
   and drops its own tracking so it never contradicts the engine. */
function update(dt){
  try{
    if (!_enabled) return _fail('disabled');
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    var events = [];
    for (var i = _pairs.length - 1; i >= 0; i--) {
      var pair = _pairs[i];
      var a = pair.attacker, d = pair.victim;
      var stillGrappling = false;
      try{ stillGrappling = !!(a.grappling && a.grabTarget === d); }catch(e){}
      if (!stillGrappling) { _pairs.splice(i, 1); continue; }
      // auto throw release on the stage 3 -> 4 / deliver transition
      var stageNow = 0, stateNow = '';
      try{ stageNow = a.grappleStage || 0; stateNow = a.state || ''; }catch(e){}
      if (CFG.autoThrowRelease && pair.stage < 4 && (stageNow >= 4 || stateNow === 'deliver')) {
        var rel = releaseThrow(a); // also drops the pair (grip spent)
        if (rel.ok) {
          var evT = { type: 'throw-release', attacker: a, victim: d, applied: rel.applied };
          events.push(evT);
          emit(evT);
        }
        continue;
      }
      pair.stage = stageNow;
      var struggle = stamina01(d) * CFG.struggleScale;
      var broken = pair.hold.update(stepDt, struggle);
      for (var b = 0; b < broken.length; b++) {
        _stats.breaks++;
        var ev = { type: 'grip-broken', hand: broken[b].hand, limb: broken[b].limb, attacker: a, victim: d, reason: broken[b].reason };
        events.push(ev);
        emit(ev);
      }
      if (!pair.hold.holding()) {
        _pairs.splice(i, 1);
        var ev2 = { type: 'hold-broken', attacker: a, victim: d };
        events.push(ev2);
        emit(ev2);
      }
    }
    return { ok: true, events: events, pairs: _pairs.length };
  }catch(e){ return _fail('update-failed', { detail: String(e && e.message || e) }); }
}
/* Throw release: WH release math (grip left x limb leverage) applied to the
   victim's Rapier segments as impulses (never setLinvel — that was the old
   launch bug). dir defaults to the attacker's facing + up. */
function releaseThrow(attacker, dir, power){
  try{
    if (!_enabled) return _fail('disabled');
    var pair = attacker ? pairFor(attacker) : null;
    if (!pair) return _fail('no-pair');
    var d = dir;
    if (!d) {
      var fx = 0, fz = 1;
      try{
        if (typeof pair.attacker.forward === 'function') { var f = pair.attacker.forward(); fx = f.x; fz = f.z; }
        else { fx = Math.sin(pair.attacker.facing || 0); fz = Math.cos(pair.attacker.facing || 0); }
      }catch(e){}
      d = { x: fx, y: 0.5, z: fz };
    }
    var results = pair.hold.release(d, (power != null) ? power : CFG.throwPower);
    // the throw spent the grip: drop the pair so the next update() does not
    // report a spurious 'hold-broken' for a hold that ended in a throw.
    for (var pi = 0; pi < _pairs.length; pi++) if (_pairs[pi] === pair) { _pairs.splice(pi, 1); break; }
    var victim = pair.victim;
    var byName = null;
    try{ byName = victim._ar && victim._ar.byName; }catch(e){}
    if (!byName) return { ok: true, applied: 0, results: results, reason: 'no-ar' };
    var applied = 0;
    for (var i = 0; i < results.length; i++) {
      var seg = LIMB_SEG[results[i].limb] || 'torso';
      var body = byName[seg];
      if (body && typeof body.applyImpulse === 'function') {
        try{ body.applyImpulse({ x: results[i].impulse.x, y: results[i].impulse.y, z: results[i].impulse.z }, true); applied++; }catch(e){}
      }
    }
    _stats.throws++;
    return { ok: true, applied: applied, results: results };
  }catch(e){ return _fail('release-failed', { detail: String(e && e.message || e) }); }
}
function state(){
  return { ok: true, pairs: _pairs.map(function(p){
    return { attacker: fname(p.attacker), victim: fname(p.victim),
      gripL: p.hold.grip.L, gripR: p.hold.grip.R, holding: p.hold.holding(), stage: p.stage };
  }) };
}
function reset(){
  _pairs = [];
  return { ok: true };
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var h = new GrabHold({ maxGrip: 1, drain: 0.35 });
    chk('grab takes a free hand, refuses a bad limb', h.grab('L', {}, 'torso') && !h.grab('L', {}, 'torso') && !h.grab('R', {}, 'tail'));
  }catch(e){ chk('grab', false, String(e)); }
  try{
    var h2 = new GrabHold({ maxGrip: 1, drain: 0.35 });
    h2.grab('L', {}, 'torso');
    var out = [];
    for (var i = 0; i < 200; i++) { var b = h2.update(1 / 60, 0); if (b.length) out = out.concat(b); }
    chk('grip drains to broken at rest', out.length === 1 && out[0].reason === 'broken' && !h2.holding());
  }catch(e){ chk('drain', false, String(e)); }
  try{
    var solo = new GrabHold({ maxGrip: 1, drain: 0.35 });
    solo.grab('L', {}, 'torso');
    var both = new GrabHold({ maxGrip: 1, drain: 0.35 });
    both.grab('L', {}, 'torso'); both.grab('R', {}, 'torso');
    solo.update(1, 0); both.update(1, 0);
    chk('both-hands drains slower', both.grip.L > solo.grip.L, 'both=' + both.grip.L.toFixed(2) + ' solo=' + solo.grip.L.toFixed(2));
    var str = new GrabHold({ maxGrip: 1, drain: 0.35 });
    str.grab('L', {}, 'torso');
    str.update(1, 1);
    chk('struggle drains faster', str.grip.L < solo.grip.L, 'struggle=' + str.grip.L.toFixed(2));
  }catch(e){ chk('drain rates', false, String(e)); }
  try{
    var h3 = new GrabHold({ maxGrip: 1, drain: 0.35 });
    var tgt = {};
    h3.grab('L', tgt, 'legL');
    h3.grab('R', tgt, 'armR');
    var rel = h3.release({ x: 1, y: 0.5, z: 0 }, 8);
    var legImp = null, armImp = null;
    for (var i = 0; i < rel.length; i++) { if (rel[i].limb === 'legL') legImp = rel[i].impulse.x; if (rel[i].limb === 'armR') armImp = rel[i].impulse.x; }
    chk('release scales impulse by limb leverage', legImp !== null && armImp !== null && legImp > armImp,
      'leg=' + (legImp === null ? '?' : legImp.toFixed(2)) + ' arm=' + (armImp === null ? '?' : armImp.toFixed(2)));
    chk('release empties both hands', !h3.holding());
  }catch(e){ chk('release', false, String(e)); }
  try{
    var atk = { opts: { name: 'A' }, stamina: 80, grappling: true, grappleStage: 1, grapplePos: 'ARM', facing: 0 };
    var vic = { opts: { name: 'V' }, stamina: 80, state: 'grabbed', _ar: { byName: {} } };
    var gotImp = null;
    vic._ar.byName.torso = { applyImpulse: function(imp, wake){ gotImp = imp; } };
    vic._ar.byName.lArmR = { applyImpulse: function(imp, wake){ gotImp = imp; } };
    atk.grabTarget = vic;
    var g = onGrab(atk, vic);
    var u = update(1 / 60);
    chk('onGrab tracks a pair, update keeps it', g.ok && u.ok && u.pairs === 1);
    atk.grappleStage = 4;
    var u2 = update(1 / 60);
    chk('stage 4 auto-fires the throw release', u2.ok && u2.events.length === 1 && u2.events[0].type === 'throw-release' && gotImp !== null && gotImp.z !== 0,
      'imp=' + (gotImp ? JSON.stringify(gotImp) : 'none'));
    reset();
  }catch(e){ chk('binding round-trip', false, String(e)); }
  try{
    var bad = releaseThrow({ opts: { name: 'nobody' } });
    chk('releaseThrow without a pair fails honestly', !bad.ok && bad.reason === 'no-pair');
  }catch(e){ chk('releaseThrow guard', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  LIMBS: LIMBS,
  LIMB_SEG: LIMB_SEG,
  GrabHold: GrabHold,
  applyRelease: applyRelease,
  onGrab: onGrab,
  update: update,
  releaseThrow: releaseThrow,
  state: state,
  reset: reset,
  onEvent: onEvent,
  offEvent: offEvent,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; try{ reset(); }catch(e){} return { ok: true }; }
};
W.BANNON_WH_GRABHOLD = NS;

})();
// === BANNON_WH_GRABHOLD — END ===
