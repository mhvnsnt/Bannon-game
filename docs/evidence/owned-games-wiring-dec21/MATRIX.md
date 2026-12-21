# Bannon owned-games wiring audit — evidence matrix (2026-12-21, lane 5)

Owner order Dec 21 03:22 CST: all files/code/everything from all owned games
wired where needed, fix broken, no shortcuts, audit by looking at source,
evidence for every wire, no invented mapping/names, honest GTA/UFC limits.

Base audited: `mhvnsnt/Bannon-game` main
`c5c86405486b7e28a8967bdafd5dd8fe1217ddd2`, refreshed before landing
against current main `e015e1940aaec4c49cbc99ff1eeda5335da8164a`
(Pilots v2 `5da8aa9` Wrestling Empire tables gate 15/15; WWE 2K22 pilot
`e015e19` gate FAIL honestly — see rows 7/10/12). Read via GitHub API
directory listings + plain-text file reads; GitHub code search returns
total=0 for this repo, so every claim below cites a directory listing, a
doc, or a source file:line actually read. Prior evidence read first:
`docs/evidence/inventory-dec21/` (INDEX + xbox/steam/needs REPORTs + 2
manifests), `docs/XBOX5_OWNED_ROUTES_2026-12-20.md`,
`docs/PHYSICAL_OWNED_FETCH_ROUTES_2026-12-20.md`,
`docs/XBOX_STEAM_MODDING_REGISTRY_2026-12-20.md`,
`docs/TEKKEN_GTA_LAWFUL_FETCH_INDEX_2026-12-20.md`, `tools/xbox5/fetch_tools.sh`.

Owned (owner-verified): Xbox — WWE 2K26 Monday Night War, GTA VI Ultimate,
UFC 6 Ultimate, WWE 2K25, WWE 2K24. Steam — TEKKEN 7, WWE 2K22, WWE 2K20,
WWE 2K19, Wrestling Empire, Fire Pro Wrestling World, Gang Beasts.
Owner has Xbox Series X + Android, no PC/disc route: owning an Xbox copy is
not a readable install. That constraint is stated per title, never papered over.

## Matrix

### 1. WWE 2K26 Monday Night War (Xbox) — WIRED, main bank, gaps named
- Held: 6,758 paths matching `2k26` in Bannon-game (inventory xbox REPORT);
  `assets/moves/2k26/` 29 entries incl. `clips-animit/` (5,802 files),
  `pairs-animit/` (217), `move-bank-index.json`, `bank-decode-ranked.json`
  (needs REPORT; directory listing re-verified this lane). Bound
  7,098/14,999 records, 4,426/8,168 motions — file-present bound, not play proof.
- Wired where (source evidence):
  - Playable match flow on exact paired 2K26 clips: `tools/godot-proof/match.gd:15-36`
    (grapple collar-elbow motion 101, combo Bionic Elbow 2 motion 50769,
    finisher Discus Clothesline Combo 50487, pin cover motion 153, referee
    slap 80269446), AI at `match.gd:37-40`.
  - Clip prep with file-given hashes: `tools/godot-proof/prep_match_clips.py:9-52`
    (walk/run/step motion 50, getup 70, cover 153, reversal 41, kick reversal
    825), collar-elbow pair hashes at `prep_match_clips.py:65-67`.
  - Arena: real 2K26 ring kit + five textured bf01 shell part GLBs, 94 visible
    meshes 0 flat: `tools/godot-proof/main.gd:6-16`, loader `main.gd:278-286`,
    flat-mesh census gate `main.gd:371-383`. NOTE: inventory needs REPORT's
    "94 flat meshes" line is STALE against current source; shell is textured.
  - Audio: `match.gd:482-484` (2K26 theme/bell/chant ogg).
  - Data tables: `assets/data/wwe2k26-*.json` (gameplay-params, motion-params,
    arena-definitions, char-profiles, etc., directory listing this lane).
  - Tool pin wired: `tools/xbox5/fetch_tools.sh` line `pin detourneme/WWE2k26-Backporter c1425e8a…`.
