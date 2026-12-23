# Tripo model inventory — every model in Bannon made with Tripo

Date: 2026-11-23. Owner-confirmed: **“Triple 3D” is Tripo** — models made with
**Tripo AI / Tripo3D Studio**. The owner says it “Triple” because he talks to us
with speech-to-text; every document here says **Tripo**, not “Triple”.

In plain words: these are the owner’s own original characters — the people from his
books — made with Tripo AI. A raw Tripo model is a **statue**: it looks great
standing still, but it has **zero skinned bones** inside it, so it cannot move,
fight, or play. They are being upgraded to the 2K26 rig (175 joints) one character
at a time, BANNON first — see the plan in `~/workspace/bannon-models-2k26-level.md`
(record `bannon-models-2k26-level.md`). Original attires stay Tripo models; later
attires may be built from 2K26 Create-A-Superstar templates, only if the owner picks
them. Nothing here is replaced. No agent should ever have to ask the owner again
which models are Tripo — this file is the answer.

## Counts — what is verified, what is still owed

| Where | Tripo (documented) | Unknown | Not Tripo | Measured |
|---|---|---|---|---|
| `assets/models/` top level (135 .glb, identical on main + `muse/web-upgrade`) | 52 | 82 | 1 | 3 of 134 |
| `assets/characters/` attires (import log, 2026-11-19) | 67 | 0 | 2 | 0 of 67 |
| **Total Tripo-confirmed files (tables above)** | **119** | — | — | **3 of 119** |

Plus one more Tripo file named only in `src/data/model_sources.json` (§2):
`assets/characters/pablo/pablo_minotaur.glb` — **120 Tripo-confirmed files in all.**

**Measured so far: 3 files. Still owed: 199 files** (49 Tripo top-level + 82 unknown top-level + 68 attires incl. pablo_minotaur). The connector withholds binary downloads and this lane cannot use a browser, so the remaining 199 are measured by browser download in batches — the batch list is in §4. The earlier “500k+ tris” claim does NOT hold for the three measured (all ~18k tris); do not repeat it for the rest — measure, don’t assume.

Enumeration caveat (honest): the full tree under `assets/models/` was only partly
listed — a GitHub rate limit (HTTP 429) stopped the walk after ~240 calls, and 14
top-level directories were never attempted. The 328 (main) / 453 (web) .glb counts
for the whole tree are lower bounds. The 135 top-level count is complete and verified
on both branches. The owed directories are listed in §6.

## 1. `assets/models/` top level — all 135 files

Provenance rule: **TRIPO** only if the file is named in
`assets/models/CANON_MODELS.md` (the identity manifest) or is a `_repaired` /
`_rigready` / `_rig28` / `_skinned` / `_v2` derivative of a named Tripo base.
**UNKNOWN** means no repo doc names it as Tripo — it is not a guess, and it is not
a “no”. Most UNKNOWN files will resolve when parsed: real Tripo exports carry
`tripo_` material/mesh names (e.g. `tripo_material_386f14fb-…`). **NOT TRIPO** is
stated by a repo doc.

