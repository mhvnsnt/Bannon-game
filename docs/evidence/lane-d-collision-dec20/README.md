# Lane D — self/body collision, rig drift, orbit, mesh crush (2026-12-20)

Owner verdicts: no self-collision, arms twisted/folded/handcuff into
torso, bodies twisted/folded, rig/skeleton/joint drift starting;
orbiting spin around invisible opponent circle; holes/tears,
arms vice-grip crushed toward bodies, models not clean source.
Owner explicit yes Dec 20 00:54 run Bannon code in all three clones,
09:18 ordered this fix. Iron Knuckle Punch + Chokeslam good,
untouched (major-joint source motion unchanged; collision solver
only pushes penetrating limbs to touch). Collar-elbow motion 101.
Honest held state: GTA VI = saves/layout/schema only, UFC = none
held; standard used is 2K26/M-Endorphin source files held here.

## Per-segment audit (baseline demo telemetry, 1896f, capsule model)
Radii calibrated to source idle capsule-axis distances (ua-chest
0.148, ua-torso 0.166, fa-torso 0.236) so source contact touches.
Baseline collision_gate FAIL: self 58.0mm, body 170.5mm,
facing!=velocity run [18,30], orbit run [21,21], handcuff [0,0],
twist max 48.5deg, elbow flex max 148.7deg, stretch 0.978-1.002.
Per segment self/body mm: bell 0/0, free 1.7/133.6, reversal
20.4/137.3, punch 24.8/29.4, grapple 2.8/18.5, throw 41.5/144.3,
down 0/0, getup 0/144.8, pin 58.0/170.5, count 0/163.5,
win 0/162.2, rematch 0/0.
Drift causes named:
- No collision solver at all; blend entry overlaps bodies
  (reversal f104-106 forearm 137mm through torso; pin thigh
  176mm through chest; getup/throw body 144mm).
- Blend node pos/yaw lerp + blend_lift: pelvis travelled a yaw
  arc around the opponent (orbit), pose lift floated bodies.
- Locomotion: _face(opponent) while moving sideways + AI
  circling + demo strafe = orbiting spin, facing != velocity.
- Pin cover placement guessed: torso axes 0.045-0.15m apart.
- REF_T/TNORM rest directions verified SOURCE convention, not
  drift: true-rest FK destroys tie-up contact 0.437->0.747 and
  widens shoulders 0.306->0.395. Kept exact.
- Mesh: clips animate 23 majors (+fingers some); ~140 helper/
  muscle bones (H_Bicep/H_Delt/H_Elbow_tw/H_Pec/H_Knee...) have
  no held 2K26 drive values. Helper weight share 6.7% Bannon /
  9.7% Viper, max influence 4, weight sums clean, no non-uniform
  scale, welded open edges Bannon 1082 / Viper 0, non-manifold
  34/27 (source mesh, labelled). Arm cross-section vs bind
  (collision_gate --arm-volume): idle 0.983-1.041, tieup min
  0.911, punch min 0.970, throw min 0.813 (elbow LBS crush).
  Helper counter-rotation drive measured and REJECTED (worsened:
  tieup shoulder 0.911->0.831, throw elbow 0.834->0.792).
  Crush root = LBS + missing helper drive values, honest defect.

## Fixes
- main.gd capsule self/body collision every frame (limb/torso
  capsules, push-out normals, worst pair per limb per iteration,
  per-bone budget, collision only, no pose lift; mat floor
  push-out smooth; lying leg/arm-on-leg source pose exempt).
- Pelvis-anchored XZ blend: straight-line pelvis, turn on own
  axis, never orbit opponent; blend_lift retired to 0.
- match.gd facing==velocity locomotion (turn on own axis, speed
  scaled by alignment), face opponent only in stance; AI
  circling removed; demo strafe removed.
- Pin placement measured grid search: attacker dx-0.37 dz-0.30
  dy+0.22 total, thigh-chest 176mm -> 0, wrist contact 0.21.
- collision_gate.py permanent gate wired into match_gate.py:
  penetration/handcuff/twist/fold/stretch/facing/orbit every
  frame; --mesh integrity; --arm-volume crush; --self-test
  adversarial (planted penetration+orbit caught, clean passes).
- match_gate reversal-contact correction: 0.0896 was blend
  overlap artifact; source clip measures 0.322, threshold 0.35.

## Results
Pre-merge demo 1896f: collision gate PASS self 2.4mm body 8.9mm
(baseline 58.0/170.5), handcuff [0,0], facing-bad [0,0] (was
[18,30]), orbit-bad [5,5] (was [21,21], under 6-frame gate),
twist/flex/stretch source range, match gate PASS (toe -0.02,
contacts punch 0.191 grapple 0.216 throw 0.044 reversal 0.320).
Mesh gate PASS both fighters; arm-volume crush min 0.813 throw
elbow named defect above. Merged with lane C entrances/crowd (keep-both): demo 2204f
collision PASS self 2.4mm body 11.7mm, match gate PASS jump
0.636 toe -0.065 contacts punch 0.191 reversal 0.320 grapple
0.158 throw 0.044. Entrance floor push-out bug found+fixed in
merge (aisle y=-1.067 is not ring mat; f285 jump 0.80 -> PASS).
Proof video ~/workspace/bannon/bannon-lane-d-collision-proof.mp4
+ eye tile in this folder; AGENT_COMMS post carries hashes.
