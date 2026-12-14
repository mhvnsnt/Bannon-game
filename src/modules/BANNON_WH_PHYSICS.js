// === BANNON_WH_PHYSICS — BEGIN ===
/* ==========================================================================
   BANNON_WH_PHYSICS v1.0.0 — hub for the western-heart physics pull-in
   --------------------------------------------------------------------------
   One namespace that wires the twelve WH modules into Bannon's frame:
     • per-frame hook: chains onto the engine's own BANNON_CLOTH.update
       (once per frame, _live-gated, try/catch'd — the safest slot in the
       engine). Original runs first, WH updates run after. One frame of
       pose lag is accepted for secondary motion.
     • submission wrap: delegates to BANNON_CHRONOGRAPPLE.installWrap
       (the Chrono module self-installs at load; the hub only re-installs
       after an uninstall).
     • grab wraps: read-only post-hooks on Fighter.prototype.startGrab /
       startGroundLift — after the original returns true, seed the WH
       per-hand GrabHold from this.grabTarget (startGrab takes NO
       arguments in the live engine; the wrap never assumes one).
     • fixed-step drain for Chrono combat ticks (WH frame-step.js,
       verbatim below): at most 4 ticks of 1/120 s per frame, excess
       dropped — no spiral of death on a slow phone frame.
     • registries for cloth / spring / cape systems, attachFighter
       auto-attach, and baked-collision loading (per-character SDF +
       collider sets, produced by tools/wh-physics/bake-collision.mjs).

   The hub NEVER steps the shared Rapier world, NEVER drives combat
   state, and NEVER replaces BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL —
   it layers on top of them. Every wrap is guarded, idempotent, and
   removable via uninstall(). Every public call returns {ok, reason}
   and never throws.

   Kill switches: BANNON_WH_PHYSICS_OFF (master, load-time stub),
   CFG.subsystems.{cloth,hair,springbones,jiggle,chronograpple,
   grabhold,ragdoll,props,collision} (runtime per-subsystem toggles),
   plus each module's own BANNON_WH_<X>_OFF / enable() / disable().

   Source: mhvnsnt/western-heart game/js/frame-step.js (drain, verbatim)
           + the twelve WH modules in this pull-in.
   Brick: append-only, kill switches, never-throws {ok, reason} contract.
   Depends on: the twelve WH modules (all optional — a missing module
   degrades honestly and is reported by status()/selfTest()).
   ========================================================================== */
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
var VERSION = '1.0.0';
if (W.BANNON_WH_PHYSICS) return; // double-install guard
var _enabled = true;
try{ if (W.BANNON_WH_PHYSICS_OFF) _enabled = false; }catch(e){}

var CFG = {
  fixedDt: 1 / 120,  // Chrono combat tick (WH frame-step default)
  maxSteps: 4,       // WH MAX_FIXED_STEPS — excess dropped, never carried
  collisionBase: 'assets/data/wh-collision/',
  autoInstall: true, // install the three wraps at load (guarded, removable)
  subsystems: {
    cloth: true, hair: true, springbones: true, jiggle: true,
    chronograpple: true, grabhold: true, ragdoll: true, props: true,
    collision: true
  },
  debug: false
};
try{
  if (W.BANNON_WH_PHYSICS_CFG && typeof W.BANNON_WH_PHYSICS_CFG === 'object') {
    var _oc = W.BANNON_WH_PHYSICS_CFG;
    for (var _k in _oc) {
      if (_k === 'subsystems' && _oc.subsystems && typeof _oc.subsystems === 'object') {
        for (var _s in _oc.subsystems) CFG.subsystems[_s] = _oc.subsystems[_s];
      } else CFG[_k] = _oc[_k];
    }
  }
}catch(e){}

