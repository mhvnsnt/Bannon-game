# Top Rope • Dec 20, 2026 • Batches 26–40 • private build, partial

## Inputs and counts
All 15 supplied ZIPs opened, passed archive CRC tests, and their CSV and JSON rows agreed. 11,122 distinct paths by clip hash, no earlier browser hash collision. All 36,877 rows kept. Each move string matched the indexed motion ID and hash. Stored as 60 pages, all slices byte-compared to decompressed originals. No 41–55 input used. See records74.txt for every bank record and review74.txt for every incoming edge/file, including duplicates by record, index text and review status.

bank74.js: stable browser IDs 9908–21029; source order, not a phase ordering. Hash, fps, duration, movement ID, byte ranges and non-dock track count; links74 records every exact CAM relationship. Zero-based input record index + 1 for the bank, always validated against packed motion. No role or phase inferred from converter slot, name, number of performers or filename. No manual card rewritten. New body assignments go through choices74; single74 is the only addition to automatic defaults. Tested against the actual entry() return of every CAM row before/after (1,635 -> 1,707; 13,292 still without defaults). All old automatic IDs preserved. Categories are the previous records51 motion buckets, NOT decoded performer roles.

| category | prior defaults | new defaults | after defaults | remaining | newly covered by any 26–40 wrestler track, including defaults |
|---|---:|---:|---:|---:|---:|
| strike |287|1|288|1595|55|
| grapple |634|4|638|2456|231|
| dive |20|0|20|775|15|
| taunt |0|0|0|1132|0|
| corner |22|0|22|563|7|
| unknown |86|67|153|4472|1538|

30,493 CAM edges cover 1,889 distinct CAM records. 4,738 distinct files have CAM edges; 713 of those lack any mapped wrestler joint, leaving 4,025 usable body files on 24,640 edges. 72 records resolve to exactly one new body take (71 distinct hashes, 63 rows had one file to begin with and 9 have extra non-body data). 1,774 have multiple playable choices and no evidence of a preferred take. 43 have no body in this shipment. Of those 43, CAM 9017, Reach - Power of the Punch, already has automatic reel 8828; 25 others have prior manual choices, 17 have neither. No newly supplied body choice overlaps a previous automatic or bank51/59 manual choice. Body coverage including those prior alternatives: 2,059 to 3,905. This is NOT the automatic binding metric.

6,384 files have no CAM row. 5,194 usable solo clips are selectable directly, 1,124 have no body, 66 have sentinel motion 65535 (58 without body and 8 with body). No sentinel bindings. No pretending a dock track poses the wrestler. 8 browser-only motion 9170 clips have partial bodies without hips; missing channels use sampler defaults. All sources retain their raw ancillary channels but no independent prop or camera driver inferred. Body choice means channel presence, not a semantic or artistic pass. Source linkage_status is not a playback role.

## Browser and playback
loadout.js, reelIndex.js, studio.js, wardrobe.js: preserve CAMMoveData per-record spelling (including TBD), separate the motion-level index caption/aliases from the record, keep unknown clip filename first, filter unusable IDs from assignment. The record and motion captions can differ; e.g. a family caption must never replace the exact per-record name. Build Move → All Moves, search the record, Use, cycle the hash for alternatives, preview and save. No inferred two-actor links. takes.js, drive43.js: extend solo dispatch and on-demand page cache, explicitly selected solo B allowed, preserve walking and closed-range grab gates. These do not supply missing controller logic, impact frames or pair synchronisation.

