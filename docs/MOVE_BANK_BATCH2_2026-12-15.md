# Move bank batch 2 — 2026-12-15

Plain words: the next 14 highest-ranked named 2K26 moves whose decoded clips were already in old Bannon are now in Bannon-game, every clip checked side by side against the linkage file (hash, motion, frames). Bound file-present moves 252 -> 269 of 14,999 records, 77 -> 91 of 8,168 motions. No play/video claim; role/segment stay unknown where the file does not give them.

Owner go-ahead Dec 15 2026 13:28 CST to build/boot/record and bake/land with Bannon-game tools. Base-exact + pull-animations-correctly laws applied: plain named moves first, exact file names, unknown stays unknown.

## Selection (same method as pilot)

Verified motions in animit-move-map whose every linkage clip is decoded in old Bannon `clips-animit-retargeted/` (10,409 files) and none was in Bannon-game `clips-animit/` (240 hash clips + manifest at batch start), ranked signature-slot count, then wrestlers, then motion id. 628 candidate motions / 2,693 clips remain in that pool before this batch; this batch takes the top 14 distinct motions, 56 clips.

## Side-by-side verification table

| Library name | Motion | Sig | Wrestlers | Clips | Frames (file = linkage) | move_name in file | Source | Verdict |
|---|---:|---:|---:|---:|---|---|---|---|
| 2K26 Pedigree 3 | 50734 | 14 | 9 | 2 | 516, 516 | Pedigree 3 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Spear 11 | 42552 | 14 | 8 | 5 | 273, 239, 239, 166, 166 | Spear 11 | MotionArea_42550_42850.clips | clip_hash+motion_id+frames exact 5/5; role/segment unknown |
| Sister Abigail 4 | 50947 | 13 | 12 | 4 | 376, 356, 120, 120 | Sister Abigail 4 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 Pedigree 4 | 50416 | 12 | 9 | 4 | 193, 554, 554, 193 | Pedigree 4 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| RKO 4 | 50478 | 10 | 6 | 4 | 306, 306, 196, 196 | RKO 3 2 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 Diamond Cutter 2 | 50485 | 10 | 6 | 2 | 248, 248 | Diamond Cutter 2 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Straight Jacket Neckbreaker 3 | 50777 | 10 | 5 | 2 | 461, 461 | Straight Jacket Neckbreaker 2 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| F-5 3 | 50825 | 10 | 5 | 10 | 487, 487, 61, 147, 217, 177, 61, 147, 217, 177 | F-5 3 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| JKCB | 50673 | 8 | 19 | 2 | 329, 329 | JKCB | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Shining Wizard 2 | 50398 | 8 | 6 | 2 | 306, 302 | Shining Wizard 2 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Hex Effect | 42650 | 8 | 4 | 5 | 341, 336, 138, 336, 138 | Hex Effect | MotionArea_42550_42850.clips | clip_hash+motion_id+frames exact 5/5; role/segment unknown |
| RKO 2 | 50670 | 8 | 4 | 10 | 244, 244, 196, 198, 198, 76, 201, 76, 201, 196 | RKO 2 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| Razor's Edge 1 | 50764 | 8 | 3 | 2 | 608, 608 | Razor's Edge 1 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Brainbuster 5 | 50870 | 7 | 35 | 2 | 442, 442 | Brainbuster 5 | MotionArea_50375_50990.clips | clip_hash+motion_id+frames exact 2/2; role/segment unknown |

Name differences kept exact, not smoothed: library "RKO 4" (motion 50478) clips carry move_name "RKO 3 2" in file; library "Straight Jacket Neckbreaker 3" (50777) clips carry "Straight Jacket Neckbreaker 2". Library "2K26 " prefix is the moveset-creator prefix; file move_name is the plain name (Pedigree 3, Spear 11, etc.).

Totals: 56 clips, 6,595,304 jgz bytes, verified 56/56 (clip_hash, motion_id, ok=true, frames file = frames linkage). Landed gzipped byte-exact source JSON into `assets/moves/2k26/clips-animit/<HASH>.json.jgz`, registered in clips-manifest.json (240 -> 296 entries, 70 -> 84 motions, total_bytes 15,096,568 -> 21,691,872). move-bank-index.json updated: bound_file 252 -> 269/14,999 records, records_with_clips_animit_file 210 -> 227, records_old_decoded_not_in_game 841 -> 824; bound motions 77 -> 91/8,168. bound_code unchanged 77 (no shipped-code reference added; raw AnimIT seam still retarget-pending in shipped code, as recorded in MOVE_BANK_INDEX doc).

## Pair-building: The Last Ride 1 / Rock Bottom 1

Registered in `assets/moves/2k26/pairs-animit/pair-candidates.json`: Last Ride 1 (50596) 10 landed clips in 5 frame-matched groups (577x2, 234x2, 233x2, 156x2, 117x2); Rock Bottom 1 (50695) 4 landed clips in 2 groups (421x2, 126x2). Role (attacker/receiver), segment/branch (hit vs reversal vs miss) and phase are not file-given for these clips (k26-clip-roles has no verdict for these hashes) and stay unknown — no ATK/VIC label was invented and no playable pair file was fabricated. Playable pair-building still needs the build_paired_move.py-class retarget + J_Opponent staging solver that produced pairs-animit/animit_2k26_suplex_8.json; that builder is not held in Bannon-game and code search in old Bannon found no copy (2026-12-15). Next step: recover/rebuild that builder from the Suplex 8 pair format (_retarget + _staging + performers tracks/_root/_hipsLocal), run it on the 577-frame Last Ride group and 421-frame Rock Bottom group first (plain full-move groups), eye-check side by side, then label roles only from the solver/file evidence.

## Remaining

614 candidate motions / 2,637 clips still decoded-in-old-Bannon not in game by the same rank; 824 CAM records old-decoded-not-in-game. Board % does not move on file presence; video/play proof owed.
