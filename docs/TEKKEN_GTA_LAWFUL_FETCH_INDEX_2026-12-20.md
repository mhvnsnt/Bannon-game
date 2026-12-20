# Tekken / GTA lawful fetch index — Savi gaps (2026-12-20)

Owner bar: 100% defect-empty or exact file-proven impossibility, no partial excuse.
This file is an **index only** (<10 MB attachable). No game files were downloaded
in this lane, no pirated material, nothing claimed held that is not verified below.
Copyrighted meshes/textures stay in the owner's own repos where they already live;
Savi/Spawn attaches by repo path, not by duplicating assets into Bannon-game.

Verified 2026-12-20 via GitHub API directory listings (mhvnsnt account) +
local inventory `cape-tekken-bankB-dec19/TEKKEN-SHOW-WAVES.md` (Dec 18 tree audit).
Note: GitHub `search_code` returned total=0 for every term/repo pair tested
(tekken/receiver/GTA/leonida/lucia × 6 repos) — code search is not indexing these
repos; directory listings below are the proof, not search.

## 1. TEKKEN 7 — meshes / textures / receiver tracks: HELD, in game-reverse-engineering

The gap is a *wiring* gap, not a missing-files gap. Exact held material:

### Animation banks incl. paired throw/receiver data
- `mhvnsnt/game-reverse-engineering` `teardown/tkdata/mothead/mask/` —
  **58 files verified live** (57 character `*rotsm.arc` + `common.arc`),
  e.g. akirotsm.arc 5,067,296 B, bs7rotsm.arc 13,028,208 B,
  heirotsm.arc 14,927,664 B, common.arc 5,049,396 B. Total ~358 MB, every file <20 MB.
- `teardown/tkdata/mothead/bin/*mot.bin` 57 move tables (182 MB);
  decoded `mothead/json/*mot.json` 54 files (362 MB, in tekken7-steam copy);
  `movelist/*.mvl` 53, `list/` 209 system bins incl. customize/stage lists.
- Receiver/victim tracks are **inside these banks**: Tekken 7 throws/hit reactions
  are paired clips in the same rotsm bank, resolved by the move table.
  Decoder/pairing tools held in `mhvnsnt/western-heart` `tools/anim/`
  (**109 entries verified live**, 47 `t7_*` files) incl.:
  `t7_throw_pairs_export.py`, `t7_throw_pairs_merge.py`, `t7_throw_contacts.py`,
  `t7_chain_throw_inventory.py`, `t7_hit_reaction_bake.py`, `t7_hit_reactions.py`,
  `t7_anim64.py`, `t7_clipmap.py`, `t7_move_bake.py`, `t7_codes.json`.
  So "only 96 solo IK found" is superseded: paired attacker+receiver export
  tooling + all 57 banks are already held; Savi needs these paths, not new pulls.
- Hard limit, file-proven: T7 fight clips are **23-bone, no finger bones**
  (teardown-tekken7 TEARDOWN §5). Finger motion cannot come from T7 clips;
  finger skeleton comes from pakchunk0 item GLBs + western-heart finger-rig tools.
- Known defect, gated: 0x64-compressed clips pose crumpled vs 0xC8 control
  (per-bone reference frame unknown); King bank measured 1,031 0x64 + 123 0xC8
  clips, 150,531 frames, 0 decode errors, clipmap join 467/552 (85%).
  No guessed rotation ships until the joint-frame fix lands.

### Stage / character meshes + textures
- `game-reverse-engineering` `teardown/tekken7-steam/` — 9,550 files / 5,605 MB
  (Dec 18 complete tree): `pakchunk1/decrypted/TekkenGame/Content/Stage/…`
  ~6,700 uassets / ~3,830 MB (stg01 853f/467MB, stg06 1,226f/498MB, stg04,
  stg10, stg03, stg05, stg11, stg12, stg16, stg18, stg17, stg08, stg19, stg21,
  stg20, stg15, stg14 + ENV props + stgChr_Cust/stgChr_view);
  `Content/Demo/StoryMode/` 97 uassets/108 MB cutscene anim;
  `Content/Character/Common/` 263 uassets; `Content/Mob/` ~200 uassets
  (crowd meshes, 41 Skeleton + 63 PhysicsAsset files).
  Live-verified top level: README.md, pakchunk0/, pakchunk0_P/, pakchunk1/, tkdata/.
- `pakchunk0/models/Character/Item/Meshes/<code>/…` — **200 customization GLBs
  / 102 MB already converted** (Head/Upper/Lower/Hair per character, skinned to
  UE4 skeleton); `pakchunk0/textures/` + `pakchunk0_P/` 1,138 files / 274 MB.
  Live-verified: pakchunk0/{manifest.json 74,872 B, models/, textures/}.
- `tekken7/` curated: `stages/mishima-dojo/mishima-dojo.glb` 5.5 MB ready stage GLB;
  `models/` 6 dirs live-verified (asuka-kazama, eddy-gordo, heihachi-mishima,
  steve-fox, xiaoyu, xiaoyu-t8[T8, separate]) FBX/rar packs;
  `king/` 63f/24.5MB, `customization/` 10f, `tools/`.
- `mhvnsnt/western-heart`: `anims/show/cape-jones/` 13 entries live-verified
  (12 GLBs: idle/walk/run/wave/talk_gesture/guard_stance/prefight_intro/
  react_anger/react_laugh/sit_idle/sit_stand/drink + SOURCES.md);
  `customization/` 9,990f/645MB (1,980 converted GLBs in parts-converted);
  `arenas/drafts/` 150f/24.6MB; roster/pantera 125f/280MB.