- Broken/unwired: helper-bone drive values NOT held — helpers follow parents at
  rest local, elbow crush min 0.813 in throw is a named defect
  (`main.gd:73-76`). bf01 motion banks (`bakedfile01.cak` + Oodle + Aurora +
  key) not held: 7,901 records / 3,742 motions unbound. Monday Night War pack
  assets (WCW Thunder '98 arena, Michaels DX / Macho Man '98 / Piper '98
  attires) not verified held. Crowd rows are labelled placement, no source
  seat transforms held (`main.gd:11-13`).
- Fix now: this registry records the stale-doc correction + exact queue below.
  Helper/bf01 fixes need the readable-copy supply; no guessed values shipped.
- Queue (exact): readable own-copy `bakedfile01.cak` + Oodle + Aurora + key →
  decode to `assets/moves/2k26/clips-animit/` + `pairs-animit/`, rebind
  `move-bank-index.json`; helper curves → `main.gd` helper section, re-gate
  collision/mesh-integrity. Cake/Tribute route is PC/Patreon, does not read Xbox.

### 2. GTA VI Ultimate (Xbox) — HONEST ZERO on meshes/clips, reference only
- Held: saves/layout/catalogue/schema only (Save Garage slot SARC0014,
  `mhvnsnt/chimera-save-garage`). 0 RAGE code, 0 meshes, 0 animation clips.
  Never claim otherwise (XBOX5 doc §2; inventory xbox REPORT §2).
- Wired where: only as an honest-state comment in the facing law,
  `match.gd:964-966` ("GTA held = saves/schema only… no values invented").
  Tool pins wired: openRAGE `e4515d12…` + awesome-gta6 index `cd6ec602…`
  in `tools/xbox5/fetch_tools.sh`.
- Broken/unwired: everything asset-side — no RPF9 archives, no executable,
  so no map/peds/clips/lighting can be wired. Not a code defect; a supply fact.
- Fix now: three verified tool pins recorded in `registry.json` beside this
  file (SixNG `cee1b17a…`, PercyStar `27e8eac9…`, Percy6Stars `50f334c4…`,
  from inventory xbox REPORT) ready to add to `tools/xbox5/fetch_tools.sh`.
- Queue (exact): readable own-copy RPF9 archives + executable → first test one
  RPF9 TOC read (openRAGE/SixNG), then Leonida placements/lighting reference
  into arena dressing, gated. Until then save/layout route only.

### 3. UFC 6 Ultimate (Xbox) — NOTHING HELD, route unverified
- Held: no UFC retail files verified in repos (XBOX5 doc §1). 0 paths wired.
- Wired where: honest-state comment only, `match.gd:964-966` ("UFC none held").
  Generic Frostbite pins in `tools/xbox5/fetch_tools.sh`: Frostbite-Scripts
  `a07ee6d3…`, FMT.Releases `c88320fd…`, FrostyToolsuite `4390a9be…`.
  FMT supported-games table lists no UFC title — route UNVERIFIED, labelled so.
- Broken/unwired: skeleton_fighter_male, fighter MeshSets, strike/grapple EBX,
  octagon, textures — none held. ResHax UFC 6 tools are PS5-dump tools; they
  do not read the owner's Xbox install, Xbox compatibility unverified.
- Fix now: none possible in-repo beyond this honest registry entry; no fake
  UFC values anywhere in match/physics source (grep this lane: only the
  honest-state comment matches `ufc`).
- Queue (exact): owned-copy dump → `toc_ufc6`/`Fb_ufc6_mesh` first test =
  skeleton + one MeshSet + texture unswizzle, clean-model gate before batch.
  Reference only for striking/contact; never touches Bannon models directly.

### 4. WWE 2K25 (Xbox) — 1 GLB held, unwired
- Held: `assets/models/2k25/big_top_tanner/big_top_tanner_default.glb`
  (directory listing this lane: exactly 1 file) + a 2K25 GLB under 2k26
  (XBOX5 doc §4). No pac/cak bank held.
- Wired where: nowhere in playable source — grep of match/main/mendo/prep
  source this lane: zero `2k25` matches. Backporter pin (above) documents
  2K25 skeleton/material format in reverse.
