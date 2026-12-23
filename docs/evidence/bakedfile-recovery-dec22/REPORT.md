# Lane P bakedfile01 42-entry recovery packet (2026-12-22)

## Verdict — honest FAIL, 0/42 held, packet ready for one Oracle pass
`bakedfile01.cak` (4,316,569,388 B, sha256
`460f29afbad4c9c09f0c0f9b21f339b539aab0fae41f7a380cf030bb282d6a14`, catalog
41,298 entries) was extracted on the Oracle VM Nov 21 2026 (Wine+unarc from
FitGirl `fg-01.bin`), catalogued, then deleted. The 42 owed entries
(1,152,574 B stored / 1,506,024 B expanded, all protected: 19 `.hkt` +
23 `.jsfb`; Havok 21, AnimSystem skeletons 15, MoveData 3, MatchCreator 2,
Props 1) are NOT reachable from this VM. No substitute invented; 2K22
decoded equivalents remain stand-ins only. `recovery_complete: false`.

## Audit (2026-12-22, main 7034836)
- Source map + offsets: `top-rope/docs/decoded/2k-physics/2K26_SOURCE_MAP.md`
  and `2k26/bakedfile01_needed_entries.json` read from main; table below
  re-verified (42 unique, no offset overlaps, all ranges inside CAK size).
- VM sweep (home, maxdepth 4): no `.cak`, no `fg-*.bin`, no `ring.hkt`,
  no `AttackData*`; only copies of the needed-entries JSON.
- Releases (gh read): Bannon-game 0; physics-playground-pwa 51 releases /
  765 assets; game-reverse-engineering 51/1,439; wrestling-game 3/4;
  wwe-2k-repo, off-the-top-rope, wwe-wrestler-models,
  wwe-2k26-bf100-wave2 0; animation-research-library 1/0. Zero assets
  matching any of the 42 names or bakedfile/fg-01/havok patterns.
- `oracle-bf01-probe/clips-2026-12-20` (physics-playground-pwa): staged
  subset from Oracle `/data/2k/extracted/2k26-subsets/bakedfile01` =
  96 `.clips` only (manifest-full.tsv 97 lines incl. header); 0/42 here.
- True-588 pack `top-rope/docs/oracle-bf01-true588/` + workflow
  `oracle-bf01-true588-extract.yml` in physics-playground-pwa: 1 run
  (50662174720, 2026-12-20) FAILED at extract step; release
  `oracle-bf01-true588-2026-12-20` does not exist. Its proven pattern
  (disk guard, unarc, planner, cak-verify, delete CAK, stream to release)
  is the route below — combine the 42 with the true-588 96 `.clips` in
  ONE unarc pass so the 4.3 GB CAK is extracted/deleted once.
- Oracle notes in workspace/memory: tenancy/region only, no fg-01 path;
  exact VM paths below come from the true588 extract-step in-repo.
  This lane did not sign in to Oracle or change cloud resources.

