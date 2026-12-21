# Bannon Steam inventory — extraction routes (2026-12-21)

Verified Steam owned (parent report): TEKKEN 7, WWE 2K22, WWE 2K20, WWE 2K19,
Wrestling Empire, Fire Pro Wrestling World, Gang Beasts. Owner has no PC/disc
route to agents. This report only: no push, no copyrighted game assets
downloaded, no pirated copies. Tool release metadata fetched via `gh` API +
web search 2026-12-21.

## Checked first (avoid duplicates)
- `mhvnsnt/Bannon-game` main `17b449dcae85` "Xbox owned five…" (gh verified).
  Docs on main: `docs/XBOX_STEAM_MODDING_REGISTRY_2026-12-20.md`,
  `docs/PHYSICAL_OWNED_FETCH_ROUTES_2026-12-20.md`,
  `docs/XBOX5_OWNED_ROUTES_2026-12-20.md` + 2 manifests. Those cover
  Xbox five (UFC 6/GTA VI/2K26/2K25/2K24), Tekken 7 pins, GTA, UFC — they do
  NOT cover 2K22/2K20/2K19 Steam, Wrestling Empire, Fire Pro World, Gang
  Beasts routes. This report fills only that gap; Tekken pins are referenced,
  not re-fetched.
- Held-material docs in Bannon-game: `ARENA_2K19_BATCH1/2`, `LANE4_RETARGETED_2K19`,
  `WWE2K22_HFF_BATCH`, `FIREPRO_BATCH`, `ALT_SOURCES_CATALOGUE_2026-12-15`
  (all 2026-12-15). Old `mhvnsnt/Bannon` alt-sources is the held raw bank.

## Per title

### 1. TEKKEN 7 (UE4)
- Bannon needs: strike/grapple animations + moveset data (tkdata), character
  rigs/skeletons, stages/arena meshes+textures, cloth/hair physics reference.
- Held: `SK_CH_*` character GLBs in Bannon material; `mhvnsnt/teardown-tekken7`
  (36 KB, gh). Tool pins already landed Dec 20: FModel `f0206ee3…` GPL-3.0,
  UEViewer `a0bfb468…` MIT, a5tronomy/Tekken-7-Extracting-Packing-Tools
  `46849c47…` no-license.
- Missing: animation clips/movesets, stage `.umap` meshes, full roster export.
  Tekken 7 paks unencrypted except Geese/Noctis (community guide).
- Route: own Steam `TekkenGame/Content/Paks` → FModel (latest rel `nov-2026`,
  FModel.zip, 2026-10-31) browse/export raw `.uasset/.uexp`; UEViewer/UModel
  (gildor.org) export SK_/SM_ mesh glTF/PSK + textures; UAssetGUI v1.1.0
  (2026-05-01, MIT) inspect/edit data assets; UnrealPak pack mods
  (tekkenmods.com packaging guide). Paths: `Game/Character/Items/Mesh/`,
  `Game/Stage/stgXX`.
- Next fetch: none until readable own-copy paks exist on agent machine —
  then FModel index manifest first (names only), export 1 character + 1 stage
  pilot, skeleton-exact gate.
- Wiring target: Bannon-game strike/grapple move bank + arena presets;
  Cape/Pantera Tekken material stays show-side, separate.

### 2. WWE 2K22 (.cak / MDL era)
- Bannon needs: animations/entrances (.acts/.evd lineage), roster models/rigs,
  arenas, props/belts, movesets — fill gaps 2K26 bank lacks, older attires.
- Held: old Bannon `alt-sources/wwe2k22/` 11,931 files / 5.701 GB. Landed:
  806 `.mtls` materials parsed → `assets/data/wwe2k22/materials.json`;
  inventory 478 folders / 5,751 files / 1.88 GB. NOT converted: `.mdl`
  geometry, `.tex` textures.
- Missing: mdl→GLB conversion, tex decode, animation/entrance extraction,
  arena/roster wiring (other lanes owned index files Dec 15).
- Route: CakeTools (2K22 build via Pro Wrestling Mods wiki: patch exe for
  custom CAK, `_mods` folder, File>Bake, bakedfile08.cak) extract
  bakedfile00–05.cak; charactermapping.jsfb in bakedfile00 Characters folder
  (Smacktalks tutorial). CakeView-class route for mdl/tex — do not guess-decode.
  Open-source CakeTools alpha is 2K20-era (see below); 2K22 CakeTools is
  community/Patreon-distributed, no gh release verified — label unverified pin.
