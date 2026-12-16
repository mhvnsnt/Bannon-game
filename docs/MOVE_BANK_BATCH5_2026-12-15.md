# Move-bank batch 5 + pair-build + GABLE receiver hunt — 2026-12-15 (lane B)

Plain words: the next 20 plain named moves (ranked by signature slots, then wrestlers using them) were pulled decoded from old Bannon `assets/moves/2k26/clips-animit/`, verified clip by clip, and landed gzipped. 11 of them also got a paired attacker+receiver file built from the retargeted singles. The GABLE receiver is still missing for a stated reason below; nothing was substituted or invented.

## Counts (denominators stated)

- Bound (clip file in Bannon-game): 316 -> **342 / 14,999 records**; motions **151 / 8,168**.
- Clips-animit manifest: 453 -> **550 clips**, 53,583,410 bytes gzipped total.
- Paired attacker+receiver: 30 -> **44 records**; pair files in `pairs-animit/` 8 -> **19**.
- Old-Bannon decoded but not in game: 777 -> **751 records** (next batches).
- Board stays **45%**: in-game input/play proof for these moves is still owed, percentages move only on proof.

## Batch 5 motions (97 clips, all verified hash/motion/frames vs linkage, gunzip SHA checked)

| Motion | File-given name | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 50900 | Death Valley Driver 2 | 3 | 10 | 2 (361, 361) | landed animit_death_valley_driver_2 |
| 50908 | Death Valley Driver 3 | 3 | 7 | 4 (476, 476, 172, 172) | landed animit_death_valley_driver_3 |
| 50406 | Vertebreaker | 3 | 5 | 4 (521, 521, 189, 189) | landed animit_vertebreaker |
| 50738 | Rude Awakening | 3 | 5 | 2 (606, 606) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50905 | Sit-Out Last Ride Powerbomb 2 | 3 | 5 | 10 (1011, 1011, 381, 371, 271, 271, 101, 101, 101, 101) | landed animit_sit_out_last_ride_powerbomb_2 |
| 42593 | Fallaway Moonsault Slam | 3 | 4 | 11 (349, 301, 282, 211, 201, 173, 173, 135, 135, 111, 111) | landed animit_fallaway_moonsault_slam |
| 50426 | RKO 1 | 3 | 3 | 2 (209, 209) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50585 | Chokeslam 6 | 3 | 3 | 2 (461, 461) | landed animit_chokeslam_6 |
| 50603 | The Redeemer 1 | 3 | 3 | 2 (414, 414) | landed animit_the_redeemer_1 |
| 50590 | Burning Hammer 3 | 3 | 2 | 2 (518, 518) | landed animit_burning_hammer_3 |
| 50679 | Front Slam 3 | 3 | 2 | 12 (399, 399, 381, 381, 331, 331, 236, 216, 146, 146, 141, 141) | landed animit_front_slam_3 |
| 50972 | Eat Defeat 1 | 3 | 2 | 2 (328, 328) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 33025 | Kinshasa 1 | 3 | 1 | 14 (406, 396, 316, 316, 267, 267, 226, 226, 151, 151, 151, 127, 31, 31) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50385 | The Devil Inside 1 | 3 | 1 | 4 (443, 443, 113, 113) | landed animit_the_devil_inside_1 |
| 50394 | Cross Rhodes 1 | 3 | 1 | 4 (374, 374, 170, 170) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50418 | The Silencer | 3 | 1 | 4 (361, 361, 106, 106) | held (contact 0.695 m) |
| 50598 | Stone Cold Stunner 1 | 3 | 1 | 2 (203, 203) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50986 | Fisherman Neckbreaker 2 | 3 | 1 | 10 (719, 719, 168, 168, 151, 127, 111, 91, 61, 61) | not plain-pair: role gate fail (hit/reversal/miss branch not plain pair) |
| 50560 | Shoulder Breaker 1 | 2 | 225 | 2 (341, 325) | not plain-pair: no exactly-2 equal-frame group |
| 50550 | Fallaway Slam 3 | 2 | 75 | 2 (416, 416) | landed animit_fallaway_slam_3 |

Role/phase per clip stays `unknown` in the manifest: the clip files do not carry it and it was not guessed. Pair roles were measured, not guessed: longest equal-frame group, attacker ends standing, receiver is lifted (hips max > 0.35) and ends lying; staging from the attacker `J_Opponent` track or the root-carried offset (`tools/retarget/build_paired_move.py`, recovered formula). 7 motions failed that plain-pair gate (Rude Awakening, RKO 1, Eat Defeat 1, Kinshasa 1, Cross Rhodes 1, Stone Cold Stunner 1, Fisherman Neckbreaker 2) — their longest groups are reversal/miss/ground branches, so no pair was forced. Shoulder Breaker 1 has no equal-frame pair (341/325).

## Pair-build proof video

`docs/evidence/move-bank-batch5-2026-12-15/pair-build-batch5.mp4` — Death Valley Driver 2 (motion 50900) then Chokeslam 6 (motion 50585), both bodies large in frame, HUD health bars + input prompt overlay, guide joints from FK of the actual source clips (`tools/retarget/k26-direct.js`) with the pair staging offset, posed in Blender. Frame-difference and eye check recorded in the lane report. Honest limit: this is a pair-build proof render, not in-game input-driven play; the shipped game pair loader (`BANNON_PAIR_STAGING`) still needs a boot/input recording with these pairs, and that is the next proof owed.

## DIVING_HEADBUTT_GABLE__RECV (motion 45282) — not landed, exact gap

- Attacker clip `DIVING_HEADBUTT_GABLE.json.jgz` is in the game (`assets/moves/clips/`); the receiver is not in Bannon-game or old Bannon (code search 0).
- Motion 45282 file-given names: "Diving Headbutt 5" / "Diving Headbutt (2k20) - sync"; source `Animation/Acts/Basic/MotionArea_45280_45300.clips` in bakedfile01 + bakedfile03.
- No clip hashes are known for 45282 (linkage status file-known, no clips decoded), so there is nothing decoded to pull yet.
- WWE-2k-repo main extracted tree holds only bakedfile02.cak + bakedfile50.cak; the bf01/bf03 remainder branches hold inventory/docs, not the extracted `.clips`. A lane-conversion check file (`MotionArea_45280_45300.check.json`, 40 entries, exact bit consumption) proves it was decoded once on the Oracle side, but the decoded clips were not landed.
- Oracle self-hosted runners (oracle-bannon, oracle-ppp) were offline at check time, so the CAK decode route could not run this lane. Web/modding search found no decoded copy of this `.clips` file.
- Next route, in order: (1) Oracle runner back -> decode MotionArea_45280_45300.clips from bakedfile03, bake receiver, wire paired with the GABLE attacker; (2) land bakedfile01/03 extracted subsets in WWE-2k-repo so this never blocks again. No substitute receiver was fabricated.

## Ranked next

1. In-game boot + input recording playing a landed pair (Death Valley Driver 2) through `BANNON_PAIR_STAGING` — moves the board.
2. GABLE receiver via Oracle decode above.
3. Move-bank batch 6: next 20 by the same ranking (751 records still decoded-not-in-game).
4. Role/phase backfill for the 28 unknown-motion manifest entries + batch 3-5 clips from file contents, never guessed.