## The 42 (offset / stored B / expanded B in bakedfile01.cak)
| entry | offset | stored | expanded |
|---|---:|---:|---:|
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10100.jsfb` | 1,333,769,137 | 2,132 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10132.jsfb` | 1,333,771,269 | 1,988 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10133.jsfb` | 1,333,773,257 | 1,968 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10166.jsfb` | 1,333,775,225 | 1,970 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10170.jsfb` | 1,333,777,195 | 1,965 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10178.jsfb` | 1,333,779,160 | 2,134 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10179.jsfb` | 1,333,781,294 | 1,971 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10186.jsfb` | 1,333,783,265 | 2,130 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10188.jsfb` | 1,333,785,395 | 1,982 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_10189.jsfb` | 1,333,787,377 | 1,969 | 6,432 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_belt_2009.jsfb` | 1,333,789,346 | 2,069 | 6,512 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_fem_lyra_valkyria.jsfb` | 1,333,791,415 | 7,286 | 19,928 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_fem_std.jsfb` | 1,333,798,701 | 6,723 | 19,768 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_male_std.jsfb` | 1,333,805,424 | 6,672 | 19,488 |
| `AnimSystem/wwe/characters/assets/skeletons/skel_male_wide.jsfb` | 1,333,812,096 | 6,669 | 19,488 |
| `Havok/CharHavokNS/new_rig_proto.hkt` | 2,757,590,810 | 90,452 | 90,452 |
| `Havok/PhysicsMaterials/HavokPhysicsMaterials.jsfb` | 2,757,681,262 | 212 | 212 |
| `Havok/Ragdoll/RagdollGroup.jsfb` | 2,757,681,474 | 3,173 | 18,880 |
| `Havok/StageHavokNS/StageHavokData/StageHavokData.jsfb` | 2,758,432,691 | 220 | 272 |
| `Havok/StageHavokNS/data/AnnouncerTable_back.hkt` | 2,757,700,075 | 11,176 | 11,176 |
| `Havok/StageHavokNS/data/AnnouncerTable_back_double.hkt` | 2,757,684,647 | 15,428 | 15,428 |
| `Havok/StageHavokNS/data/Arena/Main/00132/00132.hkt` | 2,757,711,251 | 18,064 | 18,064 |
| `Havok/StageHavokNS/data/Arena/Main/00380/PerformanceCenterBarricade.hkt` | 2,757,729,315 | 51,036 | 51,036 |
| `Havok/StageHavokNS/data/Arena/Main/00991/Orion_Blockout.hkt` | 2,757,780,351 | 240,208 | 240,208 |
| `Havok/StageHavokNS/data/Arena/Main/00993/Orion_Arena.hkt` | 2,758,020,559 | 29,660 | 29,660 |
| `Havok/StageHavokNS/data/Arena/Stadium/TBD_Theater/TBD_Theater.hkt` | 2,758,050,219 | 48,144 | 48,144 |
| `Havok/StageHavokNS/data/Brawl_Floor.hkt` | 2,758,098,363 | 11,176 | 11,176 |
| `Havok/StageHavokNS/data/Chamber.hkt` | 2,758,215,647 | 94,700 | 94,700 |
| `Havok/StageHavokNS/data/Chamber_new.hkt` | 2,758,130,331 | 85,316 | 85,316 |
| `Havok/StageHavokNS/data/Wargames.hkt` | 2,758,409,139 | 23,552 | 23,552 |
| `Havok/StageHavokNS/data/cage.hkt` | 2,758,109,539 | 20,792 | 20,792 |
| `Havok/StageHavokNS/data/floor.hkt` | 2,758,310,347 | 11,176 | 11,176 |
| `Havok/StageHavokNS/data/ring.hkt` | 2,758,394,123 | 15,016 | 15,016 |
| `Havok/StageHavokNS/data/ring_LED.hkt` | 2,758,346,231 | 29,396 | 29,396 |
| `Havok/StageHavokNS/data/ring_break.hkt` | 2,758,321,523 | 24,708 | 24,708 |
| `Havok/StageHavokNS/data/ring_pole.hkt` | 2,758,375,627 | 18,496 | 18,496 |
| `MatchCreator/DisabledSettings/RuleSettings/RopeBreak.jsfb` | 2,872,661,626 | 28 | 28 |
| `MatchCreator/DisabledSettings/WinConditions/TableBreak.jsfb` | 2,872,662,258 | 28 | 28 |
| `MoveData/AttackData.jsfb` | 2,888,250,206 | 245,906 | 473,392 |
| `MoveData/Havok/ConstraintContinue.jsfb` | 2,888,496,320 | 841 | 1,720 |
| `MoveData/Havok/PropsData_BreakSettings.jsfb` | 2,888,497,161 | 2,866 | 12,316 |
| `Props/0200_0201_0202_203__HIC_Break_Fence0/havok/HIAC_cell_brk_win.hkt` | 2,946,903,890 | 11,176 | 11,176 |

Machine-readable: `recovery-manifest.json`, `targets-42.tsv`
(relpath, expanded, offset, stored), `selection-42.json`
(`{"files":[...]}`, the planner input format proven by true588).

## Exact Oracle re-extract (foreground, one pass)
Adapt `top-rope/docs/oracle-bf01-true588/extract-step.sh` /
physics-playground-pwa `oracle-bf01-true588-extract.yml`
(runs-on `[self-hosted, oracle]`, concurrency `oracle-clips-pull`):
1. Wipe runner workspace, `df`; abort unless >= 8,000,000,000 B free on `/`
   (VM disk collapsed to 6 MB Dec 20 — guard is load-bearing).
2. Require: `/data/2k/tools/cak-extract-plan.js`, `cak-verify.js`,
   `cak-helper-bin/AuroraCakHelper.exe`, `wine-tools/oo2core_9_win64.dll`,
   `~/.wine/drive_c/unarc_cmd.exe`, `arc.ini`, node, wine, no other unarc,
   and `/data/2k/downloads/2k26fg/WWE 2K26 [FitGirl HV Repack]/fg-01.bin`.
