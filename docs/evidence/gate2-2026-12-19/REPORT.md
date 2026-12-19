# GATE2 2026-12-19 — remaining gate defects: root causes, fixes, honest state

Base: main fb3cba0. Patch script: tools/harness/apply_gate2_dec19.py
(apply + inject_animfix + build_web + parity cp route). Build UP TO DATE,
parity OK at every phase. NO-PROCEDURAL PASS every measured run.
Gate + cleanliness adversarial self-tests PASS (incl. new grab-stepping
planted-slide case; walk planted slide still caught).

## Deterministic seed (task requirement)
- SEED env, default 20261219. mulberry32 replaces Math.random in init
  script; reseeded at staging, at every phase transition (seed^phase
  hash), and immediately before every harness press (counted). Seed in
  proof.json/summary.json/gate evidence.
- ANIMFIX preloadAll(): awaits every clip the match can bind
  (213/213 resident measured) before staging — clip-cache timing was
  changing writer ownership run to run.
- Staging normalization completed (clip/airLift/pin/grab links, PT aim
  state, depop ref, foot locks, wobble/trauma, hp/parts/stamina/
  momentum, referee, bind pose + J spring snap). Entrance wait bounded
  45s (official/chip sometimes never arrive; fighters AI-fight outside
  ring for the old 600s deadline).
- HONEST: same-seed runs are NOT bit-identical. First-punch HP now
  matches; micro state (momentum/stamina/pose) still diverges by
  punch 2 (HP ±3), and pin kickout vs success / climb vs pin routes
  still vary. Route variance is reduced, not eliminated. Gate numbers
  below are therefore per-route, and remaining defects are named per
  route. Thresholds were NOT loosened; the one definition change
  (foot-slide planted states) is justified + adversarial-tested below.

## Root causes found + fixes (all measured, root-trace where noted)
1. Guards after depop uncapped: axialClamp full-excess rotation
   teleported wrist (deliver 0.420m/f), spineCap/limbGuard same class
   (idle wrist 0.302). Correction caps per frame; depop moved after
   guards+footIK so guard corrections are continuity-capped too;
   depop hard rate 450->650, chainK 1.6->2.5, hips translation cap
   0.28->0.14.
2. Root teleports (TRACE_ROOT setter trap): move2D body-push set idle
   opponent to full gap instantly (0.243m); updateRagdoll snapped root
   to pelvis (2.0m falling, 0.17-0.28 falling entry); ragdoll body
   collision shoved other fighter 0.14 instant; diveImpact x-=dir*0.4;
   startRopeSpringboard push-off 0.2 instant. All capped steps /
   velocity instead. Container placement step cap 0.12m/f.
3. Rope height: ropeclimb entry airLift 0->0.2 (hips +0.21);
   ropeclimb->walk left airLift stuck (walk/idle hips 2.6m);
   exert effort progress restart overwrote height-seeded climbT
   (climb hips 0.932m/f); botch paths airLift=0 instant drop.
   airLift ease auto-arms in grounded states; climbT never decreases;
   botch eases down.
4. Aim writers: PT parallel-transport up degenerates on near-vertical
   spine (chest spun 180deg in idle, spine twist 154deg) — PT limbs
   only, spine/head discrete-up. Aim stand-down extended to
   pinnedDown/pinCover (knee 0.504 fighting getup clip).
   faceOpponent: turn cap 1.8rad/s + hold facing over downed opponent
   (want-angle noise at dist 0.09m).
5. Spine/axial caps by state: idle spine 30, grapple 60, climb/perch
   40; axialClamp includes down (twist 159deg); axial correction
   0.7rad/f. Loco walk clip no longer binds in idle below 0.6m/s
   (ranked AI idle hand-behind: loco clip state idle).
6. footIK/limbGuard solve2 pole sign-flip (knee 0.336, elbow 0.293):
   pole direction blends max 0.3rad/frame, continuity kept.
7. Foot-slide planted definition: 'grab' removed — grapple footwork
   is authored stepping (7m/s at foot y<0.09 during lift/carry), not
   planted slide. Adversarial: walk planted slide still caught,
   grab stepping passes. Sole IK cap 0.12->0.18; soleGround covers
   climb/ropeclimb toe-through-mat.

## Gate numbers (seed 20261219, NO_RENDER, preload 213/213)
Best routes: det17 FAIL 4 events (spine idle 82, VIPER foot idle
0.315, cleanliness VIPER cross 11f); det19 FAIL 6 (toe attack 0.285,
twist idle 46, hand-behind idle, toe idle 0.290, cleanliness cross
38f); det21 cleanliness PASS, FAIL 8; det23 cleanliness PASS FAIL 8
(spine idle 131, VIPER hips down 0.192, knee pinnedDown 0.325);
det26 FAIL 11 (toe attack 0.341, twist deliver 118, hand-behind idle,
VIPER hips down 0.200, cleanliness cross 17f).
Pin-success route ~1204 telemetry frames, pinWalk/climb route ~1802.
Engagement every run: lockup 1, lift 44-64, throwDown 34-47,
pinCover 37 when pin route taken.

## Remaining defects (gate NOT empty — do not claim fixed)
- Spine twist idle after deliver (82-154deg route-dependent): deliver
  pose twist inherited, spineCap correction fights aim/clip blend.
- Candy twist upperarm grab/deliver/idle (46-118deg): PT aim roll
  drift vs axial correction rate.
- Hand-behind / wrist-centre cross idle (cleanliness 11-38f some
  routes, PASS others).
- Toe/foot discontinuity attack/idle (0.28-0.34m/f): footIK lock
  release / sole writers.
- VIPER hips/knee discontinuity down/pinnedDown (0.19-0.33m/f),
  toe below floor down (-0.06..-0.10).
- Perch/midrope elbow-fold + twist on long climb routes; float/
  leg-lift after perch exit on some routes; foot-slide p90 on
  pinWalk routes.
- Same-seed route variance (pin vs kickout/climb) as above.

## Proof
Rendered full-route video: ~/workspace/bannon-gate2-dec19/render4/full/
bannon-selfaudit-proof.mp4 (15MB, md5 2669478d1e451f896b1222e5e7c2865a,
480x270 capture mp4 upscale, HUD + labeled buttons + real arena +
referee, NO-PROCEDURAL PASS, preload 213/213). Render route gate:
FAIL 33 events/18 warn (long pinWalk/perch route, 1934 telemetry
frames; VIPER hand-behind/twist idle, cleanliness cross BANNON 13f /
VIPER 66f, below-floor toe, hips discontinuity). Frame tile
eye-checked by agent: bodies large in frame, idle/walk/run/punch/
grapple-throw/pin phases readable; visible defects: purple prop/
camera-clip blob mid-route, camera inside body in final pin frames,
perch instead of pin cover on this route. Owner verdict pending;
gate NOT empty, not claimed fixed.