- Next fetch: convert 1 held `.mdl`+`.tex` pilot from alt-sources inventory
  (already in repos, no download needed), prove GLB + clean gate, then batch.
- Wiring target: Bannon-game roster/attire variants, props/belts, arena presets.

### 3. WWE 2K20 (.cak, first CakeTools era)
- Bannon needs: entrances (split .acts + .evd), arenas (stadium folders),
  roster/attires unique to 2K20, animation system `AnimSystem/ratanim.bin`.
- Held: none verified in checked Bannon-game docs/alt-sources catalogue.
  (2K19 and 2K22 banks held; 2K20 is the gap year.)
- Missing: everything — no pac/cak bank, no inventory.
- Route: CakeTools AlphaPreview `nothanley/CakeTools-AlphaPreview` HEAD
  `c74b7a1e869b`, no-license, v0.976a/v0.977a pre-releases (Smacktalks):
  drag bakedfile0–9.cak, insert/import/export/replace, MDL OBJ import/export,
  bundled 3DS Max 2020 scripts (arena/prop export, hair/female rig fix).
  WrestleMinus also extracts .cak (community vanilla-files thread).
  Known: bakedfile00–05 rebake slow/unstable; hair-physics weights imperfect.
- Next fetch: readable own-copy install needed; first step bakedfile index
  manifest + 1 arena + 1 entrance (.acts/.evd) pilot. No asset download here.
- Wiring target: entrance system + arena presets; only moves/attires not in
  2K19/2K22/2K26 banks (dedupe by file-given name/hash first).

### 4. WWE 2K19 (.pac / YOBJ era — best-documented)
- Bannon needs: arenas, roster pac/ch models, moves/animations, entrances,
  props — proven conversion pipeline already exists.
- Held: 7 arena GLBs wired in 4 presets (RAW/SMACKDOWN/WRESTLEMANIA/NXT_2K)
  + 102 texture PNGs + 8 stats.json (41.1 MB batch, blob-SHA verified);
  retargeted-body pilots; `assets/reference/wwe2k19/`.
- Missing: full roster pac/ch conversion, move/animation bank extraction,
  remaining arenas/props, play proof.
- Route: pac files in `pac/ch`, Custom Character Tools (CCT) inject +
  chunk0.def regen, Pac Editor extract/inject BPE, pofo/moveset via CCT/
  CheatEngine (Smacktalks/PWMods file-type wiki: PAC/EPK8/HSPC/SHDC/YOBJ/DDS).
  New: 2KLive/Genesis v1.1.4 (2026-11-21, Genesis.1.1.4.zip, no-license) —
  all-in-one 2K19 suite: roster, .pac importer w/ auto chunk regen, pofo/
  moveset/entrance/string/GFX editors, arena editor in beta.
- Next fetch: Genesis release metadata pinned above; extraction pilot =
  1 held pac/ch → YOBJ→GLB with weights, compare vs existing retarget pilot.
- Wiring target: arena presets (extend), roster variants, move bank.

### 5. Wrestling Empire (Unity, MDickie)
- Bannon needs: career/match logic, move set + animation timing, bodies/
  costume meshes, arena layouts, promo/AI logic — systems reference, not
  visual standard (models stay 2K26-clean).
- Held: old Bannon `alt-sources/wrestling-empire/` raw Unity install
  `Wrestling.Empire.v1.77`, 319 files / 0.429 GB (.assets 27, .resS 28,
  .dll 159). Not extracted/wired yet (catalogue priority 2).
- Missing: AssetRipper/UnityPy extraction, logic/move tables, body meshes.
- Route: Unity `_Data` → AssetStudioMod (aelurum, MIT, CLI linux64/win64
  builds 2026-11-01) export Mesh/Animator/AnimationClip FBX, Texture2D,
  MonoBehaviour JSON; AssetRipper 2.0.0 (2026-08-24, GPL-3.0, linux_x64
  tar.xz) rebuild Unity project; UnityPy (K0lb3, MIT, HEAD `5ede011b…`)
  scripted extraction — same tool proven on Fire Pro batch. Modding:
  BepInEx 5.4.21+ (latest v5.4.23.6) + WECCL IngoHHacks/WECCL v1.13.0
  (MIT, WECCL.zip) custom textures/meshes/arenas/moves (experimental).
