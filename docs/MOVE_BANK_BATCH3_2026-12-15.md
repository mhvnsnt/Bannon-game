# Move bank batch 3 — 2026-12-15

Plain words: the next 20 highest-ranked named 2K26 moves whose decoded clips were already in old Bannon are now in Bannon-game, every clip checked side by side against the linkage file (hash, motion, frames) and re-checked after gzip (sha256 of the raw JSON). Bound file-present moves 269 -> 293 of 14,999 records, 91 -> 111 of 8,168 motions. No play/video claim; role/segment stay unknown where the file does not give them. Board stays 45% wired-and-proven: file presence is not play proof.

Owner go-ahead Dec 15 2026 to build/boot/record and land anyway; base-exact + pull-animations-correctly laws: plain named moves first, exact file names, unknown stays unknown. Old Bannon read-only; issue #718. This lane touched no pair-builder, roster or arena files; index/manifest updates are append-only (new clip hashes added to the 20 motion rows, totals recomputed from the records).

## Selection (same method as pilot + batch 2)

Verified motions in animit-move-map whose every linkage clip is decoded in old Bannon `clips-animit-retargeted/` and none was in Bannon-game `clips-animit/` (296 hash clips in manifest at batch start, main 32c9947), ranked signature-slot count, then wrestlers, then motion id. 589 candidate motions / 2,438 clips remained before this batch (batch-2 pool 628/2,693 minus its 14 motions, distinct-motion count); this batch takes the next 20 distinct motions, 72 clips.

## Side-by-side verification table

| Library name | Motion | Sig | Wrestlers | Clips | Frames (file = linkage) | move_name in file | Source | Frame-matched groups | Verdict |
|---|---:|---:|---:|---:|---|---|---|---|---|
| Samoan Driver 1 | 50492 | 7 | 8 | 2 | 536, 536 | Samoan Driver 1 | MotionArea_50375_50990.clips | 536x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Jackknife Powerbomb 1 | 50403 | 7 | 6 | 2 | 500, 500 | Jackknife Powerbomb 1 | MotionArea_50375_50990.clips | 500x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Bulldog 1 | 50497 | 6 | 19 | 2 | 292, 292 | Bulldog 1 | MotionArea_50375_50990.clips | 292x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Big Boot 10 | 42569 | 6 | 7 | 3 | 144, 176, 176 | Big Boot 10 | MotionArea_42550_42850.clips | 176x2 + 144x1 | clip_hash+motion_id+frames exact 3/3; role/segment unknown |
| 2K26 Chokeslam 5 | 50553 | 6 | 5 | 2 | 378, 368 | Chokeslam 5 | MotionArea_50375_50990.clips | 378x1 + 368x1 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Seventh Heaven | 50452 | 6 | 4 | 4 | 384, 384, 156, 156 | Seventh Heaven | MotionArea_50375_50990.clips | 384x2 + 156x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 Tombstone Piledriver 3 | 50676 | 6 | 4 | 2 | 541, 541 | Tombstone Piledriver 3 | MotionArea_50375_50990.clips | 541x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Package Piledriver | 50591 | 6 | 3 | 2 | 551, 551 | Package Piledriver | MotionArea_50375_50990.clips | 551x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 1916 | 50749 | 6 | 3 | 2 | 483, 483 | 1916 | MotionArea_50375_50990.clips | 483x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Double Attitude Adjustment 2 | 50944 | 6 | 3 | 4 | 926, 926, 142, 142 | Double Attitude Adjustment 2 | MotionArea_50375_50990.clips | 926x2 + 142x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| Rapid Bionic Elbows | 50424 | 6 | 2 | 2 | 573, 573 | Rapid Bionic Elbows | MotionArea_50375_50990.clips | 573x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Sit-Out Cradle Piledriver | 50775 | 6 | 2 | 2 | 506, 491 | Sit-Out Cradle Piledriver | MotionArea_50375_50990.clips | 506x1 + 491x1 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Styles Clash 1 | 50857 | 6 | 2 | 10 | 147, 514, 514, 232, 232, 147, 262, 401, 262, 401 | Styles Clash 1 | MotionArea_50375_50990.clips | 514x2 + 401x2 + 262x2 + 232x2 + 147x2 | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| Sliding Lariat | 50404 | 5 | 2 | 4 | 187, 688, 187, 688 | Sliding Lariat | MotionArea_50375_50990.clips | 688x2 + 187x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 German Suplex 8 | 50913 | 4 | 36 | 10 | 37, 201, 239, 239, 135, 206, 37, 201, 135, 206 | German Suplex 8 | MotionArea_50375_50990.clips | 239x2 + 206x2 + 201x2 + 135x2 + 37x2 | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| Attitude Adjustment Piledriver | 50642 | 4 | 14 | 2 | 503, 503 | Attitude Adjustment Piledriver | MotionArea_50375_50990.clips | 503x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Powerbomb 7 | 50976 | 4 | 12 | 2 | 441, 441 | Powerbomb 7 | MotionArea_50375_50990.clips | 441x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Running Superkick 2 | 42630 | 4 | 7 | 3 | 296, 322, 322 | Running Superkick 2 | MotionArea_42550_42850.clips | 322x2 + 296x1 | clip_hash+motion_id+frames exact 3/3; role/segment unknown |
| Black Hole Slam 1 | 33024 | 4 | 6 | 4 | 316, 136, 316, 136 | Black Hole Slam 1 | MotionArea_33000_33200.clips | 316x2 + 136x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 Sky High 1 | 50750 | 4 | 5 | 8 | 346, 344, 97, 131, 171, 97, 131, 150 | Sky High 1 | MotionArea_50375_50990.clips | 346x1 + 344x1 + 171x1 + 150x1 + 131x2 + 97x2 | clip_hash+motion_id+frames exact 8/8; role/segment unknown |

