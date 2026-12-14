/* BANNON_RETARGET brick wrapper v1.0.0 — live-browser API on top of the
 * inlined retarget core (tools/retarget/retarget-core.js, inlined above
 * this file by build_brick.cjs into tools/bricks-2k26/BANNON_RETARGET.html).
 *
 * The live Bannon HTML is Three.js 0.128 global-script (no ESM/importmap),
 * so this brick is a self-contained <script> IIFE: no imports, no THREE
 * dependency for the math (the core is plain arrays), THREE only touched
 * through the model object passed in (traverse + quaternion/position).
 *
 * Kill switch: set window.BANNON_RETARGET_ENABLED = false before load (or
 * call BANNON_RETARGET.disable() at runtime) and every public function
 * returns {ok:false, reason:'disabled'} — the engine falls back to its
 * existing clip path untouched. The brick never deletes or replaces engine
 * functions except wireClips2K26(), which wraps the CLIPS2K26 seam's stub
 * (and unwireClips2K26() restores it).
 *
 * Public API (all never-throw, {ok, reason} contract):
 *   extractModelRest(model, opts) -> {ok, rest, reason}
 *     model: THREE.Object3D (fighter model root) or {bones:[...]}.
 *     Reads bone.userData.restQuat/restPos when the engine stamped them,
 *     else snapshots the bones' CURRENT local quat/pos — so call this
 *     right after model load, before any clip plays, or pass explicit
 *     rests. Cached per model object (WeakMap); opts.force re-snapshots.
 *   retargetClipForModel(studioClip, modelOrRest, opts) -> {ok, clip, ...}
 *   loadClipForModel(clipName, modelOrRest, opts) -> Promise<{ok, clip, ...}>
 *     Fetches assets/moves/clips/<NAME>.json via window.__clipJsonFetch
 *     when present (handles .jgz + fflate), else fetch(). Retargets for
 *     the model and caches per (model, clipName).
 *   toBannonClip(animitClip, jointHashes, opts) -> {ok, clip, reason}
 *     The CLIPS2K26 seam: decoded AnimIT clip -> STUDIO clip.
 *   wireClips2K26() / unwireClips2K26() — delegate the CLIPS2K26 stub.
 *   playPair(nameA, nameB, modelA, modelB, opts) -> Promise<{ok, a, b, pair}>
 *     Retargets both roles of a paired move; returns the two playable
 *     clips + pair spacing. Playback belongs to the match code (the brick
 *     does not guess the fight API); the returned clips play through the
 *     engine's normal clip path (loadClipFor / studioApplyClipPose).
 *   validateClip(clip) -> core validateStudioClip
 *   status() -> {version, enabled, core, cacheEntries, wired2k26}
 *   disable() / enable()
 * Adapters are exposed under .adapters (wgToCanonical, whToCanonical,
 * animitToCanonical, bannonKeysToCanonical) and the raw core under .core.
 */
