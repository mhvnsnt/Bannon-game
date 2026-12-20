# Bannon visuals lane — 2026-12-20 (Godot proof)

Owner yes Dec 20 00:54 CST: run Bannon code in all three clones.
Base: be1f1f4 (M-Endorphin physics landing, keep-both; grapple clip
selection untouched — collar-elbow lane owns it; Iron Knuckle Punch and
Chokeslam segments unchanged per owner verdict).

## What is wired now (tools/godot-proof)

- Referee: real `assets/models/2k26/referee_00_2019/base.glb`
  (10 meshes / 10 materials / 3 embedded images, 186 nodes, skinned),
  corner placement facing centre, posed with the held 2K26 idle clip.
  14 further referee variants are held in the repo
  (referee_2_*, referee_40/60/90_2019, referee_f_*), not yet rotated in.
- Crowd: textured audience variants only
  (`assets/reference/wwe2k26/glb/audience/*_textured.glb`, 6 variants
  proven imported/rendered this lane: M_04, M_05, M_06, F_00, F_01,
  F_00_h1; 8 more held textured variants M_00–M_03, F_02, F_03,
  M_00_h1, M_03_h2 pending Godot import, which was OOM-killed
  repeatedly under shared-machine load Dec 20 — re-add in main.gd
  CROWD_VARIANTS + run_movie.sh once import completes; each 2 meshes /
  2 materials / 3 embedded images, skinned, idle clip phase-offset).
  The `*_lod1..4.glb` audience files carry 0 materials / 0 images and
  are never shown. No source seat transforms are held, so ringside
  rows behind the barricade are labelled placement; models and
  textures are source. Rows: 3 far-side tiers + both sides.
- Ringside set: real textured `0006_announcer_table.glb` far side,
  on top of the existing real ring kit / floor / titantron.
  `barricade_modern_led.glb` (24 meshes, 6 embedded images) is held
  textured in-repo; its Godot import was OOM-killed this lane, so it
  is not in the proof yet (crowd rows sit at its measured bounds).
- Lighting: single-owner broadcast rig in `_environment()` only —
  ambient 0.38, key directional 1.65 (shadow), fill 0.42, blue rim
  omni 0.95, ACES tonemap exposure 1.12, glow 0.35/0.7. Constant for
  every frame/segment (no tint step at cuts), exported in telemetry
  `meta.visuals.lights` and gated by route_gate.py.
- Fail-loud: run_movie.sh exits 3 on any missing held asset/clip
  input; main.gd quits(3) if referee/crowd fail to load or crowd
  count < 40. No procedural stand-ins added.

## Arena shell textures — honest state

94/110 arena meshes (shell_ 64, hdr_ 20, curt_ 4, wallL/R 6;
152,083 tris) still have NO held texture mapping. Verified again
this lane: arena2k26_lod.glb ships 1 white material / 0 images;
texmap.json (Dec 19) maps only the 16 floor_/tron_ kit duplicates
(hidden, textured kit shows instead); bakedfile01.cak is in no repo
(catalog only, see top-rope/docs/decoded/2k-physics/2K26_SOURCE_MAP.md),
so the Stadium/Header/Curtain/Wall source parts cannot be
re-converted from held material yet. No mapping invented. The flat
count is exported in telemetry (`meta.visuals.arena_flat`) and
route_gate.py FAILS if it ever rises above the 94 baseline
(no procedural regression). Drop-in route when source parts land:
texmap.json entries + files in assets/models/2k26/arena/textures/.

## Gates / proof

- route_gate.py visuals checks: referee present + head in frame
  >= 90% of frames, crowd count >= 40, crowd in-frame median >= 10,
  arena_flat <= 94, 5-entry single-owner light rig exported.
- Numbers and proof video: see AGENT_COMMS.md entry for this lane
  and proof/visuals-dec20/ in this repo.
