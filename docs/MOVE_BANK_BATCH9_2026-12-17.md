# Move-bank batch 9: next 100 plain named decoded motions + 34 pairs — 2026-12-17

Plain words: synced fresh origin/main before building (batch9 base 44cda01, manifest 4,943 clips after waveB; bound recounted from move-bank-index.json itself: 741/14,999 records, 451/8,168 motions, 149 paired motions). Landed the next 100 plain named decoded motions by the same rank as batch6/7/8 (plain name first — branch words reversal/rev/miss/counter/escape/block/dodge/ground/downed/apron/corner/ladder/table ranked after — then signature slots, then wrestlers, then motion id), pulled decoded from old mhvnsnt/Bannon `assets/moves/2k26/clips-animit/` + retargeted singles (read-only; old repo untouched). Every clip verified: ok=true, clip_hash, motion_id and frames exact vs move-clip-linkage.json, file move_name exact-or-variant rule as batch7/8, retarget header exact, finite hips, gunzip sha256 vs source raw. Pairs only through the measured hips+contact gate. No name, role or branch invented; manifest role stays unknown, pair roles only from the gate. Board % does not move on file presence; in-game input/play proof still owed.

## Counts (denominators stated)

- Bound records: 741 -> **882 / 14,999** (5.88%)
- Bound motions: 451 -> **551 / 8,168** (6.75%)
- Clips-animit manifest: 4943 -> **5341 clips**, 473,299,910 jgz bytes (new 398 clips, 49,067,927 bytes)
- Pairs built this batch: **34**; paired motions union (pair file or K26 ATK+VIC): 149 -> **183 motions / 224 records**
- Old-Bannon decoded not in game: 352 -> **211 records** (minus the 141 records bound this batch, same subtraction as batch6/7/8)
- Remaining: 14,117 records / 7,617 motions. Decoded plain pool left 110 motions for batch10 (1 excluded this batch, see below); file-known tier 11,727 records still needs bulk bank decode (AnimIT bank route, Oracle-staged banks).
- Exclusions this batch: 1: 50474 Gourdbuster 2 — clip E754BD598E00D16E file motion_id 55255 != CAM 50474

## Pair gate

Longest frame-matched group exactly 2, both start standing (hips y > -0.35), attacker ends standing (> -0.35), receiver lifted (>0.35) and ends lying (<-0.8), hips xz contact min <=0.5 m. Staging Fz(root.p+root.q*J_Opponent.p) or root-carried zero staging. Motions failing the gate keep clips landed, role unknown, no pair forced.

## Video proof

`docs/evidence/move-bank-batch9-2026-12-17/pair-build-batch9.mp4` (489,394 bytes): first 6 pairs built this batch, staged hips side + top-down, blue attacker / red receiver, contact + lift readouts. Tile sheet eye-checked before landing.

## Batch 9 motions (398 clips, all verified)

