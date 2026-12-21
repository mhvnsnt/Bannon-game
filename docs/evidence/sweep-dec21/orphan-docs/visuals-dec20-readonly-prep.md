# Bannon visuals lane Dec 20 — read-only prep (execution-risk blocked)

Clone: ~/workspace/bannon-visuals-dec20 @ 0d7e816 (sparse tools/godot-proof only).
No repo code run, no edits in clone, no push, no proof mp4, no gate numbers.
Plain-text reads only: tools/godot-proof/main.gd, route_gate.py, run_movie.sh,
transcode_glb_webp.py, project.godot, AGENTS.md.

## Exact yes wording needed from owner
"Yes, run the Bannon-game repo code anyway in ~/workspace/bannon-visuals-dec20:
sparse-checkout the needed assets, run tools/godot-proof/run_movie.sh and
route_gate.py, render the Godot write-movie proof, and edit tools/godot-proof
in that clone only. Do not push main."

## Current state in main.gd (0d7e816), read-only findings
- Fighters: real bannon/viper 2k26rig GLBs, paired source clips, HUD names+bars+caption.
- Ring: real kit GLBs (ring_mat, led_apron x4 yaw, led_corner_post, turnbuckle+cover
  at rope heights 0.46/0.91/1.37, rope x4/side, stairs x2, floor, floor_mattress, titantron).
- Arena: arena2k26_lod.glb at MAT_TOP_Y=-1.067, floor_/tron_ duplicates hidden,
  gi_/caa_scroll/movie_811/818/rope_low hidden.
- DEFECT 1 (crowd): no crowd/audience loaded at all in Godot proof.
- DEFECT 2 (referee): no referee loaded at all in Godot proof.
- DEFECT 3 (shell textures): _dress_static overrides every arena mesh with flat
  category StandardMaterial3D (screen/truss/seat/curtain/glass/exit/shell flat
  colours, screen/exit emission). This is procedural dressing, not source textures.
  Header comment admits: "shell texture mapping is not held; no invented mapping".
- DEFECT 4 (lighting): _environment() = BG colour + ambient colour 0.62 +
  DirectionalLight 1.35 shadow orthogonal 18m + fill Directional 0.55 +
  blue OmniLight rim 0.7. No glow/bloom, no tonemap/adjustment in Environment,
  project.godot gl_compatibility, 960x540. Multiple unowned light contributors =
  tint-step risk; needs single-owner broadcast rig (key+fill+rim documented,
  ambient/tonemap fixed, no per-segment changes).
- run_movie.sh copies only: 2 fighters, arena2k26_lod, 10 ring-kit parts,
  clips.json via prep_clips.py. No referee/audience copy, manifest has no
  crowd/referee entries, so adding them must extend copy_glb + sha manifest +
  fail-loud missing-asset exits (existing pattern: push_error + quit(3)).
- route_gate.py gates fighters only (stretch/jump/rot/toe/separation/handcuff/
  contact/throw/framing). No crowd/referee/arena-texture/no-procedural checks;
  lane must add: referee present+in-frame fraction, crowd instance count>0 and
  textured-material fraction, arena textured-mesh fraction, zero flat-category
  overrides on textured meshes, light count/energies constant across frames.

## Held / missing (from memory Dec 19 reports, NOT re-verified this lane)
Held per reports:
- assets/models/2k26/referee_00_2019/base.glb + 14 variants (real 175-joint body).
- 18 audience lod1 GLBs landed Dec 15 (audience 61/61 zero-404 in one boot check).
- arena2k26_lod.glb: real geometry 110 meshes / 153,332 tris with UVs, but
  shipped 1 white material / 0 images; 72 meshes flat dark in web build.
- Textured ring kit + floor/titantron (in run_movie.sh copy list).
- Web texmap route (6847487): 16 untextured arena duplicate meshes hidden via
  texmap; crowd/referee/arena fail-loud + no-procedural gate in web build.
Missing per reports (never claim held):
- Arena shell textures: 94 meshes / 152,083 tris flat. Stadium/Header/Curtain/
  Wall/Ceiling parts need re-convert via bakedfile01 route into texmap.
  Whether bakedfile01 source is held in WWE-2k-repo/Bannon archive: UNVERIFIED
  this lane (no fetch/clone run under execution-risk block).
- Referee variant real textures, animated crowd clips, HDRI/SSAO/DOF/TAA,
  per-wrestler tron video: named missing Dec 19.
- GTA VI arena/world meshes: 0 held.

## Plan once yes given (same clone, no push main)
1. Sparse-add: assets/characters/{bannon,viper}, assets/models/2k26/arena,
   assets/models/2k26/referee_00_2019, audience asset dir (exact path from
   web build references), assets/reference/wwe2k26/glb/arena.
2. Inspect GLB JSON (nodes/materials/images/UV) for referee/audience/arena;
   extract source placement: referee corner position from web build, crowd
   seat/audience transforms from web build or arena seat nodes — source
   positions only, no invented grid if source transforms exist; if none,
   name that defect and use ring-centred tier rings labelled as placement,
   real models/textures regardless (never white/pale blocks).
3. Wire run_movie.sh copy+manifest fail-loud; main.gd load referee (idle clip
   if held, else bind pose named) + crowd instances; keep fighters/route exact.
4. Arena textures: check texmap/bakedfile01 holdings in Bannon-game first,
   then WWE-2k-repo/Bannon archive read-only; wire only verified textures,
   remove flat override for textured meshes, keep flat only where texture
   genuinely missing and gate-count it.
5. Lighting single owner: one _environment() rig, constant all frames,
   broadcast key/fill/rim + tonemap/glow if gl_compatibility supports,
   eye-check no tint step across segment cuts.
6. Render write-movie, tile frames, eye-check bodies large/HUD/crowd/referee,
   route_gate + new visuals gate numbers, proof mp4 to ~/workspace/bannon/,
   changed-files list commit-ready, sweep verified clone copies keeping proof.
