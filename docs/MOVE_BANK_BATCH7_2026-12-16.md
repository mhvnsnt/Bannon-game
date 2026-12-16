# Move-bank batch 7: next 100 plain named motions + 39 pairs — 2026-12-16

Plain words: synced origin/main d976963 (board 46), recounted bound from move-bank-index.json itself (456/14,999 records, 251/8,168 motions, 74 paired motions, 994 manifest clips — batch6 numbers confirmed exact). Landed the next 100 plain named decoded motions by the same rank as batch6 (plain name first — branch words reversal/rev/miss/counter/escape/block/dodge/ground/downed/apron/corner/ladder/table ranked after — then signature slots, then wrestlers, then motion id), pulled decoded from old mhvnsnt/Bannon `assets/moves/2k26/clips-animit/` (read-only; old repo untouched). Every clip verified: ok=true, clip_hash, motion_id and frames exact vs move-clip-linkage.json, gunzip sha256 vs source raw. 39 got a paired attacker+receiver file through the measured hips+contact gate. No name, role or branch invented; manifest role stays unknown, pair roles only from the gate. Board % does not move on file presence; in-game input/play proof still owed.

## Counts (denominators stated)

- Bound records: 456 -> **599 / 14,999** (3.99%)
- Bound motions: 251 -> **351 / 8,168** (4.30%)
- Clips-animit manifest: 994 -> **1382 clips**, 157,780,209 jgz bytes (new 388 clips, 49,699,140 bytes)
- Pairs built this batch: **39**; paired motions union (pair file or K26 ATK+VIC): 74 -> **113 motions / 140 records**
- Old-Bannon decoded not in game: 637 -> **494 records** (637 minus the 143 records bound this batch, same subtraction as batch6)
- Remaining: 14,400 records / 7,817 motions. Decoded plain pool left ~311 motions; file-known tier 11,727 records / 7,224 motions still needs bulk bank decode.

## File move_name variants (bound by motion_id, recorded exact, not renamed)

- Chokeslam 12 (50569): file move_name "Chokeslam 12 3" on both clips.
- Chokeslam 11 (50619): file move_name "Chokeslam 11 2" on all 10 clips.
- Oklahoma Stampede (50476): file move_name "2K26 Oklahoma Stampede" on both clips.
- Wristlock Arm Drag 5 (33027): file move_name "TBD" (unknown in file) on all 34 clips; CAM name kept, nothing invented.
All four are bakedfile03 retail clips with motion_id/hash/frames verified; binding follows motion_id (Chokeslam 16 precedent). A file move_name naming a different move still excludes the motion (batch6 modded-pack rule); none occurred this batch, 0 exclusions.

## Pair gate

Longest frame-matched group exactly 2, both start standing (hips y > -0.35), attacker ends standing (> -0.35), receiver lifted (>0.35) and ends lying (<-0.8), hips xz contact min <=0.5 m. Staging Fz(root.p+root.q*J_Opponent.p) or root-carried zero staging. Formula and contact math reproduced exactly against landed batch5/6 pairs before use (Cactus Driver 0.334 m, Sit-Out Powerbomb 3 0.153 m, Belly-to-Belly Suplex 9 0.150 m). Motions failing the gate keep clips landed, role unknown, no pair forced.

## Video proof

docs/evidence/move-bank-batch7-2026-12-16/pair-build-batch7.mp4 (24.0 s) — Penta Driver 1, Chokeslam 11, Sit-Out Crucifix Powerbomb 1, Oklahoma Stampede, Butterfly Suplex 2, Scoop Slam 3; staged hips side + top-down, HUD bars, frame-diff mean 2.09, eye-checked tile (receiver lift arc + close top-down contact visible on all six). Honest limit: pair-build proof, not in-game input-driven play on bodies; that recording is still owed and is what moves the board.

## Batch 7 motions (388 clips, all verified)