- Broken/unwired: held GLB is inventory, not a wired arena/roster piece.
- Queue: behind 2K26 bf01; then pac/cak roster/arena/animation backfill via
  Cake/Tribute on a readable copy. Wire big_top_tanner only with a named
  arena-preset slot + gate, not as decoration guesswork.

### 5. WWE 2K24 (Xbox) — 1 GLB held, unwired
- Held: `assets/models/2k24/sky_bridge/sky_bridge_default.glb` (exactly 1
  file, listing this lane). No pac/cak bank held.
- Wired where: nowhere in playable source (zero `2k24` matches, same grep).
- Queue: after 2K25. TRIBUTE 2K24/CakeTools 24 route on readable copy only.

### 6. TEKKEN 7 (Steam) — banks HELD in sister repos, ZERO clips wired in Bannon
- Held: `mhvnsnt/game-reverse-engineering` `teardown/tkdata/mothead/mask/`
  58 `*rotsm.arc` (~358 MB) + 57 `*mot.bin` move tables; throw-pair/receiver
  tools in `mhvnsnt/western-heart` `tools/anim/` (109 entries, 47 `t7_*`);
  stage/character uassets + 200 customization GLBs (TEKKEN_GTA index §1,
  live-verified Dec 20). In Bannon-game: parts catalogs only,
  `assets/creation/western-heart/parts/tekken7/` (7 entries incl. CATALOG.json,
  listing this lane).
- Wired where: no Tekken strike/throw clip in godot-proof (zero `tekken`
  matches in match/main/mendo/prep grep this lane). This is the fastest real
  win: held + decoded, wiring gap only.
- Broken/unwired: 0x64-compressed clips pose crumpled (King bank 1,031×0x64
  vs 123×0xC8) — joint-frame fix before those ship; 23-bone clips, no finger
  bones (file-proven limit). Ship clean 0xC8 subset first, models-clean gate.
- Queue (exact): new `tools/godot-proof/prep_tekken_clips.py` beside
  `prep_match_clips.py`, retarget to Bannon/Viper rig in `main.gd`, strike/
  combo states in `match.gd`, own bank beside `assets/moves/2k26/` (never
  merged into the 2K26 index; file-given Tekken names stay Tekken). Tool pins
  already landed Dec 20: FModel `f0206ee3…`, UEViewer `a0bfb468…`,
  Tekken-7-Extracting-Packing-Tools `46849c47…`.

### 7. WWE 2K22 (Steam) — inventory/materials data + pilot fetched, geometry unconverted, gate FAIL honestly
- Held: old Bannon `alt-sources/wwe2k22/` 11,931 files / 5.701 GB (steam
  REPORT). In Bannon-game: `assets/data/wwe2k22/materials.json` (936,503 B,
  806 `.mtls` parsed) + `inventory.json` (76,493 B; 478 folders / 5,751 files
  / 1.88 GB) — sizes re-verified by listing this lane.
- Refresh `e015e19` (2026-12-21): 45-file pilot fetched magic-verified from
  archive `alt-sources/wwe2k22/` (5 `MDL!` / 27 `TEX!` / 6 `MTLs`, 12,491,280 B;
  `assets/data/wwe2k22/fetch_manifest_pilot.json`,
  `docs/WWE2K22_MDL_TEX_PILOT_2026-12-21.md`). Zero files converted, no
  CakeTools copy held, convert/gate FAIL loud honestly — no faked GLB,
  arena candidates 0. Pilot binaries stay in archive/local fetch, not
  committed until converted GLB + gate pass.
- Wired where: data only; zero `2k22` matches in playable source grep.
  `.mdl` geometry + `.tex` textures NOT converted — that is the break.
- Queue (exact): verified CakeTools/`io_wwe_mdl` copy + documented
  invocation → convert belt pilot first (textures held) via CakeView-class
  route, GLB + clean gate, then batch into roster/attire/props/arena
  presets. No guess-decode.

### 8. WWE 2K20 (Steam) — NOTHING held, nothing wired
- Held: none verified (steam REPORT: gap year; 2K19 + 2K22 banks held, 2K20
  is not). 0 paths in tree per needs REPORT.
