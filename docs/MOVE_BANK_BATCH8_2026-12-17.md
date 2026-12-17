# Move-bank batch 8: next 100 plain named motions + 36 pairs — 2026-12-17

Plain words: batch7 already landed on origin/main (0150569), so this is the next chunk. Synced fresh origin/main, recounted bound from move-bank-index.json itself (599/14,999 records, 351/8,168 motions, 113 paired motions, 1382 manifest clips — batch7 numbers confirmed exact). Landed the next 100 plain named decoded motions by the same rank as batch6/7 (plain name first — branch words reversal/rev/miss/counter/escape/block/dodge/ground/downed/apron/corner/ladder/table ranked after — then signature slots, then wrestlers, then motion id), pulled decoded from old mhvnsnt/Bannon `assets/moves/2k26/clips-animit/` + retargeted singles (read-only; old repo untouched). Every clip verified: ok=true, clip_hash, motion_id and frames exact vs move-clip-linkage.json, file move_name exact-or-variant rule as batch7, retarget header exact, gunzip sha256 vs source raw. Pairs only through the measured hips+contact gate. No name, role or branch invented; manifest role stays unknown, pair roles only from the gate. Board % does not move on file presence; in-game input/play proof still owed.

## Counts (denominators stated)

- Bound records: 599 -> **741 / 14,999** (4.94%)
- Bound motions: 351 -> **451 / 8,168** (5.52%)
- Clips-animit manifest: 1382 -> **1777 clips**, 200,383,918 jgz bytes (new 395 clips, 42,603,709 bytes)
- Pairs built this batch: **36**; paired motions union (pair file or K26 ATK+VIC): 113 -> **149 motions / 182 records**
- Old-Bannon decoded not in game: 494 -> **352 records** (494 minus the 142 records bound this batch, same subtraction as batch6/7)
- Remaining: 14,258 records / 7,717 motions. Decoded plain pool left ~211 motions by candidate count; file-known tier 11,727 records still needs bulk bank decode (AnimIT bank route).
- Exclusions this batch: 0

## Pair gate

Longest frame-matched group exactly 2, both start standing (hips y > -0.35), attacker ends standing (> -0.35), receiver lifted (>0.35) and ends lying (<-0.8), hips xz contact min <=0.5 m. Staging Fz(root.p+root.q*J_Opponent.p) or root-carried zero staging. Motions failing the gate keep clips landed, role unknown, no pair forced.

## Video proof

docs/evidence/move-bank-batch8-2026-12-17/pair-build-batch8.mp4 (24.0 s, 960x540, 30 fps, 720 frames, h264, 485,479 bytes, ffprobe verified) — Mat Return 2, Suplex 6, Gorilla Press Slam 2, Backbreaker 4, Fireman's Carry Sidewalk Slam, Swinging Gutbuster 1; staged hips side + top-down, HUD bars, frame-diff mean 0.305 (240x135 gray), eye-checked tile (receiver lift arc + close top-down contact visible on all six, contact min 0.0-0.24 m on shown six). Honest limit: pair-build proof, not in-game input-driven play on bodies; that recording is still owed and is what moves the board.

## Batch 8 motions (395 clips, all verified)

