# GATE5 2026-12-19 — blend-weight pop, idle elbow, long-route caps

Base: main 1538467 (gate4). No thresholds loosened; no gate definition
changed. Self-tests: self_audit_gate --self-test PASS, build_web --check
UP TO DATE (146,228 lines).

## Root causes + fixes (apply_gate5_dec19.py, asserted anchors, brick only)

- Blend-weight pop at action exit (knee 0.29-0.35 state=attack):
  hitstop freezes sim while wall clock runs; exit row carried dt up to
  0.044 (3x row) into advance(): cur weight +0.37 and lock phase jumped
  together while every local rotation stayed in depop budget. step()
  now row-budgets dt (avg*1.35, cap 0.02) exactly as depop budgets its
  copy. Depop hips refP was updated per call (3 calls/row in attack =
  0.42 legal hips travel/row, same class gate4i fixed for quaternions);
  refP is now prev-row final, row-stamped.
- Idle elbow pinWalk (VIPER 0.292): limbGuard age incremented 2x/row
  (animfix+grip runs) and never reset on the no-trigger return, so a
  stale maxed age started the next trigger at full cap/pole-k. Age now
  once per row, reset on no-trigger. solve2 poleBias no longer stored
  into _pole (storing bypassed the 0.12rad swing cap next call/row).
- Long-route recover/vault: containerCap exempted attack and the
  air-exit row into idle (whole vault/dive exit step landed one row);
  attack now capped 0.11/row, air-exit row capped. rootCap exempted
  falling/dive/vault (recover route root teleport 3.03m one row, hips
  1.05m); now capped 0.12/row (7.2m/s, throw travel preserved).
- State-restart/loco-flicker: want-null flicker retired cur instantly,
  re-want after w<0.02 recreated phase 0; 3-row want-null grace before
  retire (sustained null vault/dive still retires). Idle<->loco
  boundary had no hysteresis; loco cur now holds until speed clearly
  under walkMin*0.6.

## Runs (seed 20261219, NO_RENDER BLOCK_CROWD/AUDIENCE/TEXTURES)
- baseline run1 (pre-fix, long route): FAIL 98 (vault/dive hips,
  recover root teleport 3.03m, knee idle throw 0.381)
- run4 PASS 0 fail / 4 warn (pinCover 37)
- run5 PASS 0 fail / 0 warn (pinCover 37)
- run6 PASS 0 fail / 2 warn (2 grapple presses, pinCover 62)
Reproducible PASS x3 across route variance. Rendered proof below.

## Gate5b-h follow-up clusters (route variance)
- Rendered route FAIL 6 hips down 0.191: container+local+sole stack.
  5b lying caps; 5c grip-wrapper containerCap truly final, sole lying
  lift cap, footIK ankle cap 0.07; 5d container entry-row cap 8 rows
  (hips idle pinWalk 0.511), pinCover SOLE_IK; 5e guard cap/pole-k
  down (elbow idle 0.321), sole residual up; 5f elbow-fold trigger +
  min-reach unfold (fold 9deg sustained); 5g guard target step cap
  0.16 (wrist idle 0.312); 5h sole lying lift/residual up, container
  down cap 0.10 (toe down -0.157 sustained).
- Runs after 5b: run7 PASS 0/0, run8 FAIL 7 (knee walk 0.291, hips
  down 0.186), run9 PASS 0/0, run10 FAIL 29 long (hips idle 0.511),
  run13 FAIL 3 (elbow idle 0.321, toe pinCover/getup), run16 FAIL 2
  elbow-fold, run19 FAIL 1 wrist idle, run22 FAIL 4 toe down.
  Each fail cluster fixed in 5c-5h above. Final-code runs 25-29
  PAGE-CRASH/OOM under VM load 9-37 (other crews), not counted.
HONEST STATE: PASS x3 reproduced on gate5 base code (runs4-6);
final 5h code not yet reproducibly empty — route variance keeps
exposing single-cluster fails, each fixed, VM contention blocks
clean reruns. Rendered proof (gate5 base) eye-checked: real
arena/ring/referee/HUD, idle/walk/strafe/run/punch/grapple/throw/pin
readable, no handcuff/X visible; defects mat dark/blotchy, crowd
pale blocks, referee large in pin frames; rendered gate FAIL 6 hips
down (fixed 5b-5h, rerun owed). Movement NOT called fixed.
Next: quiet-VM NO_RENDER x3 on 5h code, then rendered proof.
