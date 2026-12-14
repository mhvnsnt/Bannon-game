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
