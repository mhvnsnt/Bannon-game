# Native grapple pairs + physics variance — referee-clean lane A (2026-12-18)

Base: d9ed3de. Branch: muse/refclean-native. Route disclosed: headless
tools/harness/native_grapple_proof.cjs, BLOCK_HEAVY + NO_RENDER telemetry,
virtual capture clock, controlled POWERBOMB grapple (scripted startGrab +
execGrappleMove after disclosed staging repair of entrance NaN state).
Sparse/partial clone lacks assets/vendor etc.; missing static files served
read-only from a sibling tree (disclosed in harness header). No proof video
claimed — telemetry only, no eye-checked frames this lane.

## What changed
- ANIMFIX v1.8.0: native grapple pairs ON by default for rig2k bodies
  (window.ANIMFIX_NATIVE=false opts out). Grapple clips preload from
  k26-baked-manifest + GRAPPLE_POSITIONS bindings (62 names, 24 unique
  hashes) so the first grapple does not fall back.
- ROOT CAUSE the native route never played: 82/150 baked grapple clips have
  NO raw decoded file in assets/moves/2k26/clips-animit/ (every POWERBOMB
  pair half 404s). load() now falls back to rebuilding native tracks from
  the baked studio clip (same source motion, absolute J_ eulers + offsets,
  conv() inverse), so the pair plays on the 2K skeleton directly.
- Engine: procedural aim retarget stands down in grab/grabbed/deliver when
  the native pair owns the body (attacker AND receiver; _afxNatOwnAt stamp,
  aim counters _aimGrappleFrames/_aimSkippedFrames). No stamp (clip not
  cached) = aim still runs, body never writer-less.
- ANIMFIX apply() container Y now includes __carryY (receiver lift height);
  dropping it sank native-pair hips to 0.18m (measured). Native fade
  0.08 -> 0.12 (0.41 weight/frame blend pop at 30fps).
- Physics variance: grappleDeliver zeroed craneTwist before _releaseSlam
  read it, so lateral-aim twist impulse could never fire. Twist now carried
  in _slam.twist (clamped +-1.5), release reads it.
- Ring gate (owner 2026-12-18 10:40): procedural ring never silently
  substitutes. Parse/placement failure hides ringProcGroup, sets
  window.__RING_GATE and console.errors (fail loud). switchArena/freecamExit
  no longer re-show the procedural ring.
- public/index.html synced to BANNON_v150.html (it was already drifted at
  base d9ed3de; parity was red on it before this lane).

## Ownership measured (POWERBOMB, grapple frames)
Before (native opt-in off, shipped default):
- fresh-straight: 100 grapple frames, attacker/receiver clip kind
  tie_up 26 / none 74; drivenAvg 13.2 / 5.3 bones.
- gassed-angled: 100 frames, tie_up 26 / none 74; drivenAvg 9.3 / 5.3.
After (native default on, preloaded; final code incl. carryY + fade fixes):
- fresh-straight: 96 grapple frames, native 75 / none 15 / idle 6 both
  bodies; aim skipped 126/180 substeps attacker, 124/165 receiver;
  drivenAvg 46.7 bones.
- gassed-angled: 90 frames, native 43 / tie_up 20 / none 27;
  aim skipped 87/180 both; drivenAvg 32.2.
Native clip names both halves: K26_50079_ATK_9E3A0591/9E557491/9E557391 and
K26_50079_VIC_3ED7D199/3EBCC299/3EBCBF99 (lift/carry/deliver).

## Two-delivery physics variance (same POWERBOMB)
Fresh (stamina 100, entry 0deg, lateral 0) vs gassed (stamina 18,
entry 35deg, lateral 0.85):
- Before: landing delta 0.42m (fwd -0.415, lat +0.064), down +6 frames,
  receiver facing delta -35.4deg.
- After (final code): landing delta 0.747m (fwd -0.744, lat +0.069),
  receiver facing delta -36.6deg; gassed delivery did not reach down inside
  the window (downAt null) — named defect, timing variance not cleanly
  measured after.
Variance is real (stamina speedF + entry angle + restored twist), not canned.

## Limb audit (owner 10:40/10:42: arms behind/X, legs float)
Wrist-behind (>0.15m behind hips) / wrist-cross (past midline) / both-feet
float counts from telemetry, attacker+receiver:
- Before fresh: behind 37+99, cross 70+153, float 0. Gassed: behind 48+9,
  cross 85+47, float 1.
- After fresh (final code): behind 76+193, cross 114+243, float 26+0.
  Gassed: behind 8+56, cross 79+102, float 43+2. Receiver hips still dip
  to 0.27m at lift start (carryY 3m/s ramp lag) and attacker hips sit
  0.56-0.61m in carry/deliver (baked ty crouch) — named defects;
grapple source poses also legitimately cross/behind during lift/carry, so
this audit is a regression meter, not a pass/fail on source poses.
L/R bind audit: BANNON/VIPER GLBs both 44 _L + 44 _R bones, shoulder/elbow/
leg bind translations mirror-symmetric — no swapped-side bind found; the
X/behind look is pose-writer/aim layering, which native ownership + aim
stand-down removes in grapple. Universal: rig2k-gated, no BANNON/VIPER-only
code; any roster body on the 175-joint skeleton gets the same route.

## Gate
NOT PASS either side. Before: 9 / 12 grouped fails (below-floor toes,
head discontinuity 0.34m/f, receiver root jump 0.43m/f at stage change).
After (final code): 29 / 22 grouped fails, blend-weight pops gone;
remaining hips discontinuity 0.39-0.42m/f at native lift start,
below-floor foot/wrist, root jump 0.38-0.51m/f at stage change. Defects named, not hidden: native-start hips pop,
stage-change root jump (pre-existing), toe/foot below floor, gassed
delivery not reaching down in window, staging flakiness under load
(entrance NaN/corrupt-joint centre reset) blocking repeat runs.
build_web --check green, verify_parity green (incl. public/index.html).

## FPS
Aim stand-down removes the procedural aim pass on both bodies for most
grapple substeps (127+124 of ~345 measured); preload is staggered 40ms.
Realtime FPS not measured this lane (headless NO_RENDER, host load 15-18
from parallel lanes) — not claimed.
