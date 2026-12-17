# Move-bank batch 10: remaining 109 plain named decoded motions (pool finished) + 39 pairs — 2026-12-17

Plain words: synced fresh origin/main before building (batch9 base 44cda01, manifest 4,943 clips after waveB; bound recounted from move-bank-index.json itself: 882/14,999 records, 551/8,168 motions, 183 paired motions). Landed the remaining 109 plain named decoded motions (pool finished) by the same rank as batch6/7/8 (plain name first — branch words reversal/rev/miss/counter/escape/block/dodge/ground/downed/apron/corner/ladder/table ranked after — then signature slots, then wrestlers, then motion id), pulled decoded from old mhvnsnt/Bannon `assets/moves/2k26/clips-animit/` + retargeted singles (read-only; old repo untouched). Every clip verified: ok=true, clip_hash, motion_id and frames exact vs move-clip-linkage.json, file move_name exact-or-variant rule as batch7/8, retarget header exact, finite hips, gunzip sha256 vs source raw. Pairs only through the measured hips+contact gate. No name, role or branch invented; manifest role stays unknown, pair roles only from the gate. Board % does not move on file presence; in-game input/play proof still owed.

## Counts (denominators stated)

- Bound records: 882 -> **1039 / 14,999** (6.93%)
- Bound motions: 551 -> **660 / 8,168** (8.08%)
- Clips-animit manifest: 5341 -> **5800 clips**, 534,972,870 jgz bytes (new 459 clips, 61,672,960 bytes)
- Pairs built this batch: **39**; paired motions union (pair file or K26 ATK+VIC): 183 -> **222 motions / 264 records**
- Old-Bannon decoded not in game: 211 -> **54 records** (minus the 157 records bound this batch, same subtraction as batch6/7/8)
- Remaining: 13,960 records / 7,508 motions. Decoded plain pool now exhausted; what remains of old-decoded is branch-named records, and the file-known tier 11,727 records still needs bulk bank decode (AnimIT bank route, Oracle-staged banks).
- Exclusions this batch: 1: 50669 Hangman’s Neckbreaker 6 — file move_name "motion 50669" != CAM ['Hangman’s Neckbreaker 6'] (clip 11AFA0663C6EB62E)

## Pair gate

Longest frame-matched group exactly 2, both start standing (hips y > -0.35), attacker ends standing (> -0.35), receiver lifted (>0.35) and ends lying (<-0.8), hips xz contact min <=0.5 m. Staging Fz(root.p+root.q*J_Opponent.p) or root-carried zero staging. Motions failing the gate keep clips landed, role unknown, no pair forced.

## Video proof

`docs/evidence/move-bank-batch10-2026-12-17/pair-build-batch10.mp4` (533,847 bytes): first 6 pairs built this batch, staged hips side + top-down, blue attacker / red receiver, contact + lift readouts. Tile sheet eye-checked before landing.

## Batch 10 motions (459 clips, all verified)

