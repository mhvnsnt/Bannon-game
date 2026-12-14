// === BANNON_WH_PROPS — BEGIN ===
/* ==========================================================================
   BANNON_WH_PROPS v1.0.0 — arena props, impact debris, KO tumble (Rapier)
   --------------------------------------------------------------------------
   RAPier PORT of western-heart game/js/physics.js (WHPhysics, cannon-es).
   Same public API (addProp / loadArenaProps / blast / debris / koTumble /
   step), same semantics, same defaults — but the bodies live in Bannon's
   SHARED Rapier world (window.__bpw, stepped by BPHYS.step), NOT in a
   second physics engine. cannon-es is NOT vendored: Bannon already runs
   Rapier 0.14, and a second solver would double-drive the same props.

   WH scope is preserved: VISUALS ONLY — arena props, impact debris, KO
   tumble. Combat simulation must never read physics state. step() syncs
   meshes and expires short-lived bodies; it NEVER steps the shared world
   (BPHYS owns world stepping — verified by selfTest).

   The original WH physics.js + the vendored cannon-es.js ship in the
   pull-in package under reference/cannon-es/ with a Blob-import recipe,
   so a future lane can land the literal cannon-es form if the parent
   overrules this port.

   Source: mhvnsnt/western-heart game/js/physics.js
           (main @ 9c3461db41ff00decc216391ef35fcd8c7e57280)
   Ported: 2026-11-21 — WH pull-in lane (physics).
   Brick: append-only, kill switch BANNON_WH_PROPS_OFF, never-throws
   {ok, reason} contract, selfTest() returns {pass, fail, total, results}.
   Depends on: window.__bpw (shared Rapier world) + window.RAPIER.
   Optional: THREE (loadArenaProps / debris meshes), window.scene,
   BANNON_ACTIVERAGDOLL.registerProp (prop seam — called when present).
   ========================================================================== */
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
var VERSION = '1.0.0';
if (W.BANNON_WH_PROPS) return; // double-install guard
var _enabled = true;
try{ if (W.BANNON_WH_PROPS_OFF) _enabled = false; }catch(e){}

var CFG = {
  gravity: -14,      // WH physics.js default (informational — the shared world owns gravity)
  debrisLife: 1.1,
  koLife: 2.2,
  koLerp: 0.35,
  maxDensity: 200,
  minDensity: 0.05,
  debug: false
};
try{
  if (W.BANNON_WH_PROPS_CFG && typeof W.BANNON_WH_PROPS_CFG === 'object') {
    for (var _k in W.BANNON_WH_PROPS_CFG) CFG[_k] = W.BANNON_WH_PROPS_CFG[_k];
  }
}catch(e){}

