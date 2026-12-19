# GATE3 2026-12-19 — gate-clear iteration: fixes landed, gate NOT empty on final code

Base: main ae09c0c (gate2). No thresholds loosened; no gate definition changed.
Self-tests: self_audit_gate --self-test PASS, model_cleanliness_gate
--self-test PASS, build_web --check UP TO DATE, verify_parity PARITY OK.

## Headline results (seed 20261219, full route)
- run2 (gate2 code): FAIL 12, warn 5 — pin missed, corner climb/perch cluster.
- run3: FAIL 1 (below-floor toe down entry), pin engaged, cleanliness PASS.
- run10: **PASS 0 fails, 0 warns** (NO_RENDER BLOCK_CROWD BLOCK_AUDIENCE
  BLOCK_TEXTURES HEAP_MB=512; engagement lockup/lift/throw/pinCover 37f).
- Later variance/retry routes on further fixes: run11 partial (runtime
  restart) FAIL 6 offline; run12 FAIL ~11; run13 FAIL 3; run14 FAIL ~11;
  run15 FAIL 3; run17 FAIL 2; run18 FAIL ~11 (1400-frame cap, no pin).
  Runs 5/6/16 OOM page-crash under multi-lane memory contention.
- HONEST STATE: gate emptied once (run10) but is NOT reproducibly empty;
  same-seed route variance (AI counters, both-down, stagger loops, retry
  grapples) exposes remaining clusters. No rendered proof claimed.

## Fixes in this landing
Harness (state-driven, real keys only): throw advances when opponent
down/falling + attacker free/upright sustained 3 capture frames (old fixed
wait outlasted the ~54-frame down window); pinWalk presses G at dist<=1.0
every 10f, opponent upright sustained 25f -> recover/retry instead of
corner chase; grapple BANNON down/pinned -> recover; pinWalk 240f ->
recover; grapple timeout without grapple -> recover.

Game (BANNON_ANIMFIX + grip wrapper in src):
- limbGuard lateral centreline correction (own-side target +-0.04, attack
  excluded), climb/midrope/perch included; deep-behind idle push to 0.50.
- Full axial/spine/limb corrections ramped on state entry, then depop
  continuity vs previous FINAL pose (capped corrections + depop reached
  equilibrium above caps: perch spine 70-137deg). Spine caps idle 25,
  walk/run 35, getup 45 (getup added); axial includes getup.
- Grip IK (outer writer in grab/grabbed): depop then axial/spine re-clamp
  after grip solve.
- Depop: dt capped 0.02 (sim row, not wall frame), dt floor 1/120
  (dt=0 substeps stored jumped poses uncapped), rate 520/fast 1000/
  attack2k 550, chainK 2.0.
- soleGround residual container lift after depop (toe guarantee; ankle IK
  cannot reach on near-straight leg at down entry, toe -0.104).
- containerCap 0.11/row in non-loco states; rootCap 0.10/row in
  down/pinnedDown/getup/stagger/stumble.

## Remaining fails (exact, latest runs)
- Post-deliver idle arm: hand-behind/elbow-behind/arm-cross-touch +
  cleanliness idle wrist past centreline 16-24f (run15/17/18) — arm
  unfolds slowly from deliver pose, guard+depop convergence > sustain.
- Grab/grabbed joint discontinuity elbow/wrist/shoulder 0.28-0.39m/row
  on long retry routes (run12/14/18) — a writer after grip/depop still
  moves arm bones (attire postPose watchdog / grabhold suspected, not
  proven).
- Foot-slide p90 1.606 (run15, threshold 1.60).
- Long-route exposure: stagger/recover loops and both-down pinWalk run
  to the 1400 capture-frame cap without pin (run12/13/18).

## Next
1. Trace post-grip arm writer (layer ledger around grab elbow jumps).
2. Post-deliver idle: faster arm unfold (clip blend) or guard solve that
   unfolds elbow, measured against sustain window.
3. Rendered full-route proof only after reproducible NO_RENDER PASS.