- Wired where: nowhere (zero `2k20` matches in playable source grep).
- Queue (exact): readable own-copy install → CakeTools AlphaPreview
  `nothanley/CakeTools-AlphaPreview` `c74b7a1e…` → bakedfile index manifest
  first, then 1 arena + 1 entrance (.acts/.evd) pilot. Dedupe vs
  2K19/2K22/2K26 by file-given name/hash before any wiring.

### 9. WWE 2K19 (Steam) — arenas wired in presets, roster/moves unwired
- Held: 7 arena GLBs + 102 texture PNGs + 8 stats.json (41.1 MB, steam
  REPORT); `assets/reference/wwe2k19/` (glb/ + textures/, listing this lane);
  referee_00_2019 is the live corner referee (`main.gd:9`).
- Wired where: 4 arena presets RAW/SMACKDOWN/WRESTLEMANIA/NXT_2K (steam
  REPORT, ARENA_2K19_BATCH1/2 docs); referee in playable match (`main.gd:9`,
  `match.gd:199` visuals load). Zero `2k19` string matches in match/main —
  wiring is by asset path, not title string; stated honestly.
- Broken/unwired: full roster pac/ch conversion, move/animation bank,
  remaining arenas/props, play proof for the presets.
- Queue (exact): 2KLive/Genesis v1.1.4 pin (steam REPORT) → 1 held pac/ch
  YOBJ→GLB pilot with weights vs existing retarget pilot, then batch.

### 10. Wrestling Empire (Steam) — census + 393 known move ids wired, gate 15/15, AI/clip values not held
- Held: old Bannon raw Unity install v1.77, 319 files / 0.429 GB; in
  Bannon-game 1,444 paths (audio 358, images 994, props 90, data 2, needs
  REPORT); `assets/data/wrestling-empire/main_census.json` (67,492 B, listing
  this lane; 19,453 objects, 238 Assembly-CSharp MonoScript entries = 146
  unique classes — audit correction `e012209`/`5da8aa9`, AnimationClip 67
  not curve-extracted).
- Wired where (refresh `5da8aa9`, Pilots lane 1/4 v2, gate 15/15 PASS):
  393 known WE move ids wired — `assets/data/we/moves.json` 387 moves
  (ids 208–1366 unique, defaultRange 8.0, 40 with range field; source as
  stated in file: WE v1.77 move database decompiled from
  Assembly-CSharp.dll) + `assets/data/godwithin/we-v180-moves.json` 6
  further v1.8.0 ids (369, 370, 442, 669, 670, 671) absent from
  moves.json; `validateMoveTable`/`moveById` in
  `src/modules/BANNON_WE_LOGIC_PILOT.js`, gate `tools/pilots/pilots_gate.py`
  15/15, evidence `docs/PILOTS_WE_GB_2026-12-21.md` +
  `assets/data/wrestling-empire/logic_pilot.json`. Paired Execute/Receive
  slots [1-11,13] wired file-proven; slot 12 absent UNKNOWN, refused.
  `assets/data/cpu_logic/*` is Fire Pro-model with Bannon percentages —
  excluded from WE, never counted as WE logic. Match AI in godot-proof is
  still ours ("simple by design", `match.gd:37-40`); controller icons held
  in tree if glyphs wanted (needs REPORT).
- Broken/unwired / not held: WE AI selection weights, reversal
  probabilities, MonoBehaviour field values, AnimationClip curves — none
  held, none claimed; caller supplies slot, pilot never guesses a weight.
  Logic/table reference only, never Bannon animation source.
- Queue (exact): UnityPy/AssetRipper on held v1.77 tree (in-repo, no
  download) → AnimationClip curves + MonoBehaviour logic manifest →
  AI/reversal windows in `match.gd` + `src/modules/BANNON_MENDO_REVERSALS.js`,
  labelled file-proven vs ours.

### 11. Fire Pro Wrestling World (Steam) — audio/images converted, logic unwired
- Held/converted: theme music 60 ogg + `registry.json` in
  `assets/audio/firepro/theme_music/` (61 entries, listing this lane);
  firepromoter 66 PNG + `registry.json` in `assets/images/firepro/firepromoter/`
  (67 entries). Source 7,808 files / 5.06 GB; unconverted: voices 5,030
  bundles, njpw_story1 2,345 files, main data 233 files / 3.95 GB.
