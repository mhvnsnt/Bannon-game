# Performance / capture — CORE FIX lane C (2026-12-17)

Owner verdict driving this lane: proof videos laggy, too slow to watch.
Base: `mhvnsnt/Bannon-game` main `c1304858`. Prior unlanded perf lane
(`~/workspace/bannon-lane-perf`, base `d976963`: fixed 1/60 accumulator +
opt-in capture, measured `fpsMedian 1.4` on SwiftShader) integrated here
with its defects fixed. Not pushed by this lane; parent lands.

## Root causes (measured, not guessed)

1. **Game-time cap per rendered frame.** The shipped loop capped each frame
   at 0.10 s of game time (0.05 s with the kill switch). At the capture
   machine's ~1.4 FPS the match ran at roughly 1/7 real speed: entrances,
   walk, grapple and strikes in slow motion, a 0.4 s jab sampled by at most
   one drawn frame. This is the laggy video, and why animation/IK work kept
   reading as broken — the pose stream was sampled at 1–2 Hz.
2. **Render cost.** 16 forward lights (8 lit, 1 shadow-casting in the menu
   census), ~1,153 meshes / 690k+ triangles with the full 2K arena, PBR
   materials, and a bloom + grade + reality + gamma composer chain. On
   SwiftShader a HIGH-tier frame measured 7–11 s at 640×360 in this lane's
   first run. `BANNON_PERF` tiers + the settle dark-light cull already own
   this cost, but the tier was applied once at boot and the 2K arena/crowd
   attached afterwards with lights/casters/materials no tier had touched
   (POTATO census still showed 16 lights / 8 lit / shadows on / 479
   `MeshStandardMaterial`).
3. **Per-frame waste.** The reality-check composer pass ran full-screen
   every frame even at `amt=0` (its own shader identity branch); the grade
   pass likewise when off. `updateHUD` did ~10 `getElementById` + style
   writes + a fresh `setTimeout(50)` every render frame.
4. **Arena-rebuild recursion (measured by CDP `Debugger.pause` stack).**
   BOOK_SHOWS' `buildArena` wrap calls `apply()`; `applyShowPackage()` calls
   `setArenaPreset()`, which calls `buildArena()`, whose wrap calls `apply()`
   again — unbounded recursion, fully rebuilding the arena at every level.
   Entrance drive blocked >300 s on SwiftShader before the guard; the same
   freeze path exists on a phone at match start. Fixed with a reentrancy
   guard on `apply()` plus same-preset skip in
   `applyShowPackage`/`applyPromotionPackage` (outer call still applies
   ring/crowd/lighting). Related: `perf_match` raised the tier
   POTATO -> MEDIUM at fight start (composer realloc + PBR restore, then
   hard-stall drops back down); it now never raises above the opening tier.
   Camera position also measured `[NaN, 3.12, NaN]` (ring-mat closeup
   frames): one non-finite value lerped into `camPos`/`camLook` poisoned
   the camera forever; `updateCamera` now skips bad input and resets a
   poisoned camera to broadcast framing.
5. **Render-rate clocks.** Crowd hype decay, KayKit crowd update and the
   barricade spring were per-render-frame constants: half speed in 30 fps
   capture, double at 120 Hz, whatever the display did.

## What changed

- **Fixed-timestep accumulator** (`loop()` in `BANNON_v150.src.html`):
  simulation/animation advance in fixed 1/60 s steps decoupled from render
  FPS; `_loopStep`'s `sdt = dt × SIM_PACE` is now identical every step, so
  the animation clock is display-independent. Spiral guard is a measured
  CPU budget (`BANNON_LOOP_BUDGET_MS`, default 120 ms of sim per frame);
  dropped time is counted in `BANNON_LOOP_STATS().droppedTimeS`, never
  silently spiralled. Root interpolation between the state before the last
  step and the current state (alpha = accumulator/step); pose is the exact
  fixed-step pose. Kill switches: `window.LOOP_SUBSTEP=false` (legacy
  clamped loop), `window.BANNON_LOOP_INTERP=false`.
- **Offline capture** (`window.BANNON_CAPTURE`): `?capture=1` arms only
  (boot/arena load/entrances keep running); `enable()`/`step(1, 1/30)`
  advances exactly 1/30 s of game time on a virtual clock and renders once
  at the exact sampled state, however long the render takes. Screenshot per
  step = smooth 30 fps video regardless of render speed.
  `?capture=pause` enables at boot for the proof harness load phase only
  (arena ready in ~123 s paused vs 673 s realtime in the prior lane, full
  arena vs phone-LOD). While capture is on, `performance.now`, `Date.now`,
  `setTimeout` and `setInterval` run on the virtual clock, fired in due
  order at step boundaries, so entrance timers, the round clock and AI
  cooldowns stay in game time; disabling restores the real clock and
  converts pending virtual timers back to real ones. Overlay
  (`?overlay=1` / `BANNON_CAPTURE.overlay(true)`) draws skeleton +
  targeting lines for proof video, deferring to `BANNON_IK_OVERLAY`.