function _fail(reason, extra){
  var r = { ok: false, reason: reason };
  if (extra) for (var k in extra) r[k] = extra[k];
  return r;
}
var _stats = { installedAt: 0, props: 0, blasts: 0, debris: 0, tumbles: 0, seamCalls: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function rapier(){
  try{ if (W.RAPIER && typeof W.RAPIER.World === 'function') return W.RAPIER; }catch(e){}
  try{ if (typeof RAPIER !== 'undefined' && RAPIER && typeof RAPIER.World === 'function') return RAPIER; }catch(e){}
  return null;
}
function sharedWorld(){
  try{ if (W.__bpw) return W.__bpw; }catch(e){}
  try{ if (W.BPHYS && typeof W.BPHYS.world === 'function') return W.BPHYS.world(); }catch(e){}
  return null;
}
function three(){
  try{ if (W.THREE) return W.THREE; }catch(e){}
  try{ if (typeof THREE !== 'undefined' && THREE) return THREE; }catch(e){}
  return null;
}

/* ------------------------------------------------------------------ */
/* RapierProps — WH WHPhysics, same method names, Rapier bodies.       */
/* ------------------------------------------------------------------ */
function RapierProps(){
  this.ready = false;
  this.R = null;
  this.world = null;
  this.bodies = [];  // {body, mesh, life} — short-lived (debris, KO proxies)
  this.props = [];   // arena prop bodies (persistent)
  this.scene = null;
  this.seamUsed = false;
}
/* Bind the shared world. scene is optional: only loadArenaProps/debris
   need it (they create meshes); addProp/blast/koTumble work without it. */
RapierProps.prototype.init = function(scene, opts){
  opts = opts || {};
  var R = rapier();
  if (!R) return null;
  var w = sharedWorld();
  if (!w) return null;
  this.R = R;
  this.world = w;
  this.scene = scene || null;
  try{ if (!this.scene && W.scene) this.scene = W.scene; }catch(e){}
  this.ready = true;
  return this;
};
/* mass -> Rapier density via the collider's volume (Rapier has no mass
   setter on a collider; density x volume = mass). */
function densityFor(mass, volume){
  var d = mass / Math.max(volume, 1e-6);
  return Math.max(CFG.minDensity, Math.min(CFG.maxDensity, d));
}
RapierProps.prototype.addProp = function(mesh, opts){
  opts = opts || {};
  if (!this.ready) return null;
  var mass = (opts.mass != null) ? opts.mass : 2;
  var shape = opts.shape || 'box';
  var radius = (opts.radius != null) ? opts.radius : 0.3;
  var R = this.R;
  var desc;
  if (shape === 'sphere') {
    desc = R.ColliderDesc.ball(radius);
    desc.setDensity(densityFor(mass, (4 / 3) * Math.PI * radius * radius * radius));
  } else {
    var hx = 0.35, hy = 0.35, hz = 0.35;
    try{
      mesh.geometry.computeBoundingBox();
      var s = { x: 0, y: 0, z: 0 };
      mesh.geometry.boundingBox.getSize(s);
      hx = s.x / 2; hy = s.y / 2; hz = s.z / 2;
    }catch(e){}
    desc = R.ColliderDesc.cuboid(hx, hy, hz);
    desc.setDensity(densityFor(mass, (2 * hx) * (2 * hy) * (2 * hz)));
  }
  desc.setRestitution(0);
  var rbDesc = R.RigidBodyDesc.dynamic()
    .setTranslation(mesh.position.x, mesh.position.y, mesh.position.z)
    .setLinearDamping(0.05)
    .setAngularDamping(0.4);
  try{
    if (mesh.quaternion) rbDesc.setRotation({ x: mesh.quaternion.x, y: mesh.quaternion.y, z: mesh.quaternion.z, w: mesh.quaternion.w });
  }catch(e){}
  var body = this.world.createRigidBody(rbDesc);
  this.world.createCollider(desc, body);
  var rec = { body: body, mesh: mesh, prop: true };
  this.props.push(rec);
  try{ mesh.userData.whPhys = rec; mesh.userData.bannonWhProp = rec; }catch(e){}
  _stats.props++;
  // ACTIVERAGDOLL prop seam (optional): let the active-ragdoll lane know
  // the prop exists so fighter/prop impulses can flow through its seam.
  try{
    var AR = W.BANNON_ACTIVERAGDOLL;
    if (AR && typeof AR.registerProp === 'function') {
      AR.registerProp(mesh, rec);
      this.seamUsed = true;
      _stats.seamCalls++;
    }
  }catch(e){}
  return rec;
};
/* Load breakable props from a tools/procgen/arena-gen three.json arena.
   arenaJson.props: [{x, z, kind: crate|barrel|lantern, breakable}]. */
RapierProps.prototype.loadArenaProps = function(arenaJson, opts){
  opts = opts || {};
  var y = (opts.y != null) ? opts.y : 0.5;
  if (!this.ready || !this.scene) return [];
  var T = three();
  if (!T) return [];
  var kinds = {
    crate:   { geo: function(){ return new T.BoxGeometry(0.7, 0.7, 0.7); },      color: 0x8a5a2b, mass: 3 },
    barrel:  { geo: function(){ return new T.CylinderGeometry(0.32, 0.32, 0.9, 10); }, color: 0x5a3a22, mass: 4 },
    lantern: { geo: function(){ return new T.SphereGeometry(0.28, 10, 8); },      color: 0xff9a3c, mass: 1 }
  };
  var out = [];
  var list = (arenaJson && arenaJson.props) || [];
  for (var i = 0; i < list.length; i++) {
    var pr = list[i];
    var spec = kinds[pr.kind] || kinds.crate;
    var mesh = new T.Mesh(spec.geo(), new T.MeshStandardMaterial({ color: spec.color, roughness: 0.85 }));
    mesh.position.set(pr.x, y, pr.z);
    mesh.castShadow = true;
    mesh.userData.whProp = { mass: spec.mass, shape: pr.kind === 'lantern' ? 'sphere' : 'box', radius: 0.3 };
    this.scene.add(mesh);
    this.addProp(mesh, mesh.userData.whProp);
    out.push(mesh);
  }
  return out;
};
/* Shove the nearest prop bodies away from a point (hit knockback). */
RapierProps.prototype.blast = function(point, opts){
  opts = opts || {};
  var radius = (opts.radius != null) ? opts.radius : 2.2;
  var power = (opts.power != null) ? opts.power : 6;
  if (!this.ready) return 0;
  var n = 0;
  for (var i = 0; i < this.props.length; i++) {
    var rec = this.props[i];
    var t = rec.body.translation();
    var dx = t.x - point.x, dy = t.y - point.y, dz = t.z - point.z;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > radius || dist < 1e-4) continue;
    var f = (1 - dist / radius) * power;
    dx /= dist; dy /= dist; dz /= dist;
    try{
      rec.body.applyImpulse({ x: dx * f, y: dy * f * 0.7 + f * 0.35, z: dz * f }, true);
      rec.body.setAngvel({ x: (Math.random() - 0.5) * f, y: (Math.random() - 0.5) * f, z: (Math.random() - 0.5) * f }, true);
      n++;
    }catch(e){}
  }
  _stats.blasts++;
  return n;
};
/* Spawn short-lived physical debris chunks at a hit point. */
RapierProps.prototype.debris = function(point, opts){
  opts = opts || {};
  var count = (opts.count != null) ? opts.count : 6;
  var color = (opts.color != null) ? opts.color : 0xffcf4d;
  var size = (opts.size != null) ? opts.size : 0.07;
  var life = (opts.life != null) ? opts.life : CFG.debrisLife;
  var power = (opts.power != null) ? opts.power : 5;
  if (!this.ready || !this.scene) return 0;
  var T = three();
  if (!T) return 0;
  var R = this.R;
  var n = 0;
  for (var i = 0; i < count; i++) {
    var r = size * (0.6 + Math.random() * 0.8);
    var body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(
        point.x + (Math.random() - 0.5) * 0.3,
        point.y + (Math.random() - 0.5) * 0.3,
        point.z + (Math.random() - 0.5) * 0.3));
    var cdesc = R.ColliderDesc.ball(r);
    cdesc.setDensity(densityFor(0.4, (4 / 3) * Math.PI * r * r * r));
    this.world.createCollider(cdesc, body);
    var th = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.9;
    try{
      body.setLinvel({ x: Math.cos(th) * power * (0.4 + Math.random() * 0.6), y: up * power * 0.6, z: Math.sin(th) * power * (0.4 + Math.random() * 0.6) }, true);
      body.setAngvel({ x: Math.random() * 12 - 6, y: Math.random() * 12 - 6, z: Math.random() * 12 - 6 }, true);
    }catch(e){}
    var mesh = new T.Mesh(
      new T.SphereGeometry(size, 6, 5),
      new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95 }));
    try{ var bt = body.translation(); mesh.position.set(bt.x, bt.y, bt.z); }catch(e){}
    this.scene.add(mesh);
    this.bodies.push({ body: body, mesh: mesh, life: life });
    n++;
  }
  _stats.debris += n;
  return n;
};
/* KO tumble: give the fighter's root a physical launch (visual only).
   The game's own KO animation stays authoritative; this adds the
   ragdoll-lite tumble on top via a proxy body the caller samples. */
