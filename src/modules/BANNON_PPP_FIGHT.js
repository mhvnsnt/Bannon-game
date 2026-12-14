// ===== BANNON_PPP_FIGHT — moveset timelines + deterministic fight AI =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/moveset.js (normalizes seconds- or frame-based
// move data into 60fps frame timelines; phaseAt / advantage) +
// lab/core/fight-ai.js (deterministic 1-D fight sim, 60 Hz, with a
// utility-scored AI state machine + tunable personalities:
// balanced / aggressive / defensive / random).
//
// DATA, NOT A DRIVER: this module never steps the live match. The
// CPU AI consults suggestMove() for its next decision; the sim
// (Match/batch) is a headless balance lab — run 10,000 matches in
// milliseconds to tune a moveset before it ever reaches the ring.
// Sample data: assets/physics/ppp/movesets/sample-brawler.json
// (original test data). The Tekken-derived PPP movesets were NOT
// shipped — see docs/physics/PPP-MHERO-PULLIN.md.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_FIGHT_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_FIGHT.disable() / .enable(). Tuning: window.BANNON_PPP_FIGHT_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_FIGHT) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_FIGHT_OFF === true;
var CFG = window.BANNON_PPP_FIGHT_CFG || {};
// --- sandbox root: the PPP cores think this is `self`. Nothing they export
// leaks onto window; cross-core deps resolve here via live getters. ---
var __pppRoot = {};
function __def(name, fn){ try{ Object.defineProperty(__pppRoot, name, { configurable: true, enumerable: true, get: fn }); }catch(e){} }
// Load-time core errors are buffered here (ST is defined in the shell tail,
// after the cores) and merged into ST.errors at install.
var __coreErrors = [];
function __coreError(n, e){ try{ __coreErrors.push(n + ': ' + ((e && e.message) || e)); }catch(_){} }
function __three(){ try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){} return window.THREE || null; }
function __rapier(){ try{ if (typeof RAPIER !== 'undefined' && RAPIER) return RAPIER; }catch(e){} return window.RAPIER || null; }
function __jolt(){ try{ if (typeof JOLT !== 'undefined' && JOLT) return JOLT; }catch(e){} return window.JOLT || null; }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/moveset.js
 * SHA-256 of the staged source: e4c3057d6847566d1d4711a2263ee44b6bcdf7e96b0e48583f0f71d9ca30cdcd
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — moveset core. Normalizes move data (seconds- or
 * frame-based) into a frame timeline for the moveset viewer and fight tests.
 * Reads the Western-heart move-file field names (dmg/startup/active/recovery,
 * seconds) and a frame-based form (startupF/activeF/recoveryF). Ship only
 * original data; ripped/teardown data is not loaded here. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Moveset = factory();
}(__pppRoot, function () {
'use strict';
var FPS = 60;
function toF(sec) { return Math.max(1, Math.round(sec * FPS)); }
function normalizeMove(id, m) {
  var f = m.startupF != null
    ? { startup: m.startupF, active: m.activeF, recovery: m.recoveryF }
    : { startup: toF(m.startup || 0), active: toF(m.active || 0), recovery: toF(m.recovery || 0) };
  return {
    id: id, name: m.name || id, damage: m.dmg != null ? m.dmg : (m.damage || 0),
    startup: f.startup, active: f.active, recovery: f.recovery,
    total: f.startup + f.active + f.recovery,
    hitstun: m.hitstunF || 0, blockstun: m.blockstunF || 0,
    anim: m.anim || null, props: m.props || []
  };
}
function load(json) {
  var src = json.moves || json, out = [];
  Object.keys(src).forEach(function (k) {
    var m = src[k];
    if (m && typeof m === 'object' && ('startup' in m || 'startupF' in m)) out.push(normalizeMove(m.id || k, m));
  });
  return { name: json.name || 'moveset', moves: out };
}
/* phase at frame f: 'startup' | 'active' | 'recovery' | 'done' */
function phaseAt(mv, f) {
  if (f < mv.startup) return 'startup';
  if (f < mv.startup + mv.active) return 'active';
  if (f < mv.total) return 'recovery';
  return 'done';
}
/* frame advantage on hit/block, assuming contact on first active frame */
function advantage(mv, onBlock) {
  var stun = onBlock ? mv.blockstun : mv.hitstun;
  return stun - (mv.active - 1) - mv.recovery;
}
return { FPS: FPS, load: load, normalizeMove: normalizeMove, phaseAt: phaseAt, advantage: advantage };
}));

}catch(e){ __coreError('moveset.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/fight-ai.js
 * SHA-256 of the staged source: 566093916aa01c007440fa39d6626d6c70affa755612ade054382a77f0b1a8f2
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — fight core + AI. Deterministic 1-D fight sim (60 Hz)
 * shared by the Fight lab (visual) and the AI test harness (headless batch).
 * Moves come from lab/core/moveset.js (frame timelines). AI is a utility-
 * scored state machine with tunable personalities. UMD: window.FightCore. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FightCore = factory();
}(__pppRoot, function () {
'use strict';
function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
var STYLES = {
  balanced:   { aggression: 0.5, caution: 0.5, blockRate: 0.45, reactF: 10 },
  aggressive: { aggression: 0.85, caution: 0.2, blockRate: 0.2, reactF: 8 },
  defensive:  { aggression: 0.3, caution: 0.85, blockRate: 0.75, reactF: 12 },
  random:     { aggression: 0.5, caution: 0.5, blockRate: 0.3, reactF: 14, random: true }
};
var WALK = 1.6 / 60, STAGE = 3.2, KNOCK = 0.08;
function reachOf(m) { return 0.75 + (m.props.indexOf('low') >= 0 ? 0.1 : 0) + (m.props.indexOf('throw') >= 0 ? -0.25 : 0) + Math.min(0.35, m.startup * 0.012); }
function Fighter(id, x, dir, moves, style) {
  this.id = id; this.x = x; this.dir = dir; this.hp = 100; this.moves = moves; this.style = STYLES[style] || STYLES.balanced; this.styleName = style;
  this.state = 'idle'; this.move = null; this.f = 0; this.stun = 0; this.blocking = false; this.hitDone = false;
  this.stats = { attacks: 0, hits: 0, blocked: 0, whiffs: 0, dmg: 0 };
}
Fighter.prototype.phase = function () {
  if (!this.move) return null;
  var m = this.move, f = this.f;
  return f < m.startup ? 'startup' : f < m.startup + m.active ? 'active' : f < m.total ? 'recovery' : 'done';
};
function Match(opts) {
  opts = opts || {};
  this.r = rng(opts.seed || 1);
  this.moves = opts.moves;
  this.a = new Fighter('A', -0.9, 1, this.moves, opts.styleA || 'balanced');
  this.b = new Fighter('B', 0.9, -1, this.moves, opts.styleB || 'balanced');
  this.frame = 0; this.maxFrames = opts.maxFrames || 60 * 60; this.over = false; this.winner = null; this.events = [];
}
Match.prototype.decide = function (me, op) {
  if (me.state !== 'idle' && me.state !== 'walk' && me.state !== 'block') return;
  var d = Math.abs(op.x - me.x), s = me.style, r = this.r;
  var opThreat = op.move && (op.phase() === 'startup' || op.phase() === 'active') && d < reachOf(op.move) + 0.15;
  if (opThreat && (this.frame % s.reactF === 0 || me.state === 'block')) {
    if (r() < s.blockRate) { me.state = 'block'; me.blocking = true; return; }
  }
  if (me.state === 'block' && !opThreat) { me.state = 'idle'; me.blocking = false; }
  if (me.state === 'block') return;
  var inRange = this.moves.filter(function (m) { return d <= reachOf(m); });
  if (inRange.length && r() < (s.random ? 0.08 : 0.03 + s.aggression * 0.12)) {
    var pick = s.random ? inRange[Math.floor(r() * inRange.length)] : inRange.slice().sort(function (x, y) {
      /* utility: damage per frame, punished-ness weighted by caution */
      var ux = x.damage / x.total - s.caution * Math.max(0, x.recovery - 15) * 0.02;
      var uy = y.damage / y.total - s.caution * Math.max(0, y.recovery - 15) * 0.02;
      return uy - ux;
    })[r() < 0.7 ? 0 : Math.min(inRange.length - 1, 1)];
    me.state = 'attack'; me.move = pick; me.f = 0; me.hitDone = false; me.stats.attacks++;
    this.events.push({ t: this.frame, who: me.id, ev: 'attack', move: pick.id });
    return;
  }
  var want = d > 0.85 ? 1 : (d < 0.55 ? -1 : (r() < s.caution * 0.5 ? -1 : (r() < s.aggression ? 1 : 0)));
  me.state = want ? 'walk' : 'idle';
  me.x += want * WALK * me.dir;
};
Match.prototype.resolve = function (me, op) {
  if (me.state === 'stun') { if (--me.stun <= 0) me.state = 'idle'; return; }
  if (me.state !== 'attack') return;
  me.f++;
  var ph = me.phase();
  if (ph === 'active' && !me.hitDone && Math.abs(op.x - me.x) <= reachOf(me.move)) {
    me.hitDone = true;
    var mv = me.move, isThrow = mv.props.indexOf('throw') >= 0, low = mv.props.indexOf('low') >= 0;
    if (op.blocking && !isThrow && !(low && this.r() < 0.5)) {
      op.stun = Math.max(1, mv.blockstun || 8); op.state = 'stun'; op.blocking = false; op.x -= op.dir * KNOCK * 0.4;
      me.stats.blocked++; this.events.push({ t: this.frame, who: me.id, ev: 'blocked', move: mv.id });
    } else {
      op.hp = Math.max(0, op.hp - mv.damage); op.stun = Math.max(1, mv.hitstun || 18); op.state = 'stun'; op.blocking = false;
      op.x -= op.dir * KNOCK; me.stats.hits++; me.stats.dmg += mv.damage;
      this.events.push({ t: this.frame, who: me.id, ev: 'hit', move: mv.id, dmg: mv.damage });
    }
  }
  if (ph === 'done') { if (!me.hitDone) me.stats.whiffs++; me.state = 'idle'; me.move = null; }
};
Match.prototype.step = function () {
  if (this.over) return;
  this.frame++;
  var a = this.a, b = this.b;
  this.decide(a, b); this.decide(b, a);
  this.resolve(a, b); this.resolve(b, a);
  /* spacing + stage bounds */
  if (b.x - a.x < 0.35) { var mid = (a.x + b.x) / 2; a.x = mid - 0.175; b.x = mid + 0.175; }
  a.x = Math.max(-STAGE, Math.min(STAGE, a.x)); b.x = Math.max(-STAGE, Math.min(STAGE, b.x));
  if (a.hp <= 0 || b.hp <= 0 || this.frame >= this.maxFrames) {
    this.over = true;
    this.winner = a.hp === b.hp ? 'draw' : (a.hp > b.hp ? 'A' : 'B');
  }
};
Match.prototype.run = function () { while (!this.over) this.step(); return this; };
/* AI test harness: n matches, alternating seeds; returns aggregate stats */
function batch(moves, styleA, styleB, n, seed) {
  var res = { n: n, A: 0, B: 0, draw: 0, frames: 0, hitsA: 0, hitsB: 0, blockedA: 0, blockedB: 0, whiffsA: 0, whiffsB: 0 };
  for (var i = 0; i < n; i++) {
    var m = new Match({ moves: moves, styleA: styleA, styleB: styleB, seed: (seed || 7) + i * 7919 }).run();
    res[m.winner]++; res.frames += m.frame;
    res.hitsA += m.a.stats.hits; res.hitsB += m.b.stats.hits; res.blockedA += m.a.stats.blocked; res.blockedB += m.b.stats.blocked;
    res.whiffsA += m.a.stats.whiffs; res.whiffsB += m.b.stats.whiffs;
  }
  res.avgSeconds = res.frames / n / 60;
  return res;
}
return { STYLES: STYLES, Match: Match, batch: batch, reachOf: reachOf };
}));

}catch(e){ __coreError('fight-ai.js', e); } })();

