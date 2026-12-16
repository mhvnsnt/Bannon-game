# Move-bank batch 6: next 100 plain named motions + 47 pairs — 2026-12-16

Plain words: owner explicit yes Dec 16 10:42 CST to run Bannon-game code for proof and get all ~15,000 animations working. Synced origin/main bfda07a, recounted from move-bank-index.json itself (342/14,999 bound records, 151/8,168 motions; tier sum fixed: verified 1,684 + file-known 11,727 + cae-only 16 + unlinked 1,571 + no-motion-row 1 = 14,999). Landed the next 100 plain named motions by the same rank (plain name, signature slots, wrestlers, motion id), every clip verified hash/motion/frames/ok vs linkage and gunzip sha256 vs source raw. 47 got a paired attacker+receiver file through the measured hips+contact gate. No name, role or branch invented; unknown stays unknown. Board % does not move on file presence; in-game input/play proof still owed.

## Counts (denominators stated)

- Bound records: 342 -> **456 / 14,999** (3.04%)
- Bound motions: 151 -> **251 / 8,168** (3.07%)
- Clips-animit manifest: 550 -> **994 clips**, 108,081,069 jgz bytes (new 444 clips, 54,497,659 bytes)
- Pairs built this batch: **47**; paired motions union (pair file or K26 ATK+VIC, recounted, incl. Rock Bottom 1 / Last Ride 1 pair files already in repo but missing from index pair_files, now registered): **74 motions / 94 records**
- Old-Bannon decoded not in game: 751 -> **637 records**
- Remaining: 14,543 records / 7,917 motions. Decoded pool candidates left ~426 motions; file-known tier 11,727 records / 7,224 motions needs bulk bank decode (programme doc).

## Excluded by verification (modded-pack clips, file motion != CAM motion — not bound, not renamed)

- 2K26 Powerbomb 5 motion 50881: file move_name "Powerbomb H-Bomb 1", source Debut Pack - South and Dex/Powerbomb H-Bomb 1/clips/Clip #55251 [50881a000].clip — replaced by next ranked verified motion.
- 2K26 Michinoku Driver 6 motion 50592: file move_name "Kyle Fletcher Scoop Slam", source Debut Pack - South and Dex/Kyle Fletcher Scoop Slam/Clips/Clip #60217 [50592a000].clip — replaced by next ranked verified motion.
- Ego's Edge 1 motion 50519: file move_name "CX '02", source Debut Pack - South and Dex/CX '02/CX '02/Clips/Clip #54890 [50519a000].clip — replaced by next ranked verified motion.
- Blue Thunder Bomb motion 50653: file move_name "Helluva Kick/Blue Thunder Bomb Combo", source Debut Pack - South and Dex/Helluva - Blue Thunder Bomb/Clips/Clip #52259 [50653a080].clip — replaced by next ranked verified motion.

## Pair gate

Longest frame-matched group exactly 2, both start standing (hips y > -0.35), attacker ends standing (> -0.35), receiver lifted (>0.35) and ends lying (<-0.8), hips xz contact min <=0.5 m (batch5 held 0.695 m; max previously landed 0.326 m). Staging Fz(root.p+root.q*J_Opponent.p) or root-carried zero, via tools/retarget/build_paired_move.py. Motions failing gate keep clips landed, role unknown, no pair forced — longest group is a non-lift/reversal/miss/ground branch or has no exactly-2 group.

## Video proof

docs/evidence/move-bank-batch6-2026-12-16/pair-build-batch6.mp4 (42.5 s) — Sit-Out Powerbomb 3, Pumphandle Suplex 1, Spinning Powerbomb 1, Fireman's Carry Cutter, Cactus Driver, Waist Lift Side Slam 1; staged hips side + top-down, HUD bars, eye-checked frame (receiver arc/lift/lying visible). Honest limit: pair-build proof, not in-game input-driven play on bodies; that recording is still owed and is what moves the board.

## Batch 6 motions (444 clips, all verified)

