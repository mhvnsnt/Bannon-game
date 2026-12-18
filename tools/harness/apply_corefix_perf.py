#!/usr/bin/env python3
"""Bannon CORE FIX lane C (2026-12-17): performance / capture.

Integrates the unlanded 2026-12-16 perf-lane patch (fixed 1/60 accumulator +
opt-in capture + tier re-apply) onto main c130485, with its measured defects
fixed, plus exact-pixel perf cuts. Edits BANNON_v150.src.html only; dist is
built by scripts/build_web.cjs and index.html re-synced from dist.

Defects in the prior patch fixed here:
 1. ?capture=1 froze the loop from boot (gameTime stayed 0, census/bind
    timed out in perf-out-aftercap3.log). Now ?capture=1 only ARMS capture;
    the loop runs until BANNON_CAPTURE.enable()/step(). ?capture=pause is
    the explicit boot-pause the proof harness uses to load the arena without
    SwiftShader renders blocking the main thread.
 2. Virtual clock started at 0 when ?capture was in the URL, so arena anim /
    crowd / tron time jumped backwards. Virtual now is seeded from
    performance.now() at enable().
 3. Interpolation spanned the whole step batch (prev = state before up to
    30 steps), so roots lagged/rubber-banded. Prev is now the state before
    the LAST step only (Fiedler), snapshot from logical f.x/f.z so a prior
    interpolated root cannot contaminate it. Capture renders alpha=1 (exact
    curr state, no display-jitter smoothing needed offline).
 4. Capture left setTimeout/setInterval/performance.now/Date.now on the real
    clock, so entrance timers, the round clock, AI cooldowns and grade/reality
    intervals ran at wall speed while the sim ran at capture speed. Capture
    now installs a virtual clock + virtual timers, fired in due order at each
    1/60 step boundary, and restores real timers (converting pending ones)
    on disable. Kill switch: BANNON_CAPTURE.enable(true,{virtualClock:false}).
 5. Capture capped renderer pixel ratio (a no-op: the composer owns the
    buffers) - removed; capture resolution is the harness viewport choice,
    arena/models/quality defaults untouched.
 6. Tier re-apply un-hid lights the settle cull had hidden (applyTier reset
    .visible), forcing two shader-recompile storms per re-apply. applyTier
    now keeps a tier-culled light hidden and un-hides a tier-kept one.
 7. Legacy kill-switch path did not count stats, so before/after A/B in one
    session was not comparable. It counts frames/steps/gameTime now.

Exact-pixel / no-downgrade perf cuts:
 - Reality-check composer pass is identity when amt<=0.001 (its own shader
   returns the texture) yet ran full-screen every frame: pass disabled then.
 - Broadcast grade pass likewise when BROADCAST_GRADE is off.
 - updateHUD: cached elements, write-on-change, delay bars applied from a
   timestamp instead of a fresh setTimeout(50) allocated every render frame.
 - BOOK_SHOWS arena-rebuild recursion (measured by CDP Debugger.pause stack
   2026-12-17, entrance drive blocked >300 s): buildArena wrap -> apply() ->
   applyShowPackage() -> setArenaPreset() -> buildArena() -> apply() ...
   every level fully rebuilding the arena (ring-mat texture, procedural
   arena, 2K attach) before recursing. Reentrancy guard on apply() plus
   same-preset skip in applyShowPackage/applyPromotionPackage: one rebuild,
   crowd/lighting still applied by the outer call. No arena/model downgrade.
 - updateArenaAnim(t, dt): crowd hype decay / KayKit / barricade spring were
   per-render-frame constants, so they ran at render FPS, not game speed
   (half speed in 30fps capture, double at 120Hz). dt-normalised; identical
   at dt=1/60.
"""
import sys

P = sys.argv[1] if len(sys.argv) > 1 else 'BANNON_v150.src.html'
s = open(P).read()
orig_len = len(s)


def rep(old, new, name):
    global s
    n = s.count(old)
    assert n == 1, '%s anchor count %d' % (name, n)
    s = s.replace(old, new)
    print('patched', name)


OLD_LOOP = """const LOOP_STEP_MAX  = 0.05;   // the largest step the simulation was tuned and verified at
const LOOP_FRAME_MAX = 0.10;   // real time is kept down to 10 fps; below that, slow motion (spiral guard)
function loop(now){
  requestAnimationFrame(loop);
  if (!lastT) lastT = now;
  let frameDt = (now - lastT)/1000;
  lastT = now;
  if (window.LOOP_SUBSTEP === false) frameDt = Math.min(frameDt, LOOP_STEP_MAX);
  frameDt = Math.min(frameDt, LOOP_FRAME_MAX);
  const nSub = frameDt > LOOP_STEP_MAX ? Math.ceil(frameDt / LOOP_STEP_MAX - 1e-9) : 1;
  const stepDt = frameDt / nSub;
  window.__loopSubsteps = nSub;
  for (let i = 0; i < nSub; i++){
    window.__bpStepReal = stepDt;
    _loopStep(now - (nSub - 1 - i) * stepDt * 1000, stepDt, i === nSub - 1);
  }
}"""