function _fail(reason, extra){
  var r = { ok: false, reason: reason };
  if (extra) for (var k in extra) r[k] = extra[k];
  return r;
}
var _stats = { installedAt: 0, frames: 0, chronoTicks: 0, droppedTicks: 0, wraps: 0, attached: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

/* ---- WH frame-step.js, verbatim (pure, no deps) ---- */
var MAX_FIXED_STEPS = 4;
function drainFixedSteps(acc, fixedDt, maxSteps){
  maxSteps = (maxSteps != null) ? maxSteps : MAX_FIXED_STEPS;
  var steps = 0;
  while (acc >= fixedDt && steps < maxSteps) { acc -= fixedDt; steps++; }
  if (acc >= fixedDt) acc = 0; // cap hit: drop the excess, never carry it
  return { steps: steps, acc: acc };
}

/* ---- module lookups (all optional) ---- */
function mod(name){ try{ return W[name] || null; }catch(e){ return null; } }
function fighterCtor(){
  try{ if (W.Fighter) return W.Fighter; }catch(e){}
  try{ if (typeof Fighter !== 'undefined' && Fighter) return Fighter; }catch(e){}
  return null;
}

/* ---- registries ---- */
var _cloth = [];    // { sys, colliders } — sys.step(dt, colliders)
var _springs = [];  // { sys } — sys.update(dt, time)
var _capes = [];    // { points, prev, restLengths, opts }
var _collisionData = {}; // charKey -> { sdf, capsules, spheres, margin, friction }
var _acc = 0;       // Chrono fixed-step accumulator
var _time = 0;      // accumulated sim time (for spring update(dt, time))

function register(sys, kind, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!sys || typeof sys !== 'object') return _fail('bad-system');
    opts = opts || {};
    if (kind === 'cape' || (sys.points && sys.prev && sys.restLengths)) {
      if (!Array.isArray(sys.points) || !Array.isArray(sys.prev) || !Array.isArray(sys.restLengths)) return _fail('bad-cape');
      _capes.push(sys);
      return { ok: true, kind: 'cape', capes: _capes.length };
    }
    if (kind === 'spring' || (typeof sys.update === 'function' && typeof sys.step !== 'function')) {
      _springs.push({ sys: sys });
      return { ok: true, kind: 'spring', springs: _springs.length };
    }
    if (kind === 'cloth' || typeof sys.step === 'function') {
      // entry.rootBone: a HairChain's anchor bone — setRoot() from its
      // world position every frame so the strand follows the head.
      // entry.origin/cameraDist: ClothSheet.step's extra args (see step()).
      _cloth.push({ sys: sys, colliders: (opts.colliders || sys.colliders || []),
        rootBone: opts.rootBone || null, origin: opts.origin || null,
        cameraDist: (opts.cameraDist != null) ? opts.cameraDist : 0 });
      return { ok: true, kind: 'cloth', cloth: _cloth.length };
    }
    return _fail('unknown-system');
  }catch(e){ return _fail('register-failed', { detail: String(e && e.message || e) }); }
}
function unregister(sys){
  var n = 0;
  for (var i = _cloth.length - 1; i >= 0; i--) if (_cloth[i].sys === sys) { _cloth.splice(i, 1); n++; }
  for (var j = _springs.length - 1; j >= 0; j--) if (_springs[j].sys === sys) { _springs.splice(j, 1); n++; }
  for (var k = _capes.length - 1; k >= 0; k--) if (_capes[k] === sys) { _capes.splice(k, 1); n++; }
  return { ok: true, removed: n };
}
function clearRegistries(){
  var n = _cloth.length + _springs.length + _capes.length;
  _cloth = []; _springs = []; _capes = [];
  return { ok: true, cleared: n };
}

