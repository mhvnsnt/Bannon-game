# Bannon needs audit — which owned-game material unblocks Bannon next (2026-12-21)

Repo checked live via `gh api`: `mhvnsnt/Bannon-game` main `17b449d`
("Xbox owned five: UFC6/GTA VI/2K26 MNW/2K25/2K24 routes…"), 20,009 paths in tree.
Not pushed anywhere; this report is local only.

## State taken as given / verified in tree

- Godot playable match: `tools/godot-proof/` (`match.gd`, `main.gd`, `match.tscn`,
  `prep_clips.py`, `prep_match_clips.py`, `mendo_physics.gd`, gates:
  `match_gate.py`, `orbit_gate.py`, `collision_gate.py`, `route_gate.py`,
  `mesh_integrity_gate.py`, `arena_shell_gate.py`, `sentinel_gate.py`).
  Flow per `tools/godot-proof/INTEGRATE_B_DEC20.md`: bell → free → punch →
  collar-elbow grapple (motion 101) → chokeslam → down/getup (motion 70) →
  Viper chokeslam → pin cover (motion 153) → referee count → win/rematch.
  Match gate PASS 1,693 frames; AI "simple by design" (strike/grapple/throw cycle).
- Move bank: bound 7,098/14,999 records, 4,426/8,168 motions.
  In tree: `assets/moves/2k26/clips-animit/` 5,802 files, `pairs-animit/` 217,
  `assets/moves/2k26/move-bank-index.json`, `bank-decode-ranked.json`.
- M-Endorphin: wireable 2,315/2,479 (gate-verified; 143 gate-fail + 8 unknown
  quarantined, clip_missing 0 — `docs/MENDO_PULL_dec20.md`). Modules in tree:
  `src/modules/BANNON_MENDO_{REGISTRY,VARIANTS,REVERSALS,TIRED,SURFACES}.js`,
  ported to `tools/godot-proof/mendo_physics.gd`. Surface friction/restitution
  and reversal/stamina thresholds are labelled ESTIMATE/ours — no retail values held.
- Named defects: orbit proof owed; helper elbow crush min 0.813 in throw
  (`main.gd`: "2K26 helper drive values are not held; helpers follow parents at
  rest local"); controls layout restore owed (`match.gd` is keyboard J/K/I/U/O/L/R/P
  + clickable HUD buttons, no sticks/original layout); bf01 motion banks owed
  (`bakedfile01.cak` + Oodle + Aurora + key not held —
  `docs/PHYSICAL_OWNED_FETCH_ROUTES_2026-12-20.md`).

## Two defects no owned game unblocks — do these internally, in parallel, first

| Defect | Why no game helps | Exact target |
|---|---|---|
| Orbit proof owed | Gate already written and stricter than the one that mismeasured (60 Hz, every frame, blends included, dot<0.85 / >25°/s / >40° segment travel FAIL). It needs a rerun + eye-check, not material. | `tools/godot-proof/orbit_gate.py` against current `match.gd`/`main.gd` telemetry; `run_route_gate.sh` |
| Controls layout restore | Original on-screen layout (buttons/sticks/joysticks) is Bannon's own HUD. Wrestling Empire controller icons are already in tree (`assets/images/wrestling-empire/sprites/Controller_Icon*.png`) if glyphs are wanted, but layout/input mapping is ours. | `tools/godot-proof/match.gd` HUD button block (~line 433) + input block (~lines 1048–1211); HUD names/bars/labeled buttons stay, text dumps stay off |

## Ranked: owned-game material by unblock value for Bannon

Ranking rule: (a) closes a named defect or the bound-count gap, (b) material
already held/decoded beats material behind an unreadable console install,
(c) source-exact animation/physics beats logic reference, (d) nothing that
breaks models-stay-clean (reference only where noted).