NEW_LOOP = r"""const LOOP_STEP_MAX  = 0.05;   // the largest step the simulation was tuned and verified at
const LOOP_FRAME_MAX = 0.10;   // (legacy clamp, LOOP_SUBSTEP=false path only)
// ── FIXED TIMESTEP ACCUMULATOR + OFFLINE CAPTURE (2026-12-16 perf lane,
// integrated + corrected 2026-12-17 CORE FIX lane C; owner: proof videos
// laggy / too slow to watch) ─────────────────────────────────────────────
// MEASURED ROOT CAUSE: the loop above capped every rendered frame at 0.10 s
// of game time. On the SwiftShader capture machine (fpsMedian 1.4 measured
// 2026-12-16, menu census) the match therefore ran at ~1/7 real speed —
// entrances, walk, grapple and strikes all in slow motion, and a 0.4 s jab
// got at most one drawn frame. That is the laggy video, and it is also why
// animation/IK work kept reading as broken: the pose stream was sampled
// at 1-2 Hz. Render cost itself is the other half (16 forward lights, PBR
// arena/crowd, bloom+grade+reality+gamma composer at up to 2x pixel ratio);
// BANNON_PERF tiers + settle cull already own that, and this lane makes the
// chosen tier actually hold after the 2K arena attaches (see maybeReapplyTier).
// THE FIX (Fiedler, "Fix Your Timestep"; Unity fixedDeltaTime+interpolation):
//   1. Simulation/animation advance in FIXED 1/60 s steps from an accumulator,
//      decoupled from render FPS. A slow render frame runs more steps; a fast
//      one may run zero. Step size never exceeds the tuned 0.05 s ceiling, and
//      _loopStep's sdt (= dt * SIM_PACE) is therefore identical every step:
//      the animation clock no longer depends on display rate.
//   2. Spiral guard is a measured CPU budget, not a game-time cap: steps per
//      frame are capped so sim cost stays under BANNON_LOOP_BUDGET_MS
//      (default 120 ms); un-simulated remainder is DROPPED AND COUNTED
//      (stats.droppedTimeS), never silently spiralled.
//   3. Render interpolation: fighter roots are drawn between the state before
//      the last step and the current state by alpha = accumulator/step, so a
//      >60 Hz display still moves smoothly. Roots only — the pose itself is
//      the fixed-step pose, exactly as authored/retargeted. Capture renders
//      alpha=1 (exact sampled state). Kill: window.BANNON_LOOP_INTERP=false.
//   4. OFFLINE CAPTURE: ?capture=1 arms it (loop keeps running for boot /
//      arena load / entrances); BANNON_CAPTURE.enable() or .step() takes over.
//      step(1, 1/30) advances exactly 1/30 s of game time (2 fixed steps) on a
//      virtual clock and renders once, however long the render takes.
//      Screenshot per step = smooth 30 fps video regardless of render speed
//      (tools/harness/perf_capture.cjs). ?capture=pause enables at boot for
//      the harness load phase only; ?capture=loadpause pauses rendering/sim
//      at boot but leaves timers real, because model-load sequencing is
//      timer-driven and freezing it stalls binding — the virtual clock then
//      installs on the first step(). While capture is on, performance.now,
//      Date.now, setTimeout and setInterval run on the same virtual clock,
//      fired in due order at step boundaries, so entrance timers, the round
//      clock and AI cooldowns stay in game time; disabling restores the real
//      clock and converts pending virtual timers back to real ones.
//   5. OVERLAY (?overlay=1 or BANNON_CAPTURE.overlay(true)): skeleton lines
//      from each fighter's clip-driven bones (P1 cyan, P2 orange) plus a
//      magenta targeting line/cross, so mapping/targeting is visible on proof
//      video. Defers to window.BANNON_IK_OVERLAY when that lane is present.
//      Off by default; no text over the wrestlers.
// Default arena/models/quality are untouched: capture/overlay are opt-in,
// and the accumulator changes WHEN steps run, never what a step does.
// Kill switch: window.LOOP_SUBSTEP = false restores the old clamped loop
// (stats still count, so A/B measurement in one session stays comparable).
const LOOP_STEP      = 1 / 60; // fixed simulation/animation step
const LOOP_MAX_FRAME = 0.5;    // accumulator clamp: real time kept to 2 FPS render
const LOOP_MAX_STEPS = 30;     // hard ceiling per rendered frame (0.5 s of game time)
let _loopAcc = 0, _loopCapture = false, _loopCaptureArmed = false,
    _loopOverlay = false, _loopVirtualNow = 0;
let _loopPrevSnap = [], _loopCurrSnap = [];
const _loopStats = { frames: 0, steps: 0, captureFrames: 0, droppedTime: 0,
  simMsEma: 0, renderMsEma: 0, frameMsEma: 0, lastSteps: 0, alpha: 0,
  gameTime: 0, virtualTimersFired: 0, virtualTimerErrors: 0,
  slowestStepMs: 0, slowestTimerMs: 0, slowestTimerFn: null, timersOver50Ms: 0 };
const _perfNowOrig = (typeof performance !== 'undefined' && performance.now)
  ? performance.now.bind(performance) : function(){ return Date.now(); };
let _capturePauseAtBoot = false, _vtOptOut = false;
try {
  if (/[?&]capture=loadpause\b/.test(location.search)){ _capturePauseAtBoot = true; _vtOptOut = true; }
  else if (/[?&]capture=pause\b/.test(location.search)) _capturePauseAtBoot = true;
  else if (/[?&]capture\b/.test(location.search)) _loopCaptureArmed = true;
  if (/[?&]overlay\b/.test(location.search)) _loopOverlay = true;
} catch (e) {}
function _loopSnapshot(){
  const snap = [];
  try {
    for (const f of fighters){
      if (f && f.root) snap.push({ f, x: f.x, y: f.root.position.y,
        z: f.z, ry: f.root.rotation.y });
    }
  } catch (e) {}
  return snap;
}
function _loopInterpolate(alpha){
  if (alpha >= 0.999 || !_loopPrevSnap.length) return;
  if (window.BANNON_LOOP_INTERP === false) return;
  for (const cur of _loopCurrSnap){
    const prev = _loopPrevSnap.find(p => p.f === cur.f);
    if (!prev || !cur.f.root) continue;
    if (Math.hypot(cur.x - prev.x, cur.z - prev.z) > 1.5) continue;
    cur.f.root.position.x = prev.x + (cur.x - prev.x) * alpha;
    cur.f.root.position.y = prev.y + (cur.y - prev.y) * alpha;
    cur.f.root.position.z = prev.z + (cur.z - prev.z) * alpha;
    let dry = cur.ry - prev.ry;
    dry -= Math.PI * 2 * Math.round(dry / (Math.PI * 2));
    cur.f.root.rotation.y = prev.ry + dry * alpha;
  }
}
let _overlayLines = null, _overlayPos = null, _overlayCol = null;
const OVERLAY_MAX_SEG = 4096;
function _overlayEnsure(){
  if (_overlayLines || typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return _overlayLines;
  _overlayPos = new Float32Array(OVERLAY_MAX_SEG * 2 * 3);
  _overlayCol = new Float32Array(OVERLAY_MAX_SEG * 2 * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(_overlayPos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(_overlayCol, 3));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.95 });
  _overlayLines = new THREE.LineSegments(g, m);
  _overlayLines.renderOrder = 999;
  _overlayLines.frustumCulled = false;
  scene.add(_overlayLines);
  return _overlayLines;
}
const _ovV1 = (typeof THREE !== 'undefined') ? new THREE.Vector3() : null;
const _ovV2 = (typeof THREE !== 'undefined') ? new THREE.Vector3() : null;
function _overlayUpdate(){
  try {
    var _ikOv = window.BANNON_IK_OVERLAY || (window.BANNON_SOURCE_IK && window.BANNON_SOURCE_IK.overlay);
    if (_ikOv && _ikOv.setEnabled){
      _ikOv.setEnabled(_loopOverlay);
      if (_overlayLines) _overlayLines.visible = false;
      return;
    }
  } catch (e) {}
  if (!_loopOverlay){ if (_overlayLines) _overlayLines.visible = false; return; }
  const lines = _overlayEnsure();
  if (!lines) return;
  lines.visible = true;
  let seg = 0;
  const push = (ax, ay, az, bx, by, bz, r, g, b) => {
    if (seg >= OVERLAY_MAX_SEG) return;
    const o = seg * 6;
    _overlayPos[o] = ax; _overlayPos[o + 1] = ay; _overlayPos[o + 2] = az;
    _overlayPos[o + 3] = bx; _overlayPos[o + 4] = by; _overlayPos[o + 5] = bz;
    _overlayCol[o] = r; _overlayCol[o + 1] = g; _overlayCol[o + 2] = b;
    _overlayCol[o + 3] = r; _overlayCol[o + 4] = g; _overlayCol[o + 5] = b;
    seg++;
  };
  try {
    const cols = [[0.1, 0.9, 1.0], [1.0, 0.55, 0.1], [0.4, 1.0, 0.4], [1.0, 0.9, 0.2]];
    fighters.slice(0, 4).forEach((f, fi) => {
      if (!f || !f.model) return;
      const c = cols[fi % cols.length];
      f.model.updateMatrixWorld(true);
      const seen = new Set();
      f.model.traverse(n => {
        if (!n.isSkinnedMesh || !n.skeleton) return;
        for (const bone of n.skeleton.bones){
          if (seen.has(bone)) continue;
          seen.add(bone);
          if (!bone.parent || !bone.parent.isBone) continue;
          bone.getWorldPosition(_ovV1);
          bone.parent.getWorldPosition(_ovV2);
          push(_ovV2.x, _ovV2.y, _ovV2.z, _ovV1.x, _ovV1.y, _ovV1.z, c[0], c[1], c[2]);
        }
      });
    });
    if (fighters.length >= 2 && fighters[0].root && fighters[1].root){
      const a = fighters[0].root.position, b = fighters[1].root.position;
      const ay = a.y + 1.35, by = b.y + 1.35;
      push(a.x, ay, a.z, b.x, by, b.z, 1.0, 0.15, 0.85);
      const s2 = 0.22;
      push(b.x - s2, by, b.z, b.x + s2, by, b.z, 1.0, 0.15, 0.85);
      push(b.x, by - s2, b.z, b.x, by + s2, b.z, 1.0, 0.15, 0.85);
      push(b.x, by, b.z - s2, b.x, by, b.z + s2, 1.0, 0.15, 0.85);
    }
  } catch (e) {}
  lines.geometry.setDrawRange(0, seg * 2);
  lines.geometry.attributes.position.needsUpdate = true;
  lines.geometry.attributes.color.needsUpdate = true;
}
"""
NEW_LOOP += r"""
// ── VIRTUAL CLOCK + TIMERS (capture only) ────────────────────────────────
// Sim steps alone are not a coherent clock: entrance setTimeouts, the 1 s
// round-clock interval, AI cooldowns (performance.now) and the grade/reality
// 100 ms intervals would all run at wall speed while capture steps game time
// as fast/slow as the renderer allows. While capture is on they run on
// _loopVirtualNow instead, fired in due order at each step boundary.
let _vt = null;
function _vtInstall(){
  if (_vt) return true;
  const orig = {
    setTimeout: window.setTimeout, setInterval: window.setInterval,
    clearTimeout: window.clearTimeout, clearInterval: window.clearInterval,
    dateNow: Date.now,
    perfNow: (typeof performance !== 'undefined') ? performance.now : null
  };
  const vt = { orig, timers: new Map(), nextId: 1000000000,
    dateBase: orig.dateNow(), perfBase: _loopVirtualNow, clockPatched: false };
  const add = (fn, ms, args, interval) => {
    const id = vt.nextId++;
    // Min 1 ms: a setTimeout(0) chain must fire on the NEXT step boundary,
    // not burst thousands of times inside one _vtFireDue (browser task
    // semantics). Measured entrance-drive block 2026-12-17.
    const delay = Math.max(1, +ms || 0);
    vt.timers.set(id, { fn, args, interval: interval ? delay : 0,
      due: _loopVirtualNow + delay });
    return id;
  };
  window.setTimeout = function(fn, ms){ return add(fn, ms, [].slice.call(arguments, 2), false); };
  window.setInterval = function(fn, ms){ return add(fn, ms, [].slice.call(arguments, 2), true); };
  const clear = function(id){
    if (vt.timers.delete(id)) return;
    try { orig.clearTimeout.call(window, id); } catch (e) {}
    try { orig.clearInterval.call(window, id); } catch (e) {}
  };
  window.clearTimeout = clear;
  window.clearInterval = clear;
  Date.now = function(){ return vt.dateBase + (_loopVirtualNow - vt.perfBase); };
  try {
    performance.now = function(){ return _loopVirtualNow; };
    vt.clockPatched = (performance.now() === _loopVirtualNow);
  } catch (e) { vt.clockPatched = false; }
  _vt = vt;
  return true;
}
function _vtFireDue(){
  if (!_vt) return;
  let guard = 0;
  for (;;){
    let bestId = null, best = null;
    for (const [id, t] of _vt.timers){
      if (t.due <= _loopVirtualNow + 0.01 && (!best || t.due < best.due)){ best = t; bestId = id; }
    }
    if (!best) return;
    if (++guard > 1000){ _loopStats.virtualTimerErrors++; return; }
    if (best.interval){
      best.due += best.interval;
      if (best.due <= _loopVirtualNow - best.interval * 4)
        best.due = _loopVirtualNow + best.interval;
    } else _vt.timers.delete(bestId);
    _loopStats.virtualTimersFired++;
    const _t0 = _perfNowOrig();
    try {
      if (typeof best.fn === 'function') best.fn.apply(window, best.args);
      else (0, eval)(String(best.fn));
    } catch (e) { _loopStats.virtualTimerErrors++; }
    const _td = _perfNowOrig() - _t0;
    if (_td > 50) _loopStats.timersOver50Ms++;
    if (_td > _loopStats.slowestTimerMs){
      _loopStats.slowestTimerMs = Math.round(_td);
      _loopStats.slowestTimerFn = String(best.fn).slice(0, 160);
    }
    if (!_vt) return;
  }
}
function _vtUninstall(){
  if (!_vt) return;
  const vt = _vt; _vt = null;
  window.setTimeout = vt.orig.setTimeout;
  window.setInterval = vt.orig.setInterval;
  window.clearTimeout = vt.orig.clearTimeout;
  window.clearInterval = vt.orig.clearInterval;
  Date.now = vt.orig.dateNow;
  try { if (vt.orig.perfNow) performance.now = vt.orig.perfNow; } catch (e) {}
  // Pending virtual timers become real ones with their remaining delay.
  // (Ids handed out while virtual cannot be clearTimeout'd after restore;
  // they fire once / keep their interval — capture is a proof route, and
  // this is named here rather than hidden.)
  for (const t of vt.timers.values()){
    const remain = Math.max(0, t.due - _loopVirtualNow);
    try {
      if (t.interval) vt.orig.setInterval.call(window, t.fn, t.interval, ...t.args);
      else vt.orig.setTimeout.call(window, t.fn, remain, ...t.args);
    } catch (e) {}
  }
  vt.timers.clear();
}
function _loopRender(nowMs, frameDtS, alpha){
  const r0 = _perfNowOrig();
  try { if (typeof gameState !== 'undefined' && gameState === 'fight') updateHUD(); } catch (e) {}
  try { updateArenaAnim(nowMs / 1000, Math.min(Math.max(frameDtS || LOOP_STEP, 0), 0.1)); } catch (e) {}
  _loopInterpolate(alpha != null ? alpha : _loopStats.alpha);
  _overlayUpdate();
  try { renderChrom(); renderer.render(scene, camera); } catch (e) {}
  const ms = _perfNowOrig() - r0;
  _loopStats.renderMsEma = _loopStats.renderMsEma ? _loopStats.renderMsEma * 0.9 + ms * 0.1 : ms;
}
function _loopRunSteps(nSteps, baseNowMs, virtual){
  const s0 = _perfNowOrig();
  for (let i = 0; i < nSteps; i++){
    if (i === nSteps - 1)
      _loopPrevSnap = (nSteps === 1 && _loopCurrSnap.length) ? _loopCurrSnap : _loopSnapshot();
    let stepNowMs;
    if (virtual){
      _loopVirtualNow += LOOP_STEP * 1000;
      _vtFireDue();
      stepNowMs = _loopVirtualNow;
    } else {
      stepNowMs = baseNowMs - (nSteps - 1 - i) * LOOP_STEP * 1000;
    }
    window.__bpStepReal = LOOP_STEP;
    const _st0 = _perfNowOrig();
    _loopStep(stepNowMs, LOOP_STEP, false);
    const _sd = _perfNowOrig() - _st0;
    if (_sd > _loopStats.slowestStepMs) _loopStats.slowestStepMs = Math.round(_sd);
    _loopStats.steps++;
    _loopStats.gameTime += LOOP_STEP;
  }
  if (nSteps > 0){
    _loopCurrSnap = _loopSnapshot();
    const per = (_perfNowOrig() - s0) / nSteps;
    _loopStats.simMsEma = _loopStats.simMsEma ? _loopStats.simMsEma * 0.85 + per * 0.15 : per;
  }
  _loopStats.lastSteps = nSteps;
  window.__loopSubsteps = nSteps;
}
function loop(now){
  requestAnimationFrame(loop);
  if (_loopCapture) return;
  if (!lastT) lastT = now;
  let frameDt = (now - lastT) / 1000;
  lastT = now;
  _loopStats.frames++;
  _loopStats.frameMsEma = _loopStats.frameMsEma ? _loopStats.frameMsEma * 0.9 + frameDt * 1000 * 0.1 : frameDt * 1000;
  if (window.LOOP_SUBSTEP === false){
    const legacyDt = Math.min(frameDt, LOOP_STEP_MAX);
    window.__loopSubsteps = 1;
    window.__bpStepReal = legacyDt;
    const s0 = _perfNowOrig();
    _loopStep(now, legacyDt, true);
    const ms = _perfNowOrig() - s0;
    _loopStats.steps++;
    _loopStats.gameTime += legacyDt;
    _loopStats.lastSteps = 1;
    _loopStats.simMsEma = _loopStats.simMsEma ? _loopStats.simMsEma * 0.85 + ms * 0.15 : ms;
    _loopPrevSnap = _loopCurrSnap; _loopCurrSnap = _loopSnapshot();
    return;
  }
  if (frameDt > LOOP_MAX_FRAME){
    _loopStats.droppedTime += frameDt - LOOP_MAX_FRAME;
    frameDt = LOOP_MAX_FRAME;
  }
  _loopAcc += frameDt;
  let nSteps = Math.floor(_loopAcc / LOOP_STEP + 1e-9);
  const budgetMs = (window.BANNON_LOOP_BUDGET_MS != null) ? window.BANNON_LOOP_BUDGET_MS : 120;
  let maxSteps = LOOP_MAX_STEPS;
  if (_loopStats.simMsEma > 0.5)
    maxSteps = Math.max(4, Math.min(LOOP_MAX_STEPS, Math.floor(budgetMs / _loopStats.simMsEma)));
  if (nSteps > maxSteps){
    _loopStats.droppedTime += (nSteps - maxSteps) * LOOP_STEP;
    nSteps = maxSteps;
    _loopAcc = 0;
  } else {
    _loopAcc -= nSteps * LOOP_STEP;
  }
  _loopStats.alpha = Math.min(1, _loopAcc / LOOP_STEP);
  _loopRunSteps(nSteps, now, false);
  _loopRender(now, frameDt, null);
}
window.BANNON_LOOP_STATS = function(){
  return { frames: _loopStats.frames, steps: _loopStats.steps,
    captureFrames: _loopStats.captureFrames,
    gameTimeS: +_loopStats.gameTime.toFixed(3),
    droppedTimeS: +_loopStats.droppedTime.toFixed(3),
    simMsPerStepEma: +_loopStats.simMsEma.toFixed(2),
    renderMsEma: +_loopStats.renderMsEma.toFixed(2),
    frameMsEma: +_loopStats.frameMsEma.toFixed(1),
    lastSteps: _loopStats.lastSteps, alpha: +_loopStats.alpha.toFixed(3),
    stepHz: 60, capture: _loopCapture, captureArmed: _loopCaptureArmed,
    overlay: _loopOverlay,
    virtualNowMs: Math.round(_loopVirtualNow),
    virtualTimers: _vt ? _vt.timers.size : 0,
    virtualTimersFired: _loopStats.virtualTimersFired,
    virtualTimerErrors: _loopStats.virtualTimerErrors,
    slowestStepMs: _loopStats.slowestStepMs,
    slowestTimerMs: _loopStats.slowestTimerMs,
    slowestTimerFn: _loopStats.slowestTimerFn,
    timersOver50Ms: _loopStats.timersOver50Ms,
    clockPatched: _vt ? !!_vt.clockPatched : false };
};
window.BANNON_CLOCK = {
  nowMs: function(){ return _loopCapture ? _loopVirtualNow : _perfNowOrig(); },
  nowS: function(){ return this.nowMs() / 1000; },
  gameTimeS: function(){ return _loopStats.gameTime; },
  capture: function(){ return _loopCapture; }
};
window.BANNON_CAPTURE = {
  enable: function(on, opts){
    if (on === false){
      if (_loopCapture){ _vtUninstall(); _loopCapture = false; }
      _loopAcc = 0; lastT = 0;
      return _loopCapture;
    }
    if (opts && opts.virtualClock === false) _vtOptOut = true;
    if (opts && opts.virtualClock === true) _vtOptOut = false;
    if (_loopCapture){
      // Upgrade a loadpause (real timers) to full virtual-clock capture.
      if (!_vt && !_vtOptOut){ _loopVirtualNow = _perfNowOrig(); _vtInstall(); }
      return _loopCapture;
    }
    _loopCapture = true;
    _loopCaptureArmed = true;
    _loopVirtualNow = _perfNowOrig();
    _loopAcc = 0; lastT = 0;
    _loopPrevSnap = _loopSnapshot(); _loopCurrSnap = _loopPrevSnap;
    if (!_vtOptOut) _vtInstall();
    return _loopCapture;
  },
  overlay: function(on){ _loopOverlay = on !== false; if (!_loopOverlay) _overlayUpdate(); return _loopOverlay; },
  // opts.render=false advances sim + virtual timers without rendering:
  // drives timer-sequenced model binding / entrances on a slow renderer
  // without paying a frame per step. captureFrames counts rendered only.
  step: function(frames, dt, opts){
    if (!_loopCapture) this.enable(true);
    else if (!_vt && !_vtOptOut){ _loopVirtualNow = _perfNowOrig(); _vtInstall(); }
    frames = Math.max(1, frames | 0); dt = dt || (1 / 30);
    const render = !opts || opts.render !== false;
    for (let k = 0; k < frames; k++){
      _loopAcc += dt;
      let nSteps = Math.floor(_loopAcc / LOOP_STEP + 1e-9);
      _loopAcc -= nSteps * LOOP_STEP;
      _loopStats.alpha = Math.min(1, _loopAcc / LOOP_STEP);
      _loopRunSteps(nSteps, _loopVirtualNow, true);
      if (render){
        _loopRender(_loopVirtualNow, dt, 1);
        _loopStats.captureFrames++;
        _loopStats.frames++;
      }
    }
    return window.BANNON_LOOP_STATS();
  },
  stats: function(){ return window.BANNON_LOOP_STATS(); }
};
if (_capturePauseAtBoot) window.BANNON_CAPTURE.enable(true);"""

