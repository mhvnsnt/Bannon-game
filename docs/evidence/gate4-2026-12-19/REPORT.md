# GATE4 2026-12-19 — post-grip writer ledger, arm unfold, foot-slide

Base: main 07cd35e (gate3). No thresholds loosened; no gate definition
changed (planted per-state stats are diagnostic only). Self-tests:
self_audit_gate --self-test PASS, model_cleanliness_gate --self-test
PASS, build_web --check UP TO DATE, verify_parity PARITY OK.

## Layer ledger verdict (post-grip arm writer)

Ledger extended to wrist+elbow+shoulder, isolated per layer
(animfix-clip-guards / grip / sourceik / attire-postpose), sampled in
telemetry. At every discontinuity frame across runs 1-9:
**attire-postpose {} and sourceik {}** — exonerated by measurement.
Writers are the animfix clip layer and the grip layer itself
(solve/depop/axial/spine/limbGuard/footIK/sole stack). Grabbed wrist
0.352: animfix 0.261 + grip 0.212 same row. Getup grip delta exactly
0.200 all joints = sole residual lift cap teleport (now 0.05/row).

## Root causes + fixes (apply_gate4*.py, asserted anchors)

- Post-deliver arm unfold 20-24 rows: limbGuard correction was
  depop-capped twice (animfix depop + grip depop); comments claimed
  guard-after-depop, order was reverse. limbGuard+footIK now final
  writers in grip wrapper (axial re-clamp after limbGuard, sole
  residual last). Elbow pelvis-plane trigger + pole bias unfold.
- Foot-slide p90 tail: footIK lock was rotated off by depop/axial
  after it; lock is final leg writer now. Planted p90 run3 0.006.
  Attack support-foot lock (lower foot, no y-release) for aim-writer
  leg fold (strike-float 21f, toes 0.95m); stands down under action
  clip (lock fought clip legs, knee/toe 0.285-0.303).
- Continuity caps so final writers don't snap: guard combined
  correction ramped by consecutive-correction age, pole bias k<=0.25
  ramped, solve2 pole swing 0.12rad (was 0.3 x2 calls/row = elbow
  0.254-0.334 deliver->idle), ankle correction cap 0.10 (attack 0.05),
  axial/spine first-row ramp 0.18rad, container/root prev tracked
  through exempt states (hips entry snap), sole residual lift
  0.05/row, final depop in non-idle states only (idle final depop
  regressed unfold run5: cross 14f/hand-behind).
- Taunt added to limbGuard + spineCap states (cross/behind/twist
  sustained in taunt run6/9).

## Runs (seed 20261219, NO_RENDER BLOCK_CROWD/AUDIENCE/TEXTURES)
- run1 FAIL 10 (cleanliness PASS, unfold+slide gone; knee/elbow/twist)
- run2 FAIL 9 (hips down entry, elbow idle, twist)
- run3 FAIL 3 (elbow deliver->idle, strike-float)
- run4 FAIL 1 (knee attack lock pull-back)
- run5 FAIL 2 (final-depop unfold regression — reverted for idle)
- run6 FAIL 2 (toe below-floor attack, spine taunt)
- run7 FAIL 41 long route (grabbed discontinuity, pinCover/getup)
- run8 FAIL 2 (toe attack, elbow deliver->idle)
- run9 FAIL 20 (taunt cluster, idle pinWalk discontinuity)
- run10 FAIL 7, run11/12 interrupted by runtime restart (not counted)
- run13 FAIL 2, run14 FAIL 26 long, run15 FAIL 6 (depop clock-ref)
- run16 FAIL 3 (chain/rate tighten)
- run19 **PASS 0 fail / 2 warn** (row-stamp depop budget)
- run20 FAIL 50 long route (vault/dive/recover clusters, knee fold)
- run21 FAIL 6 (knee attack, knee hyperext walk, elbow idle)

HONEST STATE: gate emptied once on final code (run19) but is NOT
reproducibly empty across route variance. Short routes now fail only
on joint discontinuity 0.29-0.35 (knee attack hitstop-exit, elbow
idle pinWalk); long routes expose vault/dive/recover/state-restart/
loco-flicker clusters. No rendered proof claimed until reproducible
NO_RENDER PASS. Next: blend-weight pop at action-clip exit (knee),
idle elbow stack, long-route recover/vault container caps.
