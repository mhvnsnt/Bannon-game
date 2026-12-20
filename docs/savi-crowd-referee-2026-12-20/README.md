# Savi crowd / referee / announcer bodies — 2026-12-20

Gap being filled: Savi v631 crowd = 26 looks / 16 people with repeated
heads, generic referee/announcer, clothing poke-through 7/21.

## What is packaged (12 attach batches, every zip < 10 MB, hashes verified)

- **Audience: 32 textured bodies** (`savi-audience-01..04.zip`).
  Held inventory is 160 GLBs = 32 bases x (textured + lod1..lod4) in
  Bannon-game `assets/reference/wwe2k26/glb/audience/`. Packaged here is
  the textured tier; far rows use the same filename with `_lod2`/`_lod3`
  from the repo. 14 distinct bodies (M_00–M_06, F_00–F_03, C_00–C_02),
  32 body+head/hair combinations (h0/h1/h2), each GLB = body mesh `b0`
  + head mesh, 2 textured materials, 3 embedded images, 101-joint skin.
- **Referee: 15 variants** (`savi-referee-01..04.zip`): 8 male-era
  (00, 2_00, 2_20, 2_50, 2_90_blocklogo2, 40_2019, 60_2019, 90_2019)
  + 7 female (f_2_10, f_2_20, f_30, f_50, f_60, f_70, f_90), each a
  175-joint skinned GLB with striped source shirt (logo visible in
  proof-textures.png), hair mesh on most. Rotate per match/era; never
  one generic referee.
- **Announcer/staff: 5** (`savi-announcer-01..04.zip`):
  booker_t_announcer (announcer attire), corey_graves + michael_cole
  (commentary desk), mike_rome (ring announcer), ring_bell_staff_2017
  (timekeeper). Each 175-joint, 8–10 images, 9–11 textured materials.

Total 52 GLBs, 52 unique SHA-256 (manifest.json carries per-file bytes,
sha256, source path, git blob SHA, mesh/material/image/joint counts).
Every zip member was re-hashed after packaging and matches the manifest.

## How Savi should use them

1. Crowd seats: assign body index `(seat * 7) mod 32` over the 32
   audience combos so neighbours never repeat a head or a body; that
   replaces 16 repeated people with 32 distinct people before any tint.
2. Clothing colour: source audience clothing is grayscale in the body
   texture (skin is coloured, same material, no vertex colours — checked
   in the GLB). Do NOT tint the whole material (it would tint skin).
   If colour variety is wanted, tint in shader only near-grayscale
   texels (max-min channel < 0.08) by a per-seat palette colour; skin
   and hair stay source-exact.
3. Clothing poke-through (7/21): cannot occur with these bodies —
   audience clothing is baked into the single `b0` body mesh/texture and
   referee/announcer attire is source meshes in the same GLB. There is
   no separate clothing shell. Do not layer procedural clothing over them.
4. Referee/announcer: load the named GLB per role/era above instead of
   the generic bodies; they share the 175-joint 2K rig, so existing
   referee/announcer animation binding applies unchanged.

## Eye-check

`proof-textures.png`: embedded base-colour textures extracted from 8
audience + 2 referee + 2 announcer GLBs, inspected by eye — varied skin
tones/bodies, grayscale clothing as described, referee stripes + WWE
logo, announcer skin/attire textures present. No missing/black textures.