| Motion | CAM name (file) | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 50842 | Gourdbuster 4 | 0 | 4 | 2 (536, 526) | no pair: no exactly-2 longest frame group (536f x1) |
| 50856 | Samoan Drop 5 | 0 | 4 | 2 (546, 546) | animit_samoan_drop_5 |
| 50862 | Tilt-A-Whirl Small Package 2 | 0 | 4 | 10 (491, 260, 77, 219, 221, 260, 77, 219, 213, 461) | no pair: no exactly-2 longest frame group (491f x1) |
| 33018 | Spike DDT 1 | 0 | 3 | 16 (101, 188, 230, 903, 903, 82, 90, 82, 90, 82, 34, 34, 101, 82, 188, 230) | no pair: role gate fail: attacker ends down {'start': -0.1323, 'end': -0.9635, 'min': -1.0022, 'max': 0.0397} |
| 42561 | Finn Comeback 1 | 0 | 3 | 11 (251, 131, 131, 226, 121, 121, 401, 401, 246, 226, 246) | animit_finn_comeback_1 |
| 42567 | Leaping Mushroom Stomp | 0 | 3 | 3 (187, 196, 196) | no pair: role gate fail: starts lying atk{'start': -0.016, 'end': -0.9658, 'min': -0.9676, 'max': -0.016} rec{'start': -1.0247, 'end': -0.2316, 'min': -1.0522, 'max': -0.137} |
| 42601 | Clothesline 21 | 0 | 3 | 3 (107, 188, 188) | no pair: role gate fail: attacker ends down {'start': -0.192, 'end': -0.9658, 'min': -0.9658, 'max': -0.192} |
| 42605 | Running Shin Strike | 0 | 3 | 3 (119, 255, 255) | no pair: role gate fail: attacker ends down {'start': -0.0122, 'end': -0.9658, 'min': -0.9658, 'max': 0.1206} |
| 42610 | Clothesline 12 | 0 | 3 | 3 (156, 191, 191) | no pair: role gate fail: attacker ends down {'start': -0.0324, 'end': -0.9658, 'min': -0.9658, 'max': -0.0324} |
| 42618 | Jumping Knee Strike 8 | 0 | 3 | 3 (151, 171, 171) | no pair: role gate fail: attacker ends down {'start': -0.2048, 'end': -0.9658, 'min': -0.9658, 'max': -0.1579} |
| 42623 | Rolling Clothesline | 0 | 3 | 3 (134, 147, 147) | no pair: role gate fail: attacker ends down {'start': -0.2425, 'end': -0.9658, 'min': -0.9825, 'max': -0.2167} |
| 50391 | True Conviction | 0 | 3 | 2 (426, 407) | no pair: no exactly-2 longest frame group (426f x1) |
| 50468 | Snapmare & Fist Drop | 0 | 3 | 2 (486, 486) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.971, 'max': -0.0611} |
| 50487 | Discus Clothesline Combo | 0 | 3 | 2 (494, 494) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9752, 'max': 0.0032} |
| 50489 | Gutwrench Gutbuster | 0 | 3 | 2 (444, 444) | animit_gutwrench_gutbuster |
| 50510 | Parallel Snapmare | 0 | 3 | 2 (311, 311) | no pair: role gate fail: attacker ends down {'start': -0.0941, 'end': -0.9457, 'min': -0.9637, 'max': -0.0637} |
| 50518 | Facelock Knee Smash | 0 | 3 | 2 (277, 277) | no pair: role gate fail: attacker ends down {'start': -0.0942, 'end': -0.9458, 'min': -0.9641, 'max': -0.0031} |
| 50541 | Juggernaut Slam | 0 | 3 | 4 (481, 481, 125, 125) | animit_juggernaut_slam |
| 50568 | Standing Shiranui 1 | 0 | 3 | 8 (76, 290, 290, 91, 131, 91, 111, 76) | no pair: role gate fail: attacker ends down {'start': -0.0939, 'end': -0.9458, 'min': -0.9669, 'max': -0.0205} |
| 50631 | Monti-Fisto | 0 | 3 | 2 (412, 412) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9658, 'max': -0.0082} |
| 50645 | Fallaway Samoan Drop | 0 | 3 | 2 (444, 444) | animit_fallaway_samoan_drop |
| 50650 | Dazzler | 0 | 3 | 2 (201, 201) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9736, 'max': 0.3062} |
| 50661 | Backslide Driver | 0 | 3 | 10 (101, 46, 91, 110, 247, 46, 226, 110, 247, 216) | animit_backslide_driver |
| 50663 | GTK | 0 | 3 | 2 (431, 431) | animit_gtk |
| 50715 | Float-Over Neckbreaker 2 | 0 | 3 | 10 (146, 189, 416, 416, 91, 341, 189, 146, 91, 341) | no pair: role gate fail: attacker ends down {'start': -0.0433, 'end': -0.9466, 'min': -0.964, 'max': -0.0132} |
| 50721 | Falcon Arrow 3 | 0 | 3 | 2 (510, 510) | animit_falcon_arrow_3 |
| 50727 | Tombstone Slam 1 | 0 | 3 | 4 (346, 346, 151, 151) | animit_tombstone_slam_1 |
| 50739 | Brainbuster 2 | 0 | 3 | 2 (357, 357) | animit_brainbuster_2 |
| 50835 | Brainbuster 3 | 0 | 3 | 2 (361, 361) | animit_brainbuster_3 |
| 50859 | Backpack Facebuster | 0 | 3 | 2 (412, 412) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9365, 'min': -0.9491, 'max': 0.298} |
| 50871 | Powerbomb 4 | 0 | 3 | 10 (384, 171, 384, 144, 321, 321, 81, 267, 81, 267) | animit_powerbomb_4 |
| 50877 | Chokeslam 8 | 0 | 3 | 2 (581, 581) | animit_chokeslam_8 |
| 50884 | Straight Jacket Backstabber | 0 | 3 | 2 (421, 421) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9365, 'min': -0.9374, 'max': -0.0358} |
| 50894 | Bell Clap 2 | 0 | 3 | 4 (381, 381, 421, 421) | no pair: role gate fail: attacker ends down {'start': -0.0248, 'end': -0.4798, 'min': -0.5145, 'max': -0.0196} |
| 50903 | Hyperdrive 2 | 0 | 3 | 2 (380, 380) | animit_hyperdrive_2 |
| 50916 | Swinging Neckbreaker 5 | 0 | 3 | 2 (436, 436) | no pair: role gate fail: attacker ends down {'start': -0.0359, 'end': -0.9466, 'min': -0.9568, 'max': 0.012} |
| 50932 | Combination 8 | 0 | 3 | 2 (489, 489) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9714, 'max': -0.0197} |
| 50964 | Suplex Neckbreaker | 0 | 3 | 2 (525, 525) | animit_suplex_neckbreaker |
| 33033 | Corkscrew Axe Kick | 0 | 2 | 28 (234, 234, 61, 58, 234, 61, 234, 43, 343, 58, 50, 121, 121, 234, 234, 30, 263, 263, 43, 30, 40, 40, 94, 94, 234, 263, 263, 234) | no pair: no exactly-2 longest frame group (343f x1) |
| 33035 | Hurricanrana Driver | 0 | 2 | 11 (381, 381, 119, 39, 119, 49, 63, 231, 381, 231, 381) | no pair: no exactly-2 longest frame group (381f x4) |
| 33057 | Slam Dunk 1 | 0 | 2 | 10 (213, 213, 102, 106, 148, 102, 148, 391, 106, 391) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9701, 'max': -0.044} |
| 42559 | Single Leg Dropkick 2 | 0 | 2 | 3 (286, 200, 200) | no pair: no exactly-2 longest frame group (286f x1) |
| 42571 | Single Leg Dropkick 3 | 0 | 2 | 3 (247, 169, 169) | no pair: no exactly-2 longest frame group (247f x1) |
| 42573 | Flying Cross Chop | 0 | 2 | 3 (273, 201, 201) | no pair: no exactly-2 longest frame group (273f x1) |
| 42574 | Lunatic Comeback | 0 | 2 | 13 (131, 271, 271, 495, 251, 66, 85, 85, 270, 495, 341, 271, 341) | no pair: role gate fail: receiver not lifted+lying {'start': -0.1121, 'end': -0.9731, 'min': -0.9925, 'max': 0.0537} |
| 42609 | Enigmatic Comeback | 0 | 2 | 11 (501, 241, 101, 101, 186, 331, 501, 391, 186, 331, 391) | no pair: role gate fail: starts lying atk{'start': -0.1399, 'end': -0.0261, 'min': -0.9731, 'max': 0.1121} rec{'start': -0.9281, 'end': -0.9466, 'min': -0.9973, 'max': -0.8377} |
| 42625 | Bicycle Knee Strike 4 | 0 | 2 | 3 (182, 193, 193) | no pair: role gate fail: starts lying atk{'start': -0.0748, 'end': -0.9658, 'min': -0.9658, 'max': -0.0694} rec{'start': -1.087, 'end': -0.9598, 'min': -1.1813, 'max': -0.8908} |
| 50395 | Double Knee Armbreaker | 0 | 2 | 2 (256, 246) | no pair: no exactly-2 longest frame group (256f x1) |
| 50405 | Fist Drop 5 | 0 | 2 | 2 (406, 404) | no pair: no exactly-2 longest frame group (406f x1) |
| 50428 | Pumphandle Powerslam 1 | 0 | 2 | 2 (526, 526) | animit_pumphandle_powerslam_1 |
| 50445 | Snapmare & Bionic Elbow | 0 | 2 | 2 (369, 369) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9658, 'max': -0.0151} |
| 50448 | Falcon Arrow 4 | 0 | 2 | 10 (401, 401, 158, 158, 262, 129, 298, 129, 298, 262) | animit_falcon_arrow_4 |
| 50449 | Repeating Low Kick | 0 | 2 | 2 (396, 390) | no pair: no exactly-2 longest frame group (396f x1) |
| 50454 | European Uppercut 7 | 0 | 2 | 2 (334, 334) | no pair: role gate fail: receiver not lifted+lying {'start': -0.1023, 'end': -0.1023, 'min': -0.1248, 'max': -0.0191} |
| 50455 | Back Rotation Suplex | 0 | 2 | 2 (446, 446) | animit_back_rotation_suplex |
| 50458 | Chokeslam 9 | 0 | 2 | 4 (382, 382, 158, 158) | no pair: role gate fail: attacker ends down {'start': -0.1023, 'end': -0.9658, 'min': -0.9669, 'max': 0.6798} |
| 50460 | Wet Willy Thumb Strike 1 | 0 | 2 | 2 (491, 491) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -1.0141, 'max': -0.0365} |
| 50491 | Northern Lights Suplex 5 | 0 | 2 | 10 (132, 398, 398, 105, 338, 253, 59, 105, 338, 59) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9658, 'min': -0.9659, 'max': 0.2217} |
| 50498 | F-10 2 | 0 | 2 | 2 (696, 696) | animit_f_10_2 |
| 50502 | Backpack Stunner | 0 | 2 | 2 (491, 486) | no pair: no exactly-2 longest frame group (491f x1) |
| 50506 | Spinning Scoop Slam 2 | 0 | 2 | 2 (679, 679) | animit_spinning_scoop_slam_2 |
| 50542 | Suplex 5 | 0 | 2 | 2 (406, 404) | no pair: no exactly-2 longest frame group (406f x1) |
| 50546 | Monstrous Knee Lift | 0 | 2 | 2 (231, 231) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.5126, 'min': -0.6418, 'max': 0.1593} |
| 50554 | Swinging Pendulum Backbreaker | 0 | 2 | 2 (532, 532) | animit_swinging_pendulum_backbreaker |
| 50557 | Belly-to-Belly Suplex 12 | 0 | 2 | 4 (91, 341, 91, 341) | animit_belly_to_belly_suplex_12 |
| 50577 | Short-Arm Lariat 2 | 0 | 2 | 2 (321, 321) | no pair: role gate fail: attacker ends down {'start': -0.0198, 'end': -0.9646, 'min': -0.9967, 'max': -0.0198} |
| 50584 | Powerbomb Backbreaker | 0 | 2 | 4 (479, 479, 154, 154) | animit_powerbomb_backbreaker |
| 50600 | Forehead Bite 3 | 0 | 2 | 2 (411, 411) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.0198, 'min': -0.0838, 'max': 0.0206} |
| 50607 | DDT 15 | 0 | 2 | 2 (380, 380) | no pair: role gate fail: attacker ends down {'start': -0.0198, 'end': -0.9658, 'min': -0.9791, 'max': -0.0198} |
| 50621 | Scoop Slam 9 | 0 | 2 | 2 (494, 494) | animit_scoop_slam_9 |
| 50624 | Crawling Headbutts | 0 | 2 | 2 (409, 409) | animit_crawling_headbutts |
| 50656 | Cross-Legged Fisherman Buster | 0 | 2 | 2 (507, 507) | animit_cross_legged_fisherman_buster |
| 50658 | Bridging Package Powerbomb | 0 | 2 | 10 (889, 889, 224, 86, 224, 101, 201, 101, 193, 86) | animit_bridging_package_powerbomb |
| 50687 | Triple Back Elbows | 0 | 2 | 2 (576, 576) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -1.0007, 'max': -0.0463} |
| 50703 | Headscissor DDT | 0 | 2 | 2 (328, 328) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9726, 'max': -0.0213} |
| 50718 | Back/Neckbreaker Combo | 0 | 2 | 2 (449, 449) | no pair: role gate fail: attacker ends down {'start': -0.0427, 'end': -0.9466, 'min': -0.9598, 'max': -0.0207} |
| 50720 | Rolling Neckbreaker | 0 | 2 | 2 (640, 640) | no pair: role gate fail: attacker ends down {'start': -0.0286, 'end': -0.9466, 'min': -0.9614, 'max': 0.1209} |
| 50729 | Burning Hammer 1 | 0 | 2 | 2 (531, 531) | animit_burning_hammer_1 |
| 50733 | Go Home Driver | 0 | 2 | 10 (83, 380, 380, 176, 46, 241, 83, 46, 241, 176) | animit_go_home_driver |
| 50745 | Gentleman's Clutch | 0 | 2 | 10 (426, 426, 56, 389, 186, 78, 56, 389, 186, 78) | animit_gentleman_s_clutch |
| 50755 | Step-Over Heel Kick | 0 | 2 | 2 (446, 446) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.968, 'max': 0.0677} |
| 50762 | Hammerlock DDT 1 | 0 | 2 | 2 (357, 357) | no pair: role gate fail: attacker ends down {'start': -0.0228, 'end': -0.9466, 'min': -0.9512, 'max': 0.0646} |
| 50781 | Forehead Bite 2 | 0 | 2 | 2 (380, 380) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.0648, 'min': -0.1798, 'max': 0.0426} |
| 50797 | Euro Uppercut Combo | 0 | 2 | 4 (416, 531, 416, 409) | no pair: no exactly-2 longest frame group (531f x1) |
| 50801 | Prawn Hold | 0 | 2 | 10 (235, 463, 235, 245, 72, 324, 72, 324, 172, 245) | no pair: no exactly-2 longest frame group (463f x1) |
| 50804 | Arm Wringer/Kick Combo | 0 | 2 | 2 (630, 630) | no pair: role gate fail: attacker ends down {'start': -0.065, 'end': -0.9654, 'min': -0.9736, 'max': 0.0628} |
| 50813 | Feint Spinning Heel Kick | 0 | 2 | 4 (218, 218, 301, 311) | no pair: no exactly-2 longest frame group (311f x1) |
| 50817 | Phenomenal Blitz | 0 | 2 | 2 (443, 443) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9659, 'min': -0.9659, 'max': -0.0241} |
| 50837 | Hammerlock Reverse DDT | 0 | 2 | 2 (556, 536) | no pair: no exactly-2 longest frame group (556f x1) |
| 50851 | Shotgun Dropkick Combo | 0 | 2 | 2 (536, 536) | no pair: role gate fail: attacker ends down {'start': -0.0648, 'end': -0.9658, 'min': -0.9676, 'max': 0.0277} |
| 50852 | Pumphandle Suplex 3 | 0 | 2 | 2 (556, 556) | no pair: role gate fail: attacker ends down {'start': -0.032, 'end': -0.9466, 'min': -0.9604, 'max': 0.1962} |
| 50860 | Bayleyplex | 0 | 2 | 2 (316, 316) | animit_bayleyplex |
| 50907 | Hair Whip 3 | 0 | 2 | 2 (456, 456) | no pair: role gate fail: attacker ends down {'start': -0.0037, 'end': -0.9466, 'min': -0.9673, 'max': 0.0708} |
| 50917 | Iron Knuckle Punch | 0 | 2 | 2 (227, 227) | no pair: role gate fail: attacker ends down {'start': -0.0356, 'end': -0.9466, 'min': -0.9609, 'max': -0.0356} |
| 50924 | Butterfly Suplex 4 | 0 | 2 | 2 (436, 428) | no pair: no exactly-2 longest frame group (436f x1) |
| 50926 | Arm Wrench Dropkick | 0 | 2 | 2 (332, 332) | no pair: role gate fail: attacker ends down {'start': -0.0365, 'end': -0.9466, 'min': -0.9659, 'max': -0.0219} |
| 50939 | Wrist Clutch Pumphandle Suplex | 0 | 2 | 2 (551, 551) | no pair: role gate fail: attacker ends down {'start': -0.0261, 'end': -0.9466, 'min': -0.9613, 'max': 0.2303} |
| 50950 | Package Knee Breaker | 0 | 2 | 2 (571, 571) | animit_package_knee_breaker |
| 50965 | TKO 1 | 0 | 2 | 2 (344, 344) | animit_tko_1 |
| 50973 | Full Nelson Slam 2 | 0 | 2 | 2 (388, 388) | animit_full_nelson_slam_2 |
