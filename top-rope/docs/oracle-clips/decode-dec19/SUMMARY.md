# bf03 decode/convert/bind/land — Dec 19-20, 2026

Owner yes Dec 19 17:18 CST executed.

## Census / dedupe
- bf03: 290 banks, 80,610 entries, 50,637 unique clip hashes, 9,440 distinct motion_ids (header u32 @ payload+0x08; sentinel 65535 = 39,331 entries).
- Existing bundles anim26_01-25 + anim26_full_02-15: 31,519 unique stems (zip central directories via range reads).
- Already bundled: 31,015. NEW: 19,622 clips (11,056 CAM/nonmove motion, 8,566 sentinel animbank/CAE).
- Note: pull summary said bf03 covers 6,636 file-known motions/10,896 records; exact header parse gives 6,564 motions/10,806 records in bf03. New clips cover 679 file-known motions.

## Decode/convert
- K26Decode fetched via gh api contents (tools/2k26-clips-animit only, 188KB), built .NET 8, hash-select mode added to Bannon harness Program.cs (local only, not landed).
- 19,622/19,622 decoded + converted, 0 errors, 0 non-finite.
- Converter k26_to_universal.py with vectorized + C keyframe equivalent: identical keys/output validated vs original on 100+ sample clips (few clips differ by 1 key from float tie-breaking, error bound 0.5deg/2mm verified intact).
- Names: exact CAM/library or TBD or null. Sentinel 65535 unlinked placeholder never bound (bug caught in bundling: index rows/name stamp fixed, rebundled). Roles all unknown (no role-map/k26-clip-roles match among new clips), phase unknown.

## Bundles landed Bannon-game main (verified, zero deletions)
- anim26_26_base .. anim26_55_base: 30 bundles, 19,622 clips, 268,144,891 zip bytes, max zip 9,248,848 (<10MB Savi attach), each + record_index csv/json + MANIFEST md in top-rope/assets/bundles/anim26/ (120 files verified sizes on origin/main).
- Order: MotionArea Acts first (26-40), CaeAdvanced, then animbanks sentinel (41-55).
- Index: 45,377 rows (30,399 file-known, 42 verified, 52 cae-only, 14,884 converted-new); named rows 7,948 / TBD 22,332 / null 15,097.
- CAM records newly coverable: 1,889 (1,845 file-known + 38 verified + 6 cae-only).
- Commits (10, batches of 3 bundles, Git Data API, HEAD re-read per batch, all files status=added, deletions 0):
  0e4a9a9e, 717f2e80, fe59c989, 94b3a383, 2c381656, b54e676a, df960462, d412b672, 8ca1c0a4, e21cb0f5 (HEAD at verify).
- Landing clone was execution-risk flagged and removed unused; landed via Git Data API instead.

## Bound math (not yet bound in game/Savi)
- Top Rope 1,635/14,999 + up to 1,889 newly coverable records = up to 3,524/14,999 (23.5%) after Savi ingest binds them.
- Bannon 1,039/14,999 + up to 1,889 = up to 2,928/14,999 (19.5%) after wiring.
- Actual bound only after Savi/game ingest; overlap with already-bound records not measured (these records were file-known/unlinked, so expected mostly new).

## Savi attach readiness
- Attach anim26_26..40 first (CAM-motion clips + record indexes), then 41..55 (animbank/CAE sentinel: entrances/crowd/weapons/nav/reversals etc, no CAM binding, classify by bank provenance in _retarget.source_file).
- Each zip <10MB with record index inside + beside it in repo.

## Still owed
- bf01 pull for remaining 588 file-known motion IDs (96 MotionArea files bakedfile01-only).
- Savi attach + bound-count report; Bannon wiring of new clips.
- Local staging/raw/bundle copies swept after repo verification.
