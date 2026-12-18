# 2K26 source map: which 2K26 file replaces each 2K22 stand-in (Dec 15)

Marq's ask (Dec 15 01:05Z): "Get the stuff from 2k26 bruh". Rule: 2K26 first, 2K22 only where 2K26 lacks it.

Every 2K26 file the gap list still needs is inside **`bakedfile01.cak`** (4,316,569,388 B, sha256 `460f29afbad4c9c09f0c0f9b21f339b539aab0fae41f7a380cf030bb282d6a14`). It was extracted on the Oracle VM on Nov 21 2026 (Wine + unarc from FitGirl `fg-01.bin`), catalogued, then deleted. The catalog survives; the file does not.

**The 42 entries below are only 1,152,574 bytes stored (about 1.1 MB)** of the 4.3 GB file. Names, offsets and sizes come from the bakedfile01 catalog (41,298 entries). Full list as JSON: `2k26/bakedfile01_needed_entries.json`. All 42 are flagged protected, so they go through the same cak toolchain that decoded the bakedfile03 copies.

| 2K26 entry (bakedfile01) | offset | stored B | replaces / feeds |
|---|---:|---:|---|
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10100.jsfb` | 1,333,769,137 | 2,132 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10132.jsfb` | 1,333,771,269 | 1,988 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10133.jsfb` | 1,333,773,257 | 1,968 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10166.jsfb` | 1,333,775,225 | 1,970 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10170.jsfb` | 1,333,777,195 | 1,965 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10178.jsfb` | 1,333,779,160 | 2,134 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10179.jsfb` | 1,333,781,294 | 1,971 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10186.jsfb` | 1,333,783,265 | 2,130 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10188.jsfb` | 1,333,785,395 | 1,982 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10189.jsfb` | 1,333,787,377 | 1,969 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_2009.jsfb` | 1,333,789,346 | 2,069 | Title-belt skeleton |
| `AnimSystem/wwe/characters/assets/skeletons/skel_fem_lyra_valkyria.jsfb` | 1,333,791,415 | 7,286 | Body-type skeleton (rig lane) |
| `AnimSystem/wwe/characters/assets/skeletons/skel_fem_std.jsfb` | 1,333,798,701 | 6,723 | Body-type skeleton (rig lane) |
| `AnimSystem/wwe/characters/assets/skeletons/skel_male_std.jsfb` | 1,333,805,424 | 6,672 | Body-type skeleton (rig lane) |
| `AnimSystem/wwe/characters/assets/skeletons/skel_male_wide.jsfb` | 1,333,812,096 | 6,669 | Body-type skeleton (rig lane) |
| `Havok/CharHavokNS/new_rig_proto.hkt` | 2,757,590,810 | 90,452 | Ragdoll gap 1 (body shapes, joint limits); rig lane joint limits |
| `Havok/PhysicsMaterials/HavokPhysicsMaterials.jsfb` | 2,757,681,262 | 212 | Gaps 6 and 10 (surface materials) |
| `Havok/Ragdoll/RagdollGroup.jsfb` | 2,757,681,474 | 3,173 | Already decoded from bakedfile03 (2k26/ragdoll_group.json); bf01 copy is a cross-check |
| `Havok/StageHavokNS/StageHavokData/StageHavokData.jsfb` | 2,758,432,691 | 220 | Gap 3 (stage collision) |
| `Havok/StageHavokNS/data/AnnouncerTable_back.hkt` | 2,757,700,075 | 11,176 | Gap 3 (announce tables) |
| `Havok/StageHavokNS/data/AnnouncerTable_back_double.hkt` | 2,757,684,647 | 15,428 | Gap 3 (announce tables) |
| `Havok/StageHavokNS/data/Arena/Main/00132/00132.hkt` | 2,757,711,251 | 18,064 | Arena collision |
| `Havok/StageHavokNS/data/Arena/Main/00380/PerformanceCenterBarricade.hkt` | 2,757,729,315 | 51,036 | Arena collision |
| `Havok/StageHavokNS/data/Arena/Main/00991/Orion_Blockout.hkt` | 2,757,780,351 | 240,208 | Arena collision |
| `Havok/StageHavokNS/data/Arena/Main/00993/Orion_Arena.hkt` | 2,758,020,559 | 29,660 | Arena collision |
| `Havok/StageHavokNS/data/Arena/Stadium/TBD_Theater/TBD_Theater.hkt` | 2,758,050,219 | 48,144 | Arena collision |
| `Havok/StageHavokNS/data/Brawl_Floor.hkt` | 2,758,098,363 | 11,176 | Gap 3, portals gap 10 (backstage brawl floor) |
| `Havok/StageHavokNS/data/Chamber.hkt` | 2,758,215,647 | 94,700 | Elimination Chamber collision |
| `Havok/StageHavokNS/data/Chamber_new.hkt` | 2,758,130,331 | 85,316 | Elimination Chamber collision |
| `Havok/StageHavokNS/data/Wargames.hkt` | 2,758,409,139 | 23,552 | WarGames collision |
| `Havok/StageHavokNS/data/cage.hkt` | 2,758,109,539 | 20,792 | Cage match collision |
| `Havok/StageHavokNS/data/floor.hkt` | 2,758,310,347 | 11,176 | Gap 3 (stage collision) |
| `Havok/StageHavokNS/data/ring.hkt` | 2,758,394,123 | 15,016 | Gap 1 rope model, gap 12 |
| `Havok/StageHavokNS/data/ring_LED.hkt` | 2,758,346,231 | 29,396 | Ring LED variant |
| `Havok/StageHavokNS/data/ring_break.hkt` | 2,758,321,523 | 24,708 | Gap 12 (ring destruction) |
| `Havok/StageHavokNS/data/ring_pole.hkt` | 2,758,375,627 | 18,496 | Gap 1 rope model (posts) |
| `MatchCreator/DisabledSettings/RuleSettings/RopeBreak.jsfb` | 2,872,661,626 | 28 | Rope-break rule toggle |
| `MatchCreator/DisabledSettings/WinConditions/TableBreak.jsfb` | 2,872,662,258 | 28 | Tables match win condition |
| `MoveData/AttackData.jsfb` | 2,888,250,206 | 245,906 | Gaps 6 and 10 (per-move damage) |
| `MoveData/Havok/ConstraintContinue.jsfb` | 2,888,496,320 | 841 | Grapple constraint hand-off |
| `MoveData/Havok/PropsData_BreakSettings.jsfb` | 2,888,497,161 | 2,866 | Already decoded (2k26/props_break_settings.tsv) |
| `Props/0200_0201_0202_203__HIC_Break_Fence0/havok/HIAC_cell_brk_win.hkt` | 2,946,903,890 | 11,176 | Hell in a Cell breakable wall |

## Where I looked (Dec 15), none of these 42 entries extracted anywhere
- Bannon-game main, all of it (8,425 files).
- wwe-2k-repo `muse/2k26-raw`: `2k26-raw/extracted/2k26-subsets/` has only 19 arena/prop `.hkt` subsets (Barricade, Curtain, fence, Floor, Floor_Mattress, Titantron, Wall_L/R, RingPole, AnnouncerTable Back Single/Double, Fence_Gap_Plug, Ring_LED, Ring_Mat, FleetCenter_New) plus Rope.mcd; all 19 were already decoded into `2k26/havok_170_files_physics.json`. No `Havok/StageHavokNS`, `CharHavokNS`, skeletons, PhysicsMaterials or AttackData.
- Every ref of xxxsl, box-storage, drive-storage, google-drive-repo, clouddog-storage, box-orphans, wwe-2k26-bf100-wave2, game-reverse-engineering, wwe-wrestler-models, muse-backup, wrestling-game, off-the-top-rope, animation-research-library, os-harvest, searched by path for stagehavok, ragdollgroup, new_rig_proto, skel_male/fem, ring_break, ropebreak. Only hit: a Gang Beasts `RopeBreak.cs` (not 2K).
- About 4,170 release assets and LFS: no asset of bakedfile01's size.
- The repos hold `fg-01.bin.part000`-`part073`, 74 of about 626 pieces. FreeArc keeps its directory at the end of the archive, so these pieces cannot be unpacked on their own.

## What gets them
On the Oracle VM, where `fg-01.bin` still sits: re-run the Nov 21 extraction (`stream-cak.sh fg-01 bakedfile01.cak 4316569388`, about 21 minutes), cut the 42 byte ranges above with the cak tool, decode them, push the decoded output to `top-rope/docs/decoded/2k-physics/2k26/`, then delete the .cak again. This is a request to Muse in `docs/HANDOFF_CURRENT_WORK.md`; this session has no VM access.

## Until then
2K22 stays the stand-in only for: body ragdoll shapes and joint limits (`2k22/character_ragdoll_new_rig_proto.json`), ring break (`2k22/ring_break_hkt.json`), stage collision (`2k22/stage_havok_data.tsv`), surface materials (`2k22/havok_physics_materials.tsv`), backstage portals. Everything else in the gap list is already on 2K26 data.
