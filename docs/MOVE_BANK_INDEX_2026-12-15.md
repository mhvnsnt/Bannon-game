# Move bank index + binding batch — 2026-12-15

Plain words first: every one of the 14,999 WWE 2K26 move records now has a row
in one index saying its exact file name (or TBD/empty, never invented), its
motion id, which clip files are known for it, which of those clips are
actually in Bannon-game, and whether shipped code references them. This batch
also fixed two loader paths that pointed at files that were not in the repo,
landed the first extraction pilot, and repointed Chokeslam 2 / Chokeslam 4 at
their real paired 2K26 clips. No play/video proof is claimed in this doc;
that is still owed (see Video proof).

Machine-readable index: `assets/moves/2k26/move-bank-index.json`
(schema `bannon/move-bank-index/1`, records + per-motion table with column
legends in the file).

## Sources, checked side by side (base-exact law)

- CAMMoveData.jsfb decoded directly for this index: mhvnsnt/WWE-2k-repo
  branch `muse/2k26-raw`,
  `2k26-raw/extracted/2k26-subsets/bakedfile02/MoveData/CAMMoveData.jsfb`,
  3,698,880 bytes, sha256
  `e42dce5550e379a89b7e705a82211b0a675b1166546d9ff62acced9c639f422e`.
  Root field 0 = vector of 14,999 records; record field 0 = name string,
  field 1 = motion_id. Fields 2 and 4 are carried raw in the index; their
  meaning is not asserted.
- `assets/moves/2k26/move-clip-linkage.json` (8,167 motions; record_indices
  cross-checked against the decoded CAM records: 14,998 indices, 0 motion
  mismatches), `animit-motion-map.json` (8,459 rows incl. 292 nonmove),
  `animit-move-map.json` (8,321 library rows), `k26-baked-manifest.json`
  (150 clips), repo tree listing for `clips-animit/`, and old mhvnsnt/Bannon
  `clips-animit-retargeted/` tree (10,409 files) as decoded-exists proof.
  Local copies of the four maps were verified byte-identical to the repo
  blobs before use.
- Shipped code read, not guessed: `BANNON_v150.src.html` at main 8570aba
  (BANNON_CLIPS2K26, BANNON_PAIR_STAGING, BANNON_COMBAT_MOCAP bricks).

## Totals (denominators stated)

| Count | Value |
|---|---:|
| CAM records | 14,999 |
| Named in file | 8,526 / 14,999 |
| Literally "TBD" in file | 5,596 / 14,999 |
| Empty name in file | 877 / 14,999 |
| Distinct motion ids | 8,168 |
| Library rows (moveset creator) | 8,321 over 6,792 motions |
| Records verified (clip bank extracted + clip record parsed) | 1,684 / 14,999 |
| Records file-known (MotionArea file named by range rule, bank not extracted) | 11,727 / 14,999 |
| Records cae-only | 16 / 14,999 |
| Records unlinked (motion 65535/68214/100000 sentinel space) | 1,571 / 14,999 |
| Records with known clip hashes | 1,684 / 14,999 |
| Records bound, file present in Bannon-game (after this batch) | 252 / 14,999 |
| Records bound, shipped code references the clip | 77 / 14,999 |
| Motions bound, file present | 77 / 8,168 |
| Motions bound, code referenced | 24 / 8,168 |
| Records with paired attacker+receiver K26 clips | 30 (14 motions) |
| clips-animit hash clips in repo (after this batch) | 240 (188 before + 52 pilot) |
| K26 baked clips in assets/moves/clips | 150 over 26 motions |
| Pair files in repo (after this batch) | 6 pairs + ring_staging.csv |

"Bound, file present" = at least one clip file for the motion is in
Bannon-game (clips-animit hash file, K26 baked clip, or pair file).
"Bound, code referenced" = shipped html names the clip (all 150 K26 baked
names are hardcoded in it) or the pair-staging loader path resolves.
Sentinel motions (65535 etc.) are never counted bound: the one K26 entrance
clip under 65535 does not bind its 1,569 records. Neither tier claims the
move plays correctly in a match; that needs video.