rep(OLD_LOOP, NEW_LOOP, 'loop accumulator+capture')

# ------------------------------------------------------- arena anim dt ----
rep("function updateArenaAnim(t){\n  // hype bleeds off over ~1.5s so a pop reads as a surge, not a permanent state\n  if (window.__crowdHype > 0) window.__crowdHype = Math.max(0, window.__crowdHype - 0.011);",
    "function updateArenaAnim(t, dt){\n  // dt-normalised (2026-12-17): these were per-render-frame constants, so\n  // crowd hype/KayKit/barricades ran at render FPS, not game speed — half\n  // speed in 30 fps capture, double at 120 Hz. Identical at dt=1/60.\n  dt = (dt != null && dt > 0) ? dt : (1 / 60);\n  const _k = dt * 60;\n  // hype bleeds off over ~1.5s so a pop reads as a surge, not a permanent state\n  if (window.__crowdHype > 0) window.__crowdHype = Math.max(0, window.__crowdHype - 0.011 * _k);",
    'arenaAnim hype dt')
rep("try{ if(window.BANNON_KAYKIT) window.BANNON_KAYKIT.update(t, 0.016); }catch(e){}",
    "try{ if(window.BANNON_KAYKIT) window.BANNON_KAYKIT.update(t, dt); }catch(e){}",
    'arenaAnim kaykit dt')