(function (global) {
'use strict';

var VERSION = '1.0.0';
var CORE = global.BANNON_RETARGET_CORE || null;
/* Node/test: the core may be required instead of inlined. */
if (!CORE && typeof require !== 'undefined') {
  try { CORE = require('./retarget-core.js'); } catch (e) { CORE = null; }
}

function enabled() { return global.BANNON_RETARGET_ENABLED !== false; }
function disabled() { return { ok: false, reason: 'disabled' }; }
function noCore() { return { ok: false, reason: 'no-core' }; }

var restCache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
var restCacheFallback = [];
var clipCache = {}; /* key: modelId + '|' + clipName -> retargeted clip */
var clipCacheSize = 0;
var CLIP_CACHE_MAX = 64;
var modelIds = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
var modelIdNext = 1;
var wired2k26 = null; /* {original} when wireClips2K26() is active */

function modelId(model) {
  if (!model || (typeof model !== 'object' && typeof model !== 'function')) return 'anon';
  if (modelIds) {
    var id = modelIds.get(model);
    if (!id) { id = 'm' + (modelIdNext++); modelIds.set(model, id); }
    return id;
  }
  return 'anon';
}

function quatToArray(q) {
  if (!q) return [0, 0, 0, 1];
  if (Array.isArray(q)) return [q[0] || 0, q[1] || 0, q[2] || 0, (q[3] === undefined ? 1 : q[3])];
  if (typeof q === 'object') return [q.x || 0, q.y || 0, q.z || 0, (q.w === undefined ? 1 : q.w)];
  return [0, 0, 0, 1];
}
function vecToArray(v) {
  if (!v) return [0, 0, 0];
  if (Array.isArray(v)) return [v[0] || 0, v[1] || 0, v[2] || 0];
  if (typeof v === 'object') return [v.x || 0, v.y || 0, v.z || 0];
  return [0, 0, 0];
}

/* Extract a model rest ({bones:[{name, parent, restQuat, restPos}], hipHeight})
   from a THREE.Object3D or a plain {bones} spec. */
function extractModelRest(model, opts) {
  try {
    if (!enabled()) return disabled();
    if (!CORE) return noCore();
    opts = opts || {};
    if (!model) return { ok: false, reason: 'no-model' };
    /* plain {bones} spec passes through (validated) */
    if (Array.isArray(model.bones) && typeof model.traverse !== 'function') {
      var spec = {
        bones: model.bones.map(function (b) {
          return {
            name: b.name,
            parent: b.parent || null,
            restQuat: quatToArray(b.restQuat),
            restPos: vecToArray(b.restPos)
          };
        }),
        hipHeight: model.hipHeight || 0.95
      };
      return { ok: true, rest: spec };
    }
    if (!opts.force) {
      var cached = null;
      if (restCache) cached = restCache.get(model);
      else {
        for (var i = 0; i < restCacheFallback.length; i++) {
          if (restCacheFallback[i][0] === model) { cached = restCacheFallback[i][1]; break; }
        }
      }
      if (cached) return { ok: true, rest: cached, cached: true };
    }
    var bones = [];
    var hipsY = null;
    function visit(obj) {
      if (!obj) return;
      var isBone = (obj.isBone === true) || (obj.type === 'Bone') ||
        (obj.quaternion && obj.position && typeof obj.name === 'string' && obj.name);
      if (isBone && obj.name) {
        var ud = obj.userData || {};
        var rq = ud.restQuat ? quatToArray(ud.restQuat) : quatToArray(obj.quaternion);
        var rp = ud.restPos ? vecToArray(ud.restPos) : vecToArray(obj.position);
        var parentName = null;
        if (obj.parent && obj.parent.name && obj.parent !== model) parentName = obj.parent.name;
        /* parent must be a bone in this list; the walk is parent-first
           (traverse order), so an unknown parent means "root". */
        bones.push({ name: obj.name, parent: parentName, restQuat: rq, restPos: rp });
        if (CORE.canonicalBone(obj.name) === 'mixamorigHips') hipsY = rp[1];
      }
      var children = obj.children || [];
      for (var c = 0; c < children.length; c++) visit(children[c]);
    }
    if (typeof model.traverse === 'function') {
      /* traverse visits parent-first; collect bones in that order */
      var collected = [];
      model.traverse(function (obj) { collected.push(obj); });
      collected.forEach(function (obj) {
        var isBone = (obj.isBone === true) || (obj.type === 'Bone');
        if (!isBone || !obj.name) return;
        var ud = obj.userData || {};
        var rq = ud.restQuat ? quatToArray(ud.restQuat) : quatToArray(obj.quaternion);
        var rp = ud.restPos ? vecToArray(ud.restPos) : vecToArray(obj.position);
        var parentName = null;
        if (obj.parent && obj.parent.isBone && obj.parent.name) parentName = obj.parent.name;
        bones.push({ name: obj.name, parent: parentName, restQuat: rq, restPos: rp });
        if (CORE.canonicalBone(obj.name) === 'mixamorigHips') hipsY = rp[1];
      });
    } else {
      visit(model);
    }
    if (!bones.length) return { ok: false, reason: 'no-bones-found' };
    /* hip height: hips rest Y if found, else the model's bounding hint */
    var hipHeight = 0.95;
    if (typeof hipsY === 'number' && isFinite(hipsY) && hipsY > 0.05) hipHeight = hipsY;
    else if (model.hipHeight && model.hipHeight > 0.05) hipHeight = model.hipHeight;
    var rest = { bones: bones, hipHeight: hipHeight };
    if (restCache) restCache.set(model, rest);
    else restCacheFallback.push([model, rest]);
    return { ok: true, rest: rest };
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

function resolveRest(modelOrRest, opts) {
  /* accepts a model object, an extracted rest, or a {bones} spec */
  if (!modelOrRest) return { ok: false, reason: 'no-model' };
  if (Array.isArray(modelOrRest.bones) && typeof modelOrRest.traverse !== 'function') {
    var r = extractModelRest(modelOrRest, opts);
    return r;
  }
  return extractModelRest(modelOrRest, opts);
}

function retargetClipForModel(studioClip, modelOrRest, opts) {
  try {
    if (!enabled()) return disabled();
    if (!CORE) return noCore();
    opts = opts || {};
    var restRes = resolveRest(modelOrRest, opts);
    if (!restRes.ok) return { ok: false, reason: restRes.reason || 'no-rest' };
    var out = CORE.retargetStudioClipForModel(studioClip, restRes.rest, opts);
    if (!out.ok) return { ok: false, reason: out.reason || 'retarget-failed' };
    return {
      ok: true, clip: out.clip, resolved: out.resolved,
      unresolved: out.unresolved, dropped: out.dropped, hipScale: out.hipScale
    };
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

function fetchClipJson(clipName) {
  /* Prefer the engine's fetcher (handles .jgz + fflate); fall back to fetch. */
  var name = String(clipName || '').toUpperCase();
  if (typeof global.__clipJsonFetch === 'function') {
    try {
      var r = global.__clipJsonFetch(name);
      if (r && typeof r.then === 'function') return r;
      return Promise.resolve(r);
    } catch (e) { return Promise.reject(e); }
  }
  var url = 'assets/moves/clips/' + encodeURIComponent(name) + '.json';
  if (typeof fetch !== 'undefined') {
    return fetch(url).then(function (resp) {
      if (!resp.ok) throw new Error('http-' + resp.status);
      return resp.json();
    });
  }
  return Promise.reject(new Error('no-fetch'));
}

function loadClipForModel(clipName, modelOrRest, opts) {
  opts = opts || {};
  if (!enabled()) return Promise.resolve(disabled());
  if (!CORE) return Promise.resolve(noCore());
  var key = modelId(modelOrRest) + '|' + String(clipName).toUpperCase();
  if (!opts.force && clipCache[key]) {
    return Promise.resolve({ ok: true, clip: clipCache[key], cached: true, clipName: clipName });
  }
  return fetchClipJson(clipName).then(function (clip) {
    var res = retargetClipForModel(clip, modelOrRest, opts);
    if (!res.ok) return res;
    res.clipName = clipName;
    if (clipCacheSize >= CLIP_CACHE_MAX) { clipCache = {}; clipCacheSize = 0; }
    clipCache[key] = res.clip;
    clipCacheSize++;
    return res;
  }).catch(function (e) {
    return { ok: false, reason: 'fetch-failed:' + (e && e.message) };
  });
}

/* The CLIPS2K26 seam: decoded AnimIT clip -> engine STUDIO clip.
   animitClip: the decoded JSON from assets/moves/clips-animit/*.json
   ({ok, clip_hash, frames, fps, bones:[{hash, t, q}]}).
   jointHashes: {HASH_UPPER: jointName} from clip-joint-hashes.json
   (the brick fetches it lazily if opts.jointHashesUrl is given and no
   hashes are passed — see toBannonClipAsync). */
function toBannonClip(animitClip, jointHashes, opts) {
  try {
    if (!enabled()) return disabled();
    if (!CORE) return noCore();
    opts = opts || {};
    var res = CORE.animitToCanonical(animitClip, jointHashes || {}, opts);
    if (!res.ok || !res.clip) return { ok: false, reason: res.reason || 'animit-convert-failed' };
    var baked = CORE.toStudioClip(res.clip);
    if (!baked.ok || !baked.clip) return { ok: false, reason: baked.reason || 'bake-failed' };
    var conv = CORE.measureConvention(baked.clip, res.clip);
    return {
      ok: true, clip: baked.clip, convention: conv,
      meta: res.clip.meta || null,
      note: 'AnimIT axis remap (K26 +X left/-Y up/-Z fwd -> three.js) + frame-0 world re-base. Eye-check the first conversion on a real 2K26 GLB; if mirrored, the fix is the AXIS_MAP constant in retarget-core.js.'
    };
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

function wireClips2K26() {
  try {
    if (!enabled()) return disabled();
    var brick2k26 = global.BANNON_CLIPS2K26;
    if (!brick2k26 || typeof brick2k26.toBannonClip !== 'function') {
      return { ok: false, reason: 'no-clips2k26-brick' };
    }
    if (wired2k26) return { ok: true, wired: true, already: true };
    var original = brick2k26.toBannonClip;
    wired2k26 = { original: original };
    brick2k26.toBannonClip = function (clip, hashes, opts) {
      var res = toBannonClip(clip, hashes, opts);
      if (res.ok) return res;
      /* fall back to the original stub's answer on failure */
      try { return original.call(brick2k26, clip, hashes, opts); } catch (e) { return res; }
    };
    return { ok: true, wired: true };
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

function unwireClips2K26() {
  try {
    var brick2k26 = global.BANNON_CLIPS2K26;
    if (wired2k26 && brick2k26) {
      brick2k26.toBannonClip = wired2k26.original;
      wired2k26 = null;
      return { ok: true, wired: false };
    }
    return { ok: false, reason: 'not-wired' };
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

/* Paired move: retarget both roles for their fighters.
   Pair spacing: WG pairs are in-place (no root motion in the JSONs — the
   match code owns the clinch spacing); WH pairs carry their own root
   motion in the pair frame (thrower base (0,0,0), victim base (+1,0,0)).
   WH T7 thrower clips are SHORTER than their victim clips (0.67s vs
   2.17-2.30s, source-native) — the match code holds the thrower's last
   pose until the victim finishes. Playback belongs to the match code. */
function playPair(nameA, nameB, modelA, modelB, opts) {
  opts = opts || {};
  if (!enabled()) return Promise.resolve(disabled());
  if (!CORE) return Promise.resolve(noCore());
  return Promise.all([
    loadClipForModel(nameA, modelA, opts),
    loadClipForModel(nameB, modelB, opts)
  ]).then(function (pair) {
    var a = pair[0], b = pair[1];
    if (!a.ok) return { ok: false, reason: 'role-a:' + (a.reason || 'failed') };
    if (!b.ok) return { ok: false, reason: 'role-b:' + (b.reason || 'failed') };
    var isWH = String(nameA).indexOf('WH_') === 0;
    return {
      ok: true, a: a.clip, b: b.clip,
      pair: {
        a: nameA, b: nameB,
        spacingM: isWH ? 1.0 : null,
        spacingNote: isWH
          ? 'WH pair frame: thrower base (0,0,0) facing +X, victim base (+1,0,0) facing -X; root motion is baked in.'
          : 'WG pairs are in-place (no root motion in the JSONs); the match code owns the clinch spacing.',
        durA: a.clip.dur, durB: b.clip.dur
      }
    };
  });
}

function validateClip(clip) {
  try {
    if (!CORE) return noCore();
    return CORE.validateStudioClip(clip);
  } catch (e) { return { ok: false, reason: 'exception:' + (e && e.message) }; }
}

function status() {
  return {
    version: VERSION, enabled: enabled(),
    core: CORE ? CORE.VERSION : null,
    cacheEntries: clipCacheSize,
    wired2k26: !!wired2k26,
    clips2k26Present: !!(global.BANNON_CLIPS2K26 && global.BANNON_CLIPS2K26.toBannonClip)
  };
}

var api = {
  VERSION: VERSION,
  core: CORE,
  enabled: enabled,
  disable: function () { global.BANNON_RETARGET_ENABLED = false; return { ok: true, enabled: false }; },
  enable: function () { global.BANNON_RETARGET_ENABLED = true; return { ok: true, enabled: true }; },
  extractModelRest: extractModelRest,
  retargetClipForModel: retargetClipForModel,
  loadClipForModel: loadClipForModel,
  toBannonClip: toBannonClip,
  wireClips2K26: wireClips2K26,
  unwireClips2K26: unwireClips2K26,
  playPair: playPair,
  validateClip: validateClip,
  status: status,
  adapters: CORE ? {
    wgToCanonical: CORE.wgToCanonical,
    whToCanonical: CORE.whToCanonical,
    animitToCanonical: CORE.animitToCanonical,
    bannonKeysToCanonical: CORE.bannonKeysToCanonical,
    toStudioClip: CORE.toStudioClip,
    measureConvention: CORE.measureConvention
  } : null,
  _clearCaches: function () { clipCache = {}; clipCacheSize = 0; return { ok: true }; }
};

global.BANNON_RETARGET = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
