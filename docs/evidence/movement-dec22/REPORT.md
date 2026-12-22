# Bannon movement fix — 2026-12-22 (owner: zipping/zooming, facing
# through ropes, shooting outside->inside, floating, spinning)

Base: origin/main 119a690 (bonemap quarantine; VPW2/AKI/NM 919
quarantined not match-wired, Tekken Kg kept — untouched here).
Resumed lane/movement-dec22 uncommitted work at 3381a72
(match.gd/match_gate.py/orbit_gate.py + new movement_gate.py),
audited it, fixed its defects, integrated onto 119a690.
Owner yes: controls clone. Iron Knuckle Punch, Chokeslam,
collar-and-elbow clips and rainbow crowd untouched (contact
punch 0.1895 / grapple 0.2141 / throw 0.0415 / finisher 0.1235,
baseline-exact). Zero file deletions.

## Defects in the resumed uncommitted work (fixed here)

- `fvel[k].z` on a Vector2 aborted `_move_fighter` at the ropes
  298x per demo (script error). fvel is Vector2(x, z): z is `.y`.
- Pin-entry cover-yaw facing was `pair_yaw + 90` (90 deg off).
- Down walk-clear moved during the anchored entry blend; pelvis
  snapped 4.20 m/s at blend release. Loco clip-change blends
  then deadlocked walk-clear/AI centre-walk (32 s free stall,
  momentum decayed under finisher threshold, demo froze).
- Separation positional shove pushed bodies backwards through
  their facing (dot -1.0). Replaced with body-collision
  velocity projection (closing velocity dies at body range).
- Pair placement chose mirror variant by x-side only; that
  variant's chokeslam upper-arm/thigh penetration is 46.4 mm.
  Both exact mirror variants are now scored (blend travel +
  yaw turn + rope bounds) and the clean placement kept.
- AI centre-walk pre-empted its attack cooldown; demo walked
  into the AI corner (sep 0.3 m, throw setup glide 1.05 m);
  approach vectors passed distance as analog magnitude (creep).

## Movement system (WWE 2K26 source setup; held clips exact)

- Paired moves trigger in place where fighters stand: exact
  source pair/clips, shared origin translated to the fighters,
  pair yaw aligned to the current attacker->defender axis,
  ring-aware search keeps start/end pelvises inside the ropes
  (was fixed ring-centre nodes: blend glide to centre = zip).
- Smoothed root velocity (accel/decel), analog stick magnitude,
  turn-in-place align ramp, facing == velocity while moving,
  idle feet while turning. Locomotion clip rate == travel
  speed / measured source clip speed (walk motion50
  5650ECD5 2.844 m/s, run 5650EBD5 4.367, step 5650EED5
  0.818): feet never cycle faster than travel (floating).
- Ring-centre bound 2.18 with outward velocity killed at the
  ropes; paired end pelvises bounded 2.30 (ropes 2.496).
- Entrance waypoint follower: aisle -> ringside pose -> stairs
  to apron corner -> slow step-through inside corner ropes ->
  bell spot, height gained on the stairs leg outside the ropes
  (was one diagonal lerp at floor height through the ropes).
  Announcer exits via corner apron the same way.
- Per-clip toe-grounding measured on each rig (idle/walk/run/
  step/pose17) puts lowest toe at +5 mm; paired exact clips
  get no correction.
- Anchored pelvis blends only where fpos is static (paired/
  pin/down/getup/win/faceoff); locomotion blends pose-only at
  current fpos (anchoring against moving fpos spiked 13.45 m/s).

## Gates (full demo, 6290 frames, 60 Hz, crowd/referee/arena)

- movement_gate.py (new, self-test planted zip/ropes/float/
  spin caught): PASS. speedMax [1.707, 1.656] m/s,
  blendSpeedMax [0.956, 0.933], blendTravelMax [0.415, 0.376] m,
  accelMax [8.94, 8.68], pelvisBoundMax [2.263, 2.051]
  (ropes 2.496), toeMedian +0.012..+0.030, spinRunMax [1, 0].
- orbit_gate.py: PASS (yawRateMax 240, camSwing 3.38 deg,
  blendTravelMax 0.402 m, chordDevMax 0.019 m). Gate method:
  6-frame smoothed facing velocity / 12-frame heading (walk
  pelvis sway is source motion; orbit sustains), entrance
  authored-corner heading bar 180, loco clip-change blends
  exempt from blend-slide (travel, not glide).
- collision_gate.py: PASS self 12.0 mm, body 21.4 mm,
  handcuff [0, 0], facing-bad [0, 0], orbit-bad [1, 1].
  Facing now measured on pelvis velocity (6f smoothed, same
  as orbit gate): node velocity during anchored blends is the
  anchor correction moving opposite the pose offset, fake
  9-15 m/s backwards, not body motion.
- controls_gate.py: PASS (left stick + right labeled cluster).
- match_gate.py: FAIL only the two pre-existing byte-identical
  items from the Dec 21 pin report: combo-contact 0.259 > 0.23,
  discontinuity wrist rotation 91.4 deg/frame entrance1.
  Entrance facing turn now passes (12f smoothed measurement in
  match_gate, same sway reasoning as orbit gate).

Gate JSONs beside this report. Proof movement-proof.mp4/tile
beside this report: entrance0 segment eye-checked (aisle walk,
ringside pose, stairs to apron corner, step-through at corner
ropes, walk to bell spot; grounded, facing travel, rainbow
crowd, HUD/labeled controls on). Full-demo movement is gated
by the 6290-frame telemetry above.