Library "2K26 " prefix is the moveset-creator prefix; file move_name is the plain name, kept exact above including any difference from the library name. Frame-matched groups are the only pairing evidence in hand for these clips: equal frame counts suggest attacker/receiver or segment counterparts, but no file gives role (attacker/receiver), segment/branch (hit vs reversal vs miss) or phase for these hashes, so none is labelled ATK/VIC and no playable pair file was fabricated. Pair-building still needs the build_paired_move.py-class retarget + staging solver named in docs/MOVE_BANK_BATCH2_2026-12-15.md; that is a separate lane (pair-builder files untouched here).

Totals: 72 clips, 9,412,092 jgz bytes, verified 72/72 (clip_hash, motion_id, ok=true, frames file = frames linkage; gunzip sha256 = source raw sha256 72/72). Landed gzipped byte-exact source JSON into `assets/moves/2k26/clips-animit/<HASH>.json.jgz`, registered in clips-manifest.json (296 -> 368 entries, 84 -> 104 motions, total_bytes 21,691,872 -> 31,103,964). move-bank-index.json updated append-only: bound_file 269 -> 293/14,999 records, records_with_clips_animit_file 227 -> 251, records_old_decoded_not_in_game 824 -> 800; bound motions 91 -> 111/8,168. bound_code unchanged 77 (no shipped-code reference added; raw AnimIT seam still retarget-pending in shipped code, as recorded in MOVE_BANK_INDEX doc).

## Remaining

569 candidate motions / 2,366 clips still decoded-in-old-Bannon not in game by the same rank; 800 CAM records old-decoded-not-in-game. Next ranked: Wind-Up Uppercut (50770, sig 4), Powerbomb 6 (50968, sig 4), Sit-Out Piledriver 4 (50599), Leaping Tombstone Piledriver (50614), Chokeslam 16 (50874). Board % does not move on file presence; video/play proof owed (steps in docs/MOVE_BANK_INDEX_2026-12-15.md, landedClips now 368).
