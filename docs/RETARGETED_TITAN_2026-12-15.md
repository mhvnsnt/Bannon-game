# Retargeted titan pilot landing — 2026-12-15

Lane: Bannon 100% (owner lifted pause 2026-12-15). Follows
`docs/RETARGETED_2K19_AUDIT_2026-12-15.md` landing-plan step 3 (retargeted
pilot). Method: GitHub API only — chunks read as blobs from the read-only
archive `mhvnsnt/Bannon`, reassembled and inspected as plain data, landed
byte-exact into `mhvnsnt/Bannon-game`. No repo code was cloned, run, built
or tested (execution-risk hold). Shipped HTML wiring was **not** edited in
this lane (build gated); the GLB is landed but not yet loaded by the game.

## What landed

| Path | Bytes | Git blob SHA-1 |
|---|---|---|
| `assets/characters/titan/titan_2k26rig.glb` | 8,737,872 | `1c167fa7e416ad44c3f6fddf56a5b9152a41f17a` |
| `docs/RETARGETED_TITAN_2026-12-15.md` | this file | — |

Path choice: existing naming in Bannon-game is per-character subdirectories
(`assets/characters/<name>/<name>_attire01.glb`; 6 characters present), so
the pilot sits beside the current titan body at
`assets/characters/titan/titan_2k26rig.glb` rather than flat under
`assets/characters/`. The current body is untouched:
`assets/characters/titan/titan_attire01.glb`, 8,719,200 B, blob
`bfd95d892a4d320ac7cb523a73ed1342b079c495`. The retargeted GLB is
18,672 B larger than attire01.

## Provenance and verification

Source: `assets/retargeted-2k26rig/` in archive `mhvnsnt/Bannon` main
`bb9b2f830dec05c4a50540605e280d264e4f46a1`, per `titan_REASSEMBLY.md`
(blob `9b156d3af01f42d1fbffd79a203489c30b71d88f`) and `titan_report.json`
(blob `290edc6e3e56fa42afd5176d769cfeb2f7c0ef2a`) in that directory.
Chunks concatenated in order `part00` … `part04`; every chunk's git blob
SHA-1 verified against the archive listing before reassembly:

| Chunk | Bytes | Blob SHA-1 |
|---|---|---|
| `titan_2k26rig.glb.part00` | 2,097,152 | `4b07d79486d022db61fa7d00fbd8629ab0a41bcd` |
| `titan_2k26rig.glb.part01` | 2,097,152 | `a335e9fd037bfb63451dedd1739bcac751923d38` |
| `titan_2k26rig.glb.part02` | 2,097,152 | `4a543ad0e4603da121f7b07081a55c1e22e6099f` |
| `titan_2k26rig.glb.part03` | 2,097,152 | `3bbc63586066b2eb279d6a075e3297b7c4845997` |
| `titan_2k26rig.glb.part04` | 349,264 | `9036dee12787528f842c973883bea6f00a1b536a` |

Reassembled file: **8,737,872 B**, SHA-256
`3220247bd998baaf64b714f00c0e9a4581de51f848f8afa335b47b3f9a82b959` —
exact match with the SHA-256 and size pinned in `titan_REASSEMBLY.md`.
Landed whole (not re-chunked); the blob SHA-1 above is the reassembled
file's own git identity, verified on read-back from Bannon-game origin.

Retarget report facts (`titan_report.json`): source `titan_attire01.glb`,
scale 0.9488, 52 mapped / 123 derived bones, 0 defects, rest-pose max
delta 0.0 m, pose test passed (max displacement 0.0806 m, no NaN),
export 8,737,872 B.

## GLB inspection (JSON chunk read as data, 2026-12-15)

- glTF 2.0 binary, generator `Khronos glTF Blender I/O v4.0.44`;
  declared length 8,737,872 = file size. Chunks: JSON 38,624 B,
  BIN 8,699,220 B. No extensions used or required (no Draco/meshopt).
- **1 skin, 175 joints**, all named, no duplicates. Joint list starts
  `vector, J_Root, J_Hips, J_Spine1, J_Spine2, J_Chest, J_Neck, J_Head, …`
  and ends `…, J_Dock, J_Opponent, J_Cam_Offset, J_Cam1, J_Cam1_fov,
  J_Cam2, J_Cam2_fov, J_FootIK_R, J_FootIK_L, J_anim_origin` — the 2K26
  universal rig including its camera/IK helper joints. 177 nodes total
  (175 joints + skinned mesh node + root `titan_2k26rig`).
- **1 mesh, 1 primitive** (`tripo_mesh_5aac7c6a-…`), 95,386 vertices,
  290,772 indices (96,924 triangles), attributes POSITION / NORMAL /
  TEXCOORD_0 / JOINTS_0 / WEIGHTS_0. (The report's `mesh_count: 3` is the
  pre-export Blender count; the exported GLB carries one merged mesh.)
- **0 animations** — bind/A-pose body only; the game must pose it from
  move clips, as the reassembly note states.
