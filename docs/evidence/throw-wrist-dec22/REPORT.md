# Bannon throw solver wrist snap — 2026-12-22

Base: main f8055c7 (combo contact + wrist discontinuity).
Task A only: throw solver wrist snap 87.6deg/frame f4545.
Edits uncommitted in this clone; only tools/godot-proof/main.gd
changed. Punch/Chokeslam/collar-elbow clips and rainbow crowd
untouched. Zero file deletions.

## Root cause

Not a sudden penetration: during the throw lift Viper's left
forearm axis sits almost coincident with Bannon's right thigh
capsule (pen-before 85-127mm of the 130mm radii sum, f4545
area). Solving fresh from the clip pose every frame, the
push-out exit side is ill-defined at near-coincidence and
flipped in one frame: wrist teleported 0.33m across the thigh,
87.6deg/frame (elbow 87.4). A second partial flip measured
59.2deg earlier in the same throw. Reproduced exactly in the
moves segment preset (segment f1241 = full-demo f4545).

## Fix: correction smoothing across frames (warm start)

- Every solver rotation is recorded per fighter/joint as a
  world-space correction quaternion (frame_corr).
- Next frame, 85% of last frame's correction is re-applied
  (parent joints first) before solving; the iterative pushes
  only top up the remainder. The limb stays on last frame's
  exit side and penetration is still cleared every frame —
  unlike the Dec22 budget caps / anticipatory margins, which
  starved separation (pen 47-124mm, reverted).
- When contact ends the retained correction decays 0.85^n,
  easing the limb back to the clip pose over ~20 frames.
- Fold guard: holding the forearm on one exit side while the
  clip rotates away folds the elbow (161.7deg measured at
  retain 0.8, gate 160, source max ~149). Past 146deg fold,
  forearm pushes rotate the shoulder instead — upper+fore arm
  move together, penetration clears, elbow angle unchanged.
- Retain swept 0.5-0.9 on the moves segment: 0.5 released
  with a 61.7deg wrist step; 0.7+guard put the wrist 0.136m
  from the torso axis (gate 0.14); 0.85+guard@146 was the
  balanced point (below).

Note: frame_collision max_pen_before is now post-warm-start.

## Gates (full demo 6290f 60Hz, gate JSONs beside this report)

- match PASS (was FAIL only on the 87.6deg discontinuity):
  max rotation 50.2deg/frame (Bannon elbow, reversal),
  stretch [0.9771, 1.0017], jump 0.601m entrance1,
  handcuff [0,0], wrist/elbow-torso min >= 0.14 gate clear
  (segment min 0.151m at the throw).
- movement PASS (speedMax 1.707/1.656 m/s, blendTravelMax
  0.415m, pelvisBoundMax 2.264, spin [0,0]).
- orbit PASS (yawRateMax 240deg/s, camSwing 3.39deg).
- collision PASS: self 11.8mm (baseline 12.1), body 6.5mm
  (baseline 21.4), handcuff [0,0], elbow fold 150.6deg
  segment / twist 48.5deg. No penetration explosion.
- controls PASS (stick 471 move / 31 run frames, cluster
  buttons + accepted actions strike/grapple/combo/throw/
  finisher/pin).
- contact: punch 0.1895, grapple 0.214, throw 0.0415,
  combo 0.2264 (all baseline-exact), finisher 0.1232
  (baseline 0.1235).

Throw segment wrist max is now in line with the rest of the
demo (segment max rotation 41.8deg is combo, baseline-exact);
the 87.6deg and 59.2deg flips are gone.

Proof throw-wrist-proof.mp4 (moves segment render, throw
portion, 30fps capture sped 2x to real time, 11.5s, 640x360)
+ throw-tile.png beside this report, eye-checked: Viper
lifts Bannon overhead and slams him, arms continuous through
the lift frames around the old f4545 flip, rainbow crowd,
stick/buttons/HUD on. Named defect from tile check: referee
sentinel clip falls/flips in ring in one frame (pre-existing,
also named in combo-wrist-dec22 report).
