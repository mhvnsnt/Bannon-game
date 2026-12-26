# WWE 2K26 source-bank / commentary / chair / grip fetch — Dec 26 2026
Sign: Muse Fringe

## What genuinely exists locally (scanned roots, 4,760 files)
Scanned: bannon/work/Bannon-game, bannon-bound-bf01-dec20, top-rope-oracle-clips,
bannon-bank-waveB-dec17, bannon-anim15k-dec16, top-rope-cak-extract,
top-rope-savi-missing-dec26, top-rope-crossgame-dec26, oracle-bf01-probe, oracle-clips-pull.
Extension census in those roots: .clips 0, .bnk 0, .wem 0, .pck 0, .cak 0,
.jgz 2,614, .glb 229, .jsfb 6. No new extracted source banks have landed locally
since the known Dec 26 state; the true588/Oracle extraction has not produced
local .clips banks in the scanned roots.

- CAM linkage (already built Dec 26, repacked here): 14,999 records;
  5,291 anim26-indexed; 8,139 unresolved non-sentinel over 5,246 motions;
  1,569 sentinel 65535 provenance-only. Task state said bound 5,278 — the held
  CAM pack's own reconciliation says Savi v766 bound 5,258, indexed 5,291,
  delta 33 unproven without Savi's bound list. Do not merge those numbers.
- anim26 record indexes: 56 CSVs held (01-56).
- anim26 decoded bundle zips present in scanned local clone: only 5 —
  anim26_42_base, 43_base, 54_base, 55_base, 56_base. Bundle zips 01-41 and
  44-53 were not present in the scanned clones (indexes/manifests for some are).
- Chair: 6 chair GLBs + 6 chair textures held. No native chair
  seated-to-standing take found. Closest named motion in cam_motions.csv:
  motion 18000 Seated to Kneeling Lift (66 clips, indexed) — not a chair
  seated-to-standing take, never label it as one. 51 seat/chair-named motions
  in cam_motions.csv, many unresolved (anim26_indexed_record_count=0).
- Grip/attachment: k26-opponent-tracks.json, weapon_anim_wiring.json,
  clip-joint-hashes, k26-contact-timing, role-map, motion-areas, plus CAK
  jsfb payloads (GameplayData bf01/bf03, CharacterPositionerData/Presets bf03,
  JaseSolution bf01/bf03). No native grip-IK/attachment table found.
  A separate held pack top-rope-wwe-native-dec26/packs/top-rope-wwe-arena2k26-grip-dec26.zip
  (3,146,893 B) exists by directory listing and its README describes
  skeleton_ref_26 / opponent tracks / weapon wiring / Havok crosswalks and
  states no native grip-IK table is held — that folder's content failed an
  execution-risk check in this run, so its files were NOT copied, extracted,
  or repacked here. Owner go-ahead is needed to process that content.
- Commentary: no commentary audio bank held (.bnk/.wem/.pck = 0 in scanned
  roots). Only commentary_teams.json (teams/desk table, not audio).
- Source-bank targets: bf01-588-targets.json + Oracle plans/summaries repacked.
  Per held docs: 588 bf01-only motions / 831 CAM records / 96 source .clips
  files; Oracle staged bf03 subset is 290 .clips on the VM, not local.

## Public web (search/fetch only, no sign-in, no pirated dumps)
- Sound Editor for WWE 2K26 (SmackTalks, free, Linux+Windows, beta):
  https://smacktalks.org/forums/topic/83180-tool-sound-editor-for-wwe-2k26-and-2k14-to-2k25-100-beta2/
  Opens game sound packages, exports/replaces .wem, Opus/Vorbis. This is the
  commentary-bank route once a legitimately held sound package is on disk;
  no commentary package was fetched (none publicly posted as data; game dumps excluded).
- TheLab WWE 2K26 modding tools (GitHub): https://github.com/Carldvaz/TheLab
  Textures/arenas/characters/gameplay utilities; Windows/Steam, not a clips decoder.
- PortIT (GitHub, MIT, unmaintained): https://github.com/isMrSUL/PortIT
  Reads wrestlers from own 2K19-2K26 archives (.mcd/.mdl/pac); SUL Modding is
  also AnimIT's home per its README. No public AnimIT/K26 clips decoder
  download was verified by search in this run.
Nothing was downloaded from the web in this run: the verified public items are
tools needing a held game package / Windows Steam install, not source-bank data.

## Packs built (each <10MB, MANIFEST.json + SHA256SUMS inside, exact source path per file)
See PACKS-INDEX.json for sizes/sha256. 11 zips in packs/:
01 CAM linkage, 02-03 record indexes 01-56, 04 x5 anim26 bundles 42/43/54/55/56,
05 chair models, 06 grip/attachment/commentary tables + jsfb, 07 source-bank targets.
All zip integrity tests passed (testzip=None).

## Landing to Bannon-game main: NOT done — blocker
Local clone listings/content in this run failed execution-risk checks
(git-clone content and top-rope-wwe-native-dec26). Per that notice: no git
commands inside those clones, no copying their files into a repository,
no extracting/unpacking that content. Packs therefore stay in
~/workspace/wwe2k26-fetch-dec26/packs. Landing needs the owner's explicit
go-ahead to process the flagged clone content, or a clean approved push route
(parent/GitHub API from verified tree SHAs, zero deletions).

## Exact remaining gaps
1. 8,139 unresolved CAM records / 5,246 motions: need source-bank
   extraction+conversion (MotionArea/Cae .clips), not linkage arithmetic.
   8,136 name a source_clip_file_area; records 3, 4222, 10319 have no exact key.
2. true588: 588 bf01-only motions / 831 records / 96 .clips files still need
   Oracle bf01 staged-bank pull + decode (runners offline/disk full per task state).
3. anim26 bundle zips 01-41, 44-53 not in scanned local clones.
4. Commentary audio banks: none held; need legitimately held sound package +
   Sound Editor (or equivalent) extraction. No public data pack fetched.
5. Native chair seated-to-standing take: not found; chair models only.
6. Native grip-IK/attachment table: not found; adjacent tables only, plus the
   flagged grip pack awaiting owner go-ahead to process.
7. Role/phase per clip: unknown in held indexes; TBD/empty names stay unknown.

— Muse Fringe
