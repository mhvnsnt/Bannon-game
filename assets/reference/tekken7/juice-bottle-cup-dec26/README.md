# Tekken 7 Juice Bottle + cup (Bob drink hat) — exact source pack

Owner order Dec 26, 2026 07:55 CST: "cup from Tekken stuff."
Fetched and packed by Muse Fringe. No invented/procedural cup, no
WWE/PolyHaven relabel. Every mesh/texture below is the real Tekken 7
asset, converted only (UModel glTF -> glb, TGA -> WebP q90 / PNG),
same conversion as the held pakchunk0 base-costume extraction.

## What it is

1. **Juice Bottle** (universal item, Upper Accessory, u+1+4, 20 dmg).
   Internal name `cmn_opu_plastc_bottl_IA` (CMN_CUS_091, item_no
   2550091; King's copy `kin_opu_plastc_bottl_IA`, item_no 20112).
   The bottle in the unlock icon reads MISHIMA "FLESH" orange
   (proof/unlock-icons-juice-bottle-and-drinkhat.png, left).
   - Attach mesh (skeletal, 327 verts, bounds 0.076 x 0.080 x 0.250 m):
     `models/Character/Item/Meshes/cmn/Upper_Acc/cmn_opu_plastc_bottl_IA/Meshes/SK_CH_cmn_opu_plastc_bottl_IA.glb`
     Bones: cmn_opu_grenadeAll_IA_root / cmn_opu_grenadeAll_IA /
     _OPT001 / _OPT002end (shared grenade-item skeleton
     SKT_CH_cmn_opu_grenadeAll_IA, physics
     PA_CH_cmn_opu_grenade_IA_Physics — named in the source uasset,
     not converted).
   - Thrown/drop mesh (static, same bounds):
     `.../Meshes/SM_CH_cmn_opu_plastc_bottl_IA.glb`
   - Textures D/M/N: `textures/Character/Item/Meshes/cmn/Upper_Acc/cmn_opu_plastc_bottl_IA/Texture/T_CH_cmn_opu_plastc_bottl_IA_{D,M,N}.webp`
     Materials in source: MI_cmn_opu_plastc_bottl_IA_m,
     MI_cmn_opu_plastc_bottl_IA_2_m (UModel exports dummy material
     slots; bind D/M/N by name).
   - Item definition (King): CI_kin_opu_plastc_bottl_IA /
     CCI_kin_opu_plastc_bottl_IA. CI strings prove: AbilityID
     `ITEM_GRENADE`, `PROJECTILE_ITEM`, sockets `Hip_Socket` (carry)
     and `R_Hand_Socket` (use), MeshToDrop =
     SM_CH_cmn_opu_plastc_bottl_IA, effect PS_EF_cmnbomb_fire.
     So the Juice Bottle is a thrown projectile item on the grenade
     ability — it is NOT a drink-from animation in Tekken. A drink
     action on top of this mesh is new work (the CMU mocap drink clip
     already held is not Tekken and is not in this pack).

2. **Literal cup**: Bob's Cup Holder Hat drink cups
   (`bob_hed_drinkhat_IA`, BOB_CUS_023; _a/_b = BOB_CUS_024/025,
   head item, u+1+2+3). Static cup meshes, attach-ready:
   - `SM_CH_bob_hed_drink.glb` 110 verts, 0.062 dia x 0.136 m tall
   - `SM_CH_bob_hed_drink_a.glb` 84 verts, 0.062 x 0.085 m
   - `SM_CH_bob_hed_drink_b.glb` 84 verts, 0.061 x 0.027 m
   - Full hat skeletal: SK_CH_bob_hed_drinkhat_IA{,_a,_b}.glb
     (1,586 verts, bounds y 1.781-2.155 m on the T7 skeleton)
   - Textures bob_hed_drinkhat{1,2}_IA_{D,M,N}.webp (base variant;
     _a/_b texture sets exist in pakchunk1, not packed — same mesh,
     recolor sets).

## Animation (exact Tekken, King bank)

Juice Bottle ability ITEM_GRENADE = move Co_IGrenade:
- `anim/king_rotsm_172_yoco_it_grenade.json` — yoco_it_grenade(DVD),
  kinrotsm.arc clip 172, 265 frames @60fps, damage 20, active
  108-255. wh-anim/1, 21 bones, from western-heart
  game/assets/anim/t7/king/graph-clips/clips.00.json.
- `anim/king_rotsm_173_yoco_it_grenade_modori.json` — return,
  clip 173, 65 frames (clips.03.json).
- `anim/king_skeleton.json` — rest skeleton those clips play on.
- `anim/king_clipmap_item_excerpt.json` — clipmap rows incl.
  Kg_IWrestlerChair (kgsj_it_chair, clip 1118) and Kg_Item2 bridge
  (Championship Belt context) for the King item set.
King's own items stay as proven Dec 26: Championship Belt
(kin_opu_championbelt_IA, KIN_CUS_016) and Ringside Chair
(kin_opu_f_chair_IA{,_a,_b}, KIN_CUS_035/038/039) — meshes for
those are in pakchunk1 at Character/Item/Meshes/kin/Upper_Acc/
kin_opu_championbelt/ etc., not duplicated in this pack.

## Provenance / how fetched

- Held trees searched first (full filename trees, Dec 26):
  western-heart (268,241 files), game-reverse-engineering
  (164,552), Bannon-game (22,355), XXXSL-assets (6,154): zero
  `plastc`/`juice` mesh files held — only the customization table
  (game-reverse-engineering tekken7/customization/items.json,
  23,548 items, source "Tekken 7 (Steam app 389730) tkdata list/")
  naming cmn_opu_plastc_bottl_IA, and king_clipmap (1,138 clips).
- Meshes/textures then range-fetched entry-by-entry from the
  owner's own Steam TEKKEN 7 paks held split in
  game-reverse-engineering releases (tools/extract/t7/pak_sparse.py
  from western-heart; t7_sources.json digests):
  - pakchunk1-WindowsNoEditor.pak (15,859,860,518 B, sha256
    6cbfd8df29ad9d2f7e161520b4a602361c186d84bbaf09096c159bea7f89f99e,
    release t7-depot389731-wave2-20261031): all mesh/texture/
    material/CI/CCI entries above (25 + 4 entries, ~5.6 MB fetched,
    pak never staged whole).
  - pakchunk0-WindowsNoEditor.pak (20,108,006,385 B, sha256
    d30cb0b6ad54bb9f0180672f65abe8856cb48e5c5f9012b5e866530c1297ade4,
    release t7-depot389731-wave1-20261031): 4 UI icon entries.
  - pakchunk0_P / pakchunk1_P indexes also listed (12,200 / 50,795
    entries): no newer plastc mesh (1_P only re-ships
    SM_CH_cmn_opu_plastc_bottl_IA + spawn materials).
- Conversion: held UModel (western-heart
  teardown/tekken7/tools/umodel_linux, -game=tekken7, -gltf -notex)
  + tools/extract/t7/convert.py. Raw uassets are not committed
  (standing rule: raw game bytes never committed); source entry
  names/sizes are in MANIFEST.json so any agent can re-fetch exact.
- Item-move facts (u+1+4, 20, Upper Accessory; King Belt 1+2,
  Chair u+1+4 25; Bob Cup Holder Hat u+1+2+3): Tekken Wiki
  Tekken_7/Item_Moves, cross-checked against items.json + CI
  strings above.

## Attach notes

- Carry: Hip_Socket. Use/throw: R_Hand_Socket. Drop/projectile:
  SM_ mesh. Bottle long axis is -Z in glb bounds (z -0.223..0.027),
  origin near cap end — offset accordingly in hand.
- Cup SM_CH_bob_hed_drink origin at base center, +Y up, 13.6 cm.

Pack total < 10 MB. MANIFEST.json + SHA256SUMS.txt cover every file.
— Muse Fringe