| Motion | CAM name (file) | Sig | Wrestlers | Clips (frames) | Pair |
|---:|---|---:|---:|---|---|
| 50810 | Sit-Out Powerbomb 3 | 2 | 20 | 10 (246, 98, 446, 98, 446, 251, 86, 121, 86, 120) | animit_sit_out_powerbomb_3 |
| 50918 | DDT 12 | 2 | 14 | 2 (631, 621) | no pair: no exactly-2 longest frame group (631f x1) |
| 50672 | Hangman's Neckbreaker 4 | 2 | 12 | 10 (265, 265, 151, 178, 146, 241, 151, 178, 146, 241) | no pair: role gate fail: receiver not lifted+lying {'start': -0.1334, 'end': -0.9466, 'min': -0.999 |
| 50699 | Pumphandle Suplex 1 | 2 | 10 | 2 (429, 429) | animit_pumphandle_suplex_1 |
| 50606 | Shell Shock | 2 | 8 | 2 (311, 302) | no pair: no exactly-2 longest frame group (311f x1) |
| 50771 | Fisherman Suplex 1 | 2 | 8 | 10 (431, 431, 121, 201, 191, 81, 121, 201, 191, 81) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0296, 'end': -0.9466, 'min': -1.007 |
| 50941 | Michinoku Driver 3 | 2 | 8 | 10 (506, 498, 196, 92, 276, 100, 92, 248, 180, 100) | no pair: no exactly-2 longest frame group (506f x1) |
| 50659 | Spinning Powerbomb 1 | 2 | 6 | 10 (86, 479, 479, 108, 149, 161, 108, 149, 161, 86) | animit_spinning_powerbomb_1 |
| 50375 | Eye of the Hurricane | 2 | 5 | 4 (414, 414, 129, 129) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9658, 'min': -0.9667 |
| 50826 | Jackhammer | 2 | 5 | 10 (101, 141, 656, 141, 646, 101, 336, 204, 336, 211) | no pair: no exactly-2 longest frame group (656f x1) |
| 50382 | Fireman's Carry Cutter | 2 | 4 | 2 (400, 400) | animit_fireman_s_carry_cutter |
| 50386 | Shoot Kicks & Roundhouse 1 | 2 | 4 | 2 (563, 563) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9363, 'min': -0.9599 |
| 50436 | Cactus Driver | 2 | 4 | 2 (401, 401) | animit_cactus_driver |
| 50649 | Waist Lift Side Slam 1 | 2 | 4 | 2 (381, 381) | animit_waist_lift_side_slam_1 |
| 50705 | Fisherman Neckbreaker 1 | 2 | 4 | 2 (343, 343) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.965 |
| 50882 | DDT 10 | 2 | 4 | 2 (471, 471) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0432, 'end': -0.9466, 'min': -0.973 |
| 50933 | May Day | 2 | 3 | 10 (481, 261, 481, 86, 51, 287, 261, 51, 287, 86) | animit_may_day |
| 42611 | Running Headbutt 2 | 2 | 2 | 3 (232, 217, 217) | no pair: no exactly-2 longest frame group (232f x1) |
| 42627 | Shotgun Knee Strike 2 | 2 | 2 | 3 (321, 230, 230) | no pair: no exactly-2 longest frame group (321f x1) |
| 42640 | Flying Forearm Smash 3 | 2 | 2 | 5 (262, 291, 164, 291, 164) | no pair: role gate fail: starts lying atk{'start': -1.087, 'end': 1.0458, 'min': -1.1185, 'max': 1. |
| 50413 | Military Press Powerslam 1 | 2 | 2 | 4 (592, 131, 592, 131) | animit_military_press_powerslam_1 |
| 50414 | Pumphandle Slam 1 | 2 | 2 | 4 (451, 451, 101, 101) | animit_pumphandle_slam_1 |
| 50419 | Yokosuka Cutter 2 | 2 | 2 | 4 (193, 533, 533, 193) | animit_yokosuka_cutter_2 |
| 50429 | Batista Bomb 1 | 2 | 2 | 4 (651, 642, 611, 611) | no pair: no exactly-2 longest frame group (651f x1) |
| 50495 | World's Strongest Slam | 2 | 2 | 4 (651, 651, 165, 165) | animit_world_s_strongest_slam |
| 50503 | Shining Wizard 3 | 2 | 2 | 2 (295, 291) | no pair: no exactly-2 longest frame group (295f x1) |
| 50536 | Natural Selection 2 | 2 | 2 | 2 (385, 385) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0198, 'end': -0.9658, 'min': -0.967 |
| 50570 | Shining Wizard 4 | 2 | 2 | 4 (386, 386, 226, 226) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9658, 'min': -1.0148 |
| 50597 | Headlock Driver 1 | 2 | 2 | 2 (241, 241) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0944, 'end': -0.9275, 'min': -0.938 |
| 50665 | Jay Driller | 2 | 2 | 2 (601, 601) | animit_jay_driller |
| 50696 | Straight Jacket DDT | 2 | 2 | 2 (416, 391) | no pair: no exactly-2 longest frame group (416f x1) |
| 50752 | Famouser 1 | 2 | 2 | 2 (367, 367) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.968 |
| 50779 | Pumphandle Half Nelson Driver | 2 | 2 | 10 (521, 211, 521, 59, 231, 65, 251, 65, 231, 59) | animit_pumphandle_half_nelson_driver |
| 50809 | Empress Combination 1 | 2 | 2 | 2 (457, 457) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.975 |
| 50863 | Shake, Rattle & Roll 4 | 2 | 2 | 2 (552, 552) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.966 |
| 50942 | Taste of Pain | 2 | 2 | 4 (129, 431, 129, 421) | no pair: no exactly-2 longest frame group (431f x1) |
| 42582 | Kinshasa 2 | 2 | 1 | 5 (186, 201, 186, 211, 211) | no pair: role gate fail: attacker ends down {'start': 0.1128, 'end': -0.8145, 'min': -0.8149, 'max' |
| 42655 | Flying Back Elbow 3 | 2 | 1 | 5 (223, 243, 221, 243, 221) | no pair: role gate fail: receiver not lifted+lying {'start': -0.166, 'end': -0.9658, 'min': -0.9844 |
| 50450 | Perfect-Plex | 2 | 1 | 10 (101, 56, 631, 56, 631, 101, 262, 232, 232, 262) | animit_perfect_plex |
| 50462 | Iron Claw Slam 3 | 2 | 1 | 2 (443, 443) | animit_iron_claw_slam_3 |
| 50472 | Cemetery Drive  | 2 | 1 | 10 (561, 561, 291, 81, 101, 81, 321, 101, 321, 291) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9658, 'min': -0.9847 |
| 50525 | 401k | 2 | 1 | 4 (391, 391, 239, 239) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9365, 'min': -0.9783 |
| 50528 | Cradle Shock 2 | 2 | 1 | 10 (291, 616, 616, 76, 76, 121, 276, 121, 276, 291) | animit_cradle_shock_2 |
| 50572 | The Coronation | 2 | 1 | 4 (178, 516, 516, 178) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9658, 'min': -0.9674 |
| 50580 | Northern Lights Bomb 2 | 2 | 1 | 10 (517, 517, 233, 233, 286, 114, 316, 114, 316, 286) | animit_northern_lights_bomb_2 |
| 50589 | KOD 1 | 2 | 1 | 2 (444, 444) | animit_kod_1 |
| 50626 | Famouser 2 | 2 | 1 | 4 (192, 501, 192, 501) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9658, 'min': -0.9781 |
| 50629 | Kneeling Powerbomb | 2 | 1 | 10 (570, 391, 570, 391, 79, 129, 129, 286, 79, 286) | animit_kneeling_powerbomb |
| 50634 | Paul-Verizer | 2 | 1 | 4 (349, 349, 173, 173) | animit_paul_verizer |
| 50641 | Standing Ovation | 2 | 1 | 4 (189, 482, 189, 482) | animit_standing_ovation |
| 50652 | Shake, Rattle & Roll 1 | 2 | 1 | 2 (646, 646) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0327, 'end': -0.9466, 'min': -0.955 |
| 50680 | Widow's Peak | 2 | 1 | 4 (607, 607, 228, 228) | animit_widow_s_peak |
| 50711 | Riptide 2 | 2 | 1 | 10 (554, 290, 554, 290, 157, 293, 125, 157, 293, 125) | animit_riptide_2 |
| 50741 | Roshambo | 2 | 1 | 4 (605, 605, 161, 161) | animit_roshambo |
| 50798 | Flammer Driver | 2 | 1 | 4 (204, 619, 204, 619) | animit_flammer_driver |
| 50818 | Thump | 2 | 1 | 4 (556, 556, 85, 85) | animit_thump |
| 50844 | Faithbreaker 1 | 2 | 1 | 10 (739, 739, 280, 277, 356, 137, 277, 356, 280, 137) | animit_faithbreaker_1 |
| 50898 | Lash Extension | 2 | 1 | 4 (211, 446, 211, 446) | no pair: role gate fail: receiver not lifted+lying {'start': -0.065, 'end': -0.9365, 'min': -0.9738 |
| 50901 | Irish Curse/Brogue Kick Combo | 2 | 1 | 2 (424, 424) | animit_irish_curse_brogue_kick_combo |
| 50936 | Rack Attack 2.0 | 2 | 1 | 4 (491, 474, 226, 226) | no pair: no exactly-2 longest frame group (491f x1) |
| 50954 | Rolling Cutter 2 | 2 | 1 | 2 (401, 386) | no pair: no exactly-2 longest frame group (401f x1) |
| 50958 | Butterfly Lungblower 2 | 2 | 1 | 2 (561, 555) | no pair: no exactly-2 longest frame group (561f x1) |
| 50974 | Sit-Out Chokebomb 2 | 2 | 1 | 10 (126, 126, 75, 491, 336, 75, 266, 468, 326, 241) | no pair: no exactly-2 longest frame group (491f x1) |
| 50640 | Fireman's Carry Backbreaker | 1 | 162 | 2 (408, 408) | animit_fireman_s_carry_backbreaker |
| 50839 | Military Press Drop 2 | 1 | 70 | 2 (781, 761) | no pair: no exactly-2 longest frame group (781f x1) |
| 50978 | Sit-Out Powerbomb 4 | 1 | 55 | 10 (526, 526, 128, 103, 409, 251, 128, 103, 409, 233) | animit_sit_out_powerbomb_4 |
| 50774 | Fireman's Carry Roundhouse Kick | 1 | 48 | 2 (361, 361) | animit_fireman_s_carry_roundhouse_kick |
| 50956 | Fisherman Suplex 3 | 1 | 45 | 10 (303, 376, 376, 129, 251, 46, 129, 251, 303, 46) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0133, 'end': -0.9466, 'min': -0.968 |
| 50469 | Short-Arm Clothesline 1 | 1 | 37 | 2 (221, 221) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0948, 'end': -0.9386, 'min': -0.979 |
| 50593 | Project Ciampa | 1 | 32 | 4 (492, 492, 121, 121) | animit_project_ciampa |
| 50377 | Belly-to-Belly Suplex 9 | 1 | 31 | 4 (359, 359, 125, 125) | animit_belly_to_belly_suplex_9 |
| 50765 | Backbreaker 3 | 1 | 31 | 2 (336, 336) | animit_backbreaker_3 |
| 50822 | Gourdbuster 3 | 1 | 25 | 2 (496, 496) | animit_gourdbuster_3 |
| 50761 | Gutwrench Suplex 4 | 1 | 23 | 2 (295, 295) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0236, 'end': -0.9466, 'min': -0.965 |
| 50432 | Exploder Suplex 2 | 1 | 20 | 2 (271, 271) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0974, 'end': -0.9313, 'min': -0.931 |
| 50805 | Spinning Solo | 1 | 13 | 4 (313, 313, 94, 94) | animit_spinning_solo |
| 42628 | Pump Kick 3 | 1 | 10 | 5 (179, 166, 166, 116, 116) | no pair: no exactly-2 longest frame group (179f x1) |
| 50710 | School Boy Superkick | 1 | 10 | 2 (278, 278) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.974 |
| 50555 | Jumping DDT 2 | 1 | 9 | 2 (208, 208) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0944, 'end': -0.9458, 'min': -0.951 |
| 50845 | Front Slam 2 | 1 | 9 | 2 (431, 421) | no pair: no exactly-2 longest frame group (431f x1) |
| 50896 | Gun Stun | 1 | 8 | 4 (181, 194, 194, 181) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0389, 'end': -0.9466, 'min': -0.959 |
| 50524 | Rolling Neck Snap | 1 | 7 | 2 (406, 387) | no pair: no exactly-2 longest frame group (406f x1) |
| 50911 | Samoan Driver 2 | 1 | 7 | 10 (555, 555, 64, 121, 229, 64, 241, 121, 229, 234) | animit_samoan_driver_2 |
| 50664 | Fireman's Carry Neckbreaker | 1 | 6 | 2 (411, 411) | animit_fireman_s_carry_neckbreaker |
| 42570 | Interceptor | 1 | 5 | 3 (296, 271, 271) | no pair: no exactly-2 longest frame group (296f x1) |
| 50427 | Snapmare Driver | 1 | 5 | 2 (226, 226) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0198, 'end': -0.9365, 'min': -0.936 |
| 50505 | Release Belly to Belly | 1 | 5 | 2 (259, 259) | animit_release_belly_to_belly |
| 50507 | Nattie by Nature | 1 | 5 | 2 (312, 312) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0181, 'end': -0.9658, 'min': -0.965 |
| 50613 | Back Body Drop 2 | 1 | 5 | 2 (276, 267) | no pair: no exactly-2 longest frame group (276f x1) |
| 50678 | Sit-Out Reverse Gutbuster  | 1 | 5 | 2 (438, 438) | animit_sit_out_reverse_gutbuster |
| 50754 | Fallaway Package Powerbomb | 1 | 4 | 2 (474, 474) | animit_fallaway_package_powerbomb |
| 50793 | Shin Breaker/Dragon Screw Combo | 1 | 4 | 2 (437, 437) | animit_shin_breaker_dragon_screw_combo |
| 50824 | School Boy Powerbomb 2 | 1 | 4 | 10 (470, 470, 244, 86, 121, 241, 251, 86, 121, 241) | animit_school_boy_powerbomb_2 |
| 50897 | Spinebuster 15 | 1 | 4 | 10 (133, 297, 297, 142, 151, 133, 112, 201, 112, 201) | animit_spinebuster_15 |
| 50920 | Gourdbuster 6 | 1 | 4 | 2 (530, 530) | animit_gourdbuster_6 |
| 33020 | Pop-Up Powerbomb 1 | 1 | 3 | 8 (200, 200, 240, 240, 200, 200, 134, 134) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0528, 'end': -0.105, 'min': -0.1661 |
| 42596 | Spear 4 | 1 | 3 | 3 (201, 154, 154) | no pair: no exactly-2 longest frame group (201f x1) |
| 50654 | Dudebuster | 1 | 3 | 10 (452, 452, 241, 91, 231, 61, 91, 231, 241, 61) | animit_dudebuster |
| 50730 | Iron Claw Slam 1 | 1 | 3 | 2 (443, 443) | animit_iron_claw_slam_1 |
| 50823 | Sliced Bread 2 | 1 | 3 | 2 (427, 427) | no pair: role gate fail: receiver not lifted+lying {'start': -0.0648, 'end': -0.9658, 'min': -0.972 |

## Ranked next

1. In-game boot + input recording playing a landed pair (Sit-Out Powerbomb 3) through BANNON_PAIR_STAGING on bodies in 2K arena — moves board.
2. Bulk bank decode programme (docs/MOVE_BANK_BULK_DECODE_PROGRAMME_2026-12-16.md) — only route into 11,727 file-known records; top bank MotionArea_62300_63101.clips (500 motions).
3. Batch 7: next 100 decoded-pool plain named motions, same gate (637 records decoded-not-in-game).
4. GABLE 45282 receiver via Oracle MotionArea_45280_45300.clips decode (runners offline at last check).
5. Sentinel/reversals identification (221/2,432 known), owner video ID for unknowns.
