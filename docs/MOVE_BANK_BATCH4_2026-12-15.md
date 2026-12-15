# Move bank batch 4 + DIVING_HEADBUTT_GABLE__RECV identification — 2026-12-15

Plain words: the next 20 highest-ranked named 2K26 moves whose decoded clips were already in old Bannon are now in Bannon-game, every clip checked side by side against the linkage file (hash, motion, frames) and re-checked after gzip (sha256 of the raw JSON). Bound file-present moves 293 -> 316 of 14,999 records, 111 -> 131 of 8,168 motions. No play/video claim; role/segment stay unknown where the file does not give them. Board stays 45% wired-and-proven: file presence is not play proof.

Owner go-ahead Dec 15 2026 to land anyway; base-exact + pull-animations-correctly + source-animation laws: plain named moves first, exact file names, unknown stays unknown, both models from the source animation. Old Bannon read-only; issue #718. This lane touched no arena, mixamo or roster files; index/manifest updates are append-only.

## Selection (same method as pilot + batches 2-3)

Verified motions in animit-move-map whose every linkage clip is decoded in old Bannon and none was in Bannon-game `clips-animit/` (368 hash clips in manifest at batch start), ranked signature-slot count, then wrestlers, then motion id. 569 candidate motions / 2,366 clips remained before this batch; this batch takes the next 20 distinct motions, 85 clips, starting Wind-Up Uppercut 50770, Powerbomb 6 50968, Sit-Out Piledriver 4 50599, Leaping Tombstone Piledriver 50614, Chokeslam 16 50874.

## Side-by-side verification table

| Library name | Motion | Sig | Wrestlers | Clips | Frames (file = linkage) | move_name in file | Source | Frame-matched groups | Verdict |
|---|---:|---:|---:|---:|---|---|---|---|---|
| Wind-Up Uppercut | 50770 | 4 | 5 | 2 | 411, 411 | Wind-Up Uppercut | MotionArea_50375_50990.clips | 411x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Powerbomb 6 | 50968 | 4 | 5 | 2 | 491, 481 | Powerbomb 6 | MotionArea_50375_50990.clips | 491x1 + 481x1 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Sit-Out Piledriver 4 | 50599 | 4 | 3 | 4 | 611, 611, 186, 186 | Sit-Out Piledriver 4 | MotionArea_50375_50990.clips | 611x2 + 186x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| Leaping Tombstone Piledriver | 50614 | 4 | 3 | 10 | 296, 438, 431, 296, 203, 101, 146, 203, 101, 146 | Leaping Tombstone Piledriver | MotionArea_50375_50990.clips | 438x1 + 431x1 + 296x2 + 203x2 + 146x2 + 101x2 | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| 2K26 Chokeslam 16 | 50874 | 4 | 3 | 2 | 341, 341 | Chokeslam 10 2 | MotionArea_50375_50990.clips | 341x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Trick Shot | 42606 | 4 | 2 | 3 | 287, 227, 227 | Trick Shot | MotionArea_42550_42850.clips | 287x1 + 227x2 | clip_hash+motion_id+frames exact 3/3; role/segment unknown |
| 2K26 Spear 18 | 42635 | 4 | 2 | 5 | 289, 331, 331, 96, 96 | Spear 18 | MotionArea_42550_42850.clips | 331x2 + 289x1 + 96x2 | clip_hash+motion_id+frames exact 5/5; role/segment unknown |
| Cement Shoes | 50425 | 4 | 2 | 2 | 461, 461 | Cement Shoes | MotionArea_50375_50990.clips | 461x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| 2K26 Diamond Cutter 1 | 50463 | 4 | 2 | 4 | 556, 556, 180, 180 | Diamond Cutter 1 | MotionArea_50375_50990.clips | 556x2 + 180x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| Impaler DDT 3 | 50521 | 4 | 2 | 4 | 489, 489, 194, 194 | Impaler DDT 3 | MotionArea_50375_50990.clips | 489x2 + 194x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| Juggernaut Driver | 50547 | 4 | 2 | 10 | 592, 312, 592, 312, 103, 103, 115, 435, 115, 435 | Juggernaut Driver | MotionArea_50375_50990.clips | 592x2 + 435x2 + 312x2 + 115x2 + 103x2 | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| Big Ending | 50586 | 4 | 2 | 4 | 149, 410, 149, 410 | Big Ending | MotionArea_50375_50990.clips | 410x2 + 149x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| Sister Abigail DDT | 50657 | 4 | 2 | 6 | 321, 321, 236, 141, 141, 236 | Sister Abigail DDT | MotionArea_50375_50990.clips | 321x2 + 236x2 + 141x2 | clip_hash+motion_id+frames exact 6/6; role/segment unknown |
| Bionic Elbow 2 | 50769 | 4 | 2 | 2 | 271, 271 | Bionic Elbow 2 | MotionArea_50375_50990.clips | 271x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| F-5 1 | 50794 | 4 | 2 | 10 | 488, 488, 257, 243, 257, 185, 326, 185, 326, 243 | F-5 1 | MotionArea_50375_50990.clips | 488x2 + 326x2 + 257x2 + 243x2 + 185x2 | clip_hash+motion_id+frames exact 10/10; role/segment unknown |
| 2K26 Pumphandle Slam 2 | 50858 | 4 | 2 | 4 | 126, 421, 421, 126 | Pumphandle Slam 2 | MotionArea_50375_50990.clips | 421x2 + 126x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| GTS 4 | 50929 | 4 | 2 | 4 | 436, 436, 191, 191 | GTS 4 | MotionArea_50375_50990.clips | 436x2 + 191x2 | clip_hash+motion_id+frames exact 4/4; role/segment unknown |
| 2K26 Forearm Smash 7 | 50565 | 3 | 39 | 2 | 297, 297 | Forearm Smash 7 | MotionArea_50375_50990.clips | 297x2 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |
| Brogue Kick 2 | 42616 | 3 | 32 | 3 | 194, 211, 211 | Brogue Kick 2 | MotionArea_42550_42850.clips | 211x2 + 194x1 | clip_hash+motion_id+frames exact 3/3; role/segment unknown |
| 2K26 Chokeslam 7 | 50760 | 3 | 10 | 2 | 411, 408 | Chokeslam 7 | MotionArea_50375_50990.clips | 411x1 + 408x1 | clip_hash+motion_id+frames exact 2/2; role/segment unknown |

