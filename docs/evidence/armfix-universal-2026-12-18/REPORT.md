# Bannon arm/twist/ghost universal fix (owner verdict 2026-12-18 22:07, correction 22:08)

Owner verdict on convergence wave1 video: hands handcuffed behind backs,
candy-wrapper twist, legs random, ghost reactions, puppets; walking clean,
arms must be as clean as legs. Correction 22:08: do NOT delete
chimera/Lyra/GTA layers; correct/fix/add stacked ON TOP of the correct
2K26 base. Nothing was removed in this change; every layer below was
corrected or added, none deleted.

## Root causes (audits A/B/C, reproduced)
1. Handcuff: bind/rest translation mismatch. The referee-clean reskin kept
   referee rotations but re-authored elbow/wrist local translations to an
   arms-down bind (43-59deg off bone +X vs referee (0.282,0,0)/(0.281,0,0)).
   Absolute 2K26 clip rotations folded both wrists behind the pelvis.
   Leg offsets stayed near +X, hence walking clean / arms cuffed.
   Fix lane commit 2af8fc9 (RIG_2K_TNORM universal at bind, ANIMFIX
   uncuff net grapple-excluded, reskin tool template direction, FK/weight
   audit tools) had never landed; landed whole here.
2. Candy twist: twist-helper axis = child translation direction, bent
   43-59deg pre-TNORM, wringing helpers about the wrong axis; TNORM
   restores +X. Clips carry zero H_ tracks, so H_Bicep/H_Delt/H_Pec
   helper/RBF bones are not pose-driven (retail pose-drives them) —
   named next wave below, not guessed.
3. Ghost reactions: REACT_STATES bound hurt/stumble clips on state alone;
   Math.random stumble triggers had real causes (whiff haymaker, whiff
   over-reach, leg-hit trip) but stamped no cause.
4. Puppets: GRIPIK armed before the clip layers (script order), solving
   grapple hands on the pre-clip pose that the clip then overwrote;
   poll timing could flip nesting.
5. Gate blindness: chest-plane thresholds looser than the in-game guard,
   8%-of-frames allowances, no twist/cross-single/causality checks,
   missing telemetry skipped, verdict not hash-bound to footage
   (wave1 shipped reused footage with an old PASS).

## Per-layer corrected/added (nothing removed)
- 2K26 base + RIG_2K_TNORM (2af8fc9 whole): universal rig2k, genuine 2K
  no-op guard, calculateInverses; flag RIG_2K_TNORM=false reverts.
- ANIMFIX v1.8.3: ghost-reaction gate (hurt/flinch/stumble/stagger/stun
  binds need contact evidence: engine cause stamp, hp drop, opponent
  strike/grapple in range, grapple contact, damage timestamp, rope
  rebound, own whiff exit; no cause = idle want + RST.ghostBlocked +
  f._ghostBlocked stamp; ANIMFIX_GHOST_GATE=false disables); loco
  band-change/flicker counters on top of existing hysteresis+dwell;
  layer-stack wrist before/after stamps; wrapper flag copy.
- GRIPIK: deterministic writer order — arms only after ANIMFIX
  (base -> stateclip -> K26 clip -> ANIMFIX clip+guards -> GRIPIK ->
  SOURCE_IK + grip re-solve -> ATTIRE twist postPose last); grip layer
  before/after stamps. SOURCE_IK arms after GRIPIK.
- Engine random stumbles: randomness kept as variation, each site stamps
  its named cause (whiff-haymaker / whiff-overreach / leg-hit-trip).
- Twist driver: measured distribution telemetry per helper
  (f._twistAngles), axis correct via TNORM.
- Gate v2 (tools/harness/self_audit_gate.cjs): pelvis-plane hand-behind
  with NO % allowance (sustained-run seconds), single-wrist cross +
  forearm proximity, clasped-low, elbow/knee limits, spine twist,
  leg-random-lift, twist/candy from joint quats + helper distribution +
  ring area, ghost-reaction causality, uncaused attack, loco band
  flicker, layer-stack naming the introducing layer, fail-closed missing
  joints/quats. Adversarial self-test 31/31 PASS (old gate PASSes the
  synthetic handcuff; v2 FAILs it).
- Capture (selfaudit_proof.cjs): 60Hz telemetry with jointQuats, cause
  ledger, layer deltas, twist helpers, loco counters; model-cleanliness
  gate wired in (telemetry + bound GLBs); telemetry retained, gate.json
  hash-bound to telemetry + mp4 (reused footage cannot carry a PASS).

## Numbers before/after
FK handcuff frames (arm_fk_audit.py, reproduced this lane, both bodies):
idle 272/281 -> 0, walk 5/60 -> 0, jog 35/59 -> 0, run 19/38 -> 0,
strafe 11/32 -> 0, stance 45/138 -> 0. Idle wristFwd median -0.10 -> +0.11.
Gate adversarial: 18/18 (2af8fc9) -> 31/31 (v2), incl. handcuff pair,
single behind, clasped, candy twist 120deg, ghost, caused-pass,
layer-introduced-behind, missing-telemetry fail-closed, loco flicker.
Video proof: PARTIAL only - see CAPTURE_ATTEMPTS.md in this folder.
Full-route capture OOM/starved x13 under VM crew contention; partial
idle-guard mp4 chunks+manifest here, defects named on its title card.
Full walk/strike/grapple/pin video + gate verdict on capture OWED on
uncontended re-run. Not claimed fixed on video yet.

## Remaining, ranked
1. Helper/RBF pose drive (H_Bicep/H_Delt/H_Pec) measured vs referee —
   additive next wave; clips carry zero H_ tracks today.
2. Endorphin source-exact registry lane 6a8ecec still unlanded (not in
   this change; separate lane, do not duplicate).
3. Referee stick proxy / crowd mannequins in proof footage (named in
   wave1 defects card; not arm/twist/ghost scope).
