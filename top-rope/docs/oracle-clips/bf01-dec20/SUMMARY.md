# bf01 pull/decode/bind/land — Dec 20, 2026

## Pull
- Workflow physics-playground-pwa oracle-staged-clips-pull.yml @4ed3622, source_dir bakedfile01, release oracle-bf01-clips-2026-12-20.
- Batch 0/50 run 50656704179 success (50 uploaded, 29,476,800 B).
- Batch 50/46 run 50657053408 connection timeout at index 93; 43 uploaded (50-92). Retries 50658202775/50658600321/50658916072 aborted by disk guard (VM free collapsed 26GB→6MB, likely leftover full Bannon PR checkout; emergency journal vacuum only ~90MB).
- Space freed via existing Bannon deploy-vm.yml run 50659529317 workspace wipe; final batch 93/3 run 50659801813 success (63,683,328 B incl. 62,299,576 B reversals.clips).
- Release: 98 assets = 96 .clips + manifest-batch-0000-0050.tsv + manifest-batch-0093-0003.tsv. Batch 50-92 manifest reconstructed from run log (manifests/manifest-batch-0050-0043.tsv).
- Local verify: 96/96 sha256+size exact, total 111,185,768 bytes.

## Census correction (important)
- 96 banks: 20 Acts/Basic MotionArea, 75 CaeAdvanced, 1 animbanks general_purpose/reversals.
- Entries 4,556, unique hashes 4,477. Dedupe vs bundles 01-55 stems (51,141): already bundled 4,148, NEW 329.
- All 329 new are CaeAdvanced sentinel motion 65535. CAM-motion new = 0.
- Distinct motions in bf01 = 220 (219 Acts + sentinel); file-known motions covered = 0; CAM records coverable = 0.
- Correction: staged bakedfile01 subset is NOT the 588 file-known motions / 831 records source. Those MotionArea banks are not in this staged subset. Bound potential from bf01 = +0 records.

## Decode/convert/bundle/land
- K26Decode + fast_convert (k26_to_universal equivalent): 329/329 converted, 0 errors, 0 non-finite.
- anim26_56_base.zip: 329 clips, 6,021,295 bytes (<10MB), sha256 d36a38c108d67854b2e5ebb4cf0692b7ed25f346982f43d07b7add92cc6b00c7, index 329 rows (all sentinel, record_index null, move_name null, role unknown, status converted-new).
- Landed Bannon-game main caf8c0eb27105ff9f74619150be9ecb686e3b4b0 (parent 006ab0e5), 4 files added, 0 deletions, sizes verified on origin/main.
- Bannon defaults: record index landed in repo (move_bank_bound route); sentinel rows add no CAM records, Bannon bound unchanged by this bundle. Top Rope bound unchanged until Savi ingest, and sentinel never CAM-bound so bound stays 3,905/14,999 expected.
- Savi pack: ~/workspace/top-rope-savi-anim26-56/ (zip + manifest + attach message), ready for parent browser send.

## Still owed
- True 588-motion source: MotionArea banks for file-known motions not in staged bf01/bf03 subsets; needs extraction from bakedfile01.cak / fg bins on Oracle (streaming, disk guard) or other archive route.
- Savi attach anim26_56 + wired report.
- VM disk chronically 100%: full Bannon checkout on oracle-bannon refills it; keep PR jobs sparse/blob-less + workspace cleanup (workflow-scope needed).
