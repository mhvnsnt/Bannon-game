# WWE 2K19 — converted GLBs (W4 lane, 2026-11-19)

glTF 2.0 (`.glb`) conversions of the staged 2K19 YOBJ models, made
with `tools/wwe/yobj_to_gltf.py` v2 (western-heart, PR #1775) and
`yanm_to_gltf.py`. All conversions used `--no-morphs` (morph
targets are available in the converter but were not emitted here).

## Layout

- `ch/` — the 6 staged character YOBJs (batch 1) + 1 animated
  validation GLB.
- `props/` — 42 entrance props from the 2K19 entrance pack
  (`pac/prop/`), converted from their YOBJs.

## ch/ (6 staged + 1 animated)

| File | Size | Meshes | Verts | Tris | Joints | Notes |
|---|---|---|---|---|---|---|
| `ch10002_0000.glb` | 2,169,176 | 23 | 25,026 | 45,099 | 421 | ch10002 main model (likely The Rock — see WWE2K19-BLOCKED.md) |
| `ch10002_001A.glb` | 52,528 | 1 | 472 | 828 | 28 | gear piece (L/R pair with 001B) |
| `ch10002_001B.glb` | 52,548 | 1 | 472 | 828 | 28 | gear piece (L/R pair with 001A) |
| `ch10002_4E22.glb` | 32,284 | 1 | 450 | 582 | 6 | small part |
| `ch10102_0000.glb` | 2,413,048 | 27 | 28,129 | 49,308 | 433 | ch10102 main model (likely Stone Cold — see WWE2K19-BLOCKED.md) |
| `ch10102_4E22.glb` | 32,280 | 1 | 450 | 582 | 6 | small part |
| `ch10002-kick3.glb` | 2,207,524 | 23 | 25,026 | 45,099 | 421 | **Animated**: ch10002 + YANM clip 00100000 (110 frames, 60 fps) — Blender-validated kicking figure. Part A rotations only, in place, straight knees (root motion + knee decode still open). |

Source YOBJs: `extracted/ch/ch10002/78A17BDD2410BB2D/` and
`extracted/ch/ch10102/E756DB10EFDAB71E/` (note the different hash
dirs). The v2 converter uses the true bind pose (rest
orientations + parent-relative offsets, full inverse bind
matrices) and proximity-parents the 332 morph bones to the
nearest skeleton bone so the mesh holds together under
animation.

## props/ (42 of 47 — 5 failed, see below)

Entrance props from `pac/prop/` in the 2K19 entrance pack.
Highlights: Claymore sword, kendo stick, Undertaker hats (x2),
beer can, DX sticks, Hacksaw 2x4, Alberto Del Rio car (19,896
verts), Iranian flag (192 joints, cloth), John Cena green hat,
Fiend head lantern (x3 parts), HBK paper emitter, Hogan feather
boa + shirts (984 joints, cloth sim), Seth Rollins torch, plush
sword, Toni Storm glasses (x2), Asuka mask + fan, Charlotte
robes (x4 — identical geometry, different materials), Kairi Sane
chest, pinatas (x3), noisemaker, Jerry Lawler crown, spray can,
Frankenstein table, pyro cannon, candle wall, phone, sword stand.

Note: several props share identical geometry (the 4 Charlotte
robes, the 2 Hogan shirts, the 2 Undertaker hats) — the YOBJs
differ only in material/texture references, which are not
embedded in these GLBs.

## Conversion failures (5 of 47 prop YOBJs)

- `2049_WaterbottleDX2K15_2049_0000`, `2253_Druids_2253_0000`,
  `2805_casket_2805_0000` — struct.error buffer overrun
  (truncated / different layout).
- `2870_Hogan_Retro_Yellow_Shirt` (+1) — 'H' format error
  (index > 65535, likely a bad weight/index decode).
These are converter edge cases, not blocking — the source YOBJs
are in the entrance pack and can be retried after a converter
fix.

## Limits

- **No textures** — the name->DDS mapping lives in the ch PACs,
  not yet unpacked. The ch `.bin` files carry texture names in
  their headers (`all_color`, `all_color_mr`, ...) — a lead for
  the texture work.
- **No root motion / knee bend** in the animated GLB (YANM Part B
  and the knee blocks are still undecided — see
  western-heart `tools/wwe/docs/YOBJ-YANM.md` § Still open).
- Morph targets not emitted in these GLBs (converter supports
  them with morphs on).