Before this batch the bound-file count was 242 records / 69 motions and
BANNON_CLIPS2K26 could not resolve any landed clip at all (its manifest
404'd, below).

## What this batch landed

1. **Index** — `docs/MOVE_BANK_INDEX_2026-12-15.md` (this file) +
   `assets/moves/2k26/move-bank-index.json`: all 14,999 records
   (record, name status, exact CAM name, motion_id, raw fields 2/4) joined
   to the per-motion table (clip status, source MotionArea file, library
   ids, known clip hashes, hashes in game, K26 attacker/receiver clips and
   phases full/lift/deliver/window, pair files, bound flags, moveset
   wrestler/signature counts, hashes decoded in old Bannon).
2. **clips-manifest.json** — `assets/moves/2k26/clips-animit/clips-manifest.json`,
   240 entries / 70 motions / 15,096,568 bytes. The shipped
   BANNON_CLIPS2K26 brick fetches exactly this path; it was not in the repo,
   so `landedClips()`, `clipsForMotion()` and the landed flags in
   `moveClips()` could never resolve for the 188 clips already sitting in
   `clips-animit/`. 28 entries have `motion_id: null` (hash not in linkage
   or nonmove maps); the clip files themselves carry motion_id, to be
   backfilled by reading those 28 files next batch, never guessed.
3. **Pair files** — `assets/moves/2k26/pairs-animit/` (6 pair JSONs +
   ring_staging.csv, 4,859,988 bytes, byte-exact from old Bannon, blob
   SHA-1 verified per file). The shipped BANNON_PAIR_STAGING loader fetches
   `assets/moves/2k26/pairs-animit/<pairId>.json` and soft-failed to null
   because the directory was not in Bannon-game. Pairs: Suplex 8 (motion
   4022, retail MotionArea_04020_04050.clips) and motions 40944 / 55256 /
   55257, whose `_retarget.source_file` says modded-move packs, not retail;
   those three motions have no CAM record and are labelled modded in the
   index, not counted as retail bound.
4. **Extraction pilot** — 52 decoded AnimIT clips for 10 named motions
   (table below), fetched from old Bannon `clips-animit/<HASH>.json`,
   verified per file (clip_hash, motion_id, frames = linkage frames),
   gzipped into `assets/moves/2k26/clips-animit/<HASH>.json.jgz`
   (6,351,686 bytes total) and registered in the manifest. Selection:
   highest signature-slot count in animit-move-map among verified motions
   whose every linkage clip is already decoded in old Bannon and none was
   in Bannon-game, plus Chokeslam 2/4 to complete item 5.
5. **Chokeslam binding** — `assets/moves/combat_clip_map.json` and
   `assets/moves/move_clip_map.json`: CHOKESLAM 2 / Chokeslam 2 and
   CHOKESLAM 4 / Chokeslam 4 repointed from generic WRESTLING_CHOKESLAM_2/4
   to the paired 2K26 attacker clips K26_50378_ATK_227EDA00 and
   K26_50552_ATK_4535B296 (exact CAM name, exact motion; receiver clips
   K26_50378_VIC_6C8115E8 / K26_50552_VIC_E59CFE9E sit beside them in
   assets/moves/clips/). All other 131 + 254 entries unchanged.

## Side-by-side verification table (this batch)

| Item | 2K26 source file value | Bannon value | Verdict |
|---|---|---|---|
| Chokeslam 2 name/motion | CAMMoveData record 1478: name "Chokeslam 2", motion 50378 | combat/move maps key "CHOKESLAM 2"/"Chokeslam 2" -> K26_50378_ATK_227EDA00 | exact name + motion match |
| Chokeslam 2 attacker clip | linkage clip 227EDA005FAB61C7, MotionArea_50375_50990.clips, 369 frames @60 | k26-baked-manifest K26_50378_ATK_227EDA00 clipHash 227EDA005FAB61C7, full, frameRange 0-368, dur 6.1333; raw clip landed clips-animit/227EDA005FAB61C7.json.jgz, frames in file 369 | exact hash, frames agree (369 = 0..368) |
| Chokeslam 2 receiver clip | linkage clip 6C8115E896ADDE74, 369 frames | K26_50378_VIC_6C8115E8 clipHash 6C8115E896ADDE74, full 0-368; raw landed | exact |
| Chokeslam 2 phases | one full clip pair in source | baked full + lift (0-182) + deliver (182-368) for ATK and VIC | Bannon phase split of the same clip; split points are Bannon-side, not file-given |
| Chokeslam 4 name/motion | CAM record 4707: "Chokeslam 4", motion 50552 | maps -> K26_50552_ATK_4535B296 | exact |
| Chokeslam 4 attacker/receiver | linkage 4535B29607195F35 + E59CFE9E5DAB4A86, 389 frames | K26_50552_ATK_4535B296 / VIC_E59CFE9E, full 0-388, dur 6.4667; raw clips landed, frames in file 389 | exact hash, frames agree |
| Suplex 8 pair | CAM record 9535: "Suplex 8", motion 4022; pair _retarget attacker 5C4DB7777A3038D2 receiver A7904B6E8756D5A1, source MotionArea_04020_04050.clips | pairs-animit/animit_2k26_suplex_8.json byte-exact from old Bannon; performers attacker+receiver; _staging present (receiver offset + ring) | exact; staging is solver-built, drift check in file max 2.1 mm / 0.13 deg |
| Modded pairs 40944/55256/55257 | no CAM record; _retarget.source_file names modded-move packs | landed byte-exact, labelled modded | not retail; not counted bound |
| clips-manifest format | code reads entries[].clip_hash, entries[].motion_id, total_bytes | generated file carries exactly those plus frames/fps/tracks/source_file/bytes/role where file-given | exact field match; loader simulation below |
| Pilot clips (52) | linkage hash/frames/tracks per clip | file clip_hash/motion_id/frames verified equal for 52/52; move_name in file equals CAM/library name (Rock Bottom 1 vs library display "2K26 Rock Bottom 1" is the known creator prefix) | exact; role/phase unknown |
| Rig bones | AnimIT clips carry bone hashes; clip-joint-hashes.json maps 175 hashes to joints, 166-joint skeleton | manifest entries keep hash identity; BANNON_CLIPS2K26.loadClipAnim names tracks via clip-joint-hashes; toBannonClip seam still returns retarget-pending in shipped code | named difference: raw AnimIT clips are loadable/validatable in game but not yet playable on Bannon bodies through that seam; K26 baked + pair clips are the playable form |

Pilot motions:

| Library name | Motion | Clips landed | Frames per clip | Source file | Check |
|---|---:|---:|---|---|---|
| Standing Shiranui 3 | 50704 | 12 | 281, 281, 91, 379, 379, 181, 181, 98, 161, 98, 161, 91 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 12; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| The Last Ride 1 | 50596 | 10 | 577, 577, 156, 156, 234, 117, 233, 117, 233, 234 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 10; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| Small Package Driver | 50951 | 10 | 199, 432, 432, 69, 249, 119, 199, 119, 69, 249 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 10; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| 2K26 Rock Bottom 1 | 50695 | 4 | 421, 126, 421, 126 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 4; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| GTS 2 | 50725 | 4 | 191, 441, 441, 191 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 4; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| GTS 3 | 50982 | 4 | 196, 467, 196, 467 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 4; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| Suplex City | 50697 | 2 | 850, 850 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 2; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| Sit-Out Piledriver 2 | 50969 | 2 | 481, 481 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 2; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| Chokeslam 2 | 50378 | 2 | 369, 369 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 2; clip_hash + motion_id in file match; role/phase unknown, not guessed |
| Chokeslam 4 | 50552 | 2 | 389, 389 | MotionArea_50375_50990.clips (bakedfile03) | frames file = frames linkage for all 2; clip_hash + motion_id in file match; role/phase unknown, not guessed |

Loader simulation (node, mirroring the brick's field reads against the
landed files, not a game boot): manifest 240 entries / 70 motions;
moveClips landed counts 10/10, 4/4, 10/10, 2/2, 4/4, 4/4, 12/12, 2/2,
2/2, 2/2 for the 10 pilot motions; 52/52 pilot clips gunzip + parse +
pass the brick's ok/bones shape check; pair files parse with
attacker+receiver performers and _staging present.

## Extraction plan for the 7,224 file-known motions

File-known means: MotionAreaData range rule names the bank file
(e.g. Animation/Acts/Basic/MotionArea_45250_45280.clips in bakedfile01/03)
but that bank was never extracted, so no clip hashes exist yet for the
motion. Counts: 7,224 motions (6,015 named, 1,127 TBD, 82 unnamed),
11,727 CAM records. They cannot be bound by name-matching; the bank must
be decoded first. Where the material lives, in order:

1. **Already decoded in old Bannon** — `assets/moves/2k26/clips-animit/`
   (raw AnimIT JSON per hash; tree too large for the GitHub API, 502) and
   `clips-animit-retargeted/` (10,409 files, 1.97 GB). Of the 4,829 linkage
   clip hashes, 2,785 are in the retargeted tree and only 188+52 were in
   Bannon-game before/after this batch; 843 CAM records have a decoded clip
   in old Bannon that is still not in Bannon-game. Next batches land those
   by signature/wrestler rank exactly like the pilot (fetch, verify
   hash/motion/frames, gzip, manifest). This covers verified motions only.
2. **Anim26 bundles already in Bannon-game** — top-rope/assets/bundles/
   anim26/ (anim26_01-25 + full_02-09 zips, record_index_22-25). Converted
   k26c/2 clips, 8,298+ stems sent to Top Rope; not in clips-animit form.
   Usable as a hash/motion census for file-known motions (record_index
   rows carry record_index/motion/clip), then land the matching raw clip
   from old Bannon where it exists.
3. **Unextracted banks** — 393 MotionArea files, 514 distinct .clips files,
   1.62 GB in bakedfile01/03 CAKs (animit-coverage cak_census); 124 files
   parsed so far, 11,343 clip records. Decoder: the existing AnimIT clip
   parser that produced clip-catalog.json / move-clip-linkage.json
   (clip record header u32 @0x08 = motion id, verified 100% on 4,543
   MotionArea records) plus CAK extraction (CakeView-class tooling; FNV-1a-64
   path hash verified 799/799). Where the CAKs live: WWE-2k-repo extracted
   subsets (bakedfile01/03) and the Oracle staged-clips route; neither was
   pulled in this batch. Rank banks by named + in-moveset motions per bank
   from the index (source_clip_file column) so each extracted bank binds
   the most selectable moves first.
4. **Sentinel space** — 1,571 records on motions 65535/68214/100000
   (reactions/reversals/system). Clips likely in reversals.clips (2,432
   records, no header motion ids; 221 identified). No binding until a
   record-to-clip link is file-proven; names stay as CAM gives them.

Role/phase rule for every future batch: attacker/receiver and phase are
only written when a file gives them (pair _retarget, K26 ATK/VIC + kind,
k26-clip-roles FK verdicts). Track count alone (73 vs 26) is not a role.

## Video proof

Not done in this batch, stated plainly. This lane has no browser/Chromium
to boot the game and record a paired move, and movement proof is video,
never stills. Prepared recording steps for the parent/browser lane or
owner play-test:

1. Serve Bannon-game main, open index.html, start a match on 2K bodies.
2. Console checks first: `BANNON_CLIPS2K26.ensure()` resolves true;
   `BANNON_CLIPS2K26.status()` shows landedClips 240, landedMotions 70;
   `BANNON_CLIPS2K26.moveClips(50596)` landedCount 10.
3. Record Chokeslam 2 and Chokeslam 4 firing from the combat table
   (attacker K26 clip + receiver VIC clip together, contact and landing),
   and Suplex 8 pair staging via BANNON_PAIR_STAGING.loadPair(
   'animit_2k26_suplex_8') if a consumer path is wired to it.
4. Check by eye: feet grounded, receiver staged at the pair offset (not
   the old hardcoded spot), no floating/phasing; report the video, not
   frames.

## Ranked next batches

1. Land the remaining decoded-in-old-Bannon clips by rank (843 records'
   worth; verified motions, signature first) — same pilot method, no new
   decoding needed. Biggest bound-count gain per byte.
2. Backfill the 28 manifest entries with motion_id null by reading those
   clip files; then role verdicts (FK, k26-clip-roles method) for the
   52 pilot + 188 existing clips so attacker/receiver is file-proven.
3. Pair-building for pilot motions (build_paired_move.py pattern from the
   Suplex 8 pair) so landed raw clips become playable attacker+receiver
   pairs with _staging, starting with The Last Ride 1 / Rock Bottom 1.
4. Extract the highest-ranked unextracted MotionArea banks (named +
   in-moveset motions per bank from the index) via CAK + AnimIT parser;
   this is the only route into the 7,224 file-known motions.
5. Combat/move map exact-name sweep round 2: 15 combat + 19 move-map keys
   match CAM/library names exactly; only Chokeslam 2/4 had paired K26
   clips. As batches 1-4 land clips for Spear (33965), Chokeslam 3/5/6
   (54022/50553/50585), Power of the Punch (50059) etc., repoint those
   keys the same traceable way.
6. Video proof per the steps above; board % moves only then.