RapierProps.prototype.koTumble = function(fighterRoot, opts){
  opts = opts || {};
  var power = (opts.power != null) ? opts.power : 7;
  var up = (opts.up != null) ? opts.up : 4;
  if (!this.ready) return null;
  var R = this.R;
  var body = this.world.createRigidBody(R.RigidBodyDesc.dynamic()
    .setTranslation(fighterRoot.position.x, fighterRoot.position.y, fighterRoot.position.z)
    .setLinearDamping(0.12));
  var cdesc = R.ColliderDesc.ball(0.55);
  cdesc.setDensity(densityFor(80, (4 / 3) * Math.PI * 0.55 * 0.55 * 0.55));
  this.world.createCollider(cdesc, body);
  var dir = fighterRoot.position.x >= 0 ? 1 : -1;
  try{
    body.setLinvel({ x: dir * power * (0.7 + Math.random() * 0.6), y: up, z: (Math.random() - 0.5) * 2 }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 6, y: 0, z: dir * (3 + Math.random() * 3) }, true);
  }catch(e){}
  var rec = { body: body, mesh: null, life: CFG.koLife, koProxy: true, root: fighterRoot };
  this.bodies.push(rec);
  _stats.tumbles++;
  return rec;
};
/* Sync meshes + expire short-lived bodies. NEVER steps the shared world
   — BPHYS.step owns world stepping. Call once per frame (hub.step). */
