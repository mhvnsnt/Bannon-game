# Arena shell textures — Savi package + texmap mapping (2026-12-20)

Owner: 100% defect-empty or exact file-proven impossibility.

## State found in repos first (no Oracle extraction needed)
The 94 flat arena2k26 meshes (shell_ 64, hdr_ 20, curt_ 4, wallL_/wallR_ 6;
docs/ARENA_TEXTURE_LANE_2026-12-19.md) were already resolved on Bannon-game
main df167ba: five textured bf01 part GLBs fetched sha-verified from Bannon
main into assets/models/2k26/arena/, Godot scene flat 94 -> 0
(docs/evidence/next-2026-12-20/arena-shell-gate.json pass, visible 94,
hidden 11). bf01 Oracle census (1311 .dds etc.) is NOT needed for the shell;
the 132-entry fetch manifest (shell-source-fetch-manifest.json) stays as the
source record. No workflow dispatch required for this lane.

## Independently re-verified this lane
- 94/94 flat mesh names map exact (prefix stripped) to part meshes:
  shell->fleetcenter_new (64), hdr->header (20), curt->curtain (4),
  wallL->wall_l (3), wallR->wall_r (3). Zero misses.
- Every primitive in all five parts carries a baseColorTexture
  (281+27+7+5+5 = 325 prims, 0 untextured).
- 55/94 part meshes are multi-material (up to 12 materials, e.g.
  shell_polySurface3299). arena2k26 meshes are single-primitive, so a
  single texmap {map} entry per mesh is file-proven insufficient for those
  55 — part-GLB replacement is the only correct route, not invented maps.
- Eye-check: bannon-next-proof.mp4 frames + proof-tile.jpg — textured
  header truss/movie screens, walls, barricade, floor; no flat shell panels.

## Landed this lane
- assets/models/2k26/arena/shell-part-map.json — 94 entries
  mesh -> {part, partMesh, primitives, materials[]}.
- assets/models/2k26/arena/texmap.json — same 94 entries under BOTH
  arena2k26 and arena2k26_lod stems (part/partMesh/materials keys only).
  Current web loader ignores unknown keys (verified in index.html
  applyMaterials: no map/hide/procedural -> fallback unchanged), so web
  behaviour is unchanged until a part-aware loader hides the flat groups
  and loads the parts; Spawn/Savi reads the mapping directly.
- top-rope/assets/bundles/arena-shell/ — Savi batches, all <10MB:
  arena_shell_01.zip 8,000,162 B (header+curtain+wall_l+wall_r GLBs +
  texmap.json + shell-part-map.json); arena_shell_02..05.zip
  2,142,234 / 2,215,109 / 7,570,245 / 7,341,895 B = fleetcenter_new GLB
  byte-exact 8MB chunks part01..04. manifest.json carries sha256 per part
  and per batch; reassembly sha256 == source (gate-proven).
- tools/arena_shell_package_gate.py — fail-loud gate, PASS: 94 mapped,
  0 untextured prims, texmap both stems, batches <10MB + sha, reassembly.

## Savi wiring (exact)
1. Unzip 01; unzip 02-05 and `cat fleetcenter_new__bakedfile01.glb.part01
   ...part04 > fleetcenter_new__bakedfile01.glb` (sha in manifest.json).
2. Load the five part GLBs at source origin (identity transform, arena
   space) — same as Godot main.gd _load_arena_and_ring.
3. Hide in parts: gi_blocker, gi_blocker1-5, pasted__Arena_GI_Blocker12,
   _caa_scroll (header/walls), Curtain_Back (11 meshes total).
4. Do not render arena2k26 shell_/hdr_/curt_/wallL_/wallR_ groups (94);
   keep kit floor/titantron textured originals, arena floor_/tron_
   duplicates hidden per texmap kit-duplicate entries.
