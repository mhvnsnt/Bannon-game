# Apron / ring-entry animations — Dec 25 (Muse Fringe)

Owner: actual getting-onto-the-apron animations, entering-ring
animations, getting in from the ropes — pull WWE 2K26 code/files
and wire all variants. Previously zone_move played the walk clip
on every leg (glide).

## Exact held 2K26 clips wired (file-given names)
- step_thru: Reach - Step-Thru from Apron -> Ring, motion 4821,
  82899131D75F9A6F, 157f. Apron->ring; reversed ring->apron.
- slide_in: Ring-In: Sliding, motion 716, 4B79EA6B99C4CE23, 167f,
  root rises floor->mat, 2.87m travel.
- slide_out: Running Ring Out - Slide, motion 717,
  3C88827B0CC0104F, 102f, root drops mat->floor.
- corner_in: Reposition - Corner Out -> In, motion 167,
  1ED2159CC21BBD81, 210f 64-bone.
- rope_climb: Quick Rear Rope Climb, motion 154,
  ACD3D07531176494, 130f (mapped, top-rope climb).
- apron_climb: motion 710 candidate 4EC04FD5852FBE90, 228f,
  standing travel 0.98m (unnamed in bank, labelled motion/hash).
- apron_down: motion 168 candidate BA1901DEBFD9F088, 105f,
  jump down ending floor.
- roll_out: motion 692 candidate C0B492C17F5BCB7C, 226f,
  prone mat -> standing floor (mapped).
- reach_forearm 4820 / reach_head 4729 apron reach variants baked.

All clips were already in Bannon-game repo
assets/moves/2k26/clips-animit (blobless fetch verified); bank map
labels several not-in-hand, repo tree proves otherwise.

## Wiring
- recovery_physics ZONE_CLIPS maps every zone leg kind to its
  exact clip; zone_path styles: step (climb apron + step thru),
  slide (716/717), corner (167).
- match.gd zone_move plays the leg clip for its exact duration,
  position follows clip progress; walk only ringside/hole legs.
- Player RB context: running = slide, near corner = corner,
  else climb + step-thru.
- Bake foldy: source root Y steps ~1m/frame with hips
  compensating; rig root bone does not carry it, so root Y folds
  into hips (net pelvis continuous). Leg-end blend hips offset +
  chained zone-move blend preservation fix measured 1.07m/0.25m
  pelvis snaps.

## Proof (normal speed only)
- apron demo: ringside -> climb apron -> step thru -> ring ->
  step out -> apron down -> slide in -> slide out -> corner in.
  APRON GATE PASS, max pelvis speed 4.52 m/s.
- Recovery regression: RECOVERY GATE PASS, max pelvis 1.68 m/s
  (cage re-entry now climbs/steps with real clips).
- Video ~/workspace/bannon-apron-dec25-out/apron-entry.mp4 23s,
  tile eye-checked: ringside, apron step, in ring, bent through
  ropes out, down, slide-in prone, slide-out, corner, in ring.
  HUD/sticks/buttons, rainbow crowd present.

## Honest limits
- apron_climb/apron_down/roll_out are unnamed-bank candidates
  labelled by motion/hash, not file-given names; owner eye
  verdict owed on whether 710 reads as climb-onto-apron.
- rope_climb/reach variants baked+mapped, not in demo route.
- Owner play-test owed; movement not called fixed.
