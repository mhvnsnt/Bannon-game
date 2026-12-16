# M-Endorphin guide registry — automated batch check (Wave 2)

Automated pipeline over the whole 85-guide registry; failures flagged only,
no hand-inspecting moves one by one. Names and motion ids are exactly as
given in the files. Guide space: x forward, y up, z right (metres, seconds).

- Script: `scripts/endo_guide_batch_check.cjs`
- Generated: 2026-12-16T01:46:04.790Z
- Machine-readable report: `docs/ENDO_WAVE2_BATCH_CHECK.json`

## Exact counts

- Checked: **85**
- Passed: **69**
- Failed: **16**
- Paired (defender present): **34** (20 passed, 14 failed)
- Single (no defender): **51** (49 passed, 2 failed)

| Registry file | Global | Loads/parses | Checked | Passed | Failed | Paired | Single |
|---|---|---|---:|---:|---:|---:|---:|
| `assets/moves/2k26/endorphin-guides/guides_spear.js` | `GUIDES` | ok | 2 | 2 | 0 | 2 | 0 |
| `assets/moves/2k26/endorphin-guides/guides_wave1.js` | `GUIDES_WAVE1` | ok | 72 | 56 | 16 | 29 | 43 |
| `assets/moves/2k26/endorphin-guides/guides_rope.js` | `ROPE_GUIDES` | ok | 11 | 11 | 0 | 3 | 8 |

## Checks and thresholds (per guide)

- Loads/parses; frame count; duration (last t − first t); paired vs single.
- Joint completeness, both sides, every frame: pelvis, chest, head, shL, elL, haL, shR, elR, haR, hipL, kneeL, footL, hipR, kneeR, footR.
- Finite coords (every joint a finite [x,y,z]); strictly monotonic t.
- Segment lengths (upper arm, forearm, thigh, shin; both sides, every frame) within 0.1–0.6 m, no zero/NaN.
- Pelvis height range per side; flag below -0.05 m or above 3 m.
- Paired only: facing at frame 0 — defender pelvis ahead of attacker in +x.
- Paired only: contact — min attacker haL/haR/head to defender pelvis/chest over the clip; flag if min > 1.2 m (no-contact).
- Max joint speed over consecutive frames, both sides; flag > 25 m/s.

## Failures (16)

| File-given name | Motion id | Registry | Paired/single | Reason(s) |
|---|---|---|---|---|
| Big Boot 12 | motion_42597 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-1.6071 m) |
| Spear 11 | motion_42552 | `GUIDES_WAVE1` | paired | joint speed spike 29.1631 m/s > 25 m/s (a.footL, frame 9) |
| Spear 18 | motion_42635 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-0.3529 m) |
| Basement Dropkick vs Apron / Running Forearm vs Apron / Spear vs Apron | motion_54 | `GUIDES_WAVE1` | single | joint speed spike 26.8756 m/s > 25 m/s (a.footL, frame 20) |
| Short-Arm Lariat 2 | motion_50577 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-1.0234 m) |
| Seven Star Lariat 1 2 | motion_50451 | `GUIDES_WAVE1` | paired | joint speed spike 25.5762 m/s > 25 m/s (a.footL, frame 18) |
| Suplex 1 | motion_50501 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-1.2611 m) |
| Punch reversal - Hogan / Reversal - Venom Strike Payback - Left / Reversal - Venom Strike Payback - Right / Reversal - gutkick - humberto carillo / Reversal - punch - keith lee / Reversal - punch - trent seven | motion_40 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-0.3428 m) |
| Apron Grab Breaker (placeholder) / Grab Reversal - Rope Stunned / Rope Grab | motion_135 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-1.3145 m) |
| Reversal - Bro-Ton / SYCN - Bro-Ton / Seated PK/Senton Combo | motion_18164 | `GUIDES_WAVE1` | paired | joint speed spike 27.5054 m/s > 25 m/s (d.footR, frame 33) |
| Reversal - Running Spear to Opp on Apron / Spear opp on Apron | motion_938 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-3.2273 m); joint speed spike 27.14 m/s > 25 m/s (d.footL, frame 46) |
| Reversal - Running Spear to Opp on Apron / Spear opp on Apron | motion_938 | `GUIDES_WAVE1` | paired | defender pelvis height min -1.0129 m below -0.05 m |
| non-move motion 62 | motion_62 | `GUIDES_WAVE1` | single | joint speed spike 25.5787 m/s > 25 m/s (a.haR, frame 14) |
| Waist Lock Grab & Lockup (2k22) | motion_100 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-0.0975 m) |
| Waist Lock Grab & Lockup (2k22) | motion_100 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-0.3505 m) |
| Punch reversal - Hogan / Reversal - Venom Strike Payback - Left / Reversal - Venom Strike Payback - Right / Reversal - gutkick - humberto carillo / Reversal - punch - keith lee / Reversal - punch - trent seven | motion_40 | `GUIDES_WAVE1` | paired | facing frame0: defender pelvis not ahead of attacker in +x (dx=-0.3303 m) |