3. Wine Temp -> /dev/shm (trap-restore). unarc (~21 min, timeout 7200):
   `wine unarc_cmd.exe x 'Z:\data\2k\downloads\2k26fg\WWE 2K26 [FitGirl HV Repack]\fg-01.bin' -o+ '-dpZ:\data\2k\extracted\2k26' bakedfile01.cak`
   (WINEDEBUG=-all, WINEPREFIX=/home/ubuntu/.wine, cwd ~/.wine/drive_c).
4. HARD identity gate (stronger than true588's discover-only check, exact
   values now known): size == 4,316,569,388, `FDIR` magic,
   sha256 == `460f29af...282d6a14` (full above);
   `python3 tools/2k26/bakedfile_gate.py --cak /data/2k/extracted/2k26/bakedfile01.cak`.
   Mismatch = stop, keep CAK, report — do not cut.
5. Selection = `selection-42.json` files (+ true-588 96 if foreground
   folds them in; planner totalFiles must equal selection count, 42 or 138).
   `node /data/2k/tools/cak-extract-plan.js <CAK> <OUT> selection.json <REQ> 67108864`,
   run `<REQ>/run-batches.sh`, require DONE marker. All 42 are protected,
   so extraction goes through AuroraCakHelper, never raw byte cuts
   (stored != expanded for the .jsfb set; AttackData 245,906 -> 473,392).
6. Verify before deleting anything (acceptance gate below), stream the 42
   + manifest (relpath, bytes, sha256, asset_name with `/`->`__`) to a
   physics-playground-pwa release (skip-if-identical, refuse-overwrite,
   digest-checked, per oracle-staged-clips-pull), then delete the CAK,
   wipe workspace. Public Bannon-game gets decoded refs/metrics only.

## Acceptance gate (all must pass; any fail = CAK kept, job fails)
- CAK identity exact (step 4). Planner totalFiles == selection count.
- `cak-verify.js`: `ok: 42 | missing: 0 | wrong-size: 0 | helper-reported-fail: 0`
  (counts scale if folded with true-588).
- Every file size == catalog expanded bytes in `targets-42.tsv`;
  sum == 1,506,024 B. `bakedfile_gate.py --dir <OUT>` PASS, held 42/42,
  `recovery_complete: true`.
- sha256 manifest recorded at extraction (no prior per-entry hashes exist
  to compare against — first capture becomes the reference; say so).

## Wiring destinations once recovered (not done — nothing held)
ring.hkt/ring_pole/ring_break/ring_LED -> ring/rope physics constants
(replace calibrated rebuilds, lane L3 flagged); AttackData.jsfb ->
per-move damage; new_rig_proto.hkt -> ragdoll shapes/joint limits;
skeletons (4 body + 11 belt) -> rig lane; stage/cage/chamber/wargames/
arena hkt -> stage collision; RopeBreak/TableBreak -> match rules;
HavokPhysicsMaterials -> surface materials. RagdollGroup +
PropsData_BreakSettings already decoded from bakedfile03 — bf01 copies
are cross-checks only. Decoded output home per source map:
`top-rope/docs/decoded/2k-physics/2k26/`.

## Gate
`tools/2k26/bakedfile_gate.py` packet mode PASS 7/7 (count, stored sum,
expanded sum, all protected, no overlap, offsets in CAK, unique names),
held 0/42, `recovery_complete: false`; `--dir` on empty tree correctly
FAILs (exit 1). See `gate.json`.

## PR #29 / #31 proof verification on main 7034836
All 10 proof paths present with sizes: L3 REPORT.md 5,304, gate.json
1,131, checks.txt 1,758, overlay pngs 167,657/221,258/260,626,
zoning_dive_gate.cjs 11,034; L1 REPORT.md 3,384, web-start-match.png
89,175, asset_404_gate.cjs 2,501. Eye-checked: L3 landed shot shows the
zoning overlay (`landed:ring/impact apexSeen=1.59`) under an honest
CROWD FAILED banner; L1 shot shows BANNON menu (PLAY/QUICK FIGHT) but
still carries an ARENA FAILED TO LOAD (RAW_2K) banner — proof exists as
claimed, banner state noted, not hidden.

— Muse Cape (lane P)