- 1 material, 3 embedded JPEG textures: basecolor 1,253,707 B,
  normal 776,529 B, metallic-roughness 534,618 B (2,564,854 B total,
  ~29% of the file). Geometry/accessor data is the rest (~6.1 MB,
  dominated by float POSITION/NORMAL/WEIGHTS at 95k verts).

## Wiring plan (not done in this lane — build gated)

1. Behind a flag/swap, point titan's load path from
   `assets/characters/titan/titan_attire01.glb` to
   `assets/characters/titan/titan_2k26rig.glb`, keeping attire01 as the
   fallback until proof passes. No other character changes.
2. Confirm the loader's bone-name mapping covers the 175-joint 2K26 rig
   (including helper joints `J_Cam*`, `J_FootIK_*`, `J_anim_origin`,
   `vector`) and that scale/facing (report: scale 0.9488, facing +Z)
   match the current titan in ring.
3. **Pose proof owed on execution approval:** in-game video of titan on
   the 2K26 rig vs attire01 — idle/walk/grapple poses, feet grounded,
   no skinning collapse — before the flag becomes default. Nothing in
   this lane executed the game, so no pose claim is made here.

## Other four bodies — size-pass lane inventory (no conversion yet)

All in archive `assets/retargeted-2k26rig/`, same 175-joint rig, chunked
at ≤2 MiB. Totals: 189 chunks / 392,343,100 B for the four (194 chunks /
401,080,972 B including titan). Renders: 15 PNGs / 4,904,541 B in
`renders/` (3 per model), not landed.

| Model | Chunks | GLB bytes | Last chunk | Expected SHA-256 (reassembly note) | Mapped/derived | Defects | Report verts |
|---|---|---|---|---|---|---|---|
| cain_elias | 45 | 92,437,688 | `part44` 163,000 B | `d6b434b0295b73a84371e3644e6fe2aa4452080713947e0d5e2a9ac83e9d8618` | 49/126 | 1 thumb (derived) | 157,636 |
| cornerstone | 52 | 108,638,156 | `part51` 1,683,404 B | `f5f2eba0c414ddee7acbfec8f4214ba6a163847063ac4703eb0efca70c235f83` | 56/119 | 0 | 210,018 |
| kinpo | 41 | 85,261,812 | `part40` 1,375,732 B | `df711ea5bb01078d555f6f03c87fe6e23a6445e47e3cda73db0f83acf403870e` | 49/126 | 0 | 142,957 |
| michiko | 51 | 106,005,444 | `part50` 1,147,844 B | `4ccd61515147af608aba154191d6967dbab621022f2dc1cf436e3befffd4bccf` | 46/129 | 10 finger (derived) | 200,791 |

Chunk manifests are the archive directory listing itself
(`<model>_2k26rig.glb.partNN`, contiguous `part00`…last, each 2,097,152 B
except the last); each model's `<model>_REASSEMBLY.md` pins its SHA-256
above and `<model>_report.json` its retarget facts. Blob SHAs per chunk
are in the archive tree at `assets/retargeted-2k26rig/` (tree
`dd24a6a8742d450be1c7de926f6a5fad88e38ba2`).

Size-pass plan for that lane (in order, measure after each step; target
order of magnitude = titan/attire01, ~9 MB, not 85–109 MB):

1. Reassemble + SHA-verify each body exactly as titan was done here.
2. Inspect each GLB's JSON chunk to split bytes: textures vs geometry.
   Titan's split (29% textures / ~71% float geometry at 95k verts)
   suggests the four are geometry-dominated (143k–210k report verts),
   so texture downscale alone will not close a 10x gap.
3. Geometry pass with top-level tools only (glTF-Transform / meshoptimizer
   / Draco): quantize attributes, meshopt or Draco compression, and
   decimation/LOD if vertex counts stay 2x titan's. Loader must gain the
   matching decoder before any compressed body is wired — check what the
   shipped loader already supports before choosing Draco vs meshopt.
4. Texture pass: cap embedded JPEGs (resize/re-encode, or KTX2/Basis if
   the loader supports it).
5. Land each finished body whole beside its attire01 (creating
   `assets/characters/<name>/` where absent), flag-swap + video pose
   proof per body, same gate as titan.

Naming gap found while checking: of the five retargeted names, only
`cain_elias` and `titan` exist under `assets/characters/` in Bannon-game
today (tree search 2026-12-15: `cornerstone`, `kinpo`, `michiko` have
0 path hits anywhere in the repo). The audit's "the 5 names load from
`assets/characters/`" does not hold for those three in the slim repo —
their current in-game bodies, if any, live under other names/paths, and
the size-pass lane must resolve that before wiring them.

## Gaps / owed

- Titan GLB landed, **not wired**: 0 code refs until the flag/swap lane.
- Pose/in-game proof owed on execution approval (video, vs attire01).
- Other four bodies: size pass + naming resolution above; do not land
  392 MB of chunks into the slim repo.
- Renders (15 PNGs) and per-model report/reassembly files remain
  archive-only; land copies only if a lane needs them in-repo.
