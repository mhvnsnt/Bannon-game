# Bannon throw wrist snap + referee sentinel fall — 2026-12-22

Base main f8055c7. Zero deletions. Rainbow crowd exact;
punch/chokeslam/collar-elbow untouched.

## Throw wrist snap FIXED
Warm-start correction smoothing (85% retained world-space solver
correction re-applied parent-first, fold guard past 146deg).
87.6deg/frame flip at f4545 gone; match max rotation 50.2deg.
Detail: docs/evidence/throw-wrist-dec22/REPORT.md.

## Referee sentinel fall FIXED
Root cause: ambient referee rotated blindly through all 106
referee sentinel clips incl. kneel/ref-bump/prone/get-up.
Fix: ring-safe ambient subset measured from pack data — hips-y
drop >= -0.35, hips range <= 0.40, root rotation <= 30deg from
first key = 29/106. All 106 stay packed/registered (943/943);
fall/kneel reserved for source context, pin/count exact
motion-153 override untouched. Baked ring_safe flag in
prep_sentinel_clips.py; runtime classifier for older packs.
Sentinel gate now asserts referee upright outside pin/count
(hips>=0.55, head-hips>=0.15, spine-up>=0.40; legitimate deep
bend measured head-hips 0.214/spine 0.502, prone is negative).

## Gates (full demo 6290f 60Hz)
match PASS, movement PASS, orbit PASS, collision PASS
(self 11.8mm body 6.5mm cuff [0,0]), controls PASS,
sentinel PASS 943/943, referee_ring_safe=29,
referee upright hips_y_min 0.887 head-hips 0.214 spine 0.502.

Proof throw-ref-proof.mp4 + throw-ref-tile.png eye-checked:
referee upright standing in all tile frames, fighters clean,
rainbow crowd, stick/buttons/HUD on. Render was segment
(moves preset) and hit render timeout after capture; proof is
first 20s at real time, named as segment proof.
