# Top Rope lane 1/5 — 2K26 extraction routes, targets, controls — Jan 1 2027 — Muse Fringe

Owner Jan 1 2027: "You need to get all that shit done bro and working 100%".
Base audit: Bannon-game main d1e49dd40b / manifest 2d2a2f2a8e.
Laws applied: pre-done first, no scratch-first, no arguing, all 2K26
controls+everything = base, owner controls/physics/extras on top, zero
deletions, no hand-tool substitutes, never claim held what is zero.

## Counts before / after (this lane)

| Item | Before | After | Note |
|---|---|---|---|
| CAM records | 14,999 (bound 1,684, file-known 11,727) | unchanged | extraction source gate below |
| CAM extraction targets | 8,139 records / 5,246 motions (Savi count) | unchanged, now bank-mapped subsets below | no new clips extracted this session, plain |
| Named unresolved motions consolidated | scattered in 5 Dec26 packs (347 rows) | 263 unique motions / 62 MotionArea banks, one CSV | extraction_targets_named.csv |
| Substitutes | 149/178, 147 need extraction | unchanged; 150 banks / 835 listed motions in targets file | substitutes_targets_expanded.tsv copied in |
| Exact Swanton takes held | 0 | 0 | 5 exact targets named below, extraction only |
| 2K26 gamepad table | remapped off 2K26 in build | 35-action exact Xbox/PS5 table landed | controls_2k26_exact.json |
| 2K26 keyboard table | 0 | 42-action guide-sourced table landed, I/O glyph rows flagged | not file-decoded, plain |
| Decoded InputSettings | 0 | 0 | needs CAK extraction (below) |
| State-machine graph | 0 | 0 | evidence + exact gap below |
| Targeting/turn graph | 0 | 0 | evidence + exact gap below |
| Arena extraction | partial | bf02 catalog audited: ArenaData + displayed-arenas list catalogued, payloads not extracted | below |

## Free pre-done routes verified Jan 1 2027 (web + GitHub API)

- Aurora Forge free Stable line: no Patreon/Discord needed. Latest Stable
  release v4.7.0 (2026-12-29) ships Linux x64 tar.gz 368,935,102 B and
  Windows setup; free source repo davegranlet/AuroraForge-Source. Tools
  include CAK Archive Explorer/Foundry (browse/extract/build/verify CAK,
  FDIR v9.9), CLIPS Editor for 2K26 animation, 2K19-to-2K26 animation
  converter. auroraforge.live itself firewall-blocked this session
  (Unauthorized Access page); GitHub route works.
- EXECUTION-RISK GATE, PLAIN: the AuroraForge-Source clone delivered this
  session failed an execution-risk check. Per that notice it was NOT run,
  installed, built or unpacked. Running Aurora Forge (source or Linux
  binary) needs the owner's explicit go-ahead in plain words. That is the
  single gate on actually executing extraction locally this session; the
  tool itself is free and the Linux build exists.
- TheLab (Carldvaz/TheLab) v0.19.0-beta: free, ArenaLab/AudienceLab/
  BoothLab arena route + textures/characters/gameplay tools, but Windows
  10/11 x64 + WebView2 + Steam 2K26 only (TheLab.exe 28,844,397 B). Not
  runnable on this Linux VM; registry entry only, no claim otherwise.
- Source material gate (unchanged, exact): fg-01.bin 61.9 GB exists only
  on Oracle /data/2k; WWE-2k-repo has 0 registered Actions runners
  (checked Jan 1 via GitHub API); local disk 63% used / 56 GB free cannot
  hold fg-01+fg-02+fg-03 (115.4 GB). Complete CAKs held in repos:
  bakedfile02.cak 5,298,173 B and bakedfile50.cak 6,408 B only;
  bakedfile01/03/52/90 sparse/incomplete, not usable sources.
  So even with Aurora approved, full CAM/CLIPS extraction streams on
  Oracle or fetches selected pieces; bf02/bf50 extract locally first.

## bf02 catalog audit (held catalog, plain-text read)

197 files, 27,436,104 B expanded, FDIR 9.9, all names resolved.
Arena: Arena/ArenaData.jsfb (82,312 B expanded) +
Arena/ArenaList_DefaultDisplayedArenas.jsfb. Input: 0 entries.
StateMachine: 0. ADEFS: 0. .clips: 0. Camera/HUD/Target: 0.
InputSettings/ADEFS/CLIPS/state data therefore live in bf01/bf03-class
archives, not bf02 — extraction target archives named, not guessed.

## Exact Swanton takes (0 held, extraction only, no substitutes)

- Running Swanton, motion 42113, rec 11132, MotionArea_42100_42150.clips
- Swanton Bomb 2, motion 45141, rec 6100, MotionArea_45100_45190.clips
- Swanton 450, motion 45156, rec 7378, MotionArea_45100_45190.clips
- Swanton Bomb 3, motion 45165, rec 3856, MotionArea_45100_45190.clips
- Springboard Swanton Bomb, motion 45518, rec 9560, MotionArea_45500_45540.clips

## State-machine / targeting / turn gaps (evidence held, graph = 0)

Held decoded evidence (Dec 14 controller decode, in repo history):
MotionAreaData 410 area records + 468 unknown-schema records;
GameAnimData parameter tables (angle/blend-like floats, no field names
stored — semantics unproven, never labelled by guess);
MotionParameterGroup 44,736 tables, angle ladders present, field names
absent; GameplayData.jsfb payloads since landed (bf01/bf03, structural
decode only); MirrorMoves.jsfb still NOT found in any searched branch.
Catalog StateMachine entries (bf01 70, bf03 20) are UI/flow/career/create
machines by name; no character/locomotion/facing machine catalogued.
Exact remaining: extract MirrorMoves.jsfb (bf01 offset 2,756,718,378,
stored 460 / expanded 1,356) + MotionParameter payloads with Aurora
Foundry once approved, cross-reference motion IDs, then build
targeting/turn graph from file data only. Until then graph = 0, plain.

## Ranked next (lane 1)

1. Owner explicit go-ahead to run Aurora Forge free Stable (Linux) →
   extract bf02/bf50 locally (ArenaData first), prove route end to end.
2. Oracle runner back online (or selected fg-01 pieces fetched) →
   stream-extract 62 named banks + 150 substitute banks + MirrorMoves,
   K26Decode, bundle anim26_57+, replace 147 substitutes, land Swanton 5.
3. InputSettings/ADEFS payload extraction from bf01/bf03 → replace
   guide-sourced keyboard table with file-decoded table, verify I/O rows.
4. Targeting/turn/state graph from MotionParameter+MirrorMoves data.
5. TheLab ArenaLab on a Windows/Steam route for arena packages
   (registry only until a Windows machine exists).

Sign: Muse Fringe
