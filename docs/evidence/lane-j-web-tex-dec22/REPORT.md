# BANNON lane J — web in-game arena screenshot retry + TEX batch readiness (2026-12-22)

Base: mhvnsnt/Bannon-game main 1ae524a. Playable HTML fetched from main
(blob 736a33b6, 9,786,681 B, sha256 e6526cb7…), served locally, headless
Chrome for Testing (swiftshader, $0), `?dev=1&tier=potato`, 800×450.
No playable-HTML or anim-wiring edits (lanes H/I own those).

## 1. Web screenshot — renderer no longer crashes; in-game live preview captured, full match blocked upstream

Lane F's 5× TargetClosedError did not recur in 4 lane-J attempts
(0 renderer crashes). Two lane-F confounders fixed: (a) GLTFLoader/
SkeletonUtils fulfilled with the real three r128 examples JS (lane F's
shot4 fulfilled every three*.js with three.min.js); (b) the relative
`assets/…` GLBs were materialized beside the HTML from mhvnsnt/Bannon
(arena shell set 45 MB incl. fleetcenter_new 31 MB, 32 crowd bodies
29 MB, ring parts 42 MB) instead of 404ing — attempt 1 without them
reproduced the ARENA/CROWD FAILED banners exactly.

Eye-checked evidence:
- `web-boot.png` — boot/loading, 92%.
- `web-in-game-live-preview.png` — QUICK FIGHT → match setup live
  preview: textured arena shell + real crowd bodies visible right of
  panel, crowd clothes saturated (no pastel wash visible at this
  size/tier; PR17 Godot fix not contradicted, web crowd check = this
  frame, honest limit: swiftshader POTATO, crowd small in frame).
  Arena status: applied=true, current NWC_2K, currentGlbs = the 6
  2K26 shell GLBs. Crowd status: crowdMode 2k-real, realMode=true.
  0 pageerrors in attempts 2–3, 1× `HTTP 404 17926A6CD2694320` in
  attempt 4.
- `web-loading-wrestlers.png` — START MATCH reached, then stuck:
  "BANNON — LOADING… / VIPER — READY".

Honest FAILs / blockers (not faked):
- Full in-match arena shot still owed: START MATCH never completes
  because `assets/characters/bannon/bannon_2k26rig.glb` (and viper
  twin) 404 — verified absent from mhvnsnt/Bannon via gh contents API,
  not just uncached. Needs that asset landed or loader fallback.
- `RING FAILED TO LOAD` banner persists in live preview even with ring
  GLBs served; remaining 404s in server log include
  `desk_cone_standing.glb` (215 retries — retry storm) and
  `fence.glb` is absent upstream. Ring visible in frame is not proven
  real-parts; banner is the game's own fail-loud, kept visible.
- Move-clip JSONs 404/retry locally (pre-existing, lane F noted);
  tfjs/mediapipe aborted in harness (pose features untested).

## 2. TEX batch — held set converted + gated PASS; 2,456 inventory not held

Inventory: 0 `.tex` in Bannon-game main (gh recursive tree,
truncated=false). On this VM: 9 `.tex` files = 5 unique by sha256
(4 duplicates of belt_color). So held coverage is 5/2,456; the other
2,451 are not on this VM and not in the repo — full batch needs the
inventory source dropped in (manifest names the exact rerun command).

Batch run over the held 5 with lane E's proven converter
(`tools/caketools/tex_to_dds.py`), gate PASS (`tex-batch-gate.json`):
BC1×1, BC4×2, BC3×1, BC5×1, unknown/refused 0, every DDS payload
byte-for-byte verbatim vs TEX payload. `tex-batch-manifest.json`:
per-file GUID/fourcc/dims/mips/sha256s + duplicates + blocker.
`tex-batch-sample-sheet.jpg`: proven decodes, one per format.
DDS binaries (4.7 MB) NOT landed (repo-hostile, per lane claim) —
they live at `~/workspace/bannon-laneJ-webtex/tex-batch-out/` on the
VM; manifest+gate+sample sheet are the landed proof.

Deletions: none.
— Muse Cape (lane J)
