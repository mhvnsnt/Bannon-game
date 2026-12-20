# anim26_39_base.zip manifest
- File: anim26_39_base.zip, 9248848 bytes, sha256 b79f7f48af2a4d603d3064a070fb5cfd97010e3db820d6d051ad10b3e1d1f922
- Entries: 1275 (1272 anim26/<HASH>.json clips + anim26/README_k26c.md + record_index_anim26_39_base.csv + record_index_anim26_39_base.json), zip integrity test OK
- Source: WWE 2K26 bakedfile03 .clips pulled from Oracle Dec 19 2026 (290/290 files, 1,567,154,752 bytes, sha256 verified vs release manifests), decoded with K26Decode (AnimIT K26 decoder, hash-select mode), converted with top-rope/tools/rig/k26_to_universal.py (vectorized + C keyframe equivalent, identical keys/output validated vs original on samples; same 0.5deg/2mm bound)
- Dedupe: new clips only; zero overlap with 31,519 unique stems across anim26_01-25 + anim26_full_02-15 (zip central directories); bf03 census 80,610 entries / 50,637 unique hashes, 31,015 already bundled, 19,622 new across anim26_26-55
- Order: MotionArea (Acts) banks first, then CaeAdvanced, then animbanks; bundles filled to <9.5MB for Savi attach
- Names/roles: exact CAM/library move names where files give them, TBD where CAM says TBD, null where unknown (sentinel motion 65535 = unlinked placeholder, never bound to its 1,569 CAM records); role unknown unless role-map/k26-clip-roles file-proven (none of the new clips matched); phase unknown
- Record index: 1927 rows in this bundle; whole anim26_26-55 set covers 1,889 CAM records (1,845 file-known + 38 verified + 6 cae-only) newly bindable
- Errors: 0 decode/convert errors, 0 non-finite clips across the set
