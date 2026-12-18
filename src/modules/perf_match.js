/* ===== BANNON_PERF_MATCH — match render profile + texture clamp =====
 *
 * TWO JOBS, BOTH FIGHT-SCOPED, BOTH REVERSIBLE:
 *
 * 1. MATCH RENDER PROFILE (via the BANNON_PERF public API only).
 *    BANNON_PERF (src ~L54545-55060) already owns the levers — lights,
 *    shadow lights, shadow casters, pixel ratio, cheap (Lambert)
 *    materials, bloom — and phones already open at POTATO (tier 4,
 *    guessTier, src ~L54940). But its target is 30fps (ST.target, src
 *    L54583), and nothing ever asks for 60. This brick, when a fight
 *    starts, raises the target to 60 and steps the tier to the match
 *    tier (default MEDIUM, tier 2: 5 lights, 1 shadow light, fighters
 *    cast, pr 1.5, full PBR, bloom off — the look-preserving tier: the
 *    fighters stay full PBR at every tier, cheapMaterials never touches
 *    skinned meshes, src ~L54677-54690). If the device cannot hold 60,
 *    BANNON_PERF's own autoTier drops it within ~1.5s (3 sub-target
 *    half-second samples, src ~L54926) — the brick never fights the
 *    measurement, it just asks for the higher bar. When the fight ends,
 *    target and tier are restored to what they were.
 *    Tier changes reallocate the composer (the black-frame mechanism the
 *    playability brick debounces, src ~L1118-1120), so the step happens
 *    on the fight transition — while the match-start gate's loading
 *    screen / the entrance still covers the frame. The measurement plan
 *    must confirm no black frame leaks into the opening seconds.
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
 *   window.BANNON_MATCH_TIER = n         — match tier override (0-4;
 *     default 2). Set before the fight starts.
 *   window.BANNON_PERF_MATCH_ANISO = n   — anisotropy cap override
 *     (default 2; set to 8 to effectively disable the clamp).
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
  var DEFAULT_MATCH_TIER = 2;   // MEDIUM: look-preserving, bloom off
  var DEFAULT_TARGET = 30;      // engine default (ST.target, src L54583)
  var MATCH_TARGET = 60;        // the showcase bar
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
  function matchTier(){
    var t = window.BANNON_MATCH_TIER;
    if (typeof t === 'number' && t >= 0 && t <= 4) return Math.floor(t);
    return DEFAULT_MATCH_TIER;
  }
  function anisoCap(){
    var a = window.BANNON_PERF_MATCH_ANISO;
    if (typeof a === 'number' && a >= 1) return a;
    return 2;
  }

  function enter(){
    if (ST.inFight) return;
    ST.inFight = true;
    ST.enteredAt = Date.now();
    var P = perf();
    if (P){
      try{
        ST.prevTier = P.tier();
        ST.prevTarget = P.target();
        P.target(MATCH_TARGET);
        var t = matchTier();
        // CORE FIX 2026-12-17: never RAISE the tier at fight start. Phones
        // open at POTATO by design (guessTier) and earn their way up; this
        // brick stepping POTATO -> MEDIUM on the fight transition forced a
        // composer reallocation + PBR material restore, then autoTier's
        // hard-stall drops stepped it back down with more reallocations —
        // measured tierChanges POTATO->MEDIUM (matUp 96) in the perf
        // harness, the match-start freeze window. Match profile may only
        // step a higher-quality opening tier DOWN to the match tier.
        var order0 = ['FULL', 'HIGH', 'MEDIUM', 'LOW', 'POTATO'];
        var prevIdx = order0.indexOf(ST.prevTier);
        if (prevIdx >= 0 && prevIdx > t) t = prevIdx;
        if (t !== prevIdx) P.setTier(t);
        ST.appliedTier = t;
      }catch(e){}
    }
    try{ clampAniso(); }catch(e){}
  }

  function exit(){
    if (!ST.inFight) return;
    ST.inFight = false;
    var P = perf();
    if (P){
      try{
        if (ST.prevTarget != null) P.target(ST.prevTarget); else P.target(DEFAULT_TARGET);
        // Restore the previous tier by NAME: setTier takes an index, and the
        // tier() API returns the name. Map back through the known order.
        var order = ['FULL', 'HIGH', 'MEDIUM', 'LOW', 'POTATO'];
        var idx = (ST.prevTier != null) ? order.indexOf(ST.prevTier) : -1;
        if (idx >= 0) P.setTier(idx);
      }catch(e){}
    }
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
            if (id && _seenTex[id]) continue;
            if (id) _seenTex[id] = true;
            seen++;
            try{
              var img = tex.image;
              if (img && img.width && img.height) bytes += img.width * img.height * 4;
            }catch(e){}
            try{
              if (typeof tex.anisotropy === 'number' && tex.anisotropy > cap){
                tex.anisotropy = cap;
                tex.needsUpdate = true;   // anisotropy applies at upload
                clamped++;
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

  try{ console.log('%c[BANNON_PERF_MATCH] match profile armed — target 60, match tier ' + DEFAULT_MATCH_TIER + ', aniso cap ' + anisoCap(), 'color:#7CFC00'); }catch(e){}
})();
