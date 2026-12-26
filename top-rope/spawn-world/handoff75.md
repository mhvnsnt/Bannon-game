# Top Rope: Broken Architect — private build, 20 Dec 2026

Baseline: game v594 (seq 595 is a platform architecture update only). Integration v596; live retry and editor text v597. No release. Counts are distinct CAM **records**, not unique clips, named moves, roster assignments or paired actions. Zero-based record_index + 1 = in-game bank row. records75.txt covers the complete 14,999. review75.txt is an edge audit of 22–24 and 26–55 (25 had no CAM links; separate review60). Blank CAM or caption cells are intentional. These ledgers are not on screen.

### Bindings
1,635 → 1,707 → 3,905 (+2,270 from the requested baseline, +2,198 this change). 11,094 remain without an automatic match. All 1,707 previous defaults retained by reel. 1,774 newly automatic multi-takes from 26–40; 424 from 22–24 that were still manual-only. Counting only 26–55 against 1,635 would give 3,481. The second half contributes zero links, not zero data. Of the 1,889 distinct CAM records in 26–55, 1,846 have a usable take in this batch, another 26 have one from earlier batches including 1 already automatic, 17 have no wrestler-capable link. Last 17 by motion ID: 541 ×4, 560 ×5, 15484 ×1, 31017 ×1, 31018 ×2, 33060 ×4.

|records51 category|universe|before 26|before 41|after|
|---|---:|---:|---:|---:|
|unknown|4625|86|153|1778|
|all|14999|1635|1707|3905|
|taunt|1132|0|0|2|
|ground|884|95|95|105|
|grapple|3094|634|638|1086|
|signature|1415|410|410|410|
|strike|1883|287|288|379|
|corner|585|22|22|29|
|rope|212|11|11|11|
|system|111|35|35|35|
|dive|795|20|20|35|
|apron|64|0|0|0|
|springboard|77|0|0|0|
|carry|95|33|33|33|
|whip|25|0|0|0|
|sell|2|2|2|2|

### Load report
0 ZIP failures, 0 duplicate clip IDs inside 41–55 or against the prior 21,029-entry browser. 15/15 CRCs and CSV versus JSON checks passed, and all page ranges checked against the raw clip bytes. 57 additional stored pages. Every incoming row has blank record and name fields, status converted-new, role/phase unknown, motion 65535. 6,831 with wrestler tracks, 1,669 without. No animation was bound on this evidence; 0 assigned as A or B and 0 automatic. Incoming ZIPs by number below; all names are anim26_NN_base.zip.

|NN|files|wrestler joints|error|
|---|---:|---:|---|
|41|457|199|none|
|42|645|581|none|
|43|532|489|none|
|44|440|410|none|
|45|772|541|none|
|46|926|909|none|
|47|545|486|none|
|48|450|444|none|
|49|433|423|none|
|50|372|321|none|
|51|401|323|none|
|52|827|450|none|
|53|752|448|none|
|54|790|649|none|
|55|158|158|none|

### Implementation and constraints
- bank75.js + bank74.js append rows 21030–29529, maintaining offsets and earlier IDs, available in the Build Move file browser for identification only. Existing body74 exclusion guards, assignment and drive through the combined table. reelIndex.js keeps file first, labels sentinels unknown. No sentinel gets a fallback based on name, slot or index position.
- rank75.js contains exact CAM names plus ordered options; independent source CAM spelling takes precedence over a motion family caption. Search aliases remain in the library. Previously empty records: check exact record + motion, exclude sentinels and non-playable tracks, order by verified > file-known > cae-only, joints, complete evidenced attacker/receiver pair, exact literal named CAM match (TBD isn't proof), then ascending case-sensitive archive path. All 2,198 new multi-takes still tied at the final step. No role inferred from converter slot, filename or action bucket; each is solo. New selections: 301 verified, 1,891 file-known, 6 cae-only links. The six carry actual record and motion IDs, not verified role evidence. Existing paired sets and already assigned nonzero cards unaffected. Exact linking doesn't guarantee correct gameplay semantics.
- loadout.js resolves the default including saved cards with no explicit reel. studio.js chooses the automatic take on Use, enables immediate take cycling, and prioritizes exact numeric matches. No random roster slot assignment to records with no source slots. Create → Moves → Build Move → All Moves → Search 6367 → Use → arrows. Reversal - Right Punch - Low Blow (CAM 6366), default 340171ACBB1B1C61.json, alternate E8BEDDB5ADF47F92.json. Selected take A can visibly fall on its back; neither file proves which partner to use. Do not read playback as validation of an attack/receiver pairing, damage event or timing.
- drive43.js: one initial play on that 27 default encountered `SyntaxError: JSON Parse error: Unexpected EOF` at the clip reader. Stored page fetched separately matched its source byte-for-byte. Guard short/empty reads, evict and retry incomplete pages, no substitution. Both takes and the saved default on strike passed repeat play. No evidence of a broken source archive. 32,807 selectable record/take combinations checked through assignment and loadout. The 2,198 additions share 839 distinct new defaults. Offline: 278,852 source pose samples on those 839 through frame66, 0 non-finite failures. 13,599 further samples from remaining linked solo takes. 

### Match & quality
The landscape-phone match reached BANNON pinning Viper on three. Walking used AB0BA9D782E66425, grapple press at distance missed, in-range press used 659A617CE030AEC5. No text dumps observed during tested bouts; name/HP and labeled controls stayed visible. Editor captions are not combat overlays. No claim of testing every submenu, all rigs or every match situation.

No visual assets replaced in this batch. 17 photo-style cutout variants on 17 spectator tiers, not individual skinned 3D fans. Full integration of the stadium kit remains unverified. Last measured garment gate (4t, not rerun): 21 closed underbodies, 0/21 stretch pass, 7/21 pass >5 mm screen (407/4,074 sampled candidates over threshold; lack of coverage not a pass), 0/21 hidden-cage pass. Rest inset 57,673/61,727 at 3–30 mm, not uniform 3 mm; independent pinned sliding and all-pose coverage unresolved. In checked project files and held local archives no GTA VI or Tekken 7 visual meshes or textures identified. 96 T7 IK/position JSONs in the 383-clip Tekken IK set: solo, no receiver or horizontal root travel per supplied readme. Not full clips or visual assets. Not a claim about uninspected external storage.

Final in-game isolated preview sweep: 839/839 newly selected distinct reel IDs reached the exact expected clip key on BANNON. This is an activation test, not a full playthrough of each take. Newly automatic CAM captions: 299 named, 1,837 literal TBD, 62 unknown. All 24 earlier owner-label segment mappings retained where exact record names were available. Total across all 3,905 bound records: 2,137 distinct default reel IDs. 1,569 of the 14,999 source records carry motion 65535, none bound.

[All records and edges](/cdn/value.9dd5266a7cbf67daf8518309a91a3c3967562d7d89dec45d851cc5fd6128919d.zip) • [Editor and input](/cdn/value.3ccd5fcd3072b6671754a00382c2503e64b4ee71cd117bddaf63ae5206971447.jpg) • [Match](/cdn/value.84d0e64346ddce91b47936b59054949b2caf794c23e128674f3beb2ca327ebca.jpg)