- Next fetch: run UnityPy/AssetRipper on held v1.77 tree (in-repo, no
  download): inventory manifest of AnimationClips + MonoBehaviour logic first.
- Wiring target: Bannon match/career logic, move timing tables, AI.

### 6. Fire Pro Wrestling World (Unity, 2D sprites + logic)
- Bannon needs: CPU logic/edit system, move list + chain-wrestling logic,
  match rules, theme music/voices, arena/ring art reference. Sprites are
  2D — reference only, never Bannon 3D models (2D is 2D law).
- Held: `Fire.Pro.Wrestling.World.v2.15.2` source 7,808 files / 5.06 GB;
  landed theme_music 60/60 bundles → Ogg, firepromoter images 66/66 → PNG
  (UnityPy 1.25.4 + FMOD FSB5 route proven). `mhvnsnt/teardown-fire-pro` 35 KB.
- Missing: voices 5,030 bundles, njpw_story1 2,345 files, main
  FireProWrestlingW_Data 233 files / 3.95 GB (resources.assets split 40).
- Route: same UnityPy/AssetStudioMod/AssetRipper stack as Wrestling Empire;
  Workshop edits + Carlzilla ModPack (chain wrestling, Easy Theme) for
  logic/move data — community Discord/Workshop, no gh pin verified.
- Next fetch: voices batch next (same proven route, smallest), then
  resources.assets logic/MonoBehaviour inventory for CPU-logic tables.
- Wiring target: Bannon CPU logic, chain grappling, match rules, audio bank.

### 7. Gang Beasts (Unity IL2CPP, soft-body physics)
- Bannon needs: ragdoll/soft-body grappling physics, grab/climb mechanics,
  stage hazards/layouts — physics reference for M-Endorphin/Bannon, not models.
- Held: old Bannon `alt-sources/gang-beasts/` raw install `Gang.Beasts.v1.27`,
  204 files / 1.313 GB (.bundle 99, .dll 16, .resS 3). Not extracted.
- Missing: physics parameters (rigidbody mass/drag, joint limits, grab
  drain), stage prefabs, character rig/colliders.
- Route: post-1.22 IL2CPP (Mono before): MelonLoader v0.7.5 (2026-12-21,
  Apache-2.0, Linux.x64 zip) + CementGB-4-0/CementSource v4.6.2 (MIT) +
  GBMDK (MIT, HEAD `1267b1a2…`, Unity 2021.3.33f1 project, Asset Viewer +
  AssetRipper/AssetMigrator inspect vanilla assets). AssetStudioMod/
  AssetRipper for bundles; Cpp2IL/Il2CppDumper class tools for code.
  BepInEx 5 route only for old Mono builds (≤1.21).
- Next fetch: AssetRipper inventory of held v1.27 bundles → extract
  character prefab physics values manifest (numbers only, file-given).
- Wiring target: M-Endorphin/Bannon grab, ragdoll, surface/hazard physics.

## Shared Unity stack (Empire / Fire Pro / Gang Beasts)
AssetStudioMod (aelurum/AssetStudioMod, MIT) · AssetRipper 2.0.0 GPL-3.0 ·
UABEA v8 MIT (nesrak1/UABEA) · UnityPy MIT · BepInEx v5.4.23.6 LGPL-2.1 ·
MelonLoader v0.7.5 Apache-2.0. Perfare/AssetStudio v0.16.47 archived-era —
use aelurum fork. All metadata gh-verified 2026-12-21; no binaries vendored.

## Ranked next steps
1. Wrestling Empire + Gang Beasts held-tree extraction manifests (in-repo
   raw installs, zero download, UnityPy proven) — logic + physics numbers.
2. 2K22 mdl/tex pilot conversion from held inventory; 2K19 Genesis-pinned
   pac/ch pilot. Dedupe vs 2K26 bank by hash/name before batching.
3. Fire Pro voices batch (proven route), then CPU-logic inventory.
4. Tekken 7 + 2K20: blocked on readable own-copy install on agent machine —
   routes/pins ready above; index-manifest-first when it exists.
