/* ===== BANNON_PERF_BOOT — governed, prioritised roster warm-up =====
 *
 * WHAT IT FIXES (measured behaviour, not a guess):
 *   The stock background preload (load gate, src ~L68031-68100) starts 3s
 *   after window load and walks EVERY default in CHAR_MODEL_DEFAULTS (84
 *   URLs in this build) one at a time, 500ms apart, parsing each GLB on the
 *   main thread. A multi-megabyte GLB parse takes ~12s at phone frame rates
 *   (src ~L18306-18312), so the preload competes with boot, with the menu
 *   pair's own parse, and with the first seconds of a match for the one
 *   thread the game has. It also warms in definition order — the two
 *   fighters of the next match are no likelier to be warm than anyone else.
 *
 * WHAT THIS BRICK DOES:
 *   1. Holds the stock preload off at eval time (window.LOAD_GATE_PRELOAD =
 *      false). preloadRoster() checks that flag first and returns without
 *      starting its pump (src ~L68056), so the stock walk never begins.
 *   2. Drives warming itself through the load gate's PUBLIC warm() API
 *      (BANNON_LOAD_GATE.warm(url) -> preloadOne: fetch + parse + cache put,
 *      src ~L68036-68054 + the warm entry near L68100), one URL at a time,
 *      in PRIORITY order: the showcase pair first (TOXIN, LOCOMOTIVE),
 *      then the rest of CHAR_MODEL_DEFAULTS in definition order.
 *   3. Paces itself: only on the main menu, only when no fighter load is in
 *      flight (BANNON_LOADORDER.busy(), the same guard the stock pump uses,
 *      src ~L68072), only when fps is healthy (BANNON_PERF.fps() >= 25 when
 *      BANNON_PERF exists), at least 8s between warms, and it never starts
 *      a second warm while the previous URL is un-cached and under 30s old.
 *   4. Starts late: 15s after window load, so boot and the menu pair's parse
 *      finish first. Warming is an optimisation, never on the critical path.
 *
 * WHAT IT DOES NOT DO:
 *   - It never removes, replaces, or downgrades a model. Every URL warmed
 *     is the engine's own default for that character, parsed by the
 *     engine's own loader into the engine's own cache.
 *   - It never touches the menu-pair preload (the playability poller calls
 *     applyCharModels() directly, src ~L1065-1076) or the match-start gate.
 *   - It adds no on-screen text of any kind.
 *
 * KILL SWITCH: set window.BANNON_PERF_BOOT_OFF = true BEFORE this module
 * evaluates (e.g. in a query-param bootstrap or the console on a fresh
 * load) and the brick returns immediately — the stock preload runs
 * untouched. Flipping it live stops the warmer (the stock pump does NOT
 * resume: preloadRoster() already returned — warming is best-effort, and
 * a fighter load on demand still works exactly as before).
 *
 * API: window.BANNON_PERF_BOOT = { stats(), warmNow(url), pause(), resume() }
 *
 * DEPENDENCIES (all resolved lazily/guarded — nothing here throws at eval):
 *   CHAR_MODEL_DEFAULTS (src L18059), charModelFor (src L16646),
 *   window.BANNON_LOAD_GATE.warm, window.BANNON_LOADORDER.busy,
 *   window.BANNON_PERF.fps, window.__glbCacheStore (parse cache, src ~L660).
 */
(function(){
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__perfBootInstalled) return;
  window.__perfBootInstalled = true;
  if (window.BANNON_PERF_BOOT_OFF === true) return;   // kill switch: stock behaviour

  var ST = {
    queued: 0, warmed: 0, skippedCached: 0, failed: 0,
    startedAt: 0, lastWarmAt: 0, lastWarmUrl: null, paused: false
  };
  var MIN_GAP_MS = 8000;      // at least 8s between warm starts
  var WARM_TIMEOUT_MS = 30000; // a warm older than this without a cache entry is abandoned (queue moves on)
  var START_DELAY_MS = 15000;  // wait for boot + the menu pair before warming anything
  var MIN_FPS = 25;            // don't warm while the device is struggling
  var SHOWCASE_KEYS = ['TOXIN', 'LOCOMOTIVE'];   // match pair first; resolved at runtime, skipped if absent

  // Hold the stock preload off. preloadRoster() runs once, 3s after load, and
  // returns immediately when this flag is false (src ~L68056) — so setting it
  // here, at module-eval time (well before load+3s), prevents the stock walk.
  try{ window.LOAD_GATE_PRELOAD = false; }catch(e){}

  function isCached(url){
    try{
      var C = window.__glbCacheStore;
      return !!(C && C[url]);
    }catch(e){ return false; }
  }

  function defaultUrlFor(key){
    try{
      if (typeof charModelFor === 'function'){
        var row = charModelFor(key);
        if (row && row.url) return row.url;
      }
    }catch(e){}
    try{
      if (typeof CHAR_MODEL_DEFAULTS !== 'undefined'){
        var d = CHAR_MODEL_DEFAULTS[key];
        if (d && d.url) return d.url;
      }
    }catch(e){}
    return null;
  }

  function buildQueue(){
    var seen = {}, q = [];
    function push(url){
      if (!url || seen[url]) return;
      seen[url] = true;
      if (isCached(url)){ ST.skippedCached++; return; }
      q.push(url);
    }
    // Showcase pair first.
    for (var i = 0; i < SHOWCASE_KEYS.length; i++) push(defaultUrlFor(SHOWCASE_KEYS[i]));
    // Then the rest of the roster in definition order.
    try{
      if (typeof CHAR_MODEL_DEFAULTS !== 'undefined'){
        for (var k in CHAR_MODEL_DEFAULTS){
          var d = CHAR_MODEL_DEFAULTS[k];
          if (d && d.url) push(d.url);
        }
      }
    }catch(e){}
    ST.queued = q.length;
    return q;
  }
  function gameStateOf(){
    try{ return (typeof gameState !== 'undefined') ? gameState : null; }catch(e){ return null; }
  }
  function fighterLoadBusy(){
    try{
      return !!(window.BANNON_LOADORDER && window.BANNON_LOADORDER.busy && window.BANNON_LOADORDER.busy());
    }catch(e){ return false; }
  }
  function fpsHealthy(){
    try{
      if (!window.BANNON_PERF || typeof window.BANNON_PERF.fps !== 'function') return true; // no meter yet: proceed
      var f = window.BANNON_PERF.fps();
      return !(f > 0 && f < MIN_FPS);
    }catch(e){ return true; }
  }
  function warmOne(url){
    try{
      if (window.BANNON_LOAD_GATE && typeof window.BANNON_LOAD_GATE.warm === 'function'){
        window.BANNON_LOAD_GATE.warm(url);
        ST.lastWarmAt = Date.now();
        ST.lastWarmUrl = url;
        return true;
      }
    }catch(e){}
    return false;
  }

  var queue = null, qi = 0, timer = null;

  function pump(){
    try{
      if (window.BANNON_PERF_BOOT_OFF === true){ stop(); return; }  // live kill switch
      if (ST.paused) return;
      if (!queue) queue = buildQueue();
      if (qi >= queue.length){ stop(); return; }
      if (gameStateOf() !== 'menu') return;          // menu only, like the stock pump
      if (fighterLoadBusy()) return;                 // a fighter load owns the machine
      if (!fpsHealthy()) return;                     // device struggling: wait
      var now = Date.now();
      if (now - ST.lastWarmAt < MIN_GAP_MS) return;  // pace the parses
      // Don't stack a second parse on top of one still running: the previous
      // URL lands in __glbCacheStore when its parse completes.
      if (ST.lastWarmUrl && !isCached(ST.lastWarmUrl) && (now - ST.lastWarmAt) < WARM_TIMEOUT_MS) return;
      var url = queue[qi++];
      if (isCached(url)){ ST.skippedCached++; return; }
      if (warmOne(url)) ST.warmed++;
      else ST.failed++;
    }catch(e){}
  }
  function start(){
    if (timer) return;
    ST.startedAt = Date.now();
    timer = setInterval(pump, 2500);
    try{ pump(); }catch(e){}
  }
  function stop(){
    if (timer){ clearInterval(timer); timer = null; }
  }

  // Start late: boot + the menu pair's parse finish first.
  try{
    if (document.readyState === 'complete') setTimeout(start, START_DELAY_MS);
    else window.addEventListener('load', function(){ setTimeout(start, START_DELAY_MS); });
  }catch(e){ setTimeout(start, START_DELAY_MS); }

  window.BANNON_PERF_BOOT = {
    stats: function(){
      return { queued: ST.queued, warmed: ST.warmed, skippedCached: ST.skippedCached,
               failed: ST.failed, done: qi, remaining: queue ? (queue.length - qi) : null,
               lastWarmUrl: ST.lastWarmUrl, paused: ST.paused,
               running: !!timer, stockPreloadHeld: (window.LOAD_GATE_PRELOAD === false) };
    },
    warmNow: function(url){ if (url && !isCached(url)) return warmOne(url); return false; },
    pause: function(){ ST.paused = true; },
    resume: function(){ ST.paused = false; }
  };

  try{ console.log('%c[BANNON_PERF_BOOT] governed warm-up armed — stock preload held, showcase pair first', 'color:#7CFC00'); }catch(e){}
})();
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
        P.setTier(t);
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
/* ===== BANNON_PERF_FRAME — per-frame CPU throttles (HUD + arena anim) =====
 *
 * TWO WRAPS, BOTH OUTSIDE THE ENGINE FUNCTIONS THEY THROTTLE, BOTH REVERSIBLE
 * BY KILL SWITCH. Neither wrap changes what the wrapped function DOES — only
 * how often it runs. No gameplay code is touched.
 *
 * 1. HUD THROTTLE — updateHUD (src L15353) runs EVERY frame from loop()
 *    (src L16359): 6+ getElementById calls, 6+ style.width writes, two
 *    body classList toggles, and a fresh setTimeout(50ms) allocated per
 *    frame for the delayed HP bar. Health bars at 20Hz are
 *    indistinguishable from 60Hz to a viewer. This wrap calls the original
 *    at most every 3rd frame, plus forces a call if 500ms have passed
 *    since the last one (so a menu->fight transition snaps the bars
 *    immediately instead of waiting for the cadence). Expected effect:
 *    ~2/3 fewer DOM writes + setTimeout allocations per second from the
 *    HUD path. The grappling/airborne body classes and the crane label
 *    update at the same 20Hz — still far faster than any player input.
 *
 * 2. ARENA-ANIM THROTTLE — updateArenaAnim (src L14390) runs EVERY frame
 *    from loop() (src L16360 fight / L16376 menu): KayKit crowd update,
 *    the instanced-crowd bob (per-part instanceMatrix writes + a full
 *    instanceMatrix GPU re-upload per visible bank per frame via
 *    needsUpdate), moving broadcast lights, the hung tron rotation,
 *    BANNON_TRON.draw, BANNON_FX.step, and the barricade springs. The bob
 *    is a time-based sine (t, not an accumulator), so skipping frames does
 *    not distort the wave — it just samples it at 30Hz instead of 60Hz.
 *    This wrap halves the call rate ONLY while gameState==='fight' AND
 *    BANNON_PERF reports fps < 30 — on a healthy device it is a pure
 *    pass-through with zero behaviour change. Known cost while throttled:
 *    the barricade reset timer advances 0.016 per CALL (src L14439), so a
 *    knocked rail takes ~2.4s to reset instead of ~1.2s; BANNON_FX.step()
 *    cadence halves (its internal clock was not audited — the measurement
 *    plan checks FX behaviour under throttle).
 *    WRAP ORDER (verified by file position): the playability brick wraps
 *    updateArenaAnim BEFORE the splice point (src L1583) and the 2K crowd
 *    brick wraps it AFTER (src L71333). This module sits between them:
 *    its wrapper delegates to the playability wrap, and the 2K crowd
 *    wrapper delegates to this one. The throttle applies regardless of
 *    order because every layer delegates down the chain.
 *
 * WHAT IT DOES NOT DO:
 *   - It never throttles the render, the physics step, fighter updates,
 *     input, or AI. Only HUD DOM writes and arena ambience.
 *   - It adds no on-screen text of any kind.
 *
 * KILL SWITCHES (each wrap independent; checked at eval and on every call,
 * so flipping one live restores full-rate calls immediately):
 *   window.BANNON_PERF_HUD_OFF = true    — HUD wrap becomes pass-through.
 *   window.BANNON_PERF_ARENA_OFF = true  — arena wrap becomes pass-through.
 *
 * API: window.BANNON_PERF_FRAME = { stats() }
 *
 * DEPENDENCIES (all guarded — if a target function is absent, that wrap
 * simply never installs and the brick reports it in stats()):
 *   updateHUD (src L15353, top-level global), updateArenaAnim (src L14390),
 *   gameState (global let, src L3522), window.BANNON_PERF.fps (lazy).
 */
(function(){
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__perfFrameInstalled) return;
  window.__perfFrameInstalled = true;
  var ST = {
    hudInstalled: false, hudCalls: 0, hudSkipped: 0, hudLastAt: 0, hudN: 0,
    arenaInstalled: false, arenaCalls: 0, arenaSkipped: 0, arenaN: 0
  };
  var HUD_EVERY = 3;        // run the HUD every 3rd frame (~20Hz at 60fps)
  var HUD_MAX_GAP_MS = 500; // ...but never let it go stale longer than this
  var ARENA_FPS_GATE = 30;  // throttle the arena only below this fps

  function gameStateOf(){
    try{ return (typeof gameState !== 'undefined') ? gameState : null; }catch(e){ return null; }
  }
  function fpsNow(){
    try{
      if (window.BANNON_PERF && typeof window.BANNON_PERF.fps === 'function') return window.BANNON_PERF.fps();
    }catch(e){}
    return null;
  }

  // ── 1. HUD throttle ──────────────────────────────────────────────────────────
  try{
    if (typeof updateHUD === 'function' && !updateHUD.__perfFrame){
      var _origHUD = updateHUD;
      var hudWrapped = function(){
        ST.hudCalls++;
        if (window.BANNON_PERF_HUD_OFF === true){ return _origHUD.apply(this, arguments); }
        ST.hudN++;
        var now = Date.now();
        if (ST.hudN % HUD_EVERY === 1 || (now - ST.hudLastAt) >= HUD_MAX_GAP_MS){
          ST.hudLastAt = now;
          return _origHUD.apply(this, arguments);
        }
        ST.hudSkipped++;
      };
      hudWrapped.__perfFrame = true;
      window.updateHUD = hudWrapped;
      ST.hudInstalled = true;
    }
  }catch(e){}
  // ── 2. Arena-anim throttle (fight + low fps only) ────────────────────────────
  try{
    if (typeof updateArenaAnim === 'function' && !updateArenaAnim.__perfFrame){
      var _origArena = updateArenaAnim;
      var arenaWrapped = function(){
        ST.arenaCalls++;
        if (window.BANNON_PERF_ARENA_OFF === true){ return _origArena.apply(this, arguments); }
        var throttle = false;
        try{
          if (gameStateOf() === 'fight'){
            var f = fpsNow();
            if (f != null && f > 0 && f < ARENA_FPS_GATE) throttle = true;
          }
        }catch(e){}
        if (!throttle) return _origArena.apply(this, arguments);
        ST.arenaN++;
        if (ST.arenaN % 2 === 1) return _origArena.apply(this, arguments);
        ST.arenaSkipped++;
      };
      arenaWrapped.__perfFrame = true;
      window.updateArenaAnim = arenaWrapped;
      ST.arenaInstalled = true;
    }
  }catch(e){}

  window.BANNON_PERF_FRAME = {
    stats: function(){
      return { hudInstalled: ST.hudInstalled, hudCalls: ST.hudCalls, hudSkipped: ST.hudSkipped,
               arenaInstalled: ST.arenaInstalled, arenaCalls: ST.arenaCalls,
               arenaSkipped: ST.arenaSkipped, fpsNow: fpsNow() };
    }
  };

  try{ console.log('%c[BANNON_PERF_FRAME] throttles armed — HUD ' + (ST.hudInstalled ? '1/3' : 'NOT INSTALLED') + ', arena ' + (ST.arenaInstalled ? 'fps-gated 1/2' : 'NOT INSTALLED'), 'color:#7CFC00'); }catch(e){}
})();
/* =====================================================================================
 * BANNON_FACEPAINT — face-paint wear-off during a match (WWE 2K26 behaviour)
 * =====================================================================================
 * STATUS: UNTESTED. Design-only phase. Written 2026-11-21 against
 *   repo_BANNON_v150.src.html (web-upgrade as of 2026-11-21 ~15:18, 80,993 lines).
 *   v2.0.0 (2026-11-21 ~19:10): reworked to Mars's contact-driven ruling —
 *   wear now comes from discrete head/face contact events (see below).
 *   Integrate + test only after Mars gives the go-ahead. Do NOT ship untested.
 *
 * OWNER ORDER (Mars, 2026-11-21 ~17:05): face paint must wear off during a match
 * like WWE 2K26 does. Toxin (Sting, white/black paint) is the proof case; the
 * system must work for ALL characters with paint. Models stay as they are — this
 * changes paint WEAR at runtime, never the models.
 *
 * OWNER RULING (Mars, 2026-11-21 ~18:59 — v2.0.0 rework): "paint wears off
 * based on CONTACT TO THE FACE/HEAD — however it works in WWE 2K is how it
 * should work, then build on top." Wear is now CONTACT-DRIVEN: each head/face
 * hit adds a wear increment scaled by that hit's severity. A fighter who never
 * gets touched in the head keeps full paint no matter how long the match runs;
 * a fighter whose head gets worked loses paint fast. Fatigue/sweat + match
 * time stay as SMALL secondary contributors only (the "build on top" part) —
 * capped so they can never strip paint on their own. v1 (time-weighted formula)
 * is preserved as facepaint.v1-time-based.js.
 *
 * 2K BEHAVIOUR (see FACEPAINT_DESIGN.md §1 for sources): paint GRADUALLY fades
 * over a match — never a binary swap. The drivers, in 2K's own words and in
 * reviewers' observations: DAMAGE TAKEN is the primary driver — Visual Concepts'
 * Lynell Jinks describes "chipping away at the face paint ... as he takes
 * damage over the course of a match" (DualShockers, 2K24 preview); GamingBolt's
 * 2K26 review has paint "peeling off in the ring through sweat and having his
 * face pummeled"; the Smack Network 2K26 guide says Mr. Iguana's paint wears
 * off "as he takes damage... revealing his underlying facial features". Sweat/
 * fatigue and match length are secondary (SportsGamersOnline 2K24 review: CAS
 * paint "degrades over time based on several match factors like fatigue and
 * length"). It peels/smears PATCHILY, mostly gone by the end of a long match
 * (CGMag: Warrior's make-up "mostly smeared off by the end of a match"), and it
 * never recovers mid-match. 2K24 introduced it; 2K25 kept face-paint damage
 * (Great Muta, Warrior, Umaga); 2K26 Patch 1.14 gave Jeff Hardy an updated
 * face-paint damage system + a no-paint alt attire.
 *
 * HOW IT WORKS (one paragraph):
 *   Every fighter gets a wear value 0->1, monotonic within a match, from
 *   discrete HEAD/FACE CONTACT EVENTS: each head hit adds
 *   (hitBase + hitSev*severity) * zoneMul [* finisherMul], where severity
 *   comes from the move's power (fallback: raw damage). On top of that,
 *   fatigue exposure (sweat) and official match time add at most fatigueCap +
 *   timeCap combined — a smudge, never a strip. Wear maps to visuals through
 *   a per-fighter seeded noise mask: paint survives where the mask's
 *   keep-value beats the wear threshold, so loss is patchy — forehead and
 *   cheekbones go first, eye sockets / hairline / jawline hold out longest,
 *   and ~4% smudge always survives (2K never strips to a perfectly clean face
 *   mid-match). The visual is a canvas composite: BASE face (the head texture
 *   with paint-palette pixels replaced by sampled skin tone) underneath, PAINT
 *   layer on top, masked by the wear threshold, with a faint downward
 *   sweat-run smear. One CanvasTexture per painted fighter, redrawn at most
 *   every 250 ms and only when wear moved >= 0.01.
 *
 * TWO PATHS (the engine has two bodies):
 *   1. PROCEDURAL — dressFighter() gives facepaint looks (CHAR_FACEGEAR
 *      facepaint:1 — MAIME + alts) a head shell whose material is f._paintMat
 *      (a per-fighter clone) mapped with window.__maimePaintTex(), a SHARED
 *      cached canvas texture. We draw FROM that texture into a per-fighter
 *      canvas and swap f._paintMat.map to our worn CanvasTexture. We NEVER
 *      write into the shared texture.
 *   2. GLB (real models — Toxin/Sting) — the paint is BAKED into the head
 *      mesh's map. We discover the head mesh (name match, else nearest the
 *      head bone), clone its material (never mutate the shared original — the
 *      GLB parse cache banks a pristine clone and SkeletonUtils clones share
 *      materials), and swap the clone's map to our worn CanvasTexture. The
 *      bare face is recovered by palette separation: paint-like pixels
 *      (near-white / near-black, low saturation) inside the face zone are
 *      replaced with skin tone sampled from the texture's unpainted margins;
 *      eyes, brows, lips and shading are untouched. A registry + a
 *      registerPaintLayer() hook let the customization engine hand over a
 *      TRUE separate paint layer later (the 2K26 CAS way) — palette
 *      separation is the fallback for baked paint, not the end state.
 *
 * HOOKS (all verified in repo_BANNON_v150.src.html; line numbers in the design doc):
 *   - window.applyDamage wrap (brick-118 pattern, guard flag) — head damage.
 *   - Fighter.prototype.update wrap — per-frame time + fatigue accumulation.
 *   - window.startFight wrap — reset point (new match = fresh paint).
 *   - Lazy discovery on the update tick — GLB binds are async; discovery runs
 *     once per model bind and caches negative results per model.
 *
 * KILL SWITCH (LIFTPHYS pattern, line ~49280):
 *   window.BANNON_FACEPAINT.enabled = false   -> full paint restored, hooks idle.
 *   window.BANNON_FACEPAINT_OFF = true        -> set BEFORE load: module no-ops.
 *
 * PRESENTATION: visual only. No announce(), no DOM, no on-screen text.
 * PERF: no material.needsUpdate ever (brick-118 lesson: version bumps stall the
 * GPU driver); only texture.needsUpdate on redraw. No per-frame allocation in
 * the tick path. Non-painted fighters cost one flag check per tick.
 *
 * MODULE CONTRACT: new file src/modules/facepaint.js, listed in
 * src/modules/manifest.json AFTER editor.js (see MANIFEST_ENTRY.md). Inlined
 * RAW at <!--@BANNON_MODULES@-->; shares the engine's lexical scope, so
 * `fighters`, `clamp`, `gameState`, `THREE` are visible here. Every external
 * is still guarded — the module must never throw on a build that lacks one.
 * =================================================================================== */
(function(){
'use strict';
if (typeof window === 'undefined') return;
if (window.BANNON_FACEPAINT) return;                       // idempotent — never double-install

/* ---- hard off (BANNON_SELECT_OPT_OFF pattern): set before load, module no-ops ---- */
if (window.BANNON_FACEPAINT_OFF === true){
  window.BANNON_FACEPAINT = { enabled:false, off:true, version:'2.0.0',
    wearOf:function(){ return 0; }, setWear:function(){}, resetFighter:function(){},
    restore:function(){}, registerPainted:function(){}, registerPaintLayer:function(){},
    stateOf:function(){ return null; } };
  return;
}
/* ============================== tuning (live-tunable) ============================== */
var TUNE = {
  /* --- contact driver (PRIMARY — Mars's ruling: contact to the face/head) --- */
  hitBase: 0.03,        // base wear added by ANY head/face contact (a jab chips a little)
  hitSev: 0.05,         // extra wear at full severity (a heavy head shot chips up to hitBase+hitSev)
  sevPowerRef: 100,     // move.power that counts as full severity (sev = clamp(power/100, 0, 1))
  sevDmgRef: 200,       // fallback severity ref when move.power is missing (sev = clamp(rawDmg/200, 0, 1))
  highMul: 1.0,         // standing HIGH head shots (the default head contact)
  groundHeadMul: 0.8,   // GROUND/HEAD-zone hits count slightly less than standing head shots
  headbuttMul: 1.1,     // HEADBUTT-limb hits: direct face-to-face contact, chips a touch more
  finisherMul: 1.5,     // finisher moves (via BANNON_GAMEFEEL.isFinisherMove, guarded) hit the face hardest
  /* --- secondary drivers (SMALL, CAPPED — the "build on top" part) ---
   * Sweat + time can NEVER strip paint on their own: combined they max out at
   * fatigueCap + timeCap = 0.15 wear — just past the 0.08 deadband, i.e. a faint
   * sweat smudge after a very long, gassed match, nothing more. A fighter who
   * never gets touched in the head keeps (visually) full paint. */
  fatigueCap: 0.10,     // max wear contribution from fatigue/sweat, ever
  fatigueFull: 240,     // fatigue-exposure seconds (1.0 = a full minute spent fully gassed) for the cap
  timeCap: 0.05,        // max wear contribution from match time alone, ever
  timeFull: 900,        // official match seconds (15 min) for the cap
  deadband: 0.08,       // wear below this shows NO visual change (no pop from the first jab)
  smudgeKeep: 0.04,     // fraction of paint that always survives (deepest crevice values)
  groundHeadMul: 0.8,   // GROUND/HEAD-zone hits count slightly less than standing head shots
  redrawMs: 250,        // min ms between canvas redraws per fighter
  redrawDw: 0.01,       // min wear delta that triggers a redraw
  paintFracMin: 0.15,   // face-zone fraction of paint-like pixels to call a GLB head "painted"
  maskW: 128, maskH: 64,// wear-mask resolution (8,192 px threshold loop per redraw — trivial)
  texCap: 512,          // max canvas width for worn textures (GLB maps can be 1024+; cap for mobile upload cost)
  smearPx: 2,           // sweat-run smear offset (px, at canvas scale) — paint streaks downward as it wears
  smearAlpha: 0.10      // smear pass alpha at full wear
};
/* ============================== small utilities ============================== */
function _clamp(v, lo, hi){ return v < lo ? lo : (v > hi ? hi : v); }
function _smooth(a, b, x){ var t = _clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function _mulberry32(seed){ var a = seed >>> 0; return function(){ a |= 0; a = (a + 0x6D2B79F5) | 0;
  var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function _hashStr(s){ var h = 2166136261; for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function _now(){ return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

/* ============================== public registry ============================== */
/* Characters KNOWN to wear paint (verified in-engine; auto-detect covers the rest).
 * TOXIN = Sting (white/black paint, baked into the GLB head texture).
 * MAIME + alts = procedural facepaint via CHAR_FACEGEAR. Do NOT add roster keys
 * here without verifying them against the roster — unknown keys are harmless
 * (auto-detect still runs) but a wrong key forces palette separation on a bare
 * face. The customization engine owns the full paint registry long-term. */
var PAINTED = { TOXIN:1, MAIME:1, MAIME_JACKET:1, MAIME_CASUAL:1, MAIME_TATTERED:1 };
/* True separate paint layers, keyed by look key: { paint:<canvas|image>, base:<canvas|image> }.
 * The customization engine (2K26 CAS paint layer) registers these; when present
 * they REPLACE palette separation for that character. */
var PAINT_LAYERS = {};

function _lookKey(f){
  try{
    if (f._lookKey) return String(f._lookKey).toUpperCase();
    if (f.opts && f.opts.name) return String(f.opts.name).toUpperCase();
  }catch(e){}
  return '';
}

/* ============================== per-fighter state ============================== */
/* WeakMap keyed by fighter: startFight() builds FRESH Fighter objects every
 * match, so state dies with the old fighters — no leak, no stale wear. A mirror
 * on f._facepaint exists for console debugging only. */
var STATES = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
var STATE_FALLBACK = [];   // only if WeakMap is missing (never in practice)
function _state(f, create){
  if (!f) return null;
  var st = null;
  if (STATES){ st = STATES.get(f) || null; }
  else { for (var i = 0; i < STATE_FALLBACK.length; i++){ if (STATE_FALLBACK[i].f === f){ st = STATE_FALLBACK[i].s; break; } } }
  if (!st && create){
    st = { wear:0, contactWear:0, headHits:0, cumHeadDmg:0, fatigueExposure:0, matchT:0,
      discovered:false, hasPaint:false, kind:null, modelRef:null, procRef:null,
      headMesh:null, wornMat:null, origMat:null, origMap:null,
      paintCanvas:null, baseCanvas:null, wornCanvas:null, wornCtx:null, wornTexture:null,
      mask:null, maskCanvas:null, maskCtx:null, maskImg:null,
      skin:[202,162,126], paintFrac:0, lastWearDrawn:-1, lastRedrawAt:0,
      discoverAt:0, debugHold:false, debugWear:null, restored:true };
    if (STATES) STATES.set(f, st); else STATE_FALLBACK.push({ f:f, s:st });
    try{ f._facepaint = st; }catch(e){}
  }
  return st;
}
function _dropState(f){
  if (!f) return;
  try{ if (STATES) STATES.delete(f); }catch(e){}
  try{ if (f._facepaint) delete f._facepaint; }catch(e){}
}

/* ============================== wear mask ============================== */
/* Per-fighter seeded value noise + a zone bias. keep in [0,1]: paint survives
 * where keep > threshold(wear). Forehead/cheekbones (high-friction, most sweat)
 * wear FIRST (low keep); eye sockets, hairline and jawline edges hold out
 * (high keep) — that is the 2K read: paint goes patchy in the middle of the
 * face and hangs on in the crevices. Canvas coords follow the Maime mapping:
 * face centre u=0.5, forehead y/H ~0.24-0.34, eyes ~0.40-0.50, lips ~0.62. */
function _buildMask(seed){
  var W = TUNE.maskW, H = TUNE.maskH, data = new Uint8ClampedArray(W * H);
  var rnd = _mulberry32(seed || 1);
  /* coarse value-noise grid 16x8, bilinear-upsampled, + fine grain */
  var gw = 16, gh = 8, grid = [];
  for (var gy = 0; gy <= gh; gy++){ grid.push([]); for (var gx = 0; gx <= gw; gx++) grid[gy].push(rnd()); }
  for (var y = 0; y < H; y++){
    var v = y / (H - 1);                       // 0 = crown, 1 = chin/neck
    var fy = v * gh, y0 = Math.min(gh - 1, Math.floor(fy)), ty = fy - y0;
    for (var x = 0; x < W; x++){
      var u = x / (W - 1);                     // 0..1 across the face, 0.5 = centre
      var fx = u * gw, x0 = Math.min(gw - 1, Math.floor(fx)), tx = fx - x0;
      var n00 = grid[y0][x0], n10 = grid[y0][x0+1], n01 = grid[y0+1][x0], n11 = grid[y0+1][x0+1];
      var noise = (n00*(1-tx)+n10*tx)*(1-ty) + (n01*(1-tx)+n11*tx)*ty;
      noise = _clamp(noise * 0.82 + rnd() * 0.18, 0, 1);   // grain breaks up the blobs
      /* zone bias: centre-face wears first; edges / eye band / hairline last */
      var edge = _clamp((Math.abs(u - 0.5) - 0.10) / 0.22, 0, 1);   // 0 centre -> 1 at face-zone edge
      var eyeBand = Math.exp(-Math.pow((v - 0.45) / 0.09, 2));       // paint pools in the sockets
      var hairline = _smooth(0.22, 0.08, v);                          // crown/hairline holds paint
      var jaw = _smooth(0.78, 0.95, v);                               // jawline edge holds paint
      var zone = _clamp(0.12 + 0.45*edge + 0.38*eyeBand + 0.30*hairline + 0.22*jaw, 0, 1);
      var keep = _clamp(noise * 0.72 + zone * 0.28, 0, 1);
      data[y * W + x] = Math.round(keep * 255);
    }
  }
  return { w:W, h:H, data:data };
}
/* Threshold the mask at the current wear into an alpha image (soft ragged edge). */
function _thresholdMask(st, threshold){
  var m = st.mask, W = m.w, H = m.h, img = st.maskImg;
  if (!img){ img = st.maskImg = st.maskCtx.createImageData(W, H); }
  var d = img.data, src = m.data, soft = 0.06;
  for (var i = 0; i < W * H; i++){
    var keep = src[i] / 255;
    var a = _smooth(threshold - soft, threshold + soft, keep);   // 1 = paint stays, 0 = gone
    var o = i * 4;
    d[o] = 255; d[o+1] = 255; d[o+2] = 255; d[o+3] = Math.round(a * 255);
  }
  st.maskCtx.putImageData(img, 0, 0);
}

/* ============================== paint detection + base recovery ============================== */
/* Face zone in UV space (same convention as __maimePaintTex: painted zone =
 * front of the head, u 0.28-0.72). Detection + base recovery only run inside
 * this zone; the rest of the texture (neck, ears, back of head) is the skin
 * sample source and is never touched. */
var FACE_U0 = 0.28, FACE_U1 = 0.72, FACE_V0 = 0.12, FACE_V1 = 0.88;

function _isPaintPixel(r, g, b){
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
  if (sat < 42 && mn > 185) return true;    // white paint (Sting white; warm whites included)
  if (sat < 32 && mx < 64)  return true;    // black paint (Sting black around eyes/mouth)
  return false;
}
/* Sample skin tone from the texture's unpainted margins (neck / sides / back of
 * head). Median-of-samples so a stray hair or shadow pixel can't skew it. */
function _sampleSkin(img, w, h){
  var rs = [], gs = [], bs = [], d = img.data;
  var n = 0;
  for (var i = 0; i < 240; i++){
    var u = (i % 2 === 0) ? (0.02 + 0.08 * ((i * 37 % 100) / 100)) : (0.90 + 0.08 * ((i * 53 % 100) / 100));
    var v = 0.30 + 0.50 * ((i * 29 % 100) / 100);
    var x = Math.floor(u * w), y = Math.floor(v * h), o = (y * w + x) * 4;
    var r = d[o], g = d[o+1], b = d[o+2];
    if (r < 40 && g < 40 && b < 40) continue;                    // skip near-black (hair/shadow)
    if (d[o+3] < 200) continue;                                  // skip transparent texels
    rs.push(r); gs.push(g); bs.push(b); n++;
  }
  if (!n) return [202, 162, 126];
  function med(a){ a.sort(function(x, y){ return x - y; }); return a[Math.floor(a.length / 2)]; }
  return [med(rs), med(gs), med(bs)];
}
function _paintFraction(img, w, h){
  var d = img.data, x0 = Math.floor(FACE_U0 * w), x1 = Math.floor(FACE_U1 * w);
  var y0 = Math.floor(FACE_V0 * h), y1 = Math.floor(FACE_V1 * h);
  var paint = 0, total = 0;
  for (var y = y0; y < y1; y += 2){ for (var x = x0; x < x1; x += 2){
    var o = (y * w + x) * 4; total++;
    if (_isPaintPixel(d[o], d[o+1], d[o+2])) paint++;
  } }
  return total ? paint / total : 0;
}
/* Build the BASE (bare face): copy of the paint texture with paint-like pixels
 * inside the face zone replaced by sampled skin + slight variation, so the
 * revealed skin reads as skin, not flat colour. Everything else — eyes, brows,
 * lips, shading, ears, neck — is copied untouched. */
function _buildBase(paintImg, w, h, skin){
  var d = paintImg.data, base = new Uint8ClampedArray(d);
  var x0 = Math.floor(FACE_U0 * w), x1 = Math.floor(FACE_U1 * w);
  var y0 = Math.floor(FACE_V0 * h), y1 = Math.floor(FACE_V1 * h);
  var rnd = _mulberry32(1234);
  for (var y = y0; y < y1; y++){ for (var x = x0; x < x1; x++){
    var o = (y * w + x) * 4;
    if (_isPaintPixel(d[o], d[o+1], d[o+2])){
      var v = (rnd() - 0.5) * 14;   // +/-7 per channel: skin is not flat
      base[o]   = _clamp(skin[0] + v, 0, 255);
      base[o+1] = _clamp(skin[1] + v, 0, 255);
      base[o+2] = _clamp(skin[2] + v, 0, 255);
    }
  } }
  return base;
}

/* ============================== canvas setup ============================== */
/* Draw any image/canvas source into a fresh canvas, capped at texCap wide.
 * Returns { canvas, ctx, w, h, img } or null. A tainted source (CORS failure)
 * throws on getImageData — the caller treats that as "cannot wear this head". */
function _toCanvas(src){
  if (!src) return null;
  var sw = src.width || src.videoWidth || 0, sh = src.height || src.videoHeight || 0;
  if (!sw || !sh) return null;
  var scale = Math.min(1, TUNE.texCap / sw);
  var w = Math.max(2, Math.round(sw * scale)), h = Math.max(2, Math.round(sh * scale));
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var x = c.getContext('2d');
  x.drawImage(src, 0, 0, w, h);
  var img = x.getImageData(0, 0, w, h);   // throws if the source is tainted
  return { canvas:c, ctx:x, w:w, h:h, img:img };
}
function _canvasFromImageData(data, w, h){
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var x = c.getContext('2d');
  var img = x.createImageData(w, h); img.data.set(data); x.putImageData(img, 0, 0);
  return { canvas:c, ctx:x };
}

/* Set up the worn-texture pipeline for one fighter from a source image (the
 * head texture). origMap is the material's current map (for encoding/flipY).
 * Returns true if this head carries paint and the pipeline is live. */
function _setupFromImage(f, st, srcImg, origMap){
  var key = _lookKey(f);
  var layer = PAINT_LAYERS[key] || null;
  var pc;
  try{ pc = _toCanvas(srcImg); }catch(e){ return false; }   // tainted source: cannot read pixels
  if (!pc) return false;
  var frac = _paintFraction(pc.img, pc.w, pc.h);
  var forced = !!PAINTED[key];
  if (!layer && frac < TUNE.paintFracMin && !forced) return false;   // bare face: not our business
  var baseData, skin = _sampleSkin(pc.img, pc.w, pc.h);
  if (layer && layer.base){
    /* True separate paint layer (customization engine): base comes from the layer. */
    try{
      var bc = _toCanvas(layer.base);
      if (bc && bc.w === pc.w && bc.h === pc.h) baseData = bc.img.data;
    }catch(e){ baseData = null; }
    if (layer.paint){ try{ var lc = _toCanvas(layer.paint); if (lc && lc.w === pc.w && lc.h === pc.h) pc = lc; }catch(e){} }
  }
  if (!baseData) baseData = _buildBase(pc.img, pc.w, pc.h, skin);
  var bc2 = _canvasFromImageData(baseData, pc.w, pc.h);
  st.paintCanvas = pc.canvas; st.baseCanvas = bc2.canvas;
  st.skin = skin; st.paintFrac = frac;
  st.wornCanvas = document.createElement('canvas');
  st.wornCanvas.width = pc.w; st.wornCanvas.height = pc.h;
  st.wornCtx = st.wornCanvas.getContext('2d');
  st._scratch = null; st._scratchCtx = null;   // rebuilt lazily at the new size on first redraw
  st.mask = _buildMask(_hashStr(key || 'FIGHTER') ^ 0x9e3779b9);
  st.maskCanvas = document.createElement('canvas');
  st.maskCanvas.width = st.mask.w; st.maskCanvas.height = st.mask.h;
  st.maskCtx = st.maskCanvas.getContext('2d');
  st.maskImg = null;
  /* The worn texture MUST match the original map's sampling or the face flips /
   * shifts: glTF textures ship flipY=false, CanvasTexture defaults flipY=true. */
  var tex = new THREE.CanvasTexture(st.wornCanvas);
  if (origMap){
    try{
      tex.flipY = origMap.flipY;
      tex.encoding = origMap.encoding;
      tex.wrapS = origMap.wrapS; tex.wrapT = origMap.wrapT;
      tex.anisotropy = Math.min(origMap.anisotropy || 1, 4);
      if (origMap.minFilter) tex.minFilter = origMap.minFilter;
      if (origMap.magFilter) tex.magFilter = origMap.magFilter;
    }catch(e){}
  }
  st.wornTexture = tex;
  st.hasPaint = true; st.restored = false; st.lastWearDrawn = -1;
  _redraw(f, st, true);
  return true;
}

/* ============================== the composite ============================== */
/* worn = BASE + PAINT masked by the wear threshold + faint downward smear.
 * Threshold is remapped so the top smudgeKeep of mask values ALWAYS survives:
 * at full wear the face is bare except paint traces in the deepest crevices. */
function _redraw(f, st, force){
  if (!st || !st.hasPaint || !st.wornCtx) return;
  var now = _now();
  if (!force && (now - st.lastRedrawAt < TUNE.redrawMs)) return;
  if (!force && Math.abs(st.wear - st.lastWearDrawn) < TUNE.redrawDw) return;
  var vWear = _clamp((st.wear - TUNE.deadband) / (1 - TUNE.deadband), 0, 1);
  var threshold = vWear * (1 - TUNE.smudgeKeep);
  _thresholdMask(st, threshold);
  var x = st.wornCtx, w = st.wornCanvas.width, h = st.wornCanvas.height;
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  x.drawImage(st.baseCanvas, 0, 0);
  /* Paint through the thresholded mask: draw paint to a scratch canvas, punch
   * the mask into its alpha with destination-in, then lay it over the base. */
  if (!st._scratch){
    st._scratch = document.createElement('canvas');
    st._scratch.width = w; st._scratch.height = h;
    st._scratchCtx = st._scratch.getContext('2d');
  }
  var sx = st._scratchCtx;
  sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  sx.clearRect(0, 0, w, h);
  sx.drawImage(st.paintCanvas, 0, 0);
  sx.globalCompositeOperation = 'destination-in';
  sx.drawImage(st.maskCanvas, 0, 0, w, h);
  x.drawImage(st._scratch, 0, 0);
  /* Sweat-run smear: the surviving paint streaks downward as it wears. */
  if (vWear > 0.05){
    x.globalAlpha = TUNE.smearAlpha * vWear;
    x.drawImage(st._scratch, 0, TUNE.smearPx);
    x.globalAlpha = 1;
  }
  if (st.wornTexture) st.wornTexture.needsUpdate = true;   // texture upload only — never material.needsUpdate
  st.lastWearDrawn = st.wear; st.lastRedrawAt = now;
}

/* Restore full paint (kill switch / match reset): redraw at wear 0, or swap
 * the ORIGINAL material/map back in when tearing the pipeline down. */
function _restoreFull(f, st){
  if (!st || !st.hasPaint) return;
  st.wear = 0; st.lastWearDrawn = -1;
  _redraw(f, st, true);
  st.restored = true;
}
function _teardown(f, st){
  if (!st) return;
  try{
    if (st.kind === 'glb' && st.headMesh && st.origMat && st.headMesh.material === st.wornMat){
      st.headMesh.material = st.origMat;
    }
    if (st.kind === 'procedural' && f._paintMat && st.origMap && f._paintMat.map === st.wornTexture){
      f._paintMat.map = st.origMap;
    }
    if (st.wornMat && st.wornMat.dispose) st.wornMat.dispose();
    if (st.wornTexture && st.wornTexture.dispose) st.wornTexture.dispose();
  }catch(e){}
  st.hasPaint = false; st.kind = null; st.headMesh = null;
  st.wornMat = null; st.origMat = null; st.origMap = null; st.wornTexture = null;
  st._scratch = null; st._scratchCtx = null;   // rebuilt at the next setup (sizes may differ)
  st.discovered = false; st.restored = true;
}

/* ============================== discovery ============================== */
/* Runs lazily on the update tick: GLB binds are async and dressFighter runs at
 * startFight, both after this module installs. Discovery runs ONCE per model
 * bind (modelRef) and caches negative results, so a bare-faced fighter costs
 * one flag check per tick afterwards. Throttled to one attempt per 500 ms
 * while a model is still loading. */
function _discover(f, st){
  if (!f || !st) return;
  var now = _now();
  if (now - st.discoverAt < 500) return;
  st.discoverAt = now;
  var model = f.model || null;
  var procRef = (f.seg && f.seg.head && f._paintMat) ? f._paintMat : null;
  /* --- GLB path first when a model is bound: the procedural body is HIDDEN
   * under a bound GLB (setProcVisible(false) on bind), so the GLB head is the
   * one the player sees. Wearing the hidden shell's paint instead would be
   * invisible work. --- */
  if (model){
    if (st.modelRef === model && st.discovered) return;
    if (st.hasPaint) _teardown(f, st);   // switching paths (or re-doing this one)
    st.modelRef = model; st.procRef = null;
    try{
      var headMesh = _findHeadMesh(f, model);
      if (!headMesh){ st.discovered = true; st.hasPaint = false; return; }   // no isolable head — see design doc
      var mat = headMesh.material;
      if (!mat || Array.isArray(mat) || !mat.map || !mat.map.image){
        st.discovered = true; st.hasPaint = false; return;
      }
      st.origMat = mat; st.origMap = mat.map;
      if (_setupFromImage(f, st, mat.map.image, mat.map)){
        /* Clone the material; NEVER mutate the shared original (parse-cache +
         * SkeletonUtils clones share materials — mutating would poison every
         * future bind of this model). The clone keeps every other property. */
        var worn = mat.clone();
        worn.map = st.wornTexture;
        st.wornMat = worn; st.headMesh = headMesh; st.kind = 'glb';
        headMesh.material = worn;
        st.discovered = true;
        if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
          console.log('[facepaint] GLB paint live for ' + _lookKey(f) + ' on mesh "' + (headMesh.name || '?') + '" (paint frac ' + st.paintFrac.toFixed(2) + ')');
        return;
      }
      st.discovered = true; st.hasPaint = false;   // bare face (or tainted texture) — leave alone
    }catch(e){ st.discovered = true; st.hasPaint = false; }
    return;
  }
  /* --- PROCEDURAL path: no model bound, so the proc body is visible and
   * dressFighter's paint shell (if any) is the face the player sees. --- */
  if (procRef && procRef.map && procRef.map.image){
    if (st.procRef === procRef && st.discovered) return;
    if (st.hasPaint && st.kind !== 'procedural') _teardown(f, st);
    st.procRef = procRef; st.modelRef = null;
    try{
      st.origMap = procRef.map;
      if (_setupFromImage(f, st, procRef.map.image, procRef.map)){
        st.kind = 'procedural';
        procRef.map = st.wornTexture;   // _paintMat is ALREADY a per-fighter clone — safe to retarget
        st.discovered = true;
        if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
          console.log('[facepaint] procedural paint live for ' + _lookKey(f) + ' (paint frac ' + st.paintFrac.toFixed(2) + ')');
        return;
      }
    }catch(e){}
    st.discovered = true; st.hasPaint = false;   // paint shell present but unreadable — leave alone
    return;
  }
  st.discovered = false;   // nothing to discover yet (model still loading, no proc paint) — retry later
}

/* Find the head mesh of a bound GLB model. Scoring, best wins:
 *   +10  name matches head|face|skull (and not hair/hat/mask/eye/brow/mouth)
 *   +5..0 proximity of the mesh centre to the head bone's world position
 *   +2   highest textured mesh centre (heads are on top)
 * A mesh needs score >= 8 to qualify — a lone whole-body mesh (no separate
 * head) must NOT qualify, or wear would smear the entire body texture.
 * Requires the mesh to carry its own map; untextured head meshes can't wear. */
function _findHeadMesh(f, model){
  var headPos = null;
  try{
    var bones = (model.userData && model.userData.boneByName) || null;
    if (bones){
      var hb = null;
      for (var k in bones){
        var lk = String(k).toLowerCase();
        if (lk === 'head' || lk === 'mixamorighead' || lk === 'rig_head' || lk.indexOf('head') !== -1){
          if (!/forehead|headgear/.test(lk)){ hb = bones[k]; break; }
        }
      }
      if (hb && hb.getWorldPosition){
        headPos = hb.getWorldPosition(new THREE.Vector3());
      }
    }
  }catch(e){ headPos = null; }
  var best = null, bestScore = 0;
  var tmpV = new THREE.Vector3();
  try{
    model.traverse(function(o){
      if (!o.isMesh || !o.geometry) return;
      var m = o.material;
      if (!m || Array.isArray(m) || !m.map || !m.map.image) return;
      var name = String(o.name || '');
      var lname = name.toLowerCase();
      if (/hair|hat|mask|eye|brow|mouth|teeth|tongue|earring|glasses/.test(lname)) return;
      var score = 0;
      if (/head|face|skull/.test(lname)) score += 10;
      try{
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        var c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
        o.localToWorld(c);
        if (headPos){
          var d = c.distanceTo(headPos);
          score += _clamp(5 - d * 8, 0, 5);   // within ~0.6 m of the head bone scores
        }
        tmpV.copy(c);   // highest-mesh bonus is relative; approximate via world Y vs model height
        if (model.userData && model.userData.minY != null){
          var relY = (c.y - (model.position.y || 0)) / 1.78;
          if (relY > 0.78) score += 2;
        }
      }catch(e2){}
      if (score > bestScore){ bestScore = score; best = o; }
    });
  }catch(e){ return null; }
  return (bestScore >= 8) ? best : null;
}

/* ============================== wear model ============================== */
/* CONTACT-DRIVEN (v2.0.0, Mars's ruling 2026-11-21 ~18:59): wear comes from
 * discrete head/face contact events, each adding an increment scaled by the
 * hit's severity. Fatigue/sweat + match time are SMALL CAPPED secondaries.
 *
 *   wear = contactWear + fatigueCap * (fatigueExposure / fatigueFull)
 *                       + timeCap    * (matchT / timeFull), clamped 0..1,
 *   monotonic within a match (paint never regrows — 2K never restores it
 *   mid-match either; the no-paint look is a separate attire).
 *
 *   contactWear = SUM over head hits of (hitBase + hitSev * severity) * zoneMul [* finisherMul]
 *     severity = clamp(move.power / sevPowerRef, 0, 1), falling back to
 *                clamp(rawDmg / sevDmgRef, 0, 1) when the move has no power.
 *                move.power is the severity signal because it is the move's
 *                intrinsic stat — it does not move when the player retunes
 *                DMG_SCALE or FIGHT_LEN, while raw dmg does.
 *     zoneMul  = highMul (standing HIGH), groundHeadMul (GROUND/HEAD-zone),
 *                headbuttMul (HEADBUTT-limb).
 *
 * Pacing (defaults; retune TUNE.* if live play disagrees):
 *   a normal head strike (power ~55) adds ~0.03 + 0.05*0.55 ≈ 0.058 wear.
 *   The first chips show after the 2nd head shot (deadband 0.08); ~10 clean
 *   head shots ≈ 0.58; a sustained head beating strips most of it by late
 *   match, as in 2K ("mostly smeared off by the end of a match"). A finisher
 *   to the head (power 100+, x1.5) adds ~0.12 in one shot.
 *   A fighter who never gets touched in the head tops out at 0.15 wear
 *   (fatigueCap + timeCap) — a faint sweat smudge, never a strip.
 *
 * cumHeadDmg is KEPT as a calibration record only (it no longer drives wear).
 * NOTE on the v1 normalizer: v1's headDmgFull=150 was miscalibrated — the wrap
 * sees RAW damage (pre-FIGHT_LEN division), and one clean head strike is
 * ~160-230 raw at DMG_SCALE 8, so 150 raw was ONE head shot, not 8-12. The
 * per-hit model has no such trap: it counts CONTACTS, not damage points. */
/* Wear increment for one head/face contact. dmg = raw damage as the wrap sees
 * it (pre-FIGHT_LEN); mv = the move object (may be {}); zoneMul from the hit
 * zone. Returns a wear increment in [0, ~0.12] at default tuning. */
function _contactIncrement(dmg, mv, zoneMul){
  var sev;
  if (mv && typeof mv.power === 'number' && mv.power > 0)
    sev = _clamp(mv.power / TUNE.sevPowerRef, 0, 1);
  else
    sev = _clamp((+dmg || 0) / TUNE.sevDmgRef, 0, 1);
  var inc = (TUNE.hitBase + TUNE.hitSev * sev) * zoneMul;
  /* Finisher moves hit the face hardest (2K: finishers are the big
   * paint-strippers). isFinisherMove is a real engine API (BANNON_GAMEFEEL,
   * defined ~line 67672 of the src); guarded — absent means no bonus. */
  try{
    if (mv && window.BANNON_GAMEFEEL && typeof window.BANNON_GAMEFEEL.isFinisherMove === 'function'
        && window.BANNON_GAMEFEEL.isFinisherMove(mv)) inc *= TUNE.finisherMul;
  }catch(e){}
  return inc;
}
/* Apply one head/face contact to a fighter's state: accumulate the increment,
 * count the hit, recompute wear, redraw (throttled). Called by the
 * applyDamage wrap AND by the simulateHit debug API — one code path. */
function _applyContact(f, st, dmg, mv, zoneMul){
  if (!st) return 0;
  var inc = _contactIncrement(dmg, mv, zoneMul);
  st.contactWear = _clamp(st.contactWear + inc, 0, 1);
  st.headHits += 1;
  st.cumHeadDmg += (+dmg || 0) * zoneMul;   // calibration record only
  var w = _computeWear(st);
  if (w !== st.wear){
    st.wear = w; st.restored = false;
    if (st.hasPaint) _redraw(f, st, false);
  }
  if (window.BANNON_FACEPAINT && window.BANNON_FACEPAINT.debug)
    console.log('[facepaint] head contact on ' + _lookKey(f) + ': +' + inc.toFixed(3) + ' wear (hits ' + st.headHits + ', wear ' + st.wear.toFixed(3) + ')');
  return inc;
}
function _computeWear(st){
  var fat = _clamp(st.fatigueExposure / TUNE.fatigueFull, 0, 1) * TUNE.fatigueCap;
  var tim = _clamp(st.matchT / TUNE.timeFull, 0, 1) * TUNE.timeCap;
  var w = st.contactWear + fat + tim;
  return _clamp(Math.max(w, st.wear), 0, 1);   // monotonic: paint never regrows mid-match
}
function _matchLive(){
  try{
    if (typeof gameState !== 'undefined' && gameState !== 'fight') return false;
    if (window.__officialMatch === false) return false;   // bell-gated: entrances / ramp brawls don't count
    return true;
  }catch(e){ return false; }
}
function _tick(f, dt){
  if (!f || !dt || dt <= 0) return;
  var api = window.BANNON_FACEPAINT;
  var st = _state(f, true);
  if (!st) return;
  /* Discovery (cheap after the first pass: one flag check per tick). */
  if (!st.discovered || st.modelRef !== (f.model || null)) _discover(f, st);
  /* Kill switch: restore full paint once, then idle. While disabled NOTHING
   * accumulates (the damage wrap skips contact too) — re-enabling mid-match
   * resumes from the wear at the moment it was switched off. */
  if (api && api.enabled === false){
    if (st.hasPaint && !st.restored) _restoreFull(f, st);
    return;
  }
  if (st.debugHold && st.debugWear != null){
    if (st.wear !== st.debugWear){ st.wear = st.debugWear; _redraw(f, st, true); }
    return;
  }
  if (!_matchLive()) return;
  /* SECONDARY drivers (capped — they can never strip paint on their own):
   * official match time + fatigue exposure (sweat). The PRIMARY driver is
   * head contact, applied in the applyDamage wrap via _applyContact. */
  st.matchT += dt;
  /* Fatigue driver: exposure = time spent gassed. Stamina regenerates, so the
   * INSTANT value flickers — the exposure integral is what sweat remembers.
   * NOTE: uses maxStamina, not the /100 hardcode the sweat code uses. */
  try{
    var maxS = f.maxStamina || 100;
    var s01 = _clamp((f.stamina != null ? f.stamina : maxS) / maxS, 0, 1);
    st.fatigueExposure += dt * (1 - s01);
  }catch(e){}
  var w = _computeWear(st);
  if (w !== st.wear){
    st.wear = w; st.restored = false;
    if (st.hasPaint) _redraw(f, st, false);
  }
  /* Re-assert our maps: dressFighter re-runs on attire changes and resets
   * _paintMat.map to the shared texture; rebinds swap materials. Cheap ref
   * checks, no work when nothing changed. */
  try{
    if (st.kind === 'procedural' && st.hasPaint && f._paintMat && f._paintMat.map !== st.wornTexture){
      f._paintMat.map = st.wornTexture;
      if (st.wornTexture) st.wornTexture.needsUpdate = true;
    }
    if (st.kind === 'glb' && st.hasPaint && st.headMesh && st.headMesh.material !== st.wornMat){
      if (st.headMesh.material === st.origMat) st.headMesh.material = st.wornMat;
      else _discover(f, st);   // something else replaced the material — re-discover
    }
  }catch(e){}
}
/* ============================== hooks ============================== */
/* applyDamage wrap (brick-118 pattern): CONTACT-DRIVEN wear. Each head/face
 * hit adds a per-hit increment via _applyContact — scaled by the hit's
 * severity (move.power) and the hit zone. Verified signature (engine line
 * 12420): applyDamage(opp, dmg, attacker, move, forceDown); the wrap sees RAW
 * dmg (the core divides by FIGHT_LEN inside). move.height is HIGH/MID/LOW/
 * GROUND; GROUND hits carry move._groundZone ('HEAD'/'FEET'/chest); headbutts
 * arrive as move.limb === 'HEADBUTT' with NO height at all (engine line
 * 55357) — that is why the limb check matters.
 *   Head contact = HIGH height, OR GROUND with _groundZone 'HEAD', OR a limb
 *   containing 'HEAD' (headbutts, headlocks — direct face contact).
 *   Body damage contributes NOTHING: a fighter worked over in the ribs keeps
 *   full paint, as in 2K (the driver is the face being pummeled, not HP lost).
 * Two guards, both mirroring the core:
 *   - the core early-returns on invulnerability (line ~12428: opp.invuln > 0
 *     and not down and not forced down) — a hit the core ignores never landed,
 *     so it chips no paint. We mirror that check so the wrap can't count
 *     phantom contacts.
 *   - contact only counts in the fight state (gameState 'fight'): entrances
 *     can't chip paint. (Deliberately NOT bell-gated on __officialMatch — a
 *     head shot that lands in the ring is contact, bell or no bell; the
 *     time/fatigue secondaries keep the full bell gate in _tick.) */
function _installDamageHook(){
  try{
    if (typeof window.applyDamage !== 'function') return false;
    if (window.applyDamage._facepaint) return true;
    var orig = window.applyDamage;
    var wrapped = function(opp, dmg, attacker, move, forceDown){
      try{
        if (opp && dmg > 0){
          var mv = move || {};
          var zoneMul = 0;
          if (mv.height === 'HIGH') zoneMul = TUNE.highMul;
          else if (mv.height === 'GROUND' && mv._groundZone === 'HEAD') zoneMul = TUNE.groundHeadMul;
          else if (mv.limb && String(mv.limb).indexOf('HEAD') !== -1)
            zoneMul = (String(mv.limb) === 'HEADBUTT') ? TUNE.headbuttMul : TUNE.highMul;
          if (zoneMul > 0){
            /* Mirror the core's invulnerability early-return (engine ~12428):
             * a hit the core ignores never landed. */
            var blocked = false;
            try{
              if ((opp.invuln || 0) > 0 && !forceDown){
                var down = (typeof opp.isDown === 'function') ? opp.isDown() : false;
                if (!down) blocked = true;
              }
            }catch(e2){}
            var inFight = true;
            try{ if (typeof gameState !== 'undefined' && gameState !== 'fight') inFight = false; }catch(e3){}
            if (!blocked && inFight){
              var api = window.BANNON_FACEPAINT;
              if (!api || api.enabled !== false){   // kill switch: hooks idle, no accumulation
                var st = _state(opp, true);
                if (st) _applyContact(opp, st, dmg, mv, zoneMul);
              }
            }
          }
        }
      }catch(e){}
      return orig.apply(this, arguments);
    };
    wrapped._facepaint = true;
    window.applyDamage = wrapped;
    return true;
  }catch(e){ return false; }
}
/* Fighter.prototype.update wrap (same pattern as the bricks at ~22302/~24420):
 * dt per fighter per frame — the time + fatigue drivers live here. */
function _installUpdateHook(){
  try{
    if (typeof Fighter === 'undefined' || !Fighter.prototype.update) return false;
    if (Fighter.prototype.update._facepaint) return true;
    var orig = Fighter.prototype.update;
    var wrapped = function(dt){
      var r = orig.apply(this, arguments);
      try{ _tick(this, dt); }catch(e){}
      return r;
    };
    wrapped._facepaint = true;
    Fighter.prototype.update = wrapped;
    return true;
  }catch(e){ return false; }
}
/* startFight wrap (same pattern as the bricks at ~49591/~49763): the reset
 * point. New matches build fresh Fighter objects, so state resets itself —
 * this wrap restores original materials on the outgoing fighters (so no worn
 * clone outlives its match) and drops their state. */
function _installStartHook(){
  try{
    if (typeof window.startFight !== 'function') return false;
    if (window.startFight._facepaint) return true;
    var orig = window.startFight;
    var wrapped = function(){
      try{
        if (typeof fighters !== 'undefined' && fighters){
          for (var i = 0; i < fighters.length; i++){
            var f = fighters[i]; if (!f) continue;
            var st = _state(f, false);
            if (st) _teardown(f, st);
            _dropState(f);
          }
        }
      }catch(e){}
      return orig.apply(this, arguments);
    };
    wrapped._facepaint = true;
    window.startFight = wrapped;
    return true;
  }catch(e){ return false; }
}

/* ============================== public API ============================== */
window.BANNON_FACEPAINT = {
  enabled: true,
  version: '2.0.0',
  debug: false,
  tune: TUNE,
  painted: PAINTED,
  /* Current wear 0..1 for a fighter (0 = full paint). */
  wearOf: function(f){ var st = f ? _state(f, false) : null; return st ? st.wear : 0; },
  /* Debug/verification: pin a fighter's wear (0..1) for posed renders.
   * setWear(f, null) releases the hold. Hold survives ticks until released. */
  setWear: function(f, v){
    var st = f ? _state(f, true) : null; if (!st) return;
    if (v == null){ st.debugHold = false; st.debugWear = null; return; }
    st.debugHold = true; st.debugWear = _clamp(+v || 0, 0, 1);
    st.wear = st.debugWear; st.restored = false;
    if (!st.discovered) _discover(f, st);
    if (st.hasPaint) _redraw(f, st, true);
  },
  resetFighter: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    st.wear = 0; st.contactWear = 0; st.headHits = 0; st.cumHeadDmg = 0;
    st.fatigueExposure = 0; st.matchT = 0;
    st.debugHold = false; st.debugWear = null;
    _restoreFull(f, st);
  },
  restore: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    _teardown(f, st);
  },
  registerPainted: function(key){ if (key) PAINTED[String(key).toUpperCase()] = 1; },
  /* True separate paint layer for one look key (customization engine):
   * registerPaintLayer('TOXIN', paintCanvasOrImage, baseCanvasOrImage). */
  registerPaintLayer: function(key, paint, base){
    if (!key || !paint || !base) return;
    PAINT_LAYERS[String(key).toUpperCase()] = { paint:paint, base:base };
  },
  /* Debug/calibration: simulate ONE head/face contact on a fighter WITHOUT
   * going through applyDamage (no hp loss, no combo, no announcements).
   * simulateHit(f, 180, { power:55, height:'HIGH' }) — same increment math as
   * a real hit. dmg = raw damage (used only for severity fallback when the
   * move has no power); move = { power, height, limb, _groundZone }.
   * Returns the wear increment added. */
  simulateHit: function(f, dmg, move){
    var st = f ? _state(f, true) : null; if (!st) return 0;
    var mv = move || {};
    var zoneMul = 0;
    if (mv.height === 'HIGH') zoneMul = TUNE.highMul;
    else if (mv.height === 'GROUND' && mv._groundZone === 'HEAD') zoneMul = TUNE.groundHeadMul;
    else if (mv.limb && String(mv.limb).indexOf('HEAD') !== -1)
      zoneMul = (String(mv.limb) === 'HEADBUTT') ? TUNE.headbuttMul : TUNE.highMul;
    else zoneMul = TUNE.highMul;   // simulateHit defaults to a standing head shot
    if (!st.discovered) _discover(f, st);
    return _applyContact(f, st, dmg || 0, mv, zoneMul);
  },
  stateOf: function(f){ return f ? _state(f, false) : null; },
  /* Force re-discovery (e.g. after a mid-match attire/model swap). */
  rediscover: function(f){
    var st = f ? _state(f, false) : null; if (!st) return;
    _teardown(f, st); st.discovered = false; st.modelRef = null; st.procRef = null; st.discoverAt = 0;
    _discover(f, st);
  }
};

_installDamageHook();
_installUpdateHook();
_installStartHook();
try{ console.log('%c[BANNON · FACEPAINT v2] contact-driven paint wear online — kill switch: BANNON_FACEPAINT.enabled=false', 'color:#ff88cc;font-weight:bold;background:#14060f;padding:3px 8px'); }catch(e){}
})();
/* ===== BANNON_SHOWCASE_MATCH — TOXIN vs LOCOMOTIVE, the showcase match =====
 *
 * STATUS: UNTESTED — design-phase code. Written against the engine source
 * read from muse/web-upgrade (BANNON_v150.src.html, web-upgrade ~15:18
 * 2026-11-21, 80,993 lines; branch HEAD 87b5a42a verified via the GitHub
 * API). NOT run in-game, NOT built, NOT deployed. Integration + testing
 * happen after Mars gives the go-ahead (see INTEGRATION_NOTE.md).
 *
 * Mars's order (2026-11-21 ~17:05): the two perfected characters fight a
 * full match that feels like WWE 2K26 — full 2K26 ring/arena/barricades/
 * crowd reskinned to Bannon's stuff, Bannon's controls + physics on top.
 * The match video IS authorized (overrides the showcase hold for this
 * match only). MODELS STAY AS THEY ARE — no restyling.
 *
 * WHAT THIS BRICK IS: a match director, not a match engine. It sets up
 * one booked singles match (TOXIN vs LOCOMOTIVE, via canon keys), arms
 * the finish handling the engine is missing (see THE FINISH BUG below),
 * dresses the room (arena preset, 2K ring mode, 2K crowd mode, broadcast
 * camera, run-ins off), and gets out of the way. The fight itself runs
 * on the engine's own combat, physics (LIFTPHYS), movement and AI.
 *
 * WHAT THIS BRICK NEVER DOES:
 *   - No GLB paths. Fighters resolve through charModelFor() / the canon
 *     alias (TOXIN -> STING is live; LOCOMOTIVE has direct rows on
 *     PR #269) at startFight time, so the perfected models swap in
 *     cleanly when their PRs merge. Verified in the merged #222 dist
 *     (= current HEAD, parent 2026-11-21 ~18:20): STING is a
 *     CHAR_MODEL_DEFAULTS key; TOXIN and LOCOMOTIVE are NOT — a bare
 *     CHAR_MODEL_DEFAULTS['TOXIN'] lookup returns nothing, so the
 *     alias is load-bearing for Toxin and Locomotive's default only
 *     exists once #269 lands. This brick NEVER does a bare defaults
 *     lookup; it calls charModelFor() only, and preflight guards +
 *     logs a missing key. A missing model row REFUSES to
 *     start (fail closed — a showcase must never open on a procedural
 *     body), unless the parent passes {allowProcedural:true} for a test.
 *   - No invented move names. Finishers come from FINISHER_MOVES
 *     (THE OVERDOSE / THE DERAILMENT) and equipped slots; signatures
 *     come from equipped slots / CHAR_FINISHERS.sig. Canon naming is
 *     Mars's call — this brick authors none of it.
 *   - No on-screen text during play. The only announces this brick
 *     causes are the engine's own result announces (endRound/endMatch)
 *     plus a log-only record. Preflight failures announce OUTSIDE a
 *     match, where announce() is the small corner status line.
 *   - No movement/physics internals. It uses the movement system and
 *     LIFTPHYS as-is (the reconciled v1.0.9 lands via the coordinator;
 *     this brick never touches either v1.0.9's code).
 *   - No mid-match moveset switching (Mars's rule ~17:20). Movesets are
 *     picked ONCE at play() time: a 2K26 source from the registry when
 *     one exists for the fighter, else the engine's current resolution.
 *
 * THE FINISH BUG (verified in the src snapshot — this is WHY this brick
 * has to exist):
 *   - PIN: startPin's 3-count sets victim.hp = 0, announces
 *     'referee: THREE!!! PINNED!', calls BANNON_PINS._fall (rating
 *     credit only) and endPin('down'). NOTHING calls declareWinner.
 *     Then BANNON_MATCHRULES (koWin:false by default) regenerates the
 *     victim (4 s delay, 4.5%/s, 55% ceiling) and the match just...
 *     continues. A pinfall does not end a match in this engine.
 *   - SUBMISSION: _v77StartSubmission's tapout sets victim.hp = 0 in a
 *     SUBMISSION-type match (hp - 120 otherwise) and announces
 *     'TAP OUT'. NOTHING calls declareWinner. Same hang.
 *   - KO wins are the only path that declares — and MATCHRULES REFUSES
 *     them by default (koWin:false): the intercept blocks declareWinner
 *     whenever the loser has _koTriggered set and hp <= 0. Pin/sub
 *     finishes never set _koTriggered, so a declareWinner call for a
 *     FALL passes straight through the intercept — but nobody makes it.
 *   This brick makes it. Pin completions are caught by wrapping
 *   BANNON_PINS._fall (called ONLY on a completed 3-count); tapouts
 *   are caught by wrapping _v77StartSubmission (snapshot the victim's
 *   hp at hold start) plus a 100 ms poll (a hold that ends with the
 *   victim's hp down >= 50 IS a tapout — escape, rope break and
 *   powered-out all leave hp untouched). Both funnel into ONE
 *   declareFinish(), which clears _koTriggered (the win is a fall,
 *   not a KO — clearing the flag is honest bookkeeping so the
 *   intercept doesn't misread it), lifts the loser to hp 1 (so
 *   endRound reads 'X TAKES IT' instead of 'X — K.O.' — the meter is
 *   not the story, the fall is), fires the crowd, and calls
 *   declareWinner(winner, loser) after a short beat (900 ms pin,
 *   1200 ms submission — the fall needs a moment to read).
 *
 * PRESENTATION (binding standard, docs/presentation/):
 *   - No full-screen / centre-screen text during play. Ever.
 *   - A move name shows AT MOST ONCE, in ONE small broadcast
 *     lower-third, ONLY for finishers / signatures / the result —
 *     and the engine's BANNON_PRESENT already enforces that (4 s
 *     dedupe, 2200 ms fade, 3200 ms for results). This brick adds no
 *     lower-thirds of its own: the visible result is the engine's
 *     two-beat 'X TAKES IT' -> 'X WINS'. The finish METHOD (pinfall /
 *     submission) goes to the event log + the 'bannon:showcase-result'
 *     event + status(), never to a third on-screen call.
 *   - Crowd pops for finishers/signatures/near-falls ride the existing
 *     crowdReaction() hook via the 'bannon:announce' event — bodies,
 *     camera and crowd tell it; no new text.
 *
 * ENTRY POINTS:
 *   BANNON_SHOWCASE_MATCH.play(opts) — start the showcase.
 *     opts: { arena:'BUC', p1Alt:null, p2Alt:null, demo:false,
 *             crowdMode:null, allowProcedural:false,
 *             playP2Entrance:false }
 *     demo:true = AI vs AI (both controls 'AI') for the video capture.
 *   BANNON_SHOWCASE_MATCH.stop() — tear down the brick's watchers
 *     (does NOT end a match in progress).
 *   BANNON_SHOWCASE_MATCH.setEnabled(bool) — kill switch. False
 *     removes the menu button, stops the poll, restores the wrapped
 *     engine functions. True re-arms (hooks reinstall on next play).
 *   BANNON_SHOWCASE_MATCH.status() — JSON-safe state snapshot.
 *   Menu: a 'SHOWCASE · TOXIN vs LOCOMOTIVE' button is added to the
 *   main menu (menu only — never over the play area).
 *   URL: ?showcase=toxin-locomotive auto-plays after boot (hands-free
 *   path for the video capture lane); add &demo=1 for AI vs AI.
 *
 * DEPENDENCIES (all optional at runtime — the brick degrades, see
 * MATCH_DESIGN.md §9): perfected TOXIN/LOCOMOTIVE models + movesets
 * (perfection lanes), 2K26 ring kit (PR #260) + ring assembly lane,
 * 2K crowd (PR #266) + crowd-face lane, arena-systems lane, reconciled
 * movement v1.0.9 (coordinator), 2K26-first moveset ordering
 * (movesets lane). Nothing here is load-bearing except the two model
 * rows (preflight) and the engine's own startFight/declareWinner.
 */
(function(){
  'use strict';
  // Guard: the hand-splice installs each module once, but a double-eval
  // (dev reload, harness re-run) must not double-wrap engine functions.
  if (window.__showcaseMatchInstalled) return;
  window.__showcaseMatchInstalled = true;

  var VERSION = '1.0.0-design-untested';
  var P1_KEY = 'TOXIN';        // Sting — canon key, never a GLB path
  var P2_KEY = 'LOCOMOTIVE';   // Matt Bloom / Albert 1999 — canon key
  var DEFAULT_ARENA = 'BUC';   // flagship home arena; Mars can re-pick
  var POLL_MS = 100;           // finish poll — cheap, match-time only
  var PIN_BEAT_MS = 900;       // let the 3-count read before the declare
  var SUB_BEAT_MS = 1200;      // let the tapout read before the declare
  var SUB_WATCH_MAX_MS = 15000;// stale-watch guard (a hold never lasts this long)

  var enabled = true;
  var active = false;          // a showcase match is running
  var finished = false;        // a finish has been declared
  var finishInfo = null;       // {method, winner, loser, at}
  var bellAt = null;
  var pollTimer = null;
  var subWatch = null;         // {attacker, victim, hp0, type, t0}
  var savedRules = null;       // MATCH_RULES snapshot (restored on teardown)
  var savedRunIn = null;       // BANNON_BROADCAST run-in chance (restored)
  var origFall = null;         // BANNON_PINS._fall original
  var origSub = null;          // window._v77StartSubmission original
  var hooksInstalled = false;
  var menuBtn = null;
  var log = [];                // small ring log for status()

  function note(msg){
    try{
      log.push({ t: Date.now(), m: String(msg) });
      if (log.length > 40) log.splice(0, log.length - 40);
    }catch(e){}
  }

  // ---- cross-scope readers (the MATCHRULES / MOVESET_SOURCES pattern:
  // gameState / fighters / CAM_CFG are top-level let/const in earlier
  // script blocks, so window.* does not see them — read via Function) --
  function gs(){
    try{
      return (new Function('try{ return typeof gameState!=="undefined"?gameState:null; }catch(e){ return null; }'))();
    }catch(e){ return null; }
  }
  function fighters_(){
    try{
      return (new Function('try{ return typeof fighters!=="undefined"?fighters:null; }catch(e){ return null; }'))() || [];
    }catch(e){ return []; }
  }
  function fnameOf(f){
    try{
      if (f && f.opts && f.opts.name) return f.opts.name;
      if (f && f.name) return f.name;
    }catch(e){}
    return '?';
  }
  function setBroadcastCam(){
    // CAM_CFG.mode 'broadcast' is the engine default; assert it so a
    // leftover 'action' mode from another session can't strand the
    // showcase on the circling camera. Best-effort — failure is fine.
    try{
      return !!(new Function('try{ if(typeof CAM_CFG!=="undefined" && CAM_CFG){ CAM_CFG.mode="broadcast"; return true; } return false; }catch(e){ return false; }'))();
    }catch(e){ return false; }
  }
  function crowdPop(intensity){
    try{ if (typeof window.crowdReaction === 'function') window.crowdReaction(intensity); }catch(e){}
  }

  // ---- preflight: both fighters must have a REAL model row -----------
  // Resolves through charModelFor (user binding > CHAR_MODEL_DEFAULTS >
  // canon alias), exactly as startFight -> applyCharModels does. A
  // missing row means the procedural body would show — fail closed.
  function modelRowFor(key){
    try{
      if (typeof window.charModelFor === 'function') return window.charModelFor(key);
      if (typeof charModelFor === 'function') return charModelFor(key);
    }catch(e){}
    return null;
  }
  function preflight(){
    var p1 = modelRowFor(P1_KEY), p2 = modelRowFor(P2_KEY);
    return {
      p1: { key: P1_KEY, row: p1 ? { url: p1.url || null, name: p1.name || null } : null },
      p2: { key: P2_KEY, row: p2 ? { url: p2.url || null, name: p2.name || null } : null },
      ok: !!(p1 && p1.url && p2 && p2.url)
    };
  }
  // ---- movesets: 2K26-first, picked ONCE, never mid-match ------------
  // The movesets lane (a6167073) owns the registry + ordering. This only
  // ACTIVATES a 2K26 source when the registry already has one for the
  // fighter — it never invents a source id and never switches mid-match.
  // Registry state at design time (web-upgrade @87b5a42a, verified):
  // 6 wrestlers, neither TOXIN nor LOCOMOTIVE among them — so until the
  // lane lands, both fighters run the engine's current resolution and
  // the gap is reported in status(), not papered over.
  function resolveMovesets(){
    var out = {};
    [P1_KEY, P2_KEY].forEach(function(key){
      var rec = { key: key, source: null, note: 'engine-default' };
      try{
        var S = window.BANNON_MOVESET_SOURCES;
        if (S && typeof S.sourcesFor === 'function'){
          var srcs = S.sourcesFor(key) || [];
          var pick = null;
          for (var i = 0; i < srcs.length; i++){
            if (/2k26/i.test(String(srcs[i]))){ pick = srcs[i]; break; }
          }
          if (pick){
            if (typeof S.setActiveMoveset === 'function') S.setActiveMoveset(key, pick);
            if (typeof S.warmMoveset === 'function'){ try{ S.warmMoveset(key); }catch(e){} }
            rec.source = pick; rec.note = '2k26-first';
          } else if (srcs.length){
            rec.note = 'no-2k26-source; sources: ' + srcs.join(',');
          } else {
            rec.note = 'no-registry-entry';
          }
        } else {
          rec.note = 'registry-unavailable';
        }
      }catch(e){ rec.note = 'resolve-error: ' + (e && e.message); }
      out[key] = rec;
    });
    return out;
  }
  // ---- the room: arena, ring, crowd, camera, run-ins ------------------
  function applyArena(arena, crowdMode){
    var applied = { arena: null, ring: null, crowd: null, camera: null, runIns: null };
    try{
      if (window.ARENA_PRESETS && window.ARENA_PRESETS[arena] &&
          typeof window.setArenaPreset === 'function'){
        window.setArenaPreset(arena);
        applied.arena = arena;
      } else {
        applied.arena = 'preset-missing:' + arena;
      }
    }catch(e){ applied.arena = 'error: ' + (e && e.message); }
    try{
      var R = window.BANNON_RING_2K;
      if (R){
        // 2K kit on; LED apron = the brand-neutral default whose _movie
        // meshes carry the BANNON canvas texture. The fabric variants
        // keep their real 2K textures (WWE logos) — never the default.
        if (typeof R.setMode === 'function') R.setMode('2k');
        if (typeof R.setApron === 'function') R.setApron('led');
        applied.ring = '2k/led-apron';
      } else {
        applied.ring = 'ring-2k-absent: engine-default-ring';
      }
    }catch(e){ applied.ring = 'error: ' + (e && e.message); }
    try{
      var C = window.BANNON_CROWD_2K;
      if (C && typeof C.setCrowdMode === 'function'){
        // '2k' = procedural fans on the real 2K seat layout (the
        // default). NEVER force '2k-real' here: with only the C_00
        // child body in hand it would be a crowd of children. The
        // parent may pass crowdMode:'2k-real' once adult bodies land.
        var want = crowdMode || '2k';
        C.setCrowdMode(want);
        applied.crowd = want;
      } else {
        applied.crowd = 'crowd-2k-absent: engine-default-crowd';
      }
    }catch(e){ applied.crowd = 'error: ' + (e && e.message); }
    applied.camera = setBroadcastCam() ? 'broadcast' : 'broadcast-assumed';
    try{
      // A clean showcase 1v1: no run-ins breaking up the finish.
      // Restored on teardown.
      var B = window.BANNON_BROADCAST;
      if (B && typeof B.runInChance === 'function'){
        savedRunIn = B.runInChance();
        B.runInChance(0);
        applied.runIns = 'off-for-showcase';
      } else {
        applied.runIns = 'broadcast-absent';
      }
    }catch(e){ applied.runIns = 'error: ' + (e && e.message); }
    return applied;
  }

  // ---- finish hooks (installed at play() time — BANNON_PINS and the
  // submission meter both exist by then; nothing is wrapped at load) ----
  function installFinishHooks(){
    if (hooksInstalled) return true;
    var ok = { fall: false, sub: false };
    try{
      var P = window.BANNON_PINS;
      if (P && typeof P._fall === 'function' && !P._fall.__showcase){
        origFall = P._fall;
        var wrappedFall = function(a, v){
          var r;
          try{ r = origFall.apply(this, arguments); }catch(e){}
          // _fall fires ONLY on a completed 3-count. The pin already
          // set victim.hp = 0; declareFinish makes it a real finish.
          try{ if (active && !finished) declareFinish(a, v, 'PIN'); }catch(e){}
          return r;
        };
        wrappedFall.__showcase = true;
        for (var k in origFall){
          if (Object.prototype.hasOwnProperty.call(origFall, k)) wrappedFall[k] = origFall[k];
        }
        P._fall = wrappedFall;
        ok.fall = true;
      } else if (P && P._fall && P._fall.__showcase){
        ok.fall = true;
      }
    }catch(e){ note('fall-hook error: ' + (e && e.message)); }
    try{
      if (typeof window._v77StartSubmission === 'function' &&
          !window._v77StartSubmission.__showcase){
        origSub = window._v77StartSubmission;
        var wrappedSub = function(attacker, victim, type){
          // Snapshot the victim's hp BEFORE the hold runs: the poll
          // decides tapout vs escape off the delta (see poll()).
          try{
            if (active && victim){
              subWatch = { attacker: attacker, victim: victim,
                           hp0: (victim.hp == null ? 0 : victim.hp),
                           type: type, t0: Date.now() };
            }
          }catch(e){}
          return origSub.apply(this, arguments);
        };
        wrappedSub.__showcase = true;
        window._v77StartSubmission = wrappedSub;
        ok.sub = true;
      } else if (window._v77StartSubmission && window._v77StartSubmission.__showcase){
        ok.sub = true;
      }
    }catch(e){ note('sub-hook error: ' + (e && e.message)); }
    hooksInstalled = ok.fall || ok.sub;
    return ok;
  }
  function removeFinishHooks(){
    try{
      var P = window.BANNON_PINS;
      if (P && origFall && P._fall && P._fall.__showcase) P._fall = origFall;
    }catch(e){}
    try{
      if (origSub && window._v77StartSubmission && window._v77StartSubmission.__showcase){
        window._v77StartSubmission = origSub;
      }
    }catch(e){}
    origFall = null; origSub = null; hooksInstalled = false;
  }

  // ---- the finish: ONE path for pins and submissions ------------------
  function declareFinish(winner, loser, method){
    if (!active || finished) return false;
    if (!winner || !loser) return false;
    var g = gs();
    if (g !== 'fight' && g !== 'pause') return false;
    finished = true;
    finishInfo = { method: method, winner: fnameOf(winner), loser: fnameOf(loser), at: Date.now() };
    note('finish: ' + finishInfo.winner + ' def. ' + finishInfo.loser + ' by ' + method);
    // The win is a FALL, not a KO: clear the KO flag so the MATCHRULES
    // intercept (koWin:false) doesn't misread this declare as a refused
    // KO, and lift the loser to hp 1 so endRound reads 'X TAKES IT'
    // instead of 'X — K.O.'. The fall is the finish; the meter is not.
    try{ loser._koTriggered = false; }catch(e){}
    try{ if (loser.hp != null && loser.hp <= 0) loser.hp = 1; }catch(e){}
    crowdPop(1);
    try{
      var C = window.BANNON_CROWD_2K;
      if (C && typeof C.cheer === 'function') C.cheer();
    }catch(e){}
    var beat = (method === 'PIN') ? PIN_BEAT_MS : SUB_BEAT_MS;
    setTimeout(function(){
      try{
        if (typeof window.declareWinner === 'function'){
          window.declareWinner(winner, loser);
        } else if (typeof window.endRound === 'function'){
          window.endRound(winner);
        } else {
          note('finish FAILED: no declareWinner/endRound');
          return;
        }
      }catch(e){ note('declare error: ' + (e && e.message)); return; }
      // Log-only record: the visible result stays the engine's own
      // 'X TAKES IT' -> 'X WINS' two-beat. No third on-screen call.
      try{
        if (window.BANNON_PRESENT && window.BANNON_PRESENT.log){
          window.BANNON_PRESENT.log(finishInfo.winner + ' WINS BY ' + method,
            finishInfo.loser, { kind: 'result' });
        }
      }catch(e){}
      try{ if (typeof window.addEvent === 'function')
        window.addEvent(finishInfo.winner + ' def. ' + finishInfo.loser + ' by ' +
          (method === 'PIN' ? 'pinfall' : 'submission') + ' (showcase).', 'match'); }catch(e){}
      try{
        window.dispatchEvent(new CustomEvent('bannon:showcase-result',
          { detail: { method: method, winner: finishInfo.winner,
                      loser: finishInfo.loser, at: finishInfo.at } }));
      }catch(e){}
    }, beat);
    return true;
  }

  // ---- finish poll: tapout detection + match-end teardown -------------
  function poll(){
    if (!active) return;
    var g = gs();
    // The match ended by another path (or the player left): stand down.
    if (g === 'roundend' || g === 'winner'){
      if (!finished) note('match ended without a showcase finish (gs=' + g + ')');
      teardown('match-over');
      return;
    }
    if (g !== 'fight' && g !== 'pause'){
      teardown('left-match');
      return;
    }
    // Tapout detection. The submission tick's ONLY hp-reducing outcome
    // is the tapout resolution (hp - 120, or hp = 0 in a SUBMISSION-type
    // match). Escape, rope break and powered-out leave hp untouched, and
    // nothing else can hurt a man mid-hold in a 1v1 with no interference
    // — so a hold that ends with hp down >= 50 IS a tapout. The legacy
    // 'PIN' path through _v77StartSubmission (hp - 180 on resolution)
    // resolves the same way and is reported as a PIN.
    if (subWatch){
      var meter = null;
      try{ meter = document.getElementById('subMeter'); }catch(e){}
      var meterLive = !!(meter && meter._subActive);
      var age = Date.now() - (subWatch.t0 || 0);
      if (!meterLive){
        var v = subWatch.victim, hpNow = (v && v.hp != null) ? v.hp : subWatch.hp0;
        var dropped = subWatch.hp0 - hpNow;
        var type = subWatch.type;
        var a = subWatch.attacker;
        subWatch = null;
        // 'pause' counts: the hold's own tick keeps running while
        // paused, so a resolution landing in that window is still a
        // real tapout — declareFinish accepts both states.
        if (dropped >= 50 && v && (g === 'fight' || g === 'pause')){
          declareFinish(a, v, (type === 'PIN') ? 'PIN' : 'SUBMISSION');
        }
      } else if (age > SUB_WATCH_MAX_MS){
        subWatch = null; // stale — never let a dead watch declare later
      }
    }
  }
  function startPoll(){
    stopPoll();
    pollTimer = setInterval(function(){ try{ poll(); }catch(e){} }, POLL_MS);
  }
  function stopPoll(){
    if (pollTimer){ try{ clearInterval(pollTimer); }catch(e){} pollTimer = null; }
  }
  // ---- teardown: stand the brick down, restore what it borrowed -------
  function teardown(reason){
    stopPoll();
    subWatch = null;
    active = false;
    try{
      if (savedRunIn != null && window.BANNON_BROADCAST &&
          typeof window.BANNON_BROADCAST.runInChance === 'function'){
        window.BANNON_BROADCAST.runInChance(savedRunIn);
      }
    }catch(e){}
    savedRunIn = null;
    try{
      if (savedRules && window.MATCH_RULES){
        window.MATCH_RULES.time = savedRules.time;
        window.MATCH_RULES.rounds = savedRules.rounds;
        window.MATCH_RULES.koWin = savedRules.koWin;
      }
    }catch(e){}
    savedRules = null;
    note('teardown: ' + (reason || 'done'));
  }
  // ---- play: book + start TOXIN vs LOCOMOTIVE -------------------------
  function play(opts){
    opts = opts || {};
    if (!enabled) return { ok: false, reason: 'disabled' };
    if (active) return { ok: false, reason: 'already-active' };
    var g = gs();
    if (g === 'fight' || g === 'pause'){
      return { ok: false, reason: 'match-running',
               detail: 'leave the current match first (gs=' + g + ')' };
    }
    if (typeof window.startFight !== 'function'){
      return { ok: false, reason: 'engine-not-ready',
               detail: 'startFight is not defined yet — the engine is still loading' };
    }
    // 1. PREFLIGHT — both men need a real model row. Fail closed.
    var pf = preflight();
    if (!pf.ok && !opts.allowProcedural){
      var missing = [];
      if (!pf.p1.row) missing.push(P1_KEY);
      if (!pf.p2.row) missing.push(P2_KEY);
      var msg = 'SHOWCASE NOT READY — no real model for ' + missing.join(' + ') +
        ' (perfection PRs not merged yet)';
      note(msg);
      try{ if (typeof window.announce === 'function') announce(msg, 'TOXIN vs LOCOMOTIVE'); }catch(e){}
      try{ if (typeof console !== 'undefined') console.error('[BANNON_SHOWCASE_MATCH] ' + msg); }catch(e){}
      return { ok: false, reason: 'no-model', detail: missing, preflight: pf };
    }
    // 2. THE ROOM — arena, 2K ring, 2K crowd, broadcast camera, no run-ins.
    var arena = opts.arena || DEFAULT_ARENA;
    var room = applyArena(arena, opts.crowdMode || null);
    // 3. MOVESETS — 2K26 source when the registry has one, else engine
    // default. Picked ONCE, never mid-match.
    var movesets = resolveMovesets();
    // 4. RULES — one fall, no time limit, KO off (falls/subs finish, not
    // the meter). Snapshot the player's rules and restore on teardown.
    try{
      var MR = window.MATCH_RULES || (window.MATCH_RULES = {});
      savedRules = { time: MR.time, rounds: MR.rounds, koWin: MR.koWin };
      MR.time = 'INF'; MR.rounds = 'SINGLE'; MR.koWin = false;
    }catch(e){}
    // 5. FINISH HOOKS — the pin/sub declare the engine is missing.
    var hooks = installFinishHooks();
    // 6. BOOK IT — canon keys only. P1 is the player's man (Toxin);
    // demo:true makes it AI vs AI for the video capture.
    var demo = !!opts.demo;
    try{
      window.MATCH_SETUP = {
        p1Name: P1_KEY, p2Name: P2_KEY,
        p1Alt: opts.p1Alt || null, p2Alt: opts.p2Alt || null,
        p1Control: demo ? 'AI' : 'YOU',
        p2Control: demo ? 'AI' : 'CPU',
        matchType: 'ONE_ON_ONE',
        venue: arena
      };
    }catch(e){}
    finished = false; finishInfo = null; bellAt = null; subWatch = null;
    active = true;
    startPoll();
    try{
      window.startFight();
    }catch(e){
      teardown('startFight-error');
      return { ok: false, reason: 'startFight-error', detail: String(e && e.message) };
    }
    // 7. P2 ENTRANCE (opt-in, default off — integration check #1 is
    // whether the walkout already covers P2; firing a second entrance
    // on top of it would double the pyro/tron).
    if (opts.playP2Entrance){
      setTimeout(function(){
        try{
          var fs = fighters_();
          if (active && fs[1] && window.BANNON_ENTRANCE &&
              typeof window.BANNON_ENTRANCE.play === 'function'){
            window.BANNON_ENTRANCE.play(fs[1]);
          }
        }catch(e){}
      }, 1200);
    }
    note('showcase started: TOXIN vs LOCOMOTIVE @ ' + arena + (demo ? ' (AI vs AI)' : ''));
    return { ok: true, arena: arena, demo: demo, room: room,
             movesets: movesets, hooks: hooks, preflight: pf };
  }
  // ---- presentation listeners (additive only — no new on-screen text) -
  // Finisher / signature / near-fall pops ride the existing crowd hook.
  // BANNON_PRESENT already shows the lower-third; this only moves the crowd.
  try{
    window.addEventListener('bannon:announce', function(ev){
      if (!active || !enabled) return;
      try{
        var d = (ev && ev.detail) || {};
        if (d.kind === 'finisher' || d.kind === 'signature'){ crowdPop(0.9); return; }
        if (typeof d.text === 'string' && /^referee: TWO/i.test(d.text)){ crowdPop(0.9); }
      }catch(e){}
    });
  }catch(e){}
  try{
    window.addEventListener('bannon:bell', function(){
      if (!active) return;
      bellAt = Date.now();
      note('bell');
    });
  }catch(e){}
  // ---- menu button (menu only — never over the play area) -------------
  function addMenuButton(){
    if (menuBtn && menuBtn.isConnected) return true;
    try{
      var menu = document.getElementById('mainMenu');
      if (!menu) return false;
      var inner = menu.querySelector('.menu-inner') || menu;
      var b = document.createElement('button');
      b.id = 'showcaseMatchBtn';
      b.textContent = 'SHOWCASE · TOXIN vs LOCOMOTIVE';
      b.title = 'The showcase match — one fall, 2K26 ring + crowd';
      b.style.cssText = 'display:block;margin:12px auto 0 auto;padding:12px 18px;' +
        'background:#0d1a0d;border:1px solid #66ff00;color:#c8ffb0;' +
        'font:bold 13px ui-monospace,Menlo,monospace;letter-spacing:2px;' +
        'border-radius:8px;cursor:pointer;';
      b.addEventListener('click', function(){
        var r = play();
        if (!r.ok && typeof window.announce === 'function'){
          try{ announce('SHOWCASE NOT READY', r.reason); }catch(e){}
        }
      });
      inner.appendChild(b);
      menuBtn = b;
      return true;
    }catch(e){ return false; }
  }
  function removeMenuButton(){
    try{ if (menuBtn && menuBtn.parentNode) menuBtn.parentNode.removeChild(menuBtn); }catch(e){}
    menuBtn = null;
  }
  function armMenu(){
    if (document.readyState === 'loading'){
      document.addEventListener('DOMContentLoaded', function(){ try{ addMenuButton(); }catch(e){} });
    } else {
      addMenuButton();
    }
    // The menu DOM may be built late — one bounded retry.
    setTimeout(function(){ try{ if (enabled) addMenuButton(); }catch(e){} }, 3000);
  }
  // ---- autostart (?showcase=toxin-locomotive[&demo=1]) ----------------
  // Hands-free path for the video capture lane. Opt-in by exact query
  // param only — opening the game normally never auto-starts a match.
  function maybeAutostart(){
    var q = '';
    try{ q = String(window.location && window.location.search || ''); }catch(e){}
    if (q.indexOf('showcase=toxin-locomotive') < 0) return;
    var demo = q.indexOf('demo=1') >= 0;
    var tries = 0;
    (function tick(){
      tries++;
      if (!enabled) return;
      if (typeof window.startFight === 'function' && gs() !== 'fight'){
        var r = play({ demo: demo });
        note('autostart: ' + (r.ok ? 'started' : 'blocked: ' + r.reason));
        return;
      }
      if (tries < 120) setTimeout(tick, 500); // up to 60 s for a slow boot
      else note('autostart: engine never became ready');
    })();
  }
  // ---- public API -------------------------------------------------------
  function status(){
    return {
      version: VERSION, enabled: enabled, active: active,
      finished: finished, finish: finishInfo,
      fighters: { p1: P1_KEY, p2: P2_KEY },
      gameState: gs(), bellAt: bellAt,
      hooksInstalled: hooksInstalled,
      preflight: (function(){ try{ return preflight(); }catch(e){ return null; } })(),
      log: log.slice(-10)
    };
  }
  function setEnabled(v){
    enabled = !!v;
    if (!enabled){
      teardown('disabled');
      removeFinishHooks();
      removeMenuButton();
    } else {
      addMenuButton();
    }
    return enabled;
  }

  window.BANNON_SHOWCASE_MATCH = {
    version: VERSION,
    P1: P1_KEY, P2: P2_KEY,
    play: play,
    stop: function(){ teardown('stopped'); return status(); },
    setEnabled: setEnabled,
    status: status,
    preflight: preflight
  };

  try{ armMenu(); }catch(e){}
  try{ maybeAutostart(); }catch(e){}
  try{
    if (window.MANIFESTO) window.MANIFESTO.register({
      key: 'match.showcase-toxin-locomotive', kind: 'gameplay',
      summary: 'showcase match: TOXIN vs LOCOMOTIVE, one fall, 2K26 ring/crowd, pin + submission finishes that actually declare (the engine pin/sub paths never call declareWinner)',
      call: 'window.BANNON_SHOWCASE_MATCH' });
  }catch(e){}
  try{ console.log('%c[BANNON_SHOWCASE_MATCH] live (UNTESTED design build) — TOXIN vs LOCOMOTIVE via BANNON_SHOWCASE_MATCH.play() or the main-menu button','color:#66ff00'); }catch(e){}
})();
// === BANNON_WH_COLLISION — BEGIN ===
// Shared character-contact core — baked SDF volumes, PhAT-style analytic colliders, PBD friction, self-collision, articulator coupling.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/collision.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_COLLISION_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_COLLISION){ try{ console.warn('[BANNON_WH_COLLISION] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_COLLISION_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_COLLISION = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — Collision Core (browser / Three.js runtime)

   WHY THIS EXISTS (owner order 2026-11-09): "collision between
   their own bodies... do it the industry standard where they're
   not phasing — when their hair touches their shoulders it sits
   on their shoulders and gets pushed around... doesn't phase
   through their skin — for all the models, starting with Megami,
   but universally across all of them."

   WHAT THE INDUSTRY STANDARD IS (researched 2026-11-09, see
   docs/handoffs/COLLISION-SYSTEM-2026-11-09.md for sources):
   Real-time character contact in production engines is a stack,
   not one trick:
     1. ANALYTIC COLLIDERS fitted to the skeleton — Unreal's
        Physics Asset (PhAT) capsules/spheres per bone and Unity
        Cloth / Magica Cloth 2's sphere+capsule collider sets are
        the runtime contact surface for hair and cloth.
     2. BAKED SIGNED DISTANCE FIELDS — AMD TressFX ships an SDF
        collision mesh (.tfxmesh) per character; Unreal distance
        fields do the same job. The SDF is the high-fidelity
        contact + measurement layer where capsules are too coarse.
     3. XPBD / PBD projection solvers — Macklin et al. 2016 +
        Small Steps (Macklin et al. 2019): positions are PROJECTED
        out of penetration every substep; contact is inelastic
        with friction, so things REST on surfaces instead of
        bouncing or sinking. Our solver already exists
        (game/js/fx/cloth.js, ported from jspdown/cloth, MIT) and
        the spring-bone hair driver (game/js/hair-spring.js);
        this module is the shared collision layer both consume.
     4. SELF-COLLISION by spatial hashing (Müller et al. PBD
        particle collision; Magica Cloth 2 does PointTriangle +
        EdgeEdge — the particle form here is the real-time
        budget version, labelled as such).
     5. FACIAL CONTACT by CONTACT-DRIVEN COUPLING — film/game
        face pipelines (lip-collision de-intersection passes;
        JALI's separation of jaw vs lip drives) resolve tongue /
        lip / teeth contact by DRIVING the jaw and lips from the
        measured penetration, then deflecting the tongue — never
        by letting solids interpenetrate. solveArticulator-
        Coupling() below is that solver, head-agnostic.

   This module is three-free (plain arrays / typed arrays, like
   fx/cloth.js) so it is unit-testable in Node:
   game/js/collision.test.mjs. Three-side adapters live in the
   consumers (hair-spring.js, cloth-hair.js).

   PER-CHARACTER DATA (baked offline, per model — the core is
   shared, the data is not): tools/collision/bake-collision.mjs
   produces, under customization/collision/<character>/:
     - <character>-collision.json — capsule/sphere set fitted
       from the skinned bind pose (bone names + radii + margins)
     - <character>-body.sdf.bin — Int16-quantized SDF grid of the
       bind-pose body (head/torso contact region), baked with the
       game's vendored three-mesh-bvh (MIT) closest-point queries.
   ============================================================ */

/* ---------- small vector helpers (flat xyz arrays) ---------- */
function segClosest(px, py, pz, ax, ay, az, bx, by, bz, out) {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (len2 > 1e-12) {
    t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / len2;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
  }
  out[0] = ax + abx * t; out[1] = ay + aby * t; out[2] = az + abz * t;
  return t;
}

/* ============================================================
   BodySDF — baked signed-distance volume.

   Grid: regular lattice, `origin` = world position of voxel
   (0,0,0)'s CENTRE in the bake frame, `voxel` = spacing (m),
   dims [nx, ny, nz]. Data is Int16 quantized: metres = raw *
   quant. Sign: negative INSIDE the body, positive outside
   (three-mesh-bvh closest-point + closest-face-normal sign,
   validated at bake time; see bake-collision.mjs).
   Sampling is trilinear; the gradient is the trilinear
   gradient's finite-difference form (central differences of
   the sampled field), normalized by the caller as needed.
   Points outside the grid return the distance to the grid box
   plus the clamped sample — the standard "SDF falls off to
   Euclidean outside" approximation, so far points still get a
   sane outward direction from the gradient.
   ============================================================ */
class BodySDF {
  constructor(meta, data) {
    this.origin = meta.origin;         // [x,y,z]
    this.voxel = meta.voxel;           // metres
    this.dims = meta.dims;             // [nx,ny,nz]
    this.quant = meta.quant || 1;      // metres per Int16 unit (1 for float data)
    this.data = data;                  // Int16Array or Float32Array, x-fastest
    const [nx, ny, nz] = this.dims;
    this.maxX = this.origin[0] + (nx - 1) * this.voxel;
    this.maxY = this.origin[1] + (ny - 1) * this.voxel;
    this.maxZ = this.origin[2] + (nz - 1) * this.voxel;
  }

  _at(ix, iy, iz) {
    const [nx, ny] = this.dims;
    return this.data[ix + nx * (iy + ny * iz)] * this.quant;
  }

  /** Signed distance (metres) at a point in the bake frame. */
  sample(x, y, z) {
    const [nx, ny, nz] = this.dims;
    const v = this.voxel;
    // clamp into the lattice for the field value
    let gx = (x - this.origin[0]) / v, gy = (y - this.origin[1]) / v, gz = (z - this.origin[2]) / v;
    const cx = Math.min(Math.max(gx, 0), nx - 1), cy = Math.min(Math.max(gy, 0), ny - 1), cz = Math.min(Math.max(gz, 0), nz - 1);
    const x0 = Math.floor(cx), y0 = Math.floor(cy), z0 = Math.floor(cz);
    const x1 = Math.min(x0 + 1, nx - 1), y1 = Math.min(y0 + 1, ny - 1), z1 = Math.min(z0 + 1, nz - 1);
    const fx = cx - x0, fy = cy - y0, fz = cz - z0;
    const c000 = this._at(x0, y0, z0), c100 = this._at(x1, y0, z0);
    const c010 = this._at(x0, y1, z0), c110 = this._at(x1, y1, z0);
    const c001 = this._at(x0, y0, z1), c101 = this._at(x1, y0, z1);
    const c011 = this._at(x0, y1, z1), c111 = this._at(x1, y1, z1);
    const x00 = c000 + (c100 - c000) * fx, x10 = c010 + (c110 - c010) * fx;
    const x01 = c001 + (c101 - c001) * fx, x11 = c011 + (c111 - c011) * fx;
    const y0v = x00 + (x10 - x00) * fy, y1v = x01 + (x11 - x01) * fy;
    let d = y0v + (y1v - y0v) * fz;
    // outside the lattice: add the Euclidean distance to the box
    if (gx < 0 || gy < 0 || gz < 0 || gx > nx - 1 || gy > ny - 1 || gz > nz - 1) {
      const dx = Math.max(this.origin[0] - x, 0, x - this.maxX);
      const dy = Math.max(this.origin[1] - y, 0, y - this.maxY);
      const dz = Math.max(this.origin[2] - z, 0, z - this.maxZ);
      d += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return d;
  }

  /** Gradient (unnormalized) at a point; writes into out[3]. */
  gradient(x, y, z, out) {
    const h = this.voxel;
    out[0] = this.sample(x + h, y, z) - this.sample(x - h, y, z);
    out[1] = this.sample(x, y + h, z) - this.sample(x, y - h, z);
    out[2] = this.sample(x, y, z + h) - this.sample(x, y, z - h);
    return out;
  }
  /** Project a point out of the volume: if sample(p) < margin,
      move p along the gradient to the margin iso-surface.
      p is a mutable [x,y,z]. Returns penetration depth resolved
      (0 when no contact). maxIter guards degenerate gradients. */
  project(p, margin = 0, maxIter = 3) {
    let resolved = 0;
    const g = [0, 0, 0];
    for (let i = 0; i < maxIter; i++) {
      const d = this.sample(p[0], p[1], p[2]);
      const pen = margin - d;
      if (pen <= 0) break;
      this.gradient(p[0], p[1], p[2], g);
      const gl = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]);
      if (gl < 1e-9) break;
      const s = pen / gl;
      p[0] += g[0] * s; p[1] += g[1] * s; p[2] += g[2] * s;
      resolved += pen;
    }
    return resolved;
  }

  /** Serialize the header (data ships as a separate .bin). */
  static headerFromJSON(json) {
    return {
      origin: json.origin, voxel: json.voxel, dims: json.dims,
      quant: json.quant, format: json.format || 'int16',
    };
  }
}
/* ============================================================
   Analytic colliders — the PhAT-style layer.
   A collider set is fitted ONCE per character (bake) as bone-
   relative data, then posed per frame by the consumer:
     { type:'sphere',  bone, offset:[x,y,z] (bone-local), radius, margin, friction }
     { type:'capsule', boneA, boneB, radius, margin, friction }
   The posed forms used by the solver are plain world-space
   values: sphere {c:[x,y,z], r}, capsule {a:[x,y,z], b:[x,y,z], r}
   with r = radius + margin (margin = the simulated thing's own
   radius, e.g. hair strand/clump thickness).
   ============================================================ */

/** Project point p out of a posed sphere. Returns depth or 0.
    On contact, `normal` (if given) receives the unit normal. */
function collideSphere(p, c, r, normal) {
  const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= r * r) return 0;
  const d = Math.sqrt(d2);
  if (d < 1e-9) { // dead centre: push up arbitrarily
    p[1] = c[1] + r;
    if (normal) { normal[0] = 0; normal[1] = 1; normal[2] = 0; }
    return r;
  }
  const s = r / d;
  p[0] = c[0] + dx * s; p[1] = c[1] + dy * s; p[2] = c[2] + dz * s;
  if (normal) { normal[0] = dx / d; normal[1] = dy / d; normal[2] = dz / d; }
  return r - d;
}
/** Project point p out of a posed capsule (segment a-b, radius r). */
function collideCapsule(p, a, b, r, normal) {
  const q = [0, 0, 0];
  segClosest(p[0], p[1], p[2], a[0], a[1], a[2], b[0], b[1], b[2], q);
  return collideSphere(p, q, r, normal);
}
/** Friction for a verlet particle: given current pos p, previous
    pos prev, and a contact normal n, remove the into-surface
    velocity and scale the tangential velocity by (1 - mu).
    This is what makes hair REST and DRAG on a shoulder instead
    of skating off it (inelastic contact, Müller PBD friction).
    Mutates prev (velocity is implicit: v = p - prev). */
function applyContactFriction(p, prev, n, mu) {
  let vx = p[0] - prev[0], vy = p[1] - prev[1], vz = p[2] - prev[2];
  const vn = vx * n[0] + vy * n[1] + vz * n[2];
  // tangential component
  let tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2];
  const keep = 1 - Math.min(Math.max(mu, 0), 1);
  tx *= keep; ty *= keep; tz *= keep;
  // normal velocity: contact is inelastic — no bounce, no sink
  const nnx = vn > 0 ? vn * n[0] : 0, nny = vn > 0 ? vn * n[1] : 0, nnz = vn > 0 ? vn * n[2] : 0;
  vx = tx + nnx; vy = ty + nny; vz = tz + nnz;
  prev[0] = p[0] - vx; prev[1] = p[1] - vy; prev[2] = p[2] - vz;
}

/* ============================================================
   SelfCollider — spatial-hash particle self-collision.
   The real-time form of PBD self-collision (Müller et al.
   2007 §4.4; every production cloth since): particles within
   `minDist` of each other are pushed apart symmetrically,
   weighted by inverse mass. Topological neighbours (particles
   joined by a constraint) are excluded via `skipPairs`, the
   standard practice — their distance is the constraint's job.
   Deterministic: particles are visited in index order.
   NOTE (honest scope): this is PARTICLE self-collision. The
   film/Magica high end uses PointTriangle + EdgeEdge contacts;
   particle form is the real-time budget version and is what
   ships in games at 60 fps.
   ============================================================ */
class SelfCollider {
  constructor(minDist) {
    this.minDist = minDist;
    this.cell = minDist;
    this.map = new Map();
  }

  _key(ix, iy, iz) { return ix + ',' + iy + ',' + iz; }

  /** pos: Float32Array xyz; invMass: Float32Array.
      skipPairs: Set of "i_j" (i<j) or null. Mutates pos.
      Returns the number of pairs resolved. */
  collide(pos, invMass, skipPairs = null, iterations = 1) {
    const n = Math.floor(pos.length / 3);
    const cell = this.cell, md = this.minDist, md2 = md * md;
    let resolved = 0;
    for (let it = 0; it < iterations; it++) {
      this.map.clear();
      for (let i = 0; i < n; i++) {
        const ix = Math.floor(pos[i * 3] / cell), iy = Math.floor(pos[i * 3 + 1] / cell), iz = Math.floor(pos[i * 3 + 2] / cell);
        const k = this._key(ix, iy, iz);
        let arr = this.map.get(k);
        if (!arr) { arr = []; this.map.set(k, arr); }
        arr.push(i);
      }
      for (let i = 0; i < n; i++) {
        // NOTE: a pinned particle (invMass 0) still takes part in
        // pair tests as the LOWER index — its partner must receive
        // the full push. Skipping pinned i here would drop the pair.
        const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
        const cx = Math.floor(px / cell), cy = Math.floor(py / cell), cz = Math.floor(pz / cell);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) for (let oz = -1; oz <= 1; oz++) {
          const arr = this.map.get(this._key(cx + ox, cy + oy, cz + oz));
          if (!arr) continue;
          for (let a = 0; a < arr.length; a++) {
            const j = arr[a];
            if (j <= i) continue;
            if (skipPairs && skipPairs.has(i + '_' + j)) continue;
            const wj = invMass[j];
            const dx = pos[j * 3] - pos[i * 3], dy = pos[j * 3 + 1] - pos[i * 3 + 1], dz = pos[j * 3 + 2] - pos[i * 3 + 2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= md2 || d2 < 1e-12) continue;
            const d = Math.sqrt(d2);
            const wi = invMass[i], wsum = wi + wj;
            if (wsum <= 0) continue;
            const push = (md - d) / d;
            const si = push * (wi / wsum), sj = push * (wj / wsum);
            pos[i * 3] -= dx * si; pos[i * 3 + 1] -= dy * si; pos[i * 3 + 2] -= dz * si;
            pos[j * 3] += dx * sj; pos[j * 3 + 1] += dy * sj; pos[j * 3 + 2] += dz * sj;
            resolved++;
          }
        }
      }
    }
    return resolved;
  }
}
/* ============================================================
   Articulator coupling — tongue / lips / teeth / jaw (Phase C).

   The production pattern (film lip-collision de-intersection
   passes; JALI's independent jaw vs lip drive spaces): the
   mouth's solids (teeth, gums, lips) form a signed-distance
   volume IN HEAD SPACE that DEFORMS with the drives — jaw angle
   drops the lower assembly, lip drives part the lips. Given a
   set of tongue sample points (head space) that an animation
   wants to place:
     1. measure penetration against the volume at current drives
     2. convert the worst regional penetration into drive
        changes (jaw opens, lips part) — the BODY makes room
     3. deflect the tongue points out along the SDF gradient —
        the TONGUE yields where the drives cannot
   iterated to a fixed point. Nothing interpenetrates at the
   end: either the mouth made room, or the tongue moved.

   Head-agnostic by design: the caller supplies
     sample(x,y,z,drives) -> signed distance (neg = inside solid)
     gradient(x,y,z,drives,out)
     classify(x,y,z) -> 'lower' | 'upper' | 'other'
        (which assembly a contact belongs to — from the bake's
        region segmentation; lower = jaw-driven, upper = lip)
   drives = { jaw: radians, lipLower: metres, lipUpper: metres }
   with limits passed in opts. Returns final drives + stats.
   ============================================================ */
function solveArticulatorCoupling(points, oracle, drives, opts = {}) {
  const margin = opts.margin ?? 0.0015;
  const iterations = opts.iterations ?? 4;
  const jawMax = opts.jawMax ?? 0.55;          // rad (~31°)
  const jawLever = opts.jawLever ?? 0.085;     // m: jaw rotation -> incisor drop per rad
  const lipLowerMax = opts.lipLowerMax ?? 0.02;
  const lipUpperMax = opts.lipUpperMax ?? 0.015;
  const d = { jaw: drives.jaw || 0, lipLower: drives.lipLower || 0, lipUpper: drives.lipUpper || 0 };
  const n = Math.floor(points.length / 3);
  const g = [0, 0, 0];
  const stats = { initialPen: 0, residualPen: 0, contacts: 0 };

  const worstInRegion = (region) => {
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const x = points[i * 3], y = points[i * 3 + 1], z = points[i * 3 + 2];
      if (oracle.classify(x, y, z) !== region) continue;
      const pen = margin - oracle.sample(x, y, z, d);
      if (pen > worst) worst = pen;
    }
    return worst;
  };
  // initial measure
  for (let i = 0; i < n; i++) {
    const pen = margin - oracle.sample(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], d);
    if (pen > stats.initialPen) stats.initialPen = pen;
    if (pen > 0) stats.contacts++;
  }

  for (let it = 0; it < iterations; it++) {
    // 1) drives make room: lower contacts open the jaw first,
    //    then part the lower lip; upper contacts part the upper lip.
    const penLower = worstInRegion('lower');
    if (penLower > 0) {
      const jawRoom = Math.max(0, (jawMax - d.jaw)) * jawLever;
      const useJaw = Math.min(penLower, jawRoom);
      d.jaw += useJaw / jawLever;
      const rest = penLower - useJaw;
      if (rest > 0) d.lipLower = Math.min(lipLowerMax, d.lipLower + rest);
    }
    const penUpper = worstInRegion('upper');
    if (penUpper > 0) d.lipUpper = Math.min(lipUpperMax, d.lipUpper + penUpper);
    // 2) the tongue yields: project every penetrating point out
    for (let i = 0; i < n; i++) {
      const p = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
      for (let k = 0; k < 3; k++) {
        const pen = margin - oracle.sample(p[0], p[1], p[2], d);
        if (pen <= 0) break;
        oracle.gradient(p[0], p[1], p[2], d, g);
        const gl = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]);
        if (gl < 1e-9) break;
        const s = pen / gl;
        p[0] += g[0] * s; p[1] += g[1] * s; p[2] += g[2] * s;
      }
      points[i * 3] = p[0]; points[i * 3 + 1] = p[1]; points[i * 3 + 2] = p[2];
    }
  }

  for (let i = 0; i < n; i++) {
    const pen = margin - oracle.sample(points[i * 3], points[i * 3 + 1], points[i * 3 + 2], d);
    if (pen > stats.residualPen) stats.residualPen = pen;
  }
  return { drives: d, stats };
}

/* --- BANNON BINDING --- */
// Shared character-contact core — baked SDF volumes, PhAT-style analytic colliders, PBD friction, self-collision, articulator coupling.
var _stats = { installedAt: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    exports: ['BodySDF', 'collideSphere', 'collideCapsule', 'applyContactFriction', 'SelfCollider', 'solveArticulatorCoupling'] };
}

/* selfTest — the WH collision suite (game/js/collision.test.mjs, 11 checks)
   adapted to the brick's {pass, fail, total, results} shape. Pure math, no
   THREE, no DOM: runs in node and in the browser identically. */
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function bakeSphereSDF(){
    var dims = [24, 24, 24], voxel = 0.02, origin = [-0.23, -0.23, -0.23];
    var data = new Int16Array(dims[0] * dims[1] * dims[2]);
    var quant = 0.0005, R = 0.15, i = 0;
    for (var z = 0; z < dims[2]; z++) for (var y = 0; y < dims[1]; y++) for (var x = 0; x < dims[0]; x++) {
      var px = origin[0] + x * voxel, py = origin[1] + y * voxel, pz = origin[2] + z * voxel;
      var d = Math.sqrt(px * px + py * py + pz * pz) - R;
      data[i++] = Math.round(d / quant);
    }
    return new BodySDF({ origin: origin, voxel: voxel, dims: dims, quant: quant }, data);
  }
  function boxSDF(x, y, z, cx, cy, cz, hx, hy, hz){
    var dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy, dz = Math.abs(z - cz) - hz;
    var ax = Math.max(dx, 0), ay = Math.max(dy, 0), az = Math.max(dz, 0);
    var outside = Math.sqrt(ax * ax + ay * ay + az * az);
    var inside = Math.min(Math.max(dx, Math.max(dy, dz)), 0);
    return outside + inside;
  }
  function makeMouthOracle(){
    var solids = function(drives){
      var drop = drives.jaw * 0.085 + drives.lipLower;
      return [
        { c: [0, 0.009, 0.010], h: [0.020, 0.005, 0.020], region: 'upper' },
        { c: [0, -0.009 - drives.jaw * 0.085, 0.010], h: [0.020, 0.005, 0.020], region: 'lower' },
        { c: [0, 0.003 + drives.lipUpper, 0.032], h: [0.022, 0.005, 0.004], region: 'upper' },
        { c: [0, -0.003 - drop, 0.032], h: [0.022, 0.005, 0.004], region: 'lower' }
      ];
    };
    return {
      sample: function(x, y, z, drives){
        var d = Infinity, s = solids(drives);
        for (var i = 0; i < s.length; i++) d = Math.min(d, boxSDF(x, y, z, s[i].c[0], s[i].c[1], s[i].c[2], s[i].h[0], s[i].h[1], s[i].h[2]));
        return d;
      },
      gradient: function(x, y, z, drives, out){
        var h = 0.0005;
        out[0] = this.sample(x + h, y, z, drives) - this.sample(x - h, y, z, drives);
        out[1] = this.sample(x, y + h, z, drives) - this.sample(x, y - h, z, drives);
        out[2] = this.sample(x, y, z + h, drives) - this.sample(x, y, z - h, drives);
      },
      classify: function(x, y, z){
        var best = Infinity, region = 'other', s = solids({ jaw: 0, lipLower: 0, lipUpper: 0 });
        for (var i = 0; i < s.length; i++) {
          var d = boxSDF(x, y, z, s[i].c[0], s[i].c[1], s[i].c[2], s[i].h[0], s[i].h[1], s[i].h[2]);
          if (d < best) { best = d; region = s[i].region; }
        }
        return best < 0.004 ? region : 'other';
      }
    };
  }
  try{
    var sdf = bakeSphereSDF();
    chk('BodySDF sample tracks analytic sphere', Math.abs(sdf.sample(0.2, 0, 0) - 0.05) < 0.004 && Math.abs(sdf.sample(0.1, 0, 0) + 0.05) < 0.004,
      's(0.2)=' + sdf.sample(0.2, 0, 0).toFixed(4) + ' s(0.1)=' + sdf.sample(0.1, 0, 0).toFixed(4));
    chk('BodySDF far-outside falloff grows', sdf.sample(2, 0, 0) > sdf.sample(0.5, 0, 0));
  }catch(e){ chk('BodySDF sample', false, String(e)); }
  try{
    var sdf2 = bakeSphereSDF();
    var p = [0.05, 0.02, 0.0];
    var resolved = sdf2.project(p, 0.004);
    var r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
    chk('BodySDF.project escapes the solid', resolved > 0.09 && r > 0.15, 'resolved=' + resolved.toFixed(3) + ' r=' + r.toFixed(3));
  }catch(e){ chk('BodySDF.project', false, String(e)); }
  try{
    var sdf3 = bakeSphereSDF();
    var p3 = [0.3, 0.1, 0.0];
    chk('BodySDF.project leaves outside points alone', sdf3.project(p3, 0.002) === 0 && p3[0] === 0.3 && p3[1] === 0.1);
  }catch(e){ chk('BodySDF.project outside', false, String(e)); }
  try{
    var p4 = [0.05, 0.5, 0.0], n4 = [0, 0, 0];
    var d4 = collideCapsule(p4, [0, 0, 0], [0, 1, 0], 0.1, n4);
    chk('collideCapsule pushes radially out', Math.abs(d4 - 0.05) < 1e-9 && Math.abs(p4[0] - 0.1) < 1e-9 && Math.abs(n4[0] - 1) < 1e-9);
  }catch(e){ chk('collideCapsule', false, String(e)); }
  try{
    var p5 = [0.0, 1.05, 0.0];
    var d5 = collideCapsule(p5, [0, 0, 0], [0, 1, 0], 0.1, null);
    chk('collideCapsule cap end measures to end sphere', Math.abs(d5 - 0.05) < 1e-9 && Math.abs(p5[1] - 1.1) < 1e-9);
  }catch(e){ chk('collideCapsule cap', false, String(e)); }
  try{
    var p6 = [1, 0, 0];
    chk('collideSphere outside is a no-op', collideSphere(p6, [0, 0, 0], 0.5, null) === 0 && p6[0] === 1);
  }catch(e){ chk('collideSphere', false, String(e)); }
  try{
    var pf = [0, 0, 0], prevf = [-0.01, 0.004, 0];
    applyContactFriction(pf, prevf, [0, 1, 0], 0.5);
    var vx = pf[0] - prevf[0], vy = pf[1] - prevf[1];
    chk('applyContactFriction damps tangential, kills sink', Math.abs(vx - 0.005) < 1e-9 && Math.abs(vy) < 1e-9, 'vx=' + vx.toFixed(4) + ' vy=' + vy.toFixed(4));
  }catch(e){ chk('applyContactFriction', false, String(e)); }
  try{
    var pos = new Float32Array([0, 0, 0, 0.004, 0, 0, 0.2, 0, 0]);
    var inv = new Float32Array([1, 1, 1]);
    var sc = new SelfCollider(0.01);
    var res = sc.collide(pos, inv, null, 2);
    chk('SelfCollider separates to minDist', res > 0 && Math.abs(pos[3] - pos[0]) >= 0.0099 && Math.abs(pos[6] - 0.2) < 1e-6);
  }catch(e){ chk('SelfCollider', false, String(e)); }
  try{
    var pos2 = new Float32Array([0, 0, 0, 0.004, 0, 0]);
    var inv2 = new Float32Array([0, 1]);
    var sc2 = new SelfCollider(0.01);
    sc2.collide(pos2, inv2, null, 1);
    var pinnedOk = pos2[0] === 0 && Math.abs(pos2[3] - 0.01) < 1e-5;
    var pos3 = new Float32Array([0, 0, 0, 0.004, 0, 0]);
    sc2.collide(pos3, new Float32Array([1, 1]), new Set(['0_1']), 1);
    chk('SelfCollider pins + skipPairs', pinnedOk && Math.abs(pos3[3] - 0.004) < 1e-6);
  }catch(e){ chk('SelfCollider pins', false, String(e)); }
  try{
    var oracle = makeMouthOracle();
    var pts = [];
    for (var i = 0; i <= 10; i++) pts.push(0, 0.0015, -0.005 + i * 0.006);
    for (var j = 0; j <= 10; j++) pts.push(0, -0.0015, -0.005 + j * 0.006);
    var out = solveArticulatorCoupling(new Float32Array(pts), oracle, { jaw: 0, lipLower: 0, lipUpper: 0 }, { margin: 0.0015 });
    chk('articulator coupling ends penetration-free',
      out.stats.initialPen > 0.003 && (out.drives.jaw > 0.005 || out.drives.lipLower > 0.002) && out.stats.residualPen <= 0.0005,
      'initial=' + out.stats.initialPen.toFixed(4) + ' residual=' + out.stats.residualPen.toFixed(5) + ' jaw=' + out.drives.jaw.toFixed(3));
  }catch(e){ chk('articulator coupling', false, String(e)); }
  try{
    var oracle2 = makeMouthOracle();
    var out2 = solveArticulatorCoupling(new Float32Array([0, 0, -0.01, 0, -0.001, 0.0, 0, 0.001, -0.02]), oracle2, { jaw: 0.1, lipLower: 0, lipUpper: 0 }, { margin: 0.001 });
    chk('articulator coupling leaves a resting tongue alone', out2.stats.initialPen === 0 && out2.drives.jaw === 0.1 && out2.stats.residualPen === 0);
  }catch(e){ chk('articulator coupling rest', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}
var NS = {
  version: VERSION,
  enabled: _enabled,
  BodySDF: BodySDF,
  collideSphere: collideSphere,
  collideCapsule: collideCapsule,
  applyContactFriction: applyContactFriction,
  SelfCollider: SelfCollider,
  solveArticulatorCoupling: solveArticulatorCoupling,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_COLLISION = NS;

})();
// === BANNON_WH_COLLISION — END ===
// === BANNON_WH_CLOTH_XPBD — BEGIN ===
// XPBD cloth engine (CPU backend) — capes, skirts, sashes, hair chains; graph-colored Gauss-Seidel, fabric presets, particle budgets, distance LOD.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/fx/cloth.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_CLOTH_XPBD_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_CLOTH_XPBD){ try{ console.warn('[BANNON_WH_CLOTH_XPBD] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_CLOTH_XPBD_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_CLOTH_XPBD = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import { SelfCollider } from '../collision.js') --- */
/* Self-collision is optional: without the collision core the solver runs with
   self-collision forced off (flagged on the namespace + in selfTest). */
var _COLLISION_CORE = (W.BANNON_WH_COLLISION && W.BANNON_WH_COLLISION.SelfCollider) ? W.BANNON_WH_COLLISION : null;
var _SELF_COLLISION_OK = !!_COLLISION_CORE;
var SelfCollider = _COLLISION_CORE ? _COLLISION_CORE.SelfCollider : (function(){
  function NoopSelfCollider(){}
  NoopSelfCollider.prototype.collide = function(){ return 0; };
  return NoopSelfCollider;
})();
if (!_SELF_COLLISION_OK) _warn('[BANNON_WH_CLOTH_XPBD] BANNON_WH_COLLISION absent — cloth self-collision disabled.');

/* ============================================================
   WESTERN HEART — WHCloth (XPBD cloth engine, CPU backend)

   Algorithm + design ported from jspdown/cloth
   (MIT License, Copyright (c) 2023 Harold Ozouf,
   https://github.com/jspdown/cloth):
     • XPBD (Macklin, Müller, Chentanez 2016) distance constraints
       with compliance (controllable fabric stiffness)
     • "Small steps" sub-stepping (Macklin et al. 2019) for stability
     • Graph-colored parallel Gauss-Seidel constraint solving
     • Stretch constraints from mesh edges, bend constraints from
       adjacent-triangle pairs, particle mass from triangle areas

   Reference implementations consulted (see
   docs/research/CLOTH-EVALUATION-2026-10-23.md):
     • openxrlab/XRTailor (Apache 2.0) — real-time parameter guidance
     • vitalight/Velvet (MIT) — attach / long-range-attachment ideas

   Backend note: this module ships the CPU backend. The game renders
   with Three.js WebGL (Effekseer shares the WebGL context) and the
   target phones cannot be assumed WebGPU-capable, so cloth positions
   must live on the CPU to feed BufferGeometry attributes every frame
   anyway. Constraint color groups are preserved in the solve order, so
   a future WebGPU backend can dispatch one compute pass per color
   group using jspdown/cloth's WGSL shaders verbatim
   (src/physic/shaders/*.compute.wgsl); only the buffer plumbing would
   be new. Cape/hair/costume particle counts (hundreds to low
   thousands) run at 60fps on the CPU backend — see quality table.

   Conventions (matches game/js/fx/particles.js):
     • No top-level imports (no three.js, no DOM): safe to import in
       node for unit tests. All rendering work happens through the
       writePositions() adapter, which only needs a position attribute
       with setXYZ() (or a raw Float32Array).
     • Quality levels with device auto-detect + localStorage override
       ('wh-cloth-quality'), particle budgets, distance LOD sleep.

   Wiring: costume capes / skirts / sashes / hair attach through
   game/js/cloth-hair.js (autoAttachCloth), which builds on this
   engine. Mesh-based costume pieces use buildFromMesh() so intake
   costume geometry simulates directly instead of generated grids.

   Collision (2026-11-09, owner collision order): the shared
   collision core (game/js/collision.js) plugs in here —
   • SDF colliders: a collider entry { sdf, margin } where sdf is
     a BodySDF (baked per character by tools/collision/) projects
     particles out of the baked body volume along its gradient.
   • Self-collision: opts.selfCollision = min particle distance
     enables spatial-hash particle self-collision (collision.js
     SelfCollider), excluding constraint neighbours.

   ALL CHARACTERS ARE ADULTS (owner law) — cloth attaches to adult
   fighter costume meshes only.
   ============================================================ */

/* ---------- quality levels (mirrors fx/particles.js) ---------- */
const CLOTH_QUALITY = {
  low:    { substeps: 4,  maxParticles: 600,  label: 'low' },
  medium: { substeps: 8,  maxParticles: 1500, label: 'medium' },
  high:   { substeps: 12, maxParticles: 3000, label: 'high' },
};
const CLOTH_LOD_DIST = 14; // beyond this, systems sleep

/** Quality pick: stored override, else device heuristics (phone-safe). */
function detectClothQuality(env) {
  const e = env || {};
  try {
    const stored = e.localStorage && e.localStorage.getItem('wh-cloth-quality');
    if (stored && CLOTH_QUALITY[stored]) return stored;
    const ua = (e.navigator && e.navigator.userAgent) || '';
    const cores = (e.navigator && e.navigator.hardwareConcurrency) || 4;
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    if (mobile || cores <= 4) return 'low';
    return 'medium';
  } catch (err) { return 'medium'; }
}

/* ---------- fabric presets ----------
   stretchCompliance / bendCompliance follow jspdown/cloth's units:
   0 = rigid, larger = softer (XPBD alpha). bend is the adjacent-
   triangle hinge constraint; hair chains use bend to keep strands
   from kinking. damping is an explicit velocity damp per substep. */
const FABRICS = {
  silk:    { stretchCompliance: 0.0,  bendCompliance: 0.60, damping: 0.995, density: 0.10 },
  cotton:  { stretchCompliance: 0.0,  bendCompliance: 0.30, damping: 0.99,  density: 0.15 },
  denim:   { stretchCompliance: 0.0,  bendCompliance: 0.12, damping: 0.985, density: 0.30 },
  leather: { stretchCompliance: 0.0,  bendCompliance: 0.04, damping: 0.98,  density: 0.60 },
  cape:    { stretchCompliance: 0.0,  bendCompliance: 0.18, damping: 0.99,  density: 0.20 },
  hair:    { stretchCompliance: 0.0,  bendCompliance: 0.02, damping: 0.985, density: 0.05 },
};

/* ============================================================
   XPBDSolver — the engine.
   State: positions / velocities / estimated positions /
   inverse masses, all typed arrays, zero per-frame allocation.
   Constraints are reordered by greedy graph color at finalize()
   so each color group is particle-disjoint (parallel-safe on GPU,
   deterministic cache-friendly order on CPU).
   ============================================================ */
const MAX_COLORS = 64;

class XPBDSolver {
  constructor(maxParticles, opts = {}) {
    const n = Math.max(1, Math.floor(maxParticles));
    this.maxParticles = n;
    this.pos = new Float32Array(n * 3);      // current positions
    this.vel = new Float32Array(n * 3);      // velocities
    this.est = new Float32Array(n * 3);      // estimated positions (substep scratch)
    this.invMass = new Float32Array(n);      // 0 = pinned
    this.count = 0;
    // constraints (structure-of-arrays, reordered by color at finalize)
    this.cA = []; this.cB = [];             // particle index pairs (temp lists)
    this.cRest = []; this.cAlpha = [];
    this.ca = null; this.cb = null;          // Int32Array, color-ordered
    this.crest = null; this.calpha = null;   // Float32Array, color-ordered
    this.colorStarts = null; this.colorCounts = null;
    this.colorCount = 0;
    this.constraintCount = 0;
    this.gravity = opts.gravity !== undefined ? opts.gravity : -9.8;
    this.damping = opts.damping !== undefined ? opts.damping : 0.99;
    this.substeps = opts.substeps || 8;
    this.wind = { x: 0, y: 0, z: 0, t: 0 };
    this._finalized = false;
    this._push = new Float32Array(n * 3); // per-substep contact push vectors
    // self-collision (collision.js): min particle distance, 0 = off
    this.selfCollision = opts.selfCollision || 0;
    this._selfCollider = this.selfCollision > 0 ? new SelfCollider(this.selfCollision) : null;
    this._skipPairs = null; // built at finalize() from the constraint list
  }

  addParticle(x, y, z, invMass = 1) {
    if (this.count >= this.maxParticles) throw new Error('cloth: particle budget exceeded');
    const i = this.count++;
    this.pos[i*3] = x; this.pos[i*3+1] = y; this.pos[i*3+2] = z;
    this.invMass[i] = invMass;
    this._finalized = false;
    return i;
  }

  /** rest < 0 → measured from current positions. alpha = XPBD compliance. */
  addConstraint(a, b, alpha = 0, rest = -1) {
    if (rest < 0) {
      const dx = this.pos[b*3]-this.pos[a*3];
      const dy = this.pos[b*3+1]-this.pos[a*3+1];
      const dz = this.pos[b*3+2]-this.pos[a*3+2];
      rest = Math.sqrt(dx*dx + dy*dy + dz*dz);
    }
    this.cA.push(a); this.cB.push(b); this.cRest.push(rest); this.cAlpha.push(alpha);
    this._finalized = false;
    return this.cA.length - 1;
  }

  /** Pin a particle to a moving anchor (e.g. hair root on head bone). */
  pinTo(i, x, y, z) {
    const ix = i*3;
    this.pos[ix] = x; this.pos[ix+1] = y; this.pos[ix+2] = z;
    this.vel[ix] = 0; this.vel[ix+1] = 0; this.vel[ix+2] = 0;
  }

  /** Greedy graph coloring; reorders constraints so each color group
      shares no particle (jspdown/cloth constraints.ts color()). */
  finalize() {
    const m = this.cA.length;
    const A = new Int32Array(m), B = new Int32Array(m);
    const R = new Float32Array(m), Al = new Float32Array(m);
    for (let i = 0; i < m; i++) { A[i] = this.cA[i]; B[i] = this.cB[i]; R[i] = this.cRest[i]; Al[i] = this.cAlpha[i]; }
    const markedC = new Uint8Array(m);
    const markedP = new Uint8Array(this.count);
    const order = new Int32Array(m);
    const starts = [], counts = [];
    let remaining = m, colorCount = 0, oi = 0;
    while (remaining > 0) {
      if (colorCount >= MAX_COLORS) throw new Error('cloth: max colors reached');
      markedP.fill(0);
      const start = oi;
      for (let i = 0; i < m; i++) {
        if (markedC[i]) continue;
        const a = A[i], b = B[i];
        if (markedP[a] || markedP[b]) continue;
        order[oi++] = i;
        markedC[i] = 1; markedP[a] = 1; markedP[b] = 1;
        remaining--;
      }
      starts.push(start); counts.push(oi - start);
      colorCount++;
    }
    this.ca = new Int32Array(m); this.cb = new Int32Array(m);
    this.crest = new Float32Array(m); this.calpha = new Float32Array(m);
    for (let k = 0; k < m; k++) {
      const src = order[k];
      this.ca[k] = A[src]; this.cb[k] = B[src];
      this.crest[k] = R[src]; this.calpha[k] = Al[src];
    }
    this.colorStarts = starts; this.colorCounts = counts;
    this.colorCount = colorCount;
    this.constraintCount = m;
    if (this._selfCollider) {
      // constraint neighbours are excluded from self-collision:
      // their separation is the constraint's job, not contact's
      this._skipPairs = new Set();
      for (let k = 0; k < m; k++) {
        const a = Math.min(A[k], B[k]), b = Math.max(A[k], B[k]);
        this._skipPairs.add(a + '_' + b);
      }
    }
    this._finalized = true;
    return this;
  }

  _ensureFinalized() { if (!this._finalized) this.finalize(); }

  /** One frame: substeps of (integrate → solve colors → collide →
      commit). colliders: [{x,y,z,r}] spheres,
      [{x1,y1,z1,x2,y2,z2,r}] capsules, and
      [{sdf, margin}] baked-SDF volumes (sdf = collision.js BodySDF
      posed in solver space by the caller). */
  step(dt, colliders = []) {
    this._ensureFinalized();
    const h = dt / this.substeps;
    for (let s = 0; s < this.substeps; s++) this._substep(h, colliders);
  }

  _substep(h, colliders) {
    const { pos, vel, est, invMass, count } = this;
    // wind gusts vary over time so cloth never looks frozen
    this.wind.t += h;
    const gust = 0.6 + 0.4 * Math.sin(this.wind.t * 2.1);
    const gust2 = 0.6 + 0.4 * Math.cos(this.wind.t * 1.7);
    const wx = this.wind.x * gust, wz = this.wind.z * gust2, wy = this.wind.y * gust;
    const g = this.gravity * h, damp = this.damping;
    for (let i = 0; i < count; i++) {
      if (invMass[i] === 0) { // pinned: estimated = current
        est[i*3] = pos[i*3]; est[i*3+1] = pos[i*3+1]; est[i*3+2] = pos[i*3+2];
        continue;
      }
      const ix = i*3;
      vel[ix]   = vel[ix]*damp + wx*h;
      vel[ix+1] = vel[ix+1]*damp + (g + wy*h);
      vel[ix+2] = vel[ix+2]*damp + wz*h;
      est[ix] = pos[ix] + vel[ix]*h;
      est[ix+1] = pos[ix+1] + vel[ix+1]*h;
      est[ix+2] = pos[ix+2] + vel[ix+2]*h;
    }
    this._solveColors(h);
    // Commit velocity from the solved (pre-contact) estimate, then
    // project out of colliders. Contact is fully inelastic for cloth:
    // _contactVelocity() removes the surface-normal velocity component
    // so resting contact neither gains energy (deep-spawn launch) nor
    // accumulates fall speed while pinned to a surface.
    const inv_h = 1 / h;
    for (let i = 0; i < count; i++) {
      if (invMass[i] === 0) continue;
      const ix = i*3;
      vel[ix]   = (est[ix]   - pos[ix])   * inv_h;
      vel[ix+1] = (est[ix+1] - pos[ix+1]) * inv_h;
      vel[ix+2] = (est[ix+2] - pos[ix+2]) * inv_h;
    }
    this._collide(colliders);
    if (this._selfCollider) {
      this._selfCollider.collide(est, invMass, this._skipPairs, 1);
    }
    this._contactVelocity();
    for (let i = 0; i < count; i++) {
      if (invMass[i] === 0) continue;
      const ix = i*3;
      pos[ix] = est[ix]; pos[ix+1] = est[ix+1]; pos[ix+2] = est[ix+2];
    }
  }

  /** XPBD distance-constraint projection per color group.
      Matches jspdown/cloth apply_constraint.compute.wgsl:
      alphaTilde = alpha/h²; dλ = -(d-rest)/(w1+w2+alphaTilde). */
  _solveColors(h) {
    const { est, invMass, ca, cb, crest, calpha } = this;
    const h2 = h * h;
    for (let c = 0; c < this.colorCount; c++) {
      const start = this.colorStarts[c], end = start + this.colorCounts[c];
      for (let k = start; k < end; k++) {
        const a = ca[k], b = cb[k];
        const w1 = invMass[a], w2 = invMass[b], wsum = w1 + w2;
        if (wsum <= 0) continue;
        const ax = a*3, bx = b*3;
        const dx = est[ax]-est[bx], dy = est[ax+1]-est[bx+1], dz = est[ax+2]-est[bx+2];
        const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
        if (d < 1e-7) continue;
        const alphaTilde = calpha[k] / h2;
        const dl = -(d - crest[k]) / (wsum + alphaTilde);
        const s = dl / d;
        const cx = dx*s, cy = dy*s, cz = dz*s;
        est[ax] += cx*w1; est[ax+1] += cy*w1; est[ax+2] += cz*w1;
        est[bx] -= cx*w2; est[bx+1] -= cy*w2; est[bx+2] -= cz*w2;
      }
    }
  }

  _collide(colliders) {
    const { est, invMass, count, _push } = this;
    _push.fill(0);
    if (!colliders || colliders.length === 0) return;
    for (let n = 0; n < colliders.length; n++) {
      const c = colliders[n];
      if (c.sdf) {
        // baked-SDF volume: project particles to the margin
        // iso-surface along the field gradient (collision.js)
        const sdf = c.sdf, margin = c.margin || 0;
        const p = [0, 0, 0];
        for (let i = 0; i < count; i++) {
          if (invMass[i] === 0) continue;
          const ix = i * 3;
          const d = sdf.sample(est[ix], est[ix + 1], est[ix + 2]);
          if (d >= margin) continue;
          p[0] = est[ix]; p[1] = est[ix + 1]; p[2] = est[ix + 2];
          sdf.project(p, margin, 2);
          const ox = p[0] - est[ix], oy = p[1] - est[ix + 1], oz = p[2] - est[ix + 2];
          est[ix] = p[0]; est[ix + 1] = p[1]; est[ix + 2] = p[2];
          _push[ix] += ox; _push[ix + 1] += oy; _push[ix + 2] += oz;
        }
        continue;
      }
      if (c.r === undefined) continue;
      const isCapsule = c.x1 !== undefined;
      for (let i = 0; i < count; i++) {
        if (invMass[i] === 0) continue;
        const ix = i*3;
        const px = est[ix], py = est[ix+1], pz = est[ix+2];
        let cx, cy, cz;
        if (isCapsule) {
          // closest point on segment
          const abx = c.x2-c.x1, aby = c.y2-c.y1, abz = c.z2-c.z1;
          const t = Math.max(0, Math.min(1,
            ((px-c.x1)*abx + (py-c.y1)*aby + (pz-c.z1)*abz) /
            (abx*abx + aby*aby + abz*abz || 1e-9)));
          cx = c.x1 + abx*t; cy = c.y1 + aby*t; cz = c.z1 + abz*t;
        } else { cx = c.x; cy = c.y; cz = c.z; }
        const dx = px-cx, dy = py-cy, dz = pz-cz;
        const d2 = dx*dx + dy*dy + dz*dz, r = c.r;
        if (d2 < r*r && d2 > 1e-12) {
          const d = Math.sqrt(d2), push = (r - d) / d;
          const ox = dx*push, oy = dy*push, oz = dz*push;
          est[ix] = px + ox; est[ix+1] = py + oy; est[ix+2] = pz + oz;
          _push[ix] += ox; _push[ix+1] += oy; _push[ix+2] += oz;
        }
      }
    }
  }

  /** Inelastic contact: strip the surface-normal velocity component for
      every particle the colliders pushed, so cloth rests on bodies
      instead of bouncing or accumulating fall speed. Tangential
      (sliding) velocity is preserved. */
  _contactVelocity() {
    const { vel, invMass, count, _push } = this;
    for (let i = 0; i < count; i++) {
      if (invMass[i] === 0) continue;
      const ix = i*3;
      const px = _push[ix], py = _push[ix+1], pz = _push[ix+2];
      const l2 = px*px + py*py + pz*pz;
      if (l2 < 1e-18) continue;
      const l = Math.sqrt(l2), nx = px/l, ny = py/l, nz = pz/l;
      const vn = vel[ix]*nx + vel[ix+1]*ny + vel[ix+2]*nz;
      vel[ix] -= nx*vn; vel[ix+1] -= ny*vn; vel[ix+2] -= nz*vn;
    }
  }
}
/* ============================================================
   Topology — edges + adjacent-triangle pairs from an index list
   (ports jspdown/cloth triangles.ts extractTopology()).
   ============================================================ */
function extractTopology(indices) {
  const triCount = Math.floor(indices.length / 3);
  const edges = [];
  const adj = []; // [triA, triB] pairs sharing an edge
  const edgeMap = new Map(); // "a_b" -> triangle id
  for (let t = 0; t < triCount; t++) {
    const v = [indices[t*3], indices[t*3+1], indices[t*3+2]].sort((x, y) => x - y);
    const pairs = [[v[0], v[1]], [v[0], v[2]], [v[1], v[2]]];
    for (const [a, b] of pairs) {
      const key = a + '_' + b;
      if (edgeMap.has(key)) adj.push([edgeMap.get(key), t]);
      else { edgeMap.set(key, t); edges.push([a, b]); }
    }
  }
  return { edges, adjacentTriangles: adj };
}
/* ============================================================
   Builders
   ============================================================ */

/** Grid sheet (capes, skirts, sashes, banners). Returns {solver, idx,
    cols, rows} with idx[r*cols+c] → particle. Pin via pinTest or
    pinTop/pinLeft/pinRight/pinBottom. Bend constraints come from the
    grid's adjacent-triangle topology (proper hinge, not shear hack). */
function buildSheet(cols, rows, width, height, opts = {}) {
  const fabric = FABRICS[opts.fabric] || FABRICS.cape;
  const q = CLOTH_QUALITY[opts.quality] || CLOTH_QUALITY.medium;
  const solver = new XPBDSolver(cols * rows, {
    damping: opts.damping !== undefined ? opts.damping : fabric.damping,
    substeps: opts.substeps || q.substeps,
    gravity: opts.gravity,
    selfCollision: opts.selfCollision || 0,
  });
  const idx = [];
  const pinTest = opts.pinTest || ((c, r) =>
    (opts.pinTop !== false && r === 0) ||
    (opts.pinLeft && c === 0) || (opts.pinRight && c === cols - 1) ||
    (opts.pinBottom && r === rows - 1));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (cols === 1 ? 0 : c / (cols - 1) - 0.5) * width;
      const y = -(rows === 1 ? 0 : r / (rows - 1)) * height;
      idx.push(solver.addParticle(x, y, 0, pinTest(c, r) ? 0 : 1));
    }
  }
  // index the grid as triangles, then derive stretch (edges) + bend
  // (adjacent-triangle hinges) from the real topology
  const indices = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r*cols+c, b = a+1, d = a+cols, e = d+1;
      indices.push(a, d, b, b, d, e);
    }
  }
  addTopologyConstraints(solver, idx, indices, fabric);
  solver.finalize();
  return { solver, idx, cols, rows };
}
/** Cloth from an existing mesh (intake costume geometry): positions is
    a flat xyz array, indices the triangle list. Mass per particle comes
    from adjacent triangle areas (jspdown/cloth initParticles). pinTest
    receives (x, y, z, i) in mesh-local space. */
function buildFromMesh(positions, indices, opts = {}) {
  const fabric = FABRICS[opts.fabric] || FABRICS.cape;
  const q = CLOTH_QUALITY[opts.quality] || CLOTH_QUALITY.medium;
  const vCount = Math.floor(positions.length / 3);
  const budget = Math.min(vCount, opts.maxParticles || q.maxParticles);
  const solver = new XPBDSolver(Math.max(1, budget), {
    damping: opts.damping !== undefined ? opts.damping : fabric.damping,
    substeps: opts.substeps || q.substeps,
    gravity: opts.gravity,
    selfCollision: opts.selfCollision || 0,
  });
  // NOTE: meshes over budget are rejected (not decimated) — the caller
  // picks a LOD. Silent decimation would simulate the wrong shape.
  if (vCount > budget) {
    throw new Error(`cloth: mesh has $${vCount} verts, budget $${budget} — supply a LOD`);
  }
  const pinTest = opts.pinTest || (() => false);
  const areaSum = new Float64Array(vCount);
  const triCount = Math.floor(indices.length / 3);
  for (let t = 0; t < triCount; t++) {
    const a = indices[t*3], b = indices[t*3+1], c = indices[t*3+2];
    const ax = positions[a*3], ay = positions[a*3+1], az = positions[a*3+2];
    const abx = positions[b*3]-ax, aby = positions[b*3+1]-ay, abz = positions[b*3+2]-az;
    const acx = positions[c*3]-ax, acy = positions[c*3+1]-ay, acz = positions[c*3+2]-az;
    const cx = aby*acz - abz*acy, cy = abz*acx - abx*acz, cz = abx*acy - aby*acx;
    const area = 0.5 * Math.sqrt(cx*cx + cy*cy + cz*cz);
    areaSum[a] += area; areaSum[b] += area; areaSum[c] += area;
  }
  for (let i = 0; i < vCount; i++) {
    const pinned = pinTest(positions[i*3], positions[i*3+1], positions[i*3+2], i);
    // mass = density × third of adjacent area; invMass = 1/mass
    const mass = Math.max(1e-6, fabric.density * areaSum[i] / 3);
    solver.addParticle(positions[i*3], positions[i*3+1], positions[i*3+2],
      pinned ? 0 : 1 / mass);
  }
  const idx = []; for (let i = 0; i < vCount; i++) idx.push(i);
  addTopologyConstraints(solver, idx, indices, fabric);
  solver.finalize();
  return { solver, idx };
}
/** Hair / tassel / chain strap: particles in a line with stretch +
    gentle bend so strands curve instead of kinking. */
function buildChain(segments, segLen, opts = {}) {
  const fabric = FABRICS[opts.fabric] || FABRICS.hair;
  const q = CLOTH_QUALITY[opts.quality] || CLOTH_QUALITY.medium;
  const solver = new XPBDSolver(segments + 1, {
    damping: opts.damping !== undefined ? opts.damping : fabric.damping,
    substeps: opts.substeps || q.substeps,
    gravity: opts.gravity,
    selfCollision: opts.selfCollision || 0,
  });
  const idx = [];
  const dir = opts.direction || [0, -1, 0];
  for (let i = 0; i <= segments; i++) {
    idx.push(solver.addParticle(dir[0]*i*segLen, dir[1]*i*segLen, dir[2]*i*segLen,
      i === 0 ? 0 : 1));
  }
  for (let i = 0; i < segments; i++) {
    solver.addConstraint(idx[i], idx[i+1], fabric.stretchCompliance, segLen);
    if (i < segments - 1) {
      // skip-one bend constraint keeps the strand smooth (Velvet-style
      // long-range attachment idea, applied as a soft XPBD constraint)
      solver.addConstraint(idx[i], idx[i+2], Math.max(fabric.bendCompliance, 0.05), segLen * 2);
    }
  }
  solver.finalize();
  return { solver, idx };
}

/** Shared: stretch constraints on every edge + bend constraints on
    every adjacent-triangle hinge (the two non-shared vertices). */
function addTopologyConstraints(solver, idx, indices, fabric) {
  const { edges, adjacentTriangles } = extractTopology(indices);
  for (const [a, b] of edges) {
    solver.addConstraint(idx[a], idx[b], fabric.stretchCompliance);
  }
  for (const [ta, tb] of adjacentTriangles) {
    const va = [indices[ta*3], indices[ta*3+1], indices[ta*3+2]];
    const vb = [indices[tb*3], indices[tb*3+1], indices[tb*3+2]];
    const onlyA = va.find(v => vb.indexOf(v) === -1);
    const onlyB = vb.find(v => va.indexOf(v) === -1);
    if (onlyA === undefined || onlyB === undefined) continue;
    solver.addConstraint(idx[onlyA], idx[onlyB], fabric.bendCompliance);
  }
}

/* ============================================================
   Three.js adapter — no three import; works with anything shaped
   like a BufferAttribute (setXYZ + needsUpdate) or a raw array.
   ============================================================ */
function writePositions(solver, positionAttr, ox = 0, oy = 0, oz = 0) {
  const { pos, count } = solver;
  if (typeof positionAttr.setXYZ === 'function') {
    for (let i = 0; i < count; i++) positionAttr.setXYZ(i, pos[i*3]+ox, pos[i*3+1]+oy, pos[i*3+2]+oz);
    positionAttr.needsUpdate = true;
  } else {
    for (let i = 0; i < count; i++) {
      positionAttr[i*3] = pos[i*3]+ox; positionAttr[i*3+1] = pos[i*3+1]+oy; positionAttr[i*3+2] = pos[i*3+2]+oz;
    }
  }
}
/** Area-weighted normals into a normal attribute (or raw array).
    indices: the simulated triangle list. */
function writeNormals(solver, normalAttr, indices) {
  const { pos, count } = solver;
  const nx = new Float32Array(count), ny = new Float32Array(count), nz = new Float32Array(count);
  const triCount = Math.floor(indices.length / 3);
  for (let t = 0; t < triCount; t++) {
    const a = indices[t*3]*3, b = indices[t*3+1]*3, c = indices[t*3+2]*3;
    const abx = pos[b]-pos[a], aby = pos[b+1]-pos[a+1], abz = pos[b+2]-pos[a+2];
    const acx = pos[c]-pos[a], acy = pos[c+1]-pos[a+1], acz = pos[c+2]-pos[a+2];
    const cx = aby*acz - abz*acy, cy = abz*acx - abx*acz, cz = abx*acy - aby*acx;
    nx[indices[t*3]] += cx; ny[indices[t*3]] += cy; nz[indices[t*3]] += cz;
    nx[indices[t*3+1]] += cx; ny[indices[t*3+1]] += cy; nz[indices[t*3+1]] += cz;
    nx[indices[t*3+2]] += cx; ny[indices[t*3+2]] += cy; nz[indices[t*3+2]] += cz;
  }
  if (typeof normalAttr.setXYZ === 'function') {
    for (let i = 0; i < count; i++) {
      const l = Math.sqrt(nx[i]*nx[i] + ny[i]*ny[i] + nz[i]*nz[i]) || 1;
      normalAttr.setXYZ(i, nx[i]/l, ny[i]/l, nz[i]/l);
    }
    normalAttr.needsUpdate = true;
  } else {
    for (let i = 0; i < count; i++) {
      const l = Math.sqrt(nx[i]*nx[i] + ny[i]*ny[i] + nz[i]*nz[i]) || 1;
      normalAttr[i*3] = nx[i]/l; normalAttr[i*3+1] = ny[i]/l; normalAttr[i*3+2] = nz[i]/l;
    }
  }
}
/* ---------- backend probe ----------
   'cpu' always. 'webgpu' reports whether the WebGPU compute upgrade
   path is available in this environment (navigator.gpu). */
function availableBackends(env) {
  const e = env || (typeof navigator !== 'undefined' ? { navigator } : {});
  const webgpu = !!(e.navigator && e.navigator.gpu);
  return { cpu: true, webgpu, active: 'cpu' };
}
/* --- BANNON BINDING --- */
// XPBD cloth engine (CPU backend) — capes, skirts, sashes, hair chains; graph-colored Gauss-Seidel, fabric presets, particle budgets, distance LOD.
var _stats = { installedAt: 0, sheetsBuilt: 0, chainsBuilt: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}
function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    selfCollisionOk: _SELF_COLLISION_OK,
    exports: ['XPBDSolver', 'buildSheet', 'buildFromMesh', 'buildChain', 'extractTopology', 'writePositions', 'writeNormals', 'FABRICS', 'CLOTH_QUALITY', 'CLOTH_LOD_DIST', 'detectClothQuality', 'availableBackends'] };
}
/* Factories with the {ok, reason} contract (the raw builders throw on
   over-budget meshes — the binding converts that to an honest failure). */
function createSheet(cols, rows, width, height, opts){
  try{
    if (!_enabled) return _fail('disabled');
    var built = buildSheet(cols, rows, width, height, opts || {});
    _stats.sheetsBuilt++;
    return { ok: true, solver: built.solver, idx: built.idx, cols: built.cols, rows: built.rows };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function createChain(segments, segLen, opts){
  try{
    if (!_enabled) return _fail('disabled');
    var built = buildChain(segments, segLen, opts || {});
    _stats.chainsBuilt++;
    return { ok: true, solver: built.solver, idx: built.idx };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function createFromMesh(positions, indices, opts){
  try{
    if (!_enabled) return _fail('disabled');
    var built = buildFromMesh(positions, indices, opts || {});
    return { ok: true, solver: built.solver, idx: built.idx };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var s = buildSheet(4, 5, 0.6, 0.9, { pinTop: true, fabric: 'cotton', substeps: 2 });
    var topPinned = true;
    for (var c = 0; c < 4; c++) if (s.solver.invMass[s.idx[c]] !== 0) topPinned = false;
    chk('buildSheet pins the top row, counts particles', s.solver.count === 20 && topPinned, 'count=' + s.solver.count);
  }catch(e){ chk('buildSheet', false, String(e)); }
  try{
    var s2 = buildSheet(4, 5, 0.6, 0.9, { pinTop: true, fabric: 'cotton', substeps: 2 });
    var y0 = s2.solver.pos[(s2.idx[19]) * 3 + 1];
    var nan = false;
    for (var i = 0; i < 60; i++) s2.solver.step(1 / 60, []);
    for (var j = 0; j < s2.solver.count * 3; j++) if (!isFinite(s2.solver.pos[j])) nan = true;
    var y1 = s2.solver.pos[(s2.idx[19]) * 3 + 1];
    chk('sheet settles under gravity, stays finite', !nan && y1 < y0, 'y ' + y0.toFixed(3) + ' -> ' + y1.toFixed(3));
  }catch(e){ chk('sheet settle', false, String(e)); }
  try{
    var ch = buildChain(8, 0.06, { fabric: 'hair', substeps: 2 });
    for (var i = 0; i < 60; i++) ch.solver.step(1 / 60, []);
    var total = 0;
    for (var k = 0; k < 8; k++) {
      var a = ch.idx[k] * 3, b = ch.idx[k + 1] * 3;
      var dx = ch.solver.pos[b] - ch.solver.pos[a], dy = ch.solver.pos[b + 1] - ch.solver.pos[a + 1], dz = ch.solver.pos[b + 2] - ch.solver.pos[a + 2];
      total += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    chk('chain preserves segment length', Math.abs(total - 0.48) < 0.03, 'total=' + total.toFixed(3) + ' (want 0.48; XPBD at the production 2 substeps stretches ~4% under gravity — bounded, not blowing up)');
  }catch(e){ chk('chain length', false, String(e)); }
  try{
    var topo = extractTopology([0, 1, 2, 2, 1, 3]);
    chk('extractTopology finds edges + hinge pairs', topo.edges.length === 5 && topo.adjacentTriangles.length === 1,
      'edges=' + topo.edges.length + ' adj=' + topo.adjacentTriangles.length);
  }catch(e){ chk('extractTopology', false, String(e)); }
  try{
    var ch2 = buildChain(4, 0.1, { fabric: 'hair', substeps: 2 });
    // park a free particle inside a sphere collider, step once: it must be pushed out
    var pi = ch2.idx[4] * 3;
    ch2.solver.pos[pi] = 0.0; ch2.solver.pos[pi + 1] = -0.35; ch2.solver.pos[pi + 2] = 0.0;
    ch2.solver.step(1 / 60, [{ x: 0, y: -0.35, z: 0, r: 0.2 }]);
    var dx2 = ch2.solver.pos[pi] - 0, dy2 = ch2.solver.pos[pi + 1] + 0.35, dz2 = ch2.solver.pos[pi + 2] - 0;
    var dist = Math.sqrt(dx2 * dx2 + dy2 * dy2 + dz2 * dz2);
    chk('sphere collider pushes particles out', dist >= 0.19, 'dist=' + dist.toFixed(3));
  }catch(e){ chk('sphere collider', false, String(e)); }
  try{
    var threw = false;
    try{ buildFromMesh(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), [0, 1, 2], { maxParticles: 2 }); }catch(e2){ threw = true; }
    chk('over-budget mesh is rejected, not decimated', threw);
  }catch(e){ chk('mesh budget', false, String(e)); }
  try{
    var q = detectClothQuality({ navigator: { userAgent: 'Android Mobile', hardwareConcurrency: 4 } });
    chk('quality detect picks low on a phone UA', q === 'low', 'q=' + q);
  }catch(e){ chk('quality detect', false, String(e)); }
  try{
    chk('self-collision flag is honest', (_SELF_COLLISION_OK === !!(W.BANNON_WH_COLLISION && W.BANNON_WH_COLLISION.SelfCollider)),
      'selfCollisionOk=' + _SELF_COLLISION_OK);
  }catch(e){ chk('self-collision flag', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}
var NS = {
  version: VERSION,
  enabled: _enabled,
  selfCollisionOk: _SELF_COLLISION_OK,
  XPBDSolver: XPBDSolver,
  buildSheet: buildSheet,
  buildFromMesh: buildFromMesh,
  buildChain: buildChain,
  extractTopology: extractTopology,
  writePositions: writePositions,
  writeNormals: writeNormals,
  FABRICS: FABRICS,
  CLOTH_QUALITY: CLOTH_QUALITY,
  CLOTH_LOD_DIST: CLOTH_LOD_DIST,
  detectClothQuality: detectClothQuality,
  availableBackends: availableBackends,
  createSheet: createSheet,
  createChain: createChain,
  createFromMesh: createFromMesh,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_CLOTH_XPBD = NS;
})();
// === BANNON_WH_CLOTH_XPBD — END ===
// === BANNON_WH_CLOTH_HAIR — BEGIN ===
// Hair + cloth facade over the XPBD engine — VerletSystem compat, ClothSheet capes/skirts, HairChain strands, pipeline auto-attach.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/cloth-hair.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_CLOTH_HAIR_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_CLOTH_HAIR){ try{ console.warn('[BANNON_WH_CLOTH_HAIR] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_CLOTH_HAIR_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_CLOTH_HAIR = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import { XPBDSolver, buildSheet, buildChain, writePositions, CLOTH_LOD_DIST } from './fx/cloth.js') --- */
/* HARD dependency: this facade is useless without the XPBD engine, so a
   missing BANNON_WH_CLOTH_XPBD installs the stub instead of half a module. */
var _XPBD = W.BANNON_WH_CLOTH_XPBD || null;
if (!_XPBD || !_XPBD.XPBDSolver || !_XPBD.buildSheet || !_XPBD.buildChain || !_XPBD.writePositions) { _installStub('xpbd-missing'); return; }
var XPBDSolver = _XPBD.XPBDSolver;
var buildSheet = _XPBD.buildSheet;
var buildChain = _XPBD.buildChain;
var writePositions = _XPBD.writePositions;
var CLOTH_LOD_DIST = _XPBD.CLOTH_LOD_DIST;
/* ============================================================
   WESTERN HEART — Hair + Cloth Physics (browser/Three.js)
   Teardown source: DOA/SF cloth-sim approaches. The teardowns document
   the DESIGN (soft-body secondary motion on hair/costumes) but no
   implementation-level cloth code survived extraction — so this module
   implements the industry-standard approach those games use, adapted for
   the browser.

   Solver (2026-10-23 upgrade): the verlet core below is now a thin
   compatibility facade over game/js/fx/cloth.js — a real XPBD solver
   (ported from jspdown/cloth, MIT) with compliance-based fabric
   stiffness, stretch + bend constraints from mesh topology, and
   graph-colored Gauss-Seidel solving. Public API unchanged:
   VerletSystem / ClothSheet / HairChain / autoAttachCloth keep their
   signatures, so fighter-depth.js and the whole roster pick up the
   upgrade with zero call-site changes.
   Performance (browser-first):
     • Fixed-substep XPBD, typed arrays, particle BUDGETS.
     • Distance LOD: sim sleeps beyond CLOTH_LOD_DIST, resumes on approach.
     • Colliders are analytic spheres/capsules (no mesh collision).
   Pipeline wiring: character pipeline tags meshes via glTF extras ->
   THREE userData.whCloth = { kind:'cloth'|'hair', ...params }. Tag in
   Blender with a custom property `wh_cloth` on the object; the intake
   pipeline copies extras -> userData. autoAttachCloth(scene) finds them.
   ============================================================ */
const CLOTH_SUBSTEPS = 2;
const CLOTH_MAX_PARTICLES = 900; // per-system budget

/* ---------- XPBD core (facade over game/js/fx/cloth.js) ----------
   Same public surface as the old verlet core (addParticle,
   addConstraint, step, pos/prev/invMass/count/constraints, gravity,
   damping, wind) so existing call sites keep working; the physics
   underneath is now XPBD with graph-colored constraint solving. */
class VerletSystem {
  constructor(maxParticles) {
    const n = Math.min(maxParticles, CLOTH_MAX_PARTICLES);
    this.n = n;
    this._solver = new XPBDSolver(n, { substeps: CLOTH_SUBSTEPS, damping: 0.985 });
    this.prev = new Float32Array(n * 3); // compat: pos at previous step
    this.constraints = []; // [ia, ib, rest] — introspection only
    this.gravity = -9.8;
    this.damping = 0.985;
    this.wind = { x: 0, y: 0, z: 0, t: 0 };
  }
  get pos() { return this._solver.pos; }
  get invMass() { return this._solver.invMass; }
  get count() { return this._solver.count; }
  addParticle(x, y, z, invMass = 1) {
    const i = this._solver.addParticle(x, y, z, invMass);
    this.prev.set([x, y, z], i * 3);
    return i;
  }
  addConstraint(a, b, rest = -1) {
    const s = this._solver;
    if (rest < 0) {
      const dx = s.pos[b*3]-s.pos[a*3], dy = s.pos[b*3+1]-s.pos[a*3+1], dz = s.pos[b*3+2]-s.pos[a*3+2];
      rest = Math.sqrt(dx*dx + dy*dy + dz*dz);
    }
    this.constraints.push([a, b, rest]);
    // rigid (compliance 0), matching the old solver's inextensible links
    return s.addConstraint(a, b, 0, rest);
  }
  step(dt, colliders = []) {
    const s = this._solver;
    this.prev.set(s.pos.subarray(0, s.count * 3));
    s.gravity = this.gravity;
    s.damping = this.damping;
    s.wind.x = this.wind.x; s.wind.y = this.wind.y; s.wind.z = this.wind.z;
    s.step(dt, colliders);
    this.wind.t = s.wind.t;
  }
}
/* ---------- cloth sheet (capes, skirts, sashes) ---------- */
/* Builds a pinned-top grid cloth on the XPBD engine: rigid stretch
   constraints on mesh edges + compliance bend constraints on
   adjacent-triangle hinges (proper fabric drape — cotton default).
   writeTo(geometry) copies sim positions into a THREE.BufferGeometry's
   position attribute each frame. */
class ClothSheet {
  constructor(cols, rows, width, height, pinTop = true) {
    this.cols = cols; this.rows = rows;
    const built = buildSheet(cols, rows, width, height, {
      pinTop, fabric: 'cotton', substeps: CLOTH_SUBSTEPS,
    });
    this.sys = built.solver;
    this.idx = built.idx;
    this.sleeping = false;
  }
  /* origin: THREE.Vector3-ish world anchor; returns Float32Array positions */
  step(dt, origin, colliders, cameraDist) {
    this.sleeping = cameraDist > CLOTH_LOD_DIST;
    if (this.sleeping) return;
    this.sys.step(dt, colliders);
  }
  /* Copy sim -> geometry positions with an origin offset. geometry must
     have exactly cols*rows vertices in row-major order. */
  writeTo(positionAttr, ox, oy, oz) {
    writePositions(this.sys, positionAttr, ox, oy, oz);
  }
}
/* ---------- hair chains (ponytails, long hair, tassels) ---------- */
/* XPBD chain on the hair fabric preset: rigid stretch links + soft
   skip-one bend constraints so strands curve instead of kinking.
   Root is pinned to a moving anchor (the head bone) via pinTo — the
   caller sets it from the bone's world position each frame and the
   chain follows with physical lag. */
class HairChain {
  constructor(segments, segLen, thickness = 1) {
    this.segLen = segLen;
    const built = buildChain(segments, segLen, { fabric: 'hair', substeps: CLOTH_SUBSTEPS });
    this.sys = built.solver;
    this.idx = built.idx;
    this.thickness = thickness;
    this.root = { x: 0, y: 0, z: 0 };
    this._rootPlaced = false;
  }
  setRoot(x, y, z) {
    const s = this.sys;
    if (!this._rootPlaced) {
      // First placement: rigid-translate the whole strand to the anchor
      // instead of stretching the root link across the scene — no whip
      // injected on attach; the strand starts hanging from the bone.
      const i0 = this.idx[0] * 3;
      const dx = x - s.pos[i0], dy = y - s.pos[i0+1], dz = z - s.pos[i0+2];
      for (const i of this.idx) { s.pos[i*3] += dx; s.pos[i*3+1] += dy; s.pos[i*3+2] += dz; }
      this._rootPlaced = true;
    }
    this.root = { x, y, z };
    s.pinTo(this.idx[0], x, y, z);
  }
  step(dt, colliders = []) { this.sys.step(dt, colliders); }
  /* Strand points for tube/line rendering (world space). */
  points() {
    const out = [], { pos } = this.sys;
    for (const i of this.idx) out.push([pos[i*3], pos[i*3+1], pos[i*3+2]]);
    return out;
  }
}
/* ---------- pipeline auto-attach ---------- */
/* Scan a loaded character scene for userData.whCloth tags and build sims.
   Tag format (glTF extras -> userData):
     { kind:'cloth', cols, rows, width, height }  -> ClothSheet
     { kind:'hair', strands:[{segments, segLen}], rootBone:'head' } */
function autoAttachCloth(scene) {
  const attached = [];
  scene.traverse(o => {
    const tag = o.userData && o.userData.whCloth;
    if (!tag) return;
    if (tag.kind === 'cloth') {
      attached.push({ object: o, sim: new ClothSheet(tag.cols||8, tag.rows||10, tag.width||0.6, tag.height||0.9), tag });
    } else if (tag.kind === 'hair') {
      const chains = (tag.strands||[{segments:8,segLen:0.06}]).map(s => new HairChain(s.segments, s.segLen));
      attached.push({ object: o, chains, tag, rootBone: tag.rootBone || 'head' });
    }
  });
  return attached;
}

/* --- BANNON BINDING --- */
// Hair + cloth facade over the XPBD engine — VerletSystem compat, ClothSheet capes/skirts, HairChain strands, pipeline auto-attach.
var _stats = { installedAt: 0, attached: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, attached: _stats.attached,
    exports: ['VerletSystem', 'ClothSheet', 'HairChain', 'autoAttachCloth', 'autoAttach'] };
}

/* BANNON ADDITION: accept userData.bannonCloth as an alias for WH's
   userData.whCloth tag (same shape), so Bannon-side tagging works
   without renaming. WH's autoAttachCloth itself is untouched. */
function autoAttach(scene){
  try{
    if (!_enabled) return _fail('disabled');
    if (!scene || typeof scene.traverse !== 'function') return _fail('bad-scene');
    var aliased = 0;
    scene.traverse(function(o){
      if (!o.userData) return;
      if (!o.userData.whCloth && o.userData.bannonCloth) { o.userData.whCloth = o.userData.bannonCloth; aliased++; }
    });
    var attached = autoAttachCloth(scene);
    _stats.attached += attached.length;
    return { ok: true, attached: attached, aliased: aliased };
  }catch(e){ return _fail('attach-failed', { detail: String(e && e.message || e) }); }
}

function createSheet(cols, rows, width, height, pinTop){
  try{
    if (!_enabled) return _fail('disabled');
    return { ok: true, sheet: new ClothSheet(cols, rows, width, height, pinTop) };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}
function createChain(segments, segLen, thickness){
  try{
    if (!_enabled) return _fail('disabled');
    return { ok: true, chain: new HairChain(segments, segLen, thickness) };
  }catch(e){ return _fail('build-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var vs = new VerletSystem(10);
    var a = vs.addParticle(0, 0, 0, 0);
    var b = vs.addParticle(0, -0.1, 0, 1);
    vs.addConstraint(a, b);
    for (var i = 0; i < 30; i++) vs.step(1 / 60, []);
    var dx = vs.pos[b * 3] - vs.pos[a * 3], dy = vs.pos[b * 3 + 1] - vs.pos[a * 3 + 1], dz = vs.pos[b * 3 + 2] - vs.pos[a * 3 + 2];
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    chk('VerletSystem holds its constraint', Math.abs(d - 0.1) < 0.01, 'd=' + d.toFixed(3));
  }catch(e){ chk('VerletSystem', false, String(e)); }
  try{
    var sheet = new ClothSheet(4, 5, 0.6, 0.9, true);
    var y0 = sheet.sys.pos[sheet.idx[19] * 3 + 1];
    for (var i = 0; i < 30; i++) sheet.step(1 / 60, { x: 0, y: 0, z: 0 }, [], 1);
    var y1 = sheet.sys.pos[sheet.idx[19] * 3 + 1];
    chk('ClothSheet drapes (free hem falls)', y1 < y0, 'y ' + y0.toFixed(3) + ' -> ' + y1.toFixed(3));
  }catch(e){ chk('ClothSheet', false, String(e)); }
  try{
    var sheet2 = new ClothSheet(4, 5, 0.6, 0.9, true);
    sheet2.step(1 / 60, { x: 0, y: 0, z: 0 }, [], CLOTH_LOD_DIST + 5);
    chk('ClothSheet sleeps past LOD distance', sheet2.sleeping === true);
  }catch(e){ chk('ClothSheet LOD', false, String(e)); }
  try{
    var chain = new HairChain(8, 0.06);
    chain.setRoot(0, 2, 0);
    for (var i = 0; i < 30; i++) chain.step(1 / 60, []);
    var pts = chain.points();
    var rootOk = Math.abs(pts[0][0]) < 1e-6 && Math.abs(pts[0][1] - 2) < 1e-6;
    var tipFell = pts[8][1] < pts[0][1];
    chk('HairChain root stays pinned, tip hangs', rootOk && tipFell, 'tip y=' + pts[8][1].toFixed(3));
  }catch(e){ chk('HairChain', false, String(e)); }
  try{
    // fake scene: one cloth-tagged object, one bannonCloth-tagged object
    function fakeObj(tag){ return { userData: tag, children: [] }; }
    var objs = [fakeObj({ whCloth: { kind: 'cloth', cols: 4, rows: 5 } }), fakeObj({ bannonCloth: { kind: 'hair', strands: [{ segments: 4, segLen: 0.05 }] } })];
    var scene = { traverse: function(fn){ for (var i = 0; i < objs.length; i++) fn(objs[i]); } };
    var r = autoAttach(scene);
    chk('autoAttach reads whCloth + bannonCloth tags', r.ok && r.attached.length === 2 && r.aliased === 1,
      'attached=' + (r.attached ? r.attached.length : 0) + ' aliased=' + r.aliased);
  }catch(e){ chk('autoAttach', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  CLOTH_SUBSTEPS: CLOTH_SUBSTEPS,
  CLOTH_MAX_PARTICLES: CLOTH_MAX_PARTICLES,
  CLOTH_LOD_DIST: CLOTH_LOD_DIST,
  VerletSystem: VerletSystem,
  ClothSheet: ClothSheet,
  HairChain: HairChain,
  autoAttachCloth: autoAttachCloth,
  autoAttach: autoAttach,
  createSheet: createSheet,
  createChain: createChain,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_CLOTH_HAIR = NS;
})();
// === BANNON_WH_CLOTH_HAIR — END ===
// === BANNON_WH_HAIR_STRANDS — BEGIN ===
// TressFX-style guide-strand hair — a few hundred simulated guides deform every card vertex through baked relative-frame bindings.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/hair-strands.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_HAIR_STRANDS_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_HAIR_STRANDS){ try{ console.warn('[BANNON_WH_HAIR_STRANDS] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_HAIR_STRANDS_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_HAIR_STRANDS = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import { collideSphere, collideCapsule, applyContactFriction, SelfCollider } from './collision.js') --- */
/* Collision is opt-in for strands (only when the caller sets a collision
   set): without the collision core the sim still runs, collision is inert,
   and the namespace + selfTest say so. */
var _CC = W.BANNON_WH_COLLISION || null;
var _COLLISION_OK = !!(_CC && _CC.collideSphere && _CC.collideCapsule && _CC.applyContactFriction && _CC.SelfCollider);
function _noopCollide(){ return 0; }
function _noopFriction(){}
var collideSphere = _COLLISION_OK ? _CC.collideSphere : _noopCollide;
var collideCapsule = _COLLISION_OK ? _CC.collideCapsule : _noopCollide;
var applyContactFriction = _COLLISION_OK ? _CC.applyContactFriction : _noopFriction;
var SelfCollider = _COLLISION_OK ? _CC.SelfCollider : (function(){ function N(){} N.prototype.collide = function(){ return 0; }; return N; })();
if (!_COLLISION_OK) _warn('[BANNON_WH_HAIR_STRANDS] BANNON_WH_COLLISION absent — strand collision disabled.');
/* ============================================================
   WESTERN HEART — Strand-level hair simulation (browser / Node)

   WHY THIS EXISTS (owner collision order 2026-11-09, Phase B2):
   the first Phase B proof was VACUOUS — measured in
   docs/proof/2026-11-09/megami-collision-strands/README.md §v1:
   the spring-bone driver (hair-spring.js) moves 19 guide BONES,
   but the visible hair is 174,406 vertices on 3,208 independent
   strand CARDS that no solver touched, and the bone chains were
   held to their animated pose by a 0.55 stiffness spring, so the
   tips never came within ~68 mm of the body. Collision was
   "proven" on trajectories that could not make contact.

   THIS MODULE fixes the structure, following the industry
   guide-strand model exactly as shipped in AMD TressFX
   (Hodes/Engel, "Hair in Tomb Raider", GDC): a modest number of
   GUIDE strands are simulated; every rendered vertex FOLLOWS a
   guide by a baked relative-frame binding. Here:

   - GUIDES come from the hair part itself: tools/collision/
     bake-strands.mjs extracts card centrelines from the actual
     GLB, picks ~200 guide centrelines by whole-path proximity,
     and binds all 174k card verts to guides with per-vertex
     relative frames (A = G^T C, offset in the vert's own card
     frame). The bake's bind round-trip gate reproduces every
     source vertex to 0.000 mm through THIS deform formula.
   - SIMULATION is Verlet + position-based dynamics (Jakobsen;
     Müller et al. 2007 "Position Based Dynamics"; XPBD,
     Macklin et al. 2016): gravity integrates freely, DISTANCE
     constraints preserve segment LENGTH ONLY — direction is
     never constrained, so strands DRAPE. There is deliberately
     NO stiffness-to-animated-pose term (that term is what made
     the v1 proof vacuous). A weak bend constraint (PBD bending,
     Müller et al. 2007 §3.5) at low stiffness keeps cards from
     folding into kinks; it resists curvature, not direction.
   - COLLISION is the shared core (game/js/collision.js):
     collideSphere / collideCapsule on posed analytic colliders
     + BodySDF.project for the torso volume, with
     applyContactFriction so strands REST and DRAG. The posed
     collision set has the same shape as hair-spring's
     collisionSetFromData() output, posed to plain arrays:
       { spheres: [{c:[x,y,z], r, friction}],
         capsules: [{a:[x,y,z], b:[x,y,z], r, friction}],
         sdf: { body: BodySDF, fromWorld: Float32Array(16)
                column-major, margin, friction } | null }
     r already includes the strand margin.
   - Roots are pinned to caller-supplied ANCHORS: per frame the
     caller passes the head-follow transform as a 4x4
     (column-major) mapping SIM space -> current anchor space is
     NOT used; instead the anchor is expressed directly: root
     world positions are computed as anchorM * bindRoot (bind
     roots are in part space; the caller folds the part's bind
     root matrix, the sunk-skin compensation, and the animated
     head motion into anchorM). Root FRAMES come from anchorM's
     rotation applied to the baked bind root frames, then RMFs
     are parallel-transported along each live polyline — the
     rotation-minimising frame propagation of the bake.

   Frames: everything simulates in ONE frame ("sim frame" = the
   stage/world frame the colliders are posed in). Bind data is
   in part space; setAnchor() takes bindToSim (the part root
   matrix at bind, incl. any presentation shift) once, and
   setHeadPose() takes the head's CURRENT matrix each frame;
   root targets = headPose * headBindInv * bindToSim * bindRoot.
   A static head therefore keeps roots exactly at bind.

   Three-free like collision.js: plain typed arrays, unit-tested
   in Node (hair-strands.test.mjs). The stage adapter converts
   three.js matrices to column-major Float32Arrays.
   ============================================================ */

/* ---------- tiny mat helpers (column-major 4x4 / 3x3) ---------- */
function m4MulV(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}
function m4RotV(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z,
    m[1] * x + m[5] * y + m[9] * z,
    m[2] * x + m[6] * y + m[10] * z,
  ];
}
function m4Mul(a, b) { // a*b, column-major
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function m4Invert(m) { // affine inverse (rotation orthonormal-ish)
  const o = new Float64Array(16);
  // transpose of the 3x3 (assumes orthonormal rotation part)
  o[0] = m[0]; o[1] = m[4]; o[2] = m[8];
  o[4] = m[1]; o[5] = m[5]; o[6] = m[9];
  o[8] = m[2]; o[9] = m[6]; o[10] = m[10];
  const tx = m[12], ty = m[13], tz = m[14];
  o[12] = -(o[0] * tx + o[4] * ty + o[8] * tz);
  o[13] = -(o[1] * tx + o[5] * ty + o[9] * tz);
  o[14] = -(o[2] * tx + o[6] * ty + o[10] * tz);
  o[15] = 1;
  return o;
}
const IDENTITY16 = () => { const m = new Float64Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };

class StrandHairSystem {
  /* header: parsed megami-strands.json; bin: ArrayBuffer of the
     .bin (blocks: guideIdx u16 | s f32 | off 3xf32 | relA 9xf32).
     opts: { gravity [0,-9.8,0], damping 0..1 (velocity kept per
     substep ~0.98 typ), substeps (default 3), iterations (PBD
     constraint iterations per substep, default 6), bendStiffness
     0..1 (default 0.15), selfCollide: metres or 0 (default 0),
     collision: bool (default true) } */
  constructor(header, bin, opts = {}) {
    this.header = header;
    this.guides = header.guides;
    this.G = this.guides.length;
    const NV = header.counts.verts;
    this.NV = NV;
    const u16 = new Uint16Array(bin, 0, NV);
    const f32s = new Float32Array(bin, NV * 2, NV);
    const f32o = new Float32Array(bin, NV * 2 + NV * 4, NV * 3);
    const f32a = new Float32Array(bin, NV * 2 + NV * 4 + NV * 12, NV * 9);
    this.bGuide = u16; this.bS = f32s; this.bOff = f32o; this.bA = f32a;

    // particle layout: guides concatenated
    this.gStart = new Int32Array(this.G);
    this.gCount = new Int32Array(this.G);
    let P = 0;
    this.bindPts = [];   // per guide: Float64Array points (part space)
    this.restLen = [];   // per guide: Float64Array segment lengths
    this.rootFrameBind = []; // per guide {T,N,B} arrays (part space)
    for (let g = 0; g < this.G; g++) {
      const pts = this.guides[g].points;
      this.gStart[g] = P; this.gCount[g] = pts.length;
      const bp = new Float64Array(pts.length * 3);
      pts.forEach((p, i) => { bp[i * 3] = p[0]; bp[i * 3 + 1] = p[1]; bp[i * 3 + 2] = p[2]; });
      this.bindPts.push(bp);
      const rl = new Float64Array(pts.length - 1);
      for (let i = 0; i < rl.length; i++) {
        rl[i] = Math.hypot(bp[(i + 1) * 3] - bp[i * 3], bp[(i + 1) * 3 + 1] - bp[i * 3 + 1], bp[(i + 1) * 3 + 2] - bp[i * 3 + 2]);
      }
      this.restLen.push(rl);
      const rf = this.guides[g].rootFrame;
      this.rootFrameBind.push({ T: rf.T, N: rf.N, B: rf.B });
      P += pts.length;
    }
    this.P = P;
    this.pos = new Float64Array(P * 3);
    this.prev = new Float64Array(P * 3);
    this.invMass = new Float64Array(P).fill(1);
    for (let g = 0; g < this.G; g++) this.invMass[this.gStart[g]] = 0; // roots pinned
    // FRINGE RULE: guides with <=3 particles are bang wisps / cap
    // fringe — at 15-30 mm segment scale they have no meaningful
    // drape, and a single free particle inside a collider volume
    // gets teleported to the collider surface, stretching every
    // bound card (measured on the real bake: 155 mm snap on a
    // 2-particle guide). Pin them fully to the head anchor: they
    // move rigidly with the head, exactly like production fringe.
    this.fringeGuides = 0;
    for (let g = 0; g < this.G; g++) {
      if (this.gCount[g] <= 3) {
        this.fringeGuides++;
        for (let k = 0; k < this.gCount[g]; k++) this.invMass[this.gStart[g] + k] = 0;
      }
    }
    // SCALP-ATTACH RULE: when the bake ships header.bindSdf (bind
    // signed distance of every particle against the body SDF), a
    // particle authored within scalpAttachDist of the body surface
    // is ATTACHED along the scalp — cap/weave anchoring (the
    // HAIR-FIT STANDARD's attachment model; TressFX follow-strand
    // attach points). Endpoint-only guides cannot represent
    // up-swept strands that lie ON the head: unattached, they
    // swing off the scalp and drag their bound cards through the
    // body (measured: guide 65's verts 86 mm inside after settle
    // with every particle outside the SDF). Attached particles
    // are pinned to the head anchor like roots.
    this.attachDist = opts.scalpAttachDist ?? 0.012;
    this.attachedParticles = 0;
    this.pinned = new Uint8Array(P);
    for (let i = 0; i < P; i++) if (this.invMass[i] === 0) this.pinned[i] = 1;
    if (Array.isArray(header.bindSdf) && header.bindSdf.length === P) {
      for (let i = 0; i < P; i++) {
        if (this.invMass[i] !== 0 && header.bindSdf[i] < this.attachDist) {
          this.invMass[i] = 0; this.pinned[i] = 1; this.attachedParticles++;
        }
      }
    }

    this.gravity = opts.gravity || [0, -9.8, 0];
    this.damping = opts.damping ?? 0.985;
    this.substeps = opts.substeps ?? 3;
    this.iterations = opts.iterations ?? 6;
    this.bendStiffness = opts.bendStiffness ?? 0.15;
    this.collisionEnabled = opts.collision !== false;
    this.collision = null; // posed set, set via setCollision()
    this.selfCollideDist = opts.selfCollide || 0;
    this.selfCollider = this.selfCollideDist > 0 ? new SelfCollider(this.selfCollideDist) : null;
    this.selfSkip = null;
    if (this.selfCollider) {
      this.selfSkip = new Set();
      for (let g = 0; g < this.G; g++) {
        const st = this.gStart[g], cn = this.gCount[g];
        for (let k = 0; k < cn - 1; k++) this.selfSkip.add((st + k) + '_' + (st + k + 1));
        for (let k = 0; k < cn - 2; k++) this.selfSkip.add((st + k) + '_' + (st + k + 2));
      }
    }

    // frame buffers (per particle T and N; B = T x N on the fly)
    this.frT = new Float64Array(P * 3);
    this.frN = new Float64Array(P * 3);
    // anchor transforms
    this.bindToSim = IDENTITY16();
    this.headBind = IDENTITY16();     // head matrix at bind (sim frame)
    this.headPose = IDENTITY16();     // head matrix now (sim frame)
    this._rootM = IDENTITY16();       // headPose * inv(headBind) * bindToSim
    this.time = 0;
    this.initialized = false;
  }

  /* bindToSim: part-space -> sim frame at bind (part root
     matrixWorld incl. presentation shifts). headBindM: the head
     anchor's matrix at bind IN SIM FRAME. Call once. */
  setAnchor(bindToSim, headBindM) {
    this.bindToSim = Float64Array.from(bindToSim);
    this.headBind = Float64Array.from(headBindM);
    this.headPose = Float64Array.from(headBindM);
    this._updateRootM();
    this.resetToBind();
  }
  setHeadPose(headPoseM) {
    this.headPose = Float64Array.from(headPoseM);
    this._updateRootM();
  }
  _updateRootM() {
    this._rootM = m4Mul(m4Mul(this.headPose, m4Invert(this.headBind)), this.bindToSim);
  }

  /* Place all particles at their bind positions mapped to sim
     frame (pos = prev, zero velocity). */
  resetToBind() {
    const m = this.bindToSim;
    for (let g = 0; g < this.G; g++) {
      const bp = this.bindPts[g], st = this.gStart[g], cn = this.gCount[g];
      for (let k = 0; k < cn; k++) {
        const r = m4MulV(m, bp[k * 3], bp[k * 3 + 1], bp[k * 3 + 2]);
        const gi = (st + k) * 3;
        this.pos[gi] = r[0]; this.pos[gi + 1] = r[1]; this.pos[gi + 2] = r[2];
        this.prev[gi] = r[0]; this.prev[gi + 1] = r[1]; this.prev[gi + 2] = r[2];
      }
    }
    this.initialized = true;
  }

  setCollision(posedSet) { this.collision = posedSet; }

  _pinRoots() {
    const m = this._rootM;
    for (let g = 0; g < this.G; g++) {
      const bp = this.bindPts[g], st = this.gStart[g], cn = this.gCount[g];
      // every PINNED particle (roots, fringe guides, scalp-attached)
      // is placed by the head-follow root matrix: pos = rootM*bind.
      for (let k = 0; k < cn; k++) {
        if (!this.pinned[st + k]) continue;
        const r = m4MulV(m, bp[k * 3], bp[k * 3 + 1], bp[k * 3 + 2]);
        const gi = (st + k) * 3;
        this.pos[gi] = r[0]; this.pos[gi + 1] = r[1]; this.pos[gi + 2] = r[2];
        this.prev[gi] = r[0]; this.prev[gi + 1] = r[1]; this.prev[gi + 2] = r[2];
      }
    }
  }

  /* Advance the simulation by dt seconds (frame dt; split into
     substeps internally). Deterministic for fixed dt. */
  step(dt) {
    if (!this.initialized) this.resetToBind();
    const sub = Math.max(1, this.substeps | 0);
    const h = dt / sub;
    const [gx, gy, gz] = this.gravity;
    const damp = Math.pow(this.damping, 1 / sub);
    const pos = this.pos, prev = this.prev, invM = this.invMass;
    const p3 = [0, 0, 0], pr3 = [0, 0, 0], n3 = [0, 0, 0];
    for (let s = 0; s < sub; s++) {
      this._pinRoots();
      // verlet integrate (roots have invMass 0 but are pinned anyway)
      for (let i = 0; i < this.P; i++) {
        if (invM[i] === 0) continue;
        const i3 = i * 3;
        const vx = (pos[i3] - prev[i3]) * damp, vy = (pos[i3 + 1] - prev[i3 + 1]) * damp, vz = (pos[i3 + 2] - prev[i3 + 2]) * damp;
        prev[i3] = pos[i3]; prev[i3 + 1] = pos[i3 + 1]; prev[i3 + 2] = pos[i3 + 2];
        pos[i3] += vx + gx * h * h; pos[i3 + 1] += vy + gy * h * h; pos[i3 + 2] += vz + gz * h * h;
      }
      // constraint iterations: distance (length only) + bend + collision
      for (let it = 0; it < this.iterations; it++) {
        this._pinRoots();
        this._solveDistance();
        if (this.bendStiffness > 0) this._solveBend();
        if (this.collisionEnabled && this.collision) this._collideAll(p3, pr3, n3);
        if (this.selfCollider && it === this.iterations - 1) {
          const posF = Float32Array.from(pos);
          this.selfCollider.collide(posF, Float32Array.from(invM), this.selfSkip, 1);
          pos.set(posF);
        }
      }
      this._pinRoots();
    }
    this.time += dt;
  }

  _solveDistance() {
    const pos = this.pos, invM = this.invMass;
    for (let g = 0; g < this.G; g++) {
      const st = this.gStart[g], cn = this.gCount[g], rl = this.restLen[g];
      for (let k = 0; k < cn - 1; k++) {
        const i = st + k, j = i + 1, i3 = i * 3, j3 = j * 3;
        const wi = invM[i], wj = invM[j], w = wi + wj;
        if (w === 0) continue;
        let dx = pos[j3] - pos[i3], dy = pos[j3 + 1] - pos[i3 + 1], dz = pos[j3 + 2] - pos[i3 + 2];
        const d = Math.hypot(dx, dy, dz);
        if (d < 1e-12) continue;
        const diff = (d - rl[k]) / d / w;
        dx *= diff; dy *= diff; dz *= diff;
        pos[i3] += dx * wi; pos[i3 + 1] += dy * wi; pos[i3 + 2] += dz * wi;
        pos[j3] -= dx * wj; pos[j3 + 1] -= dy * wj; pos[j3 + 2] -= dz * wj;
      }
    }
  }

  _solveBend() {
    // PBD bending constraint (Müller et al. 2007 §3.5 form):
    // rest = straight continuation; pull particle k+2 toward the
    // point at rest distance from k projected — implemented as a
    // weak distance constraint between k and k+2 with rest length
    // rl[k]+rl[k+1] scaled by bendStiffness application factor.
    const pos = this.pos, invM = this.invMass, stf = this.bendStiffness;
    for (let g = 0; g < this.G; g++) {
      const st = this.gStart[g], cn = this.gCount[g], rl = this.restLen[g];
      for (let k = 0; k < cn - 2; k++) {
        const i = st + k, j = i + 2, i3 = i * 3, j3 = j * 3;
        const wi = invM[i], wj = invM[j], w = wi + wj;
        if (w === 0) continue;
        const rest = rl[k] + rl[k + 1];
        let dx = pos[j3] - pos[i3], dy = pos[j3 + 1] - pos[i3 + 1], dz = pos[j3 + 2] - pos[i3 + 2];
        const d = Math.hypot(dx, dy, dz);
        if (d < 1e-12 || d >= rest) continue; // only resist folding, never straighten past rest
        const diff = (d - rest) / d / w * stf;
        dx *= diff; dy *= diff; dz *= diff;
        pos[i3] += dx * wi; pos[i3 + 1] += dy * wi; pos[i3 + 2] += dz * wi;
        pos[j3] -= dx * wj; pos[j3 + 1] -= dy * wj; pos[j3 + 2] -= dz * wj;
      }
    }
  }

  /* Collision resolution per particle: DEEPEST-PROJECTION-WINS.
     Every collider is evaluated against the particle's ORIGINAL
     position; only the single deepest penetration is projected,
     with friction applied once using that collider's normal.
     Sequential projection against OVERLAPPING colliders ping-pongs
     a trapped particle between facing surfaces and the distance
     constraints convert the ping-pong into a slingshot (measured:
     13 m/s with the fitted r=0.2434 Spine2->Neck capsule overlapping
     Neck->Head at a guide root particle). Deepest-wins is the
     production cloth/hair practice for coincident colliders and is
     order-independent. The SDF competes by its penetration depth
     (margin - sample). */
  _collideAll(p3, pr3, n3) {
    const set = this.collision;
    const pos = this.pos, prev = this.prev;
    const spheres = set.spheres || [], capsules = set.capsules || [];
    const cand = [0, 0, 0], cn = [0, 0, 0], tn = [0, 0, 0];
    for (let i = 0; i < this.P; i++) {
      if (this.invMass[i] === 0) continue;
      const i3 = i * 3;
      const ox = pos[i3], oy = pos[i3 + 1], oz = pos[i3 + 2];
      let bestDepth = 0, bestFriction = 0.35, hasBest = false;
      p3[0] = ox; p3[1] = oy; p3[2] = oz;
      for (const sp of spheres) {
        p3[0] = ox; p3[1] = oy; p3[2] = oz;
        const d = collideSphere(p3, sp.c, sp.r, tn);
        if (d > bestDepth) {
          bestDepth = d; bestFriction = sp.friction ?? 0.35; hasBest = true;
          cand[0] = p3[0]; cand[1] = p3[1]; cand[2] = p3[2];
          cn[0] = tn[0]; cn[1] = tn[1]; cn[2] = tn[2];
        }
      }
      for (const cp of capsules) {
        p3[0] = ox; p3[1] = oy; p3[2] = oz;
        const d = collideCapsule(p3, cp.a, cp.b, cp.r, tn);
        if (d > bestDepth) {
          bestDepth = d; bestFriction = cp.friction ?? 0.35; hasBest = true;
          cand[0] = p3[0]; cand[1] = p3[1]; cand[2] = p3[2];
          cn[0] = tn[0]; cn[1] = tn[1]; cn[2] = tn[2];
        }
      }
      if (set.sdf) {
        const m = set.sdf.fromWorld;
        const lx = m[0] * ox + m[4] * oy + m[8] * oz + m[12];
        const ly = m[1] * ox + m[5] * oy + m[9] * oz + m[13];
        const lz = m[2] * ox + m[6] * oy + m[10] * oz + m[14];
        const margin = set.sdf.margin || 0;
        const sd = set.sdf.body.sample(lx, ly, lz);
        const pen = margin - sd;
        if (pen > bestDepth) {
          p3[0] = lx; p3[1] = ly; p3[2] = lz;
          const resolved = set.sdf.body.project(p3, margin);
          if (resolved > 0) {
            const w = set.sdf.toWorld;
            cand[0] = w[0] * p3[0] + w[4] * p3[1] + w[8] * p3[2] + w[12];
            cand[1] = w[1] * p3[0] + w[5] * p3[1] + w[9] * p3[2] + w[13];
            cand[2] = w[2] * p3[0] + w[6] * p3[1] + w[10] * p3[2] + w[14];
            const g = [0, 0, 0];
            set.sdf.body.gradient(lx, ly, lz, g);
            const gw = [
              w[0] * g[0] + w[4] * g[1] + w[8] * g[2],
              w[1] * g[0] + w[5] * g[1] + w[9] * g[2],
              w[2] * g[0] + w[6] * g[1] + w[10] * g[2],
            ];
            const gl = Math.hypot(gw[0], gw[1], gw[2]);
            if (gl > 1e-9) { cn[0] = gw[0] / gl; cn[1] = gw[1] / gl; cn[2] = gw[2] / gl; }
            else { cn[0] = cand[0] - ox; cn[1] = cand[1] - oy; cn[2] = cand[2] - oz; const cl = Math.hypot(cn[0], cn[1], cn[2]) || 1; cn[0] /= cl; cn[1] /= cl; cn[2] /= cl; }
            bestDepth = pen; bestFriction = set.sdf.friction ?? 0.35; hasBest = true;
          }
        }
      }
      if (hasBest) {
        p3[0] = cand[0]; p3[1] = cand[1]; p3[2] = cand[2];
        pr3[0] = prev[i3]; pr3[1] = prev[i3 + 1]; pr3[2] = prev[i3 + 2];
        n3[0] = cn[0]; n3[1] = cn[1]; n3[2] = cn[2];
        applyContactFriction(p3, pr3, n3, bestFriction);
        pos[i3] = p3[0]; pos[i3 + 1] = p3[1]; pos[i3 + 2] = p3[2];
        prev[i3] = pr3[0]; prev[i3 + 1] = pr3[1]; prev[i3 + 2] = pr3[2];
      }
    }
  }

  /* Frames per particle. POINT frames, matching the bake exactly:
     T at particle k uses the CENTRED difference (segments k-1,k)
     — the bake's rmfFrames; then N is parallel-transported along
     those tangents (Rodrigues form, same as the bake). Root frame:
     the baked bind root frame carried by the root matrix — at
     bind this reproduces the bake's frames to float precision
     (gated in the unit tests against the real bake + GLB). */
  _computeFrames() {
    const pos = this.pos;
    const m = this._rootM;
    for (let g = 0; g < this.G; g++) {
      const st = this.gStart[g], cn = this.gCount[g];
      const rf = this.rootFrameBind[g];
      let Tx = 0, Ty = 0, Tz = 0, Nx = 0, Ny = 0, Nz = 0;
      let pTx = 0, pTy = 0, pTz = 0; // previous tangent (transport)
      for (let k = 0; k < cn; k++) {
        const gi = st + k, g3 = gi * 3;
        // centred-difference tangent at this particle
        const ia = (st + Math.max(0, k - 1)) * 3, ib = (st + Math.min(cn - 1, k + 1)) * 3;
        let ux = pos[ib] - pos[ia], uy = pos[ib + 1] - pos[ia + 1], uz = pos[ib + 2] - pos[ia + 2];
        const ul = Math.hypot(ux, uy, uz);
        if (ul > 1e-12) { ux /= ul; uy /= ul; uz /= ul; } else { ux = pTx; uy = pTy; uz = pTz; }
        if (k === 0) {
          // seed N from the baked root frame rotated by rootM
          const nB = m4RotV(m, rf.N[0], rf.N[1], rf.N[2]);
          Nx = nB[0]; Ny = nB[1]; Nz = nB[2];
          const d = Nx * ux + Ny * uy + Nz * uz;
          Nx -= d * ux; Ny -= d * uy; Nz -= d * uz;
          const nl = Math.hypot(Nx, Ny, Nz);
          if (nl > 1e-9) { Nx /= nl; Ny /= nl; Nz /= nl; } else { Nx = 1; Ny = 0; Nz = 0; }
        } else {
          // parallel transport N by the rotation prevT -> T (bake form)
          let ax = pTy * uz - pTz * uy, ay = pTz * ux - pTx * uz, az = pTx * uy - pTy * ux;
          const s = Math.hypot(ax, ay, az), co = pTx * ux + pTy * uy + pTz * uz;
          if (s >= 1e-9) {
            ax /= s; ay /= s; az /= s;
            const ang = Math.atan2(s, co), sn = Math.sin(ang), cs = Math.cos(ang);
            const kd = ax * Nx + ay * Ny + az * Nz;
            const kx = ay * Nz - az * Ny, ky = az * Nx - ax * Nz, kz = ax * Ny - ay * Nx;
            Nx += kx * sn + ax * kd * (1 - cs);
            Ny += ky * sn + ay * kd * (1 - cs);
            Nz += kz * sn + az * kd * (1 - cs);
          }
          const d = Nx * ux + Ny * uy + Nz * uz;
          Nx -= d * ux; Ny -= d * uy; Nz -= d * uz;
          const nl = Math.hypot(Nx, Ny, Nz) || 1e-12;
          Nx /= nl; Ny /= nl; Nz /= nl;
        }
        Tx = ux; Ty = uy; Tz = uz;
        pTx = Tx; pTy = Ty; pTz = Tz;
        this.frT[g3] = Tx; this.frT[g3 + 1] = Ty; this.frT[g3 + 2] = Tz;
        this.frN[g3] = Nx; this.frN[g3 + 1] = Ny; this.frN[g3 + 2] = Nz;
      }
    }
  }

  /* Write deformed strand vertex positions (SIM frame) into
     out (Float32Array, NV*3, bake vert order). The stage converts
     sim -> geometry space with the inverse part-root matrix.
     Formula identical to the bake's deformVert:
       pos = P_g(s) + Frame_g(s) * (relA * off). */
  deform(out) {
    this._computeFrames();
    const pos = this.pos, frT = this.frT, frN = this.frN;
    const { bGuide, bS, bOff, bA } = this;
    for (let v = 0; v < this.NV; v++) {
      const g = bGuide[v];
      const st = this.gStart[g], cn = this.gCount[g];
      const s = Math.min(bS[v], cn - 1);
      const i = Math.min(Math.floor(s), Math.max(0, cn - 2));
      const f = Math.min(1, Math.max(0, s - i));
      const gi = st + i, gj = gi + 1, g3 = gi * 3, h3 = gj * 3;
      const Px = pos[g3] + (pos[h3] - pos[g3]) * f;
      const Py = pos[g3 + 1] + (pos[h3 + 1] - pos[g3 + 1]) * f;
      const Pz = pos[g3 + 2] + (pos[h3 + 2] - pos[g3 + 2]) * f;
      // frame lerp (T,N), B = T x N after orthonormalization
      let Tx = frT[g3] + (frT[h3] - frT[g3]) * f, Ty = frT[g3 + 1] + (frT[h3 + 1] - frT[g3 + 1]) * f, Tz = frT[g3 + 2] + (frT[h3 + 2] - frT[g3 + 2]) * f;
      let tl = Math.hypot(Tx, Ty, Tz) || 1e-12; Tx /= tl; Ty /= tl; Tz /= tl;
      let Nx = frN[g3] + (frN[h3] - frN[g3]) * f, Ny = frN[g3 + 1] + (frN[h3 + 1] - frN[g3 + 1]) * f, Nz = frN[g3 + 2] + (frN[h3 + 2] - frN[g3 + 2]) * f;
      const dn = Nx * Tx + Ny * Ty + Nz * Tz;
      Nx -= dn * Tx; Ny -= dn * Ty; Nz -= dn * Tz;
      const nl = Math.hypot(Nx, Ny, Nz) || 1e-12; Nx /= nl; Ny /= nl; Nz /= nl;
      const Bx = Ty * Nz - Tz * Ny, By = Tz * Nx - Tx * Nz, Bz = Tx * Ny - Ty * Nx;
      const o3 = v * 3, a9 = v * 9;
      const ox = bOff[o3], oy = bOff[o3 + 1], oz = bOff[o3 + 2];
      const gx = bA[a9] * ox + bA[a9 + 1] * oy + bA[a9 + 2] * oz;
      const gy = bA[a9 + 3] * ox + bA[a9 + 4] * oy + bA[a9 + 5] * oz;
      const gz = bA[a9 + 6] * ox + bA[a9 + 7] * oy + bA[a9 + 8] * oz;
      out[o3] = Px + Tx * gx + Nx * gy + Bx * gz;
      out[o3 + 1] = Py + Ty * gx + Ny * gy + By * gz;
      out[o3 + 2] = Pz + Tz * gx + Nz * gy + Bz * gz;
    }
  }

  /* Particle positions (Float64Array, P*3, sim frame) — the
     guide-level truth used by tests and stage diagnostics. */
  particlePositions() { return this.pos; }
  particleCount() { return this.P; }
  guideStart(g) { return this.gStart[g]; }
  guideCount(g) { return this.gCount[g]; }
  guideRestLengths(g) { return this.restLen[g]; }
}

/* --- BANNON BINDING --- */
// TressFX-style guide-strand hair — a few hundred simulated guides deform every card vertex through baked relative-frame bindings.
var _stats = { installedAt: 0, systems: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, systems: _stats.systems,
    collisionOk: _COLLISION_OK,
    exports: ['StrandHairSystem', 'createSystem'] };
}

/* Baked data comes from tools/wh-physics/bake-strands.mjs (header JSON +
   .bin). Until a Bannon hair part is baked, there is nothing to load —
   createSystem validates its inputs and says so instead of throwing. */
function createSystem(header, bin, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!header || !Array.isArray(header.guides) || header.guides.length === 0) return _fail('bad-header');
    if (!header.counts || typeof header.counts.verts !== 'number') return _fail('bad-header-counts');
    if (!bin || (typeof ArrayBuffer === 'undefined' ? false : !(bin instanceof ArrayBuffer))) return _fail('bad-bin');
    var sys = new StrandHairSystem(header, bin, opts || {});
    _stats.systems++;
    return { ok: true, system: sys, guides: sys.G, particles: sys.P, fringeGuides: sys.fringeGuides, attachedParticles: sys.attachedParticles };
  }catch(e){ return _fail('create-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function syntheticBake(){
    var guides = [];
    for (var g = 0; g < 2; g++) {
      var pts = [];
      for (var k = 0; k < 4; k++) pts.push([g * 0.05, 1 - k * 0.03, 0]);
      guides.push({ points: pts, rootFrame: { T: [0, -1, 0], N: [1, 0, 0], B: [0, 0, 1] } });
    }
    var NV = 4;
    var header = { guides: guides, counts: { verts: NV } };
    var bin = new ArrayBuffer(NV * 54);
    var u16 = new Uint16Array(bin, 0, NV);
    var f32s = new Float32Array(bin, NV * 2, NV);
    var f32o = new Float32Array(bin, NV * 2 + NV * 4, NV * 3);
    var f32a = new Float32Array(bin, NV * 2 + NV * 4 + NV * 12, NV * 9);
    for (var v = 0; v < NV; v++) {
      u16[v] = v % 2;
      f32s[v] = 0.5 + v * 0.5;
      f32o[v * 3] = 0.01; f32o[v * 3 + 1] = 0; f32o[v * 3 + 2] = 0;
      f32a[v * 9] = 1; f32a[v * 9 + 4] = 1; f32a[v * 9 + 8] = 1;
    }
    return { header: header, bin: bin };
  }
  try{
    var bake = syntheticBake();
    var r = createSystem(bake.header, bake.bin, {});
    chk('createSystem accepts a valid bake', r.ok && r.guides === 2 && r.particles === 8,
      r.ok ? ('guides=' + r.guides + ' particles=' + r.particles) : r.reason);
  }catch(e){ chk('createSystem', false, String(e)); }
  try{
    var bake2 = syntheticBake();
    var sys = new StrandHairSystem(bake2.header, bake2.bin, {});
    var I = new Float64Array(16); I[0] = I[5] = I[10] = I[15] = 1;
    sys.setAnchor(I, I);
    var tip0 = sys.pos[(sys.guideStart(0) + 3) * 3 + 1];
    for (var i = 0; i < 30; i++) sys.step(1 / 60);
    var tip1 = sys.pos[(sys.guideStart(0) + 3) * 3 + 1];
    var finite = true;
    for (var j = 0; j < sys.P * 3; j++) if (!isFinite(sys.pos[j])) finite = false;
    // tip starts hanging straight down already; the check is stability +
    // the root never moved (pinned to the anchor).
    var rootY = sys.pos[sys.guideStart(0) * 3 + 1];
    chk('strands step stably, roots pinned', finite && Math.abs(rootY - 1) < 1e-9, 'rootY=' + rootY.toFixed(6) + ' tip ' + tip0.toFixed(3) + ' -> ' + tip1.toFixed(3));
  }catch(e){ chk('strand step', false, String(e)); }
  try{
    var bake3 = syntheticBake();
    var sys3 = new StrandHairSystem(bake3.header, bake3.bin, {});
    var I3 = new Float64Array(16); I3[0] = I3[5] = I3[10] = I3[15] = 1;
    sys3.setAnchor(I3, I3);
    sys3.step(1 / 60);
    var out = new Float32Array(4 * 3);
    sys3.deform(out);
    var finite3 = true;
    for (var j = 0; j < out.length; j++) if (!isFinite(out[j])) finite3 = false;
    chk('deform writes finite vertex positions', finite3, 'v0=[' + out[0].toFixed(3) + ',' + out[1].toFixed(3) + ',' + out[2].toFixed(3) + ']');
  }catch(e){ chk('deform', false, String(e)); }
  try{
    var bad = createSystem(null, null, {});
    chk('createSystem rejects a bad bake honestly', !bad.ok && bad.reason === 'bad-header', 'reason=' + bad.reason);
  }catch(e){ chk('createSystem bad input', false, String(e)); }
  try{
    chk('collision flag is honest', (_COLLISION_OK === !!(W.BANNON_WH_COLLISION && W.BANNON_WH_COLLISION.collideSphere)), 'collisionOk=' + _COLLISION_OK);
  }catch(e){ chk('collision flag', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  collisionOk: _COLLISION_OK,
  StrandHairSystem: StrandHairSystem,
  createSystem: createSystem,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_HAIR_STRANDS = NS;

})();
// === BANNON_WH_HAIR_STRANDS — END ===
// === BANNON_WH_HAIR_SPRING — BEGIN ===
// Spring-bone hair driver — VRM-style verlet chains discovered from the rig (Tekken SWG / DAZ / skin-weight evidence), gravity + wind + collision.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/hair-spring.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_HAIR_SPRING_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_HAIR_SPRING){ try{ console.warn('[BANNON_WH_HAIR_SPRING] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_HAIR_SPRING_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_HAIR_SPRING = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import * as THREE from 'three' + the collision.js import) --- */
/* THREE is a global in the Bannon engine (three.min.js, r128). Without it
   this module cannot run: install a stub, never throw at load. The
   collision core is soft: without it the legacy head-sphere colliders
   still work and opts.collision is ignored (flagged in selfTest). */
var _THREE_OK = false;
try{ _THREE_OK = (typeof THREE !== 'undefined') && !!THREE.Vector3; }catch(e){ _THREE_OK = false; }
if (!_THREE_OK) { try{ _THREE_OK = !!(W.THREE && W.THREE.Vector3); }catch(e){} }
if (!_THREE_OK) { _installStub('three-missing'); return; }
var _CC = W.BANNON_WH_COLLISION || null;
var _COLLISION_OK = !!(_CC && _CC.collideSphere && _CC.collideCapsule && _CC.applyContactFriction);
function _noopCollide(){ return 0; }
function _noopFriction(){}
var collideSphereFlat = _COLLISION_OK ? _CC.collideSphere : _noopCollide;
var collideCapsuleFlat = _COLLISION_OK ? _CC.collideCapsule : _noopCollide;
var applyContactFriction = _COLLISION_OK ? _CC.applyContactFriction : _noopFriction;
if (!_COLLISION_OK) _warn('[BANNON_WH_HAIR_SPRING] BANNON_WH_COLLISION absent — shared collision set disabled, legacy sphere colliders only.');
/* ============================================================
   WESTERN HEART — Spring-bone hair physics (browser / Three.js)

   WHY THIS EXISTS (owner order 2026-11-08): hair in Western Heart must
   be "rigged and active and alive with physics and reactions to gravity
   and wind" — for EVERY swappable hairstyle, not per-hair hacks.

   HOW THE SOURCE GAMES DO IT (what this mirrors):
   - Tekken 7 hair items (GRE teardown, pakchunk0 SK_CH_*_har_1p GLBs)
     carry the full character skeleton plus dedicated SWING bones:
     Lili's hair is weighted to 16 chains of `SWG_Hair_OPTnnn__swing`
     bones, Asuka's to `Hair_OPTnnn` chains, Heihachi's short hair to
     none (rigid — it follows the head, exactly like the game).
     In Tekken those swing bones are driven by the engine's physics
     asset (PA) spring simulation.
   - DAZ/Genesis hair (Parvati's Flora) is weighted to named section
     bones off the head (`back1>Back2`, `right1>Right2`,
     `bangsR_A1>BangsR_A2`, ...) — two-level chains with the same
     spring-joint semantics.
   - The SmutBase rigs use the same pattern again (backhair_0-2,
     AC_hair_A-D, hair01-hair06 chains).

   This module is the generic driver for that pattern — the industry-
   standard spring-bone solver (the VRM/UE "spring bone" formulation):
   every hair bone is a verlet particle at its tip, pulled by gravity
   and wind, held by a stiffness spring toward its animated (bind-
   relative) pose, distance-constrained to its parent, and pushed out
   of sphere colliders (head / shoulders). One system drives any hair
   part whose skeleton carries hair chains; rigid hair (no chains)
   simply follows the head bone, as in the source games.

   DISCOVERY (data-driven, no per-hair authoring):
   A bone is a hair bone when ANY of these hold:
     1. its name matches the source games' hair conventions
        (/hair/i, /^SWG_/ swing bones, DAZ section names), or
     2. it descends from a head bone, is actually weighted by the hair
        mesh (skinIndex scan), and is not a face/body bone (blocklist
        built from the held T7 + GZM skeletons: brows, eyelids, lips,
        jaw, nose, cheeks, tongue, ...).
   Chains run root->leaf from each hair bone whose parent is not one.
   End bones (`*end`, `*__null`) are chain tips, simulated as joints
   whose own tip extrapolates one segment further.

   WIRING: fighter-depth.js attaches one system per fighter at fight
   build and steps it in the frame loop; customization-consumer.js
   attaches one to every hair part it equips (stored on
   fighter.userData.whHairSprings). Registry entries may carry a
   `physics` block ({stiffness, drag, gravityPower, windScale}) —
   values below are the defaults.

   COLLISION (2026-11-09, owner collision order): the source
   games' spring solvers collide hair against the character's
   physics asset — fitted capsule/sphere colliders — plus a
   distance-field volume for the torso. opts.collision plugs in
   the shared collision core (game/js/collision.js): a posed
   capsule/sphere set fitted per character from the skinned bind
   pose (the PhAT pattern) and/or a baked BodySDF volume, with
   PBD friction so hair RESTS and DRAGS on shoulders instead of
   skating or sinking. Build one from baked data with
   collisionSetFromData(). Without opts.collision the legacy
   sphere colliders (opts.colliders, head-sphere default) apply,
   unchanged.

   DIVISION OF LABOUR with game/js/springbones.js (WHSpringBones):
   that system drives secondary motion on WH-AUTHORED rigs — breast /
   butt / belly / cloth chains and hair chains baked through the
   Blender Wiggle-2 pipeline, discovered by its jiggle name patterns.
   This system drives IMPORTED GAME HAIR (Tekken / DAZ / SmutBase
   bone conventions + skin-weight evidence) and adds the wind term
   the owner ordered. The two never write the same bone: discovery
   here refuses bones matching the authored-rig jiggle patterns
   (/jiggle|ponytail/i), which remain WHSpringBones' territory.
   ============================================================ */
const HAIR_NAME = /hair|swg_/i;
const DAZ_SECTION = /^(back|bangs|front|side|left|right|cap)\w*\d*$$/i;
const FACE_BLOCK = /mayu|eye|mabuta|lip|jaw|hana|hoho|chobo|bero|tongue|teeth|mouth|nose|brow|lid|cheek|ear_|labia|gaze|face|__offset|__group/i;
const HEAD_NAME = /^(head|neck)/i;

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();

const AUTHORED_JIGGLE = /jiggle|ponytail/i; // WHSpringBones territory — never claimed here

function isHairBoneByName(name) {
  if (!name) return false;
  if (FACE_BLOCK.test(name)) return false;
  if (AUTHORED_JIGGLE.test(name)) return false;
  if (HAIR_NAME.test(name)) return true;
  if (name === 'back') return false; // GZM spine helper, not a hair section
  return DAZ_SECTION.test(name);
}

function descendsFromHead(bone) {
  let p = bone.parent;
  while (p) { if (p.isBone && HEAD_NAME.test(p.name)) return true; p = p.parent; }
  return false;
}

/* Collect the set of joint indices actually used by a skinned mesh. */
function usedJointIndices(mesh) {
  const used = new Set();
  const attr = mesh.geometry && mesh.geometry.getAttribute('skinIndex');
  if (!attr) return used;
  for (let i = 0; i < attr.count; i++) {
    used.add(attr.getX(i)); used.add(attr.getY(i));
    used.add(attr.getZ(i)); used.add(attr.getW(i));
  }
  return used;
}
/* Discover hair chains under `root`.
   Returns [{ joints: [Bone, ...] }] root->leaf ordered. */
function discoverHairChains(root, opts = {}) {
  const chains = [];
  const hairBones = new Set();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton) return;
    const used = usedJointIndices(o);
    const bones = o.skeleton.bones;
    bones.forEach((bone, idx) => {
      if (FACE_BLOCK.test(bone.name)) return;
      if (!descendsFromHead(bone)) return;
      if (isHairBoneByName(bone.name)) { hairBones.add(bone); return; }
      if (AUTHORED_JIGGLE.test(bone.name)) return; // authored-rig chain: WHSpringBones owns it
      // Carrier bones (head / neck themselves) are weighted by every
      // hair cap and face mesh, but they are NOT hair joints — the head
      // must never be aimed by the solver. Only weighted non-carrier
      // descendants qualify by use.
      if (HEAD_NAME.test(bone.name)) return;
      if (used.has(idx)) hairBones.add(bone);
    });
  });
  // chains: start at hair bones whose parent is not a hair bone
  for (const bone of hairBones) {
    if (bone.parent && hairBones.has(bone.parent)) continue;
    // walk down: follow hair-bone children (branch = its own chain)
    const stack = [[bone, []]];
    while (stack.length) {
      const [cur, prefix] = stack.pop();
      const path = [...prefix, cur];
      const kids = (cur.children || []).filter((c) => c.isBone && hairBones.has(c));
      if (!kids.length) { chains.push(path); continue; }
      for (const k of kids) stack.push([k, path]);
    }
  }
  return chains.map((joints) => ({ joints }));
}

class HairJoint {
  constructor(bone, tipLocal, tipLen) {
    this.bone = bone;
    this.tipLocal = tipLocal;       // tip position in bone-local space (bind)
    this.tipLen = tipLen;           // |tipLocal|
    this.cur = new THREE.Vector3(); // world tip (simulated)
    this.prev = new THREE.Vector3();
    this.init = false;
  }
}
class HairSpringSystem {
  /* opts: { stiffness 0..1 (pull to animated pose per step at 60Hz),
             drag 0..1 (velocity kept), gravityPower (multiplier),
             gravity (Vector3, default (0,-9.8,0)),
             wind (Vector3 or fn(t)->Vector3), windScale,
             colliders: [{bone|name, radius, offset:Vector3}],
             maxDistance (LOD sleep distance), substeps } */
  constructor(root, opts = {}) {
    this.root = root;
    this.stiffness = opts.stiffness ?? 0.55;
    this.drag = opts.drag ?? 0.28;
    this.gravityPower = opts.gravityPower ?? 1.0;
    this.gravity = opts.gravity ? opts.gravity.clone() : new THREE.Vector3(0, -9.8, 0);
    this.wind = opts.wind || null;
    this.windScale = opts.windScale ?? 1.0;
    this.maxDistance = opts.maxDistance ?? 24;
    this.substeps = opts.substeps ?? 2;
    this.time = 0;
    this.chains = [];
    this.colliders = (opts.colliders || []).map((c) => ({ ...c, center: new THREE.Vector3() }));
    if (!opts.colliders) {
      // default: a head sphere on the first head-named bone we find
      let head = null;
      root.traverse((o) => { if (!head && o.isBone && /^head$$/i.test(o.name)) head = o; });
      if (head) this.colliders = [{ bone: head, radius: 0.115, offset: new THREE.Vector3(0, 0.03, 0), center: new THREE.Vector3() }];
    }
    // shared collision core set (see header): posed per substep
    this.collision = opts.collision || null;
    this._posedSpheres = [];   // {c:Vector3, r, friction}
    this._posedCapsules = [];  // {a:Vector3, b:Vector3, r, friction}
    this._sdfToWorld = new THREE.Matrix4();
    this._sdfFromWorld = new THREE.Matrix4();
    const found = discoverHairChains(root, opts);
    root.updateMatrixWorld(true);
    for (const { joints } of found) {
      const chain = [];
      joints.forEach((bone, i) => {
        const next = joints[i + 1];
        let tipLocal, tipLen;
        if (next) {
          tipLocal = next.position.clone();
          tipLen = tipLocal.length();
        } else {
          // end joint: extrapolate along its own bind direction
          const parent = joints[i - 1];
          if (parent) {
            tipLocal = bone.position.clone();
            tipLen = Math.max(tipLocal.length(), 0.02);
            tipLocal.normalize().multiplyScalar(tipLen);
          } else {
            tipLocal = new THREE.Vector3(0, -0.05, 0); tipLen = 0.05;
          }
        }
        chain.push(new HairJoint(bone, tipLocal, tipLen));
      });
      if (chain.length) this.chains.push(chain);
    }
    this.count = this.chains.reduce((n, c) => n + c.length, 0);
  }

  get active() { return this.count > 0; }

  _colliderCenters() {
    for (const c of this.colliders) {
      const src = c.bone || (c.name ? this.root.getObjectByName(c.name) : null);
      if (!src) continue;
      src.getWorldPosition(c.center);
      if (c.offset) c.center.add(c.offset);
    }
  }

  /* dt seconds; env: { cameraPos } for LOD. Call AFTER the pose
     (animation / socket attach) has been applied for this frame. */
  update(dt, env = {}) {
    if (!this.active) return;
    if (env.wind !== undefined) this.wind = env.wind;
    if (env.cameraPos && this.root.getWorldPosition(tmpA).distanceTo(env.cameraPos) > this.maxDistance) return;
    dt = Math.min(dt, 1 / 30);
    const steps = this.substeps;
    const h = dt / steps;
    for (let s = 0; s < steps; s++) { this.time += h; this._step(h); }
  }

  /* Pose the shared collision set for this substep: capsule end
     points and sphere centres follow their bones (which may live
     on the BODY's skeleton — colliders are world-space); the SDF
     frame follows its bone from its bind pose. */
  _poseCollision() {
    const set = this.collision;
    if (!set) return;
    this._posedSpheres.length = 0;
    this._posedCapsules.length = 0;
    for (const s of set.spheres || []) {
      const c = s.bone.getWorldPosition(new THREE.Vector3());
      if (s.offset) c.add(tmpA.copy(s.offset).applyQuaternion(s.bone.getWorldQuaternion(tmpQ)));
      this._posedSpheres.push({ c, r: s.radius + (s.margin || 0), friction: s.friction ?? 0.35 });
    }
    for (const cp of set.capsules || []) {
      const a = cp.boneA.getWorldPosition(new THREE.Vector3());
      const b = cp.boneB.getWorldPosition(new THREE.Vector3());
      this._posedCapsules.push({ a, b, r: cp.radius + (cp.margin || 0), friction: cp.friction ?? 0.35 });
    }
    if (set.sdf) {
      this._sdfToWorld.copy(set.sdf.bone.matrixWorld).multiply(set.sdf.bindInv);
      this._sdfFromWorld.copy(this._sdfToWorld).invert();
    }
  }

  /* Collide one joint's simulated tip against the posed set:
     projection + PBD friction (resting contact). */
  _collideJoint(j) {
    const set = this.collision;
    const p = [j.cur.x, j.cur.y, j.cur.z];
    const prev = [j.prev.x, j.prev.y, j.prev.z];
    const n = [0, 0, 0];
    let touched = false;
    for (const s of this._posedSpheres) {
      if (collideSphereFlat(p, [s.c.x, s.c.y, s.c.z], s.r, n) > 0) {
        applyContactFriction(p, prev, n, s.friction); touched = true;
      }
    }
    for (const cp of this._posedCapsules) {
      if (collideCapsuleFlat(p, [cp.a.x, cp.a.y, cp.a.z], [cp.b.x, cp.b.y, cp.b.z], cp.r, n) > 0) {
        applyContactFriction(p, prev, n, cp.friction); touched = true;
      }
    }
    if (set.sdf) {
      tmpA.set(p[0], p[1], p[2]).applyMatrix4(this._sdfFromWorld);
      const lp = [tmpA.x, tmpA.y, tmpA.z];
      const depth = set.sdf.body.project(lp, set.sdf.margin || 0, 2);
      if (depth > 0) {
        tmpA.set(lp[0], lp[1], lp[2]).applyMatrix4(this._sdfToWorld);
        n[0] = tmpA.x - p[0]; n[1] = tmpA.y - p[1]; n[2] = tmpA.z - p[2];
        const nl = Math.hypot(n[0], n[1], n[2]);
        if (nl > 1e-9) { n[0] /= nl; n[1] /= nl; n[2] /= nl; }
        p[0] = tmpA.x; p[1] = tmpA.y; p[2] = tmpA.z;
        applyContactFriction(p, prev, n, set.sdf.friction ?? 0.35);
        touched = true;
      }
    }
    if (touched) {
      j.cur.set(p[0], p[1], p[2]);
      j.prev.set(prev[0], prev[1], prev[2]);
    }
  }

  _step(h) {
    const wind = typeof this.wind === 'function' ? this.wind(this.time) : this.wind;
    this._colliderCenters();
    this._poseCollision();
    for (const chain of this.chains) {
      for (const j of chain) {
        const bone = j.bone;
        bone.updateWorldMatrix(true, false);
        const jointWorld = bone.getWorldPosition(tmpA);
        // animated target tip (where the pose alone would put it)
        const target = tmpB.copy(j.tipLocal).applyQuaternion(bone.getWorldQuaternion(tmpQ)).add(jointWorld);
        if (!j.init) { j.cur.copy(target); j.prev.copy(target); j.init = true; }
        // verlet integration
        const vx = (j.cur.x - j.prev.x) * (1 - this.drag);
        const vy = (j.cur.y - j.prev.y) * (1 - this.drag);
        const vz = (j.cur.z - j.prev.z) * (1 - this.drag);
        j.prev.copy(j.cur);
        j.cur.x += vx + (this.gravity.x * this.gravityPower + (wind ? wind.x * this.windScale : 0)) * h * h;
        j.cur.y += vy + (this.gravity.y * this.gravityPower + (wind ? wind.y * this.windScale : 0)) * h * h;
        j.cur.z += vz + (this.gravity.z * this.gravityPower + (wind ? wind.z * this.windScale : 0)) * h * h;
        // stiffness spring toward the animated pose
        j.cur.lerp(target, this.stiffness);
        // distance constraint to the joint origin
        tmpC.copy(j.cur).sub(jointWorld);
        const d = tmpC.length() || 1e-6;
        j.cur.copy(jointWorld).addScaledVector(tmpC, j.tipLen / d);
        // collision: shared core set when supplied, else the
        // legacy sphere colliders
        if (this.collision) {
          this._collideJoint(j);
        } else {
          for (const c of this.colliders) {
            tmpC.copy(j.cur).sub(c.center);
            const cd = tmpC.length();
            if (cd > 1e-6 && cd < c.radius) j.cur.copy(c.center).addScaledVector(tmpC, c.radius / cd);
          }
        }
        // aim the bone at its simulated tip
        const curDir = tmpC.copy(j.cur).sub(jointWorld).normalize();
        const restDir = tmpB.copy(j.tipLocal).normalize().applyQuaternion(bone.getWorldQuaternion(tmpQ));
        tmpQ2.setFromUnitVectors(restDir, curDir);
        const newWorld = tmpQ2.multiply(bone.getWorldQuaternion(tmpQ));
        const parent = bone.parent;
        if (parent && parent.isBone) {
          parent.getWorldQuaternion(tmpQ);
          bone.quaternion.copy(tmpQ.invert().multiply(newWorld));
        } else {
          bone.quaternion.copy(newWorld);
        }
        bone.updateWorldMatrix(false, false);
      }
    }
  }
}

/* Attach a spring system to any loaded part/character root.
   Returns null for rigid hair (no chains) — the correct source-game
   behaviour for short/rigid styles. Fail-silent by design: physics
   must never break a fight or a suite session. */
function attachHairPhysics(root, opts = {}) {
  try {
    const sys = new HairSpringSystem(root, opts);
    return sys.active ? sys : null;
  } catch (e) {
    console.warn('[WH-HAIR] attachHairPhysics failed:', e && e.message || e);
    return null;
  }
}

/* Build a live collision set (for opts.collision) from baked
   per-character data — the JSON written by
   tools/collision/bake-collision.mjs plus a loaded BodySDF.
   `bodyRoot` is the BODY's scene root (collider bones live there,
   not on the hair part). Call in bind pose: the SDF frame's bind
   inverse is captured from the frame bone's current world matrix.
   Returns null when a named bone is missing (fail-silent, like
   attach) — a character without baked data simply gets no set. */
function collisionSetFromData(bodyRoot, data, sdfBody) {
  try {
    const bone = (name) => bodyRoot.getObjectByName(name);
    const spheres = [], capsules = [];
    for (const s of data.spheres || []) {
      const b = bone(s.bone);
      if (!b) return null;
      spheres.push({
        bone: b,
        offset: s.offset ? new THREE.Vector3(...s.offset) : undefined,
        radius: s.radius, margin: s.margin || 0, friction: s.friction,
      });
    }
    for (const c of data.capsules || []) {
      const a = bone(c.boneA), b = bone(c.boneB);
      if (!a || !b) return null;
      capsules.push({ boneA: a, boneB: b, radius: c.radius, margin: c.margin || 0, friction: c.friction });
    }
    let sdf = null;
    if (data.sdf && sdfBody) {
      const frame = bone(data.sdf.frameBone);
      if (!frame) return null;
      bodyRoot.updateMatrixWorld(true);
      const bindInv = frame.matrixWorld.clone().invert();
      sdf = { body: sdfBody, bone: frame, bindInv, margin: data.sdf.margin || 0, friction: data.sdf.friction };
    }
    return { spheres, capsules, sdf };
  } catch (e) {
    console.warn('[WH-HAIR] collisionSetFromData failed:', e && e.message || e);
    return null;
  }
}

/* --- BANNON BINDING --- */
// Spring-bone hair driver — VRM-style verlet chains discovered from the rig (Tekken SWG / DAZ / skin-weight evidence), gravity + wind + collision.
var _stats = { installedAt: 0, attached: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, attached: _stats.attached,
    collisionOk: _COLLISION_OK,
    exports: ['discoverHairChains', 'HairSpringSystem', 'attachHairPhysics', 'attach', 'collisionSetFromData'] };
}

/* Binding wrapper: counts attachments, converts the WH fail-silent null
   into an honest {ok, reason}. Rigid hair (no chains) is NOT a failure —
   it is the correct source-game behaviour for short styles. */
function attach(root, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!root || typeof root.traverse !== 'function') return _fail('bad-root');
    var sys = attachHairPhysics(root, opts || {});
    if (!sys) return { ok: true, system: null, reason: 'rigid-hair' };
    _stats.attached++;
    return { ok: true, system: sys, chains: sys.chains.length, joints: sys.count };
  }catch(e){ return _fail('attach-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function makeBone(name){
    var b = {
      name: name, isBone: true, parent: null, children: [],
      position: new THREE.Vector3(0, 0, 0),
      quaternion: new THREE.Quaternion(),
      updateMatrixWorld: function(){},
      updateWorldMatrix: function(){},
      getWorldPosition: function(v){ v = v || new THREE.Vector3(); v.set(0, 1, 0); return v; },
      getWorldQuaternion: function(q){ q = q || new THREE.Quaternion(); return q; },
      traverse: function(fn){ fn(this); for (var i = 0; i < this.children.length; i++) this.children[i].traverse(fn); },
      getObjectByName: function(n){
        if (this.name === n) return this;
        for (var i = 0; i < this.children.length; i++) { var r = this.children[i].getObjectByName(n); if (r) return r; }
        return null;
      }
    };
    return b;
  }
  function makeRig(withHair){
    var head = makeBone('head');
    var neck = makeBone('neck');
    head.parent = neck; neck.children = [head];
    var bones = [neck, head];
    var meshChildren = [neck];
    if (withHair) {
      var h1 = makeBone('Hair_01'); h1.position.set(0, 0.1, 0);
      var h2 = makeBone('Hair_02'); h2.position.set(0, -0.1, 0);
      h1.parent = head; head.children = [h1];
      h2.parent = h1; h1.children = [h2];
      bones = [neck, head, h1, h2];
    }
    var mesh = {
      isSkinnedMesh: true, skeleton: { bones: bones },
      traverse: function(fn){ fn(this); },
      getObjectByName: function(){ return undefined; },
      geometry: { getAttribute: function(){ return { count: 1,
        getX: function(){ return 1; }, getY: function(){ return withHair ? 2 : 0; },
        getZ: function(){ return 0; }, getW: function(){ return 0; } }; } }
    };
    var root = makeBone('root');
    root.isBone = false;
    root.children = meshChildren.concat([mesh]);
    root.getWorldPosition = function(v){ v = v || new THREE.Vector3(); v.set(0, 0, 0); return v; };
    return { root: root, head: head, bones: bones };
  }
  try{
    var rig = makeRig(true);
    var chains = discoverHairChains(rig.root, {});
    chk('discoverHairChains finds the hair chain', chains.length === 1 && chains[0].joints.length === 2,
      'chains=' + chains.length + ' joints=' + (chains[0] ? chains[0].joints.length : 0));
  }catch(e){ chk('discoverHairChains', false, String(e)); }
  try{
    var rig2 = makeRig(true);
    var r = attach(rig2.root, {});
    chk('attach builds a live spring system', r.ok && r.system && r.system.active && r.joints === 2,
      r.ok ? ('joints=' + r.joints) : r.reason);
    if (r.system) r.system.update(1 / 60, {});
    chk('attached system steps without throwing', true);
  }catch(e){ chk('attach', false, String(e)); }
  try{
    var rig3 = makeRig(false);
    var r3 = attach(rig3.root, {});
    chk('rigid hair (no chains) is an honest no-op', r3.ok && r3.system === null && r3.reason === 'rigid-hair');
  }catch(e){ chk('rigid hair', false, String(e)); }
  try{
    var rig4 = makeRig(true);
    var set = collisionSetFromData(rig4.root, { spheres: [{ bone: 'no-such-bone', radius: 0.1 }] }, null);
    chk('collisionSetFromData fails silent on missing bones', set === null);
  }catch(e){ chk('collisionSetFromData', false, String(e)); }
  try{
    chk('collision flag is honest', (_COLLISION_OK === !!(W.BANNON_WH_COLLISION && W.BANNON_WH_COLLISION.collideSphere)), 'collisionOk=' + _COLLISION_OK);
  }catch(e){ chk('collision flag', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  collisionOk: _COLLISION_OK,
  discoverHairChains: discoverHairChains,
  HairSpringSystem: HairSpringSystem,
  attachHairPhysics: attachHairPhysics,
  attach: attach,
  collisionSetFromData: collisionSetFromData,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_HAIR_SPRING = NS;
})();
// === BANNON_WH_HAIR_SPRING — END ===
// === BANNON_WH_SPRINGBONES — BEGIN ===
// VRM-style spring-bone secondary motion — jiggle chains discovered by name (breast/butt/belly/thigh/hair/cloth), root-to-tip stiffness falloff, body colliders.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/springbones.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_SPRINGBONES_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_SPRINGBONES){ try{ console.warn('[BANNON_WH_SPRINGBONES] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_SPRINGBONES_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_SPRINGBONES = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* --- CROSS-MODULE SHIM (was: import * as THREE from 'three') --- */
/* THREE is a global in the Bannon engine (three.min.js, r128). Without it
   this module cannot run: install a stub, never throw at load. */
var _THREE_OK = false;
try{ _THREE_OK = (typeof THREE !== 'undefined') && !!THREE.Vector3; }catch(e){ _THREE_OK = false; }
if (!_THREE_OK) { try{ _THREE_OK = !!(W.THREE && W.THREE.Vector3); }catch(e){} }
if (!_THREE_OK) { _installStub('three-missing'); return; }
/* ============================================================
   WESTERN HEART — WHSpringBones (runtime jiggle / secondary motion)
   WH-original verlet spring-chain solver with VRM-springbone-compatible
   parameters (stiffness, dragForce, gravityPower, hitRadius), so chains
   authored in the Blender Wiggle-2 pipeline map 1:1 to runtime values.
   Pipeline side (bake): tools/jiggle/ (Wiggle 2, Blender).
   Runtime side (this file): live jiggle on the real jiggle bones —
   DEF-breast.L/R, Butt_L/R chains, hair/cloth chains — driven every
   frame after the animation update, exactly like VRM spring bones.

   Loaded lazily by game/js/integration.js. No dependencies.
   ============================================================ */


/* Name patterns that identify jiggle chains on WH rigs.
   GameRig/Blender names first, then common variants. */
const CHAIN_PATTERNS = [
  /breast/i, /bust/i, /mammary/i,
  /butt/i, /glute/i, /hip_jiggle/i,
  /belly/i, /stomach_jiggle/i,
  /thigh_jiggle/i, /ponytail/i, /hair_jiggle/i,
  /jiggle/i,
];

class SpringChain {
  constructor(bones, opts = {}) {
    this.bones = bones;                       // ordered root → tip (tip = end site)
    this.stiffness = opts.stiffness ?? 0.9;   // spring pull to rest
    this.dragForce = opts.dragForce ?? 0.35;   // velocity damping
    this.gravityPower = opts.gravityPower ?? 0.6;
    this.gravityDir = opts.gravityDir ?? new THREE.Vector3(0, -1, 0);
    this.hitRadius = opts.hitRadius ?? 0.06;
    this.scale = opts.scale ?? 1.0;            // global jiggle amplitude scale
    // Production hair / cloth (2026-11-01, TressFX-style): stiffness falls from the root (holds the style) to the tip
    // (flows); fixed substeps keep fast moves stable; body colliders (spheres / capsules on the fighter's own bones)
    // keep strands and cloth outside the head, neck, chest, shoulders, arms and thighs. Defaults reproduce the old
    // single-step, collider-free behaviour, so existing jiggle chains (breast / glutes) are unchanged.
    this.stiffnessTip = opts.stiffnessTip ?? this.stiffness;
    this.substeps = Math.max(1, opts.substeps ?? 1);
    this.colliders = opts.colliders || [];     // [{ bone, radius, up?: m along the bone's +Y, tailBone? (capsule) }]
    this._tails = [];                          // verlet state per joint
    this._restLocal = [];
    this._init();
  }

  _init() {
    const v = new THREE.Vector3();
    this.bones.forEach((b, i) => {
      b.updateWorldMatrix(true, false);
      // Rest tail = child position, or bone pos + bone dir * avg length at tip.
      let tail;
      if (i < this.bones.length - 1) {
        tail = new THREE.Vector3();
        this.bones[i + 1].getWorldPosition(tail);
      } else {
        const dir = new THREE.Vector3();
        b.getWorldPosition(v);
        b.getWorldDirection(dir);
        const len = this._tails.length
          ? this._tails[this._tails.length - 1].len : 0.12;
        tail = v.clone().addScaledVector(dir, len || 0.12);
      }
      const head = new THREE.Vector3();
      b.getWorldPosition(head);
      this._tails.push({
        prev: tail.clone(), cur: tail.clone(),
        head, len: tail.distanceTo(head),
      });
      this._restLocal.push(b.quaternion.clone());
    });
  }
  update(dt, time) {
    const frame = Math.min(dt, 1 / 30), n = this.substeps, dtc = frame / n;
    const damp = Math.pow(Math.max(0, 1 - this.dragForce), 1 / n);
    const g = this.gravityPower * frame * frame * 60 * 0.02 * this.scale / n; // same pull per frame for any substeps
    const cols = this.colliders.length ? this._colliderShapes() : null;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < this.bones.length; i++) {
        const b = this.bones[i], t = this._tails[i];
        b.updateWorldMatrix(true, false);
        const head = new THREE.Vector3();
        b.getWorldPosition(head);
        t.head.copy(head);
        // Verlet: velocity = (cur - prev) * damping
        const vel = t.cur.clone().sub(t.prev).multiplyScalar(damp);
        t.prev.copy(t.cur);
        t.cur.add(vel);
        // Stiffness: pull toward rest offset from head (root -> tip falloff)
        const k = this.bones.length > 1 ? i / (this.bones.length - 1) : 0;
        const stiff = this.stiffness + (this.stiffnessTip - this.stiffness) * k;
        const target = t.head.clone().add(this._restOffset(i));
        t.cur.lerp(target, 1 - Math.exp(-stiff * 8 * dtc));
        // Gravity
        t.cur.addScaledVector(this.gravityDir, g);
        this._keepLength(t);
        // collide <-> length, ending on length: strands never stretch; any residual contact is millimetres
        if (cols) for (let it = 0; it < 3; it++) { this._collide(t.cur, cols); this._keepLength(t); }
        // Solve bone rotation to aim at the simulated tail
        this._aimBone(b, t.head, t.cur, i);
      }
    }
  }

  _keepLength(t) {
    const dir = t.cur.clone().sub(t.head);
    if (dir.lengthSq() < 1e-12) dir.set(0, -1, 0);
    t.cur.copy(t.head).addScaledVector(dir.normalize(), t.len);
  }

  /** World spheres / capsules of this chain's colliders for the current pose: [{a, b, r}] (b === a: sphere). */
  _colliderShapes() {
    const out = [];
    for (const c of this.colliders) {
      if (!c.bone) continue;
      c.bone.updateWorldMatrix(true, false);
      const a = new THREE.Vector3();
      c.bone.getWorldPosition(a);
      if (c.up) {
        const q = new THREE.Quaternion();
        c.bone.getWorldQuaternion(q);
        a.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(q), c.up);
      }
      let b = a;
      if (c.tailBone) {
        c.tailBone.updateWorldMatrix(true, false);
        b = new THREE.Vector3();
        c.tailBone.getWorldPosition(b);
      }
      out.push({ a, b, r: c.radius });
    }
    return out;
  }
  _collide(p, cols) {
    const r0 = this.hitRadius * this.scale;
    for (const c of cols) {
      const ab = c.b.clone().sub(c.a), L = ab.lengthSq();
      const u = L > 1e-12 ? Math.min(1, Math.max(0, p.clone().sub(c.a).dot(ab) / L)) : 0;
      const q = c.a.clone().addScaledVector(ab, u);
      const d = p.clone().sub(q), dist = d.length(), min = c.r + r0;
      if (dist < min) p.copy(q).addScaledVector(dist > 1e-9 ? d.divideScalar(dist) : new THREE.Vector3(0, 0, -1), min);
    }
  }

  _restOffset(i) {
    // Rest direction of joint i in parent space → world offset from head.
    const b = this.bones[i];
    const dir = new THREE.Vector3(0, 1, 0);
    if (i < this.bones.length - 1) {
      // direction to next bone in rest pose
      const a = new THREE.Vector3(), c = new THREE.Vector3();
      b.getWorldPosition(a);
      this.bones[i + 1].getWorldPosition(c);
      dir.copy(c.sub(a));
    } else if (i > 0) {
      const a = new THREE.Vector3(), p = new THREE.Vector3();
      b.getWorldPosition(a);
      this.bones[i - 1].getWorldPosition(p);
      dir.copy(a.sub(p));
    }
    const len = this._tails[i].len;
    return dir.normalize().multiplyScalar(len * this.scale);
  }

  _aimBone(bone, headWorld, tailWorld, idx) {
    // Rotate the bone so its +Y axis points at the simulated tail.
    const m = new THREE.Matrix4().lookAt(headWorld, tailWorld, new THREE.Vector3(0, 0, 1));
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    const parentQ = new THREE.Quaternion();
    if (bone.parent) bone.parent.getWorldQuaternion(parentQ);
    parentQ.invert();
    const local = parentQ.multiply(q);
    // three.js bones point +Y along their length; lookAt aims -Z → rotate.
    const fix = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    bone.quaternion.copy(local.multiply(fix));
    // Blend back toward rest so chains never collapse fully.
    bone.quaternion.slerp(this._restLocal[idx], 0.15);
  }
}
/* Per-family defaults (2026-11-01). Hair: TressFX-style global shape stiffness falling root -> tip, light gravity.
   Cloth (capes, robes, coat tails, straps): the cape-cloth.js tuning (stiffness 0.95 -> 0.5, heavier drag). */
const FAMILY = {
  hair: { stiffness: 0.92, stiffnessTip: 0.3, dragForce: 0.3, gravityPower: 0.45, hitRadius: 0.012, substeps: 3 },
  cloth: { stiffness: 0.95, stiffnessTip: 0.5, dragForce: 0.35, gravityPower: 0.6, hitRadius: 0.02, substeps: 3 },
};

const _bone = (root, n) => {
  let hit = null;
  root.traverse((o) => { if (!hit && o.isBone && o.name.split(':').pop() === n) hit = o; });
  return hit;
};

/** Body colliders from the fighter's own skeleton, sized by its height (Hips -> Head x 2.9): head sphere, neck,
    chest, shoulder and upper-arm capsules, and thigh capsules (`leg`, used by cloth only). */
function bodyColliders(root) {
  const B = (n) => _bone(root, n);
  const hips = B('Hips'), head = B('Head');
  if (!hips || !head) return [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  hips.getWorldPosition(a); head.getWorldPosition(b);
  const H = a.distanceTo(b) * 2.9; // hips -> head joint is ~1/3 of standing height
  const out = [];
  const add = (bone, radius, extra = {}) => { if (bone) out.push(Object.assign({ bone, radius }, extra)); };
  add(head, 0.065 * H, { up: 0.055 * H });
  add(B('Neck'), 0.035 * H, { tailBone: head });
  add(B('Spine1') || B('Spine'), 0.09 * H, { tailBone: B('Spine2') || B('Neck') });
  for (const s of ['Left', 'Right']) {
    add(B(s + 'Shoulder'), 0.04 * H, { tailBone: B(s + 'Arm') });
    add(B(s + 'Arm'), 0.032 * H, { tailBone: B(s + 'ForeArm') });
    add(B(s + 'UpLeg'), 0.055 * H, { tailBone: B(s + 'Leg'), leg: true });
  }
  return out;
}

class WHSpringBones {
  constructor() {
    this.chains = [];
    this.enabled = true;
    this.globalScale = 1.0;
  }

  /** Scan a skinned mesh / skeleton for jiggle chains and build solvers.
      Returns the number of chains found. */
  autoDiscover(root, opts = {}) {
    let colliders = null;
    const bones = [];
    root.traverse((o) => { if (o.isBone) bones.push(o); });
    const byName = new Map(bones.map((b) => [b.name, b]));
    const used = new Set();
    let found = 0;
    for (const b of bones) {
      if (used.has(b.name)) continue;
      if (!CHAIN_PATTERNS.some((re) => re.test(b.name))) continue;
      // Walk up to the chain root: highest ancestor that also matches.
      let chainRoot = b;
      while (chainRoot.parent && chainRoot.parent.isBone &&
             CHAIN_PATTERNS.some((re) => re.test(chainRoot.parent.name)) &&
             !used.has(chainRoot.parent.name)) {
        chainRoot = chainRoot.parent;
      }
      // Walk down the longest matching descendant path.
      const chain = [chainRoot];
      used.add(chainRoot.name);
      let cur = chainRoot;
      for (;;) {
        const kids = cur.children.filter(
          (c) => c.isBone && !used.has(c.name) &&
                 CHAIN_PATTERNS.some((re) => re.test(c.name)));
        if (!kids.length) break;
        // Prefer the child whose name continues the chain (e.g. .01, _mid).
        kids.sort((a, c2) => a.name.length - c2.name.length);
        cur = kids[0];
        chain.push(cur);
        used.add(cur.name);
      }
      if (chain.length >= 1) {
        const fam = /breast|bust|mammary/i.test(chainRoot.name) ? 'mammary'
          : /butt|glute/i.test(chainRoot.name) ? 'glutes'
          : /belly|stomach/i.test(chainRoot.name) ? 'belly'
          : /hair|ponytail/i.test(chainRoot.name) ? 'hair'
          : /cape|cloak|robe|coat|skirt|strap|tassel/i.test(chainRoot.name) ? 'cloth' : 'generic';
        const preset = Object.assign({}, FAMILY[fam] || {}, (opts.presets && opts.presets[fam]) || {});
        const body = (fam === 'hair' || fam === 'cloth') ? (colliders || (colliders = bodyColliders(root))) : [];
        this.chains.push(new SpringChain(chain, {
          stiffness: preset.stiffness ?? 0.9,
          stiffnessTip: preset.stiffnessTip,
          dragForce: preset.dragForce ?? 0.35,
          gravityPower: preset.gravityPower ?? (fam === 'hair' ? 0.35 : 0.6),
          hitRadius: preset.hitRadius ?? 0.06,
          substeps: preset.substeps,
          colliders: fam === 'cloth' ? body : body.filter((c) => !c.leg),
          scale: (opts.scale ?? 1) * this.globalScale,
        }));
        found++;
      }
    }
    return found;
  }
  /** Manually register a chain by bone names (for rigs with known chains). */
  addChainByNames(skeleton, names, opts = {}) {
    const bones = names.map((n) => skeleton.getBoneByName(n)).filter(Boolean);
    if (bones.length < 1) return null;
    const chain = new SpringChain(bones, opts);
    this.chains.push(chain);
    return chain;
  }

  update(dt, time) {
    if (!this.enabled) return;
    for (const c of this.chains) {
      c.scale = this.globalScale;
      c.update(dt, time);
    }
  }

  setAreaScale(family, scale) {
    // Called by the creation suite JIGGLE tab: per-area live tuning.
    for (const c of this.chains) c.scale = scale;
  }
}

/* --- BANNON BINDING --- */
// VRM-style spring-bone secondary motion — jiggle chains discovered by name (breast/butt/belly/thigh/hair/cloth), root-to-tip stiffness falloff, body colliders.
var _stats = { installedAt: 0, systems: 0, chainsFound: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION, systems: _stats.systems, chainsFound: _stats.chainsFound,
    exports: ['SpringChain', 'WHSpringBones', 'bodyColliders', 'bodyCollidersBannon', 'create', 'autoDiscover'] };
}

/* BANNON ADDITION — bodyCollidersBannon: the WH bodyColliders math, but
   bones resolve by the ENGINE's own normalized bone keys
   (window.__normBoneKey + the BONE_MAP prefix strip), so J_Hips /
   mixamorig:Hips / Bip01 rigs all resolve — never a second alias table.
   Falls back to a local replica of the normalizer when the engine's is
   absent (node harness). Returns [] honestly when Hips+Head are missing. */
function normBoneKey(name){
  try{
    if (W.__normBoneKey) {
      var k = String(W.__normBoneKey(name));
      return k.replace(/^(mixamorig|bip0?1|armature|root|rig|j|c|def|org|mch)/, '');
    }
  }catch(e){}
  return String(name == null ? '' : name).toLowerCase()
    .replace(/^mixamorig\d+/, 'mixamorig').replace(/[^a-z0-9]/g, '')
    .replace(/^(mixamorig|bip0?1|armature|root|rig|j|c|def|org|mch)/, '');
}
function bodyCollidersBannon(root){
  try{
    if (!root || typeof root.traverse !== 'function') return [];
    var byKey = {};
    root.traverse(function(o){
      if (!o.isBone) return;
      var k = normBoneKey(o.name);
      if (k && !byKey[k]) byKey[k] = o;
    });
    var B = function(key){ return byKey[key] || null; };
    var hips = B('hips'), head = B('head');
    if (!hips || !head) return [];
    var a = new THREE.Vector3(), b = new THREE.Vector3();
    hips.getWorldPosition(a); head.getWorldPosition(b);
    var H = a.distanceTo(b) * 2.9;
    var out = [];
    var add = function(bone, radius, extra){
      if (!bone) return;
      var rec = { bone: bone, radius: radius };
      if (extra) for (var k in extra) rec[k] = extra[k];
      out.push(rec);
    };
    add(head, 0.065 * H, { up: 0.055 * H });
    add(B('neck'), 0.035 * H, { tailBone: head });
    add(B('spine1') || B('spine'), 0.09 * H, { tailBone: B('spine2') || B('neck') });
    var sides = [['left', 'leftshoulder', 'leftarm', 'leftforearm', 'leftupleg', 'leftleg'],
                 ['right', 'rightshoulder', 'rightarm', 'rightforearm', 'rightupleg', 'rightleg']];
    for (var i = 0; i < sides.length; i++) {
      var s = sides[i];
      add(B(s[1]), 0.04 * H, { tailBone: B(s[2]) });
      add(B(s[2]), 0.032 * H, { tailBone: B(s[3]) });
      add(B(s[4]), 0.055 * H, { tailBone: B(s[5]), leg: true });
    }
    return out;
  }catch(e){ return []; }
}

function create(){
  try{
    if (!_enabled) return _fail('disabled');
    var sys = new WHSpringBones();
    _stats.systems++;
    return { ok: true, system: sys };
  }catch(e){ return _fail('create-failed', { detail: String(e && e.message || e) }); }
}
function autoDiscover(root, opts){
  try{
    if (!_enabled) return _fail('disabled');
    if (!root || typeof root.traverse !== 'function') return _fail('bad-root');
    var r = create();
    if (!r.ok) return r;
    var found = r.system.autoDiscover(root, opts || {});
    _stats.chainsFound += found;
    return { ok: true, system: r.system, chains: found };
  }catch(e){ return _fail('discover-failed', { detail: String(e && e.message || e) }); }
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  function makeBone(name, y){
    var b = {
      name: name, isBone: true, parent: null, children: [],
      position: new THREE.Vector3(0, y || 0, 0),
      quaternion: new THREE.Quaternion(),
      updateMatrixWorld: function(){},
      updateWorldMatrix: function(){},
      getWorldPosition: function(v){ v = v || new THREE.Vector3(); v.set(0, y || 0, 0); return v; },
      getWorldQuaternion: function(q){ q = q || new THREE.Quaternion(); return q; },
      getWorldDirection: function(v){ v = v || new THREE.Vector3(); v.set(0, 0, 1); return v; },
      traverse: function(fn){ fn(this); for (var i = 0; i < this.children.length; i++) this.children[i].traverse(fn); },
      getObjectByName: function(n){
        if (this.name === n) return this;
        for (var i = 0; i < this.children.length; i++) { var r = this.children[i].getObjectByName(n); if (r) return r; }
        return null;
      }
    };
    return b;
  }
  try{
    var hips = makeBone('Hips', 0.9), head = makeBone('Head', 1.7);
    var chest = makeBone('Chest', 1.3);
    var breastL = makeBone('Breast_L', 1.35), breastL1 = makeBone('Breast_L.001', 1.3);
    breastL.parent = chest; chest.children = [breastL];
    breastL1.parent = breastL; breastL.children = [breastL1];
    var root = makeBone('root', 0); root.isBone = false;
    root.children = [hips, head, chest];
    var r = autoDiscover(root, {});
    chk('autoDiscover finds the breast chain', r.ok && r.chains === 1, r.ok ? ('chains=' + r.chains) : r.reason);
    if (r.system) { r.system.update(1 / 60, 0); chk('discovered system steps without throwing', true); }
  }catch(e){ chk('autoDiscover', false, String(e)); }
  try{
    var hips2 = makeBone('J_Hips', 0.9), head2 = makeBone('J_Head', 1.7);
    var root2 = makeBone('root', 0); root2.isBone = false;
    root2.children = [hips2, head2];
    var cols = bodyCollidersBannon(root2);
    chk('bodyCollidersBannon resolves J_-prefixed bones', cols.length >= 1, 'colliders=' + cols.length);
  }catch(e){ chk('bodyCollidersBannon J_', false, String(e)); }
  try{
    var hips3 = makeBone('mixamorig:Hips', 0.9), head3 = makeBone('mixamorig:Head', 1.7);
    var root3 = makeBone('root', 0); root3.isBone = false;
    root3.children = [hips3, head3];
    var cols3 = bodyCollidersBannon(root3);
    chk('bodyCollidersBannon resolves mixamorig: bones', cols3.length >= 1, 'colliders=' + cols3.length);
  }catch(e){ chk('bodyCollidersBannon mixamorig', false, String(e)); }
  try{
    var root4 = makeBone('root', 0); root4.isBone = false;
    root4.children = [makeBone('Spine', 1.2)];
    chk('bodyCollidersBannon returns [] without Hips+Head', bodyCollidersBannon(root4).length === 0);
  }catch(e){ chk('bodyCollidersBannon empty', false, String(e)); }
  try{
    var c = create();
    chk('create returns a system with no chains', c.ok && c.system && c.system.chains.length === 0);
  }catch(e){ chk('create', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  SpringChain: SpringChain,
  WHSpringBones: WHSpringBones,
  bodyColliders: bodyColliders,
  bodyCollidersBannon: bodyCollidersBannon,
  normBoneKey: normBoneKey,
  create: create,
  autoDiscover: autoDiscover,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_SPRINGBONES = NS;

})();
// === BANNON_WH_SPRINGBONES — END ===
// === BANNON_WH_CAPE — BEGIN ===
// Cape-cloth tuning layer — root-to-hem stiffness falloff params + a dependency-free verlet cape chain with torso-sphere collision.
// PROVENANCE: mhvnsnt/western-heart main @ 9c3461db41ff00decc216391ef35fcd8c7e57280 — game/js/cape-cloth.js.
//   The WH logic below is VERBATIM apart from the mechanical ESM->IIFE
//   transform (import/export lines removed; see the pull-in lane's
//   transform.py). The BANNON BINDING section at the end is new: the
//   window namespace, kill switches, the {ok, reason} contract and
//   selfTest. Nothing here edits engine code; nothing here replaces
//   BANNON_MOVEMENT / BANNON_ACTIVERAGDOLL / BPHYS.
// MODULE FORM: no <script> tags — spliced raw by scripts/build_web.cjs
//   at <!--@BANNON_MODULES@--> (manifest order; see manifest-patch.json).
// KILL SWITCH: window.BANNON_WH_CAPE_OFF = true before load installs a stub that
//   reports {ok:false, reason:'off-at-load'}; at runtime .disable()
//   stops the binding layer (pure-math classes stay exported: they are
//   inert without a caller). The hub (BANNON_WH_PHYSICS) also gates
//   every subsystem per frame.
(function(){
'use strict';
var W = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
if (W.BANNON_WH_CAPE){ try{ console.warn('[BANNON_WH_CAPE] already present — refusing to install twice.'); }catch(e){} return; }
var VERSION = '1.0.0-wh9c3461db';
var _OFF_AT_LOAD = (W.BANNON_WH_CAPE_OFF === true);
var _enabled = !_OFF_AT_LOAD;
function _warn(){ try{ if (typeof console !== 'undefined' && console.warn) console.warn.apply(console, arguments); }catch(e){} }
function _fail(reason, extra){ var r = { ok:false, reason: reason }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
function _installStub(reason) {
  W.BANNON_WH_CAPE = {
    version: VERSION, enabled: false, reason: reason,
    status: function(){ return { ok:false, reason: reason }; },
    selfTest: function(){ return { pass: 0, fail: 1, total: 1, results: [{ name: 'install', ok: false, detail: reason }] }; },
    enable: function(){ return _fail(reason + ' — reload with the flag cleared to install'); },
    disable: function(){ return { ok: true, reason: 'already-off' }; }
  };
}
if (_OFF_AT_LOAD) { _installStub('off-at-load'); return; }
/* ============================================================
   WESTERN HEART — Cape cloth upgrade layer (E28)
   Existing solvers stay untouched: game/js/cloth-hair.js (XPBD
   sheet/hair), game/js/springbones.js (VRM-style spring chains),
   game/js/softbody.js. This module is the CAPE-JONES-CAPE
   configuration + a dependency-free chain solver the caller can
   use for the cape, so the cape gets its own tuning instead of
   sharing breast/hair defaults:
     • anchor at the neck/shoulders (cape top), free hem;
     • stiffness FALLS toward the hem (top holds shape, hem flows);
     • gravity + wind response; hem never penetrates the torso
       sphere (analytic collider, same approach as cloth-hair.js).
   The springbones.js call site (documented in the lane doc) is:
   build a SpringChain over the cape bones with capeChainParams()
   per-joint values. This file does not import THREE, so its math
   is Node-testable; the THREE binding lives in springbones.js.
   ============================================================ */

// Per-joint spring params for a cape chain of `joints` joints,
// root (neck) -> tip (hem). Stiffness falls root->tip, drag rises
// slightly (hem settles instead of whipping).
function capeChainParams(joints) {
  const out = [];
  for (let i = 0; i < joints; i++) {
    const t = joints <= 1 ? 0 : i / (joints - 1);
    out.push({
      joint: i,
      stiffness: 0.95 - t * 0.45, // 0.95 at neck -> 0.50 at hem
      dragForce: 0.25 + t * 0.25, // 0.25 -> 0.50
      gravityPower: 0.6,
      hitRadius: 0.06,
    });
  }
  return out;
}

// Pure verlet chain step (dependency-free): points = [[x,y,z]...],
// prev = previous positions, restLengths per segment, anchorIndex
// stays fixed (neck attachment). Returns new positions.
function stepCapeChain(points, prev, restLengths, { gravity = -9.81, dt = 1 / 60, damping = 0.98, wind = [0, 0, 0], torsoSphere = null } = {}) {
  const next = points.map((p, i) => (i === 0 ? [...p] : [
    p[0] + (p[0] - prev[i][0]) * damping + wind[0] * dt * dt,
    p[1] + (p[1] - prev[i][1]) * damping + gravity * dt * dt + wind[1] * dt * dt,
    p[2] + (p[2] - prev[i][2]) * damping + wind[2] * dt * dt,
  ]));
  // Constraint passes: hold segment lengths, keep anchor fixed.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < next.length; i++) {
      const a = next[i - 1], b = next[i];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const len = Math.hypot(...d) || 1;
      const diff = (len - restLengths[i - 1]) / len;
      if (i - 1 === 0) { // anchor fixed: move only the free end
        b[0] -= d[0] * diff; b[1] -= d[1] * diff; b[2] -= d[2] * diff;
      } else {
        for (let c = 0; c < 3; c++) { a[c] += d[c] * diff * 0.5; b[c] -= d[c] * diff * 0.5; }
      }
    }
  }
  // Torso collision: push points out of the torso sphere.
  if (torsoSphere) {
    const [cx, cy, cz, r] = torsoSphere;
    for (let i = 1; i < next.length; i++) {
      const p = next[i];
      const d = [p[0] - cx, p[1] - cy, p[2] - cz];
      const len = Math.hypot(...d);
      if (len < r && len > 0) {
        for (let c = 0; c < 3; c++) p[c] = [cx, cy, cz][c] + (d[c] / len) * r;
      }
    }
  }
  return next;
}

/* --- BANNON BINDING --- */
// Cape-cloth tuning layer — root-to-hem stiffness falloff params + a dependency-free verlet cape chain with torso-sphere collision.
var _stats = { installedAt: 0 };
try{ _stats.installedAt = Date.now(); }catch(e){}

function status(){
  return { ok: true, enabled: _enabled, version: VERSION,
    exports: ['capeChainParams', 'stepCapeChain'] };
}

function selfTest(){
  var results = [];
  function chk(name, ok, detail){ results.push({ name: name, ok: !!ok, detail: detail || '' }); }
  try{
    var p = capeChainParams(5);
    chk('capeChainParams falls root->hem', p.length === 5 && p[0].stiffness > p[4].stiffness && p[0].dragForce < p[4].dragForce,
      'stiff ' + p[0].stiffness.toFixed(2) + ' -> ' + p[4].stiffness.toFixed(2));
  }catch(e){ chk('capeChainParams', false, String(e)); }
  try{
    var pts = [[0, 1.6, 0], [0, 1.4, 0], [0, 1.2, 0], [0, 1.0, 0]];
    var prev = pts.map(function(p){ return p.slice(); });
    var rest = [0.2, 0.2, 0.2];
    var next = stepCapeChain(pts, prev, rest, { gravity: -9.81, dt: 1 / 60 });
    var anchored = next[0][0] === 0 && next[0][1] === 1.6;
    var lenOk = true;
    for (var i = 1; i < next.length; i++) {
      var dx = next[i][0] - next[i - 1][0], dy = next[i][1] - next[i - 1][1], dz = next[i][2] - next[i - 1][2];
      if (Math.abs(Math.sqrt(dx * dx + dy * dy + dz * dz) - 0.2) > 0.01) lenOk = false;
    }
    chk('stepCapeChain holds the anchor + segment lengths', anchored && lenOk);
  }catch(e){ chk('stepCapeChain', false, String(e)); }
  try{
    var pts2 = [[0, 1.6, 0], [0, 1.4, 0.05], [0, 1.2, 0], [0, 1.0, 0]];
    var prev2 = pts2.map(function(p){ return p.slice(); });
    var next2 = stepCapeChain(pts2, prev2, [0.2, 0.2, 0.2], { gravity: -9.81, dt: 1 / 60, torsoSphere: [0, 1.3, 0, 0.25] });
    var outside = true;
    for (var i = 1; i < next2.length; i++) {
      var ddx = next2[i][0] - 0, ddy = next2[i][1] - 1.3, ddz = next2[i][2] - 0;
      if (Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) < 0.249) outside = false;
    }
    chk('stepCapeChain keeps the hem out of the torso sphere', outside);
  }catch(e){ chk('stepCapeChain torso', false, String(e)); }
  var pass = 0;
  for (var k = 0; k < results.length; k++) if (results[k].ok) pass++;
  return { pass: pass, fail: results.length - pass, total: results.length, results: results };
}

var NS = {
  version: VERSION,
  enabled: _enabled,
  capeChainParams: capeChainParams,
  stepCapeChain: stepCapeChain,
  stats: _stats,
  status: status,
  selfTest: selfTest,
  enable: function(){ _enabled = true; NS.enabled = true; return { ok: true }; },
  disable: function(){ _enabled = false; NS.enabled = false; return { ok: true }; }
};
W.BANNON_WH_CAPE = NS;

})();
// ===== BANNON_PPP_BODY — always-on body physics (SquishyFX + jiggle + XPBD skin) =====
// Pulled from mhvnsnt/physics-playground-pwa (lab/core) into Bannon by the
// pull-in coordinator, Phase 2 lane C2 (2026-11-22). PPP development stays
// PAUSED per Mars 2026-11-20: this pulls systems OUT of PPP only; nothing
// is pushed back to PPP.
// Sources: lab/core/body-physics.js (ONE always-on body-physics
// layer: poke = deform, run = jiggle, step = ripple, contact =
// collision — it COMPOSES the systems, it is not a second solver)
// + lab/core/squishyfx.js (clean-room port of the OBSERVABLE
// behavior of SquishyFX v3.49 Fat Jiggle + Ripple + Slap Wave;
// the paid add-on was NOT bought/downloaded/cracked — see the
// core header).
//
// VISUAL-ONLY: this layer deforms MESHES (vertex displacement +
// bone-chain jiggle). It never writes a force into the match
// ragdoll, so it cannot double-drive BANNON_ACTIVERAGDOLL.
// FSMP (the GPL-3.0 hdtSMP64 port) is NOT pulled: BodyPhysics
// degrades honestly (status.fsmp = unavailable) without it.
// ADAPT: squishyfx.js's `window.JiggleEngine` refs (2x) read the
// Jiggle core from window.BANNON_PPP_XPBD instead.
//
// BRICK PATTERN: append-only, idempotent install, kill switches, never-throws
// {ok, reason} contract. This module LAYERS on top of BANNON_MOVEMENT /
// BANNON_ACTIVERAGDOLL (PR #273) and the live engine — it never replaces the
// movement core and never double-drives a body. Every op degrades honestly
// when its dependency is absent (see wire()).
// KILL SWITCH: window.BANNON_PPP_BODY_OFF = true before load installs it disabled;
// at runtime: window.BANNON_PPP_BODY.disable() / .enable(). Tuning: window.BANNON_PPP_BODY_CFG.
// Diagnostics: .stats(), .selfTest(), .wire().
(function(){
'use strict';
if (typeof window === 'undefined') return; // browser-only brick
if (window.BANNON_PPP_BODY) return; // idempotent — never double-install
var OFF = window.BANNON_PPP_BODY_OFF === true;
var CFG = window.BANNON_PPP_BODY_CFG || {};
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
function __pppJiggle(){ try{ var X = window.BANNON_PPP_XPBD; return (X && X.Jiggle) || null; }catch(e){ return null; } }

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/squishyfx.js
 * SHA-256 of the staged source: 4e5c1cd5ec002a1267ea1aca47a7b3cc568e0c7f877f3361e62bf5aab61de26b
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physique Lab — SquishyFX-native surface jiggle (2026-11-16).
 *
 * Clean-room, original-code port of the OBSERVABLE behavior of SquishyFX
 * v3.49 (Fat Jiggle + Ripple + Slap Wave) into the PP web runtime. The paid
 * add-on was NOT bought, downloaded, or cracked; its public behavior spec
 * lives at ../docs/build-a-bitch/squishyfx/../spec (see
 * _squishyfx-native-20261116/spec/BEHAVIOR-SPEC.md in the lane workdir).
 * Licence: our own original code, written for Physique Lab (same standing
 * as lab/lab-perf-boot.js "MIT-style own code").
 *
 * WHAT IT BUILDS ON (no second physics system):
 *  - lab/core/jiggle-engine.js — bone-chain Verlet ropes. SquishyFX
 *    DELEGATES bone chains to it (create + kickAt) and does NOT re-implement
 *    a rope solver. Where a zone has jiggle bones (Scarlett/Madelyn breast
 *    + butt chains), the bones carry the motion and the surface layer rides
 *    along; where a zone has NO bones (Adri/Kiriko/v25 glutes, all bellies),
 *    the surface layer is the whole effect.
 *  - lab/core/xpbd.js — XPBD constraint vocabulary (Distance/Volume/
 *    ShapeMatch). The surface lattice below is a Verlet lattice in that
 *    same family (distance edges + rest-shape springs); it does not fork
 *    xpbd.js, it shares its terms (see README for the mapping).
 *  - lab/lab-softbody.js — proves the weld-by-position + Verlet-on-mesh
 *    pattern in-repo (there on a generated icosahedron blob). This module
 *    applies the same pattern to a real character GLB.
 *
 * NATIVE TOPOLOGY IS THE FLOOR: the lattice runs ON the GLB mesh as served.
 * No decimation, no proxy mesh, no re-topo, no rig strip. Zone masks come
 * from the mesh's OWN skin weights (JOINTS_0/WEIGHTS_0); where no bone
 * exists for a zone, the mask is a labelled region mask (anchor-joint
 * weights x radial falloff — see buildZones). Disabling the effect restores
 * the mesh exactly (displacement attribute zeroed, shader hook removed).
 *
 * HOW THE SURFACE LAYER WORKS (one paragraph, so the next reader can audit
 * it): for each preset zone, the zone's vertices are welded by position
 * into lattice particles (seam-split duplicates share one particle, so no
 * seam cracks). Each particle is a Verlet point with a spring back to its
 * rest (bind) position; particles are joined by distance edges taken from
 * the mesh's own index, so an impulse at one point PROPAGATES across the
 * surface through the edges — that propagation IS the ripple, not a faked
 * sine. A slap() call throws the particles along the hit direction with a
 * force-scaled amplitude (soft touch = soft wobble, slap = big one, spec
 * 1.1-1.3), and fires a Slap Wave: an expanding-sphere or plane-sweep
 * wavefront (spec 3.3) that re-kicks particles as the front passes them,
 * then rings out on its own after the collider leaves (spec 2.2). The
 * per-frame displacement is written into a per-vertex attribute `aSqfx`
 * and added to `transformed` in the vertex shader AFTER begin_vertex and
 * BEFORE skinning, so the model's own skinning, morphs and animation still
 * apply on top of the jiggle. The mesh, rig and topology are untouched.
 *
 * UMD: window.SquishyFX (browser) / module.exports (node harness).
 * Depends on THREE at attach time. JiggleEngine is optional (bone layer).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SquishyFX = factory();
}(__pppRoot, function () {
'use strict';

/* ---- preset-behavior library (names verified in BEHAVIOR-SPEC.md §5) ----
 * These numbers are OUR tuning, derived from the NAMED feel in the spec
 * and tuned by eye in the headless harness (see BUILD-REPORT.md). The
 * vendor publishes no parameter values; nothing here is copied from the
 * paid tool. stiffness/damping are 0..1; mass is relative; maxDispMm is
 * the clamp on surface throw; rippleSpeedMs is the Slap Wave front speed
 * in m/s (spec §3.4: Speed is in m/s); rippleDecay is the wave envelope
 * decay per second; slapAmp scales the slap impulse (1.0 = reference).
 * kickGain is the EMPIRICAL calibration (harness/calibrate.py, hard
 * slap, sphere, 2026-11-16): the spring + edge relaxation eat the
 * throw, so a hard slap must peak near min(slapAmp*maxDispMm, maxDispMm).
 * Measured intended -> achieved (gain = target/measured): Soft Flesh
 * 18->10.4 (1.7), Memory Foam 11.2->7.3 (1.5), Glute Jiggle bone
 * (Scarlett) 42->7.6 (4.0), Squishy Jelly 26.4->10.8 (2.0), Water
 * Surface 10.8->4.5 (2.4), Bouncy Rubber 17.6->5.3 (3.0), Heavy Fat
 * 1.0: its slow wave adds ~40% on top of the kick, so even force 0.3
 * pinned at the 38 mm clamp with the provisional 1.5 — efficiency
 * ~0.9 at gain 1.0, which lands f1.0 at the clamp and f0.3/f0.15 at
 * ~90% of their targets. REGION_BOOST: region masks (anchor
 * weight x falloff) throw weaker than bone masks for the same behavior
 * — Adri region glutes 4.6 mm vs Scarlett bone glutes 7.6 mm at the
 * same amp, ratio 1.65 — so region zones get an extra 1.65x. */
var REGION_BOOST = 1.65;
var PRESET_BEHAVIORS = {
  'Soft Flesh':    { stiffness: 0.45, damping: 0.55, mass: 1.0, maxDispMm: 18, rippleSpeedMs: 1.2, rippleDecay: 0.55, slapAmp: 1.0, kickGain: 1.7 },
  'Memory Foam':   { stiffness: 0.35, damping: 0.92, mass: 1.2, maxDispMm: 14, rippleSpeedMs: 0.6, rippleDecay: 0.80, slapAmp: 0.8, kickGain: 1.5 },
  'Glute Jiggle':  { stiffness: 0.30, damping: 0.45, mass: 1.6, maxDispMm: 30, rippleSpeedMs: 0.9, rippleDecay: 0.50, slapAmp: 1.4, kickGain: 4.0 },
  'Heavy Fat':     { stiffness: 0.22, damping: 0.50, mass: 2.0, maxDispMm: 38, rippleSpeedMs: 0.7, rippleDecay: 0.45, slapAmp: 1.6, kickGain: 1.0 },
  'Squishy Jelly': { stiffness: 0.40, damping: 0.18, mass: 0.8, maxDispMm: 22, rippleSpeedMs: 1.6, rippleDecay: 0.35, slapAmp: 1.2, kickGain: 2.0 },
  'Water Surface': { stiffness: 0.25, damping: 0.30, mass: 0.9, maxDispMm: 12, rippleSpeedMs: 2.2, rippleDecay: 0.25, slapAmp: 0.9, kickGain: 2.4 },
  'Bouncy Rubber': { stiffness: 0.75, damping: 0.35, mass: 0.9, maxDispMm: 16, rippleSpeedMs: 1.8, rippleDecay: 0.60, slapAmp: 1.1, kickGain: 3.0 }
};

var DEFAULT_ZONE = { stiffness: 0.45, damping: 0.55, mass: 1.0, maxDispMm: 18, rippleSpeedMs: 1.2, rippleDecay: 0.55, slapAmp: 1.0 };

function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }
function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

/* Runtime bone-name normalization (measured 2026-11-16, Adri served GLB):
 * the names in the GLB JSON chunk are NOT the names three.js exposes at
 * runtime. Dots are stripped (DEF-thigh.L -> DEF-thighL), case shifts
 * (Hips -> hips), and driver suffixes appear (abdomenLower ->
 * abdomenLower(drv)). Presets are written in RAW glTF names (the
 * inventory's names); matching normalizes BOTH sides — lowercase, drop
 * parenthetical suffixes, drop every non-alphanumeric — so a preset
 * written from the inventory resolves against the runtime rig. The
 * report keeps the preset's original spelling. */
function normName(nm) {
  return String(nm).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
}

/* Component read for a (possibly interleaved) BufferAttribute. three r147
 * has no generic getComponent(); item v's components are getX/getY/getZ/
 * getW(v) — these honor stride/offset for interleaved attributes. */
function attrComp(attr, v, k) {
  if (k === 0) return attr.getX(v);
  if (k === 1) return attr.getY(v);
  if (k === 2) return attr.getZ(v);
  return attr.getW(v);
}

/* Map 0..1 preset stiffness/damping onto per-step solver numbers.
 * retain: Verlet velocity retention per step (1 = no damping).
 * springK: per-step pull back to rest (0..1).
 * relax: edge-constraint relaxation per iteration. */
function solverParams(z) {
  var stiffness = z.stiffness == null ? 0.45 : z.stiffness;
  var damping = z.damping == null ? 0.55 : z.damping;
  var mass = z.mass == null ? 1.0 : z.mass;
  var retain = 1 - (0.05 + damping * 0.085);
  return {
    retain: retain,
    /* kickScale: a one-step Verlet velocity coasts ~1/(1-retain) steps
     * before the spring catches it (measured 2026-11-16: unscaled kicks
     * saturated EVERY zone at its maxDisp clamp — soft touch peaked the
     * same 18 mm as a hard slap). Velocity kicks are therefore expressed
     * in ACHIEVED-displacement units and multiplied by (1-retain), so a
     * kick of X mm peaks near X mm and force scaling survives.
     * kickGain: the empirical top-up (see PRESET_BEHAVIORS) — the
     * spring + edge relaxation eat more throw than the 1/(1-retain)
     * model predicts, 1.5-4x depending on behavior; region masks get
     * REGION_BOOST on top (measured 1.65x weaker than bone masks). */
    kickScale: 1 - retain,
    kickGain: (z.kickGain != null ? z.kickGain : 1.0) * (z.region ? REGION_BOOST : 1.0),
    springK: (0.03 + stiffness * 0.22) / mass,
    relax: 0.15 + stiffness * 0.55,
    iters: stiffness > 0.7 ? 2 : 1
  };
}

/* ---- zone masks from the mesh's own skin weights ----
 * zoneDef: { zone, source: [joint names] } -> weight mask, OR
 * zoneDef: { zone, region: { anchors: [joint names], radius: m } }
 *   -> anchor-joint weights x radial falloff from the NEAREST anchor.
 *   Used ONLY where the inventory proves no bone exists for the zone
 *   (all bellies; Adri/Kiriko/v25 glutes). The preset JSON must say
 *   `region: true` on such zones so the mask origin is honest.
 * Returns { weights: Float32Array(N) (0..1 per geometry vertex),
 *           foundJoints: [...], missingJoints: [...] }.
 * Threshold: a vertex joins the zone at weight >= 0.08. */
function buildZoneMask(geo, boneIndexByName, zoneDef, anchorPos) {
  var n = geo.attributes.position.count;
  var weights = new Float32Array(n);
  var found = [], missing = [];
  var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  var names = zoneDef.source || (zoneDef.region && zoneDef.region.anchors) || [];
  /* P3 fix (2026-11-17): a zone source may be a single bone name as a
   * STRING, or a slash-joined pair ('DEF-thigh.L/R', 'abdomenLower/Upper
   * region mask') — the Adri preset stores them that way, and the
   * pre-wipe staged copy handled them (the pilot's Adri glute slap
   * rippled). The copy restored from main calls names.forEach directly
   * and throws 'names.forEach is not a function' on a string, killing
   * attach() for Adri (all zones) and Kiriko (face_cheek_R). Split a
   * string on '/'; descriptive fragments simply miss the bone lookup
   * and land in missingJoints, which is the honest outcome. */
  if (typeof names === 'string') names = names.split('/');
  var wanted = {};
  names.forEach(function (nm) {
    /* boneIndexByName is keyed by normName(); resolve the preset's raw
     * glTF spelling through the same normalization. */
    var idx = boneIndexByName[normName(nm)];
    if (idx == null) idx = boneIndexByName[nm];
    if (idx != null) { wanted[idx] = 1; found.push(nm); }
    else {
      /* P3 fix (2026-11-17): descriptive zone sources ('pelvis/thigh
       * region mask') name a REGION, not a literal bone — the Adri
       * preset stores them that way and the pre-wipe staged copy resolved
       * them (the pilot's Adri glute slap rippled). The copy restored
       * from main drops such zones entirely ('no zone glutes' at slap
       * time), because the GLB's bones are DEF-prefixed ('DEF-pelvisL')
       * and driver-suffixed ('abdomenLower(drv)'). Fall back to a
       * contains-match on the normalized name: only bones that actually
       * skin verts can contribute (the mask loop sums skin weights), so
       * extra candidates (IK poles, drivers) are harmless. */
      var frag = normName(nm);
      var hits = 0;
      if (frag.length >= 4) {
        /* P3 fix 2 (2026-11-17): descriptive fragments like 'thigh region
         * mask' name a region in WORDS — 'thigh' is the bone fragment,
         * 'region'/'mask' are prose. The pelvis bones found by the plain
         * contains-match skin NOTHING on the Adri GLB (measured: glutes
         * weld=0 with pelvis ~4), while the thigh bones skin the
         * gluteal fold — so match each word >= 4 chars and union them.
         * NOTE: split the RAW name — normName() already stripped the
         * separators, so splitting the normalized fragment finds nothing. */
        var words = String(nm).split(/[^A-Za-z0-9]+/).map(normName).filter(function (w) { return w.length >= 4; });
        if (!words.length) words = [frag];
        Object.keys(boneIndexByName).forEach(function (key) {
          if (hits >= 8) return;
          for (var wi = 0; wi < words.length; wi++) {
            if (key.indexOf(words[wi]) !== -1) { wanted[boneIndexByName[key]] = 1; hits++; break; }
          }
        });
      }
      if (hits) found.push(nm + ' ~' + hits);
      else missing.push(nm);
    }
  });
  /* NOTE (measured 2026-11-16): glTF-Transform exports interleave vertex
   * attributes, so `.array[v*4+k]` reads GARBAGE for skinIndex/skinWeight
   * (joint indices like 18962 on a 727-bone rig, weights of 1.68 / -0.99).
   * Always read through the BufferAttribute getters, which honor stride
   * and offset for interleaved and plain attributes alike. */
  var posAttr = geo.attributes.position;
  var radius = zoneDef.region ? (zoneDef.region.radius || 0.18) : 0;
  /* Region masks: falloff from the NEAREST anchor joint (min distance),
   * not from the anchors' centroid — a centroid pulls the zone toward the
   * middle and starves it (measured 2026-11-16: Adri glutes 139 particles
   * on centroid falloff; belly built 0 because belly verts are weighted
   * to the MIDDLE spine segments, not the chain ends). */
  var anchors = (zoneDef.region && anchorPos) ? anchorPos : null;
  for (var v = 0; v < n; v++) {
    var w = 0;
    if (si && sw) {
      for (var k = 0; k < 4; k++) {
        if (wanted[attrComp(si, v, k)]) w += attrComp(sw, v, k);
      }
    }
    if (zoneDef.region) {
      var fall = 0;
      if (anchors && anchors.length) {
        var px = posAttr.getX(v), py = posAttr.getY(v), pz = posAttr.getZ(v);
        for (var a = 0; a < anchors.length; a++) {
          var dx = px - anchors[a][0], dy = py - anchors[a][1], dz = pz - anchors[a][2];
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          var f = 1 - smoothstep(radius * 0.35, radius, d);
          if (f > fall) fall = f;
        }
      }
      /* region mask = anchor weight (or 1 if the mesh has no skinning)
       * times radial falloff; without anchor weights the falloff alone
       * would grab the whole torso, so require w > 0 when skinned. */
      w = (si ? w : 1) * fall;
    }
    weights[v] = clamp(w, 0, 1);
  }
  return { weights: weights, foundJoints: found, missingJoints: missing };
}

/* Weld zone vertices by position (1e-4 m quantize) so seam-split
 * duplicates share one particle. Returns { particleOfVert: Int32Array(N),
 * particles: [{x,y,z}], count }. Only verts with weight >= threshold. */
function weldZone(geo, weights, threshold) {
  var posAttr = geo.attributes.position; /* getters: see interleave note in buildZoneMask */
  var n = geo.attributes.position.count;
  var map = {};
  var particleOfVert = new Int32Array(n).fill(-1);
  var particles = [];
  for (var v = 0; v < n; v++) {
    if (weights[v] < threshold) continue;
    var px = posAttr.getX(v), py = posAttr.getY(v), pz = posAttr.getZ(v);
    var key = px.toFixed(4) + ',' + py.toFixed(4) + ',' + pz.toFixed(4);
    var pi = map[key];
    if (pi === undefined) {
      pi = particles.length;
      map[key] = pi;
      particles.push({ x: px, y: py, z: pz, mask: weights[v] });
    } else if (weights[v] > particles[pi].mask) {
      particles[pi].mask = weights[v];
    }
    particleOfVert[v] = pi;
  }
  return { particleOfVert: particleOfVert, particles: particles, count: particles.length };
}

/* Edges from the mesh index, restricted to one zone's particles. */
function zoneEdges(geo, particleOfVert, zoneParticles) {
  var index = geo.index ? geo.index.array : null;
  var n = geo.attributes.position.count;
  var triCount = index ? index.length / 3 : n / 3;
  var seen = {};
  var edges = [];
  function vertAt(t, k) { return index ? index[t * 3 + k] : t * 3 + k; }
  for (var t = 0; t < triCount; t++) {
    for (var k = 0; k < 3; k++) {
      var a = particleOfVert[vertAt(t, k)], b = particleOfVert[vertAt(t, (k + 1) % 3)];
      if (a < 0 || b < 0 || a === b) continue;
      var key = a < b ? a * 1000003 + b : b * 1000003 + a;
      if (seen[key]) continue;
      seen[key] = 1;
      edges.push(a, b);
    }
  }
  var rest = new Float32Array(edges.length / 2);
  for (var e = 0; e < rest.length; e++) {
    var pa = zoneParticles[edges[e * 2]], pb = zoneParticles[edges[e * 2 + 1]];
    var dx = pa.x - pb.x, dy = pa.y - pb.y, dz = pa.z - pb.z;
    rest[e] = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  }
  return { edges: new Int32Array(edges), rest: rest };
}

/* ---- one attached model ---- */
function attach(THREE, root, preset, opts) {
  opts = opts || {};
  var threshold = preset.maskThreshold != null ? preset.maskThreshold : 0.08;
  var meshes = [];
  /* Preset-level mesh skip (regex on mesh name), e.g. hair: hair verts
   * can carry spine weights (neck attachment) and would otherwise join
   * a torso zone — hair is not flesh and must not jiggle with a slap
   * (measured 2026-11-16: 150 of 173 breast-region particles on the
   * three-bodies Megami sat on the 109k-vert hair mesh). Default: off. */
  var skipMeshRe = preset.skipMeshRe ? new RegExp(preset.skipMeshRe, 'i') : null;
  root.traverse(function (o) {
    if (o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) {
      if (skipMeshRe && skipMeshRe.test(o.name || '')) return;
      meshes.push(o);
    }
  });
  if (!meshes.length) return { ok: false, error: 'no SkinnedMesh under root' };

  var boneEngine = null;
  if (root && typeof window !== 'undefined' && __pppJiggle()) {
    try {
      boneEngine = __pppJiggle().create(THREE, root, {
        stiffness: (preset.bone && preset.bone.stiffness) || 60,
        damping: (preset.bone && preset.bone.damping) || 1.4,
        gravity: (preset.bone && preset.bone.gravity) || 1.0,
        sizes: (preset.bone && preset.bone.sizes) || {}
      });
    } catch (e) { boneEngine = null; }
  }
  if (boneEngine) {
    /* Upstream JiggleEngine's 'butt' category regex includes /cheek/,
     * which ropes FACE cheek bones as butt chains (measured: Adri gets
     * 8 one-bone 'butt' chains that are all face cheeks). A chain is a
     * real butt chain only if at least one bone names butt/glute; pure
     * cheek chains are disabled here — not by forking jiggle-engine.js. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId !== 'butt') return;
      var real = ch.bones.some(function (b) { return /butt|glute/i.test(b.name); });
      if (!real) ch.enabled = false;
    });
    /* 'belly' chains rope the AXIAL spine (measured: Kiriko's belly chain
     * is abdomenLower/abdomenUpper/chestLower/chestUpper — a 4-bone
     * vertical chain). A Verlet rope whose points sit ABOVE its pinned
     * root is an inverted pendulum: gravity flips it to hang downward and
     * poseBones folds the torso ~180° (measured 2026-11-16: chestUpper
     * y +0.53 -> -0.05 over 120 idle steps; the torso renders upside
     * down). The spine is structural, not jiggle flesh — the belly
     * SURFACE zone (Heavy Fat lattice) carries the effect. Belly chains
     * are disabled here; breast/butt/thigh/hair/tail/skirt chains (true
     * appendage flesh) are untouched. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId === 'belly') ch.enabled = false;
    });
    /* 'thigh' chains rope the LEG (measured: Adri's 22 thigh chains are
     * the DEF/ORG/MCH/fk/tweak leg bones — rigid clip-driven limb
     * segments, not dangling tissue). A Verlet rope is a gravity-hanging
     * rope: poseBones forces the shin to point along the rope, which
     * hangs down under gravity and lags the clip's leg swing, so the
     * layer RE-POSES the legs — measured 2026-11-17 (Stream D, waddle
     * f95, full vs nojiggle): DEF-footL [0.29, -0.82, 0.90] vs the clip
     * pose [0.15, -0.03, 0.05], median 1169 mm over 122 leg bones,
     * worst toes 1536 mm; the proof render showed the legs folded down
     * out of frame while the physics-off control has them extended.
     * The thigh is structural, not jiggle flesh — the thighs SURFACE
     * zone carries the effect. Thigh chains are disabled here;
     * breast/butt/hair/tail/skirt chains (true appendage flesh) are
     * untouched. Same failure class as the belly guard above. */
    boneEngine.chains.forEach(function (ch) {
      if (ch.catId === 'thigh') ch.enabled = false;
    });
  }

  /* Reference skeleton for IBM anchors (region zones). Multi-skin GLBs
   * carry one Skeleton object PER SKIN over a shared bone hierarchy, and
   * each skin's inverseBindMatrices live in a DIFFERENT frame (measured
   * 2026-11-16, three-bodies Megami: 24 skeletons; Spine1 IBM y = -0.913
   * on the breast mesh's own skeleton vs +0.234 on the body skeleton —
   * the breast region was built at the shins, and the glutes camera
   * faced backwards). The body skeleton (used by the most skinned
   * meshes) is the one whose inverses agree with the mesh frame; anchors
   * resolve through it first, falling back to the mesh's own skeleton. */
  var bodySkel = null, bodyBoneIndexByName = {};
  (function () {
    var votes = {};
    meshes.forEach(function (m) {
      var sk = m.skeleton;
      if (!sk) return;
      var key = sk.uuid;
      if (!votes[key]) votes[key] = { sk: sk, n: 0, verts: 0 };
      votes[key].n++;
      votes[key].verts += (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0);
    });
    var best = null;
    Object.keys(votes).forEach(function (k) {
      var e = votes[k];
      if (!best || e.n > best.n || (e.n === best.n && e.verts > best.verts)) best = e;
    });
    if (best) {
      bodySkel = best.sk;
      bodySkel.bones.forEach(function (b, i) { bodyBoneIndexByName[normName(b.name)] = i; });
    }
  })();

  var zones = [];       /* per-mesh zone records */
  var report = { model: preset.model || '?', meshes: [], zones: [], boneChains: boneEngine ? boneEngine.chains.length : 0 };
  var attachedMeshes = [];

  meshes.forEach(function (mesh) {
    var geo = mesh.geometry;
    var skel = mesh.skeleton;
    if (!skel) return;
    /* Keyed by normName() (see above): runtime names differ from raw
     * glTF names, so preset spellings resolve through normalization. */
    var boneIndexByName = {};
    skel.bones.forEach(function (b, i) { boneIndexByName[normName(b.name)] = i; });
    /* Anchor-joint positions in mesh-local (bind) space.
     * MUST come from the skin's inverse bind matrices (IBM), NOT from
     * bone world positions: on multi-frame rigs the skeleton lives in a
     * different frame than the mesh (measured 2026-11-16, Kiriko: mesh
     * centered at origin, skeleton feet at y~0 — the world-space joint
     * lands 0.72–0.81 m from its own weighted verts, the IBM joint lands
     * 0.11–0.13 m away). The IBM is defined in mesh space, so
     * inverse(IBM) x origin IS the joint in mesh-local bind space,
     * whatever the node transforms are. Fallback (no IBMs, e.g.
     * procedural skeletons): bone world position into mesh-local. */
    root.updateMatrixWorld(true);
    mesh.updateMatrixWorld(true);
    var invMesh = mesh.matrixWorld.clone().invert();
    function boneLocalPos(name) {
      var nn = normName(name);
      /* Prefer the BODY skeleton's IBM (see the reference-skeleton block
       * above): a mesh's own skin can carry inverses in a shifted frame,
       * which puts region anchors — and the whole zone — in the wrong
       * place. Falls back to the mesh's own skeleton below. */
      if (bodySkel) {
        var bIdx = bodyBoneIndexByName[nn];
        if (bIdx == null) bIdx = bodyBoneIndexByName[name];
        if (bIdx != null) {
          var bIbm = bodySkel.boneInverses && bodySkel.boneInverses[bIdx];
          if (bIbm) {
            var bm = bIbm.clone().invert();
            return [bm.elements[12], bm.elements[13], bm.elements[14]];
          }
        }
      }
      var idx = boneIndexByName[nn];
      if (idx == null) idx = boneIndexByName[name];
      if (idx == null) return null;
      var ibm = skel.boneInverses && skel.boneInverses[idx];
      if (ibm) {
        var m = ibm.clone().invert();
        return [m.elements[12], m.elements[13], m.elements[14]];
      }
      var b = skel.bones[idx];
      if (!b) return null;
      var wp = new THREE.Vector3();
      b.getWorldPosition(wp);
      wp.applyMatrix4(invMesh);
      return [wp.x, wp.y, wp.z];
    }

    var meshZones = [];
    (preset.zones || []).forEach(function (zd) {
      var behavior = PRESET_BEHAVIORS[zd.preset] || DEFAULT_ZONE;
      var z = {
        zone: zd.zone, preset: zd.preset || 'Soft Flesh',
        stiffness: zd.stiffness != null ? zd.stiffness : behavior.stiffness,
        damping: zd.damping != null ? zd.damping : behavior.damping,
        mass: zd.mass != null ? zd.mass : behavior.mass,
        maxDispMm: zd.maxDispMm != null ? zd.maxDispMm : behavior.maxDispMm,
        rippleSpeedMs: zd.rippleSpeedMs != null ? zd.rippleSpeedMs : behavior.rippleSpeedMs,
        rippleDecay: zd.rippleDecay != null ? zd.rippleDecay : behavior.rippleDecay,
        slapAmp: zd.slapAmp != null ? zd.slapAmp : behavior.slapAmp,
        kickGain: zd.kickGain != null ? zd.kickGain : (behavior.kickGain != null ? behavior.kickGain : 1.0),
        source: zd.source || null, region: zd.region || null
      };
      var anchorPos = null;
      if (z.region) {
        anchorPos = [];
        (z.region.anchors || []).forEach(function (nm) {
          var p = boneLocalPos(nm);
          if (p) anchorPos.push(p);
        });
        if (!anchorPos.length) return; /* no anchor bone found: zone cannot be built on this mesh */
      }
      var mask = buildZoneMask(geo, boneIndexByName, z, anchorPos);
      z.foundJoints = mask.foundJoints;
      z.missingJoints = mask.missingJoints;
      if (!z.region && !mask.foundJoints.length) return; /* bone zone with no bones on this mesh */
      /* Region masks are diffuse by nature (anchor weight x falloff):
       * they need a lower join threshold than bone masks, or the zone
       * starves (measured 2026-11-16: Adri belly 12 particles at 0.08,
       * Kiriko glutes 0). Bone zones stay at 0.08. */
      var thr = zd.threshold != null ? zd.threshold : (z.region ? 0.03 : threshold);
      var weld = weldZone(geo, mask.weights, thr);
      if (weld.count < 8) return; /* too few verts to be a zone on this mesh */
      var ed = zoneEdges(geo, weld.particleOfVert, weld.particles);
      var sp = solverParams(z);
      z.mesh = mesh;
      z.particleOfVert = weld.particleOfVert;
      z.particles = weld.particles;
      z.n = weld.count;
      z.edges = ed.edges;
      z.edgeRest = ed.rest;
      z.sp = sp;
      /* Verlet state: rest + current + previous (bind space, meters). */
      z.rest = new Float32Array(z.n * 3);
      z.pos = new Float32Array(z.n * 3);
      z.prev = new Float32Array(z.n * 3);
      z.maskArr = new Float32Array(z.n);
      z.invMass = new Float32Array(z.n);
      for (var i = 0; i < z.n; i++) {
        var p = weld.particles[i];
        z.rest[i * 3] = p.x; z.rest[i * 3 + 1] = p.y; z.rest[i * 3 + 2] = p.z;
        z.pos[i * 3] = p.x; z.pos[i * 3 + 1] = p.y; z.pos[i * 3 + 2] = p.z;
        z.prev[i * 3] = p.x; z.prev[i * 3 + 1] = p.y; z.prev[i * 3 + 2] = p.z;
        z.maskArr[i] = p.mask;
        z.invMass[i] = 0.25 + 0.75 * p.mask;
      }
      /* zone centroid (bind space) — slap targeting picks the zone by
       * nearest CENTROID, not nearest particle: adjacent zones (thigh
       * vs glute) interleave at their boundary, and nearest-particle
       * selection sent a thigh-centroid slap to the glutes (measured
       * 2026-11-16). */
      var cx = 0, cy = 0, cz = 0;
      for (var ci = 0; ci < z.n; ci++) { cx += z.rest[ci * 3]; cy += z.rest[ci * 3 + 1]; cz += z.rest[ci * 3 + 2]; }
      z.centroid = z.n ? { x: cx / z.n, y: cy / z.n, z: cz / z.n } : { x: 0, y: 0, z: 0 };
      /* per-particle restore spring: deep-in-zone particles are freest,
       * edge particles (low mask) are near-pinned. */
      z.restoreK = new Float32Array(z.n);
      for (var j = 0; j < z.n; j++) z.restoreK[j] = sp.springK * (1.05 - z.maskArr[j]);
      /* ---- MOTION DRIVE (2026-11-17, waddle re-shoot v2) ----
       * The lattice lived in BIND space with its spring pulling to the
       * bind rest pose and nothing coupling bone motion in — on a mocap
       * clip with no slap, pos == rest forever and the zone peak read
       * 0 mm (Stream D residual 9). The drive couples the skeleton in:
       * every frame the seed is the particle's CURRENT CPU-skinned
       * position (mesh-local, same math as the XPBD adapter's
       * seedLocalPositions), the spring pulls toward the seed, edge
       * rests re-base to the seeded lengths, and the scatter writes
       * the deviation from the seed (rotated into bind space by the
       * dominant bone's inverse relative quaternion, same mapping as
       * the XPBD writeBack). The peak is the deviation from the CURRENT
       * posed surface — the jiggle — not the skeletal motion.
       * On a STATIC pose the seed == the posed surface and the lattice
       * sits on it, so slap behaviour is unchanged (the spring is the
       * same restoreK; driveGain defaults to 1.0, preserving the P3
       * slap calibration — tuning the drive is a preset change, not a
       * spring change). The first drive pass SNAPS pos = prev = seed
       * (no velocity transient; the harness warmup then settles it).
       * motionDrive: false on a zone opts out (default true). */
      z.motionDrive = zd.motionDrive !== false;
      z.driveGain = zd.driveGain != null ? zd.driveGain : 1.0;
      z.driveK = new Float32Array(z.n);
      for (var dk = 0; dk < z.n; dk++) z.driveK[dk] = z.restoreK[dk] * z.driveGain;
      z.seed = new Float32Array(z.n * 3);
      z.devRot = new Float32Array(z.n * 3);
      z.edgeSeedRest = new Float32Array(ed.rest.length);
      z.domQuatInv = new Float32Array(z.n * 4);
      z.driveInit = false;
      z.vertOfParticle = new Int32Array(z.n).fill(-1);
      z.domBone = new Int32Array(z.n).fill(-1);
      for (var vv = 0; vv < weld.particleOfVert.length; vv++) {
        var pi2 = weld.particleOfVert[vv];
        if (pi2 < 0) continue;
        if (z.vertOfParticle[pi2] < 0) z.vertOfParticle[pi2] = vv;
      }
      var _si = geo.attributes.skinIndex, _sw = geo.attributes.skinWeight;
      for (var pi3 = 0; pi3 < z.n; pi3++) {
        z.seed[pi3 * 3] = z.rest[pi3 * 3];
        z.seed[pi3 * 3 + 1] = z.rest[pi3 * 3 + 1];
        z.seed[pi3 * 3 + 2] = z.rest[pi3 * 3 + 2];
        z.domQuatInv[pi3 * 4] = 0; z.domQuatInv[pi3 * 4 + 1] = 0;
        z.domQuatInv[pi3 * 4 + 2] = 0; z.domQuatInv[pi3 * 4 + 3] = 1;
        var fv = z.vertOfParticle[pi3];
        if (fv >= 0 && _si && _sw) {
          var bestW = 0, bestB = -1;
          for (var kk2 = 0; kk2 < 4; kk2++) {
            var w2 = attrComp(_sw, fv, kk2);
            if (w2 > bestW) { bestW = w2; bestB = attrComp(_si, fv, kk2); }
          }
          z.domBone[pi3] = bestB;
        }
      }
      for (var er = 0; er < ed.rest.length; er++) z.edgeSeedRest[er] = ed.rest[er];
      z.peakDispMm = 0;
      z.settledAt = -1;
      z.waves = [];
      meshZones.push(z);
      zones.push(z);
      report.zones.push({
        mesh: mesh.name || '(unnamed)', zone: z.zone, preset: z.preset,
        region: !!z.region, particles: z.n, edges: ed.edges.length / 2,
        foundJoints: z.foundJoints, missingJoints: z.missingJoints
      });
    });
    if (!meshZones.length) return;

    /* displacement attribute + shader hook (non-destructive). */
    var nVerts = geo.attributes.position.count;
    var disp = new Float32Array(nVerts * 3);
    var dispAttr = new THREE.BufferAttribute(disp, 3);
    dispAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aSqfx', dispAttr);
    /* Per-frame normal recompute (measured 2026-11-16: vertex displacement
     * with stale normals reads as flat faceting at close range — the
     * control render without SquishyFX is smooth). While the lattice is
     * moving, normals are recomputed from (rest + displacement) on a
     * scratch geometry and written back through setXYZ (works on
     * interleaved attributes in r147); when the lattice settles, the
     * authored normals are restored. Morph deltas are not included in
     * the recompute (limitation — see README). */
    var nrmRec = null;
    var nrmAttr = geo.attributes.normal;
    if (nrmAttr) {
      var basePos = new Float32Array(nVerts * 3);
      var baseNrm = new Float32Array(nVerts * 3);
      var pa = geo.attributes.position;
      for (var vi = 0; vi < nVerts; vi++) {
        basePos[vi * 3] = pa.getX(vi); basePos[vi * 3 + 1] = pa.getY(vi); basePos[vi * 3 + 2] = pa.getZ(vi);
        baseNrm[vi * 3] = nrmAttr.getX(vi); baseNrm[vi * 3 + 1] = nrmAttr.getY(vi); baseNrm[vi * 3 + 2] = nrmAttr.getZ(vi);
      }
      var scratchPos = new Float32Array(basePos);
      var scratchGeo = new THREE.BufferGeometry();
      scratchGeo.setAttribute('position', new THREE.BufferAttribute(scratchPos, 3));
      if (geo.index) scratchGeo.setIndex(geo.index);
      scratchGeo.computeVertexNormals();
      nrmRec = { basePos: basePos, baseNrm: baseNrm, scratchPos: scratchPos, scratchGeo: scratchGeo, dirty: false };
    }
    var materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach(function (mat) {
      if (!mat || !mat.onBeforeCompile) return;
      mat.userData.__sqfxPrevOnBeforeCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = function (shader) {
        shader.vertexShader = 'attribute vec3 aSqfx;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed += aSqfx;');
      };
      /* NOTE: do NOT override customProgramCacheKey with a constant —
       * that collapses distinct materials onto one program and fails
       * validation (measured 2026-11-16: Shader Error 1282 x4). The new
       * onBeforeCompile.toString() already changes the default cache key,
       * so programs recompile correctly per material. */
      mat.needsUpdate = true;
    });
    mesh.userData.__sqfx = { disp: disp, dispAttr: dispAttr, materials: materials, meshZones: meshZones, nrmRec: nrmRec };
    attachedMeshes.push(mesh);
    report.meshes.push({ name: mesh.name || '(unnamed)', verts: nVerts, zones: meshZones.map(function (z) { return z.zone; }) });
  });

  if (!zones.length) {
    return { ok: false, error: 'no zones built on any mesh', report: report };
  }

  /* Bind-space unit scale (measured 2026-11-16: Madelyn loads 0.032 m
   * tall in world units — her GLB units are not meters). All distance
   * constants (contact radius, max throw, wave speed/width) assume
   * meter-scale bind space, so derive a scale factor from the BIND-space
   * height of the BODY (union of the zone meshes' geometry bounding
   * boxes, in mesh-local coordinates — immune to root-node scales).
   * NOTE: the zone lattice itself must NOT be the measure — it spans
   * chest-to-thigh only (~1.06 m on Kiriko) and would inflate throws
   * 1.6x. scaleF = 1 when the body is already 1.2–2.2 m tall, else
   * 1.7/bindHeight. The physics stays proportional on any-unit model. */
  var minY = Infinity, maxY = -Infinity;
  /* ALL skinned meshes, not just zone meshes: zone meshes span
   * chest-to-thigh only, which would understate the body height. */
  meshes.forEach(function (mesh) {
    var g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox.min.y < minY) minY = g.boundingBox.min.y;
    if (g.boundingBox.max.y > maxY) maxY = g.boundingBox.max.y;
  });
  var bindHeight = (maxY > minY) ? (maxY - minY) : 0;
  var scaleF = (bindHeight >= 1.2 && bindHeight <= 2.2) ? 1 : (bindHeight > 0.01 ? 1.7 / bindHeight : 1);
  zones.forEach(function (z) {
    z.maxDisp = (z.maxDispMm / 1000) * scaleF;       /* bind units */
    z.rippleSpeed = z.rippleSpeedMs * scaleF;         /* bind units / s */
  });
  report.bindHeightM = Math.round(bindHeight * 1000) / 1000;
  report.scaleF = Math.round(scaleF * 10000) / 10000;
  report.enabledBoneChains = boneEngine ? boneEngine.chains.filter(function (c) { return c.enabled !== false; }).length : 0;

  /* ---- motion drive scratch (see the drive note at the restoreK block) ---- */
  var _dm = new THREE.Matrix4(), _dmInv = new THREE.Matrix4(), _dv = new THREE.Vector3();
  var _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion();
  /* Drive one zone from the CURRENT skeleton pose: seed = CPU-skinned
   * particle positions (mesh-local), edge rests re-based to the seeded
   * lengths, dominant-bone inverse relative quats cached for scatter.
   * Same skinning math as the XPBD adapter's seedLocalPositions
   * (bone.matrixWorld x boneInverse, pulled back through the inverse
   * mesh matrix). Called once per step(), before the substeps; the
   * seed is fixed within the frame. First call snaps pos = prev =
   * seed (no velocity transient at attach/teleport).
   * NOTE: invMesh uses its OWN matrix (_dmInv) — the bone-blend
   * scratch (_dm) must not alias it, or the seed is garbage. */
  function driveZone(z) {
    if (!z.motionDrive) return;
    var mesh = z.mesh, geo = mesh.geometry;
    var skel = mesh.skeleton;
    if (!skel || !skel.bones) return;
    var bones = skel.bones, boneInverses = skel.boneInverses;
    var posAttr = geo.attributes.position;
    var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    var invMesh = _dmInv.copy(mesh.matrixWorld).invert();
    var n = z.n, seed = z.seed;
    for (var i = 0; i < n; i++) {
      var vi = z.vertOfParticle[i];
      if (vi < 0) continue;
      var x = posAttr.getX(vi), y = posAttr.getY(vi), zz = posAttr.getZ(vi);
      var sx = 0, sy = 0, sz = 0;
      if (si && sw && boneInverses) {
        for (var k = 0; k < 4; k++) {
          var w = attrComp(sw, vi, k);
          if (!w) continue;
          var bi = attrComp(si, vi, k);
          var bone = bones[bi];
          if (!bone) continue;
          _dm.multiplyMatrices(bone.matrixWorld, boneInverses[bi]);
          sx += w * (_dm.elements[0] * x + _dm.elements[4] * y + _dm.elements[8] * zz + _dm.elements[12]);
          sy += w * (_dm.elements[1] * x + _dm.elements[5] * y + _dm.elements[9] * zz + _dm.elements[13]);
          sz += w * (_dm.elements[2] * x + _dm.elements[6] * y + _dm.elements[10] * zz + _dm.elements[14]);
        }
      } else { sx = x; sy = y; sz = zz; }
      _dv.set(sx, sy, sz).applyMatrix4(invMesh);
      seed[i * 3] = _dv.x; seed[i * 3 + 1] = _dv.y; seed[i * 3 + 2] = _dv.z;
    }
    /* Re-base edge rest lengths to the seeded (posed) lengths — same
     * FIX X2 reasoning as the XPBD adapter: bind-length edges would
     * drag the posed lattice back toward the T-pose. */
    var edges = z.edges, eRest = z.edgeSeedRest;
    for (var e = 0; e < eRest.length; e++) {
      var a = edges[e * 2], b = edges[e * 2 + 1];
      var ex = seed[b * 3] - seed[a * 3];
      var ey = seed[b * 3 + 1] - seed[a * 3 + 1];
      var ez = seed[b * 3 + 2] - seed[a * 3 + 2];
      eRest[e] = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6;
    }
    /* Dominant-bone inverse relative quats for scatter (same mapping
     * as the XPBD writeBack: qRel^-1, qRel = qMesh^-1 * qBone). */
    mesh.getWorldQuaternion(_dq2).invert();
    for (var p = 0; p < n; p++) {
      var db = z.domBone[p];
      if (db >= 0 && bones[db]) {
        bones[db].getWorldQuaternion(_dq);
        _dq.premultiply(_dq2);
        _dq.invert();
        z.domQuatInv[p * 4] = _dq.x; z.domQuatInv[p * 4 + 1] = _dq.y;
        z.domQuatInv[p * 4 + 2] = _dq.z; z.domQuatInv[p * 4 + 3] = _dq.w;
      } else {
        z.domQuatInv[p * 4] = 0; z.domQuatInv[p * 4 + 1] = 0;
        z.domQuatInv[p * 4 + 2] = 0; z.domQuatInv[p * 4 + 3] = 1;
      }
    }
    if (!z.driveInit) {
      z.pos.set(seed);
      z.prev.set(seed);
      z.driveInit = true;
    }
    /* Seed movement diagnostic (motion drive): max per-frame seed
     * displacement for this zone, in bind units. Exposed via
     * api.seedMoveMm(). A healthy drive on a mocap clip moves the seed
     * a few mm/frame; a jump of tens of mm means the seed teleported
     * (stale bone matrices at the snap, or a bad skinning). */
    if (!z.prevSeed) {
      z.prevSeed = new Float32Array(z.n * 3);
      z.prevSeed.set(seed);
      z.seedMove = 0;
    } else {
      var sm = 0;
      for (var mi = 0; mi < n; mi++) {
        var mdx = seed[mi * 3] - z.prevSeed[mi * 3];
        var mdy = seed[mi * 3 + 1] - z.prevSeed[mi * 3 + 1];
        var mdz = seed[mi * 3 + 2] - z.prevSeed[mi * 3 + 2];
        var md = Math.sqrt(mdx * mdx + mdy * mdy + mdz * mdz);
        if (md > sm) sm = md;
      }
      z.seedMove = sm;
      z.prevSeed.set(seed);
    }
  }

  var api = {
    ok: true,
    preset: preset,
    zones: zones,
    boneEngine: boneEngine,
    report: report,
    scaleF: scaleF,
    bindHeightM: bindHeight,
    time: 0,
    lastSlap: null,
    stepMs: 0,

    /* Slap / touch at a WORLD point, along a WORLD direction.
     * force01: 0..1 — 0.15 soft touch, 1.0 full slap (spec 1.1).
     * trigger: 'sphere' | 'plane' | null (null = plain impulse, no wave).
     * Returns { zone, distM, force, peakMm } or { ok:false }. */
    slap: function (pointWorld, dirWorld, force01, opts2) {
      opts2 = opts2 || {};
      force01 = clamp(force01 == null ? 0.6 : force01, 0, 1);
      var trigger = opts2.trigger !== undefined ? opts2.trigger : ((preset.trigger && preset.trigger.default) || 'sphere');
      /* Zone first: the zone whose NEAREST PARTICLE is closest to the hit
       * point. (Nearest-CENTROID misfires for edge/apex hits — the
       * centroid is the mean of a spread-out sub-zone, so a buttock-apex
       * hit sat nearer a thigh sub-zone's centroid (0.207 m) than any
       * glute centroid (0.264 m), and the slap failed at 0.49 m even
       * though a glute particle sat exactly ON the hit point, measured
       * 2026-11-16 on megami-served. The slap point is always a surface
       * point — a tap raycast or the camera-facing apex — so the nearest
       * particle IS the flesh that was hit. The slap point is converted
       * into EACH zone mesh's local (bind) space, because meshes in one
       * GLB need not share a node transform. Then the nearest particle
       * within that zone. ZONE HINT (opts2.zone): zones overlap on shared
       * boundary verts (Adri's glute region and thigh bone zone share the
       * upper-buttock verts, so the glute apex is distance 0 from BOTH —
       * the first zone in array order won and the glute slap landed on
       * the thighs, measured 2026-11-16). When the caller names the zone
       * it aimed at, that zone wins if it has a particle within the
       * acceptance radius; otherwise the global nearest particle wins. */
      var bestZone = null, bestD2 = Infinity, bestLp = null, bestLd = null;
      var hintZone = null, hintD2 = Infinity, hintLp = null, hintLd = null;
      var wantZone = opts2.zone || null;
      zones.forEach(function (z) {
        var inv = z.mesh.matrixWorld.clone().invert();
        var lp = pointWorld.clone().applyMatrix4(inv);
        var ld = dirWorld.clone().transformDirection(inv);
        var d2min = Infinity;
        for (var i = 0; i < z.n; i++) {
          var dx2 = z.rest[i * 3] - lp.x, dy2 = z.rest[i * 3 + 1] - lp.y, dz2 = z.rest[i * 3 + 2] - lp.z;
          var d22 = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;
          if (d22 < d2min) d2min = d22;
        }
        if (d2min < bestD2) { bestD2 = d2min; bestZone = z; bestLp = lp; bestLd = ld; }
        if (wantZone && z.zone === wantZone && d2min < hintD2) { hintD2 = d2min; hintZone = z; hintLp = lp; hintLd = ld; }
      });
      if (hintZone && hintD2 <= 0.35 * 0.35) { bestZone = hintZone; bestD2 = hintD2; bestLp = hintLp; bestLd = hintLd; }
      var lp = bestLp, ld = bestLd;
      if (!bestZone || bestD2 > 0.35 * 0.35) {
        return { ok: false, reason: 'no zone vertex within 0.35 m of slap point', distM: Math.sqrt(bestD2) };
      }
      var z0 = bestZone;
      /* force-reactive impulse (spec 1.1-1.3): amplitude scales with
       * force; contact area moves most, falloff across the zone.
       * amp is the INTENDED achieved throw (bind units); the velocity
       * kick is amp x kickScale (see solverParams — unscaled velocity
       * coasts ~1/(1-retain) and saturates the clamp at any force). */
      var R = 0.22 * (api.scaleF || 1); /* contact radius, bind units */
      var amp = (z0.slapAmp * (z0.maxDisp != null ? z0.maxDisp : z0.maxDispMm / 1000)) * (0.25 + 0.75 * force01);
      for (var i = 0; i < z0.n; i++) {
        var dx = z0.rest[i * 3] - lp.x, dy = z0.rest[i * 3 + 1] - lp.y, dz = z0.rest[i * 3 + 2] - lp.z;
        var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > R) continue;
        var fall = (1 - d / R);
        fall = fall * fall;
        var push = amp * z0.sp.kickScale * z0.sp.kickGain * fall * z0.maskArr[i];
        /* Verlet velocity kick: prev -= dir * push (push = bind units/step). */
        z0.prev[i * 3] -= ld.x * push;
        z0.prev[i * 3 + 1] -= ld.y * push;
        z0.prev[i * 3 + 2] -= ld.z * push;
      }
      z0.peakDispMm = Math.max(z0.peakDispMm, amp * 1000 / (api.scaleF || 1));
      /* Slap Wave (spec §3): auto-fired on every slap; the front runs at
       * rippleSpeedMs and re-kicks particles as it passes. */
      if (trigger) {
        z0.waves.push({
          mode: trigger, t0: api.time,
          ox: lp.x, oy: lp.y, oz: lp.z,
          dx: ld.x, dy: ld.y, dz: ld.z,
          speed: z0.rippleSpeed != null ? z0.rippleSpeed : z0.rippleSpeedMs, decay: z0.rippleDecay,
          /* The wave is a SLAP wave: it scales with force AGAIN on top of
           * amp's own force factor (measured 2026-11-16: with a
           * force-linear wave, the soft-touch peak was 6.4 mm vs the hard
           * slap's 10.4 — a 1.6x ratio instead of the designed 2.76x,
           * because the late-arriving wave doubled the small soft peak
           * while adding little to the hard one). At force 1.0 this is
           * unchanged, so the hard-slap calibration in §5 still holds. */
          amp: amp * 0.4 * force01, width: 0.06 * (api.scaleF || 1),
          duration: preset.trigger && preset.trigger.duration != null ? preset.trigger.duration : 1.2
        });
      }
      /* Bone layer: same slap, force-scaled power (existing kickAt). */
      if (boneEngine) {
        try { boneEngine.kickAt(pointWorld, dirWorld, 0.02 + 0.09 * force01, 0.45); } catch (e) {}
      }
      api.lastSlap = { zone: z0.zone, at: api.time, force: force01, trigger: trigger, distM: Math.sqrt(bestD2) };
      return { ok: true, zone: z0.zone, distM: Math.sqrt(bestD2), force: force01, peakMm: Math.round(amp * 1000 / (api.scaleF || 1) * 10) / 10 };
    },

    step: function (dt) {
      var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      api.time += dt;
      /* Motion drive (2026-11-17): seed every zone from the current
       * skeleton pose BEFORE the substeps, once per frame. Refresh the
       * whole model matrixWorld first — FSMP.step (which runs before
       * this in body-physics.js) moved bones after the harness's own
       * updateMatrixWorld, and the drive's skinning needs current
       * bone.matrixWorld values. The seed is fixed within the frame;
       * stepZone then integrates the lattice toward the moving seed
       * (the lag/overshoot IS the jiggle). */
      root.updateMatrixWorld(true);
      zones.forEach(function (z) { driveZone(z); });
      var sub = dt > 0.025 ? 2 : 1;
      var sdt = dt / sub;
      for (var s = 0; s < sub; s++) {
        zones.forEach(function (z) { stepZone(z, sdt, api.time); });
      }
      if (boneEngine) { try { boneEngine.step(dt); } catch (e) {} }
      /* scatter particle displacement -> per-vertex attribute.
       * With the drive, the displacement is the deviation from the
       * CURRENT seeded surface, rotated into bind space by the
       * dominant bone's inverse relative quaternion (same mapping as
       * the XPBD writeBack); without it, the legacy pos - rest. */
      var _sq = new THREE.Quaternion(), _sv = new THREE.Vector3();
      attachedMeshes.forEach(function (mesh) {
        var rec = mesh.userData.__sqfx;
        if (!rec) return;
        rec.disp.fill(0);
        var maxD2 = 0;
        rec.meshZones.forEach(function (z) {
          var driving = z.motionDrive && z.driveInit;
          var devRot = z.devRot;
          if (driving) {
            for (var di = 0; di < z.n; di++) {
              var ddx = z.pos[di * 3] - z.seed[di * 3];
              var ddy = z.pos[di * 3 + 1] - z.seed[di * 3 + 1];
              var ddz = z.pos[di * 3 + 2] - z.seed[di * 3 + 2];
              _sq.set(z.domQuatInv[di * 4], z.domQuatInv[di * 4 + 1], z.domQuatInv[di * 4 + 2], z.domQuatInv[di * 4 + 3]);
              _sv.set(ddx, ddy, ddz).applyQuaternion(_sq);
              devRot[di * 3] = _sv.x; devRot[di * 3 + 1] = _sv.y; devRot[di * 3 + 2] = _sv.z;
            }
          }
          var pov = z.particleOfVert;
          for (var v = 0; v < pov.length; v++) {
            var pi = pov[v];
            if (pi < 0) continue;
            var dx, dy, dz;
            if (driving) {
              dx = devRot[pi * 3]; dy = devRot[pi * 3 + 1]; dz = devRot[pi * 3 + 2];
            } else {
              dx = z.pos[pi * 3] - z.rest[pi * 3];
              dy = z.pos[pi * 3 + 1] - z.rest[pi * 3 + 1];
              dz = z.pos[pi * 3 + 2] - z.rest[pi * 3 + 2];
            }
            rec.disp[v * 3] = dx; rec.disp[v * 3 + 1] = dy; rec.disp[v * 3 + 2] = dz;
            var d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > maxD2) maxD2 = d2;
          }
        });
        rec.dispAttr.needsUpdate = true;
        /* normals from displaced positions while moving; restore the
         * authored normals once the lattice is at rest (< 0.5 mm). */
        var nr = rec.nrmRec;
        if (nr) {
          var moving = Math.sqrt(maxD2) > 0.0005;
          var geo = mesh.geometry, nrmAttr = geo.attributes.normal;
          if (moving) {
            var n = nr.basePos.length;
            for (var vi = 0; vi < n; vi++) nr.scratchPos[vi] = nr.basePos[vi] + rec.disp[vi];
            nr.scratchGeo.attributes.position.needsUpdate = true;
            nr.scratchGeo.computeVertexNormals();
            var sn = nr.scratchGeo.attributes.normal;
            var nv = sn.count;
            for (var ni = 0; ni < nv; ni++) nrmAttr.setXYZ(ni, sn.getX(ni), sn.getY(ni), sn.getZ(ni));
            nrmAttr.needsUpdate = true;
            nr.dirty = true;
          } else if (nr.dirty) {
            var bn = nr.baseNrm, nn = bn.length / 3;
            for (var bi = 0; bi < nn; bi++) nrmAttr.setXYZ(bi, bn[bi * 3], bn[bi * 3 + 1], bn[bi * 3 + 2]);
            nrmAttr.needsUpdate = true;
            nr.dirty = false;
          }
        }
      });
      var t1 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      api.stepMs = t1 - t0;
    },

    /* Peak displacement right now (mm, real-world scale) per zone +
     * overall; used by the harness gate (force scaling, settle,
     * residual jitter). Bind units are divided back out by scaleF.
     * With the motion drive, the peak is the deviation from the
     * CURRENT seeded surface (the jiggle) — measuring from the bind
     * rest would report the skeletal motion as jiggle. */
    peakNowMm: function () {
      var out = {}, overall = 0;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        var ref = (z.motionDrive && z.driveInit) ? z.seed : z.rest;
        var peak = 0;
        for (var i = 0; i < z.n; i++) {
          var dx = z.pos[i * 3] - ref[i * 3], dy = z.pos[i * 3 + 1] - ref[i * 3 + 1], dz = z.pos[i * 3 + 2] - ref[i * 3 + 2];
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz) * 1000 / sf;
          if (d > peak) peak = d;
        }
        /* Same-named sub-zones (Adri belly/glutes) max-aggregate: an
         * overwrite here reported the untouched sub-zone's 0 (measured
         * 2026-11-16 — belly/glutes sampled 0.0 while the kicked
         * sub-zone peaked). */
        out[z.zone] = Math.round(Math.max(out[z.zone] || 0, peak) * 10) / 10;
        if (peak > overall) overall = peak;
      });
      out._overall = Math.round(overall * 10) / 10;
      return out;
    },

    /* Max per-frame seed displacement (mm, real-world scale) per zone —
     * the motion-drive diagnostic: how far the skeleton moved the
     * seeded surface since the last drive pass. */
    seedMoveMm: function () {
      var out = {};
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        var sm = (z.seedMove || 0) * 1000 / sf;
        out[z.zone] = Math.round(Math.max(out[z.zone] || 0, sm) * 10) / 10;
      });
      return out;
    },

    /* Per-side lateral deviation (mm) of one zone, split by the sign of
     * the particle's BIND x (mesh-local left/right). Returns the signed
     * mean lateral (x) deviation of (pos - seed) per side + the peak
     * |x| deviation per side. The waddle gate reads the glutes zone:
     * the two cheeks must move differentially (per-side >= +/-1.4 cm
     * on the source). Keyed negX/posX — the caller labels L/R from
     * the thigh-bone bind positions. Null when the zone has no drive. */
    lateralBySide: function (zoneName) {
      var out = null;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        if (z.zone !== zoneName || out) return;
        if (!z.motionDrive || !z.driveInit) return;
        var neg = { sum: 0, n: 0, peak: 0 }, pos = { sum: 0, n: 0, peak: 0 };
        for (var i = 0; i < z.n; i++) {
          var dx = (z.pos[i * 3] - z.seed[i * 3]) * 1000 / sf;
          var side = z.rest[i * 3] < 0 ? neg : pos;
          side.sum += dx; side.n++;
          var ax = Math.abs(dx);
          if (ax > side.peak) side.peak = ax;
        }
        out = {
          negX: { meanMm: neg.n ? Math.round(neg.sum / neg.n * 10) / 10 : 0, peakMm: Math.round(neg.peak * 10) / 10, n: neg.n },
          posX: { meanMm: pos.n ? Math.round(pos.sum / pos.n * 10) / 10 : 0, peakMm: Math.round(pos.peak * 10) / 10, n: pos.n },
          diffMm: Math.round(Math.abs((neg.n ? neg.sum / neg.n : 0) - (pos.n ? pos.sum / pos.n : 0)) * 10) / 10
        };
      });
      return out;
    },

    /* Per-side SEED position (mm) of one zone, split by the sign of the
     * particle's BIND x. The seed is the CPU-skinned (posed) vertex
     * position — i.e. the actual glute landmark position from the
     * MOCAP (bones), not the lattice lag. Returns the per-side mean
     * seed (x, y, z) + the per-axis difference between the sides.
     * The waddle source number "per-side glute differential >= +/-1.4
     * cm" is a MOCAP number (pelvis sway 6.6-6.8 cm + roll 10-10.7 deg
     * moving the two glute landmarks differently) — it lives in the
     * SEED differential, not in the lattice-lag differential that
     * lateralBySide measures. The pelvis translation cancels in the
     * L-R difference, isolating the differential (roll + asymmetric
     * thigh motion). Null when the zone has no drive. */
    seedLateralBySide: function (zoneName) {
      var out = null;
      var sf = api.scaleF || 1;
      zones.forEach(function (z) {
        if (z.zone !== zoneName || out) return;
        if (!z.motionDrive || !z.driveInit) return;
        var neg = { sx: 0, sy: 0, sz: 0, n: 0 }, pos = { sx: 0, sy: 0, sz: 0, n: 0 };
        for (var i = 0; i < z.n; i++) {
          var side = z.rest[i * 3] < 0 ? neg : pos;
          side.sx += z.seed[i * 3]; side.sy += z.seed[i * 3 + 1]; side.sz += z.seed[i * 3 + 2]; side.n++;
        }
        var k = 1000 / sf;
        var nm = neg.n ? { x: neg.sx / neg.n * k, y: neg.sy / neg.n * k, z: neg.sz / neg.n * k } : { x: 0, y: 0, z: 0 };
        var pm = pos.n ? { x: pos.sx / pos.n * k, y: pos.sy / pos.n * k, z: pos.sz / pos.n * k } : { x: 0, y: 0, z: 0 };
        var r1 = function (v) { return Math.round(v * 10) / 10; };
        out = {
          negX: { x: r1(nm.x), y: r1(nm.y), z: r1(nm.z), n: neg.n },
          posX: { x: r1(pm.x), y: r1(pm.y), z: r1(pm.z), n: pos.n },
          diffXmm: r1(Math.abs(nm.x - pm.x)),
          diffYmm: r1(Math.abs(nm.y - pm.y)),
          diffZmm: r1(Math.abs(nm.z - pm.z))
        };
      });
      return out;
    },

    detach: function () {
      attachedMeshes.forEach(function (mesh) {
        var rec = mesh.userData.__sqfx;
        if (!rec) return;
        rec.materials.forEach(function (mat) {
          if (!mat) return;
          if (mat.userData.__sqfxPrevOnBeforeCompile !== undefined) mat.onBeforeCompile = mat.userData.__sqfxPrevOnBeforeCompile;
          mat.needsUpdate = true;
        });
        mesh.geometry.deleteAttribute('aSqfx');
        var nr = rec.nrmRec;
        if (nr && nr.dirty) {
          var nrmAttr = mesh.geometry.attributes.normal, bn = nr.baseNrm, nn = bn.length / 3;
          for (var bi = 0; bi < nn; bi++) nrmAttr.setXYZ(bi, bn[bi * 3], bn[bi * 3 + 1], bn[bi * 3 + 2]);
          nrmAttr.needsUpdate = true;
        }
        delete mesh.userData.__sqfx;
      });
      zones.length = 0;
    }
  };
  return api;
}

function stepZone(z, dt, time) {
  var n = z.n, pos = z.pos, prev = z.prev, rest = z.rest;
  /* Motion drive (2026-11-17): when the drive is live, the spring
   * target is the CURRENT seeded surface (not the bind rest), the edge
   * rests are the seeded lengths, and the spring is driveK — so the
   * lattice trails the moving skeleton and the lag/overshoot is the
   * jiggle. When the drive is off (or before its first snap), this is
   * exactly the original bind-space behaviour. */
  var driving = z.motionDrive && z.driveInit;
  var tgt = driving ? z.seed : z.rest;
  var kkArr = driving ? z.driveK : z.restoreK;
  var retain = z.sp.retain;
  var maxDisp = z.maxDisp != null ? z.maxDisp : z.maxDispMm / 1000;
  var i, i3;
  /* Verlet integrate + spring back to rest (no gravity in the surface
   * layer: sag is carried by the bone ropes; bind-space gravity would be
   * wrong under a rotated model root). */
  for (i = 0; i < n; i++) {
    i3 = i * 3;
    var vx = (pos[i3] - prev[i3]) * retain;
    var vy = (pos[i3 + 1] - prev[i3 + 1]) * retain;
    var vz = (pos[i3 + 2] - prev[i3 + 2]) * retain;
    prev[i3] = pos[i3]; prev[i3 + 1] = pos[i3 + 1]; prev[i3 + 2] = pos[i3 + 2];
    var k = kkArr[i];
    pos[i3] += vx + (tgt[i3] - pos[i3]) * k;
    pos[i3 + 1] += vy + (tgt[i3 + 1] - pos[i3 + 1]) * k;
    pos[i3 + 2] += vz + (tgt[i3 + 2] - pos[i3 + 2]) * k;
  }
  /* Edge distance constraints: this coupling is what propagates the
   * ripple across the surface (spec §2.1/2.5). */
  var edges = z.edges, edgeRest = driving ? z.edgeSeedRest : z.edgeRest, relax = z.sp.relax;
  for (var it = 0; it < z.sp.iters; it++) {
    for (var e = 0; e < edgeRest.length; e++) {
      var a = edges[e * 2], b = edges[e * 2 + 1];
      var a3 = a * 3, b3 = b * 3;
      var dx = pos[b3] - pos[a3], dy = pos[b3 + 1] - pos[a3 + 1], dz = pos[b3 + 2] - pos[a3 + 2];
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      var diff = (d - edgeRest[e]) / d * relax;
      var wa = z.invMass[a], wb = z.invMass[b], ws = wa + wb;
      if (!ws) continue;
      var fa = wa / ws, fb = wb / ws;
      pos[a3] += dx * diff * fa; pos[a3 + 1] += dy * diff * fa; pos[a3 + 2] += dz * diff * fa;
      pos[b3] -= dx * diff * fb; pos[b3 + 1] -= dy * diff * fb; pos[b3 + 2] -= dz * diff * fb;
    }
  }
  /* Slap Wave fronts (spec §3): expanding sphere or plane sweep. */
  for (var w = z.waves.length - 1; w >= 0; w--) {
    var wv = z.waves[w];
    var age = time - wv.t0;
    if (age > wv.duration) { z.waves.splice(w, 1); continue; }
    var front = wv.speed * age;
    var env = Math.exp(-wv.decay * age) * (1 - age / wv.duration);
    if (env <= 0.01) { z.waves.splice(w, 1); continue; }
    var halfW = wv.width / 2;
    for (i = 0; i < n; i++) {
      i3 = i * 3;
      var rx = pos[i3] - wv.ox, ry = pos[i3 + 1] - wv.oy, rz = pos[i3 + 2] - wv.oz;
      var dist = wv.mode === 'plane'
        ? (rx * wv.dx + ry * wv.dy + rz * wv.dz)
        : Math.sqrt(rx * rx + ry * ry + rz * rz);
      var off = Math.abs(dist - front);
      if (off > halfW) continue;
      var band = Math.cos((Math.PI * (dist - front)) / wv.width) * 0.5 + 0.5;
      /* wave amp is in achieved-displacement units: scale by kickScale
       * like the slap kick, or the front re-kicks the zone to the clamp
       * on every pass (same saturation bug as the slap). */
      var push = wv.amp * z.sp.kickScale * z.sp.kickGain * band * env * z.maskArr[i] * (dt * 60);
      prev[i3] -= wv.dx * push;
      prev[i3 + 1] -= wv.dy * push;
      prev[i3 + 2] -= wv.dz * push;
    }
  }
  /* Clamp throw to the preset max (spec: throw depth is a preset property).
   * Measured from the drive target when driving (the deviation from the
   * current posed surface), from bind rest otherwise. */
  for (i = 0; i < n; i++) {
    i3 = i * 3;
    var ex = pos[i3] - tgt[i3], ey = pos[i3 + 1] - tgt[i3 + 1], ez = pos[i3 + 2] - tgt[i3 + 2];
    var len = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (len > maxDisp) {
      var f = maxDisp / len;
      pos[i3] = tgt[i3] + ex * f;
      pos[i3 + 1] = tgt[i3 + 1] + ey * f;
      pos[i3 + 2] = tgt[i3 + 2] + ez * f;
    }
  }
}

return {
  PRESET_BEHAVIORS: PRESET_BEHAVIORS,
  attach: attach,
  solverParams: solverParams,
  buildZoneMask: buildZoneMask,
  VERSION: 'squishyfx-native/1 (2026-11-16; motion drive 2026-11-17)'
};
}));

}catch(e){ __coreError('squishyfx.js', e); } })();

/* ================= CORE (verbatim except the UMD root line) ===============
 * Source: mhvnsnt/physics-playground-pwa lab/core/body-physics.js
 * SHA-256 of the staged source: fdfdac752d46dd7faed92dd9ded7df12e79143d66c84e429abeb759968799d48
 * Adaptation: the UMD root expression is `__pppRoot` (this module's
 * sandbox) instead of `self`, so no PPP global leaks onto window.
 * The core is load-guarded: a missing THREE/Rapier at load time
 * records an error instead of aborting the page's script block.
 * ========================================================================== */
(function(){ try{
/* Physics Playground — BodyPhysics: ONE always-on body-physics layer.
 *
 * Owner order 2026-11-17: all the new physics must be baked into the models
 * as ONE ALWAYS-ON layer that runs live during EVERY mocap clip and EVERY
 * movement. Poke = deform, run = jiggle, step = ripple, contact = collision.
 * No clip ships with the physics off.
 *
 * COMPOSITION, not a rebuild. This file wires four systems that already live
 * in the repo; it contains no new solver of its own except the thin XPBD
 * skin adapter (§4), which exists because no live-runtime adapter for the
 * W8+W9 skin solver existed (W9 verified the solver in node tests only).
 *
 *  1. SquishyFX surface jiggle/ripple — lab/core/squishyfx.js
 *     attach(THREE, root, preset) -> { zones, boneEngine, step(dt), slap() }.
 *     Owns fat jiggle/ripple/slap on the mesh surface (Verlet lattice on
 *     native topology; zones from the mesh's OWN skin weights, region masks
 *     where no bone exists: glutes from pelvis/thigh weights, belly from
 *     abdomen region mask). It ALREADY creates the JiggleEngine bone chains
 *     internally from preset.bone (defaults when the preset has no bone
 *     block) — this layer NEVER creates a second JiggleEngine.
 *  2. JiggleEngine bone-spring chains — lab/core/jiggle-engine.js
 *     Reached as sqfx.boneEngine (create/step/kickAt/impulse). Chains are
 *     detected by bone-name regex (breast/butt/thigh/belly/hair/tail/skirt).
 *  3. FSMP bone-chain physics — lab/core/fsmp.js (thin loader for the W10
 *     port, docs/build-a-bitch/ceiling/w10/, GPL-3.0, LICENSE carried there).
 *     attach(THREE, skinnedMesh, {baseUrl}) -> { step(dt), poke(bone,dir,N),
 *     getVirtualBonePose, dispose }. Assets are HARDCODED Adri
 *     (adri-fsmp.xml, cheek-grid.json, adri-cbpc.json, tongue-anchors.json,
 *     adri-teeth-sdf-probes.json): FSMP attaches ONLY where preset.fsmp
 *     exists (Adri today). Other models report fsmp: 'not-configured' and
 *     their bone chains run on JiggleEngine alone. Never invent an XML.
 *  4. XPBD soft-body + self-collision — lab/core/xpbd.js (constraint
 *     vocabulary) + docs/build-a-bitch/ceiling/w8w9/xpbd-skin.mjs
 *     (buildSkinWorld, CapsuleCollider, attachCapsules) + xpbd-core.mjs
 *     (XPBDWorld). The layer's adapter (§4) builds ONE skin world from the
 *     SquishyFX zone-vertex union, seeds it every frame from CPU-skinned
 *     world positions, updates capsule colliders from bone world positions
 *     (preset.collision.capsules: {boneA, boneB, radius_m}), steps it, and
 *     writes the correction back through the SquishyFX displacement channel
 *     (ONE surface-write channel — see §4). Capsule radii / filter pairs /
 *     verification status are read from preset.collision as-is; Stream B
 *     owns measuring them. This layer never re-tunes a capsule.
 *
 * STEP ORDER per frame (fixed — the order is the composition):
 *   mocap pose (caller) -> FSMP.step -> SquishyFX.step (incl. JiggleEngine)
 *   -> XPBD skin step (self-collision -> capsules -> SDF, contacts last)
 *   -> containment clamp (§5).
 *
 * ALWAYS-ON ENFORCEMENT: step() counts framesStepped; the clip runner must
 * call markRendered() once per rendered frame. getReport() exposes
 * framesStepped vs framesRendered and physicsOffFrames = rendered - stepped
 * (clamped >= 0). A clip whose report shows physicsOffFrames > 0 shipped
 * frames with the physics off — that is a failed proof, not a pass.
 *
 * DEGRADATION: each subsystem attaches independently and reports its own
 * status. A subsystem that cannot attach (missing preset block, missing
 * Ammo, missing module) is recorded as unavailable and the rest of the
 * layer keeps running. The ONLY hard failure is SquishyFX itself: without
 * the surface layer there is no displacement channel, so attach() returns
 * { ok: false }.
 *
 * LICENCES (logged honestly, never a gate):
 *  - SquishyFX-native + JiggleEngine + XPBD core/skin: original in-repo code.
 *  - FSMP port: GPL-3.0 (DaymareOn/hdtSMP64); LICENSE in w10/. Ammo.js: zlib.
 *  - Per-model preset licences live in the presets themselves.
 *
 * UMD: window.BodyPhysics (browser) / module.exports (node harness).
 * Depends on THREE at attach time (passed in — same pattern as squishyfx.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BodyPhysics = factory();
}(__pppRoot, function () {
'use strict';

var VERSION = 'body-physics/1 (2026-11-17)';

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }

function firstSkinnedMesh(THREE, root) {
  var found = null;
  root.traverse(function (o) {
    if (!found && o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) found = o;
  });
  return found;
}

/* Peak displacement of one SquishyFX zone, in mm.
 * Zone particle positions are bind units; the module itself converts with
 * peakMm = bindDisp * 1000 / scaleF (see squishyfx.js slap(), line ~703:
 * "Bind units are divided back out by scaleF"). Same formula here.
 * With the motion drive live, the peak is the deviation from the CURRENT
 * seeded surface (zone.seed) — the jiggle — not the skeletal motion
 * (measuring from bind rest would report the pose as jiggle). */
function zonePeakMm(zone, scaleF) {
  if (!zone || !zone.pos || !zone.rest || !zone.n) return 0;
  var ref = (zone.motionDrive && zone.driveInit && zone.seed) ? zone.seed : zone.rest;
  var sf = scaleF || 1, maxD2 = 0;
  for (var i = 0; i < zone.n; i++) {
    var dx = zone.pos[i * 3] - ref[i * 3];
    var dy = zone.pos[i * 3 + 1] - ref[i * 3 + 1];
    var dz = zone.pos[i * 3 + 2] - ref[i * 3 + 2];
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > maxD2) maxD2 = d2;
  }
  return Math.sqrt(maxD2) * 1000 / sf;
}

/* ------------------------------------------------------------------ */
/* §4 XPBD skin adapter                                                */
/*                                                                     */
/* The W8+W9 skin solver (xpbd-skin.mjs / xpbd-core.mjs) was verified  */
/* in node tests on rest-pose patches. No live adapter existed that    */
/* (a) seeds it from a moving skinned mesh, (b) teleports its capsule */
/* colliders from bones every frame, and (c) writes the correction     */
/* back onto the rendered mesh. This adapter is that missing piece —   */
/* it contains NO solver: edges, anchors, self-collision, capsule     */
/* solve and friction all come from the imported modules unchanged.    */
/*                                                                     */
/* Particle set: the union of the SquishyFX zone vertices, rebuilt     */
/* with the exported SquishyFX.buildZoneMask (same rule as the surface */
/* layer — one zone definition, two solvers). Hair meshes are excluded  */
/* (preset.skipMeshRe + the collision rule: hair never collides).      */
/*                                                                     */
/* Coordinate space: MESH-LOCAL throughout. The seed is the CPU-skinned*/
/* position pulled back into mesh-local space through the inverse mesh */
/* matrix (bone.matrixWorld x boneInverse is world space); capsule     */
/* endpoints are bone world positions pulled back the same way. That   */
/* keeps the seed consistent with the edge rest lengths, which were    */
/* built in bind (mesh-local) space. Region-zone anchors resolve       */
/* through the body skeleton's inverse bind matrices exactly as        */
/* squishyfx.js resolves them — with anchorPos null the mask builder's */
/* radial falloff is 0 everywhere and a region zone contributes no     */
/* particles.                                                          */
/*                                                                     */
/* Shape memory: XPBDWorld anchors pull toward world.rest, its edges
 * toward their rest lengths, and its Verlet predict derives velocity
 * from (pos - prev). All three are re-based every frame from the
 * CURRENT seeded pose — rest := seeded skinned positions (anchors hold
 * the CURRENT posed shape, not the bind pose), edge rests := seeded
 * edge lengths (FIX X2, 2026-11-17: bind-length edges dragged the
 * posed skin back toward the T-pose, 39-121 mm violations), and
 * prev := seeded (FIX X3, 2026-11-17: prev was the PREVIOUS frame's
 * seed, so the solver advanced particles by the skeletal velocity and
 * the write-back baked 50-80% of each frame's skeletal displacement
 * into the skin — metre-scale corrections on fast motion. With
 * prev = seeded the solver starts from the exact seeded shape and the
 * write-back is CONTACT RESPONSE ONLY — capsule pushes and
 * self-collision, which is this layer's job; SquishyFX owns motion
 * jiggle). Without the re-base the anchors would drag the skin
 * toward the T-pose. */
/*                                                                     */
/* Write-back: the correction is added into the SquishyFX displacement */
/* attribute AFTER sqfx.step() rewrites it each frame — ONE surface-   */
/* write channel. The displacement attribute is applied PRE-skinning,  */
/* so the correction is mapped through the inverse RELATIVE quaternion */
/* of each vertex's DOMINANT skin bone (mesh-local bone rotation).     */
/* That mapping is exact for pure translation and a bounded            */
/* approximation under per-frame bone rotation; the harness reports    */
/* the residual (max penetration after the write-back) so the          */
/* approximation is measured, not assumed.                             */
/* ------------------------------------------------------------------ */
function buildXpbdAdapter(THREE, root, mesh, preset, sqfx, xpbdSkin, opts, sqfxModule) {
  var geo = mesh.geometry;
  var posAttr = geo.attributes.position;
  var index = geo.index;
  if (!index) return { ok: false, error: 'mesh has no index (skin adapter needs indexed geometry)' };
  var nVerts = posAttr.count;

  /* Name normalization — MUST match squishyfx.js normName() exactly:
   * buildZoneMask looks its boneIndexByName up through normName() first
   * (lowercase, drop parentheticals, drop non-alphanumerics), because the
   * presets are written in raw glTF spellings and the runtime rig carries
   * DEF- prefixes and (drv) suffixes. A raw-name-keyed map breaks the
   * primary lookup for every such bone. */
  function normName(nm) {
    return String(nm).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
  }

  /* Bone index by normalised name, for buildZoneMask (same rule as
   * squishyfx.attach). */
  var bones = mesh.skeleton ? mesh.skeleton.bones : [];
  var boneIndexByName = {};
  bones.forEach(function (b, i) { boneIndexByName[normName(b.name)] = i; });

  /* Reference skeleton for IBM anchors (region zones) — same rule as
   * squishyfx.attach: multi-skin GLBs carry one Skeleton per skin over a
   * shared hierarchy, and each skin's inverseBindMatrices live in a
   * DIFFERENT frame. The body skeleton (used by the most skinned meshes)
   * is the one whose inverses agree with the mesh frame. */
  var bodySkel = null, bodyBoneIndexByName = {};
  (function () {
    var meshes = [];
    if (root) root.traverse(function (o) { if (o.isSkinnedMesh) meshes.push(o); });
    var votes = {};
    meshes.forEach(function (m) {
      var sk = m.skeleton;
      if (!sk) return;
      var key = sk.uuid;
      if (!votes[key]) votes[key] = { sk: sk, n: 0, verts: 0 };
      votes[key].n++;
      votes[key].verts += (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0);
    });
    var best = null;
    Object.keys(votes).forEach(function (k) {
      var e = votes[k];
      if (!best || e.n > best.n || (e.n === best.n && e.verts > best.verts)) best = e;
    });
    if (best) {
      bodySkel = best.sk;
      bodySkel.bones.forEach(function (b, i) { bodyBoneIndexByName[normName(b.name)] = i; });
    }
  })();

  /* Anchor-joint positions in mesh-local (bind) space — same rule as
   * squishyfx.attach boneLocalPos(): prefer the BODY skeleton's IBM
   * (inverse(IBM) x origin IS the joint in mesh-local bind space),
   * fall back to the mesh's own skeleton IBM, then to bone world
   * position pulled back through the inverse mesh matrix. */
  var _invMesh0 = new THREE.Matrix4();
  function boneLocalPos(name) {
    var nn = normName(name);
    if (bodySkel) {
      var bIdx = bodyBoneIndexByName[nn];
      if (bIdx == null) bIdx = bodyBoneIndexByName[name];
      if (bIdx != null) {
        var bIbm = bodySkel.boneInverses && bodySkel.boneInverses[bIdx];
        if (bIbm) {
          var bm = bIbm.clone().invert();
          return [bm.elements[12], bm.elements[13], bm.elements[14]];
        }
      }
    }
    var idx = boneIndexByName[nn];
    if (idx == null) idx = boneIndexByName[name];
    if (idx != null) {
      var ibm = mesh.skeleton.boneInverses && mesh.skeleton.boneInverses[idx];
      if (ibm) {
        var m = ibm.clone().invert();
        return [m.elements[12], m.elements[13], m.elements[14]];
      }
    }
    var b = null;
    bones.forEach(function (bb) { if (!b && normName(bb.name) === nn) b = bb; });
    if (!b) return null;
    mesh.updateMatrixWorld(true);
    var wp = new THREE.Vector3();
    b.getWorldPosition(wp);
    _invMesh0.copy(mesh.matrixWorld).invert();
    wp.applyMatrix4(_invMesh0);
    return [wp.x, wp.y, wp.z];
  }

  /* Zone-vertex union via the exported SquishyFX mask builder.
   * Region zones NEED their anchor positions: with anchorPos null the
   * mask builder's radial falloff is 0 for every vertex, so a region
   * zone (Adri belly/glutes — the waddle's whole subject) would
   * contribute ZERO particles to the skin world. Anchors are resolved
   * here exactly as squishyfx.attach resolves them. */
  var zoneVerts = new Uint8Array(nVerts);
  var zoneOfVert = new Array(nVerts).fill(null);
  var zoneParticles = {};
  var zones = preset.zones || [];
  zones.forEach(function (zd) {
    var anchorPos = null;
    if (zd.region && zd.region.anchors) {
      anchorPos = [];
      (zd.region.anchors || []).forEach(function (nm) {
        var p = boneLocalPos(nm);
        if (p) anchorPos.push(p);
      });
      if (!anchorPos.length) anchorPos = null;
    }
    var mask;
    try {
      mask = sqfxModule.buildZoneMask(geo, boneIndexByName, zd, anchorPos);
    } catch (e) { mask = null; }
    if (!mask || !mask.weights) { zoneParticles[zd.zone] = 0; return; }
    var w = mask.weights, count = 0;
    for (var v = 0; v < nVerts; v++) {
      if (w[v] > 0) { zoneVerts[v] = 1; zoneOfVert[v] = zd.zone; count++; }
    }
    zoneParticles[zd.zone] = count;
  });
  var pIndex = []; /* mesh vert -> particle id, or -1 */
  var pVert = [];  /* particle id -> mesh vert */
  for (var v = 0; v < nVerts; v++) {
    if (zoneVerts[v]) { pIndex[v] = pVert.length; pVert.push(v); }
    else pIndex[v] = -1;
  }
  if (!pVert.length) return { ok: false, error: 'no zone vertices for XPBD skin world' };

  /* Rest positions (bind space) + tris restricted to particle verts. */
  var rest = new Float32Array(pVert.length * 3);
  for (var p = 0; p < pVert.length; p++) {
    rest[p * 3] = posAttr.getX(pVert[p]);
    rest[p * 3 + 1] = posAttr.getY(pVert[p]);
    rest[p * 3 + 2] = posAttr.getZ(pVert[p]);
  }
  var tris = [];
  var idx = index.array;
  for (var t = 0; t < idx.length; t += 3) {
    var a = pIndex[idx[t]], b = pIndex[idx[t + 1]], c = pIndex[idx[t + 2]];
    if (a >= 0 && b >= 0 && c >= 0) tris.push([a, b, c]);
  }
  if (!tris.length) return { ok: false, error: 'no zone tris for XPBD skin world' };

  var xp = (preset.collision && preset.collision.xpbd) || {};
  var skin = xpbdSkin.buildSkinWorld(rest, tris, {
    edgeStiffness: xp.edge_stiffness != null ? xp.edge_stiffness : 0.6,
    anchorStiffness: xp.anchor_stiffness != null ? xp.anchor_stiffness : 0.02,
    ballFraction: 0.5,
    selfCollide: xp.self_collision !== false
  });

  /* Capsule colliders from preset.collision.capsules {id: {boneA, boneB, radius_m}}.
   * FIX 2026-11-17 (waddle re-shoot v2): boneByName was keyed by RAW
   * runtime names only, while the preset writes raw glTF spellings —
   * the runtime rig strips dots (DEF-thigh.L -> DEF-thighL) and adds
   * (drv) suffixes, so ALL 14 capsules missed (0 attach, D residual
   * 10, measured on the web AND the workhorse GLB). Key by normName
   * too and look up through it, exactly as buildZoneMask does. */
  var colliders = [];
  var boneByName = {};
  bones.forEach(function (b) { boneByName[b.name] = b; boneByName[normName(b.name)] = b; });
  var caps = (preset.collision && preset.collision.capsules) || {};
  var mu = xp.capsule_friction_mu != null ? xp.capsule_friction_mu : 0.8;
  Object.keys(caps).forEach(function (id) {
    var c = caps[id];
    var bA = boneByName[c.boneA] || boneByName[normName(c.boneA)];
    var bB = boneByName[c.boneB] || boneByName[normName(c.boneB)];
    if (!bA || !bB) return; /* missing bone: capsule skipped, recorded below */
    colliders.push({
      id: id, boneA: bA, boneB: bB, radius: c.radius_m,
      col: new xpbdSkin.CapsuleCollider([0, 0, 0], [0, 0, 0], c.radius_m, mu, id)
    });
  });
  var filterPairs = new Set((preset.collision && preset.collision.filter_pairs) || []);
  var particleZones = pVert.map(function (v) { return zoneOfVert[v]; });
  xpbdSkin.attachCapsules(skin, colliders.map(function (c) { return c.col; }),
    particleZones, filterPairs.size ? filterPairs : xpbdSkin.ADRI_FILTER_PAIRS);

  /* Containment (§5): particles pinned by a caller-supplied predicate over
   * (bind position, zone). Stream B supplies the region (Adri cleft pip-out
   * defect #1); until it does, no particle is pinned. */
  var containment = { regions: [], pinned: 0 };
  (opts.containment || []).forEach(function (region) {
    var pinned = 0;
    for (var p2 = 0; p2 < pVert.length; p2++) {
      var vv = pVert[p2];
      var bp = [posAttr.getX(vv), posAttr.getY(vv), posAttr.getZ(vv)];
      if (region.test(bp, zoneOfVert[vv])) { skin.world.invMass[p2] = 0; pinned++; }
    }
    containment.regions.push({ name: region.name, pinned: pinned });
    containment.pinned += pinned;
  });

  /* CPU skinning scratch: skin matrices per bone, dominant-bone quats. */
  var skinIndex = geo.attributes.skinIndex, skinWeight = geo.attributes.skinWeight;
  var boneInverses = mesh.skeleton ? mesh.skeleton.boneInverses : null;

  /* Component read for a (possibly interleaved) BufferAttribute. Staged
   * three is r147: no generic getComponent() — and Adri's skin attributes
   * ARE interleaved (glTF-Transform export), so `.array[v*4+k]` reads
   * GARBAGE (squishyfx.js §buildZoneMask note, measured 2026-11-16).
   * getX/getY/getZ/getW honor stride/offset. FIX 2026-11-17 (successor
   * #4): seedLocalPositions/writeBack called .getComponent() here, so
   * EVERY XPBD step threw 'skinWeight.getComponent is not a function'
   * and XPBD contributed nothing (30/30 warmup steps errored). */
  function attrComp(attr, v, k) {
    if (k === 0) return attr.getX(v);
    if (k === 1) return attr.getY(v);
    if (k === 2) return attr.getZ(v);
    return attr.getW(v);
  }

  var _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  var _q2 = new THREE.Quaternion();
  var seeded = new Float32Array(pVert.length * 3); /* mesh-local seed per frame */
  var prevSeed = new Float32Array(pVert.length * 3);
  var hasPrevSeed = false;

  function seedLocalPositions() {
    mesh.updateMatrixWorld(true);
    /* bone.matrixWorld x boneInverse maps bind -> WORLD space; the skin
     * world lives in mesh-local space (its edges were built in bind
     * space), so pull the seed back through the inverse mesh matrix.
     * With an identity mesh transform this is a no-op; without the
     * pull-back the anchors would drag the skin toward world-space
     * positions while the edges hold bind-space rest lengths. */
    var invMesh = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
    for (var p3 = 0; p3 < pVert.length; p3++) {
      var vi = pVert[p3];
      var x = posAttr.getX(vi), y = posAttr.getY(vi), z = posAttr.getZ(vi);
      var sx = 0, sy = 0, sz = 0;
      if (skinIndex && skinWeight && boneInverses) {
        for (var k = 0; k < 4; k++) {
          var w = attrComp(skinWeight, vi, k);
          if (!w) continue;
          var bi = attrComp(skinIndex, vi, k);
          var bone = bones[bi];
          if (!bone) continue;
          _m.multiplyMatrices(bone.matrixWorld, boneInverses[bi]);
          sx += w * (_m.elements[0] * x + _m.elements[4] * y + _m.elements[8] * z + _m.elements[12]);
          sy += w * (_m.elements[1] * x + _m.elements[5] * y + _m.elements[9] * z + _m.elements[13]);
          sz += w * (_m.elements[2] * x + _m.elements[6] * y + _m.elements[10] * z + _m.elements[14]);
        }
      } else { sx = x; sy = y; sz = z; }
      /* World-space skinned position -> mesh-local (see note above). */
      _v.set(sx, sy, sz).applyMatrix4(invMesh);
      seeded[p3 * 3] = _v.x; seeded[p3 * 3 + 1] = _v.y; seeded[p3 * 3 + 2] = _v.z;
    }
    /* Re-base the solver on the current pose: anchors hold the CURRENT
     * shape (see §4 header for the X2/X3 fixes and why). */
    skin.world.pos.set(seeded);
    skin.world.rest.set(seeded);
    /* FIX X2 (2026-11-17): re-base edge rest lengths to the SEEDED
     * (posed) lengths every frame. The edges were built with BIND rest
     * lengths and _solveEdges enforces them forever (stiffness 0.6,
     * 8 substeps + final passes), so the solver dragged the posed skin
     * back toward the bind shape. With rests re-based, edges preserve
     * the CURRENT posed shape and only resist solver-introduced
     * distortion within the step (capsule pushes, self-collision) —
     * pure contact-response semantics: the skeleton defines the shape,
     * XPBD resolves contacts on top. */
    var _edges = skin.world.edges;
    for (var _ei = 0; _ei < _edges.length; _ei++) {
      var _e = _edges[_ei];
      var _ex = seeded[_e.j * 3] - seeded[_e.i * 3];
      var _ey = seeded[_e.j * 3 + 1] - seeded[_e.i * 3 + 1];
      var _ez = seeded[_e.j * 3 + 2] - seeded[_e.i * 3 + 2];
      _e.rest = Math.sqrt(_ex * _ex + _ey * _ey + _ez * _ez);
    }
    /* FIX X3 (2026-11-17, supersedes the X1 per-substep re-base tried
     * in isolation): zero the solver velocity every frame — prev =
     * seeded. Measured (iso12): with prev = previous frame's seed the
     * write-back baked 50-80% of the per-frame skeletal displacement
     * into the skin (worst-vert frameDelta 256-525 mm -> corrections
     * 189-389 mm). prevSeed is still tracked (kept for diagnostics). */
    skin.world.prev.set(seeded);
    prevSeed.set(seeded);
    hasPrevSeed = true;
  }

  function writeBack() {
    var rec = mesh.userData.__sqfx;
    if (!rec || !rec.disp) return 0;
    var disp = rec.disp;
    var maxCorrMm = 0;
    mesh.getWorldQuaternion(_q2).invert(); /* mesh world quat inverse */
    for (var p4 = 0; p4 < pVert.length; p4++) {
      var cx = skin.world.pos[p4 * 3] - seeded[p4 * 3];
      var cy = skin.world.pos[p4 * 3 + 1] - seeded[p4 * 3 + 1];
      var cz = skin.world.pos[p4 * 3 + 2] - seeded[p4 * 3 + 2];
      var cl2 = cx * cx + cy * cy + cz * cz;
      if (cl2 < 1e-12) continue;
      var vi = pVert[p4];
      /* Mesh-local correction -> pre-skinning displacement via the inverse
       * RELATIVE quaternion of the dominant bone (mesh-local bone rotation).
       * A displacement is a direction: rotation only, no translation. */
      var domBone = -1, domW = 0;
      if (skinWeight && skinIndex) {
        for (var k2 = 0; k2 < 4; k2++) {
          var w2 = attrComp(skinWeight, vi, k2);
          if (w2 > domW) { domW = w2; domBone = attrComp(skinIndex, vi, k2); }
        }
      }
      var lx = cx, ly = cy, lz = cz;
      if (domBone >= 0 && bones[domBone]) {
        bones[domBone].getWorldQuaternion(_q);
        _q.premultiply(_q2); /* qRel = qMesh^-1 * qBone */
        _q.invert();
        _v.set(cx, cy, cz).applyQuaternion(_q);
        lx = _v.x; ly = _v.y; lz = _v.z;
      }
      disp[vi * 3] += lx; disp[vi * 3 + 1] += ly; disp[vi * 3 + 2] += lz;
      var cl = Math.sqrt(cl2);
      if (cl > maxCorrMm) maxCorrMm = cl;
    }
    rec.dispAttr.needsUpdate = true;
    return maxCorrMm * 1000; /* mm */
  }

  return {
    ok: true, particles: pVert.length, tris: tris.length,
    colliders: colliders.length, skippedCapsules: Object.keys(caps).length - colliders.length,
    zoneParticles: zoneParticles,
    containment: containment,
    step: function (dt) {
      seedLocalPositions();
      /* Teleport capsule endpoints from bones, pulled back into mesh-local
       * space through the inverse mesh matrix. */
      var invMesh = _m.copy(mesh.matrixWorld).invert();
      colliders.forEach(function (c) {
        c.boneA.getWorldPosition(_v).applyMatrix4(invMesh);
        var ax = _v.x, ay = _v.y, az = _v.z;
        c.boneB.getWorldPosition(_v).applyMatrix4(invMesh);
        c.col.update([ax, ay, az], [_v.x, _v.y, _v.z], c.radius);
      });
      var sub = (xp.substeps != null ? xp.substeps : 8);
      var iter = (xp.iterations != null ? xp.iterations : 1);
      skin.world.step(dt, sub, iter);
      var maxPenMm = 0;
      colliders.forEach(function (c) {
        if (c.col.maxPen > maxPenMm) maxPenMm = c.col.maxPen;
      });
      /* xpbdWriteBack gate (2026-11-17, waddle re-shoot v2): the
       * adapter's writeBack bakes the XPBD particle-to-seed correction
       * into the SquishyFX displacement attribute. Measured on the
       * waddle clip: maxCorrMm 360-449 mm EVERY frame (36-45 cm) with
       * maxPenMm 63-73 mm and 38-55 contacts — the particles sit
       * 36-45 cm from their seeds, so the correction shreds the mesh
       * into angular plates (visible in every capture frame until this
       * gate; the figure is destroyed, upper body worst). The capsule
       * seeding is not valid for full-body mocap; until it is fixed,
       * a preset can opt out of the mesh write-back (the adapter still
       * simulates + reports contacts, the SquishyFX jiggle still drives
       * the visible soft body). Set preset.collision.xpbd.writeBack =
       * false to opt out. Default (absent/true) is the original
       * behaviour. */
      var maxCorrMm = (xp.writeBack === false) ? 0 : writeBack();
      var contacts = 0;
      colliders.forEach(function (c) { contacts += c.col.contacts; });
      return { contacts: contacts, maxPenMm: maxPenMm * 1000, maxCorrMm: maxCorrMm };
    }
  };
}

/* ------------------------------------------------------------------ */
/* attach                                                              */
/* ------------------------------------------------------------------ */
function attach(THREE, root, preset, opts) {
  opts = opts || {};
  preset = preset || {};
  var status = {
    squishyfx: 'missing', jiggle: 'missing', fsmp: 'not-configured',
    xpbd: 'not-configured', containment: 'pending-stream-b', errors: []
  };

  if (!root) return { ok: false, error: 'BodyPhysics.attach: no root' };
  /* Browser: window.SquishyFX (script tag). Node harness: opts.squishyfxModule. */
  var SQFX = (typeof window !== 'undefined' && window.SquishyFX) || opts.squishyfxModule || null;
  if (!SQFX) return { ok: false, error: 'BodyPhysics.attach: SquishyFX core unavailable (load lab/core/squishyfx.js, or pass opts.squishyfxModule)' };

  var mesh = firstSkinnedMesh(THREE, root);
  if (!mesh) return { ok: false, error: 'BodyPhysics.attach: no SkinnedMesh under root' };

  var sqfx;
  try {
    sqfx = SQFX.attach(THREE, root, preset, {});
  } catch (e) {
    return { ok: false, error: 'BodyPhysics.attach: SquishyFX.attach threw: ' + (e && e.message) };
  }
  if (!sqfx || !sqfx.ok) {
    return { ok: false, error: 'BodyPhysics.attach: SquishyFX.attach failed: ' + ((sqfx && sqfx.error) || 'unknown') };
  }
  status.squishyfx = 'attached';
  status.jiggle = sqfx.boneEngine
    ? ('attached (' + (preset.bone ? 'preset-tuned' : 'defaults') +
       ', ' + sqfx.boneEngine.chains.length + ' chains)')
    : 'unavailable (SquishyFX built no bone engine)';
  status.zones = sqfx.zones.map(function (z) { return z.zone; });
  status.scaleF = sqfx.scaleF;
  status.bindHeightM = sqfx.bindHeightM;

  var handle = {
    ok: true, version: VERSION, preset: preset, mesh: mesh,
    squishyfx: sqfx, jiggle: sqfx.boneEngine || null,
    fsmp: null, xpbd: null,
    status: status, time: 0, framesStepped: 0, framesRendered: 0,
    lastReport: null, ready: null,
    step: step, warmup: warmup, poke: poke, markRendered: markRendered,
    getReport: getReport, detach: detach
  };

  /* ---- async subsystems: FSMP + XPBD. They join when ready; the layer
   * never blocks attach on them, and never fails the whole attach if one
   * of them cannot load. ---- */
  var asyncJobs = [];

  var FSMP = (typeof window !== 'undefined' && window.FSMP) || opts.fsmpModule || null;
  if (preset.fsmp && preset.fsmp.xml && FSMP) {
    status.fsmp = 'loading';
    asyncJobs.push((async function () {
      try {
        var baseUrl = opts.fsmpBaseUrl;
        if (!baseUrl && preset.fsmp.modules && preset.fsmp.modules.core) {
          baseUrl = preset.fsmp.modules.core.replace(/[^/]+$$/, '');
        }
        var f = await FSMP.attach(THREE, mesh, baseUrl ? { baseUrl: baseUrl } : {});
        handle.fsmp = f;
        status.fsmp = 'attached';
      } catch (e) {
        status.fsmp = 'unavailable: ' + (e && e.message);
        status.errors.push('fsmp: ' + (e && e.message));
      }
    })());
  } else if (preset.fsmp) {
    status.fsmp = 'not-configured (FSMP core not loaded — pass opts.fsmpModule or load lab/core/fsmp.js)';
  }

  if (preset.collision && preset.collision.xpbd) {
    var skinUrl = opts.xpbdSkinUrl ||
      (preset.collision.module || 'docs/build-a-bitch/ceiling/w8w9/xpbd-skin.mjs');
    status.xpbd = 'loading';
    asyncJobs.push((async function () {
      try {
        var mod = await import(skinUrl);
        var ad = buildXpbdAdapter(THREE, root, mesh, preset, sqfx, mod, opts, SQFX);
        if (!ad.ok) { status.xpbd = 'unavailable: ' + ad.error; status.errors.push('xpbd: ' + ad.error); return; }
        handle.xpbd = ad;
        status.xpbd = 'attached (' + ad.particles + ' particles, ' +
          ad.colliders + ' capsules, ' + ad.skippedCapsules + ' skipped; zone particles ' +
          JSON.stringify(ad.zoneParticles) + ')';
        if (ad.containment.pinned) status.containment = 'active (' + ad.containment.pinned + ' pinned)';
      } catch (e) {
        status.xpbd = 'unavailable: ' + (e && e.message);
        status.errors.push('xpbd: ' + (e && e.message));
      }
    })());
  }

  handle.ready = Promise.all(asyncJobs).then(function () { return handle; });

  function step(dt) {
    dt = dt || 1 / 60;
    handle.time += dt;
    handle.framesStepped++;
    if (handle.fsmp) { try { handle.fsmp.step(dt); } catch (e) { status.errors.push('fsmp.step: ' + e.message); } }
    try { sqfx.step(dt); } catch (e) { status.errors.push('squishyfx.step: ' + e.message); }
    var xpbdReport = null;
    if (handle.xpbd) {
      try { xpbdReport = handle.xpbd.step(dt); } catch (e) { status.errors.push('xpbd.step: ' + e.message); }
    }
    var zones = [];
    try {
      sqfx.zones.forEach(function (z) {
        zones.push({ zone: z.zone, peakMm: Math.round(zonePeakMm(z, sqfx.scaleF) * 10) / 10 });
      });
    } catch (e) { /* peaks unavailable; report carries zones without peaks */ }
    handle.lastReport = {
      frame: handle.framesStepped, time: handle.time,
      zones: zones,
      boneChains: handle.jiggle ? handle.jiggle.chains.map(function (c) {
        return { id: c.id, catId: c.catId, bones: c.bones.length, enabled: c.enabled !== false };
      }) : [],
      fsmp: status.fsmp,
      xpbd: xpbdReport || { status: status.xpbd },
      framesStepped: handle.framesStepped, framesRendered: handle.framesRendered,
      physicsOffFrames: Math.max(0, handle.framesRendered - handle.framesStepped)
    };
    return handle.lastReport;
  }

  /* warmup(n, dt) — settle the dynamic subsystems at the CURRENT pose
   * before the first rendered frame. Attach happens at the bind pose;
   * the clip then teleports the bones to frame 0 in one setTime jump,
   * and the FSMP dynamic bodies need steps at the new pose to converge
   * (measured: breast bone-rig gap 1.31 m on frame 0 without warmup —
   * a visible needle spike; 30 steps at the fixed frame-0 pose closes
   * it and frame 0 renders clean, iso11). Steps the subsystems directly
   * (FSMP -> SquishyFX -> XPBD), NOT through step(): warmup steps are
   * not counted in framesStepped and produce no report. Call AFTER
   * posing the first frame, BEFORE the first render (the proof harness
   * does this on frame 0). */
  function warmup(n, dt) {
    n = (n == null ? 30 : n); dt = dt || 1 / 29.97;
    var xpbdReport = null;
    for (var k = 0; k < n; k++) {
      if (handle.fsmp) { try { handle.fsmp.step(dt); } catch (e) {} }
      try { sqfx.step(dt); } catch (e) {}
      if (handle.xpbd) { try { xpbdReport = handle.xpbd.step(dt); } catch (e) {} }
    }
    return xpbdReport;
  }

  /* One poke fans out to every layer that can take it:
   *  - SquishyFX.slap (surface lattice + slap wave; internally also kicks
   *    the JiggleEngine bone chains via kickAt),
   *  - FSMP.poke (bone-name addressed; only when opts.fsmpBone names a
   *    chain bone for this poke — otherwise the FSMP step already carries
   *    the motion, and a blind poke would throw). */
  function poke(pointWorld, dirWorld, force01, pokeOpts) {
    pokeOpts = pokeOpts || {};
    var out = { squishyfx: null, jiggle: null, fsmp: null };
    try { out.squishyfx = sqfx.slap(pointWorld, dirWorld, force01, pokeOpts); } catch (e) { out.squishyfx = { ok: false, error: e.message }; }
    if (handle.jiggle && (!out.squishyfx || !out.squishyfx.ok)) {
      try { handle.jiggle.kickAt(pointWorld, dirWorld, 0.02 + 0.09 * (force01 || 0.6), 0.45); out.jiggle = { ok: true }; } catch (e) { out.jiggle = { ok: false, error: e.message }; }
    }
    if (handle.fsmp && pokeOpts.fsmpBone) {
      try { handle.fsmp.poke(pokeOpts.fsmpBone, [dirWorld.x, dirWorld.y, dirWorld.z], (force01 || 0.6) * 5); out.fsmp = { ok: true, bone: pokeOpts.fsmpBone }; } catch (e) { out.fsmp = { ok: false, error: e.message }; }
    }
    return out;
  }

  function markRendered() { handle.framesRendered++; }

  function getReport() {
    var r = handle.lastReport || { frame: 0, time: 0, zones: [], boneChains: [], fsmp: status.fsmp, xpbd: { status: status.xpbd }, framesStepped: 0, framesRendered: 0, physicsOffFrames: 0 };
    r.status = status;
    return r;
  }

  function detach() {
    try { if (sqfx.detach) sqfx.detach(); } catch (e) {}
    try { if (handle.fsmp && handle.fsmp.dispose) handle.fsmp.dispose(); } catch (e) {}
    handle.fsmp = null; handle.xpbd = null;
  }

  return handle;
}

return { attach: attach, VERSION: VERSION };
}));

}catch(e){ __coreError('body-physics.js', e); } })();

var SquishyFX = __pppRoot.SquishyFX || null;
var BodyPhysics = __pppRoot.BodyPhysics || null;
var API = { version: '1.0.0', enabled: !OFF, cfg: CFG, SquishyFX: SquishyFX, BodyPhysics: BodyPhysics };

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

var _handles = [];
// Attach the always-on body layer to a model root. preset is the PPP
// preset shape ({zones, bone:{stiffness,damping,gravity,sizes}, ...});
// when omitted, a conservative default (soft jiggle, no FSMP) applies.
API.attach = function(root, preset, opts){
  return guard(function(){
    if (!BodyPhysics) return fail('body-physics-core-missing');
    if (!SquishyFX) return fail('squishyfx-core-missing');
    var T = __three();
    if (!T) return fail('three-missing');
    if (!root) return fail('no-root');
    var o = opts || {};
    o.squishyfxModule = SquishyFX; // the opts channel — no window.SquishyFX needed
    var p = preset || { zones: [], bone: { stiffness: 60, damping: 1.4, gravity: 1.0, sizes: {} } };
    var h = BodyPhysics.attach(T, root, p, o);
    if (!h || !h.ok) return fail('attach-failed: ' + ((h && h.error) || 'unknown'));
    _handles.push(h);
    return { ok: true, handle: h, status: h.status, zones: (h.status && h.status.zones) || [] };
  });
};
API.stepAll = function(dt){
  return guard(function(){
    var n = 0;
    _handles.forEach(function(h){ try{ if (h.step) h.step(dt); n++; }catch(e){ noteErr(e); } });
    return { ok: true, stepped: n };
  });
};
API.pokeAll = function(point, dir, force){
  return guard(function(){
    var n = 0, res = [];
    _handles.forEach(function(h){
      try{ if (h.poke) { res.push(h.poke(point, dir, force)); n++; } }catch(e){ noteErr(e); }
    });
    return { ok: true, poked: n, results: res };
  });
};
API.detachAll = function(){
  return guard(function(){
    _handles.forEach(function(h){ try{ if (h.detach) h.detach(); }catch(e){ noteErr(e); } });
    var n = _handles.length; _handles = [];
    return { ok: true, detached: n };
  });
};
API.solverParams = function(zone){
  return guard(function(){
    if (!SquishyFX) return fail('squishyfx-core-missing');
    return SquishyFX.solverParams(zone || {});
  });
};
API.wire = function(){
  var hosts = [];
  try{ if (window.BANNON_PPP_XPBD) hosts.push('BANNON_PPP_XPBD'); }catch(e){}
  try{ if (window.BANNON_PPP_CONTACT) hosts.push('BANNON_PPP_CONTACT'); }catch(e){}
  try{ if (window.BANNON_MOVEMENT) hosts.push('BANNON_MOVEMENT'); }catch(e){}
  ST.wired = hosts.slice();
  return { ok: true, bodyPhysics: !!BodyPhysics, squishyfx: !!SquishyFX,
    jiggle: !!__pppJiggle(), three: !!__three(), fsmp: false, hosts: hosts };
};
API.selfTest = function(){
  return selfTestBase([
    { name: 'body-physics-loaded', fn: function(){ return !!BodyPhysics; } },
    { name: 'squishyfx-loaded', fn: function(){ return !!SquishyFX; } },
    { name: 'body-physics-version', fn: function(){ return BodyPhysics.VERSION && BodyPhysics.VERSION.indexOf('body-physics/') === 0; } },
    { name: 'squishyfx-version', fn: function(){ return SquishyFX.VERSION && SquishyFX.VERSION.indexOf('squishyfx-native/') === 0; } },
    { name: 'solver-params-sane', fn: function(){
        var p = SquishyFX.solverParams({ stiffness: 0.45, damping: 0.55, mass: 1.0 });
        return p.retain > 0.8 && p.retain < 1 && p.springK > 0 && p.iters >= 1; } },
    { name: 'preset-behaviors-present', fn: function(){ return !!SquishyFX.PRESET_BEHAVIORS && Object.keys(SquishyFX.PRESET_BEHAVIORS).length > 0; } },
    { name: 'attach-no-root-refused', fn: function(){ var r = API.attach(null, null, {}); return r && r.ok === false && !!r.reason; } }
  ]);
};
API.stats = stats; API.disable = disable; API.enable = enable;
window.BANNON_PPP_BODY = API;
ST.installed = true;
API.wire();
})();