rep("else { bar.clearT=(bar.clearT||0)+0.016; if(bar.clearT>1.2){ bar.knocked=false; target=0; } else target=1.2; }",
    "else { bar.clearT=(bar.clearT||0)+dt; if(bar.clearT>1.2){ bar.knocked=false; target=0; } else target=1.2; }",
    'arenaAnim barricade clearT dt')
rep("if(bar.tilt||bar.tiltV||target){ bar.tiltV += (target-bar.tilt)*0.22; bar.tiltV*=0.6; bar.tilt+=bar.tiltV;",
    "if(bar.tilt||bar.tiltV||target){ bar.tiltV += (target-bar.tilt)*0.22*_k; bar.tiltV*=Math.pow(0.6,_k); bar.tilt+=bar.tiltV*_k;",
    'arenaAnim barricade spring dt')
rep("if (_render){ updateHUD(); updateArenaAnim(t); }",
    "if (_render){ updateHUD(); updateArenaAnim(t, dt); }",
    'loopStep fight arenaAnim dt')
rep("if (_render) updateArenaAnim(t);",
    "if (_render) updateArenaAnim(t, dt);",
    'loopStep menu arenaAnim dt')

# ---------------------------------------------------------------- HUD -----
OLD_HUD = """function updateHUD(){
  const a=fighters[0], b=fighters[1];
  if (!a||!b) return;
  document.getElementById('p1-hp').style.width = (a.hp/a.maxHp*100)+'%';
  document.getElementById('p2-hp').style.width = (b.hp/b.maxHp*100)+'%';
  document.getElementById('p1-stam').style.width = (clamp((a.stamina/(a.maxStamina||100))*100,0,100))+'%';
  document.getElementById('p2-stam').style.width = (clamp((b.stamina/(b.maxStamina||100))*100,0,100))+'%';
  const mom = document.getElementById('p1-mom');
  if (mom){ mom.style.width = (a.momentum||0)+'%'; mom.classList.toggle('full', (a.momentum||0)>=100); }
  document.body.classList.toggle('grappling', !!(a.grappling && a.grappleStage>=2));"""