- `mhvnsnt/cape-jones`: no Tekken bank at root (104 entries; 3d-assets/ has
  cape rig/tripo/living-room, no tekken dir) — Tekken material reaches Cape
  via western-heart show clips + GRE banks, by design (no Tekken silo).
- `mhvnsnt/teardown-tekken7`: docs only (TEARDOWN.md, TRANSFER-MAP.md,
  WIRING-PLAN.md + README), 36 KB. Systems/frame-data schema, no meshes.

### Remainder (exact, Tekken)
1. Decoded stage GLBs for stg01–stg21: uassets held, GLB export step not done
   (only Mishima Dojo GLB ready). Lawful own-copy route: UModel/UE Viewer or
   FModel on the owner's own Tekken 7 install / held decrypted pakchunks —
   character meshes `Game/Character/Items/Mesh/`, stage meshes `Game/Stage/stgXX`,
   export PSK/glTF + PNG/TGA textures (CDDTreborn Tekken7 PC modding guide;
   Tekken 7 has no game encryption except Geese/Noctis DLC).
   Tools: https://github.com/a5tronomy/Tekken-7-Extracting-Packing-Tools
   (own-copy pak extract/pack), UModel https://www.gildor.org/en/projects/umodel
2. 0x64 joint-frame fix (crumple) — decoder work in western-heart, not a fetch.
3. Cutscene camera tracks not separated from StoryMode anim uassets.
4. Finger animation data: does not exist in T7 — rig layer only. Impossibility
   is file-proven (23-bone clips), not a fetch gap.

## 2. GTA VI — visuals: 0 RAGE meshes held (honest), wardrobe GLBs fetchable by route, schema held

### Held
- `mhvnsnt/chimera-save-garage`: save schema/tooling + docs (50+ docs),
  `preview/` 6 scripts live-verified (preview.py, decode_glb.py,
  render_preview.py, render_body_options.py, render_body_batch.py, hair_colour.py).
  **Game GLBs are never committed** (docs/PREVIEW_PIPELINE.md).
- Wardrobe manifest held locally (not in repo): Save Garage hosted
  `savegarage.dev/assets3d/` SixNG exports — 6,129 garment variants,
  24 mask-slot pieces, Lucia+Jason HD+ bases, hair, 70 slider poses;
  proof renders eye-checked (Jason mask, Lucia biker outfit exact pieces).
  Exact: garment/mask/hair meshes+textures HD+; NOT exact: tint, COLOR_1 hide
  regions, strand hair in Eevee, multi-slider body shape, tattoos/pink hair.
- Save data itself: IDs + slider values only (35 sliders, outfit/mask IDs,
  31 tattoo IDs) — **no meshes, textures, hair strands, kit-blend weights**
  (docs/SIXNG_MODMEE_PREVIEW_IMPLEMENTATION.md, EXACT_LUCIA_PREVIEW_ROUTE.md).
- Local tool clones (not repos): `gta6-extraction-hunt/` awesome-gta6-reverse-
  engineering index, gta6-explorer, openRAGE, rage-tools-vi — tooling/docs only.

### File-proven impossibility (lawful own-copy mesh extraction, today)
docs/READABLE_INSTALL_COPY_ROUTES_2026-12-17.md, checked routes:
1. No PC / Xbox Play Anywhere copy exists (PS5 + Xbox Series only; console XVC
   packages install only on console; no PC package to fetch).
2. Xbox console install export: no official route; retail install encrypted,
   Developer Mode does not expose retail game files.
3. Translation layers (VIctory forks etc.) ship zero game files; user must
   supply own unpacked copy — they solve running, not obtaining.
4. Save file: IDs only (above).
5. Disk: ~224 GB install + ~3.3 GB SixNG index vs free space here.
Therefore GTA VI RAGE meshes/textures/animation clips **cannot be lawfully
fetched in this lane**; downloading community dumps would be pirated game
files and was not done. This is the exact impossibility proof, not a partial.

### Lawful routes when a readable own copy exists
- SixNG (GPL-3.0, https://github.com/holdmysocks/SixNG): own RPF9 install →
  rigged character/wardrobe GLB export, animations to GLB, hair to Alembic.
  v0.50.3 Linux binary already runs here; stops at "no game folder set".
- Save Garage (https://github.com/NotHGM/save-garage): own save edit +
  3D wardrobe catalogue (~4,873 items, HD+ textures) — preview route above.
- RPF9 explorers reading keys from own executable only (none ship keys):
  openrage, forge9, leonida-forge, Chomp, PercyStar — see awesome list held
  locally. All require the readable own install that route 1–3 prove absent.
- Unlock events: Rockstar PC release, Play Anywhere/PC package added, or an
  official export function. Until then ground truth = in-game Photo Studio capture.

## 3. Attachable package for Savi
This index + `tekken-gta-lawful-fetch-manifest.json` (same docs/ folder).
Savi attaches: GRE mask banks + western-heart t7 throw/hit-reaction tools for
receiver tracks; GRE pakchunk0 GLBs/textures + Mishima Dojo GLB + stage uassets
for meshes/textures; chimera-save-garage preview route + Save Garage assets3d
manifest for GTA wardrobe; GTA RAGE visuals = proven-impossible today, route named.