## All guides

| File-given name | Motion id | Registry | Paired/single | Frames | Duration (s) | Pelvis y min–max (m) | Contact min (m) | Max joint speed (m/s) | Verdict |
|---|---|---|---|---:|---:|---|---:|---:|---|
| Spear 4 | motion_42596 | `GUIDES` | paired | 34 | 2.2 | 0.078–1.028 | 0.1351 (a.head->d.chest, f2) | 12.1349 (d.haR, f8) | PASS |
| Spear opp on Apron | motion_938 | `GUIDES` | paired | 21 | 1.334 | 0.796–1.04 | 0.3666 (a.haL->d.pelvis, f3) | 6.8231 (a.haL, f3) | PASS |
| Clothesline 14 | motion_42556 | `GUIDES_WAVE1` | paired | 43 | 2.75 | 0.0266–1.2604 | 0.4624 (a.haR->d.chest, f5) | 13.2756 (a.haR, f11) | PASS |
| Clothesline 12 | motion_42610 | `GUIDES_WAVE1` | single | 49 | 3.1667 | 0.1317–1.0099 | n/a | 11.3587 (a.haL, f9) | PASS |
| Short-Arm Clothesline 1 | motion_50469 | `GUIDES_WAVE1` | single | 56 | 3.6667 | 0.8003–1.0199 | n/a | 10.0894 (a.haR, f15) | PASS |
| Big Boot 10 | motion_42569 | `GUIDES_WAVE1` | paired | 45 | 2.9167 | 0.0994–1.003 | 0.7087 (a.haL->d.pelvis, f5) | 15.7831 (d.footL, f18) | PASS |
| Big Boot 12 | motion_42597 | `GUIDES_WAVE1` | paired | 40 | 2.5833 | 0.0702–1.0665 | 0.4002 (a.haL->d.chest, f4) | 13.0388 (d.haR, f5) | FAIL |
| Spear 11 | motion_42552 | `GUIDES_WAVE1` | paired | 61 | 3.9667 | 0.07–1.1238 | 0.1855 (a.head->d.pelvis, f2) | 29.1631 (a.footL, f9) | FAIL |
| Spear 18 | motion_42635 | `GUIDES_WAVE1` | paired | 25 | 1.5833 | 0.0448–0.5272 | 0.1459 (a.haR->d.pelvis, f15) | 7.1353 (d.elL, f3) | FAIL |
| Basement Dropkick vs Apron / Running Forearm vs Apron / Spear vs Apron | motion_54 | `GUIDES_WAVE1` | single | 79 | 5.1667 | 0.047–1.0862 | n/a | 26.8756 (a.footL, f20) | FAIL |
| Running Lariat | motion_42670 | `GUIDES_WAVE1` | paired | 59 | 3.8167 | 0.0336–1.0382 | 0.3513 (a.haR->d.chest, f3) | 12.1007 (a.haR, f3) | PASS |
| Short-Arm Lariat 2 | motion_50577 | `GUIDES_WAVE1` | paired | 81 | 5.3333 | 0.0714–1.0167 | 0.5753 (a.haR->d.chest, f18) | 8.8052 (a.haR, f22) | FAIL |
| Running Forearm Smash 3 | motion_42583 | `GUIDES_WAVE1` | paired | 41 | 2.6167 | 0.0702–1.1082 | 0.2769 (a.haL->d.chest, f2) | 13.1031 (a.haR, f5) | PASS |
| Rebound Elbow Strike 3 | motion_42590 | `GUIDES_WAVE1` | paired | 47 | 3.0667 | 0.0812–1.0102 | 0.7471 (a.haR->d.chest, f3) | 15.995 (a.haL, f3) | PASS |
| Reversal - Running Knee Lift 4 / Running Knee Lift 4 | motion_42555 | `GUIDES_WAVE1` | paired | 58 | 3.75 | 0.0524–1.3778 | 0.479 (a.haR->d.pelvis, f23) | 12.4516 (a.haR, f10) | PASS |
| Reversal - Shotgun Dropkick / Shotgun Dropkick (Sync) / Shotgun Dropkick 1 | motion_42592 | `GUIDES_WAVE1` | single | 88 | 5.7833 | 0.0132–1.5101 | n/a | 22.8579 (a.footR, f30) | PASS |
| Triple Clotheslines | motion_50723 | `GUIDES_WAVE1` | paired | 133 | 8.7667 | 0.0722–1.0224 | 0.1886 (a.haL->d.chest, f8) | 24.0766 (d.haR, f78) | PASS |
| Reach - Left Arm Clothesline 2 | motion_4759 | `GUIDES_WAVE1` | single | 35 | 2.25 | 0.7641–0.9826 | n/a | 11.9381 (a.haL, f6) | PASS |
| Seven Star Lariat 1 2 | motion_50451 | `GUIDES_WAVE1` | paired | 86 | 5.65 | 0.057–1.1655 | 0.1482 (a.haL->d.pelvis, f29) | 21.5538 (d.haL, f55) | PASS |
| Seven Star Lariat 1 2 | motion_50451 | `GUIDES_WAVE1` | paired | 32 | 2.0167 | 0.079–0.6592 | 0.4138 (a.haL->d.chest, f18) | 25.5762 (a.footL, f18) | FAIL |
| Reach - Leg Lariat | motion_4660 | `GUIDES_WAVE1` | single | 30 | 1.9333 | 0.833–1.3019 | n/a | 21.3273 (a.footR, f13) | PASS |
| Suplex 1 | motion_50501 | `GUIDES_WAVE1` | paired | 101 | 6.6667 | 0.07–1.5895 | 0.0159 (a.haR->d.pelvis, f53) | 10.7222 (d.footR, f55) | FAIL |
| Suplex 1 | motion_50501 | `GUIDES_WAVE1` | paired | 27 | 1.7167 | 0.0375–0.5138 | 0.5366 (a.haR->d.pelvis, f26) | 6.3567 (d.haR, f6) | PASS |
| Hip Toss 1 | motion_50254 | `GUIDES_WAVE1` | paired | 40 | 2.5833 | 0.0569–0.9889 | 0.1352 (a.head->d.chest, f11) | 11.1027 (d.footL, f21) | PASS |
| Scoop Slam 7 | motion_50024 | `GUIDES_WAVE1` | paired | 70 | 4.5833 | 0.0498–1.6041 | 0.0658 (a.head->d.pelvis, f24) | 13.511 (d.footL, f32) | PASS |
| Reach - Double Chop / Reversal - Dbl Throat Chop | motion_4794 | `GUIDES_WAVE1` | single | 66 | 4.3 | 0.8587–1.0165 | n/a | 7.5521 (a.haL, f20) | PASS |
| Reach - Right Forearm 2 | motion_4808 | `GUIDES_WAVE1` | single | 51 | 3.3 | 0.8798–1.0475 | n/a | 7.8745 (a.elR, f20) | PASS |
| Reach - Left Forearm | motion_4812 | `GUIDES_WAVE1` | single | 18 | 1.0833 | 0.8524–0.975 | n/a | 5.549 (a.elL, f6) | PASS |
| Punch reversal - Hogan / Reversal - Venom Strike Payback - Left / Reversal - Venom Strike Payback - Right / Reversal - gutkick - humberto carillo / Reversal - punch - keith lee / Reversal - punch - trent seven | motion_40 | `GUIDES_WAVE1` | paired | 47 | 3.05 | 0.874–1.089 | 0.2816 (a.head->d.chest, f9) | 9.6046 (d.footR, f15) | FAIL |
| Apron Grab Breaker (placeholder) / Grab Reversal - Rope Stunned / Rope Grab | motion_135 | `GUIDES_WAVE1` | paired | 98 | 6.4167 | 0.828–1.1384 | 0.3062 (a.haL->d.pelvis, f75) | 9.5198 (d.haR, f52) | FAIL |
| Reversal - Bro-Ton / SYCN - Bro-Ton / Seated PK/Senton Combo | motion_18164 | `GUIDES_WAVE1` | paired | 90 | 5.9167 | 0.0598–1.1176 | 0.2536 (a.head->d.pelvis, f29) | 27.5054 (d.footR, f33) | FAIL |
| Reversal - Venom Strike - Left / Reversal - Venom Strike - Right | motion_41 | `GUIDES_WAVE1` | paired | 68 | 4.4667 | 0.7896–1.0364 | 0.4474 (a.haR->d.chest, f13) | 8.562 (a.haR, f27) | PASS |
| Reversal - Running Spear to Opp on Apron / Spear opp on Apron | motion_938 | `GUIDES_WAVE1` | paired | 67 | 4.4 | 0.0883–1.0835 | 0.0994 (a.haL->d.chest, f33) | 27.14 (d.footL, f46) | FAIL |
| Reversal - Running Spear to Opp on Apron / Spear opp on Apron | motion_938 | `GUIDES_WAVE1` | paired | 68 | 4.4167 | -1.0129–1.0219 | 0.1974 (a.head->d.pelvis, f5) | 12.1568 (d.haR, f15) | FAIL |
| Spear vs Double Stacked Opp in Corner | motion_1284 | `GUIDES_WAVE1` | paired | 51 | 3.2833 | 0.0882–1.0118 | 0.0401 (a.haL->d.pelvis, f6) | 10.9793 (a.haR, f1) | PASS |
| Spear vs Double Stacked Opp in Corner | motion_1284 | `GUIDES_WAVE1` | paired | 73 | 4.75 | 0.0873–1.0339 | 0.1128 (a.haR->d.pelvis, f14) | 6.745 (d.footL, f43) | PASS |
| non-move motion 63 | motion_63 | `GUIDES_WAVE1` | single | 77 | 5.05 | 0.7757–1.0895 | n/a | 15.8119 (a.elR, f16) | PASS |
| non-move motion 63 | motion_63 | `GUIDES_WAVE1` | single | 52 | 3.3833 | 0.7872–1.0932 | n/a | 24.8543 (a.haR, f14) | PASS |
| non-move motion 63 | motion_63 | `GUIDES_WAVE1` | single | 52 | 3.3833 | 0.7872–1.0932 | n/a | 24.8543 (a.haR, f14) | PASS |
| non-move motion 68 | motion_68 | `GUIDES_WAVE1` | single | 13 | 0.7667 | 0.8812–1.229 | n/a | 9.2813 (a.haR, f7) | PASS |
| non-move motion 68 | motion_68 | `GUIDES_WAVE1` | single | 13 | 0.7667 | 0.8811–1.2288 | n/a | 9.2872 (a.haL, f7) | PASS |
| non-move motion 50 | motion_50 | `GUIDES_WAVE1` | single | 11 | 0.6167 | 0.9241–1.0524 | n/a | 8.8351 (a.footL, f5) | PASS |
| non-move motion 50 | motion_50 | `GUIDES_WAVE1` | single | 16 | 0.9667 | 0.9258–1.0339 | n/a | 8.2442 (a.footR, f1) | PASS |
| non-move motion 50 | motion_50 | `GUIDES_WAVE1` | single | 31 | 1.9833 | 0.9183–1.0231 | n/a | 11.6497 (a.footR, f12) | PASS |
| motion 219 | motion_219 | `GUIDES_WAVE1` | single | 29 | 1.85 | 0.8818–1.0462 | n/a | 6.2583 (a.footR, f5) | PASS |
| motion 103 | motion_103 | `GUIDES_WAVE1` | single | 57 | 3.7333 | 0.825–1.0862 | n/a | 6.7769 (a.haR, f37) | PASS |
| motion 218 | motion_218 | `GUIDES_WAVE1` | single | 59 | 3.85 | 0.8325–1.0704 | n/a | 6.1223 (a.haR, f12) | PASS |
| non-move motion 62 | motion_62 | `GUIDES_WAVE1` | single | 32 | 2.0667 | 0.7824–1.0994 | n/a | 25.5787 (a.haR, f14) | FAIL |
| non-move motion 62 | motion_62 | `GUIDES_WAVE1` | single | 26 | 1.65 | 0.8644–1.0385 | n/a | 18.9686 (a.haR, f10) | PASS |
| non-move motion 62 | motion_62 | `GUIDES_WAVE1` | single | 22 | 1.4 | 0.7635–0.9582 | n/a | 18.7322 (a.haL, f8) | PASS |
| non-move motion 141 | motion_141 | `GUIDES_WAVE1` | single | 15 | 0.8833 | 0.4586–1.0278 | n/a | 6.6944 (a.haR, f8) | PASS |
| non-move motion 141 | motion_141 | `GUIDES_WAVE1` | single | 12 | 0.7333 | 0.4552–1.0278 | n/a | 6.3383 (a.haR, f5) | PASS |
| non-move motion 141 | motion_141 | `GUIDES_WAVE1` | single | 12 | 0.6833 | 0.4186–1.0278 | n/a | 6.3063 (a.haR, f5) | PASS |
| non-move motion 141 | motion_141 | `GUIDES_WAVE1` | single | 23 | 1.4167 | 0.4343–0.5496 | n/a | 7.5965 (a.haR, f5) | PASS |
| non-move motion 141 | motion_141 | `GUIDES_WAVE1` | single | 23 | 1.45 | 0.4167–0.5471 | n/a | 7.4355 (a.haR, f5) | PASS |
| non-move motion 153 | motion_153 | `GUIDES_WAVE1` | single | 21 | 1.3 | 0.4557–0.8215 | n/a | 4.7169 (a.haR, f1) | PASS |
| motion 177 | motion_177 | `GUIDES_WAVE1` | single | 16 | 1 | 0.4882–0.9697 | n/a | 4.1455 (a.haR, f3) | PASS |
| motion 177 | motion_177 | `GUIDES_WAVE1` | single | 16 | 1 | 0.4882–1.0049 | n/a | 4.0591 (a.haL, f3) | PASS |
| motion 177 | motion_177 | `GUIDES_WAVE1` | single | 7 | 0.4 | 0.8326–1.0145 | n/a | 12.8971 (a.haL, f2) | PASS |
| motion 170 | motion_170 | `GUIDES_WAVE1` | single | 46 | 3 | 0.8259–1.0558 | n/a | 8.8418 (a.footR, f12) | PASS |
| motion 170 | motion_170 | `GUIDES_WAVE1` | single | 39 | 2.5 | 0.6593–0.9555 | n/a | 4.9004 (a.haL, f4) | PASS |
| motion 191 | motion_191 | `GUIDES_WAVE1` | single | 46 | 2.95 | 0.9046–1.046 | n/a | 5.1843 (a.haR, f6) | PASS |
| motion 191 | motion_191 | `GUIDES_WAVE1` | single | 32 | 2.05 | 0.883–1.0234 | n/a | 4.5985 (a.haR, f5) | PASS |
| motion 102 | motion_102 | `GUIDES_WAVE1` | single | 22 | 1.35 | 0.6908–0.9802 | n/a | 6.7956 (a.elL, f2) | PASS |
| motion 102 | motion_102 | `GUIDES_WAVE1` | single | 19 | 1.1833 | 0.6908–0.9115 | n/a | 5.274 (a.elL, f7) | PASS |
| TBD | motion_220 | `GUIDES_WAVE1` | single | 36 | 2.3 | 0.9006–1.1483 | n/a | 5.0774 (a.footR, f15) | PASS |
| TBD | motion_220 | `GUIDES_WAVE1` | single | 22 | 1.35 | 0.8076–0.9401 | n/a | 5.352 (a.footL, f8) | PASS |
| Waist Lock Grab & Lockup (2k22) | motion_100 | `GUIDES_WAVE1` | paired | 26 | 1.6667 | 0.832–0.9912 | 0.1763 (a.haL->d.pelvis, f7) | 7.6342 (a.haL, f8) | FAIL |
| Waist Lock Grab & Lockup (2k22) | motion_100 | `GUIDES_WAVE1` | paired | 31 | 2 | 0.9442–1.0173 | 0.1202 (a.haR->d.pelvis, f17) | 5.639 (a.footR, f12) | FAIL |
| Punch reversal - Hogan / Reversal - Venom Strike Payback - Left / Reversal - Venom Strike Payback - Right / Reversal - gutkick - humberto carillo / Reversal - punch - keith lee / Reversal - punch - trent seven | motion_40 | `GUIDES_WAVE1` | paired | 56 | 3.6667 | 0.8435–1.0329 | 0.2854 (a.haR->d.pelvis, f16) | 8.6873 (d.footL, f17) | FAIL |
| Reach Reversal | motion_4832 | `GUIDES_WAVE1` | single | 62 | 4.0667 | 0.7408–0.9988 | n/a | 10.0348 (a.haR, f35) | PASS |
| Spear 6 | motion_42578 | `GUIDES_WAVE1` | single | 68 | 4.4167 | 0.4047–0.9833 | n/a | 8.7856 (a.footL, f3) | PASS |
| Spear 8 | motion_42591 | `GUIDES_WAVE1` | single | 47 | 3.05 | 0.3737–0.9772 | n/a | 8.8404 (a.footR, f7) | PASS |
| Reversal - Running Spear to Opp on Apron / Spear opp on Apron | motion_938 | `GUIDES_WAVE1` | paired | 66 | 4.3 | 0.7964–1.0402 | 0.3667 (a.haL->d.pelvis, f10) | 11.2385 (a.footR, f5) | PASS |
| Grab Reversal - Rope Stunned | motion_135 | `ROPE_GUIDES` | paired | 75 | 4.9333 | 0.0434–2.0502 | 0.2669 (a.head->d.pelvis, f7) | 12.2232 (d.haL, f19) | PASS |
| Reach - Grab Top Rope (Corner) with Both Hands | motion_4852 | `ROPE_GUIDES` | single | 31 | 2 | 0.8491–1.0233 | n/a | 5.6906 (a.footL, f10) | PASS |
| Reach - Corner - Grab Rope To Left | motion_4848 | `ROPE_GUIDES` | single | 52 | 3.3667 | 0.8022–1.0488 | n/a | 9.8631 (a.haR, f11) | PASS |
| Reach - Grab top rope near corner | motion_4763 | `ROPE_GUIDES` | single | 45 | 2.9167 | 0.8369–1.0114 | n/a | 6.7249 (a.footR, f9) | PASS |
| IYO SKY Rope Climb 2 | motion_154 | `ROPE_GUIDES` | single | 38 | 2.4333 | 0.9144–2.0512 | n/a | 6.8382 (a.haR, f1) | PASS |
| Five Star Rope Climb | motion_155 | `ROPE_GUIDES` | single | 54 | 3.5 | 0.5164–2.1773 | n/a | 8.8092 (a.footL, f11) | PASS |
| Old School | motion_33008 | `ROPE_GUIDES` | paired | 169 | 11.1833 | 0.108–2.2795 | 0.6739 (a.haL->d.chest, f0) | 6.2426 (d.haR, f132) | PASS |
| Slingshot Single Leg Dropkick | motion_42565 | `ROPE_GUIDES` | single | 50 | 3.2667 | 0.3124–1.5608 | n/a | 22.8151 (a.footR, f8) | PASS |
| Slingshot Backbreaker 3 | motion_50411 | `ROPE_GUIDES` | paired | 111 | 7.3333 | 0.0525–1.7807 | 0.34 (a.haL->d.pelvis, f8) | 14.8608 (a.footR, f66) | PASS |
| Middle Rope Draped Recovery | motion_250 | `ROPE_GUIDES` | single | 53 | 3.45 | 0.4812–0.9677 | n/a | 4.9033 (a.haL, f17) | PASS |
| TBD | motion_220 | `ROPE_GUIDES` | single | 20 | 1.2167 | 0.729–1.9166 | n/a | 17.617 (a.haR, f4) | PASS |
