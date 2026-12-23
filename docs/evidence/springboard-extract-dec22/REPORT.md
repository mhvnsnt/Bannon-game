# BANNON lane L2 — springboard/top-rope/turnbuckle extraction (2026-12-22)

## Source found (not scratch, not missing)
Lane I left springboard held 0/161, top rope 0/59, turnbuckle 0/11,
playback 11/15, extraction owed from bakedfile01 MotionArea banks.
The banks ARE held: `mhvnsnt/physics-playground-pwa` release
`oracle-bf03-clips-2026-12-19` (297 assets) holds the bakedfile03 copies
of the same MotionArea banks (`clip_caks=[bakedfile01,bakedfile03]` in
animit-move-map). Downloaded 45 banks, sha256 45/45 exact vs release
digests, 8,999 entries total. First bank as tasked:
`MotionArea_45300_45340.clips` 4,608,776 B sha256
`2506ee31…ee56`, 213 entries / 40 motions (45300–45339), incl. 55
springboard-named rows. The bakedfile01.cak true-588 route is still
blocked (Oracle VM disk 100%, workflow run 50662174720 disk-guard fail,
no true-588 release) — but it is not needed for these banks; it IS
still needed for the missing banks below.

## Decoder
No .NET on this VM (SDK download blocked). Landed
`tools/zoning/k26_decode.py`, a faithful port of AnimIT K26Decode
(mhvnsnt/Bannon `tools/2k26-clips-animit/K26Decode`). Validated against
held clip DC9344867A55D9BD (motion 155): metadata identical,
translations exact 63,729/63,729, quats max diff 1e-6 (rounding).
Every decoded entry consumed exactly its used-bit count, finite.

## Decoded + landed
Selection: springboard ∪ top-rope ∪ turnbuckle ∪ middle-rope ∪
zoning-ref (excl. weapon_strike, lane O) motions, plus
cat-springboard/handspring family. Decoded 1,062 new variant clips
(248 motions, 0 fails) + 26 family clips. Landed 416 clips
(65,655,259 B): all variants for zoning-ref motions, richest variant
(tracks, frames) per other motion. Remaining decoded variants are
indexed in audit.json `decoded_variant_index` and reproducible from
the release banks with the landed decoder. Manifest 5,800 → 6,216.

## Denominators before → after (named rows / motions)
| system | before | after |
|---|---|---|
| springboard | 0/161 rows, 0/123 mot | **143/161, 106/123** |
| running springboard | 0/26 | **26/26, 26/26** |
| corner springboard | 0/3 | **3/3, 2/2** |
| top rope | 0/59, 0/24 | **25/59, 22/24** (32 rows are sentinel/unlinked) |
| turnbuckle | 0/11, 0/8 | **9/11, 8/8** (2 sentinel rows) |
| middle rope | 1/98, 1/88 | **90/98, 87/88** |
| rope (word) | 14/261, 4/180 | 134/261, 116/180 |
| cat springboard | 0/50 | 46/50 |
| handspring | 0/24 | 13/24, 12/19 mot |
| slingshot | 2/65 | 11/65 |
| running (expanded) | 25/288, 24/195 | 54/288, 53/195 |
| corner (expanded) | 6/166 | 12/166 |
| dive (expanded) | 0/139 | 16/139 |
| apron (expanded) | 9/120 | 16/120 |
| whip (expanded) | 8/62 | 13/62 |
| cat strike_run | 23/144 | 23/144 (80 mot in downloaded banks, not landed this lane) |
| cat dive / corner / rope / apron / whip | 8/489, 46/652, 6/186, 0/55, 0/25 | 163/489, 74/652, 19/186, 4/55, 0/25 |

Expanded audit (owner: positions/zoning/running/physics/inputs):
running/dive/corner/slingshot/apron/cat systems are counted above and
in audit.json with in-bank counts; input-trigger has no named system
in the move map (1 row matches input/trigger words; cat_system
15/83 rows held after). Physics/inputs wiring itself is lanes G/K/L3;
this lane supplies the clips those systems trigger.

## Wiring + playback gate
`zoning_anim_wiring.json` regenerated (richest dedicated ref per edge):
14/15 edges dedicated-held (was 4 dedicated + 7 nearest + 4 missing).
Playback gate: **14/15 PASS** (was 11/15), all dedicated-held, incl.
springboard_running (45311, h 1.79 m), springboard_corner (45725,
1.42 m), springboard_inside (56957, 1.54 m), top_rope_dive (45005),
turnbuckle_to_middle_rope (55821), middle_to_top_rope (56220).
Honest FAIL remains: `weapon_strike` in zoning wiring (lane O landed
separate `weapon_anim_wiring.json`, refs-only) — wiring_complete=false,
--strict exits 1. Proof tile eye-checked: height/travel curves, 14
green + 1 red edge bars, readable.

## Truly missing (named)
17 springboard motions / 18 rows: banks not in bf03 release, in the
true-588 Oracle set — MotionArea_45550_45590 (7 mot),
45340_45350 (3), 45540_45550 (3), 45600_45650 (2), 45400_45450 (1),
54500_54600 (1). Plus core-missing: 23101_23103, 40200_40300,
43100_43150, 44300_45000, 52700_52750, 53050_53100, 55999_56000,
22000_22400 (in release, not downloaded this lane), and motions
4844/45692 absent from their downloaded banks. Full list audit.json.
Unlock: Oracle VM disk freed → true-588 workflow re-dispatch, or
bf01/bf03 CAK supply. No substitute fabricated.

— Muse Cape (lane L2)
