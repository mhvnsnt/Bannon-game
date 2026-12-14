// ===== BANNON_PPP_XPBD — XPBD soft-body solver + jiggle engine =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/xpbd.js (XPBD: Distance/Volume/ShapeMatch
// constraints + substepped solver, three.js-agnostic) +
// lab/core/jiggle-engine.js (Verlet rope chains: hair, skirt, belly,
// thigh, ...). The jiggle engine drives BONES only — it never touches
// Rapier bodies, so it cannot double-drive the ragdoll. Spring-fit
// presets live in assets/physics/ppp/mocap/spring-fit-v*.json.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_XPBD_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_XPBD.disable() / .enable(). Tuning: window.BANNON_PPP_XPBD_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_XPBD) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_XPBD_OFF === true;
var CFG = window.BANNON_PPP_XPBD_CFG || {};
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
 * Source: mhvnsnt/physics-playground-pwa lab/core/xpbd.js
 * SHA-256 of the staged source: ed5874a7416c1d27c5abcb4e296b377b7c783fa7d8281529edb69e4569ca694f
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — XPBD core (framework-free, three.js-agnostic).
 * Port of the constraint set from Physics-sandbox-playground
 * (src/physics/deformable: XPBDSolver, Distance/Bend/Volume/ShapeMatching)
 * to plain JS so labs and Western-heart can share it. Works on flat
 * Float32Array positions; UMD export (window.XPBD / module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XPBD = factory();
}(__pppRoot, function () {
'use strict';

function Body(positions, invMass) {
  var n = positions.length / 3;
  this.n = n;
  this.x = new Float32Array(positions);
  this.p = new Float32Array(positions);   // predicted
  this.v = new Float32Array(n * 3);
  this.rest = new Float32Array(positions);
  this.w = invMass ? new Float32Array(invMass) : new Float32Array(n).fill(1);
  this.constraints = [];
}
Body.prototype.pin = function (i) { this.w[i] = 0; return this; };

function d3(a, i, j) {
  var dx = a[i*3]-a[j*3], dy = a[i*3+1]-a[j*3+1], dz = a[i*3+2]-a[j*3+2];
  return Math.sqrt(dx*dx+dy*dy+dz*dz);
}

/* Distance: |pi-pj| = rest. compliance in m/N (0 = rigid). */
function Distance(i, j, rest, compliance) { this.i=i; this.j=j; this.rest=rest; this.c=compliance||0; }
Distance.prototype.solve = function (b, dt) {
  var p=b.p, i=this.i, j=this.j, wi=b.w[i], wj=b.w[j], W=wi+wj;
  if (!W) return;
  var len = d3(p,i,j); if (len < 1e-9) return;
  var C = len - this.rest, alpha = this.c/(dt*dt);
  var s = -C/(W+alpha)/len;
  for (var k=0;k<3;k++){ var g=p[i*3+k]-p[j*3+k]; p[i*3+k]+=wi*s*g; p[j*3+k]-=wj*s*g; }
};

/* Tet volume preservation (6V = rest). */
function Volume(a, b2, c, d, rest6, compliance) { this.ids=[a,b2,c,d]; this.rest=rest6; this.c=compliance||0; }
function sub(p,i,j,o){o[0]=p[i*3]-p[j*3];o[1]=p[i*3+1]-p[j*3+1];o[2]=p[i*3+2]-p[j*3+2];return o;}
function cross(a,b,o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];return o;}
var _e1=[0,0,0],_e2=[0,0,0],_e3=[0,0,0],_g=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
function vol6(p,ids){ sub(p,ids[1],ids[0],_e1);sub(p,ids[2],ids[0],_e2);sub(p,ids[3],ids[0],_e3);
  cross(_e1,_e2,_g[0]); return _g[0][0]*_e3[0]+_g[0][1]*_e3[1]+_g[0][2]*_e3[2]; }
Volume.prototype.solve = function (b, dt) {
  var p=b.p, id=this.ids, F=[[1,3,2],[0,2,3],[0,3,1],[0,1,2]], sumW=0, k, q;
  for (q=0;q<4;q++){ var f=F[q]; sub(p,id[f[1]],id[f[0]],_e1); sub(p,id[f[2]],id[f[0]],_e2); cross(_e1,_e2,_g[q]);
    sumW += b.w[id[q]]*(_g[q][0]*_g[q][0]+_g[q][1]*_g[q][1]+_g[q][2]*_g[q][2]); }
  if (sumW < 1e-12) return;
  var C = vol6(p,id) - this.rest, s = -C/(sumW + this.c/(dt*dt));
  for (q=0;q<4;q++) for (k=0;k<3;k++) p[id[q]*3+k] += s*b.w[id[q]]*_g[q][k];
};
Volume.rest6 = function (pos, a, b2, c, d) { return vol6(pos,[a,b2,c,d]); };

/* Shape matching (translation-only goal, stiffness 0..1): cheap jiggle restore. */
function ShapeMatch(ids, stiffness) { this.ids=ids; this.k=stiffness==null?0.2:stiffness; }
ShapeMatch.prototype.solve = function (b) {
  var ids=this.ids, p=b.p, r=b.rest, cx=[0,0,0], cr=[0,0,0], n=ids.length, i, k;
  for (i=0;i<n;i++) for (k=0;k<3;k++){ cx[k]+=p[ids[i]*3+k]/n; cr[k]+=r[ids[i]*3+k]/n; }
  for (i=0;i<n;i++){ var id=ids[i]; if(!b.w[id]) continue;
    for (k=0;k<3;k++){ var goal=r[id*3+k]-cr[k]+cx[k]; p[id*3+k]+=(goal-p[id*3+k])*this.k; } }
};

function Solver(opts) {
  opts = opts || {};
  this.bodies = []; this.gravity = opts.gravity || [0,-9.8,0];
  this.substeps = opts.substeps || 8; this.damping = opts.damping == null ? 0.01 : opts.damping;
  this.ground = opts.ground == null ? null : opts.ground;
}
Solver.prototype.add = function (b) { this.bodies.push(b); return b; };
Solver.prototype.step = function (dt) {
  var h = dt/this.substeps, g=this.gravity, s, bi, i, k;
  for (s=0;s<this.substeps;s++) for (bi=0;bi<this.bodies.length;bi++) {
    var b=this.bodies[bi], n=b.n;
    for (i=0;i<n;i++){ if(!b.w[i]){ for(k=0;k<3;k++) b.p[i*3+k]=b.x[i*3+k]; continue; }
      for (k=0;k<3;k++){ b.v[i*3+k]=(b.v[i*3+k]+g[k]*h)*(1-this.damping); b.p[i*3+k]=b.x[i*3+k]+b.v[i*3+k]*h; } }
    for (i=0;i<b.constraints.length;i++) b.constraints[i].solve(b,h);
    if (this.ground !== null) for (i=0;i<n;i++) if (b.p[i*3+1]<this.ground) b.p[i*3+1]=this.ground;
    for (i=0;i<n*3;i++){ b.v[i]=(b.p[i]-b.x[i])/h; b.x[i]=b.p[i]; }
  }
};

/* Helpers: build edges/tets from index lists. */
function addEdges(body, edges, compliance) {
  for (var e=0;e<edges.length;e+=2) body.constraints.push(new Distance(edges[e],edges[e+1],d3(body.rest,edges[e],edges[e+1]),compliance));
}
function addTets(body, tets, compliance) {
  for (var t=0;t<tets.length;t+=4) body.constraints.push(new Volume(tets[t],tets[t+1],tets[t+2],tets[t+3],Volume.rest6(body.rest,tets[t],tets[t+1],tets[t+2],tets[t+3]),compliance));
}
return { Body: Body, Solver: Solver, Distance: Distance, Volume: Volume, ShapeMatch: ShapeMatch, addEdges: addEdges, addTets: addTets };
}));

}catch(e){ __coreError('xpbd.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/jiggle-engine.js
 * SHA-256 of the staged source: 2161b698a9131f399fee79022b251e3a364efe6da40bee1d76acddc6e868e2c6
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — shared jiggle / secondary-motion engine (2026-11-05).
 * Same Verlet rope contract as lab/lab-jiggle.js: named chains breast, butt,
 * thigh, belly, hair, tail, skirt; defaults stiffness 60, damping 1.4,
 * gravity −9.8, size 0.5–2.5. Extracted so Adult Studio and the Jiggle lab
 * can share one sim without stubbing. Own code. UMD: window.JiggleEngine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JiggleEngine = factory();
}(__pppRoot, function () {
'use strict';

var CATS = [
  { id: 'breast', label: 'Chest', re: /breast|bust|boob|pectoral|lBreast|rBreast/i, depth: 6 },
  { id: 'butt',   label: 'Butt',  re: /butt|glute|cheek|Balls/i, depth: 4 },
  { id: 'thigh',  label: 'Thighs',re: /thigh/i, depth: 1 },
  { id: 'belly',  label: 'Belly', re: /belly|stomach|tummy|abdom/i, depth: 3 },
  { id: 'hair',   label: 'Hair',  re: /hair|ponytail|pigtail|bun/i, depth: 6 },
  { id: 'tail',   label: 'Tail',  re: /tail/i, depth: 6 },
  { id: 'skirt',  label: 'Skirt', re: /skirt/i, depth: 4 }
];

var GRAV = -9.8;

function sizeFactors(sizes, id) {
  var s = sizes[id] == null ? 1 : sizes[id];
  return { iterMul: 1 / s, dampMul: 1 / Math.sqrt(s), gravMul: 0.6 + 0.4 * s };
}

function collectBones(root) {
  var out = [];
  root.traverse(function (o) { if (o.isBone) out.push(o); });
  return out;
}
function childrenBones(b) {
  var out = [];
  for (var i = 0; i < b.children.length; i++) if (b.children[i].isBone) out.push(b.children[i]);
  return out;
}
function preferDef(list) {
  return list.slice().sort(function (a, b) {
    var ad = a.name.indexOf('DEF-') === 0 ? 0 : 1;
    var bd = b.name.indexOf('DEF-') === 0 ? 0 : 1;
    if (ad !== bd) return ad - bd;
    return a.name.length - b.name.length;
  });
}

function detectChains(root) {
  var bones = collectBones(root);
  var used = {};
  var found = [];
  CATS.forEach(function (cat) {
    var cands = preferDef(bones.filter(function (b) {
      return cat.re.test(b.name) && !used[b.name] && !/pole|target|ik|_ik/i.test(b.name);
    }));
    cands.forEach(function (rootBone) {
      if (used[rootBone.name]) return;
      var chainBones = [rootBone];
      used[rootBone.name] = 1;
      var cur = rootBone, depth = 0, maxDepth = cat.depth || 6;
      while (depth < maxDepth) {
        var ch = childrenBones(cur).filter(function (c) { return !used[c.name]; });
        if (ch.length !== 1) break;
        chainBones.push(ch[0]);
        used[ch[0].name] = 1;
        cur = ch[0]; depth++;
      }
      if (chainBones.length >= 1) found.push({ cat: cat, bones: chainBones });
    });
  });
  return found;
}

function buildRope(THREE, chain) {
  var n = chain.bones.length;
  var pts = [], lens = [], restDirs = [], restQuats = [];
  var i, p;
  for (i = 0; i < n; i++) {
    p = new THREE.Vector3();
    chain.bones[i].getWorldPosition(p);
    pts.push({ p: p.clone(), pp: p.clone() });
    restQuats.push(new THREE.Quaternion());
    chain.bones[i].getWorldQuaternion(restQuats[i]);
  }
  for (i = 0; i < n - 1; i++) {
    var d = new THREE.Vector3().subVectors(pts[i + 1].p, pts[i].p);
    var len = Math.max(d.length(), 1e-4);
    lens.push(len);
    restDirs.push(d.multiplyScalar(1 / len));
  }
  /* Always extend a tip past the last bone so poseBones can align every bone. */
  var lastDir;
  if (restDirs.length) lastDir = restDirs[restDirs.length - 1].clone();
  else lastDir = new THREE.Vector3(0, 1, 0).applyQuaternion(restQuats[0]);
  var tipLen = lens.length ? lens[lens.length - 1] : 0.1;
  var tip = pts[pts.length - 1].p.clone().addScaledVector(lastDir, tipLen);
  pts.push({ p: tip.clone(), pp: tip.clone() });
  lens.push(tipLen);
  restDirs.push(lastDir.clone());
  chain.pts = pts; chain.lens = lens; chain.restDirs = restDirs; chain.restQuats = restQuats;
  chain.enabled = true;
}

function stepRope(chain, dt, iters, dampF, gravScale) {
  var pts = chain.pts, n = pts.length;
  var dt2 = dt * dt;
  var i, it;
  for (i = 1; i < n; i++) {
    var pt = pts[i];
    var vx = (pt.p.x - pt.pp.x) * dampF;
    var vy = (pt.p.y - pt.pp.y) * dampF;
    var vz = (pt.p.z - pt.pp.z) * dampF;
    pt.pp.copy(pt.p);
    pt.p.x += vx; pt.p.y += vy + GRAV * gravScale * dt2; pt.p.z += vz;
  }
  for (it = 0; it < iters; it++) {
    for (i = 0; i < n - 1; i++) {
      var a = pts[i], b = pts[i + 1], rest = chain.lens[i];
      var dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      var diff = (d - rest) / d;
      if (i === 0) {
        b.p.x -= dx * diff; b.p.y -= dy * diff; b.p.z -= dz * diff;
      } else {
        var hx = dx * diff * 0.5, hy = dy * diff * 0.5, hz = dz * diff * 0.5;
        a.p.x += hx; a.p.y += hy; a.p.z += hz;
        b.p.x -= hx; b.p.y -= hy; b.p.z -= hz;
      }
    }
  }
}

var _v0 = null, _q0 = null, _q1 = null;
function temps(THREE) {
  if (!_v0) {
    _v0 = new THREE.Vector3();
    _q0 = new THREE.Quaternion();
    _q1 = new THREE.Quaternion();
  }
}
function poseBones(THREE, chain) {
  temps(THREE);
  var bones = chain.bones, pts = chain.pts, n = bones.length;
  for (var i = 0; i < n; i++) {
    var bone = bones[i];
    if (!bone.parent || i >= pts.length - 1 || !chain.restDirs[i]) continue;
    _v0.subVectors(pts[i + 1].p, pts[i].p);
    var l = _v0.length();
    if (l < 1e-6) continue;
    _v0.multiplyScalar(1 / l);
    _q0.setFromUnitVectors(chain.restDirs[i], _v0);
    _q1.copy(_q0).multiply(chain.restQuats[i]);
    bone.parent.getWorldQuaternion(_q0);
    _q0.invert();
    bone.quaternion.copy(_q0).multiply(_q1);
  }
}

function create(THREE, root, opts) {
  opts = opts || {};
  var params = {
    stiffness: opts.stiffness != null ? opts.stiffness : 60,
    damping: opts.damping != null ? opts.damping : 1.4,
    gravity: opts.gravity != null ? opts.gravity : 1.0
  };
  var sizes = Object.assign({
    breast: 1, butt: 1, thigh: 1, belly: 1, hair: 1, tail: 1, skirt: 1
  }, opts.sizes || {});
  var chains = [];
  var found = detectChains(root);
  found.forEach(function (f, idx) {
    var chain = { id: f.cat.id + '_' + idx, catId: f.cat.id, label: f.cat.label, bones: f.bones };
    buildRope(THREE, chain);
    chains.push(chain);
  });
  return {
    params: params,
    sizes: sizes,
    chains: chains,
    applyProfile: function (p) {
      if (!p || !p.jiggle) return;
      var j = p.jiggle;
      if (typeof j.stiffness === 'number') params.stiffness = j.stiffness;
      if (typeof j.damping === 'number') params.damping = j.damping;
      if (typeof j.gravity === 'number') params.gravity = j.gravity;
      if (j.sizes) for (var k in j.sizes) if (typeof j.sizes[k] === 'number' && k in sizes) sizes[k] = j.sizes[k];
    },
    kickAt: function (point, dir, power, radius) {
      power = power || 0.055; radius = radius || 0.45;
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        for (var i = 1; i < ch.pts.length; i++) {
          var pt = ch.pts[i];
          var dx = pt.p.x - point.x, dy = pt.p.y - point.y, dz = pt.p.z - point.z;
          var d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < radius * radius) {
            var f = power * (1 - Math.sqrt(d2) / radius);
            pt.pp.x -= dir.x * f; pt.pp.y -= dir.y * f; pt.pp.z -= dir.z * f;
          }
        }
      }
    },
    impulse: function () {
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        for (var i = 1; i < ch.pts.length; i++) {
          var pt = ch.pts[i];
          pt.pp.x -= (Math.random() - 0.5) * 0.06;
          pt.pp.y -= Math.random() * 0.05;
          pt.pp.z -= (Math.random() - 0.5) * 0.06;
        }
      }
    },
    step: function (dt) {
      if (!chains.length) return;
      var iters = Math.max(1, Math.round(params.stiffness / 10));
      var sub = dt > 0.025 ? 2 : 1;
      var sdt = dt / sub;
      for (var c = 0; c < chains.length; c++) {
        var ch = chains[c];
        if (!ch.enabled) continue;
        var sf = sizeFactors(sizes, ch.catId);
        var cIters = Math.max(1, Math.round(iters * sf.iterMul));
        var cDamp = Math.min(0.995, Math.max(0.5, 1 - params.damping * 0.09 * sf.dampMul));
        ch.bones[0].getWorldPosition(ch.pts[0].p);
        ch.pts[0].pp.copy(ch.pts[0].p);
        for (var s = 0; s < sub; s++) stepRope(ch, sdt, cIters, cDamp, params.gravity * sf.gravMul);
        poseBones(THREE, ch);
      }
    }
  };
}

