# Lane L1 — rig GLB 404 / START MATCH stuck + RING FAILED desk_cone/fence (2026-12-22)

## Root causes (measured on main 20bf683, re-based on 7141578)
1. **Rig 404**: default rigs `assets/characters/bannon/bannon_2k26rig.glb` +
   `assets/characters/viper/viper_2k26rig.glb` exist in Bannon-game but were in
   NO bundle list (bundler: characters "stream"), and the fighter loader's only
   CDN fallback was `raw.githubusercontent.com/mhvnsnt/Bannon/main/` — the old
   repo, which does NOT hold the 2k26 rigs (verified 404 via gh api). Local 404
   + CDN 404 = START MATCH stuck / no model bound.
2. **RING FAILED desk_cone/fence**: `desk_cone_standing.glb` and
   `9383_chain_link_fence.glb` exist in `assets/reference/wwe2k26/glb/arena/`,
   but the ring-kit / arena-parts / commentary-desk `loadGLB` bricks had NO CDN
   fallback at all, and the bundler `add()` silently skips missing files — a
   served subset without them (held lane-J serve tree: both absent) 404s and
   the ring gate fails with no recovery.
3. **Truly missing in Bannon-game tree** (referenced, absent): commentary
   `desk_booker_seated.glb`, `desk_wade_seated.glb` + 13 arena variant GLBs
   (9325 ringbell, 4400/9404/9409/9422 tables, 0007 cover, 4402/4405 monitors,
   0033/0034 stairs, 9286 stairs, 2910/9318 entrances). All 15 are real
   modding-community extracts held in `mhvnsnt/Bannon` (desk pair byte-identical
   to held lane-J serve copies, sha256 verified) — landed here, no scratch.

## Fix
- 15 real GLBs landed into `assets/reference/wwe2k26/glb/arena/` (glTF v2,
  header length == file size, all 15).
- Fighter loader + 3 stem loaders + desk loader: local -> Bannon-game raw ->
  Bannon raw dual-repo retry (src + dist/index/public parity).
- Bundler: `ESSENTIAL_GLBS` named list (default rigs, desk set, fence, ring
  essentials); missing essential now FAILS the bundle loudly.
- Pages workflow: sparse-checkout adds `assets/characters/bannon|viper/`;
  verify step asserts essential GLBs in `_site`.
- Gate: `tools/asset_404_gate.cjs` — 61 named arena/desk/rig GLBs in tree,
  essentials bundler-named, dual-CDN retry present. **PASS**.

## Proof
Headless boot (swiftshader, potato) of patched dist served with the essential
GLBs: `bannon_2k26rig`, `viper_2k26rig`, `desk_cone_standing`,
`9383_chain_link_fence` all HTTP 200; match UI reached (ROUND 1, ZONE: RING,
MOVE/RB/RUN/MOD controls). Screenshot eye-checked:
`docs/evidence/lane-l1-404fix-dec22/web-start-match.png` (menu; arena/crowd
banners in shot are from other files absent in the local serve subset, not
the named GLBs — honest subset limitation, full bundle not re-proven here).

## Expanded scope audit (positions/zoning/springboard/running/physics/inputs)
Landed by sibling lanes while L1 ran, verified in main history: L3 springboard
takeoff -> ballistic dive arc + ?zoning=1 screenshot (PR #29), K all-positions
input map + owner buttons (PR #28), L4 2K26 systems audit (PR #25), M
everything registry (PR #26), N wire-to-100 audit (PR #27). L1 adds no
duplicate. Still honestly missing/owed (named, not hidden): gamepad input
(0 hits in src), rope stiffness constants (calibrated, not extracted;
ring.hkt/AttackData extraction owed), 603 referenced GLBs sync-only from
mhvnsnt/Bannon via asset-manifest (5.05 GB, deliberate), apron<->floor
dedicated transition clips (0 by name).

— Muse Cape (lane L1)