NEW_HUD = """// Cached HUD elements + write-on-change (2026-12-17): updateHUD ran ~10
// getElementById + style writes + a fresh setTimeout(50) on EVERY render
// frame. Same pixels, no per-frame timer allocation, no redundant layout.
let _hudEls = null, _hudLast = {}, _hudDelay = null;
function _hudEl(id){ return document.getElementById(id); }
function _hudSetW(el, key, pct){
  if (!el) return;
  const v = Math.round(pct * 10) / 10;
  if (_hudLast[key] === v) return;
  _hudLast[key] = v;
  el.style.width = v + '%';
}
function updateHUD(){
  const a=fighters[0], b=fighters[1];
  if (!a||!b) return;
  if (!_hudEls || !_hudEls.p1hp || !_hudEls.p1hp.isConnected){
    _hudEls = { p1hp:_hudEl('p1-hp'), p2hp:_hudEl('p2-hp'),
      p1stam:_hudEl('p1-stam'), p2stam:_hudEl('p2-stam'), mom:_hudEl('p1-mom'),
      p1delay:_hudEl('p1-hp-delay'), p2delay:_hudEl('p2-hp-delay'),
      crane:_hudEl('craneLabel') };
    _hudLast = {};
  }
  const E = _hudEls;
  _hudSetW(E.p1hp, 'p1hp', a.hp/a.maxHp*100);
  _hudSetW(E.p2hp, 'p2hp', b.hp/b.maxHp*100);
  _hudSetW(E.p1stam, 'p1stam', clamp((a.stamina/(a.maxStamina||100))*100,0,100));
  _hudSetW(E.p2stam, 'p2stam', clamp((b.stamina/(b.maxStamina||100))*100,0,100));
  if (E.mom){ _hudSetW(E.mom, 'mom', a.momentum||0);
    const full = (a.momentum||0)>=100;
    if (_hudLast.momFull !== full){ _hudLast.momFull = full; E.mom.classList.toggle('full', full); } }
  const grappling = !!(a.grappling && a.grappleStage>=2);
  if (_hudLast.grappling !== grappling){ _hudLast.grappling = grappling;
    document.body.classList.toggle('grappling', grappling); }"""