- Wired where: converted media in tree; zero `firepro` matches in playable
  source grep — not yet in match audio/logic. 2D sprites are reference only,
  never Bannon 3D models (2D is 2D law).
- Queue (exact): voices batch next (proven UnityPy/FMOD route), then
  resources.assets CPU-logic census → `assets/data/firepro/` → AI pacing
  reference in `match.gd` / reversals module.

### 12. Gang Beasts (Steam) — raw install held in archive, ZERO wired
- Held: old Bannon `alt-sources/gang-beasts/` v1.27, 204 files / 1.313 GB
  (.bundle 99, .dll 16, .resS 3), not extracted (steam REPORT). 0 paths in
  Bannon-game tree (needs REPORT).
- Wired where: no physics values wired — zero `gang` matches in playable
  source grep. Refresh `e012209`: census/schema/tooling landed
  (`assets/data/gang-beasts/held_census.json`, `census_schema.json`,
  `tools/pilots/gang_beasts_census.py`, ready-to-run zero-download,
  objects=null UNKNOWN never 0-by-guess; extraction not yet run, held
  copy not in this repo). ESTIMATE labels preserved exactly (all 8
  surfaces stay ESTIMATE until a value is read from a held file).
  Receiving modules exist: `src/modules/BANNON_ACTIVERAGDOLL.js` (111,313 B),
  M-Endorphin surfaces/variants, `tools/godot-proof/mendo_physics.gd`.
  Note: `BANNON_WH_GRABHOLD.js` / `BANNON_PPP_XPBD.js` are intentional
  stand-down stubs (live copies inside `BANNON_ARENA_2K26.js`, per their
  header comments) — not broken wires.
- Broken/unwired: every physics value is still ESTIMATE —
  `src/modules/BANNON_MENDO_SURFACES.js:3,10-17` (all surfaces
  provenance ESTIMATE), `mendo_physics.gd:5-6,16-38` same. No retail
  ragdoll/grab parameters held from any owned game yet.
- Queue (exact): AssetRipper inventory of held v1.27 bundles → character
  prefab physics manifest (file-given numbers only) → relabel ESTIMATE only
  where file-proven in surfaces/variants + `mendo_physics.gd`; grab struggle
  → `match.gd` grapple state. Jelly deformation never touches Bannon models
  (models-stay-clean law). IL2CPP route: MelonLoader/Cement/GBMDK pins in
  steam REPORT; BepInEx only for old Mono builds.

## Defects found this audit (ranked)
1. Helper drive values missing → elbow crush 0.813 (`main.gd:73-76`). Needs bf01/helper supply.
2. Tekken banks held/decoded but 0 clips wired — fastest win, wiring only.
3. All surface/variant physics values ESTIMATE (`BANNON_MENDO_SURFACES.js:3`) — Gang Beasts held tree is the in-repo fix path.
4. 2K22 `.mdl`/`.tex` unconverted (45-file pilot magic-verified, gate FAIL, `e015e19`); 2K20 nothing held; 2K25/2K24 single GLBs unwired.
5. Wrestling Empire AI weights/reversal probabilities/clip curves not held (393 move ids wired, gate 15/15, `5da8aa9`); Fire Pro logic + voices unwired despite held trees; 2K22 pilot gate FAIL honestly, zero converted (`e015e19`).
6. Stale doc line: needs REPORT "94 flat meshes" superseded by textured shell (`main.gd:13-16`). Corrected here; source wins.
7. Internal, no owned game unblocks: orbit proof rerun, controls layout restore (needs REPORT) — unchanged by this lane.

## Fixed this lane (additive, zero deletions)
- This matrix + `registry.json` (machine-readable per-title held/wired/broken/
  queue + the three GTA tool pins ready for `tools/xbox5/fetch_tools.sh`),
  so no agent re-guesses wiring state or re-presents GTA/UFC as held.
- Nothing else was safely fixable in-repo without executing unreviewed code
  or inventing values; every other fix is queued above with its exact supply.