| Motion | CAM name (file) | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 50526 | Mat Return 2 | 0 | 13 | 2 (286, 286) | animit_mat_return_2 |
| 50630 | Suplex 6 | 0 | 13 | 10 (476, 476, 251, 159, 165, 199, 251, 159, 165, 199) | animit_suplex_6 |
| 50955 | Sidewalk Slam 3 | 0 | 13 | 2 (322, 322) | no pair: role gate fail: attacker ends down {'start': -0.0576, 'end': -0.9466, 'min': -0.9703, 'max': 0.2002} |
| 42577 | Running Crossbody 3 | 0 | 12 | 3 (309, 226, 226) | no pair: no exactly-2 longest frame group (309f x1) |
| 50517 | Face Gouge 1 | 0 | 12 | 2 (229, 268) | no pair: no exactly-2 longest frame group (268f x1) |
| 50853 | Headbutt 6 | 0 | 12 | 2 (241, 241) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9375, 'min': -0.9506, 'max': -0.0376} |
| 50880 | Gorilla Press Slam 2 | 0 | 12 | 2 (467, 467) | animit_gorilla_press_slam_2 |
| 50922 | Backbreaker 4 | 0 | 12 | 2 (356, 356) | animit_backbreaker_4 |
| 42556 | Clothesline 14 | 0 | 11 | 3 (155, 166, 166) | no pair: role gate fail: attacker ends down {'start': -0.1152, 'end': -0.9658, 'min': -1.0094, 'max': -0.1152} |
| 50544 | Facebuster 2 | 0 | 11 | 2 (228, 228) | no pair: role gate fail: attacker ends down {'start': -0.0941, 'end': -0.9273, 'min': -0.9654, 'max': -0.004} |
| 50713 | Face-Plant | 0 | 11 | 2 (251, 251) | no pair: role gate fail: attacker ends down {'start': -0.035, 'end': -0.9273, 'min': -0.9403, 'max': -0.0278} |
| 50836 | Pumphandle Suplex 4 | 0 | 11 | 2 (307, 307) | no pair: role gate fail: attacker ends down {'start': -0.0198, 'end': -0.9658, 'min': -0.9673, 'max': 0.2601} |
| 50925 | Exploder Suplex 5 | 0 | 11 | 2 (374, 374) | no pair: role gate fail: attacker ends down {'start': -0.0442, 'end': -0.9466, 'min': -0.9508, 'max': 0.2791} |
| 50945 | Fireman's Carry Sidewalk Slam | 0 | 11 | 10 (261, 444, 444, 103, 261, 67, 103, 240, 250, 67) | animit_fireman_s_carry_sidewalk_slam |
| 33005 | Snapmare & Big Boot | 0 | 10 | 17 (146, 171, 96, 73, 146, 243, 131, 71, 21, 35, 17, 171, 28, 15, 11, 161, 181) | no pair: no exactly-2 longest frame group (243f x1) |
| 42562 | Finn Comeback 2 | 0 | 10 | 13 (131, 111, 111, 281, 111, 111, 181, 181, 191, 181, 281, 191, 181) | no pair: role gate fail: starts lying atk{'start': -0.1623, 'end': -0.065, 'min': -0.9316, 'max': 0.3152} rec{'start': -0.4424, 'end': -0.9658, 'min': -0.9737, 'max': -0.0609} |
| 42608 | Kitchen Sink 3 | 0 | 10 | 3 (131, 188, 188) | no pair: role gate fail: attacker ends down {'start': -0.0891, 'end': -0.9658, 'min': -0.9658, 'max': 0.2105} |
| 50387 | Neckbreaker 1 | 0 | 10 | 2 (251, 231) | no pair: no exactly-2 longest frame group (251f x1) |
| 50415 | Triple H Comeback | 0 | 10 | 10 (264, 215, 62, 264, 55, 131, 135, 135, 131, 215) | no pair: role gate fail: receiver not lifted+lying {'start': -0.2252, 'end': -0.9466, 'min': -0.9809, 'max': 0.0779} |
| 50615 | Spinning Leg Lariat 2 | 0 | 10 | 2 (219, 219) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9652, 'min': -0.9722, 'max': -0.0117} |
| 50651 | Swinging Gutbuster 1 | 0 | 10 | 2 (376, 376) | animit_swinging_gutbuster_1 |
| 50763 | Arm Trapped Hatch Suplex | 0 | 10 | 2 (291, 291) | animit_arm_trapped_hatch_suplex |
| 50899 | Two-Handed Chokebomb | 0 | 10 | 4 (366, 366, 179, 179) | no pair: role gate fail: attacker ends down {'start': -0.0572, 'end': -0.9466, 'min': -0.9656, 'max': 0.5093} |
| 50962 | Snapmare & Hesitation Dropkick 1 | 0 | 10 | 2 (390, 390) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9722, 'max': -0.0013} |
| 42583 | Running Forearm Smash 3 | 0 | 9 | 5 (171, 164, 158, 158, 171) | no pair: role gate fail: receiver not lifted+lying {'start': -0.1316, 'end': -0.1009, 'min': -0.9619, 'max': -0.0703} |
| 50499 | Double Arm Lock Sault | 0 | 9 | 2 (254, 254) | animit_double_arm_lock_sault |
| 50627 | Snapmare & Face Scrape | 0 | 9 | 2 (311, 311) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9691, 'max': -0.0071} |
| 50648 | Inverted Atomic Drop Combo | 0 | 9 | 2 (602, 602) | animit_inverted_atomic_drop_combo |
| 42558 | Basement Dropkick 3 | 0 | 8 | 3 (188, 176, 176) | no pair: no exactly-2 longest frame group (188f x1) |
| 42603 | Jumping Knee Strike 6 | 0 | 8 | 3 (131, 109, 109) | no pair: no exactly-2 longest frame group (131f x1) |
| 50397 | Butterfly Powerbomb 2 | 0 | 8 | 10 (498, 498, 208, 22, 22, 88, 251, 208, 88, 251) | animit_butterfly_powerbomb_2 |
| 50477 | Arm Wrench DDT | 0 | 8 | 2 (351, 336) | no pair: no exactly-2 longest frame group (351f x1) |
| 50500 | Facebuster 3 | 0 | 8 | 2 (246, 246) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9724, 'max': 0.3034} |
| 50677 | Short-Arm Clothesline 2 | 0 | 8 | 2 (213, 213) | no pair: role gate fail: attacker ends down {'start': -0.0296, 'end': -0.9502, 'min': -0.9639, 'max': -0.015} |
| 50748 | Single Underhook Facebuster | 0 | 8 | 12 (147, 311, 310, 147, 151, 516, 78, 151, 151, 511, 78, 127) | no pair: no exactly-2 longest frame group (516f x1) |
| 50919 | Gutwrench Powerbomb 2 | 0 | 8 | 2 (324, 324) | animit_gutwrench_powerbomb_2 |
| 42594 | Zayn Comeback | 0 | 7 | 7 (389, 389, 278, 278, 30, 60, 31) | no pair: role gate fail: receiver not lifted+lying {'start': -0.1167, 'end': -0.9466, 'min': -0.9787, 'max': -0.0307} |
| 50700 | Step Kick 1 | 0 | 7 | 2 (375, 375) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0648, 'min': -0.2564, 'max': -0.0019} |
| 50802 | Gorilla Press/Moonsault Combo | 0 | 7 | 4 (745, 745, 144, 144) | animit_gorilla_press_moonsault_combo |
| 50807 | Falling Powerbomb | 0 | 7 | 10 (467, 201, 467, 198, 189, 189, 152, 406, 152, 406) | animit_falling_powerbomb |
| 50867 | Charlotte's Web | 0 | 7 | 8 (59, 431, 186, 186, 59, 306, 431, 306) | no pair: role gate fail: starts lying atk{'start': -0.4743, 'end': -0.9746, 'min': -0.9746, 'max': -0.251} rec{'start': -0.8181, 'end': -0.0261, 'min': -0.9809, 'max': -0.0128} |
| 50949 | Sit-Out Gourdbuster 2 | 0 | 7 | 2 (496, 480) | no pair: no exactly-2 longest frame group (496f x1) |
| 50959 | Snapmare & Corkscrew Roundhouse | 0 | 7 | 2 (337, 337) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9365, 'min': -0.9493, 'max': -0.0369} |
| 50980 | Knee Lift/Double Axe Handle | 0 | 7 | 2 (378, 378) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9684, 'max': 0.1285} |
| 33008 | Old School | 0 | 6 | 24 (672, 288, 328, 276, 63, 672, 118, 297, 231, 288, 232, 231, 297, 276, 328, 257, 328, 257, 118, 232, 328, 257, 257, 63) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0895, 'end': -0.9266, 'min': -0.9325, 'max': 0.0169} |
| 42617 | Rolling Wheel Kick 1 | 0 | 6 | 3 (254, 181, 181) | no pair: no exactly-2 longest frame group (254f x1) |
| 50381 | Pumphandle Drop 1 | 0 | 6 | 2 (364, 364) | animit_pumphandle_drop_1 |
| 50399 | Canadian Neckbreaker | 0 | 6 | 2 (491, 491) | animit_canadian_neckbreaker |
| 50456 | Float-Over Russian Leg Sweep 2 | 0 | 6 | 4 (359, 423, 171, 171) | no pair: no exactly-2 longest frame group (423f x1) |
| 50513 | Short-Arm Chops | 0 | 6 | 2 (315, 315) | no pair: role gate fail: attacker ends down {'start': -0.0195, 'end': -0.9466, 'min': -0.9687, 'max': -0.0195} |
| 50622 | Enzu Lariat 1 | 0 | 6 | 2 (266, 266) | no pair: role gate fail: attacker ends down {'start': -0.0416, 'end': -0.9275, 'min': -0.932, 'max': -0.0397} |
| 50623 | Rib Breaker Combo | 0 | 6 | 2 (632, 632) | animit_rib_breaker_combo |
| 50639 | Suplex Toss 1 | 0 | 6 | 2 (347, 347) | animit_suplex_toss_1 |
| 50643 | Uranage 1 | 0 | 6 | 2 (263, 263) | animit_uranage_1 |
| 50674 | Single Arm Back Body Drop 1 | 0 | 6 | 2 (334, 334) | animit_single_arm_back_body_drop_1 |
| 50743 | Forearm Smash 5 | 0 | 6 | 2 (146, 146) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0668, 'min': -0.1585, 'max': -0.0345} |
| 50757 | Elbow Smash | 0 | 6 | 2 (327, 327) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9365, 'min': -0.9573, 'max': -0.0458} |
| 50782 | Arm Wrench Heel Kick | 0 | 6 | 2 (329, 329) | no pair: role gate fail: attacker ends down {'start': -0.0053, 'end': -0.4798, 'min': -0.5759, 'max': 0.018} |
| 50846 | Brainbuster 4 | 0 | 6 | 2 (429, 429) | animit_brainbuster_4 |
| 50850 | Pumphandle Gutbuster 2 | 0 | 6 | 2 (532, 532) | animit_pumphandle_gutbuster_2 |
| 50876 | Suplex 10 | 0 | 6 | 2 (831, 831) | animit_suplex_10 |
| 50946 | Gut Punch 4 | 0 | 6 | 2 (592, 592) | no pair: role gate fail: attacker ends down {'start': -0.0426, 'end': -0.4798, 'min': -0.9252, 'max': 0.3023} |
| 1299 | Double Tornado Slam | 0 | 5 | 3 (841, 841, 841) | no pair: no exactly-2 longest frame group (841f x3) |
| 33016 | Snapmare & Dropkick | 0 | 5 | 9 (121, 156, 122, 154, 171, 13, 122, 157, 138) | no pair: no exactly-2 longest frame group (171f x1) |
| 33045 | Float-Over Neckbreaker 3 | 0 | 5 | 11 (87, 104, 93, 42, 81, 17, 265, 63, 31, 104, 265) | no pair: role gate fail: starts lying atk{'start': -0.4798, 'end': -0.9466, 'min': -0.9466, 'max': -0.4798} rec{'start': -0.1131, 'end': -0.0261, 'min': -0.8635, 'max': 0.1466} |
| 42619 | Front Flip Clothesline 2 | 0 | 5 | 3 (231, 177, 177) | no pair: no exactly-2 longest frame group (231f x1) |
| 50453 | Swinging Side Slam 2 | 0 | 5 | 2 (443, 443) | animit_swinging_side_slam_2 |
| 50512 | Roundhouse Kick 2 | 0 | 5 | 2 (334, 334) | no pair: role gate fail: attacker ends down {'start': -0.0181, 'end': -0.9409, 'min': -0.9418, 'max': -0.0181} |
| 50574 | Chest Stomps | 0 | 5 | 2 (253, 253) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9658, 'max': 0.1566} |
| 50646 | Fallaway Slam 1 | 0 | 5 | 10 (58, 278, 278, 136, 231, 186, 136, 230, 181, 58) | animit_fallaway_slam_1 |
| 50671 | Snap Suplex 2 | 0 | 5 | 2 (316, 309) | no pair: no exactly-2 longest frame group (316f x1) |
| 50681 | Hammerlock Lariat 1 | 0 | 5 | 4 (401, 401, 171, 171) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9688, 'max': 0.0994} |
| 50772 | Sit-Out Pendulum Facebuster | 0 | 5 | 2 (461, 461) | animit_sit_out_pendulum_facebuster |
| 50776 | Vertical Suplex Powerbomb | 0 | 5 | 2 (498, 498) | animit_vertical_suplex_powerbomb |
| 50792 | Ankle Pick/Knee Crusher Combo | 0 | 5 | 2 (690, 690) | no pair: role gate fail: attacker ends down {'start': -0.0477, 'end': -0.9466, 'min': -0.9688, 'max': -0.0154} |
| 50848 | Torture Rack Neckbreaker 1 | 0 | 5 | 10 (288, 761, 761, 288, 121, 151, 214, 121, 127, 214) | animit_torture_rack_neckbreaker_1 |
| 50912 | Spinning Scoop Slam 1 | 0 | 5 | 2 (315, 315) | animit_spinning_scoop_slam_1 |
| 50934 | Emerald Flowsion | 0 | 5 | 4 (91, 366, 91, 366) | animit_emerald_flowsion |
| 50984 | German Suplex 6 | 0 | 5 | 2 (343, 343) | no pair: role gate fail: attacker ends down {'start': -0.0234, 'end': -0.9465, 'min': -0.9612, 'max': 0.2587} |
| 33017 | Corkscrew Elbow Drop | 0 | 4 | 7 (195, 253, 21, 217, 195, 253, 217) | animit_corkscrew_elbow_drop |
| 33044 | 619 | 0 | 4 | 16 (172, 24, 115, 172, 101, 147, 174, 55, 82, 118, 174, 211, 146, 41, 50, 211) | no pair: role gate fail: starts lying atk{'start': -0.5521, 'end': -0.9645, 'min': -0.9677, 'max': -0.53} rec{'start': -0.1616, 'end': -0.0112, 'min': -0.3002, 'max': 0.0278} |
| 42591 | Spear 8 | 0 | 4 | 3 (184, 169, 169) | no pair: no exactly-2 longest frame group (184f x1) |
| 42626 | Calf Kick 2 | 0 | 4 | 3 (196, 183, 183) | no pair: no exactly-2 longest frame group (196f x1) |
| 50401 | Stalling Suplex 1 | 0 | 4 | 2 (861, 861) | animit_stalling_suplex_1 |
| 50439 | Multiple Powerbombs | 0 | 4 | 2 (765, 765) | animit_multiple_powerbombs |
| 50440 | Jumping Armbreaker | 0 | 4 | 2 (224, 224) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9458, 'min': -0.9606, 'max': 0.2747} |
| 50444 | Leg Pick & Leg Snap | 0 | 4 | 2 (333, 333) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9944, 'max': -0.0874} |
| 50446 | Dragon Screw | 0 | 4 | 2 (277, 277) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9943, 'max': 0.0346} |
| 50484 | Knife Edge Chop 6 | 0 | 4 | 2 (301, 288) | no pair: no exactly-2 longest frame group (301f x1) |
| 50548 | Lifting Underhook Gutbuster 1 | 0 | 4 | 4 (434, 160, 434, 160) | animit_lifting_underhook_gutbuster_1 |
| 50602 | Snap Suplex 6 | 0 | 4 | 10 (412, 161, 336, 211, 123, 412, 161, 336, 211, 123) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9929, 'max': 0.1545} |
| 50698 | Pumphandle Drop 2 | 0 | 4 | 2 (421, 421) | animit_pumphandle_drop_2 |
| 50707 | Snapmare Knee Smash 1 | 0 | 4 | 2 (281, 275) | no pair: no exactly-2 longest frame group (281f x1) |
| 50724 | School Boy Rolling Enzuigiri | 0 | 4 | 2 (271, 271) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9365, 'min': -0.9431, 'max': -0.0423} |
| 50737 | Running Senton 3 | 0 | 4 | 2 (663, 663) | animit_running_senton_3 |
| 50747 | East River Crossing | 0 | 4 | 4 (96, 451, 449, 96) | no pair: no exactly-2 longest frame group (451f x1) |
| 50756 | Back Sledge | 0 | 4 | 2 (386, 386) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.8929, 'min': -0.9398, 'max': -0.0502} |
| 50767 | Swinging Knee Lift 2 | 0 | 4 | 2 (241, 241) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9659, 'min': -0.9719, 'max': -0.0155} |
| 50790 | Exploder Suplex 3 | 0 | 4 | 2 (248, 248) | animit_exploder_suplex_3 |
| 50841 | Hair Whip 2 | 0 | 4 | 2 (194, 194) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9365, 'min': -0.948, 'max': 0.4075} |