rep(OLD_HUD, NEW_HUD, 'updateHUD cache head')

OLD_HUD_TAIL = """  const _airborne = !!(a && (a.state==='dive' || a.state==='perch' || (a.airLift!=null && a.airLift>0.15)));
  document.body.classList.toggle('airborne', _airborne && !(a.grappling && a.grappleStage>=2));
  if (_airborne && !(a.grappling && a.grappleStage>=2)){
    const lbl = document.getElementById('craneLabel');
    if (lbl){ lbl.textContent = (a.state==='perch') ? 'AIM DIVE' : 'FLIP / TWIST'; }
  }
  if (a.grappling && a.grappleStage>=2){
    const lbl = document.getElementById('craneLabel');
    if (lbl){ const cl=a.craneLift||0;
      lbl.textContent = cl<=-0.82?'▼ FRONT BRIDGE' : cl<=-0.2?'FORWARD' : cl>=0.82?'▲ BACK BRIDGE' : cl>=0.2?'BACKWARD' : 'OVERHEAD'; }
  }
  setTimeout(()=>{
    document.getElementById('p1-hp-delay').style.width = (a.hp/a.maxHp*100)+'%';
    document.getElementById('p2-hp-delay').style.width = (b.hp/b.maxHp*100)+'%';
  },50);
}"""
NEW_HUD_TAIL = """  const _airborne = !!(a && (a.state==='dive' || a.state==='perch' || (a.airLift!=null && a.airLift>0.15)));
  const airborneOn = _airborne && !grappling;
  if (_hudLast.airborne !== airborneOn){ _hudLast.airborne = airborneOn;
    document.body.classList.toggle('airborne', airborneOn); }
  let craneTxt = null;
  if (airborneOn) craneTxt = (a.state==='perch') ? 'AIM DIVE' : 'FLIP / TWIST';
  else if (grappling){ const cl=a.craneLift||0;
    craneTxt = cl<=-0.82?'▼ FRONT BRIDGE' : cl<=-0.2?'FORWARD' : cl>=0.82?'▲ BACK BRIDGE' : cl>=0.2?'BACKWARD' : 'OVERHEAD'; }
  if (craneTxt != null && E.crane && _hudLast.crane !== craneTxt){
    _hudLast.crane = craneTxt; E.crane.textContent = craneTxt; }
  const nowMs = (window.BANNON_CLOCK ? window.BANNON_CLOCK.nowMs() : performance.now());
  if (!_hudDelay || _hudDelay.p1 !== a.hp || _hudDelay.p2 !== b.hp){
    _hudDelay = { p1:a.hp, p2:b.hp, due:nowMs + 50,
      p1pct:a.hp/a.maxHp*100, p2pct:b.hp/b.maxHp*100 };
  }
  if (nowMs >= _hudDelay.due){
    _hudSetW(E.p1delay, 'p1delay', _hudDelay.p1pct);
    _hudSetW(E.p2delay, 'p2delay', _hudDelay.p2pct);
  }
}"""
rep(OLD_HUD_TAIL, NEW_HUD_TAIL, 'updateHUD cache tail')