| Motion | CAM name (file) | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 42598 | Running Crossbody 6 | 1 | 2 | 3 (341, 263, 263) | no pair: no exactly-2 longest frame group (341f x1) |
| 50379 | W.M.D | 1 | 2 | 4 (309, 252, 309, 252) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9365, 'min': -0.9382, 'max': -0.0516} |
| 50383 | Downward Spiral | 1 | 2 | 2 (251, 251) | no pair: role gate fail: attacker ends down {'start': -0.0934, 'end': -0.9048, 'min': -0.9433, 'max': 0.0266} |
| 50417 | One-Handed Spinebuster 1 | 1 | 2 | 2 (283, 283) | animit_one_handed_spinebuster_1 |
| 50538 | Penta Driver 1 | 1 | 2 | 10 (91, 591, 591, 91, 111, 416, 371, 111, 416, 371) | animit_penta_driver_1 |
| 50736 | Whippersnapper | 1 | 2 | 2 (291, 291) | no pair: role gate fail: attacker ends down {'start': -0.0562, 'end': -0.9466, 'min': -0.9563, 'max': 0.063} |
| 50821 | Landslide | 1 | 2 | 10 (496, 491, 219, 101, 271, 125, 101, 263, 210, 125) | no pair: no exactly-2 longest frame group (496f x1) |
| 50834 | Samoan Drop 2 | 1 | 2 | 2 (334, 334) | animit_samoan_drop_2 |
| 50838 | Brainbuster 6 | 1 | 2 | 2 (548, 548) | animit_brainbuster_6 |
| 50840 | Bayley to Belly Suplex | 1 | 2 | 4 (105, 251, 105, 251) | animit_bayley_to_belly_suplex |
| 50849 | Sit-Out Crucifix Powerbomb 1 | 1 | 2 | 10 (71, 800, 391, 800, 106, 391, 299, 106, 299, 71) | animit_sit_out_crucifix_powerbomb_1 |
| 50987 | Afterglow Combo | 1 | 2 | 4 (421, 231, 421, 231) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9658, 'max': -0.0302} |
| 33400 | Kinshasa 3 | 1 | 1 | 8 (421, 426, 426, 171, 341, 421, 171, 341) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0832, 'end': -0.0261, 'min': -0.6952, 'max': -0.0261} |
| 42550 | Machka Kick | 1 | 1 | 3 (159, 181, 181) | no pair: role gate fail: starts lying atk{'start': -0.1009, 'end': -0.9658, 'min': -0.9678, 'max': -0.0495} rec{'start': |
| 42578 | Spear 6 | 1 | 1 | 3 (202, 266, 266) | no pair: role gate fail: attacker ends down {'start': -0.1312, 'end': -0.9658, 'min': -0.9658, 'max': -0.1312} |
| 42612 | Last Shot 3 | 1 | 1 | 5 (223, 183, 157, 183, 157) | no pair: no exactly-2 longest frame group (223f x1) |
| 42624 | Clothesline 24 | 1 | 1 | 3 (209, 295, 295) | no pair: role gate fail: attacker ends down {'start': -0.0258, 'end': -0.9658, 'min': -0.9803, 'max': -0.0258} |
| 50412 | High Cross | 1 | 1 | 2 (486, 486) | animit_high_cross |
| 50447 | Love Handle | 1 | 1 | 2 (501, 501) | no pair: role gate fail: attacker ends down {'start': -0.0941, 'end': -0.9458, 'min': -0.9588, 'max': -0.0259} |
| 50479 | Shock Treatment 2 | 1 | 1 | 2 (571, 571) | animit_shock_treatment_2 |
| 50486 | Belly to Back Inverted Slam | 1 | 1 | 2 (414, 414) | animit_belly_to_back_inverted_slam |
| 50493 | Dance Appealing Punch 1 | 1 | 1 | 2 (196, 196) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9715, 'max': -0.0467} |
| 50534 | Release Back Suplex 2 | 1 | 1 | 2 (437, 437) | animit_release_back_suplex_2 |
| 50564 | SVB | 1 | 1 | 4 (540, 540, 171, 171) | animit_svb |
| 50569 | Chokeslam 12 | 1 | 1 | 2 (471, 471) | animit_chokeslam_12 |
| 50587 | Hammerlock Michinoku Driver | 1 | 1 | 10 (666, 87, 666, 87, 71, 71, 287, 269, 287, 269) | animit_hammerlock_michinoku_driver |
| 50619 | Chokeslam 11 | 1 | 1 | 10 (222, 529, 529, 125, 125, 131, 300, 131, 300, 222) | animit_chokeslam_11 |
| 50684 | Scoop Slam & Crawling Headbutt | 1 | 1 | 2 (578, 578) | animit_scoop_slam_crawling_headbutt |
| 50685 | Triple Headbutts | 1 | 1 | 2 (654, 654) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9667, 'min': -1.0082, 'max': 0.0077} |
| 50690 | Guillotine Leg Drop 1 | 1 | 1 | 10 (543, 543, 185, 341, 248, 112, 185, 341, 248, 112) | animit_guillotine_leg_drop_1 |
| 50693 | Neutralizer 2 | 1 | 1 | 2 (538, 538) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9276, 'min': -0.9463, 'max': 0.2301} |
| 50795 | Pop-Up KO  | 1 | 1 | 2 (489, 489) | animit_pop_up_ko |
| 50799 | Hammerlock Wing Clipper  | 1 | 1 | 4 (561, 185, 561, 185) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9897, 'max': 0.309} |
| 50800 | Fire Driver | 1 | 1 | 4 (586, 586, 143, 143) | animit_fire_driver |
| 50812 | Razor's Edge 2 | 1 | 1 | 2 (528, 528) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.5126, 'min': -0.9697, 'max': 0.6837} |
| 50820 | Fallaway Slam 6 | 1 | 1 | 2 (521, 521) | animit_fallaway_slam_6 |
| 50832 | Swinging Side Slam 4 | 1 | 1 | 4 (402, 113, 402, 113) | animit_swinging_side_slam_4 |
| 50910 | Khali Bomb  | 1 | 1 | 2 (424, 424) | animit_khali_bomb |
| 154 | Quick Rear Rope Climb | 0 | 664 | 3 (281, 130, 147) | no pair: no exactly-2 longest frame group (281f x1) |
| 155 | Giant Rope Climb | 0 | 664 | 14 (276, 293, 537, 211, 273, 322, 259, 283, 291, 134, 133, 229, 311, 765) | no pair: no exactly-2 longest frame group (765f x1) |
| 42560 | Fighting Spirit Comeback | 0 | 283 | 11 (151, 161, 161, 351, 131, 351, 381, 131, 381, 351, 351) | animit_fighting_spirit_comeback |
| 50480 | School Boy 1 | 0 | 200 | 2 (149, 149) | no pair: role gate fail: attacker ends down {'start': -0.0941, 'end': -0.7269, 'min': -1.0353, 'max': -0.0847} |
| 50682 | Float-Over Snap Suplex | 0 | 185 | 10 (361, 361, 126, 131, 191, 161, 126, 131, 186, 150) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9658, 'max': 0.1105} |
| 50891 | Pop-Up Cutter | 0 | 163 | 2 (503, 503) | animit_pop_up_cutter |
| 50957 | Upside Down Frown | 0 | 131 | 2 (396, 396) | animit_upside_down_frown |
| 50686 | Gut Punch 2 | 0 | 102 | 2 (325, 325) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0652, 'min': -0.2166, 'max': -0.0501} |
| 50625 | Pendulum Backbreaker 1 | 0 | 84 | 2 (301, 301) | animit_pendulum_backbreaker_1 |
| 50400 | Double Axe Handle Combo | 0 | 83 | 2 (571, 571) | no pair: role gate fail: attacker ends down {'start': -0.0974, 'end': -0.9409, 'min': -0.9409, 'max': -0.0674} |
| 50979 | Suplex Toss 2 | 0 | 82 | 2 (437, 437) | animit_suplex_toss_2 |
| 50719 | Pendulum Backbreaker Stretch | 0 | 79 | 2 (716, 711) | no pair: no exactly-2 longest frame group (716f x1) |
| 50481 | School Boy 2 | 0 | 71 | 2 (131, 131) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.724, 'min': -0.9739, 'max': -0.0558} |
| 50675 | Samoan Drop 6 | 0 | 71 | 2 (419, 419) | animit_samoan_drop_6 |
| 50488 | Sit-Out Powerbomb 1 | 0 | 70 | 8 (508, 508, 183, 102, 102, 191, 109, 109) | animit_sit_out_powerbomb_1 |
| 50963 | Backbreakers/Toss Combo | 0 | 70 | 2 (501, 501) | animit_backbreakers_toss_combo |
| 50692 | European Uppercut 3 | 0 | 68 | 2 (176, 176) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9658, 'max': -0.0353} |
| 50389 | Belly-to-Belly Suplex 1 | 0 | 51 | 2 (246, 220) | no pair: no exactly-2 longest frame group (246f x1) |
| 50566 | Half Hatch Knee Strikes | 0 | 51 | 4 (357, 357, 332, 332) | no pair: role gate fail: attacker ends down {'start': -0.0515, 'end': -0.9466, 'min': -0.9539, 'max': 0.1493} |
| 50637 | Hair Pull Mat Slam 1 | 0 | 49 | 2 (258, 258) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9466, 'min': -0.9555, 'max': -0.0654} |
| 50464 | Suplex 7 | 0 | 47 | 2 (494, 494) | animit_suplex_7 |
| 50966 | Neckbreaker 12 | 0 | 41 | 2 (448, 448) | no pair: role gate fail: attacker ends down {'start': -0.0647, 'end': -0.9466, 'min': -0.9615, 'max': -0.0114} |
| 50616 | Body Scissors 1 | 0 | 39 | 2 (131, 131) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.5552, 'min': -0.9663, 'max': -0.077} |
| 50923 | Inverted Atomic Drop 1 | 0 | 38 | 4 (369, 421, 421, 369) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0248, 'end': -0.0261, 'min': -0.5715, 'max': 0.1104} |
| 42620 | Clothesline 22 | 0 | 35 | 3 (121, 143, 143) | no pair: role gate fail: attacker ends down {'start': -0.1335, 'end': -0.9658, 'min': -0.9724, 'max': -0.1335} |
| 50396 | Single Knee Gutbuster | 0 | 35 | 2 (312, 312) | animit_single_knee_gutbuster |
| 50527 | Airplane Spin 1 | 0 | 35 | 2 (681, 681) | animit_airplane_spin_1 |
| 50476 | Oklahoma Stampede | 0 | 34 | 2 (326, 326) | animit_oklahoma_stampede |
| 50732 | Terminating Knee Smash | 0 | 34 | 4 (281, 229, 229, 291) | no pair: no exactly-2 longest frame group (291f x1) |
| 50742 | Forearm Smash 8 | 0 | 34 | 2 (181, 181) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0648, 'min': -0.1999, 'max': -0.0629} |
| 50890 | Gourdbuster GTS | 0 | 33 | 2 (416, 411) | no pair: no exactly-2 longest frame group (416f x1) |
| 42551 | RVD Comeback | 0 | 32 | 11 (121, 231, 121, 181, 151, 151, 171, 231, 151, 166, 151) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0499, 'end': -0.9466, 'min': -0.9613, 'max': -0.0262} |
| 50706 | Bridging Butterfly Suplex | 0 | 32 | 10 (93, 452, 452, 222, 222, 93, 85, 239, 85, 239) | animit_bridging_butterfly_suplex |
| 1293 | Double Attitude Adjustment 1 | 0 | 31 | 3 (631, 631, 631) | no pair: no exactly-2 longest frame group (631f x3) |
| 50927 | Clubbing Back Strike | 0 | 31 | 2 (193, 193) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.5122, 'min': -0.5135, 'max': -0.0394} |
| 50530 | Fury Punch | 0 | 29 | 2 (139, 139) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9792, 'max': -0.0588} |
| 50694 | Forearm Smash 6 | 0 | 29 | 2 (206, 206) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9715, 'max': -0.0327} |
| 50785 | Tilt-A-Whirl Headscissor | 0 | 29 | 2 (450, 450) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9748, 'max': -0.0016} |
| 50388 | Mat Return 3 | 0 | 28 | 2 (218, 218) | animit_mat_return_3 |
| 50522 | Rolling Pin | 0 | 28 | 2 (285, 285) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.8411, 'min': -0.953, 'max': -0.0181} |
| 50635 | Falcon Arrow 2 | 0 | 28 | 2 (436, 436) | animit_falcon_arrow_2 |
| 50583 | Dropkick 11 | 0 | 27 | 2 (207, 207) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9663, 'min': -0.9712, 'max': -0.0086} |
| 50409 | Knuckle Part | 0 | 25 | 2 (220, 220) | no pair: role gate fail: attacker ends down {'start': -0.0974, 'end': -0.9313, 'min': -0.9607, 'max': -0.0138} |
| 33027 | Wristlock Arm Drag 5 | 0 | 24 | 34 (421, 369, 369, 121, 121, 376, 376, 236, 229, 255, 236, 42, 121, 229, 236, 255, 249, 249, 249, 255, 421, 113, 113, 42, 236, 249, 249, 249, 255, 421, 421, 121, 113, 113) | no pair: no exactly-2 longest frame group (421f x4) |
| 50633 | Cravate Suplex | 0 | 24 | 2 (308, 308) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9728, 'max': 0.4175} |
| 50744 | Gut Kick & Forearm Smash 1 | 0 | 24 | 2 (307, 307) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9277, 'min': -0.9381, 'max': 0.033} |
| 50981 | Headlock Punch 2 | 0 | 22 | 2 (376, 396) | no pair: no exactly-2 longest frame group (396f x1) |
| 1279 | Double Samoan Drop | 0 | 21 | 3 (661, 661, 661) | no pair: no exactly-2 longest frame group (661f x3) |
| 50766 | Swinging Neckbreaker 3 | 0 | 21 | 2 (361, 361) | no pair: role gate fail: attacker ends down {'start': -0.0486, 'end': -0.9466, 'min': -0.9623, 'max': -0.0289} |
| 50784 | Overhand Chop 1 | 0 | 21 | 2 (180, 180) | no pair: role gate fail: attacker ends down {'start': -0.0896, 'end': -0.9466, 'min': -0.9933, 'max': -0.0896} |
| 50402 | Snapmare & Soccerball Kick | 0 | 18 | 2 (356, 356) | no pair: role gate fail: attacker ends down {'start': -0.0227, 'end': -0.9466, 'min': -0.9575, 'max': 0.0371} |
| 50576 | Knee Lift 6 | 0 | 18 | 2 (244, 244) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9806, 'max': -0.063} |
| 42557 | Running European Uppercut 2 | 0 | 17 | 3 (188, 191, 191) | no pair: role gate fail: attacker ends down {'start': -0.0449, 'end': -0.9658, 'min': -0.9658, 'max': -0.0449} |
| 50461 | Neckbreaker 5 | 0 | 17 | 2 (264, 264) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9679, 'max': -0.0154} |
| 42566 | Running Dropkick 1 | 0 | 16 | 3 (249, 122, 122) | no pair: no exactly-2 longest frame group (249f x1) |
| 50558 | Scoop Slam 3 | 0 | 15 | 2 (295, 295) | animit_scoop_slam_3 |
| 50638 | Hair Whip 1 | 0 | 15 | 2 (291, 291) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9466, 'min': -0.9587, 'max': 0.4166} |
| 50967 | Fireman's Carry Flapjack 2 | 0 | 15 | 2 (501, 501) | animit_fireman_s_carry_flapjack_2 |
| 42599 | Running Crossbody 7 | 0 | 14 | 5 (253, 199, 68, 199, 68) | no pair: no exactly-2 longest frame group (253f x1) |
| 50390 | Butterfly Suplex 2 | 0 | 14 | 4 (418, 418, 100, 100) | animit_butterfly_suplex_2 |
| 42595 | Generic Comeback 1 | 0 | 13 | 13 (83, 83, 121, 346, 47, 75, 179, 179, 179, 29, 156, 346, 156) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0977, 'end': -0.201, 'min': -0.3717, 'max': 0.0856} |
| 42604 | Running Dropkick 2 | 0 | 13 | 3 (195, 168, 168) | no pair: no exactly-2 longest frame group (195f x1) |

## Ranked next

1. In-game boot + input recording playing a landed pair (Penta Driver 1 / Sit-Out Powerbomb 3) through BANNON_PAIR_STAGING on bodies in 2K arena — moves board.
2. Bulk bank decode programme (docs/MOVE_BANK_BULK_DECODE_PROGRAMME_2026-12-16.md) — only route into 11,727 file-known records.
3. Batch 8: next 100 decoded-pool plain named motions, same gate (494 records decoded-not-in-game).
4. GABLE 45282 receiver via Oracle MotionArea_45280_45300.clips decode.
5. Sentinel/reversals identification (221/2,432 known), owner video ID for unknowns.