Library "2K26 " prefix is the moveset-creator prefix; file move_name is kept exact above, including Chokeslam 16 (50874) whose clips carry move_name "Chokeslam 10 2" in the file — recorded as-is, not renamed, and the motion binding follows the linkage motion_id, not the name string. Frame-matched groups are the only pairing evidence in hand: equal frame counts suggest attacker/receiver or segment counterparts, but no file gives role (attacker/receiver), segment/branch (hit vs reversal vs miss) or phase for these hashes, so none is labelled ATK/VIC and no playable pair file was fabricated (pair where file-proven only). Pair-building remains the build_paired_move.py lane with its measured role gate.

Totals: 85 clips, 12,079,582 jgz bytes, verified 85/85 (clip_hash, motion_id, ok=true, frames file = frames linkage; gunzip sha256 = source raw sha256 85/85). Landed gzipped byte-exact source JSON into `assets/moves/2k26/clips-animit/<HASH>.json.jgz`, registered in clips-manifest.json (368 -> 453 entries, 104 -> 124 motions, total_bytes 31,103,964 -> 43,183,546). move-bank-index.json append-only: bound_file 293 -> 316/14,999 records, records_with_clips_animit_file 251 -> 274, records_old_decoded_not_in_game 800 -> 777; bound motions 111 -> 131/8,168. bound_code unchanged 77.

## DIVING_HEADBUTT_GABLE__RECV — receiver track identification (actual 2K files)

Attacker half held: `assets/moves/clips/DIVING_HEADBUTT_GABLE.json.jgz` (blob 615333367f9c7e2e29ebe772a38b8e0ed939c186, 10,246 B, dur 1.9655, 28 keys, {dur,keys} baked format). Receiver half absent in Bannon-game and old Bannon (404 re-checked this lane). FLYING_HEADBUTT__RECV is a different clip and was NOT substituted; nothing was fabricated from the attacker clip.

Identification from the actual CAM/moveset files: CAMMoveData names Diving Headbutt 1-6 at motions 45111 / 45127 / 45113 / 45036 / 45282 / 45130. The moveset data in animit-move-map (673 movesets) shows motion 45282, library names "2K26 Diving Headbutt 5" and "Diving Headbutt (2k20) - sync", as the signature-slot-41 move of EL GRANDE AMERICANO (char 1393) and EL GRANDE AMERICANO 25 (char 1431) — Chad Gable's persona — and of no other wrestler (2 wrestlers, both that persona, 2 signature slots). The file-given "- sync" name marks it as the paired/sync animation. That is the Gable diving headbutt motion: **45282**, clip file `Animation/Acts/Basic/MotionArea_45280_45300.clips` (bakedfile01 + bakedfile03).

Why no baked RECV landed this lane: motion 45282 is clip_status file-known only — move-clip-linkage and animit-clip-map hold ZERO decoded clips for it (no clip hashes, no frames), and the raw `MotionArea_45280_45300.clips` bank is not in mhvnsnt/WWE-2k-repo muse/2k26-raw subsets (404 in bakedfile01 and bakedfile03, re-checked this lane); it is staged on the Oracle VM at `/data/2k/extracted/2k26-subsets/bakedfile03/Animation/Acts/Basic/MotionArea_45280_45300.clips` (bf03 handoff) whose runners were offline. Baking a duration-matched (1.9655 s) receiver without the actual paired track would break the source-animation law, so the exact next step is: pull that one .clips bank from Oracle (or re-extract bakedfile03), decode motion 45282 with the AnimIT converter, measure attacker/receiver roles from hips trajectory (pair-builder gate, never guessed), retarget/bake the receiver to {dur:1.9655, keys} at `assets/moves/clips/DIVING_HEADBUTT_GABLE__RECV.json.jgz`, and side-by-side it against the attacker clip. Until then the slot 404s once per boot; identification is now file-proven, only the bank pull remains.

## Remaining

549 candidate motions / 2,281 clips still decoded-in-old-Bannon not in game by the same rank; 777 CAM records old-decoded-not-in-game. Next ranked: 2K26 Death Valley Driver 2 (50900, sig 3), 2K26 Death Valley Driver 3 (50908, sig 3), Vertebreaker (50406, sig 3), Rude Awakening (50738, sig 3), Sit-Out Last Ride Powerbomb 2 (50905, sig 3). Board % does not move on file presence; video/play proof owed.

## Ranked next

1. Pull MotionArea_45280_45300.clips from Oracle, decode 45282, bake GABLE__RECV duration-matched (above) — closes the last named boot 404.
2. Batch 5: next 20 ranked motions, same hash-verified method.
3. Pair-build frame-matched groups from batches 3-4 with the measured role gate, video proof both models.