# ------------------------------------------------- composer identity pass --
rep("""      setInterval(()=>{ try{ const G=window.GRADE, u=gradePass.uniforms;
        u.uOn.value = window.BROADCAST_GRADE?1:0; u.uTime.value=(performance.now()%100000)/1000;""",
    """      setInterval(()=>{ try{ const G=window.GRADE, u=gradePass.uniforms;
        // Identity-pass skip (2026-12-17): with the grade off the shader
        // returns the texture unchanged, yet the pass still ran full-screen
        // every frame. Disabling the pass is exact-pixel identical.
        gradePass.enabled = window.BANNON_PASS_SKIP_OFF ? true : !!window.BROADCAST_GRADE;
        u.uOn.value = window.BROADCAST_GRADE?1:0; u.uTime.value=(performance.now()%100000)/1000;""",
    'grade identity pass skip')
rep("""      setInterval(()=>{ try{ const s=window.__realityState, u=realityPass.uniforms;
        if(s.hold>0) s.hold -= 0.1; else if(s.amt>0) s.amt = Math.max(0, s.amt-0.08);  // decay to clean
        u.uAmt.value = s.amt; u.uTime.value = (performance.now()%100000)/1000;""",
    """      setInterval(()=>{ try{ const s=window.__realityState, u=realityPass.uniforms;
        if(s.hold>0) s.hold -= 0.1; else if(s.amt>0) s.amt = Math.max(0, s.amt-0.08);  // decay to clean
        // Identity-pass skip (2026-12-17): amt<=0.001 is the shader's own
        // identity branch; running it full-screen every frame bought nothing.
        // Enable timing is unchanged (amt already applied on this interval).
        realityPass.enabled = window.BANNON_PASS_SKIP_OFF ? true : (s.amt > 0.001);
        u.uAmt.value = s.amt; u.uTime.value = (performance.now()%100000)/1000;""",
    'reality identity pass skip')

# ------------------------------------------------------- perf tier hold ---
rep("""      l.intensity = keep ? l.userData.__perfBaseInt : 0;
      // DO NOT toggle .visible — three.js keys its shader programs on the LIGHT COUNT, so hiding a
      // light recompiles every material in the scene. Intensity 0 culls it with no recompile.
      l.visible = l.userData.__perfBaseVis;""",
    """      l.intensity = keep ? l.userData.__perfBaseInt : 0;
      // DO NOT toggle .visible — three.js keys its shader programs on the LIGHT COUNT, so hiding a
      // light recompiles every material in the scene. Intensity 0 culls it with no recompile.
      // EXCEPT (2026-12-17): a light the settle cull already hid because THIS
      // tier zeroed it must stay hidden across a tier re-apply, or every
      // re-apply un-hides it (recompile storm) and the cull re-hides it 2.5 s
      // later (another). A tier-kept light comes back immediately.
      if (keep){
        l.visible = l.userData.__perfBaseVis;
        if (l.userData.__perfHidden) l.userData.__perfHidden = false;
      } else if (!l.userData.__perfHidden){
        l.visible = l.userData.__perfBaseVis;
      }""",
    'applyTier keep culled lights hidden')

OLD_AUTO = """  function autoTier(){
    if (window.BANNON_PERF_AUTO === false) return;
    if (ST.tier == null) return;"""
