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
