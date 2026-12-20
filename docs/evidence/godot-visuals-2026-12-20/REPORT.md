# Godot visuals proof — 2026-12-20 (crowd + referee + lighting)

Owner yes Dec 20 00:54 CST (run Bannon code in all three clones).
Keep-both on top of M-Endorphin physics (be1f1f4), collar-and-elbow
tie-up (7e93d7c) and playable match (cf418f2): grapple clip selection
untouched by this lane; Iron Knuckle Punch and Chokeslam segments
unchanged per owner verdict.

## Video

`bannon-godot-visuals-dec20-proof.mp4` — 960x540, 471 frames, 30 fps
fixed-step, 15.7 s, sha256
`5a9886e97dbd8575ae0489446c17d66e4a30f5814132d7cb483c30afbb37c754`.
Tile `godot-visuals-tile.jpg` (faceoff / collar-elbow tie-up / punch /
chokeslam grip / lift / down), eye-checked: referee striped in corner
in frame, 64-person textured crowd in ringside rows, bodies large,
HUD names/bars stay, no text dump beyond segment caption.

## What landed in the scene

- Referee: real `referee_00_2019/base.glb` (textured, skinned),
  corner placement, held 2K26 idle clip. 14 more referee variants
  held in-repo, not yet rotated.
- Crowd: 64 people, 6 textured audience variants proven
  imported/rendered (M_04, M_05, M_06, F_00, F_01, F_00_h1),
  idle clip phase-offset, per-person muted albedo tint on the
  near-white source clothes texture (2K tints audience the same
  way; head/hair material untouched). 8 more held textured
  variants + `barricade_modern_led.glb` pending Godot import
  (OOM-killed repeatedly under shared-machine load this lane;
  re-add lists in main.gd/run_movie.sh). Untextured `*_lod1..4`
  audience files are never shown. No source seat transforms held:
  rows are labelled placement at the measured barricade bounds,
  models/textures are source.
- Announcer table: real textured `0006_announcer_table.glb` far side.
- Lighting: single-owner rig in `_environment()` only — ambient
  0.38, key 1.65 shadow, fill 0.42, rim omni 0.95, ACES exposure
  1.12, glow 0.35/0.7; constant every frame, exported in telemetry
  and gated.
- Fail-loud: run_movie.sh exits 3 on missing held asset/clip input;
  scene quits(3) if referee/crowd fail or crowd < 40. No procedural
  stand-ins added. Proof referee var renamed `proof_referee` so the
  playable-match subclass (own `referee`) still parses.

## Arena shell textures — honest state

94/110 arena meshes (shell_ 64, hdr_ 20, curt_ 4, wallL/R 6) still
have no held texture mapping: arena2k26_lod.glb ships 1 white
material / 0 images, texmap.json maps only the 16 floor_/tron_ kit
duplicates (hidden; textured kit shows), bakedfile01.cak is in no
repo (catalog only), so Stadium/Header/Curtain/Wall source parts
cannot be re-converted from held material yet. No mapping invented.
Flat count exported (`meta.visuals.arena_flat=94`) and route gate
fails if it rises above 94. Full detail docs/VISUALS_DEC20.md.

## Gates

- Cleanliness (`tools/harness/cleanliness_gate.py --allow-fold`,
  both bodies, all 7 route clips incl. tieup pair, every 60 Hz
  source frame): PASS. `cleanliness.json`.
- Route gate x3 headless + movie telemetry: PASS, reproducible
  3 runs 1 hash `cfd9a939de3eb7c9`; frames 471, stretch
  [0.9816, 1.0015], jump 0.6002 m, rot 54.83°, toeY -0.0352,
  sepMin 0.5427, cuff [0,0], contact punch 0.1909 / grapple
  0.2164 / throw 0.0414, throwHipsMax 1.8058.
  Visuals: referee in-frame 0.947 headless / 1.0 movie, crowd 64
  (in-frame median 32 headless / 50 movie), arena_flat 94/94,
  hidden duplicates 16, 5-entry light rig. `route-gate.json`.

## Defects named (eye-check)

1. Arena shell still flat dark/blue category dressing (94 meshes,
   above) — biggest remaining visual gap.
2. Crowd tint is uniform per person (clothes+skin in one b0
   texture), pastel; no seats/barricade in scene yet (import OOM).
3. Announcer table reads near-black; no commentators seated.
4. Referee idles in corner only; no count/referee clips held.
5. Crowd idle only, no crowd reaction clips held.