| File | Provenance | Measured | Note |
|---|---|---|---|
| `assets/models/AARON_RUBEN.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/ATLAS_VANCE_rigged.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/BANNON.glb` | TRIPO | YES — see §4 | Named in assets/models/CANON_MODELS.md. |
| `assets/models/BANNON_muscular.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/BANNON_muscular_rig28.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/BANNON_muscular.glb. |
| `assets/models/BANNON_muscular_rigready.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/BANNON_muscular.glb. |
| `assets/models/BANNON_muscular_skinned.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/BANNON_muscular.glb. |
| `assets/models/BANNON_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/BANNON.glb. |
| `assets/models/BANNON_rigged.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/BANNON.glb. |
| `assets/models/BRUTUS.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/BRUTUS_repaired.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/CAIN_ELIAS_gear.glb` | TRIPO | YES — see §4 | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CAIN_ELIAS_gear_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CAIN_ELIAS_gear.glb. |
| `assets/models/CAIN_ELIAS_godwithin.glb` | UNKNOWN | owed | Cain God Within attire is documented Tripo in the import log (Drive Tripo, rigged) — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CAIN_ELIAS_godwithin_repaired.glb` | UNKNOWN | owed | Cain God Within attire is documented Tripo in the import log (Drive Tripo, rigged) — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CAIN_ELIAS_ring.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CAIN_ELIAS_ring_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CAIN_ELIAS_ring.glb. |
| `assets/models/CAIN_ELIAS_snakeskin.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CAIN_ELIAS_snakeskin_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CAIN_ELIAS_snakeskin.glb. |
| `assets/models/CIPHER.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CIPHER_feral.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CIPHER_feral_v2.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER_feral.glb. |
| `assets/models/CIPHER_minion.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CIPHER_minion_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER_minion.glb. |
| `assets/models/CIPHER_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER.glb. |
| `assets/models/CIPHER_rigged.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER.glb. |
| `assets/models/CIPHER_rigged_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER.glb. |
| `assets/models/CIPHER_rigged_rig28.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CIPHER.glb. |
| `assets/models/CODY_gear.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CODY_gear_rig28.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CODY_gear_rigready.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CODY_gear_skinned.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/CODY_sober.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CODY_sober_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CODY_sober.glb. |
| `assets/models/CODY_stressed.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/CODY_stressed_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/CODY_stressed.glb. |
| `assets/models/ECHO.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/ECHO_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ECHO.glb. |
| `assets/models/EDWIN_KENNEDY.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EDWIN_KENNEDY_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EDWIN_KENNEDY_unchained.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EDWIN_KENNEDY_unchained_rig28.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EDWIN_KENNEDY_unchained_v2.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EL_TORO_DE_ORO.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/EL_TORO_DE_ORO_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/GOLEM_rigged.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/HALL_NIGHTER.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/HALL_NIGHTER_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/HALL_NIGHTER.glb. |
| `assets/models/HOLLOW.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/HOLLOW_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/JAGER.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/JAGER_beard.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/JAGER_beard_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/JAGER_coat.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/JAGER_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/KAGE_rigged.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/KOBRA.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/MAIME.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/MAIME_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/MAIME.glb. |
| `assets/models/MAIME_tattered.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/MASTER_SENSEI.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/MASTER_SENSEI_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/MASTER_SENSEI_rose.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/MASTER_SENSEI_rose_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/MORTUS_rigged.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/NPC_FINXSSE.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/NPC_FINXSSE_repaired.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/ONYX.glb` | TRIPO | YES — see §4 | Named in assets/models/CANON_MODELS.md. |
| `assets/models/ONYX_corset.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/ONYX_corset_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_corset.glb. |
| `assets/models/ONYX_corset_rig28.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_corset.glb. |
| `assets/models/ONYX_corset_rigready.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_corset.glb. |
| `assets/models/ONYX_corset_skinned.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_corset.glb. |
| `assets/models/ONYX_rig28.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX.glb. |
| `assets/models/ONYX_rigready.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX.glb. |
| `assets/models/ONYX_skinned.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX.glb. |
| `assets/models/ONYX_straightjacket.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/ONYX_straightjacket_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_straightjacket.glb. |
| `assets/models/ONYX_street.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/ONYX_street_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/ONYX_street.glb. |
| `assets/models/O_GODD_DAMME_rigged.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/PABLO.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PABLO_blackreign.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PABLO_blackreign_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PABLO_goldenbull.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PABLO_goldenbull_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PABLO_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/PERK_SPANGLED_rigged.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/RONIN_rigged.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/SOMBRA_NEGRA.glb` | NOT TRIPO | owed | Import log rejected list: "already in Bannon; non-Tripo base". |
| `assets/models/STAN_COMBS_gear.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/STAN_COMBS_gear_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/STATIC.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/STATIC_alt.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/STATIC_alt_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/STATIC_alt.glb. |
| `assets/models/STATIC_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/STATIC.glb. |
| `assets/models/STICKUP.glb` | TRIPO | owed | Named in assets/models/CANON_MODELS.md. |
| `assets/models/STICKUP_HQ.glb` | UNKNOWN | owed | STICKUP.glb is documented Tripo (Batch 2); this variant file is not named in CANON_MODELS.md. |
| `assets/models/STICKUP_repaired.glb` | TRIPO | owed | Derivative of documented Tripo base assets/models/STICKUP.glb. |
| `assets/models/STICKUP_v3.glb` | UNKNOWN | owed | STICKUP.glb is documented Tripo (Batch 2); this variant file is not named in CANON_MODELS.md. |
| `assets/models/STONE_CORE_rigged.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/TARZANIAN_DEVIL_dec.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TARZANIAN_DEVIL_dec_rig28.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TARZANIAN_DEVIL_skinned.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN_unmasked.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN_unmasked_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN_v2.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN_white.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TITAN_white_v2.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_suit.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_suit_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_tights.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_tights_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_trunks.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TRIPLE_XXX_trunks_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TYNESHIA.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TYNESHIA_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TYNESHIA_street.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/TYNESHIA_street_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/VIPER.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/WILDEBEEST_rigged.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/WRECK_PATTERSON.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_attire2.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_attire2_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_attire3.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_attire3_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_godwithin.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/WRECK_PATTERSON_godwithin_repaired.glb` | UNKNOWN | owed | Same character’s attires are documented Tripo in the import log — this top-level file itself is not named in CANON_MODELS.md. |
| `assets/models/ZEPHYR_rigged.glb` | UNKNOWN | owed | Game-only fighter (VIPER/KAGE/BRUTUS/ZEPHYR/MORTUS/RONIN/TITAN/GOLEM); generation path not established (docs/MODEL_GEN_STATUS.md). |
| `assets/models/wrestler_base.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/wrestler_base_rig28.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |
| `assets/models/xbot.glb` | UNKNOWN | owed | Base/test mesh; no Tripo documentation in any repo doc. |

