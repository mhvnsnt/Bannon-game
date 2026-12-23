# BANNON lane U — missing hunt (2026-12-23)

## Found + wired (not Oracle)
- Motion **22010** (Backstage Whip) in `MotionArea_22000_22400.clips` and
  **45692** (Apron Elbow Drop 2) in `MotionArea_45690_45700.clips` — both in
  bf03 release, not downloaded by lane L2. Decoded 24 clips, manifest
  6381 -> 6405.
- General-purpose banks indexed/wired by hash in
  `assets/data/missing_hunt_wiring.json`: springboard 41, climb 352,
  dive 660, ring_nav 13 entries (sentinel motion 65535), sample-decode gate
  finite all banks. Weapons general bank 1736 already wired lane O.
- Also checked: bf01 clips release (98 assets, no missing banks), workspace
  hidden (tex 5 unique, cak/hkt 0), WWE-2k-repo (fg bins held in pieces,
  extracted bf02/bf50 CAKs), internet modding (no public decoded banks;
  CakeTools/CakeHook are file-mod tools, Patreon).

## Truly Oracle/extraction-only (exact)
Springboard 143/161 rows (17 motions), top-rope 25/59, turnbuckle 9/11,
middle 90/98, weapon 158/212, TEX 5/2456, bakedfile01 0/42.
Missing banks: MotionArea_45340_45350, MotionArea_45400_45450, MotionArea_45540_45550, MotionArea_45550_45590, MotionArea_45600_45650, MotionArea_54500_54600, MotionArea_23101_23103, MotionArea_40200_40300, MotionArea_43100_43150, MotionArea_44300_45000, MotionArea_52700_52750, MotionArea_53050_53100, MotionArea_55999_56000.
None in bf01/bf03 releases. Full fg-01.bin (61.9GB, 626 pieces) and partial
bakedfile01.cak (12.6%) held in WWE-2k-repo; Oracle one-pass packet (PR #34)
remains the extraction route — MFA tap unlocks it. No substitutes fabricated.

— Muse Cape (lane U)