| # | Owned game | What it unblocks | Already in Bannon-game tree (verified) | Exact wiring target | Blocker / honest limit |
|---|---|---|---|---|---|
| 1 | **WWE 2K26 Monday Night War (Xbox)** | The biggest gap: bf01 motion banks → bound 7,098/14,999 records and 4,426/8,168 motions; **helper-bone drive values → elbow crush 0.813**; MNW pack (WCW Thunder '98 arena, '98 attires) → arena shell (94 flat meshes) | 6,758 paths matching `2k26`; clips-animit 5,802 + pairs 217; `tools/godot-proof/unpack_bf01_shell.py`; `docs/evidence/next-2026-12-20/bf01-shell-route.json`; route + tool pins in `docs/XBOX5_OWNED_ROUTES_2026-12-20.md` §3 | Decode bf01 → `assets/moves/2k26/clips-animit/` + `pairs-animit/`, rebind in `move-bank-index.json` (rank via `bank-decode-ranked.json`); helper curves → `tools/godot-proof/main.gd` helper section (replace rest-local follow), re-gate `collision_gate.py --arm-volume` + `mesh_integrity_gate.py`; new match clips via `prep_match_clips.py` → `match.gd` | Xbox install is not readable on this machine; route is CakeTools/CakeView 26 + Tribute 26 community tooling on a readable copy. Highest value, not fastest. |
| 2 | **TEKKEN 7 (Steam)** | Strike depth the match lacks (combo slot is one Bionic Elbow, motion 50769): paired strike/throw + receiver tracks, King chain throws, hit reactions — real paired data, not invented | Only parts catalogs in Bannon-game (187 `tekken` paths, `assets/creation/western-heart/parts/tekken7/` etc.), **no strike clips wired into godot-proof**. But banks already held: `mhvnsnt/game-reverse-engineering` `teardown/tkdata/mothead/mask/` 58 `*rotsm.arc` (~358 MB) + 57 `*mot.bin` move tables; throw-pair export tools in `mhvnsnt/western-heart` `tools/anim/` (`t7_throw_pairs_export.py`, `t7_hit_reaction_bake.py`, …) per `docs/TEKKEN_GTA_LAWFUL_FETCH_INDEX_2026-12-20.md` | New `tools/godot-proof/prep_tekken_clips.py` beside `prep_match_clips.py` (FK pattern from `tools/2k26-strikes/fk_strikes.cjs`); retarget to Bannon/Viper rig in `main.gd`; add strike/combo states in `match.gd`; register as its own bank beside `assets/moves/2k26/` — do not merge into the 2K26 index (file-given names stay Tekken) | **Fastest real win: already held and decoded, wiring gap only.** Limits are file-proven: 23-bone clips, no finger bones; 0x64-compressed clips pose crumpled (King bank 1,031×0x64 vs 123×0xC8) — ship 0xC8/clean subset first, joint-frame fix before the rest. Models-clean gate decides. |
| 3 | **WWE 2K19 / 2K22 / 2K20 (Steam)** | Readable PC installs = extraction route we can actually run; older-bank moves/referee/crowd/arena textures; a second source for helper/rig curves if 2K26 bf01 stalls; arena shell textures (94 flat) | 2K19: 255 paths (arena batches, retargeted lanes — `docs/ARENA_2K19_BATCH1/2`, `LANE4_RETARGETED_2K19`). 2K22: 25 paths; materials/inventory only (806 `.mtls` → `assets/data/wwe2k22/materials.json`, `inventory.json` 5,751 files); `.mdl`/`.tex` geometry+textures **not** converted. 2K20: **0 paths**, nothing wired | 2K22 `.mdl`/`.tex` conversion → arena texmap, gate `tools/godot-proof/arena_shell_gate.py`; any recovered clips → `prep_match_clips.py` → `match.gd`; helper curves → `main.gd` as #1 fallback. Order inside the trio: 2K19 (most wired) → 2K22 (inventory done) → 2K20 (verify install readability first, no wiring exists) | Steam install readability on this machine still to be proven per title; 2K22 geometry needs CakeView-class route, not guessed decode (per `docs/WWE2K22_HFF_BATCH_2026-12-15.md`). |
| 4 | **Gang Beasts (Steam)** | Active-ragdoll/grab physics reference: joint-drive behaviour, grab-hold struggle (collar-elbow tie-up feel), limp/knockout transitions — parameter reference to replace ESTIMATE labels | **0 paths in tree** — nothing pulled, no census. Bannon already has the receiving modules: `src/modules/BANNON_ACTIVERAGDOLL.js`, `BANNON_WH_RAGDOLL.js`, `BANNON_WH_GRABHOLD.js`, `BANNON_PPP_XPBD.js`, `tools/godot-proof/mendo_physics.gd` | Census/extract parameters → `assets/data/gang-beasts/` (new, mirroring `assets/data/wrestling-empire/` pattern); values → `src/modules/BANNON_MENDO_SURFACES.js`/`BANNON_MENDO_VARIANTS.js` + `mendo_physics.gd`, each relabelled from ESTIMATE only where file-proven; grab struggle → `match.gd` grapple state | Reference only — jelly-body deformation must never touch Bannon models (models-stay-clean law). Doesn't close any named defect; M-Endorphin's remaining 164 quarantined rows are gate-fails, not missing physics params. Extraction route unverified until tested on the owned install. |
| 5 | **Wrestling Empire (Steam)** | Move/match **logic**: match flow, AI offence selection, reversal timing, booking/roster systems — the Godot AI is "simple by design" and reversal thresholds are ours | 1,444 paths: audio 358, images 994, props 90, data 2. Census done (`assets/data/wrestling-empire/main_census.json`: 19,453 objects, 238 Assembly-CSharp classes incl. Match/Anims/Characters, AnimationClip 67 **not** curve-extracted) — `docs/WE_MAIN_SYSTEMS_2026-12-15.md` | Logic reference → `match.gd` AI state machine + `src/modules/BANNON_MENDO_REVERSALS.js` windows (label file-proven vs ours); AnimationClip 67 curve extraction only if a logic state needs a placeholder — never as Bannon animation source (fidelity far below 2K26/Tekken) | Already mostly converted; remaining value is reading logic, not assets. Low ceiling, low effort. |
| 6 | **Fire Pro Wrestling World (Steam)** | CPU logic / match pacing: timing-based grapple, edit logic, match-flow pacing — reference for AI and reversal windows | 133 paths: theme music 60/60 + firepromoter images 66/66 converted (`assets/audio/firepro/`, `assets/images/firepro/`). Main data unconverted: `FireProWrestlingW_Data` 233 files / 3.95 GB, voices 5,030 bundles, story 2,345 files (`docs/FIREPRO_BATCH_2026-12-15.md`) | Census main data (UnityPy, same route as WE) → `assets/data/firepro/`; logic findings → `match.gd` AI + `BANNON_MENDO_REVERSALS.js` | 2D sprite game: zero animation value for the 3D match. Less converted than Wrestling Empire, so it ranks below it for the same logic payoff. |
| 7 | **UFC 6 Ultimate (Xbox)** | Striking/contact-ragdoll reference (Real-Time Contact), universal fighter skeleton, octagon — in theory | **0 paths in tree**, no retail files held. Route documented only: Frostbite, ResHax PS5 dump tools (`toc_ufc6.exe`, `Fb_ufc6_mesh.exe`, `skeleton_fighter_male.ebx`), FMT/Frosty pins unverified for UFC (`docs/XBOX5_OWNED_ROUTES_2026-12-20.md` §1) | If a readable dump of the owned copy ever exists: skeleton/strike EBX → reference beside `tools/2k26-strikes/`; contact windows → `BANNON_MENDO_VARIANTS.js` | Xbox install unreadable here; every route unverified until tested. Highest effort, reference-only payoff. Do not spend a lane on it before #1–#3. |
| 8 | **GTA VI Ultimate (Xbox)** | Environment/lighting/crowd reference for arena presentation — eventually | 3 `gta` paths in tree; held = saves/layout/catalogue/schema only, **0 RAGE meshes/clips** (Save Garage, `mhvnsnt/chimera-save-garage`) | Future: Leonida placements/lighting reference → arena dressing in `tools/godot-proof/main.tscn`/`match.tscn`, gate `arena_shell_gate.py` | Needs readable own-copy RPF9 archives; Xbox install not readable. Unblocks nothing in the playable match today. (High value for So Real/God Molecule — not Bannon.) |

## Bottom line

1. **Internal first (no material needed):** orbit-gate rerun + controls-layout
   restore in `tools/godot-proof/` — these are the playable-match defects the
   owner can see.
2. **Fastest owned-material win:** TEKKEN 7 strikes/throws — banks and pairing
   tools already held, only the `prep_tekken_clips.py` → `match.gd` wiring is
   missing. Ship the clean (0xC8) subset behind the models-clean gate.
3. **Biggest unblock:** WWE 2K26 bf01 — closes the bound-count gap and the
   helper elbow crush 0.813 in one pull, but waits on a readable-copy route;
   WWE 2K19/2K22 Steam installs are the runnable fallback for helper curves
   and arena textures.
4. Gang Beasts / Wrestling Empire / Fire Pro are physics-and-logic reference
   (in that order); UFC 6 and GTA VI are documented routes with no readable
   material and should not consume a Bannon lane yet.