## 2. `assets/characters/` — Tripo attires (import log, 2026-11-19)

67 Tripo-derived attires across 30 characters, 50 already rigged (Mixamo-style), 17 static and needing a rig. Each row is a file the owner imported from his other repos (western-heart, AshLanev2, drive-storage). “Tripo material” is what the log’s Notes column says.

| Character | File | Attire | Rig | Size | Measured |
|---|---|---|---|---|---|
| Cain Elias | `assets/characters/cain_elias/cain_elias_attire01.glb` | WH Tripo attire 1 (rigged) | 50-joint Mixamo-style names (Hips/Spine/LeftArm...) | 27.6 MB | owed |
| Cain Elias | `assets/characters/cain_elias/cain_elias_attire02.glb` | WH Tripo attire 2 (static) | none (static mesh; needs auto-rig) | 21.9 MB | owed |
| Cain Elias | `assets/characters/cain_elias/cain_elias_attire03.glb` | Ring / entrance / cutscene gear (Drive Tripo, rigged) | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.5 MB | owed |
| Cain Elias | `assets/characters/cain_elias/cain_elias_attire04.glb` | Snakeskin attire (Drive Tripo, rigged) | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 9.3 MB | owed |
| Cain Elias | `assets/characters/cain_elias/cain_elias_attire05.glb` | God Within enforcer (Drive Tripo, rigged) | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.8 MB | owed |
| Edwin J. Kennedy | `assets/characters/edwin_kennedy/edwin_kennedy_attire01.glb` | Unchained (chains) attire 3 | 52-joint Mixamo-style names (Hips/Spine/LeftArm...) | 14.0 MB | owed |
| Edwin J. Kennedy | `assets/characters/edwin_kennedy/edwin_kennedy_attire02.glb` | Ring attire 1 "Mustached Mogul" | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 7.9 MB | owed |
| Jager | `assets/characters/jager/jager_attire01.glb` | Model 1 | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.4 MB | owed |
| Jager | `assets/characters/jager/jager_attire02.glb` | No beard | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.7 MB | owed |
| Jager | `assets/characters/jager/jager_attire03.glb` | Trench coat | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.5 MB | owed |
| Master Sensei | `assets/characters/master_sensei/master_sensei_attire01.glb` | Goku Black / Rosé attire | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.2 MB | owed |
| Pablo | `assets/characters/pablo/pablo_attire01.glb` | Golden Bull gold attire | 52-joint Mixamo-style names (Hips/Spine/LeftArm...) | 14.5 MB | owed |
| Pablo | `assets/characters/pablo/pablo_attire02.glb` | Black Reign attire | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.6 MB | owed |
| Tarzanian Devil | `assets/characters/tarzanian_devil/tarzanian_devil_attire01.glb` | Attire 2 | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 9.6 MB | owed |
| Titan | `assets/characters/titan/titan_attire01.glb` | Attire 1 (blue/yellow) | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.7 MB | owed |
| Titan | `assets/characters/titan/titan_attire02.glb` | White mask (hi-res) | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.8 MB | owed |
| Wreck Patterson | `assets/characters/wreck_patterson/wreck_patterson_attire01.glb` | Yellow title-fight tee | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.8 MB | owed |
| Wreck Patterson | `assets/characters/wreck_patterson/wreck_patterson_attire02.glb` | Grim reaper tee | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.8 MB | owed |
| Wreck Patterson | `assets/characters/wreck_patterson/wreck_patterson_attire03.glb` | God Within demon attire | 2 skins x 52 joints, Mixamo-style names (Hips/Spine/LeftArm...) | 8.9 MB | owed |
| Kiko "The Ghost" Tanaka | `assets/characters/kiko_tanaka/kiko_tanaka_attire01.glb` | Robed / hooded (Tripo) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 23.7 MB | owed |
| Kiko "The Ghost" Tanaka | `assets/characters/kiko_tanaka/kiko_tanaka_attire02.glb` | Unrobed "ghost Tanaka" / Rave (Tripo) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 26.9 MB | owed |
| Cyborg Stick-Up | `assets/characters/cyborg_stick_up/cyborg_stick_up_attire01.glb` | Attire 1 (human, full hair) | 58-joint Mixamo (mixamorig:) | 1.2 MB | owed |
| Cyborg Stick-Up | `assets/characters/cyborg_stick_up/cyborg_stick_up_attire02.glb` | Attire 2 (mean, robotic) | 58-joint Mixamo (mixamorig:) | 1.2 MB | owed |
| Vain Abel | `assets/characters/vain_abel/vain_abel_attire01.glb` | Attire 1 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 30.3 MB | owed |
| Vain Abel | `assets/characters/vain_abel/vain_abel_attire02.glb` | Attire 2 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 29.0 MB | owed |
| Vain Abel | `assets/characters/vain_abel/vain_abel_attire03.glb` | Attire 3 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 29.0 MB | owed |
| Vain Abel | `assets/characters/vain_abel/vain_abel_attire04.glb` | Attire 4 "Half-mask, Horror of the Haze" (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 30.0 MB | owed |
| Pantera | `assets/characters/pantera/pantera_attire01.glb` | Attire 1 "Leo man" (owner Tripo original, static) | none (static mesh; needs auto-rig) | 23.6 MB | owed |
| Pantera | `assets/characters/pantera/pantera_attire03.glb` | Attire 2 "Leopard King" (Tripo, refit rig + 4-bone tail) | 49-joint Mixamo-style + 4-bone tail (Tail1–4) | 32.6 MB | owed |
| Yukihyō | `assets/characters/yukihyo/yukihyo_attire01.glb` | Attire 1 (Tripo, rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 33.1 MB | owed |
| Yukihyō | `assets/characters/yukihyo/yukihyo_attire02.glb` | Attire 2 "Bobcat Pride" (Tripo, rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 33.2 MB | owed |
| Yukihyō | `assets/characters/yukihyo/yukihyo_attire03.glb` | Attire 3 "Tiger King" (Tripo, rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 32.0 MB | owed |
| King Tyrant | `assets/characters/king_tyrant/king_tyrant_attire01.glb` | Attire 1 "White Tyrant" (rigged) | 50-joint Mixamo-style names (Hips/Spine/LeftArm...) | 25.4 MB | owed |
| King Tyrant | `assets/characters/king_tyrant/king_tyrant_attire02.glb` | Attire 2 "Tyrant King" (crown + cape) | none (static mesh; needs auto-rig) | 19.3 MB | owed |
| King Tyrant | `assets/characters/king_tyrant/king_tyrant_attire03.glb` | Attire 3 "Black Snow" | none (static mesh; needs auto-rig) | 18.6 MB | owed |
| King Tyrant | `assets/characters/king_tyrant/king_tyrant_attire04.glb` | Attire 4 "Fight Gear" | none (static mesh; needs auto-rig) | 19.2 MB | owed |
| Kronos | `assets/characters/kronos/kronos_attire01.glb` | Attire 1 (rigged) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 18.5 MB | owed |
| Kronos | `assets/characters/kronos/kronos_attire02.glb` | Attire 2 "TimberWolf" (rigged) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 19.7 MB | owed |
| Kronos | `assets/characters/kronos/kronos_attire03.glb` | Attire 3 "TimberWolf Fully Suited" | none (static mesh; needs auto-rig) | 21.5 MB | owed |
| Buffalo Bill | `assets/characters/buffalo_bill/buffalo_bill_attire01.glb` | Attire 1 | none (static mesh; needs auto-rig) | 20.4 MB | owed |
| Buffalo Bill | `assets/characters/buffalo_bill/buffalo_bill_attire02.glb` | Attire 2 | none (static mesh; needs auto-rig) | 21.4 MB | owed |
| Buffalo Bill | `assets/characters/buffalo_bill/buffalo_bill_attire03.glb` | Attire 3 "Ashes" (hooded, rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 30.8 MB | owed |
| Theory | `assets/characters/theory/theory_attire01.glb` | Attire 1 | none (static mesh; needs auto-rig) | 22.4 MB | owed |
| Theory | `assets/characters/theory/theory_attire02.glb` | Attire 2 | none (static mesh; needs auto-rig) | 18.8 MB | owed |
| Theory | `assets/characters/theory/theory_attire03.glb` | Attire 3 | none (static mesh; needs auto-rig) | 20.8 MB | owed |
| Theory | `assets/characters/theory/theory_attire04.glb` | Attire 4 | none (static mesh; needs auto-rig) | 21.5 MB | owed |
| Star | `assets/characters/star/star_attire01.glb` | Attire 1 (rigged) | 50-joint Mixamo-style names (Hips/Spine/LeftArm...) | 26.2 MB | owed |
| Star | `assets/characters/star/star_attire02.glb` | Attire 2 | none (static mesh; needs auto-rig) | 18.4 MB | owed |
| Star | `assets/characters/star/star_attire03.glb` | Attire 3 | none (static mesh; needs auto-rig) | 18.6 MB | owed |
| Awa Pop | `assets/characters/awa_pop/awa_pop_attire01.glb` | Attire 1 | none (static mesh; needs auto-rig) | 20.6 MB | owed |
| Awa Pop | `assets/characters/awa_pop/awa_pop_attire02.glb` | Attire 2 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 30.1 MB | owed |
| Michiko | `assets/characters/michiko/michiko_attire01.glb` | Attire 1 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 29.5 MB | owed |
| Michiko | `assets/characters/michiko/michiko_attire02.glb` | Attire 2 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 30.7 MB | owed |
| Kinpo | `assets/characters/kinpo/kinpo_attire01.glb` | Attire 1 (rigged) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 19.5 MB | owed |
| Kinpo | `assets/characters/kinpo/kinpo_attire02.glb` | Attire 2 | none (static mesh; needs auto-rig) | 18.4 MB | owed |
| Bruno | `assets/characters/bruno/bruno_attire01.glb` | Attire 1 | none (static mesh; needs auto-rig) | 24.4 MB | owed |
| Bruno | `assets/characters/bruno/bruno_attire02.glb` | Attire 2 "Sail the Sea" (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 31.6 MB | owed |
| Doc Frank | `assets/characters/doc_frank/doc_frank_attire01.glb` | Attire 1 post-transform (rigged) | 178-joint WH body rig (Hips/Spine1 + "arm right elbow adj"-style helpe | 25.3 MB | owed |
| Doc Frank | `assets/characters/doc_frank/doc_frank_attire02.glb` | Attire 3 base | 73-joint Mixamo-style + breast/twist/palm helpers | 29.4 MB | owed |
| Doc Frank | `assets/characters/doc_frank/doc_frank_attire03.glb` | Attire 3 transformed (rigged) | 178-joint WH body rig (Hips/Spine1 + "arm right elbow adj"-style helpe | 24.7 MB | owed |
| Kevin (the Master Soul) | `assets/characters/kevin/kevin_attire01.glb` | Attire (Tripo, rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 23.8 MB | owed |
| Cornerstone (Ryuji Rock dir) | `assets/characters/cornerstone/cornerstone_attire01.glb` | Attire 1 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 29.1 MB | owed |
| Purple Rain | `assets/characters/purple_rain/purple_rain_attire01.glb` | Attire 1 (rigged) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 18.2 MB | owed |
| Scimitar | `assets/characters/scimitar/scimitar_attire01.glb` | Attire 1 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 19.1 MB | owed |
| Silvertongue | `assets/characters/silvertongue/silvertongue_attire01.glb` | Attire 1 (rigged) | 73-joint Mixamo-style + breast/twist/palm helpers | 33.2 MB | owed |
| Skull | `assets/characters/skull/skull_attire01.glb` | Attire 1 (rigged) | 49-joint Mixamo-style names (Hips/Spine/LeftArm...) | 24.0 MB | owed |
| Zui | `assets/characters/zui/zui_attire01.glb` | Attire 1 "Drunken Monk" (rigged) | 50-joint Mixamo-style names (Hips/Spine/LeftArm...) | 31.7 MB | owed |

NOT Tripo in the same directory (for completeness — do not mistake them for Tripo):

- `assets/characters/pantera/pantera_attire02.glb` — Pantera, Attire 1 "Leo man" rigged build (22-joint rig, animations removed). 22-joint WH-Canonical-22 (Root/Hips/Spine/Chest/...)
- `assets/characters/pantera/pantera_tail.glb` — Pantera, Tail mesh (shared tail piece). none (static mesh; needs auto-rig)

One more Tripo file, named in `src/data/model_sources.json` (game `Tripo3D`) but NOT
in the import log — repo presence not verified by a live listing yet:

- `assets/characters/pablo/pablo_minotaur.glb` — PABLO, “The Minotaur”, rigged, 58-joint Mixamo-style. Listed as a model source; confirm it is on disk in the repo when the `assets/characters/` live listing is done (§6).

## 3. `src/data/model_sources.json` cross-reference

The web model-sources file names Tripo in only 6 entries (4 characters) — it
undercounts, because most entries record the game (`western-heart`, `AshLanev2`)
rather than the tool that made the model. The import log (§2) is authoritative for
Tripo provenance, not this file.

| Character | Attire | Game | File | Rigged | Status |
|---|---|---|---|---|---|
| CAIN_ELIAS | WH Tripo attire 1 | western-heart | `assets/characters/cain_elias/cain_elias_attire01.glb` | True | rigged |
| CAIN_ELIAS | WH Tripo attire 2 | western-heart | `assets/characters/cain_elias/cain_elias_attire02.glb` | False | static-needs-rig |
| PABLO | The Minotaur | Tripo3D | `assets/characters/pablo/pablo_minotaur.glb` | True | rigged |
| KIKO_TANAKA | Robed / hooded (Tripo) | western-heart | `assets/characters/kiko_tanaka/kiko_tanaka_attire01.glb` | True | rigged |
| KIKO_TANAKA | Unrobed ghost Tanaka / Rave (Tripo) | western-heart | `assets/characters/kiko_tanaka/kiko_tanaka_attire02.glb` | True | rigged |
| PANTERA | Attire 1 Leo man (owner Tripo original) | western-heart | `assets/characters/pantera/pantera_attire01.glb` | False | static-needs-rig |

## 4. Measurements — tris, parts, bones, textures

Parsed with `~/workspace/bannon-models-2k26-level/step0/measure_glb.py` (same script
as the 2K26 spec). 2K26 bar: wrestlers 72–90k tris; referees 14.7–16.2k; base rig
175 joints (100 `J_` + 74 `H_` helpers + `vector`); textures body 2048×2048 + hair
2048×1024 + eye 64×64 + caruncle 512×512.

### 4.1 Measured (3 files, verified 2026-11-23 by re-running the parser)

| File | Size | Tris | Verts | Meshes | Skins / joints | Images | Note |
|---|---|---|---|---|---|---|---|
| `assets/models/BANNON.glb` | 474,584 B | 17,984 | 13,560 | 15 named parts | 0 skins / 0 joints | 1 webp (83,058 B) | Named-part rig; ready for Step 2 re-rig. |
| `assets/models/ONYX.glb` | 717,232 B | 17,999 | 13,650 | 1 single mesh | 0 skins / 0 joints | 1 webp (170,802 B) | Single mesh; needs 15-part split first. |
| `assets/models/CAIN_ELIAS_gear.glb` | 558,992 B | 18,000 | 11,457 | 1 mesh (body_xfer) | 1 skin / 58 joints (Mixamo) | 3 webp | Already skinned; needs joint-map retarget to the 175-joint 2K26 rig. |

Corrections to the earlier audit: the “500k+ tris” claim does NOT hold for these
three — all ~18k tris, already inside (below) the 2K26 wrestler band. No decimation
needed for them. The heavy Tripo files (e.g. HALL NIGHTER ~970k verts, per
CANON_MODELS.md) are other characters; do not quote 500k+ as the Tripo norm.

### 4.2 Still owed (199 files) — batch download spec

Each file is downloaded from the repo (`mhvnsnt/Bannon`, branch `muse/web-upgrade`)
with the signed-in browser Download button, saved under
`~/workspace/bannon-tripo-inventory/measured/`, verified by byte size and `glTF`
magic, then parsed with `measure_glb.py`. Batches of ~15 files each; the three
measured files took one browser task. Expected sizes below come from the import log
where the log records them; top-level sizes come from the repo listing where known.
A batch is done only when every file in it has a measurement row in §4.1.

**Batch A — remaining documented Tripo top-level files (49):** all files in §1
marked TRIPO except the three measured: `BANNON_muscular.glb`, `MAIME.glb`,
`MAIME_tattered.glb`, `ONYX_corset.glb`, `CAIN_ELIAS_ring.glb`,
`CAIN_ELIAS_snakeskin.glb`, `STICKUP.glb`, `CIPHER.glb`, `ECHO.glb`,
`ONYX_street.glb`, `CODY_sober.glb`, `CODY_stressed.glb`, `ONYX_straightjacket.glb`,
`CIPHER_minion.glb`, `CIPHER_feral.glb`, `HALL_NIGHTER.glb`, `STATIC.glb`,
`STATIC_alt.glb`, plus all their `_repaired` / `_rigready` / `_rig28` / `_skinned` /
`_v2` derivatives listed in §1.

**Batch B — unknown top-level files (82):** every file in §1 marked UNKNOWN.
Parsing these also resolves their provenance (Tripo exports carry `tripo_`
material/mesh names).

**Batch C — Tripo attires (68):** every file in §2 plus
`assets/characters/pablo/pablo_minotaur.glb`. Expected sizes are in §2.

## 5. NOT Tripo — do not log these as Tripo

- Everything under `assets/models/2k19/`, `2k20/`, `2k22/` (web only), `2k26/` —
  WWE 2K19/2K20/2K22/2K26 extraction outputs (stock roster, referees, announcers,
  weapons). 328 .glb found on main / 453 on web under `assets/models/` in total
  (partial counts — lower bounds); the large majority are these 2K files.
- `assets/models/SOMBRA_NEGRA.glb` — import log: “already in Bannon; non-Tripo base”.
- `assets/characters/pantera/pantera_attire02.glb` — 22-joint WH canonical rig build,
  not Tripo.
- `assets/characters/pantera/pantera_tail.glb` — shared tail mesh, not Tripo.
- Cape Jones (“Model Jones / 3D Jones”) — different project, different character, no
  Tripo link; not a Bannon character. The import log rejected it (fantasy).
- “Triple Threat” is a match type and “Triple XXX” is a wrestler character — the name
  coincidence is not Tripo. “Triple 3D” itself appears NOWHERE in writing (0 hits in
  the repo on either branch, 0 hits in the workspace); it is only ever spoken, and it
  means Tripo. There is no “Triple 3D” misnomer to correct in any repo doc.

## 6. Still owed — enumeration gaps (not guesses, listed exactly)

A GitHub rate limit (HTTP 429) stopped the repo walk on 2026-11-23; no retries were
made. A follow-up run fetches only these, sequentially or at low concurrency.
Until then their contents — and whether any Tripo files live in them — are unknown.

Never attempted (14 top-level dirs under `assets/models/`): `anims`, `arena_props`,
`crowd`, `dropins`, `env`, `face`, `koc2`, `mdickie_bases`, `mdickie_char`, `parts`,
`props`, `vpw2`, `wmxix`, `2k22` (web only). Nested: `2k20/gangrel/entrance`,
`2k26/locomotive/entrance`, `2k26/titus_oneil/entrance`. Live listing of all 34
`assets/characters/` subdirectories (the §2 list comes from the import log, not a
live listing).

Rate-limited before listing (11 dirs on main, 44 on web — all under
`assets/models/2k26/` unless noted): main — `michael_cole`, `muta`, `nia_jax_2019`,
`nic_nemeth`, `randy_orton`, `referee_10_2019`, `referee_20_2019`, `referee_2_10`,
`referee_2_20`, `referee_2_30`, `referee_2_40`; web — `matt_hardy`, `mdickie_legend`,
`michael_cole`, `mike_rome`, `nexus_prime`, `nia_jax_2019`, `nic_nemeth`, `pac`,
`red_cloud`, `referee_00_2019`, `referee_2_50`, `referee_2_80_scratchlogo2`,
`referee_2_90_blocklogo2`, `referee_40_2019`, `referee_50_2019`, `referee_john_cone`,
`referee_victoria_dericco`, `rhea_ripley_2019`, `ric_flair`, `ricochet`,
`ring_bell_staff_2017`, `road_dogg`, `rusev`, `ryback`, `scott_hall`, `scott_steiner`,
`shane`, `shawn_michaels`, `skip_sheffield`, `solaris_justice`, `sting`, `terry_funk`,
`test`, `the_cubist`, `the_miz`, `the_vandal`, `titus_oneil`, `torrie_wilson`,
`trevor_lee`, `trick_williams`, `triple_h`, `vader`, `weapons`, `x_kid`. (These are
2K26 stock directories — expected NOT Tripo, but their contents were never listed, so
no claim is made here.) Full detail: `~/workspace/bannon-tripo-inventory/repo-enumeration.md`.

## Sources and method

- Repo tree: GitHub connector, branches `main` + `muse/web-upgrade`, 2026-11-23.
  Top-level `assets/models/` is complete and verified (135 .glb, identical file set
  and SHAs on both branches). Subdirectories are partial (see §6).
- Identity: `assets/models/CANON_MODELS.md` (5,757 B, byte-identical both branches),
  `assets/characters/CHARACTER_IMPORT_LOG.md` (2026-11-19; live repo version verified
  byte-identical to the copy used here), `src/data/model_sources.json` (web,
  1,081,003 B, 738 characters), `tools/statue-to-game/PIPELINE.md`,
  `tools/models/tripo_session.cjs` (owner quote: “tripo 3d account”).
- Measurements: `~/workspace/bannon-models-2k26-level/step0/measure_glb.py`, run on
  the three downloaded files; numbers re-verified 2026-11-23.
- Tripo toolchain in the repo (187–188 files mention Tripo): `tools/statue-to-game/`
  (intake → cleanup → auto-rig → skinning → verify, 7 gates), `tools/tripo/`,
  `tools/models/tripo_session.cjs`, `tools/tripo-pull/`, `tools/unirig/`,
  `tools/rigready/skin.cjs` v4.4.
- Owner direction: 2026-11-23 — log every Tripo-made model so no agent ever has to ask
  again; Tripo confirmed by the owner (“yes, Tripo”). Upgrade plan:
  `~/workspace/bannon-models-2k26-level.md` (BANNON first, one character proven
  end-to-end before the next).