NEW_AUTO = """  // TIER RE-APPLY AFTER ATTACH (2026-12-16, integrated 2026-12-17):
  // applyTier runs once at boot, but the 2K arena and crowd attach afterwards
  // with their own lights, shadow casters and PBR materials that no tier ever
  // touched — measured menu census at POTATO still showed 16 lights / 8 lit /
  // 1 shadow light / shadows enabled / 479 MeshStandardMaterial. When the
  // scene's mesh count has grown materially since the last apply, re-apply
  // the SAME tier (idempotent: light fold base and material swaps are cached,
  // culled lights stay hidden). Quality ceiling unchanged — this only makes
  // the chosen tier actually hold. Kill: window.BANNON_PERF_REAPPLY_OFF=true.
  var _reapplyTick = 0;
  function maybeReapplyTier(){
    if (window.BANNON_PERF_REAPPLY_OFF === true) return;
    if (ST.tier == null || !ST.armed) return;
    if ((++_reapplyTick % 4) !== 0) return;
    try {
      var s = scene_(); if (!s) return;
      var meshes = 0;
      s.traverse(function(n){ if (n.isMesh) meshes++; });
      if (ST._tierMeshCount == null){ ST._tierMeshCount = meshes; return; }
      if (meshes > ST._tierMeshCount * 1.1 + 20 &&
          (ST.reapplies || 0) < 3 &&
          performance.now() - (ST._lastReapply || 0) > 45000){
        ST._tierMeshCount = meshes;
        ST._lastReapply = performance.now();
        ST.reapplies = (ST.reapplies || 0) + 1;
        applyTier(ST.tier);
        if (ST.applied.length > 24) ST.applied.splice(0, ST.applied.length - 24);
      }
    } catch (e) {}
  }
  function autoTier(){
    maybeReapplyTier();
    if (window.BANNON_PERF_AUTO === false) return;
    if (ST.tier == null) return;"""
rep(OLD_AUTO, NEW_AUTO, 'tier re-apply after attach')

rep("    ST.applied.push({ tier:T.name, at:Math.round(performance.now()), matDown:matMoved.down, matUp:matMoved.up });",
    "    ST.applied.push({ tier:T.name, at:Math.round(performance.now()), matDown:matMoved.down, matUp:matMoved.up });\n"
    "    try { var _sc = scene_(); if (_sc){ var _mc = 0; _sc.traverse(function(n){ if (n.isMesh) _mc++; }); ST._tierMeshCount = _mc; } } catch (e) {}",
    'tier mesh count at apply')

rep("        tierDropsFromStalls: ST.hardDrops || 0,",
    "        tierDropsFromStalls: ST.hardDrops || 0,\n"
    "        tierReapplies: ST.reapplies || 0,\n"
    "        loop: (window.BANNON_LOOP_STATS ? window.BANNON_LOOP_STATS() : null),",
    'perf report loop stats')

# ------------------------------------------------------- camera NaN guard --
rep("""  const a=fighters[0], b=fighters[1]||fighters[0];   // alone in the world is a legal state now
  const midX=(a.x+b.x)/2, midZ=(a.z+b.z)/2;
  const sep=Math.hypot(a.x-b.x, a.z-b.z);""",
    """  const a=fighters[0], b=fighters[1]||fighters[0];   // alone in the world is a legal state now
  const midX=(a.x+b.x)/2, midZ=(a.z+b.z)/2;
  const sep=Math.hypot(a.x-b.x, a.z-b.z);
  // NaN guard (2026-12-17, measured camera.position [NaN,3.12,NaN] and
  // ring-mat-closeup capture frames): one non-finite fighter position or
  // shot value lerped into camPos/camLook poisons the camera forever.
  // Skip the frame on bad input; reset a poisoned camera to broadcast.
  if (!isFinite(midX + midZ + sep)) return;
  if (!isFinite(camPos.x + camPos.y + camPos.z)) camPos.set(midX, 3.3, midZ + 7.2);
  if (!isFinite(camLook.x + camLook.y + camLook.z)) camLook.set(midX, 1.05, midZ);""",
    'camera NaN guard')

# ------------------------------------------- BOOK_SHOWS rebuild recursion --
rep("var appliedShow = null;   /* the show id last fully applied */",
    "var appliedShow = null;   /* the show id last fully applied */\n"
    "var _applying = false;    /* reentrancy guard, see apply() below */",
    'book shows applying flag')
rep("""    if (typeof window.setArenaPreset === 'function' &&
        window.ARENA_PRESETS && window.ARENA_PRESETS[s.arena.arenaKey]){""",
    """    if (typeof window.setArenaPreset === 'function' &&
        window.ARENA_PRESET !== s.arena.arenaKey &&
        window.ARENA_PRESETS && window.ARENA_PRESETS[s.arena.arenaKey]){""",
    'book shows same-preset skip (show)')
rep("    if (preset && typeof window.setArenaPreset === 'function'){",
    "    if (preset && window.ARENA_PRESET !== key && typeof window.setArenaPreset === 'function'){",
    'book shows same-preset skip (promotion)')
rep("""function apply(){
  if (!enabled) return false;
  var id = resolveShowId();""",
    """function apply(){
  if (!enabled) return false;
  // REENTRANCY GUARD (2026-12-17, CDP stack measured): this brick's
  // buildArena wrap calls apply(); applyShowPackage() calls
  // setArenaPreset(), which calls buildArena(), whose wrap calls apply()
  // again — unbounded recursion, fully rebuilding the arena at every level
  // (entrance drive blocked >300 s on SwiftShader; same freeze path on a
  // phone). The outer call still applies ring/crowd/lighting after
  // setArenaPreset returns, so the nested call has nothing to add.
  if (_applying) return true;
  _applying = true;
  try { return applyInner(); } finally { _applying = false; }
}
function applyInner(){
  var id = resolveShowId();""",
    'book shows apply reentrancy guard')

open(P, 'w').write(s)
print('patched src ok, bytes', orig_len, '->', len(s))
