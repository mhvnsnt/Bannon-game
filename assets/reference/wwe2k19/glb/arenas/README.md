# WWE 2K19 Arena GLBs (representative set)

8 merged GLBs converted from the Modding Militia WWE 2K19 Essential Pack
(`pac/arena/`), one GLB per PAC, all YOBJ parts merged into a single file.
Converted 2026-11-19 (A1 lane). Full index of all 163 arena PACs:
`../arenas/ARENA_INDEX.md`.

| GLB | Source PAC | Meshes | Verts | Tris | Bounds (m) |
|---|---|---|---|---|---|
| arstadium00029.glb | Raw shell (arenaInfo01) | 216 | 191,917 | 162,604 | 172 x 54 x 206 |
| arstadium00022.glb | SmackDown shell (arenaInfo00) | 215 | 191,917 | 162,603 | 172 x 54 x 206 |
| arstadium00011.glb | WrestleMania outdoor bowl | 148 | 34,262 | 24,557 | 231 x 100 x 279 |
| arentrance00105.glb | WrestleMania 31 stage | 77 | 137,236 | 83,244 | 130 x 29 x 158 |
| arentrance00018.glb | NXT TakeOver: Arrival stage | 74 | 72,884 | 60,852 | 45 x 14 x 68 |
| arfloor00062.glb | Arena 106 floor | 75 | 86,123 | 78,380 | 51 x 35 x 90 |
| arceilinglight00007.glb | WM31 lighting truss rig | 57 | 162,168 | 116,237 | 28 x 30 x 29 |
| arledapron05.glb | LED apron board (one side) | 4 | 851 | 384 | 0.1 x 1.1 x 5.6 |

Per-GLB stats (parts, static/skinned split, exact bounds, byte size):
`*.stats.json` next to each GLB. Validation renders: `../arenas/renders/`.

## Coordinates

- GLB units are **metres**, glTF Y-up. The 2K19 source is centimetres;
  the converter scales x0.01 and maps coords (x, -y, -z).
- Positions are **2K19 world coordinates with the ring at the origin** -
  the arena JSONs wire these GLBs at LocationCm {0,0,0}, Scale 1.
- The importer must apply the glTF Y-up -> UE Z-up conversion.

## What is (and is not) in the GLBs

- Geometry only: POSITION + NORMAL + TEXCOORD_0 + indices. **No textures yet**
  (DDS/TextureLibrary textures are indexed in `../arenas/arena-index.json`
  but not embedded - follow-up work).
- Single-bone parts at the origin are emitted static (no skin) - about 40%
  smaller. Multi-bone parts (curtains, cloth, LED rigs) keep their skins.
- Mesh/node names are prefixed with the source YOBJ part id
  (e.g. `0003_sub00`).

## How they were made

1. `pac_unpack.py` (western-heart `tools/wwe/`) unpacks each PAC.
2. `merge_yobj_glb.py` merges every YOBJ in the PAC into one GLB, reusing
   `yobj_to_gltf.build_gltf` for the skinned parts and a static path for
   single-bone parts.
3. `validate_glb.py` checks every primitive's max index < vertex count.

## The face-format fix (read this before converting more PACs)

Arena YOBJs use a **multi-segment tri-strip header chain** the original
`yobj.py` `read_faces` did not decode: a chain of N 12-byte headers
`[tag 0x06??????, X, ptr]`, with the first header's third word pointing at
the last header's X field, so `N = (w2 - face_off + 8) / 12`. The index data
is one logical strip stream split into segments (segment 1 runs to header 2's
pointer, its length is the first header's count minus 4; segment k >= 2 runs
header k's X u16s from the end of the previous segment). Decoding only the
first segment drops up to 44% of faces and produces out-of-range indices
(Blender import fails). The fixed `read_faces` concatenates all segments
before running the strip decoder; the 1-header (ch YOBJ) path is unchanged.
The fixed converter is `yobj_fixed.py` in the A1 lane dir and belongs in
western-heart `tools/wwe/` (follow-up PR).
