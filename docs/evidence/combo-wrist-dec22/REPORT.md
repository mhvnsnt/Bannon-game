# Bannon combo-contact + wrist discontinuity — 2026-12-22

Base: origin/main 2c30cac (movement fix). Owner yes: controls
clone. Punch/Chokeslam/collar-elbow clips and rainbow crowd
untouched. Zero file deletions.

## Combo contact FIXED 0.259 -> 0.2264 (bar 0.23)

Bionic Elbow 2 exact pair (motion 50769) on Bannon/Viper rigs
measured wrist->head 0.274 / wrist->wrist 0.259, no joint
contact at authored placement (elbow->head 0.311, gate was
not measuring the wrong limb). Fix is 2K26-style targeting:
defender node closes 0.07 m along the pair axis in
_place_pair_sgn for combo_a only; clips/poses exact.
Combo body penetration 0, collision gate PASS.

## Entrance wrist discontinuity FIXED 91.4 deg/frame

Root cause was NOT solver or blend capture (both tried,
byte-identical): entrance step clip (35f) is non-loopable
(wrap wrist 41deg / knee 85deg local) played looped through
the corner ropes; Viper wrist teleported 0.28 m at wrap f902.
Fix: 9-frame loop-wrap crossfade in _sample_pose tail->head
(all looped clips). Also loco clip changes always recapture
from last_pose. Entrance discontinuity gone from gate.

## Closer bodies + nameplate not blocking

Ring camera dist 5.0 -> 4.6 (down 4.8 -> 4.4, far 5.4 -> 5.0);
combo body-height frac median 0.449 -> 0.486, screen-out 0.
Entrance camera closer was tried and reverted (330 framing
points outside). Nameplate 430x78 at (24,392) over the stick
-> 300x62 at (176,452), clear of stick (x50-158) and button
cluster (x>=668), name 30pt / sub 13pt.

## Gates (full demo 6290f 60Hz)

- movement PASS, orbit PASS, collision PASS (self 12.1mm,
  body 21.4mm, handcuff [0,0]), controls PASS.
- match FAIL only one item, pre-existing and previously
  hidden under the entrance max: discontinuity Viper
  J_Wrist_L 87.6 deg/frame throw f4545 (collision solver
  clearing penetration in one frame). Tried: budget caps
  0.30/0.54/0.66-shared (wrist unchanged or body pen
  47-84mm), anticipatory margin 8/15mm (wrist 48-72deg but
  body pen 61-124mm). All reverted; shared limb-chain
  budget kept. Named, not hidden.
- contact: punch 0.1895, grapple 0.2141, throw 0.0415,
  combo 0.2264, finisher 0.1235 (baseline-exact except combo).

Proof combo-wrist-proof.mp4 (entrance + moves segments,
30fps capture sped 2x to real time, 25.4s) + tiles beside
this report, eye-checked: combo contact visible, bodies
closer, stick/buttons/HUD on, rainbow crowd, nameplate
small and clear of stick. Named defects from tile check:
referee sentinel clip falls/flips in ring in some frames
(pre-existing), announcer large at right edge in one frame,
entrance bodies still small (entrance camera unchanged).
