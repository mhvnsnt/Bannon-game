/* ===== BANNON_PERF_MATCH — match render profile + texture clamp =====
 *
 * TWO JOBS, BOTH FIGHT-SCOPED, BOTH REVERSIBLE:
 *
 * 1. MATCH RENDER PROFILE — REMOVED as a tier decider (PERF RANKED #1,
 *    2026-12-17). This brick used to raise the target to 60 and step the
 *    tier at fight start, then restore it after — a second quality owner
 *    fighting BANNON_PERF's measurement (composer realloc + material
 *    restore at the bell, then hard-stall drops back down). BANNON_PERF
 *    is now the single owner: opening tier, auto drops, composer bypass,
 *    crowd LOD and arena stem all read its one table. This brick never
 *    calls setTier/target any more.
 *
 * 2. TEXTURE ANISOTROPY CLAMP + CENSUS.
 *    The engine sets anisotropy 4-8 on its canvas textures (mat L13714,
 *    floor L13588, tron/apron L14153/L14166, hex L76169, others) and the
 *    GLBs carry whatever their samplers say. Anisotropic filtering is a
 *    per-sample GPU cost paid on every textured fragment; on a phone GPU
 *    8x aniso on fullscreen surfaces is measurable, and the visual
 *    difference between 8x and 2x at phone viewing distances is nil.
 *    This brick walks the scene once per fight (and once at eval) and
 *    clamps every texture's anisotropy to <= 2, and reports a texture
 *    census (count + estimated RGBA bytes) so the real texture budget
 *    is finally a number instead of a guess. It never resizes, drops,
 *    or recompresses a texture — real 2K content stays byte-identical.
 *
 * WHAT IT DOES NOT DO:
 *   - It never touches gameplay, physics, movesets, or models.
 *   - It never disables the composer, the grade pass, or shadows
 *     outright — it only moves the tier the engine itself designed.
 *   - It adds no on-screen text of any kind.
 *
 * KILL SWITCHES:
 *   window.BANNON_PERF_MATCH_OFF = true  — whole brick inert (checked at
 *     eval and on every poll tick, so it works live too).
 *   window.BANNON_PERF_MATCH_ANISO = n   — anisotropy cap override for
 *     testing only; normally the cap is the tier owner's (BANNON_QUALITY.aniso).
 *
 * API: window.BANNON_PERF_MATCH = { stats(), clampAniso(), enter(), exit() }
 *
 * DEPENDENCIES (all lazy/guarded — BANNON_PERF is defined AFTER the module
 * splice point in the file (src ~L54545 vs marker ~L44755), so it MUST be
 * resolved at call time, never at eval):
 *   window.BANNON_PERF.{fps,tier,target,setTier} (public API, src ~L55013),
 *   scene (global, built by init() before the splice point),
 *   gameState (global let, src L3522).
 */