/* ---- per-frame dispatcher ---- */
function step(dt){
  try{
    if (!_enabled) return _fail('disabled');
    var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
    _time += stepDt;
    _stats.frames++;
    var out = { ok: true, chronoTicks: 0, grab: null, props: null,
      cloth: 0, springs: 0, capes: 0, errors: [] };
    // Chrono combat ticks (fixed-step drain, WH frame-step law).
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (CFG.subsystems.chronograpple && CH && typeof CH.stepActive === 'function') {
      var active = false;
      try{ var st = CH.state(); active = !!(st && st.active); }catch(e){}
      if (active) {
        _acc += stepDt;
        var drained = drainFixedSteps(_acc, CFG.fixedDt, CFG.maxSteps);
        if (drained.acc === 0 && _acc >= CFG.fixedDt * (CFG.maxSteps + 1)) _stats.droppedTicks++;
        _acc = drained.acc;
        for (var t = 0; t < drained.steps; t++) {
          try{ CH.stepActive(CFG.fixedDt); out.chronoTicks++; _stats.chronoTicks++; }catch(e){ out.errors.push('chrono:' + String(e && e.message || e)); break; }
        }
      } else _acc = 0;
    }
    // Grab-hold per-frame drain + auto throw release.
    var GH = mod('BANNON_WH_GRABHOLD');
    if (CFG.subsystems.grabhold && GH && typeof GH.update === 'function') {
      try{ out.grab = GH.update(stepDt); }catch(e){ out.errors.push('grabhold:' + String(e && e.message || e)); }
    }
    // Props mesh sync + expiry (never steps the shared world).
    var PR = mod('BANNON_WH_PROPS');
    if (CFG.subsystems.props && PR && typeof PR.step === 'function') {
      try{ out.props = PR.step(stepDt); }catch(e){ out.errors.push('props:' + String(e && e.message || e)); }
    }
    // Cloth / strand systems. Two step shapes exist in the WH stack:
    //   step(dt, colliders) — XPBDSolver, VerletSystem, HairChain, StrandHair
    //   step(dt, origin, colliders, cameraDist) — ClothSheet (4 declared args)
    // Dispatch on the declared arity so the colliders always reach the
    // solver. HairChains get their root re-anchored from the anchor bone's
    // world position (matrixWorld translation, no THREE dependency).
    if (CFG.subsystems.cloth) {
      for (var i = 0; i < _cloth.length; i++) {
        try{
          var entry = _cloth[i];
          if (entry.rootBone && typeof entry.sys.setRoot === 'function') {
            var m = entry.rootBone.matrixWorld;
            if (m && m.elements) entry.sys.setRoot(m.elements[12], m.elements[13], m.elements[14]);
            else if (entry.rootBone.position) entry.sys.setRoot(entry.rootBone.position.x, entry.rootBone.position.y, entry.rootBone.position.z);
          }
          if (entry.sys.step.length >= 3) entry.sys.step(stepDt, entry.origin || { x: 0, y: 0, z: 0 }, entry.colliders, entry.cameraDist);
          else entry.sys.step(stepDt, entry.colliders);
          out.cloth++;
        }catch(e){ out.errors.push('cloth[' + i + ']:' + String(e && e.message || e)); }
      }
    }
    // Spring systems (hair-spring, springbones, jiggle).
    if (CFG.subsystems.hair || CFG.subsystems.springbones || CFG.subsystems.jiggle) {
      for (var j = 0; j < _springs.length; j++) {
        try{ _springs[j].sys.update(stepDt, _time); out.springs++; }catch(e){ out.errors.push('spring[' + j + ']:' + String(e && e.message || e)); }
      }
    }
    // Cape chains (pure verlet; returns new points, prev = pre-step points).
    var CP = mod('BANNON_WH_CAPE');
    if (CFG.subsystems.cloth && CP && typeof CP.stepCapeChain === 'function') {
      for (var c = 0; c < _capes.length; c++) {
        try{
          var cape = _capes[c];
          var old = cape.points;
          var opts = cape.opts || {};
          if (opts.dt == null) opts = Object.assign({}, opts, { dt: stepDt });
          cape.points = CP.stepCapeChain(old, cape.prev, cape.restLengths, opts);
          cape.prev = old;
          out.capes++;
        }catch(e){ out.errors.push('cape[' + c + ']:' + String(e && e.message || e)); }
      }
    }
    return out;
  }catch(e){ return _fail('step-failed', { detail: String(e && e.message || e) }); }
}

/* ---- wraps ---- */
var _origClothUpdate = null;
var _origStartGrab = null;
var _origStartGroundLift = null;
var _wraps = { cloth: false, submission: false, grab: false };