- **Tier holds after attach** (`maybeReapplyTier`): when scene mesh count
  grows materially after the last apply, the same tier re-applies (max 3
  per session, ≥45 s apart). `applyTier` no longer un-hides lights the
  settle cull hid, so re-apply does not cause shader-recompile storms.
  Kill switch: `window.BANNON_PERF_REAPPLY_OFF=true`.
- **Exact-pixel cuts**: identity composer passes disabled
  (`window.BANNON_PASS_SKIP_OFF=true` restores); HUD element caching +
  write-on-change + timestamp delay bars (same 50 ms lag, no per-frame
  timer); `updateArenaAnim(t, dt)` dt-normalised (identical at 1/60).
- **Harness** `tools/harness/perf_capture.cjs`: boots capture-paused,
  starts a real match on the full default arena/models (no phone-LOD, no
  shadows-off beyond the tier; harness pins the game's own POTATO tier —
  the device class this GPU-less box is, like a phone opening tier — game
  defaults untouched), A/Bs legacy vs accumulator in one session
  at the same scene/tier/viewport, then captures 30 fps frames and encodes
  mp4. `tools/harness/apply_corefix_perf.py` is the reproducible patch.

Default arena/models/quality are untouched. Capture resolution is the
harness viewport choice and is reported with the numbers. The auto-tier
settling to what the device can run is the game's own default behaviour,
not a lane downgrade.

## Defects in the prior patch, fixed here

1. `?capture=1` froze the loop from boot (gameTime 0, bind/census timed
   out). Now arms only; `?capture=pause` is the explicit harness boot-pause.
2. Virtual clock started at 0 (arena/crowd time jumped backwards). Seeded
   from `performance.now()` at enable.
3. Interpolation spanned the whole step batch (roots lagged/rubber-banded).
   Prev = state before the last step, from logical `f.x/f.z`; capture
   renders alpha=1.
4. Capture left timers/clocks real (entrance/round/AI time ran at wall
   speed). Virtual clock + timers now, restored on disable.
5. Capture capped renderer pixel ratio — a no-op, the composer owns the
   buffers. Removed.
6. Tier re-apply un-hid settle-culled lights (two recompile storms each).
   Culled lights stay hidden; kept lights return immediately.
7. Legacy kill-switch path counted no stats; A/B was not comparable. It
   counts frames/steps/gameTime now.

## Numbers (SwiftShader, POTATO tier, full NWC_2K arena, BANNON vs VIPER)

Realtime A/B, same session/scene/tier, 512x288 (run25): legacy loop
0.58 render FPS, game-speed ratio 0.017 (0.20 game-s in 12.07 wall-s);
accumulator 0.08 render FPS, ratio 0.005, dropped 10.45 s counted;
legacy drift-check 0 FPS, ratio 0. Realtime SwiftShader cannot render
this scene (render EMA ~14-16 s/frame incl. shader compiles, sim EMA
~220-240 ms/step under parallel-lane contention) — these numbers are
not a phone verdict; they show the old loop's slow-motion cap and that
offline capture is the proof route on this machine.

Offline capture (run31, `perf-out/bannon-corefix-30fps.mp4`): 30 frames
at exactly 1/30 game-s each, 448x252, ffprobe 30/1 fps, 30 read frames,
1.000 s; loop gameTime 8.933 -> 9.933 (exactly 1.000 s), steps
536 -> 596 (60 fixed steps), captureFrames 3 -> 33, round timer
180 -> 179, dropped 0. All 30 PNGs unique hashes, decode-verified.
Canvas-only frames (no DOM HUD: Playwright/CDP screenshots hang while
capture pauses rAF presentation). Eye-check defect: only one fighter is
visible in the frames (second model not visible after entrance skip);
arena/crowd/tron read correctly, motion is subtle in 1 s. Longer
capture at a settled tier is the follow-up proof, not claimed here.

## Honest limits

- SwiftShader cannot render this scene in realtime at default quality; no
  timestep fix changes that. Realtime on a real GPU/phone is bounded by
  the auto-tier; proof video on this machine must use offline capture.
- Virtual-timer ids handed out during capture cannot be `clearTimeout`'d
  after capture is disabled (they fire once / keep their interval).
- Capture `dt` should be a multiple of 1/60 (1/30 default); remainders
  carry in the accumulator.
