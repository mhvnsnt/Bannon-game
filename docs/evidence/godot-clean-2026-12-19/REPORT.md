# Godot clean proof + cleanliness gate (2026-12-19/20)

Owner Dec 19 22:42 CST, on the Godot route proof: "looking real clean.
Keep that clean every animation/movement, nothing break/deform unless
2K26 clean way, fighting stay clean, every model, all games, broken
models worst especially Bannon."

## What was built

- `tools/godot-proof/` scene upgraded from bind-pose turntable to real
  animation: BANNON + VIPER 175-joint `*_2k26rig.glb` (176 bones in
  Godot), real 2K26 arena GLB `arena2k26_lod.glb` (scale 0.32, grey
  override — shell textures still missing, named below), ring GLB
  `bannon_ring.glb`, HUD names/life bars, caption per segment.
- WebP transcode route for every GLB entering Godot
  (`transcode_glb_webp.py`): fighters 1+3 webp images -> PNG; arena and
  ring carry no webp images today (0 transcoded, same route).
- Source clips: `prep_clips.py` bakes decoded WWE 2K26 clips
  (clips-animit) to compact JSON; scene samples them with the game's
  ANIMFIX convention q (x,-y,-z,w), t cm offset (x,-y,-z)/100 on TNORM
  rest positions, root travel stripped (engine owns position).
  Route: idle FE499E69 -> walk 9DCFBEA9 (97-157) -> strafe AB0BA9D7
  (116-148) -> jog 5650ECD5 -> run 5650EBD5 -> idle settle.
- Proof: `bannon-godot-clean-proof.mp4` 960x540, 361 frames, 30 fps
  fixed-step `--write-movie` (xvfb + opengl3), 12.0 s. Tile
  eye-checked: fighters upright/clean, no handcuff/X, no crush/twist
  visible, arena + ring + ropes readable, captions correct.
- First render (421f, stance segment, camera inside ropes, arena blown
  white) was rejected by eye-check and re-rendered; defects fixed:
  camera raised/pulled back, arena grey tint + ambient down, stance
  clip (folded crouch read as broken) removed from route.

## Cleanliness gate (bind baseline vs every frame)

`tools/harness/cleanliness_gate.py` — permanent gate, owner law above.
Per fighter GLB x source clip, every frame vs bind pose: segment
stretch, joint scale/crush (hips->head), discontinuity, handcuff /
behind-pelvis, elbow/knee angles, spine twist, toe below bind,
elbow/knee hinge twist, skinned triangle-area crush/blown fractions.
Adversarial self-test plants crush/twist/stretch and must FAIL.

Results (`cleanliness.json`): **PASS both fighters, all 5 clips**
(idle/walk/jog/run/strafe). Stretch exactly [1.000,1.000], crushMin
>= 0.949, handcuff 0f every clip, hinge twist 0 deg, area crush
frac <= 0.024. Self-test PASS (clean passes; planted Yx0.55 crush,
160 deg elbow twist, x1.6 forearm stretch all caught).
Warn named: VIPER bind toe y -0.054 m (bind pose below floor; frame
gate is vs bind, floor offset owed in game).

## Node gate default

`tools/harness/run_gate_default.sh` + `NODE_GATE_DEFAULT.md`: node
self-audit gate is the default verdict route (zero browser), ffmpeg
assembly, Godot write-movie in-engine capture, browser visual only.
Verified this lane: `VERDICT: PASS (exit 0, total 95.3s)` self-test.

## Defects named, not hidden

- Grapple/strike/throw/pin NOT in Godot scene yet — loco route only.
  Full-route reproducible pass here = loco segments + cleanliness +
  node gate; web full-route gate state unchanged by this lane.
- Arena shell untextured (grey override; texmap textures still owed).
- Ropes thick yellow, fighters pass through each other at run/strafe
  convergence (no body collision in proof scene), walk reads hunched
  guard stance, crowd/referee not in Godot scene yet.
- Render wall time 10m21s for 361f on contended VM (1% real-time);
  deterministic output, not a device FPS verdict.

## Ranked next

1. Grapple pair + strike source clips into Godot scene, cleanliness
   gate on those clips, body separation.
2. Crowd/referee GLBs + arena shell textures (texmap) in Godot.
3. Cleanliness gate wired as default alongside node gate for every
   proof (all models, all games per owner law).
