# Integrate lane A — physics + visuals into Godot playable (2026-12-20)

Owner Dec 20 00:54 plain yes: run Bannon code anyway in all three
clones (visuals/physics/playable). Lane A fresh clone
`bannon-integrate-dec20a` at origin/main `1504690`. Local commit
only, no push to main.

## What was disconnected at 1504690

- M-Endorphin physics `be1f1f4` landed as JS modules
  (`src/modules/BANNON_MENDO_*.js`) — nothing in Godot called them.
- Visuals `1504690` crowd 64 / referee / lighting lived in the proof
  route (`main.gd _load_referee_and_crowd`); the playable match
  (`cf418f2`, `match.gd` extends `main.gd`) loaded its own hidden
  wireframe referee, no crowd, and `run_match.sh` copied neither the
  audience GLBs nor the announcer table `main.gd` loads.
- Lighting was already shared (`_environment()` single-owner rig).

## Wiring

- `tools/godot-proof/mendo_physics.gd` — GDScript port of the
  be1f1f4 modules (SURFACES / TIRED / REVERSALS / VARIANTS),
  formulas copied, estimates/created labelled, kip-up never
  automatic, tired-without-pin law, earned yaw only.
- `match.gd` — physics decides, source clips stay exact:
  velocity variant from approach speed scales momentum (run-in
  punch impulse x2.074 vs walk-in x0.49); reversal windows attempted
  before contact (demo draws fail: approach p0.616, entry p0.441,
  lift p0.268, committed p0 — collar-elbow/punch/chokeslam clips,
  placement and yaw untouched; free-play success = escape to
  faceoff, reversal pair clips named gap, no fake clip); ground
  branch + tired sell + surface slide/earned yaw decide the down:
  chokeslam 1 fresh sell -> SEATED CLUTCH (CREATED) down 2.03 s,
  chokeslam 2 TIRED sell -> RAGDOLL LOOSE (CREATED) down 2.4 s,
  slide 0.10 m on mat, earned yaw 13.5 deg; attacker FRESH so pin
  legal under tired law; tired locomotion rate + slower getup
  blend. HUD sub-labels name the physics per move; telemetry
  `meta.match.physics_events` + self-test exported.
- Crowd/referee: match now calls `_load_referee_and_crowd()` and
  `_pose_referee_and_crowd()` every frame; referee turns to the pin
  for the count (count clip still not held, HUD count, named gap).
- `run_match.sh` copies referee_00_2019, 6 textured audience
  variants and the announcer table, fail-loud, manifest updated.
- `tools/godot-proof/integrate_gate.py` — match gate unweakened
  plus integration assertions (crowd/referee/lights/physics
  variance/tired/reversal/surface order/kip).

## Gates (route-check telemetry, 1224 frames)

- MATCH GATE PASS: stretch [0.9816,1.0015], jump 0.6134 m,
  rot 57.05 deg, toeY -0.0874, sepMin 0.24, cuff [0,0],
  contact punch 0.1909 / grapple 0.1475 / throw 0.0443,
  throwHipsMax 1.8058, pin count 3, rematch reset HP [100,100].
- INTEGRATE GATE PASS: crowd 64, crowd_in_frame_max 35,
  referee referee_00_2019/base.glb, lights ambient 0.38 / key 1.65 /
  fill 0.42 / rim 0.95 / tonemap 1.12, physics self-test pass
  (near-neutral source sell wins; fresh bounce_sit_up vs wrecked
  ragdoll_loose), slide counterfactual apron 0.115 > mat 0.100 >
  concrete 0.085 m.

## Defects / gaps named

- Arena shell still flat: arena_flat 94/94 in match telemetry
  (94/110 meshes, shell textures not held; visuals lane gate).
- Referee count clip, source getup clip, plain pin cover,
  reversal pair clips, AI offence: still not held/wired, named in
  telemetry gaps, no substitutes.
- Down sell pose is the chokeslam defender end pose; created
  branch changes duration/slide/yaw, not the pose (no branch pose
  clips wired yet).
- Surface mu/restitution and stamina/reversal thresholds are
  labelled estimates/ours, no retail values held.
- First route run hung on a GDScript parse error (type inference
  on `created`); fixed, parse-check before rerun.

Proof: `~/workspace/bannon/bannon-integrate-a-proof.mp4`
(960x540, 971 movie frames / 32.4 s from 1224 demo frames,
sha256 bebe22c57d7b3cb152ab18d8e5c24588d206edc2fe7855aa044be67afb6c1c99)
+ `~/workspace/bannon/bannon-integrate-a-tile.jpg` eye-checked:
crowd rows, striped referee in corner, HUD names/bars/labeled
buttons, physics sub-labels, collar-elbow contact, chokeslam lift,
pin cover and win all visible, models clean; defects pastel crowd
tint, flat shell/blue pillars, black announcer table, referee idle,
no seats/barricade, washed-white mat.
Deletions: none (match.gd hidden-referee loader replaced by the
visuals loader; no files deleted).