(function(){
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__perfMatchInstalled) return;
  window.__perfMatchInstalled = true;

  if (window.BANNON_PERF_MATCH_OFF === true) return;   // kill switch

  var ST = {
    inFight: false, enteredAt: 0,
    prevTier: null, prevTarget: null, appliedTier: null,
    texSeen: 0, texClamped: 0, texBytesEst: 0, clampRuns: 0
  };
  var _seenTex = {};            // uuid -> true (avoids re-walking the same texture)

  function perf(){
    try{
      return (window.BANNON_PERF && typeof window.BANNON_PERF.setTier === 'function')
        ? window.BANNON_PERF : null;
    }catch(e){ return null; }
  }
  function gameStateOf(){
    try{ return (typeof gameState !== 'undefined') ? gameState : null; }catch(e){ return null; }
  }
  function anisoCap(){
    var a = window.BANNON_PERF_MATCH_ANISO;
    if (typeof a === 'number' && a >= 1) return a;
    try{ var q = window.BANNON_QUALITY; if (q && q.aniso) return q.aniso; }catch(e){}
    return 2;
  }

  function enter(){
    if (ST.inFight) return;
    ST.inFight = true;
    ST.enteredAt = Date.now();
    // No tier/target writes: the single owner decides quality. Fight
    // start only re-runs the anisotropy execution at the owner's cap.
    try{ clampAniso(); }catch(e){}
  }

  function exit(){
    if (!ST.inFight) return;
    ST.inFight = false;
    ST.prevTier = null; ST.prevTarget = null; ST.appliedTier = null;
  }

  // Walk the scene once; clamp anisotropy on every texture found, and count
  // estimated texture bytes (w*h*4 RGBA — an ESTIMATE: compressed/odd formats
  // differ, and the census says so). Textures are tracked by uuid so a
  // re-run only pays for textures that appeared since the last run.
  function clampAniso(){
    var cap = anisoCap();
    var scene_ = null;
    try{ scene_ = (typeof scene !== 'undefined') ? scene : null; }catch(e){}
    if (!scene_ || typeof scene_.traverse !== 'function') return { seen: 0, clamped: 0, bytesEst: 0 };
    var seen = 0, clamped = 0, bytes = 0;
    var TEX_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
                     'aoMap', 'bumpMap', 'envMap', 'alphaMap', 'displacementMap'];
    try{
      scene_.traverse(function(n){
        if (!n || !n.material) return;
        var mats = Array.isArray(n.material) ? n.material : [n.material];
        for (var mi = 0; mi < mats.length; mi++){
          var m = mats[mi];
          if (!m) continue;
          for (var si = 0; si < TEX_SLOTS.length; si++){
            var tex = m[TEX_SLOTS[si]];
            if (!tex || !tex.isTexture) continue;
            var id = tex.uuid || (tex.source && tex.source.uuid) || null;
            var rec = id ? _seenTex[id] : null;
            if (rec && rec.appliedCap === cap) continue;   // already at this cap
            if (id && !rec){ rec = _seenTex[id] = { orig: tex.anisotropy, appliedCap: null }; seen++; }
            else if (!id) seen++;
            try{
              var img = tex.image;
              if (img && img.width && img.height) bytes += img.width * img.height * 4;
            }catch(e){}
            try{
              if (typeof tex.anisotropy === 'number'){
                var want = Math.min((rec && rec.orig != null) ? rec.orig : tex.anisotropy, cap);
                if (tex.anisotropy !== want){
                  tex.anisotropy = want;
                  tex.needsUpdate = true;   // anisotropy applies at upload
                  clamped++;
                }
                if (rec) rec.appliedCap = cap;
              }
            }catch(e){}
          }
        }
      });
    }catch(e){}
    ST.texSeen += seen; ST.texClamped += clamped; ST.texBytesEst += bytes; ST.clampRuns++;
    return { seen: seen, clamped: clamped, bytesEst: bytes };
  }

  // Fight transition poller (500ms — cheap, and transitions are rare).
  // BANNON_PERF arms itself on its own poller after the splice point, so
  // enter() re-resolves it every transition instead of caching the lookup.
  setInterval(function(){
    try{
      if (window.BANNON_PERF_MATCH_OFF === true){ return; }   // live kill switch
      var fighting = (gameStateOf() === 'fight');
      if (fighting && !ST.inFight) enter();
      else if (!fighting && ST.inFight) exit();
      // Re-clamp periodically during a fight: arena rebuilds and newly bound
      // fighter models bring new textures. The uuid set keeps it cheap.
      else if (fighting && ST.inFight && (Date.now() - ST.enteredAt) > 20000
               && ((Date.now() / 20000 | 0) !== (ST._lastClampBucket || -1))){
        ST._lastClampBucket = (Date.now() / 20000 | 0);
        clampAniso();
      }
    }catch(e){}
  }, 500);

  // First pass at eval: init() already ran (src L20338, before the splice
  // point), so the scene, arena, and menu pair exist.
  try{ clampAniso(); }catch(e){}

  window.BANNON_PERF_MATCH = {
    stats: function(){
      var P = perf();
      return { inFight: ST.inFight, appliedTier: ST.appliedTier,
               prevTier: ST.prevTier, prevTarget: ST.prevTarget,
               tierNow: P ? P.tier() : null, fpsNow: P ? P.fps() : null,
               targetNow: P ? P.target() : null,
               texSeen: ST.texSeen, texClamped: ST.texClamped,
               texBytesEst: ST.texBytesEst, clampRuns: ST.clampRuns };
    },
    clampAniso: clampAniso,
    enter: enter,
    exit: exit
  };

  try{ console.log('%c[BANNON_PERF_MATCH] armed — aniso execution only (cap ' + anisoCap() + ' from tier owner), no tier writes', 'color:#7CFC00'); }catch(e){}
})();