var Moveset = __pppRoot.Moveset || null;
var FightCore = __pppRoot.FightCore || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, Moveset: Moveset, FightCore: FightCore };

// ---- shell utils (never-throw {ok, reason} contract) ----
var ST = { installed: false, errors: [], calls: 0, wired: [] };
try{ if (typeof __coreErrors !== 'undefined' && __coreErrors.length) ST.errors = __coreErrors.slice(); }catch(_){}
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
  calls: ST.calls, wired: ST.wired.slice(), errors: ST.errors.slice() }; }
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

// Normalize a moveset JSON (PPP shape: {name, moves:{id:{dmg,startupF,...}}}
// or Bannon rows mapped by the caller) into frame timelines.
API.loadMoveset = function(json){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!json) return fail('no-moveset-json');
    var ms = Moveset.load(json);
    return { ok: true, name: ms.name, moves: ms.moves.length, moveset: ms };
  });
};
// Map a Bannon move row ({dmg/startup/active/recovery in seconds, or
// frame fields}) to a normalized move. Bannon rows use seconds; the core
// converts at 60fps.
API.normalizeMove = function(id, move){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.normalizeMove(id, move);
  });
};
API.phaseAt = function(move, frame){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.phaseAt(move, frame);
  });
};
API.advantage = function(move, onBlock){
  return guard(function(){
    if (!Moveset) return fail('moveset-core-missing');
    if (!move) return fail('no-move');
    return Moveset.advantage(move, !!onBlock);
  });
};
// One AI decision: given a normalized moveset, the two fighters' 1-D
// state and a style, return the move the utility AI would pick (or a
// walk/idle/block intent). The live CPU calls this; the sim never runs
// the live match.
API.suggestMove = function(moveset, me, op, style){
  return guard(function(){
    if (!FightCore || !Moveset) return fail('fight-core-missing');
    if (!moveset || !moveset.moves || !moveset.moves.length) return fail('no-moves');
    var m = new FightCore.Match({ moves: moveset.moves, styleA: style || 'balanced', styleB: style || 'balanced', seed: 7 });
    var a = m.a, b = m.b;
    if (me) { if (typeof me.x === 'number') a.x = me.x; if (typeof me.hp === 'number') a.hp = me.hp; }
    if (op) { if (typeof op.x === 'number') b.x = op.x; if (typeof op.hp === 'number') b.hp = op.hp; }
    m.decide(a, b);
    if (a.state === 'attack' && a.move) return { ok: true, intent: 'attack', move: a.move.id, name: a.move.name };
    return { ok: true, intent: a.state, move: null };
  });
};
// Headless balance lab: n seeded matches between two styles.
API.batch = function(moveset, styleA, styleB, n, seed){
  return guard(function(){
    if (!FightCore) return fail('fight-core-missing');
    if (!moveset || !moveset.moves || !moveset.moves.length) return fail('no-moves');
    var res = FightCore.batch(moveset.moves, styleA || 'balanced', styleB || 'balanced', n || 100, seed || 7);
    return { ok: true, batch: res };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, moveset: !!Moveset, fightCore: !!FightCore, hosts: hosts };
};
API.selfTest = function(){
  var SAMPLE = { name: 't', moves: {
    jab: { name: 'Jab', dmg: 5, startupF: 10, activeF: 2, recoveryF: 12, hitstunF: 18, blockstunF: 13, props: ['high'] },
    sweep: { name: 'Low Sweep', dmg: 12, startupF: 18, activeF: 4, recoveryF: 28, hitstunF: 40, blockstunF: 8, props: ['low', 'knockdown'] }
  } };
  return selfTestBase([
    { name: 'moveset-core-loaded', fn: function(){ return !!Moveset; } },
    { name: 'fight-core-loaded', fn: function(){ return !!FightCore; } },
    { name: 'normalize-frames', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return m.total === 24 && m.damage === 5; } },
    { name: 'normalize-seconds', fn: function(){ var m = Moveset.normalizeMove('g', { name: 'G', dmg: 30, startup: 0.2, active: 0.05, recovery: 0.6, props: ['throw'] }); return m.startup === 12 && m.total === 51; } },
    { name: 'phase-at', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return Moveset.phaseAt(m, 0) === 'startup' && Moveset.phaseAt(m, 10) === 'active' && Moveset.phaseAt(m, 12) === 'recovery' && Moveset.phaseAt(m, 24) === 'done'; } },
    { name: 'advantage', fn: function(){ var m = Moveset.normalizeMove('jab', SAMPLE.moves.jab); return Moveset.advantage(m, false) === 18 - 1 - 12; } },
    { name: 'match-deterministic', fn: function(){
        var ms = Moveset.load(SAMPLE);
        var m1 = new FightCore.Match({ moves: ms.moves, seed: 7 }).run();
        var m2 = new FightCore.Match({ moves: ms.moves, seed: 7 }).run();
        return m1.winner === m2.winner && m1.frame === m2.frame; } },
    { name: 'batch-aggregates', fn: function(){
        var ms = Moveset.load(SAMPLE);
        var r = FightCore.batch(ms.moves, 'aggressive', 'defensive', 10, 7);
        return r.A + r.B + r.draw === 10 && r.frames > 0; } },
    { name: 'suggest-move-no-throw', fn: function(){ var ms = Moveset.load(SAMPLE); var r = API.suggestMove(ms, {x:0,hp:100}, {x:0.5,hp:100}, 'balanced'); return r && r.ok === true && !!r.intent; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_FIGHT = API;
ST.installed = true;
API.wire();
})();