RapierProps.prototype.step = function(dt){
  if (!this.ready) return { ok: false, reason: 'not-ready' };
  var stepDt = (typeof dt === 'number' && dt > 0) ? Math.min(dt, 1 / 30) : 1 / 60;
  var sync = function(rec){
    if (rec.mesh && rec.body) {
      try{
        var t = rec.body.translation();
        rec.mesh.position.set(t.x, t.y, t.z);
        var q = rec.body.rotation();
        if (q && rec.mesh.quaternion) rec.mesh.quaternion.set(q.x, q.y, q.z, q.w);
        if (rec.mesh.material && rec.life != null && rec.life < 0.5) {
          rec.mesh.material.opacity = Math.max(0, rec.life / 0.5) * 0.95;
        }
      }catch(e){}
    }
  };
  for (var i = 0; i < this.props.length; i++) sync(this.props[i]);
  var expired = 0;
  for (var j = this.bodies.length - 1; j >= 0; j--) {
    var rec2 = this.bodies[j];
    rec2.life -= stepDt;
    if (rec2.koProxy && rec2.root) {
      try{
        var pt = rec2.body.translation();
        rec2.root.position.lerp({ x: pt.x, y: pt.y, z: pt.z }, CFG.koLerp);
      }catch(e){}
    }
    sync(rec2);
    if (rec2.life <= 0) {
      try{
        if (rec2.mesh) {
          if (this.scene) this.scene.remove(rec2.mesh);
          if (rec2.mesh.geometry && rec2.mesh.geometry.dispose) rec2.mesh.geometry.dispose();
          if (rec2.mesh.material && rec2.mesh.material.dispose) rec2.mesh.material.dispose();
        }
        this.world.removeRigidBody(rec2.body);
      }catch(e){}
      this.bodies.splice(j, 1);
      expired++;
    }
  }
  return { ok: true, props: this.props.length, bodies: this.bodies.length, expired: expired };
};
RapierProps.prototype.removeProp = function(mesh){
  for (var i = this.props.length - 1; i >= 0; i--) {
    if (this.props[i].mesh === mesh) {
      try{ this.world.removeRigidBody(this.props[i].body); }catch(e){}
      try{ delete mesh.userData.whPhys; delete mesh.userData.bannonWhProp; }catch(e){}
      this.props.splice(i, 1);
      return true;
    }
  }
  return false;
};
RapierProps.prototype.clear = function(){
  var n = 0;
  while (this.bodies.length) {
    var rec = this.bodies.pop();
    try{ if (rec.mesh && this.scene) this.scene.remove(rec.mesh); }catch(e){}
    try{ this.world.removeRigidBody(rec.body); }catch(e){}
    n++;
  }
  while (this.props.length) {
    var p = this.props.pop();
    try{ this.world.removeRigidBody(p.body); }catch(e){}
    n++;
  }
  return n;
};