| Motion | CAM name (file) | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 50975 | Fireman's Carry Front Slam 2 | 0 | 2 | 4 (616, 606, 88, 88) | no pair: no exactly-2 longest frame group (616f x1) |
| 50977 | Wasteland / Senton Combo | 0 | 2 | 2 (635, 635) | animit_wasteland_senton_combo |
| 50985 | Paradise Lock 2 | 0 | 2 | 2 (941, 941) | no pair: role gate fail: attacker ends down {'start': -0.0261, 'end': -0.9468, 'min': -0.9816, 'max': -0.0261} |
| 50989 | Knee Lift/Hurricanrana Combo | 0 | 2 | 2 (486, 462) | no pair: no exactly-2 longest frame group (486f x1) |
| 33004 | Triple Hip Attack | 0 | 1 | 2 (881, 881) | no pair: role gate fail: attacker ends down {'start': -0.0197, 'end': -0.966, 'min': -0.9914, 'max': -0.0197} |
| 33019 | Basement Dropkick 1 | 0 | 1 | 4 (120, 126, 179, 179) | no pair: role gate fail: attacker ends down {'start': -0.0576, 'end': -0.6011, 'min': -0.9516, 'max': 0.0469} |
| 33022 | Leaping Headbutt | 0 | 1 | 10 (61, 61, 95, 361, 51, 29, 373, 95, 361, 373) | no pair: role gate fail: starts lying atk{'start': -0.9656, 'end': -0.0694, 'min': -0.9745, 'max': -0.0255} rec{'start': -0.159, 'end': -0.0648, 'min': -0.5747, 'max': 0.4698} |
| 33026 | Running Hip Attack 3 | 0 | 1 | 23 (161, 142, 142, 191, 401, 191, 22, 191, 61, 153, 22, 191, 24, 191, 121, 326, 326, 301, 191, 301, 61, 127, 91) | no pair: no exactly-2 longest frame group (401f x1) |
| 33036 | Last Shot 2 | 0 | 1 | 12 (209, 101, 72, 41, 61, 22, 209, 53, 34, 231, 101, 231) | no pair: role gate fail: starts lying atk{'start': -0.523, 'end': -0.9334, 'min': -0.9502, 'max': -0.4362} rec{'start': 0.0139, 'end': -0.8143, 'min': -0.9175, 'max': 0.0624} |
| 33039 | Running Knee Strike 6 | 0 | 1 | 16 (256, 201, 221, 35, 91, 88, 31, 61, 15, 239, 61, 31, 221, 239, 256, 201) | no pair: role gate fail: starts lying atk{'start': -0.523, 'end': -0.9334, 'min': -1.0, 'max': -0.4529} rec{'start': -0.0903, 'end': -0.8143, 'min': -0.8172, 'max': -0.0423} |
| 33040 | 201 Facebreaker | 0 | 1 | 17 (14, 291, 291, 61, 173, 173, 58, 30, 33, 351, 327, 291, 173, 173, 327, 327, 291) | no pair: no exactly-2 longest frame group (351f x1) |
| 33401 | Face Rake/Leg Drop Combo | 0 | 1 | 10 (101, 61, 101, 281, 196, 331, 61, 281, 196, 331) | no pair: role gate fail: starts lying atk{'start': -0.9689, 'end': -0.0198, 'min': -0.977, 'max': -0.0176} rec{'start': -0.043, 'end': -0.0198, 'min': -0.9856, 'max': -0.019} |
| 33402 | Flashing Elbow 1 | 0 | 1 | 8 (173, 343, 361, 19, 42, 46, 343, 361) | no pair: role gate fail: starts lying atk{'start': -0.122, 'end': -0.065, 'min': -0.9823, 'max': -0.0044} rec{'start': -0.9656, 'end': -0.9658, 'min': -0.9683, 'max': -0.7942} |
| 42565 | Slingshot Single Leg Dropkick | 0 | 1 | 3 (197, 407, 493) | no pair: no exactly-2 longest frame group (493f x1) |
| 42568 | Jumping Clothesline 5 | 0 | 1 | 3 (305, 182, 182) | no pair: no exactly-2 longest frame group (305f x1) |
| 42572 | Running Knee Lift 3 | 0 | 1 | 3 (163, 222, 222) | no pair: role gate fail: attacker ends down {'start': -0.2167, 'end': -0.9295, 'min': -0.9297, 'max': 0.0761} |
| 42575 | Apollo Comeback | 0 | 1 | 15 (530, 530, 530, 151, 186, 130, 130, 401, 391, 301, 186, 401, 530, 391, 301) | no pair: no exactly-2 longest frame group (530f x4) |
| 42580 | Bayley Comeback | 0 | 1 | 12 (766, 766, 315, 124, 100, 183, 124, 124, 315, 316, 183, 316) | no pair: role gate fail: receiver not lifted+lying {'start': -0.132, 'end': -0.065, 'min': -0.9784, 'max': 0.2243} |
| 42581 | Running Body Press 3 | 0 | 1 | 5 (188, 168, 168, 229, 229) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0398, 'end': -0.0261, 'min': -0.1706, 'max': 0.074} |
| 42585 | Clothesline 29 | 0 | 1 | 3 (291, 261, 261) | no pair: no exactly-2 longest frame group (291f x1) |
| 42602 | Clothesline 18 | 0 | 1 | 3 (227, 206, 206) | no pair: no exactly-2 longest frame group (227f x1) |
| 42613 | Generic Comeback 3 | 0 | 1 | 11 (538, 128, 128, 128, 227, 211, 538, 94, 227, 211, 94) | no pair: role gate fail: receiver not lifted+lying {'start': -0.249, 'end': -0.065, 'min': -0.2869, 'max': 0.0875} |
| 42614 | Running Sweep | 0 | 1 | 3 (167, 184, 184) | no pair: role gate fail: starts lying atk{'start': -0.1187, 'end': -0.9647, 'min': -0.9647, 'max': -0.1187} rec{'start': -0.6056, 'end': -0.0648, 'min': -0.9326, 'max': -0.0556} |
| 42615 | Shotgun Dropkick 5 | 0 | 1 | 3 (376, 306, 306) | no pair: no exactly-2 longest frame group (376f x1) |
| 42645 | Single Barrell Dropkick | 0 | 1 | 3 (281, 312, 312) | no pair: role gate fail: attacker ends down {'start': -0.0475, 'end': -0.9658, 'min': -0.9874, 'max': -0.0475} |
| 42646 | Cartwheel Back Elbow | 0 | 1 | 3 (429, 275, 275) | no pair: no exactly-2 longest frame group (429f x1) |
| 42684 | Corkscrew Enzuigiri | 0 | 1 | 3 (280, 227, 227) | no pair: no exactly-2 longest frame group (280f x1) |
| 50384 | Sit-Out Gourdbuster 1 | 0 | 1 | 2 (376, 376) | animit_sit_out_gourdbuster_1 |
| 50392 | Truth or Consequences | 0 | 1 | 2 (383, 383) | animit_truth_or_consequences |
| 50393 | Knee Strikes & Roundhouse Kick | 0 | 1 | 2 (403, 403) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.065, 'min': -0.2126, 'max': 0.0603} |
| 50411 | Slingshot Backbreaker 3 | 0 | 1 | 2 (441, 441) | animit_slingshot_backbreaker_3 |
| 50422 | Butterfly Backbreaker 2 | 0 | 1 | 2 (706, 706) | animit_butterfly_backbreaker_2 |
| 50431 | G-Grip | 0 | 1 | 2 (341, 341) | no pair: role gate fail: attacker ends down {'start': -0.1336, 'end': -0.931, 'min': -0.9732, 'max': -0.0663} |
| 50435 | Gorilla Press Slam 3 | 0 | 1 | 2 (441, 441) | animit_gorilla_press_slam_3 |
| 50437 | Shoulder Breaker 2 | 0 | 1 | 2 (271, 271) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0943, 'end': -0.0943, 'min': -0.2056, 'max': 0.0948} |
| 50438 | Perfect Knee Lift | 0 | 1 | 2 (381, 381) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9724, 'max': -0.0472} |
| 50442 | Sit-Out Shoulder Breaker | 0 | 1 | 2 (301, 326) | no pair: no exactly-2 longest frame group (326f x1) |
| 50459 | Belly-to-Belly Suplex 11 | 0 | 1 | 4 (129, 441, 441, 129) | no pair: role gate fail: attacker ends down {'start': -0.1023, 'end': -0.9658, 'min': -0.9848, 'max': 0.3462} |
| 50466 | Ireland's Call | 0 | 1 | 4 (105, 480, 480, 105) | animit_ireland_s_call |
| 50470 | Delayed Gut Buster | 0 | 1 | 2 (771, 771) | animit_delayed_gut_buster |
| 50473 | Spinning Side Slam 3 | 0 | 1 | 2 (247, 247) | animit_spinning_side_slam_3 |
| 50475 | Jackknife Powerslam | 0 | 1 | 4 (422, 422, 130, 130) | animit_jackknife_powerslam |
| 50483 | Gutbuster 2 | 0 | 1 | 2 (247, 247) | animit_gutbuster_2 |
| 50490 | Back Stabber 3 | 0 | 1 | 2 (597, 597) | animit_back_stabber_3 |
| 50494 | Flatliner 3 | 0 | 1 | 4 (162, 368, 162, 368) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9706, 'max': 0.2819} |
| 50514 | Running Kick | 0 | 1 | 2 (307, 307) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9569, 'max': -0.0393} |
| 50516 | Gutwrench Suplex 3 | 0 | 1 | 2 (401, 365) | no pair: no exactly-2 longest frame group (401f x1) |
| 50529 | Headbutt 15 | 0 | 1 | 2 (311, 311) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9682, 'max': -0.0472} |
| 50532 | Belly-to-Belly Suplex 3 | 0 | 1 | 2 (323, 323) | animit_belly_to_belly_suplex_3 |
| 50533 | Monstrous Punch | 0 | 1 | 2 (301, 301) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9714, 'max': -0.0491} |
| 50537 | Elbow Breaker | 0 | 1 | 2 (663, 663) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0648, 'min': -0.3016, 'max': -0.0041} |
| 50540 | Military Press Spinebuster | 0 | 1 | 2 (451, 451) | animit_military_press_spinebuster |
| 50543 | Military Press Chokeslam | 0 | 1 | 2 (469, 469) | animit_military_press_chokeslam |
| 50551 | Overhand Brain Chop 2 | 0 | 1 | 2 (415, 415) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9827, 'min': -1.0028, 'max': 0.0256} |
| 50562 | Snap Suplex 5 | 0 | 1 | 2 (431, 431) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9757, 'max': 0.273} |
| 50563 | Sidewalk Slam 7 | 0 | 1 | 4 (156, 551, 551, 156) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9978, 'max': 0.1342} |
| 50567 | Front Facelock X-Factor | 0 | 1 | 4 (514, 193, 514, 193) | no pair: role gate fail: attacker ends down {'start': -0.1023, 'end': -0.9366, 'min': -0.9598, 'max': 0.4543} |
| 50571 | Headbutt 14 | 0 | 1 | 2 (301, 301) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.998, 'max': -0.0448} |
| 50579 | Atomic Drop 4 | 0 | 1 | 2 (480, 480) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.0198, 'min': -0.4496, 'max': -0.0159} |
| 50581 | Single Axe Handle 1 | 0 | 1 | 4 (271, 271, 271, 271) | no pair: no exactly-2 longest frame group (271f x4) |
| 50601 | KO 1 | 0 | 1 | 2 (291, 291) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9273, 'min': -0.9448, 'max': -0.0337} |
| 50604 | Pumphandle Neckbreaker 1 | 0 | 1 | 2 (528, 528) | animit_pumphandle_neckbreaker_1 |
| 50608 | Manhattan Drop/Discus Lariat | 0 | 1 | 2 (391, 391) | animit_manhattan_drop_discus_lariat |
| 50610 | Wind-Up Punch | 0 | 1 | 2 (299, 299) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9735, 'max': -0.0482} |
| 50612 | Drop Down Uppercut | 0 | 1 | 2 (361, 361) | no pair: role gate fail: receiver not lifted+lying {'start': -0.094, 'end': -0.0648, 'min': -0.9631, 'max': 0.0563} |
| 50628 | Snatch & Release Back Suplex | 0 | 1 | 2 (271, 271) | animit_snatch_release_back_suplex |
| 50636 | Jumping DDT 3 | 0 | 1 | 10 (190, 148, 440, 440, 190, 106, 165, 106, 165, 148) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9466, 'min': -0.9466, 'max': 0.0636} |
| 50644 | Windmill Gutbuster | 0 | 1 | 2 (413, 413) | animit_windmill_gutbuster |
| 50647 | Double Underhook DDT 1 | 0 | 1 | 10 (389, 389, 233, 233, 171, 171, 167, 196, 167, 196) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9466, 'min': -0.9477, 'max': -0.0269} |
| 50662 | Northern Lights/Brainbuster | 0 | 1 | 2 (491, 491) | animit_northern_lights_brainbuster |
| 50666 | Sit-Out Piledriver 6 | 0 | 1 | 4 (593, 235, 593, 235) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9658, 'max': 0.331} |
| 50667 | Snap Suplex 7 | 0 | 1 | 2 (416, 416) | animit_snap_suplex_7 |
| 50668 | Swinging Leghook Slam | 0 | 1 | 12 (430, 430, 510, 290, 290, 91, 281, 221, 510, 91, 270, 221) | no pair: role gate fail: attacker ends down {'start': -0.1009, 'end': -0.9466, 'min': -0.9839, 'max': 0.012} |
| 50683 | Fisherman Driver 2 | 0 | 1 | 10 (389, 389, 171, 141, 218, 67, 141, 218, 171, 67) | animit_fisherman_driver_2 |
| 50688 | Ricola Bomb | 0 | 1 | 2 (631, 631) | animit_ricola_bomb |
| 50691 | Uranage 7 | 0 | 1 | 4 (408, 408, 183, 183) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -1.0657, 'max': 0.3427} |
| 50702 | Tree Slam | 0 | 1 | 2 (684, 684) | animit_tree_slam |
| 50709 | School Boy Powerbomb 1 | 0 | 1 | 2 (441, 441) | animit_school_boy_powerbomb_1 |
| 50712 | Cravate Neckbreaker | 0 | 1 | 2 (389, 389) | no pair: role gate fail: attacker ends down {'start': -0.0261, 'end': -0.9466, 'min': -0.9513, 'max': 0.0241} |
| 50728 | Drop Down Overhead Kick | 0 | 1 | 2 (361, 361) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0498, 'end': -0.1009, 'min': -0.9683, 'max': 0.0184} |
| 50740 | Kneeling Jawbreaker | 0 | 1 | 2 (393, 393) | no pair: role gate fail: attacker ends down {'start': -0.0518, 'end': -0.9466, 'min': -0.9685, 'max': 0.0352} |
| 50746 | Foot Stomp/Discus Lariat Combo | 0 | 1 | 2 (393, 393) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9903, 'max': 0.0182} |
| 50753 | Tombstone Lungblower | 0 | 1 | 10 (171, 131, 478, 131, 478, 171, 321, 206, 321, 206) | animit_tombstone_lungblower |
| 50758 | Dark Matter | 0 | 1 | 10 (381, 381, 371, 199, 199, 111, 287, 111, 287, 349) | no pair: role gate fail: attacker ends down {'start': -0.0581, 'end': -0.9371, 'min': -0.9459, 'max': -0.0023} |
| 50778 | Alabama Slam Facebuster | 0 | 1 | 2 (481, 481) | animit_alabama_slam_facebuster |
| 50783 | Chop Combination | 0 | 1 | 2 (441, 441) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.966, 'min': -0.9685, 'max': -0.0427} |
| 50788 | Slapjack | 0 | 1 | 4 (431, 436, 431, 431) | no pair: no exactly-2 longest frame group (436f x1) |
| 50789 | Victory Roll Jumping Foot Stomp 2 | 0 | 1 | 10 (381, 306, 381, 101, 306, 148, 292, 148, 292, 101) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -1.0098, 'max': -0.0514} |
| 50808 | Hawaiian Drop | 0 | 1 | 4 (334, 334, 185, 185) | animit_hawaiian_drop |
| 50815 | Front Thrust Kick 1 | 0 | 1 | 2 (281, 281) | no pair: role gate fail: attacker ends down {'start': -0.0198, 'end': -0.9295, 'min': -0.9366, 'max': -0.0179} |
| 50831 | Headlock Eye Poke | 0 | 1 | 2 (338, 338) | no pair: role gate fail: attacker ends down {'start': -0.0646, 'end': -0.5126, 'min': -0.5252, 'max': -0.0646} |
| 50847 | Scoop Slam/Leg Drop | 0 | 1 | 10 (112, 697, 112, 697, 317, 221, 441, 317, 221, 441) | animit_scoop_slam_leg_drop |
| 50864 | Marching Suplex | 0 | 1 | 2 (690, 690) | animit_marching_suplex |
| 50878 | Cobra Clutch Slam | 0 | 1 | 2 (440, 440) | animit_cobra_clutch_slam |
| 50883 | End of the Trail | 0 | 1 | 4 (135, 575, 575, 135) | animit_end_of_the_trail |
| 50886 | Gory Special Flatliner | 0 | 1 | 10 (831, 831, 91, 190, 111, 61, 151, 61, 127, 190) | animit_gory_special_flatliner |
| 50888 | Arm Wrench Pele Kick | 0 | 1 | 2 (425, 425) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0649, 'min': -0.9673, 'max': -0.042} |
| 50889 | Diced Bread | 0 | 1 | 2 (531, 516) | no pair: no exactly-2 longest frame group (531f x1) |
| 50892 | Headstand Headscissor | 0 | 1 | 2 (572, 572) | no pair: role gate fail: attacker ends down {'start': -0.041, 'end': -0.9466, 'min': -0.9666, 'max': -0.041} |
| 50895 | Spinning Fisherman Driver | 0 | 1 | 10 (448, 448, 191, 121, 261, 71, 121, 261, 191, 71) | animit_spinning_fisherman_driver |
| 50906 | Stalling Butterfly Suplex | 0 | 1 | 2 (808, 808) | animit_stalling_butterfly_suplex |
| 50909 | Knee Lift / Poison Rana | 0 | 1 | 2 (346, 346) | no pair: role gate fail: attacker ends down {'start': -0.0106, 'end': -0.9647, 'min': -1.009, 'max': -0.0097} |
| 50915 | Leg Pick & Leg Drop 1 | 0 | 1 | 2 (397, 397) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9666, 'max': -0.06} |
| 50930 | Tongan Twist 2 | 0 | 1 | 4 (675, 701, 675, 701) | no pair: role gate fail: attacker ends down {'start': -0.0569, 'end': -0.9464, 'min': -0.9645, 'max': -0.0248} |
| 50938 | Triple Rolling Butterfly Suplex | 0 | 1 | 2 (992, 992) | animit_triple_rolling_butterfly_suplex |
| 50940 | Irish Curse Trifecta | 0 | 1 | 2 (961, 961) | animit_irish_curse_trifecta |
| 50948 | Hammerlock Leg Sweep | 0 | 1 | 2 (561, 561) | no pair: role gate fail: attacker ends down {'start': -0.0563, 'end': -0.9466, 'min': -0.9637, 'max': -0.0423} |
| 50952 | Roode Bomb | 0 | 1 | 4 (492, 143, 492, 143) | animit_roode_bomb |
| 50971 | Tripleta | 0 | 1 | 2 (1056, 1056) | animit_tripleta |
