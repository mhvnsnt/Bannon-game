# Arena tint + run stride (2026-12-17)

Base: mhvnsnt/Bannon-game main `3e404042` (fresh sparse clone; files outside
the sparse checkout served to the proof harness from raw@`3e404042`, cached
outside the repo, disclosed in proof.json).

## Diagnosis (code-measured vs source)

### Arena tint steps brown->purple mid-clip
Five writers fought over the one ambient light, each re-applying on its own
timer:
- mood (`buildArenaStage`): colour + intensity (0.32/0.55/0.85)
- book-shows (`applyLighting`): colour only (NWC ambient `#140a24`, wash purple)
- arena-systems (`retuneLights`): output cap 0.35 in 2K mode
- PERF `foldLights`: folded output cap 0.55, fold base captured once (stale
  after mood/book changed the colour)
- GFX fold: folded output cap 0.65, `restoreAll` wiping mood/book colour on
  every apply; watch poll every 4 s
- PERF tier re-apply after async arena/crowd attach: up to 45 s later
  (`maybeReapplyTier`), swapping PBR->Lambert + folding then — a visible step
  whenever it landed.

### Run never played the run clip
Engine `move2D`: walk 1.35 m/s, run 1.35*1.8 = 2.43 m/s, instant step when
`running` flips. ANIMFIX thresholds jogMin 1.95 / runMin 3.4, native speeds
walk 1.49 / jog 2.84 / run 4.37 (FK-measured, v1.7). So "run" played the jog
clip at 0.86x with a jog stride, and the instant 1.08 m/s root-speed step +
`dt*10` ground-speed smoothing lag (~0.1 s) made playback rate chase a stale
speed through every speed change = foot skate. Rate clamp floor 0.35 also
skated slow analog walk (0.4 m/s needs rate 0.27; floor played 0.52 m/s).

## Fix
- Tint single owner: `window.__arenaAmbientBase` + `__setArenaAmbientBase`
  (buildArena). Mood/book write the authored base; arena-systems caps the
  base (0.35 in 2K), never the folded output; PERF and GFX folds recompute
  from the base, converge on one cap (0.45), and GFX skips its fold when PERF
  is at a folding tier (one fold owner). GFX `restoreAll` no longer touches
  ambient. Fold recompute is coalesced (16 ms) across mood+book+cap writes in
  one build. PERF re-applies its tier on every `buildArena` so the attached
  2K arena/crowd is tiered before first render, not up to 45 s later.
- Run speed/stride: `move2D` speed ramps smoothstep with runCharge
  1.35 -> 3.85 m/s through the jog band into the run band (run clip rate
  0.88 at top speed); RUN button ramps charge at 3/s instead of instant 1.0
  (max speed step 0.19 m/s per 60 Hz frame, was instant 1.08). Floor/apron
  unchanged (1.35, no sprint).
- ANIMFIX v1.7.3 (on self-audit v1.7.2 resume+hysteresis, main aa960e5): ground-speed smoothing `dt*10` -> `dt*24`; rate clamp
  floor 0.35 -> 0.22 (both 2K and non-2K proxy paths).
- Harness `tools/harness/arena_run_proof.cjs`: staged ONCE, then real keys
  only — the old proof harness reset fighter x/z/state/camera every frame in
  idle and pinned the opponent per frame (suspect for joint/root resets).
  `tools/harness/self_audit.cjs` gates per-frame samples: joint discontinuity,
  clip phase restart, blend jump, root jump, planted-foot slide, facing snap,
  arena tint step, run-clip presence.

Distance-matching table (rate = ground/native, skate = |clipSpeed-ground|):
walk 1.35 walk@0.906 skate 0.000; jog-mid 2.60 jog@0.915 skate 0.000;
run 3.85 run@0.881 skate 0.000; slow analog 0.40 walk@0.268 skate 0.000;
strafe 1.35 strafe@1.298 skate 0.000. (Before: run 2.43 jog@0.856, run clip
0 frames reachable.)

## Proof
PENDING — see proof.json / audit.json / video in this folder once the
capture completes. Baseline captures OOM-killed twice at menu arena cycling
(SwiftShader, shared VM); harness now pins NWC_2K + bannon_nwc show and boots
capture-paused (corefix-proven path).

## Still broken / named
- Crowd still pale at POTATO capture res (corefix2, unchanged here).
- Grapple proof remains corefix 902e0dd video; this lane is idle/walk/strafe/run.
- Realtime phone/Xbox FPS not measured here (SwiftShader only).
