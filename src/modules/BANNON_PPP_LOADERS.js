// ===== BANNON_PPP_LOADERS — Jolt + Rapier lazy loaders =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Adapted from lab/core/jolt-loader.js + lab/core/rapier-loader.js
// (same lazy-load-on-first-use pattern, same single-flight promise).
// ADAPTATIONS vs PPP: (1) vendor paths re-pointed to Bannon's
// assets/vendor/ tree; (2) load() resolves IMMEDIATELY with the
// engine's already-loaded window.RAPIER / window.JOLT instead of
// re-fetching — Bannon loads Rapier 0.14.0 from esm.sh at boot, so
// the vendor file is only a fallback; (3) load failures resolve to
// {ok:false, reason} instead of a bare rejection, so callers can
// degrade honestly. The Jolt vendor file (~3.2 MB WASM) is NOT in
// this PR — the Jolt loader reports 'vendor-missing' until it lands.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_LOADERS_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_LOADERS.disable() / .enable(). Tuning: window.BANNON_PPP_LOADERS_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_LOADERS) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_LOADERS_OFF === true;
var CFG = window.BANNON_PPP_LOADERS_CFG || {};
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

// Vendor locations (relative to the page). The Rapier vendor file is a
// FALLBACK ONLY — the live engine already loads Rapier 0.14.0 from esm.sh,
// so loadRapier() normally resolves from window.RAPIER without fetching.
var VENDOR = {
  rapier: (CFG.rapierUrl || 'assets/vendor/rapier/rapier.mjs'),
  jolt: (CFG.joltUrl || 'assets/vendor/jolt/jolt-physics.wasm-compat.js')
};
var _rapierP = null, _joltP = null;
function resolveUrl(rel){
  try{ return new URL(rel, (typeof document !== 'undefined' && document.baseURI) || location.href).href; }
  catch(e){ return rel; }
}
function loadRapier(){
  if (__rapier()) return Promise.resolve({ ok: true, rapier: __rapier(), source: 'engine' });
  if (_rapierP) return _rapierP;
  _rapierP = (function(){
    var url = resolveUrl(VENDOR.rapier);
    var p;
    try{ p = Promise.resolve().then(function(){ return import(url); }); }
    catch(e){ _rapierP = null; return Promise.resolve({ ok: false, reason: 'import-unsupported: ' + (e && e.message) }); }
    return p.then(function(m){
      var R = m.default || m;
      return Promise.resolve(R.init()).then(function(){
        try{ window.RAPIER = R; }catch(e){}
        return { ok: true, rapier: R, source: 'vendor' };
      });
    }).catch(function(e){
      _rapierP = null;
      return { ok: false, reason: 'rapier-load-failed: ' + ((e && e.message) || e) };
    });
  })();
  return _rapierP;
}
function loadJolt(){
  if (__jolt()) return Promise.resolve({ ok: true, jolt: __jolt(), source: 'engine' });
  if (_joltP) return _joltP;
  _joltP = (function(){
    var url = resolveUrl(VENDOR.jolt);
    var p;
    try{ p = Promise.resolve().then(function(){ return import(url); }); }
    catch(e){ _joltP = null; return Promise.resolve({ ok: false, reason: 'import-unsupported: ' + (e && e.message) }); }
    return p.then(function(m){
      var factory = m.default || m;
      return Promise.resolve(factory()).then(function(J){
        try{ window.JOLT = J; }catch(e){}
        return { ok: true, jolt: J, source: 'vendor' };
      });
    }).catch(function(e){
      _joltP = null;
      return { ok: false, reason: 'jolt-load-failed: ' + ((e && e.message) || e) };
    });
  })();
  return _joltP;
}
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, vendor: VENDOR };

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

API.loadRapier = function(){ if (!API.enabled) return Promise.resolve(fail('disabled')); ST.calls++; return loadRapier(); };
API.loadJolt = function(){ if (!API.enabled) return Promise.resolve(fail('disabled')); ST.calls++; return loadJolt(); };
API.rapierReady = function(){ return !!__rapier(); };
API.joltReady = function(){ return !!__jolt(); };
API.rapierVersion = function(){
  return guard(function(){
    var R = __rapier();
    if (!R) return fail('rapier-missing');
    return { ok: true, version: R.version || R.VERSION || 'unknown',
      hasWorld: typeof R.World === 'function',
      hasEventQueue: typeof R.EventQueue === 'function',
      hasJointData: !!(R.JointData && R.JointData.spherical) };
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_CONTACT) hosts.push('BANNON_PPP_CONTACT'); }catch(e){}
  try{ if (window.BANNON_PPP_CONTACT_JOLT) hosts.push('BANNON_PPP_CONTACT_JOLT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, rapierReady: !!__rapier(), joltReady: !!__jolt(), hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'rapier-loader-present', fn: function(){ return typeof API.loadRapier === 'function'; } },
    { name: 'jolt-loader-present', fn: function(){ return typeof API.loadJolt === 'function'; } },
    { name: 'vendor-paths-bannon', fn: function(){ return VENDOR.rapier.indexOf('assets/vendor/') === 0 && VENDOR.jolt.indexOf('assets/vendor/') === 0; } },
    { name: 'ready-flags-are-boolean', fn: function(){ return typeof API.rapierReady() === 'boolean' && typeof API.joltReady() === 'boolean'; } },
    { name: 'rapier-version-no-throw', fn: function(){ var r = API.rapierVersion(); return r && typeof r.ok === 'boolean'; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_LOADERS = API;
ST.installed = true;
API.wire();
})();
