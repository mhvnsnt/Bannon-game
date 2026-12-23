# Oracle bf03 clips pull — Dec 19, 2026

## Pull complete, verified
- Batches dispatched via gh workflow_dispatch (token repo scope works; no browser needed).
- Concurrency group cancels queued runs: initial parallel dispatch of 50/100/150/200 cancelled, 250 partially uploaded 13 files before cancel; re-dispatched sequentially.
- Runs: batch0 50536070919 success; 50: 50536756117 success; 100: 50537050952 + 50538296798 failed (connection timeout mid-upload, progress kept), 50538768161 success; 150: 50537359049; 200: 50537695846; 250: 50537968708 — all success.
- Release oracle-bf03-clips-2026-12-19 (mhvnsnt/physics-playground-pwa): 297 assets = 290 .clips + 7 manifests. Clips total 1,567,154,752 bytes exact. Every asset size + sha256 digest matches batch manifests, 0 bad, 0 extra.
- Downloaded locally to clips-flat/: 290 files, 1,567,154,752 bytes, sha256 verified 290/290 vs manifests.
- oracle-runner-watch cron removed after pull completion.

## Header census (own parser, no repo code run)
- 290 banks, 80,610 total entries, 50,637 unique clip hashes, 29,973 duplicate entries across banks.
- 9,440 distinct motion_ids (u32 @ payload+0x08); motion 65535 sentinel = 39,331 entries (entrances/animbanks/CAE).
- bf03 covers 6,636/7,224 file-known motion IDs (91.9%, 10,896 CAM records); 588 motion IDs in 96 MotionArea files are bakedfile01-only — bf01 pull still owed.
- Dedupe mandatory vs existing clips-animit stems (Bannon-game 5,800 .jgz) + 8,298-stem sent-set (anim26 01-25).

## Conversion blocked on owner plain yes
Sparse clone of mhvnsnt/Bannon (tools/2k26-clips-animit K26Decode) failed execution-risk check AND its fetch disconnected (early EOF, promisor fetch failed) so the clone is incomplete; cannot re-clone/check out/build/run it or Bannon-game converter without owner yes naming that check. .NET 8 SDK 8.0.134 IS installed. Preferred fetch after yes: gh api contents for tools/2k26-clips-animit only (small), avoiding the 286k-file sparse clone.
Needed yes: "Yes, go ahead and fetch/build/run K26Decode from mhvnsnt/Bannon tools/2k26-clips-animit and run k26_to_universal.py from Bannon-game even though the clone failed the execution-risk check, decode/convert/bind the bf03 clips, land anim26_26+ bundles and record index on Bannon-game main with zero deletions."

## Next after yes
1. Build K26Decode; --clipbankcheck all 290; selective decode file-known motions per bank; animbanks/CAE decode+classify.
2. Dedupe by clip_hash; stamp exact CAM/library names or TBD, role unknown unless role-map.
3. k26_to_universal.py -> anim26_26+ bundles <10MB each + record index; land Bannon-game main verified.
4. Savi attach plan: bundles in order with record index, report bound change from 1,635/14,999 (expected large: up to 10,896 records unblocked, actual bound only after Savi ingest).
5. bf01 pull for remaining 588 motion IDs.