/* ------------------------------------------------------------------ */
/* Module namespace — singleton + brick contract.                      */
/* ------------------------------------------------------------------ */
var _props = new RapierProps();
function status(){
  return { ok: true, enabled: _enabled, version: VERSION, ready: _props.ready,
    props: _props.props.length, bodies: _props.bodies.length, seamUsed: _props.seamUsed,
    rapier: !!rapier(), world: !!sharedWorld(), three: !!three() };
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var worldSteps = 0, bodies = [], colliders = [];
    function fakeBody(x, y, z){
      return {
        _t: { x: x, y: y, z: z }, _q: { x: 0, y: 0, z: 0, w: 1 }, _imp: null, _lin: null, _ang: null,
        translation: function(){ return this._t; },
        rotation: function(){ return this._q; },
        applyImpulse: function(imp, wake){ this._imp = imp; },
        setLinvel: function(v, wake){ this._lin = v; },
        setAngvel: function(v, wake){ this._ang = v; }
      };
    }
    var FakeR = {
      World: function(){},
      RigidBodyDesc: { dynamic: function(){
        var d = { _t: [0, 0, 0], _q: { x: 0, y: 0, z: 0, w: 1 } };
        d.setTranslation = function(x, y, z){ d._t = [x, y, z]; return d; };
        d.setRotation = function(q){ d._q = q; return d; };
        d.setLinearDamping = function(){ return d; };
        d.setAngularDamping = function(){ return d; };
        return d;
      } },
      ColliderDesc: {
        ball: function(r){ var c = { _r: r, _d: 0 }; c.setDensity = function(v){ c._d = v; return c; }; c.setRestitution = function(){ return c; }; return c; },
        cuboid: function(hx, hy, hz){ var c = { _h: [hx, hy, hz], _d: 0 }; c.setDensity = function(v){ c._d = v; return c; }; c.setRestitution = function(){ return c; }; return c; }
      }
    };
    var fakeWorld = {
      step: function(){ worldSteps++; },
      createRigidBody: function(desc){ var b = fakeBody(desc._t[0], desc._t[1], desc._t[2]); bodies.push(b); return b; },
      createCollider: function(desc, body){ colliders.push([desc, body]); return {}; },
      removeRigidBody: function(b){ var k = bodies.indexOf(b); if (k !== -1) bodies.splice(k, 1); }
    };
    function fakeVec3(x, y, z){
      return { x: x || 0, y: y || 0, z: z || 0,
        set: function(a, b, c){ this.x = a; this.y = b; this.z = c; return this; },
        copy: function(v){ this.x = v.x; this.y = v.y; this.z = v.z; return this; },
        lerp: function(v, a){ this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; } };
    }
    function fakeMesh(){
      return { position: fakeVec3(0, 0, 0), quaternion: { x: 0, y: 0, z: 0, w: 1, set: function(x, y, z, w){ this.x = x; this.y = y; this.z = z; this.w = w; } },
        userData: {}, castShadow: false,
        geometry: { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.7; s.y = 0.7; s.z = 0.7; return s; } }, dispose: function(){} },
        material: { opacity: 1, dispose: function(){} } };
    }
    var FakeT = {
      Mesh: function(geo, mat){ var m = fakeMesh(); m.geometry = geo; m.material = mat; return m; },
      BoxGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.7; s.y = 0.7; s.z = 0.7; return s; } }, dispose: function(){} }; },
      CylinderGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.64; s.y = 0.9; s.z = 0.64; return s; } }, dispose: function(){} }; },
      SphereGeometry: function(){ return { computeBoundingBox: function(){}, boundingBox: { getSize: function(s){ s.x = 0.14; s.y = 0.14; s.z = 0.14; return s; } }, dispose: function(){} }; },
      MeshStandardMaterial: function(o){ return { color: o && o.color, roughness: 0.85, dispose: function(){} }; },
      MeshBasicMaterial: function(o){ return { color: o && o.color, transparent: true, opacity: 0.95, dispose: function(){} }; }
    };
    var fakeScene = { _added: [], add: function(m){ this._added.push(m); }, remove: function(m){ var k = this._added.indexOf(m); if (k !== -1) this._added.splice(k, 1); } };
    var savedR = W.RAPIER, savedW = W.__bpw, savedT = W.THREE;
    W.RAPIER = FakeR; W.__bpw = fakeWorld; W.THREE = FakeT;
    try{
      var P = new RapierProps();
      chk('addProp before init returns null', P.addProp(fakeMesh()) === null);
      chk('init binds the shared world', P.init(fakeScene) === P && P.ready);
      var m1 = fakeMesh(); m1.position.set(1, 0.5, 0);
      var rec = P.addProp(m1, { mass: 3, shape: 'box' });
      chk('addProp creates a body + collider and tags userData',
        !!rec && bodies.length === 1 && colliders.length === 1 && m1.userData.whPhys === rec && m1.userData.bannonWhProp === rec);
      chk('density derives from mass/volume', colliders[0][0]._d > 0 && Math.abs(colliders[0][0]._d - 3 / (0.7 * 0.7 * 0.7)) < 1e-6,
        'density=' + colliders[0][0]._d.toFixed(3));
      var m2 = fakeMesh(); m2.position.set(10, 0.5, 0);
      P.addProp(m2, { mass: 2, shape: 'sphere', radius: 0.3 });
      // Blast from 0.5 m off the prop: a blast AT the prop's exact position
      // has zero direction (dist < 1e-4) and is skipped by design (WH rule).
      var hit = P.blast({ x: 0.5, y: 0.5, z: 0 }, { radius: 2.2, power: 6 });
      chk('blast hits props in radius only', hit === 1 && bodies[0]._imp !== null && bodies[1]._imp === null, 'hit=' + hit);
      var made = P.debris({ x: 0, y: 1, z: 0 }, { count: 3, life: 0.01 });
      chk('debris spawns counted bodies', made === 3 && P.bodies.length === 3, 'made=' + made);
      var root = { position: fakeVec3(0, 1, 0) };
      var tum = P.koTumble(root, { power: 7, up: 4 });
      chk('koTumble returns a proxy with life', !!tum && tum.koProxy && tum.life === CFG.koLife && tum.body._lin !== null);
      var before = bodies.length;
      var st = P.step(0.2);
      chk('step expires short-lived bodies and never steps the world',
        st.ok && P.bodies.length === 1 && bodies.length === before - 3 && worldSteps === 0,
        'bodies=' + P.bodies.length + ' worldSteps=' + worldSteps);
      for (var s = 0; s < 70; s++) P.step(1 / 30); // ~2.33 s of frames > KO life 2.2
      chk('step expires the KO proxy after its life', P.bodies.length === 0, 'bodies=' + P.bodies.length);
      var loaded = P.loadArenaProps({ props: [{ x: 1, z: 1, kind: 'crate' }, { x: 2, z: 2, kind: 'lantern' }, { x: 3, z: 3, kind: 'nope' }] });
      chk('loadArenaProps builds 3 meshes (unknown kind falls back to crate)',
        loaded.length === 3 && P.props.length === 5, 'loaded=' + loaded.length + ' props=' + P.props.length);
      var removed = P.removeProp(m1);
      chk('removeProp drops the body and the tag', removed && P.props.length === 4 && !m1.userData.whPhys);
      var cleared = P.clear();
      chk('clear empties everything', cleared === 4 && P.props.length === 0 && bodies.length === 0, 'cleared=' + cleared);
    } finally {
      if (savedR === undefined) delete W.RAPIER; else W.RAPIER = savedR;
      if (savedW === undefined) delete W.__bpw; else W.__bpw = savedW;
      if (savedT === undefined) delete W.THREE; else W.THREE = savedT;
    }
  }catch(e){ chk('selfTest harness', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  cfg: CFG,
  RapierProps: RapierProps,
  instance: _props,
  init: function(scene, opts){
    if (!_enabled) return _fail('disabled');
    var r = _props.init(scene, opts);
    if (!r) return _fail(!rapier() ? 'no-rapier' : 'no-world');
    return { ok: true, ready: true, scene: !!_props.scene };
  },
  addProp: function(mesh, opts){
    if (!_enabled) return _fail('disabled');
    var r = _props.addProp(mesh, opts);
    return r ? { ok: true, rec: r } : _fail(_props.ready ? 'add-failed' : 'not-ready');
  },
  loadArenaProps: function(arenaJson, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    if (!_props.scene) return _fail('no-scene');
    if (!three()) return _fail('no-three');
    var out = _props.loadArenaProps(arenaJson, opts);
    return { ok: true, meshes: out, count: out.length };
  },
  blast: function(point, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    return { ok: true, hit: _props.blast(point, opts) };
  },
  debris: function(point, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    if (!_props.scene) return _fail('no-scene');
    if (!three()) return _fail('no-three');
    return { ok: true, count: _props.debris(point, opts) };
  },
  koTumble: function(fighterRoot, opts){
    if (!_enabled) return _fail('disabled');
    if (!_props.ready) return _fail('not-ready');
    var r = _props.koTumble(fighterRoot, opts);
    return r ? { ok: true, rec: r } : _fail('tumble-failed');
  },
  step: function(dt){
    if (!_enabled) return _fail('disabled');
    return _props.step(dt);
  },
  removeProp: function(mesh){ return { ok: _props.removeProp(mesh) }; },
  clear: function(){ return { ok: true, cleared: _props.clear() }; },
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
if (!_enabled) {
  // kill switch at load: stub namespace, no side effects.
  W.BANNON_WH_PROPS = {
    version: VERSION, enabled: false, reason: 'off-at-load', cfg: CFG, RapierProps: RapierProps,
    status: function(){ return { ok: false, reason: 'off-at-load', version: VERSION, enabled: false }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: 'off-at-load' }] }; },
    enable: function(){ return { ok: false, reason: 'off-at-load — reload with the flag cleared to install' }; },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
} else {
  W.BANNON_WH_PROPS = NS;
}
})();
// === BANNON_WH_PROPS — END ===