function installClothWrap(){
  try{
    if (_wraps.cloth) return { ok: true, reason: 'already-installed' };
    var C = mod('BANNON_CLOTH');
    if (!C || typeof C.update !== 'function') return _fail('no-cloth-update');
    _origClothUpdate = C.update;
    var wrapped = function(dt){
      var r;
      try{ r = _origClothUpdate.call(this, dt); }catch(e){ throw e; }
      try{ if (_enabled) step(dt); }catch(e){}
      return r;
    };
    wrapped.__whPhysics = true;
    wrapped.__orig = _origClothUpdate;
    C.update = wrapped;
    _wraps.cloth = true;
    _stats.wraps++;
    return { ok: true };
  }catch(e){ return _fail('cloth-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeClothWrap(){
  try{
    var C = mod('BANNON_CLOTH');
    if (_origClothUpdate && C && C.update && C.update.__whPhysics) C.update = _origClothUpdate;
    _origClothUpdate = null;
    _wraps.cloth = false;
    return { ok: true };
  }catch(e){ return _fail('cloth-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function installSubmissionWrap(){
  try{
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (!CH || typeof CH.installWrap !== 'function') return _fail('no-chronograpple');
    var r = CH.installWrap();
    if (r && r.ok) { _wraps.submission = true; _stats.wraps++; }
    return r;
  }catch(e){ return _fail('submission-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeSubmissionWrap(){
  try{
    var CH = mod('BANNON_CHRONOGRAPPLE');
    if (CH && typeof CH.removeWrap === 'function') CH.removeWrap();
    _wraps.submission = false;
    return { ok: true };
  }catch(e){ return _fail('submission-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function installGrabWraps(){
  try{
    if (_wraps.grab) return { ok: true, reason: 'already-installed' };
    var F = fighterCtor();
    if (!F || !F.prototype || typeof F.prototype.startGrab !== 'function') return _fail('no-fighter');
    _origStartGrab = F.prototype.startGrab;
    var wrappedGrab = function(){
      var r = _origStartGrab.apply(this, arguments);
      if (r) {
        try{
          var GH = mod('BANNON_WH_GRABHOLD');
          if (_enabled && CFG.subsystems.grabhold && GH && typeof GH.onGrab === 'function' && this.grabTarget) {
            GH.onGrab(this, this.grabTarget);
          }
        }catch(e){}
      }
      return r;
    };
    wrappedGrab.__whPhysics = true;
    wrappedGrab.__orig = _origStartGrab;
    F.prototype.startGrab = wrappedGrab;
    if (typeof F.prototype.startGroundLift === 'function') {
      _origStartGroundLift = F.prototype.startGroundLift;
      var wrappedLift = function(){
        var r = _origStartGroundLift.apply(this, arguments);
        if (r) {
          try{
            var GH2 = mod('BANNON_WH_GRABHOLD');
            if (_enabled && CFG.subsystems.grabhold && GH2 && typeof GH2.onGrab === 'function' && this.grabTarget) {
              GH2.onGrab(this, this.grabTarget);
            }
          }catch(e){}
        }
        return r;
      };
      wrappedLift.__whPhysics = true;
      wrappedLift.__orig = _origStartGroundLift;
      F.prototype.startGroundLift = wrappedLift;
    }
    _wraps.grab = true;
    _stats.wraps++;
    return { ok: true, groundLift: !!_origStartGroundLift };
  }catch(e){ return _fail('grab-wrap-failed', { detail: String(e && e.message || e) }); }
}
function removeGrabWraps(){
  try{
    var F = fighterCtor();
    if (F && F.prototype) {
      if (_origStartGrab && F.prototype.startGrab && F.prototype.startGrab.__whPhysics) F.prototype.startGrab = _origStartGrab;
      if (_origStartGroundLift && F.prototype.startGroundLift && F.prototype.startGroundLift.__whPhysics) F.prototype.startGroundLift = _origStartGroundLift;
    }
    _origStartGrab = null;
    _origStartGroundLift = null;
    _wraps.grab = false;
    return { ok: true };
  }catch(e){ return _fail('grab-unwrap-failed', { detail: String(e && e.message || e) }); }
}
function install(){
  if (!_enabled) return _fail('disabled');
  var r = { ok: true, cloth: installClothWrap(), submission: installSubmissionWrap(), grab: installGrabWraps() };
  return r;
}
function uninstall(){
  var r = { ok: true, cloth: removeClothWrap(), submission: removeSubmissionWrap(), grab: removeGrabWraps() };
  try{ clearRegistries(); }catch(e){}
  return r;
}

/* ---- attachFighter: auto-attach the secondary-motion systems ---- */
function attachFighter(fighter){
  try{
    if (!_enabled) return _fail('disabled');
    if (!fighter || !fighter.model) return _fail('bad-fighter');
    var model = fighter.model;
    var out = { ok: true, cloth: 0, hairSpring: false, springbones: 0, notes: [] };
    var CH2 = mod('BANNON_WH_CLOTH_HAIR');
    if (CFG.subsystems.cloth && CH2 && typeof CH2.autoAttach === 'function') {
      try{
        var a = CH2.autoAttach(model);
        if (a && a.ok && a.attached) {
          // autoAttachCloth returns WRAPPERS, not systems:
          //   {object, sim, tag} for cloth, {object, chains, tag, rootBone} for hair.
          // Register the sim / each chain, and anchor hair chains to the
          // named root bone (default 'head') so they follow the skull.
          for (var i = 0; i < a.attached.length; i++) {
            var att = a.attached[i];
            if (att.sim) {
              var reg = register(att.sim, 'cloth');
              if (reg.ok) out.cloth++;
            }
            if (att.chains) {
              var bone = null;
              try{
                var want = att.rootBone || 'head';
                model.traverse(function(o){ if (!bone && o.isBone && o.name === want) bone = o; });
              }catch(e){}
              for (var c = 0; c < att.chains.length; c++) {
                var regC = register(att.chains[c], 'cloth', { rootBone: bone });
                if (regC.ok) out.cloth++;
              }
            }
          }
        } else if (a && !a.ok) out.notes.push('cloth-hair:' + a.reason);
      }catch(e){ out.notes.push('cloth-hair:' + String(e && e.message || e)); }
    }
    var HS = mod('BANNON_WH_HAIR_SPRING');
    if (CFG.subsystems.hair && HS && typeof HS.attach === 'function') {
      try{
        var h = HS.attach(model);
        if (h && h.ok && h.system) {
          var regH = register(h.system, 'spring');
          out.hairSpring = regH.ok;
        } else if (h && !h.ok) out.notes.push('hair-spring:' + h.reason);
        else if (h && h.reason) out.notes.push('hair-spring:' + h.reason);
      }catch(e){ out.notes.push('hair-spring:' + String(e && e.message || e)); }
    }
    var SB = mod('BANNON_WH_SPRINGBONES');
    if (CFG.subsystems.springbones && SB && typeof SB.autoDiscover === 'function') {
      try{
        var s = SB.autoDiscover(model);
        if (s && s.ok && s.system) {
          var regS = register(s.system, 'spring');
          if (regS.ok) out.springbones = s.chains || 0;
        } else if (s && !s.ok) out.notes.push('springbones:' + s.reason);
      }catch(e){ out.notes.push('springbones:' + String(e && e.message || e)); }
    }
    // Jiggle is NOT auto-attached: it needs an explicit family + chainIds
    // per character (creator lane calls BANNON_WH_JIGGLE.fromMesh +
    // register directly). Auto-attaching the WH 'female' default to every
    // wrestler would be wrong.
    _stats.attached++;
    return out;
  }catch(e){ return _fail('attach-failed', { detail: String(e && e.message || e) }); }
}

/* ---- baked collision data (per character, from the bake lane) ---- */
function loadCollisionData(charKey){
  var done = function(v){ return v; };
  try{
    if (!_enabled) return Promise.resolve(_fail('disabled'));
    if (!charKey) return Promise.resolve(_fail('bad-key'));
    if (_collisionData[charKey]) return Promise.resolve({ ok: true, cached: true, charKey: charKey });
    if (typeof fetch !== 'function') return Promise.resolve(_fail('no-fetch'));
    var COL = mod('BANNON_WH_COLLISION');
    if (!COL || typeof COL.BodySDF !== 'function') return Promise.resolve(_fail('no-collision-module'));
    var base = CFG.collisionBase.replace(/\/$$/, '') + '/';
    var key = String(charKey);
    return fetch(base + key + '-collision.json').then(function(res){
      if (!res.ok) throw { reason: 'no-baked-data', status: res.status };
      return res.json();
    }).then(function(manifest){
      if (!manifest || manifest.format !== 'wh-collision/v1') throw { reason: 'bad-format' };
      var sdfFile = (manifest.sdf && manifest.sdf.file) || (key + '-body.sdf.bin');
      var sdfHeader = (manifest.sdf && manifest.sdf.header) || (key + '-body.sdf.json');
      return fetch(base + sdfHeader).then(function(res2){
        if (!res2.ok) throw { reason: 'no-sdf-header', status: res2.status };
        return res2.json();
      }).then(function(header){
        return fetch(base + sdfFile).then(function(res3){
          if (!res3.ok) throw { reason: 'no-sdf-bin', status: res3.status };
          return res3.arrayBuffer();
        }).then(function(buf){
          // Int16 little-endian grid (bake-collision.mjs writes writeInt16LE).
          var view = new DataView(buf);
          var n = Math.floor(buf.byteLength / 2);
          var grid = new Int16Array(n);
          for (var i = 0; i < n; i++) grid[i] = view.getInt16(i * 2, true);
          var sdf = new COL.BodySDF(header, grid);
          var rec = { sdf: sdf, capsules: manifest.capsules || [], spheres: manifest.spheres || [],
            margin: (manifest.sdf && manifest.sdf.margin) || 0.004,
            friction: (manifest.sdf && manifest.sdf.friction) || 0.35 };
          _collisionData[key] = rec;
          return { ok: true, charKey: key, capsules: rec.capsules.length, spheres: rec.spheres.length,
            dims: header.dims, quant: header.quant };
        });
      });
    }).catch(function(e){
      if (e && e.reason) return _fail(e.reason, e.status != null ? { status: e.status } : null);
      return _fail('load-failed', { detail: String(e && e.message || e) });
    });
  }catch(e){ return Promise.resolve(_fail('load-failed', { detail: String(e && e.message || e) })); }
}
function collisionData(charKey){
  if (!charKey) return null;
  return _collisionData[String(charKey)] || null;
}

function status(){
  var mods = {};
  var names = ['BANNON_WH_COLLISION', 'BANNON_WH_CLOTH_XPBD', 'BANNON_WH_CLOTH_HAIR',
    'BANNON_WH_HAIR_STRANDS', 'BANNON_WH_HAIR_SPRING', 'BANNON_WH_SPRINGBONES',
    'BANNON_WH_CAPE', 'BANNON_WH_JIGGLE', 'BANNON_CHRONOGRAPPLE',
    'BANNON_WH_GRABHOLD', 'BANNON_WH_RAGDOLL', 'BANNON_WH_PROPS'];
  for (var i = 0; i < names.length; i++) {
    var m = mod(names[i]);
    mods[names[i]] = m ? { present: true, enabled: m.enabled !== false, version: m.version || '?' } : { present: false };
  }
  return { ok: true, enabled: _enabled, version: VERSION, modules: mods, wraps: _wraps,
    registries: { cloth: _cloth.length, springs: _springs.length, capes: _capes.length },
    collisionChars: Object.keys(_collisionData), subsystems: CFG.subsystems };
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var d1 = drainFixedSteps(1 / 30, 1 / 120, 4);
    chk('drain caps at 4 steps and drops the excess', d1.steps === 4 && d1.acc < 1e-12, 'steps=' + d1.steps + ' acc=' + d1.acc);
    var d2 = drainFixedSteps(1 / 60, 1 / 120, 4);
    chk('drain keeps a partial step', d2.steps === 2 && Math.abs(d2.acc) < 1e-12, 'steps=' + d2.steps);
    var d3 = drainFixedSteps(1 / 240, 1 / 120, 4);
    chk('drain returns 0 steps below one tick', d3.steps === 0 && Math.abs(d3.acc - 1 / 240) < 1e-12);
  }catch(e){ chk('drain', false, String(e)); }
  try{
    var fakeCloth = { steps: 0, step: function(dt, colliders){ this.steps++; } };
    var fakeSpring = { updates: 0, update: function(dt, t){ this.updates++; } };
    var r1 = register(fakeCloth);
    var r2 = register(fakeSpring);
    chk('register auto-detects step vs update systems', r1.ok && r1.kind === 'cloth' && r2.ok && r2.kind === 'spring');
    var st = step(1 / 60);
    chk('step drives registered systems', st.ok && fakeCloth.steps === 1 && fakeSpring.updates === 1,
      'cloth=' + fakeCloth.steps + ' springs=' + fakeSpring.updates);
    var u = unregister(fakeCloth);
    chk('unregister removes a system', u.ok && u.removed === 1 && _cloth.length === 0);
    unregister(fakeSpring);
  }catch(e){ chk('registries', false, String(e)); }
  try{
    // Wrap chaining is tested on mocks ONLY when no wrap is live: if the
    // hub already wrapped the real engine, touching the mocks would orphan
    // the real originals. Snapshot the hub's own wrap state regardless.
    var snapOrigC = _origClothUpdate, snapOrigG = _origStartGrab, snapOrigL = _origStartGroundLift;
    var snapWraps = { cloth: _wraps.cloth, submission: _wraps.submission, grab: _wraps.grab };
    if (snapWraps.cloth || snapWraps.grab || snapWraps.submission) {
      chk('wrap chaining skipped: wraps are live in this engine', true, 'live wraps are not disturbed by selfTest');
    } else {
    var order = [];
    var savedCloth = W.BANNON_CLOTH;
    W.BANNON_CLOTH = { update: function(dt){ order.push('orig'); } };
    var savedChrono = W.BANNON_CHRONOGRAPPLE;
    W.BANNON_CHRONOGRAPPLE = { installWrap: function(){ return { ok: true }; }, removeWrap: function(){ return { ok: true }; } };
    var savedFighter = W.Fighter;
    var grabCalls = 0;
    function MockFighter(){ this.grabTarget = null; }
    MockFighter.prototype.startGrab = function(){ this.grabTarget = { opts: { name: 'opp' } }; this.grappling = true; return true; };
    MockFighter.prototype.startGroundLift = function(){ this.grabTarget = { opts: { name: 'opp' } }; return true; };
    W.Fighter = MockFighter;
    var savedGH = W.BANNON_WH_GRABHOLD;
    W.BANNON_WH_GRABHOLD = { onGrab: function(){ grabCalls++; return { ok: true }; }, update: function(){ return { ok: true, events: [], pairs: 0 }; } };
    try{
      var inst = install();
      chk('install wraps cloth + submission + grab', inst.ok && inst.cloth.ok && inst.submission.ok && inst.grab.ok,
        JSON.stringify({ cloth: inst.cloth.reason || 'ok', sub: inst.submission.reason || 'ok', grab: inst.grab.reason || 'ok' }));
      W.BANNON_CLOTH.update(1 / 60);
      chk('wrapped cloth update runs the original first', order.length === 1 && order[0] === 'orig');
      var mf = new MockFighter();
      var gr = mf.startGrab();
      chk('wrapped startGrab seeds the grabhold after the original', gr === true && grabCalls === 1 && mf.grabTarget !== null, 'calls=' + grabCalls);
      var inst2 = install();
      chk('install is idempotent', inst2.cloth.reason === 'already-installed' && inst2.grab.reason === 'already-installed');
      var un = uninstall();
      chk('uninstall restores the originals', un.ok && !_wraps.cloth && !_wraps.grab && W.BANNON_CLOTH.update.__whPhysics !== true);
      var mf2 = new MockFighter();
      mf2.startGrab();
      chk('grab wrap is gone after uninstall', grabCalls === 1, 'calls=' + grabCalls);
    } finally {
      if (savedCloth === undefined) delete W.BANNON_CLOTH; else W.BANNON_CLOTH = savedCloth;
      if (savedChrono === undefined) delete W.BANNON_CHRONOGRAPPLE; else W.BANNON_CHRONOGRAPPLE = savedChrono;
      if (savedFighter === undefined) delete W.Fighter; else W.Fighter = savedFighter;
      if (savedGH === undefined) delete W.BANNON_WH_GRABHOLD; else W.BANNON_WH_GRABHOLD = savedGH;
      _origClothUpdate = snapOrigC; _origStartGrab = snapOrigG; _origStartGroundLift = snapOrigL;
      _wraps.cloth = snapWraps.cloth; _wraps.submission = snapWraps.submission; _wraps.grab = snapWraps.grab;
    }
    }
  }catch(e){ chk('wraps', false, String(e)); }
  try{
    var bad = register({ noMethods: true });
    chk('register refuses an unknown system honestly', !bad.ok && bad.reason === 'unknown-system');
    var bad2 = attachFighter(null);
    chk('attachFighter refuses a null fighter', !bad2.ok && bad2.reason === 'bad-fighter');
  }catch(e){ chk('guards', false, String(e)); }
  try{
    var ran = 0, skipped = [], failed = [];
    var names = ['BANNON_WH_COLLISION', 'BANNON_WH_CLOTH_XPBD', 'BANNON_WH_CLOTH_HAIR',
      'BANNON_WH_HAIR_STRANDS', 'BANNON_WH_HAIR_SPRING', 'BANNON_WH_SPRINGBONES',
      'BANNON_WH_CAPE', 'BANNON_WH_JIGGLE', 'BANNON_CHRONOGRAPPLE',
      'BANNON_WH_GRABHOLD', 'BANNON_WH_RAGDOLL', 'BANNON_WH_PROPS'];
    for (var i = 0; i < names.length; i++) {
      var m = mod(names[i]);
      if (!m || typeof m.selfTest !== 'function') continue;
      // A module stubbed off at load (kill switch) is a SKIP, not a
      // failure — off-by-choice must not read as broken.
      if (m.enabled === false) { skipped.push(names[i]); continue; }
      ran++;
      try{
        var r = m.selfTest();
        if (!r || r.fail > 0) failed.push(names[i] + ':' + (r ? r.fail + '/' + r.total : 'no-result'));
      }catch(e){ failed.push(names[i] + ':threw'); }
    }
    chk('every present, enabled module selfTest passes', failed.length === 0 && ran > 0,
      'ran=' + ran + (skipped.length ? ' skipped(off)=' + skipped.join(',') : '') + (failed.length ? ' failed=' + failed.join(', ') : ''));
  }catch(e){ chk('module selfTests', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  drainFixedSteps: drainFixedSteps,
  MAX_FIXED_STEPS: MAX_FIXED_STEPS,
  register: register,
  unregister: unregister,
  clearRegistries: clearRegistries,
  step: step,
  install: install,
  uninstall: uninstall,
  installClothWrap: installClothWrap,
  removeClothWrap: removeClothWrap,
  installSubmissionWrap: installSubmissionWrap,
  removeSubmissionWrap: removeSubmissionWrap,
  installGrabWraps: installGrabWraps,
  removeGrabWraps: removeGrabWraps,
  attachFighter: attachFighter,
  loadCollisionData: loadCollisionData,
  collisionData: collisionData,
  wraps: _wraps,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
if (!_enabled) {
  // master kill switch at load: stub namespace, no wraps, no side effects.
  W.BANNON_WH_PHYSICS = {
    version: VERSION, enabled: false, reason: 'off-at-load', cfg: CFG,
    status: function(){ return { ok: false, reason: 'off-at-load', version: VERSION, enabled: false }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: 'off-at-load' }] }; },
    enable: function(){ return { ok: false, reason: 'off-at-load — reload with the flag cleared to install' }; },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
} else {
  W.BANNON_WH_PHYSICS = NS;
  try{ if (CFG.autoInstall) install(); }catch(e){}
}
})();
// === BANNON_WH_PHYSICS — END ===