## Presentation and motion
- action45.js: neutral standing_other 8031024645F1119C, my selection not a decoded label. Replaces A55F81B6E80E4928 which the file calls tie_up. gate66.js blends that stance at hips .34, spine .54, legs .24, arms .28 into the live AB0BA9D782E66425 walk before anatomical limits, not into archive previews. No limit change. drive43.js, performer.js, ring.js: project contact shading at the posed boots. No colored player circles. eye.js, look.js, production.js: closer two-subject hard cam, neutral key, rim and tonal rolloff, reduced background defocus. Lighting is my tuning, not a decoded lighting controller.
- gear0–4.js retain before74. Refit vertex normals with adjacent surfaces and nearby compatible normals; BANNON adds normal and roughness textures derived from the existing atlas. Compared source images pixel-for-pixel, verified positions, UVs, joints, weights, nodes, skins and mesh definitions preserved. No new fighter topology, no new color treatment of attire. 4t garment stretch and skin boundaries not resolved by this shading change.
- post74.js uses the supplied ring2k26_cloth.glb corner_post_90, three turnbuckles and their covers refitted to the existing action dimensions in the default square ring. ring.js, ringwork.js and cord.js retain flexible deck and ropes, with richer stitching, apron folds, fittings and alternate corner geometry. kitBowl.js, production.js: arstadium00029 with texmap2k.json and 16 kit images (207 named mappings on 216 meshes); default backdrop and bowl choice. Prior kit references retained. Source archives ending lp0e8pfa and kw34i4e0. arenaFans.js, arenaGlow.js, venue.js: 17 generated photo-style cutouts on 17 tiers, not independent 3D crowd rigs. Aisles use sta_ground. No ready GTA VI or Tekken 7 visual assets identified in the checked project or intake records. Not retail parity.
- spring52.js, tension.js: carried weight transfer, descent relative to deck, local compression, substep rope pressure by approach and span. 50 kg deck and existing prop masses retained. 20% coupling is local tuning. Isolated 8 m/s compression tests 84/149 kg: 19.25/34.14 mm at 30/60/120 Hz. Not an imported rigid-body solver. Special configurations and every lift not checked live.
- broadcast.js, corner.js, setup.js, draft.js, booth.js, caller.js, promotion.js and wardrobe.js simplify menu copy, remove pre-bell traits, roster biographies and diagnostic text and keep name/HP bars and labeled action buttons. No claim every nested screen has been visited.

## Play evidence
All 15 sampled editor previews returned their exact expected hashes. 4762 / Kick from Apron to Ring / F70F7B5F6B2ECE79 checked in preview. Out-of-range grab missed. A full keyboard-only BANNON/Viper bout reached a Viper submission win before final stance/stride changes. Final hand-only test: 23 approach samples all on AB0BA9D782E66425; at least one boot at mat height within 1 mm in those samples, in-range grapple press selected 659A617CE030AEC5. BANNON won by pin, count 3. No claim every appearance, clip or pose passes visually. Screen captures include real HUD. No publishing.

## Final verification and bundle breakdown
71/71 distinct new automatic takes reached the live BANNON pose driver in isolated editor playback. Offline, 40,000 finite source pose samples across 9,219 non-sentinel body clips, including 12,550 samples stepping the 71 default files frame by frame by duration. Numeric check of hip/root, rotation and guarded local deltas, not a full visual or pairing test. The older damage crosswalk linkage_status columns now give 974 verified and 733 file-known automatic links (all 72 gains file-known). No new damage mapping.

| batch | files | CAM files | CAM body files | CAM rows touched | new defaults by body file |
|---|---:|---:|---:|---:|---:|
|26|824|16|9|40|0|
|27|672|302|299|139|3|
|28|630|212|211|54|3|
|29|623|52|52|12|0|
|30|822|571|376|218|13|
|31|543|313|293|166|6|
|32|1,263|205|203|159|2|
|33|643|558|413|450|3|
|34|646|602|466|348|2|
|35|684|416|257|105|1|
|36|609|480|446|124|0|
|37|844|46|46|33|1|
|38|587|235|233|150|23|
|39|1,272|355|346|165|15|
|40|460|375|375|203|0|

CAM records recur across batches. Never sum touched counts. Expect more candidate files in later shipments; re-evaluate singleton status on the union. Existing explicit choices must not be overwritten on an index update.