return {
  CATS: CATS,
  detectChains: detectChains,
  create: create,
  DEFAULTS: { stiffness: 60, damping: 1.4, gravity: 1.0, sizeMin: 0.5, sizeMax: 2.5 }
};
}));

}catch(e){ __coreError('jiggle-engine.js', e); } })();

var XPBD = __pppRoot.XPBD || null;
var Jiggle = __pppRoot.JiggleEngine || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, XPBD: XPBD, Jiggle: Jiggle };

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

var _jiggleHandles = [];
// Create a jiggle sim on a model root. THREE is resolved at call time so a
// late-loading three.js still works. Returns {ok, handle} — the handle is
// the upstream JiggleEngine object ({step, kickAt, impulse, chains, ...}).
API.createJiggle = function(root, opts){
  return guard(function(){
    if (!Jiggle) return fail('jiggle-core-missing');
    var T = __three();
    if (!T) return fail('three-missing');
    if (!root) return fail('no-root');
    var h = Jiggle.create(T, root, opts || {});
    _jiggleHandles.push(h);
    return { ok: true, handle: h, chains: h.chains.length,
      chainIds: h.chains.map(function(c){ return c.id; }) };
  });
};
API.detectChains = function(root){
  return guard(function(){
    if (!Jiggle) return fail('jiggle-core-missing');
    if (!root) return fail('no-root');
    var found = Jiggle.detectChains(root);
    return { ok: true, chains: found.map(function(f){ return { cat: f.cat.id, bones: f.bones.length }; }) };
  });
};
// Step every live jiggle handle (the match loop calls this once per frame;
// a no-op when nothing is attached). Never throws, never drives physics.
API.stepAll = function(dt){
  return guard(function(){
    var n = 0;
    _jiggleHandles.forEach(function(h){ try{ h.step(dt); n++; }catch(e){ noteErr(e); } });
    return { ok: true, stepped: n };
  });
};
API.kickAll = function(point, dir, power, radius){
  return guard(function(){
    var n = 0;
    _jiggleHandles.forEach(function(h){ try{ if (h.kickAt) h.kickAt(point, dir, power, radius); n++; }catch(e){ noteErr(e); } });
    return { ok: true, kicked: n };
  });
};
// XPBD: build a soft-body world. Pure math — no THREE needed.
API.createBody = function(positions, invMass){
  return guard(function(){
    if (!XPBD) return fail('xpbd-core-missing');
    return new XPBD.Body(positions, invMass);
  });
};
API.createSolver = function(opts){
  return guard(function(){
    if (!XPBD) return fail('xpbd-core-missing');
    return new XPBD.Solver(opts || {});
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_BODY) hosts.push('BANNON_PPP_BODY'); }catch(e){}
  try{ if (window.BANNON_PPP_RIG) hosts.push('BANNON_PPP_RIG'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, xpbd: !!XPBD, jiggle: !!Jiggle, three: !!__three(), hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'xpbd-core-loaded', fn: function(){ return !!XPBD; } },
    { name: 'jiggle-core-loaded', fn: function(){ return !!Jiggle; } },
    { name: 'xpbd-distance-converges', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0]);
        b.constraints.push(new XPBD.Distance(0, 1, 0.5, 0));
        var s = new XPBD.Solver({ gravity: [0,0,0], substeps: 8 });
        s.add(b); s.step(1/60);
        var dx = b.x[3]-b.x[0], dy = b.x[4]-b.x[1], dz = b.x[5]-b.x[2];
        return Math.abs(Math.sqrt(dx*dx+dy*dy+dz*dz) - 0.5) < 0.01; } },
    { name: 'xpbd-volume-keeps-sign', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0, 0,1,0, 0,0,1]);
        var rest = XPBD.Volume.rest6(b.rest, 0, 1, 2, 3);
        return rest !== 0 && isFinite(rest); } },
    { name: 'xpbd-shape-match-restores', fn: function(){
        var b = new XPBD.Body([0,0,0, 1,0,0]);
        b.constraints.push(new XPBD.ShapeMatch([0,1], 1.0));
        b.p[3] = 2; // pull particle 1 away
        b.constraints[0].solve(b, 1/60);
        return Math.abs(b.p[3] - 1.5) < 0.01; } },
    { name: 'jiggle-cats-present', fn: function(){ return Jiggle.CATS.some(function(c){ return c.id === 'hair'; }) && Jiggle.CATS.some(function(c){ return c.id === 'skirt'; }); } },
    { name: 'jiggle-defaults', fn: function(){ return Jiggle.DEFAULTS.stiffness === 60 && Jiggle.DEFAULTS.damping === 1.4; } },
    { name: 'create-jiggle-no-three-no-throw', fn: function(){
        var r = API.createJiggle(null, {});
        return r && r.ok === false && !!r.reason; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_XPBD = API;
ST.installed = true;
API.wire();
})();
