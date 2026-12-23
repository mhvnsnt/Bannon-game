# Lane Q2 — full-bundle boot proof + CROWD/ARENA FAILED banners (2026-12-23)

## STATUS: PASS (banners gone in bundle boot) — owner approval on record
Execution-risk approval verbatim: V, 2026-12-22 18:35 CST, "Yes, process
Bannon-game fully" after parent named the risk (running/building/testing code
from the cloned Bannon-game repo), plus repeated "keep working" / standing
allow TOP LAW #8/#9. Base: main `b034486` (Q3 gamepad merged mid-lane; Q2
rebased onto it, src unchanged by Q3).

## Root causes (measured)
1. Crowd `ensureRealAssets` (LOD0) + `loadLodTiers` and arena-2K `loadGLB` +
   texmap fetch were SINGLE local URL — no recovery when a served subset
   lacked `assets/reference/wwe2k26/glb/audience/` or the arena dirs,
   unlike the fighter/ring/desk loaders lane L1 fixed.
2. Bundler `walkFiles()`/`add()` silently skip missing dirs/files; only
   L1's 16 ESSENTIAL_GLBS failed loudly. Crowd/arena preset files were
   copy-if-present, so a subset bundle shipped silently and bannered.
3. Boot-measured: the arena banner that actually fires is **NWC_2K**
   (default preset, 2K26 shell `arena2k26_lod` + 5 bf01 parts in
   `assets/models/2k26/arena/`), not only the 2K19 presets. First bundle
   boot (without that dir): CROWD banner gone, ARENA (NWC_2K) banner
   present, `loadFailed: 6`. Those 7 files are essential too.

## Fix
- Dual-repo retry (local → `mhvnsnt/Bannon-game` raw → `mhvnsnt/Bannon`
  raw) in crowd LOD0, crowd LOD tiers, arena-2K `loadGLB`, arena texmap
  fetch — src/dist/index/public parity (4 retry sites each).
- `ESSENTIAL_GLBS` loud gate +46: 32 crowd LOD0 (`*_textured.glb`),
  7 unique 2K19 arena preset GLBs, 7 default-preset 2K26 arena GLBs
  (both shell stems + 5 parts). Missing any = bundle exits 1 naming it
  (negative test measured: removing `arfloor00062.glb` → exit 1).
- Pages verify step extended to the same 46 in `_site`.
- `tools/asset_404_gate.cjs` extended: 46 Q2 GLBs in tree +
  bundler-essential, Q2 retry sites ≥4 in src and dist.

## Proof (headless Chromium swiftshader, potato, bundle served locally)
Bundle: `bundle_apk_assets.cjs` → 422 files / 210.4 MB from the checked-out
dirs (vendor, ring, js, audience, arena kit, 2K19 arenas+textures, 2K26
arena, default rigs) + patched index. Honest scope: sparse-checkout subset
of bundler dirs — moves/clips/models bulk not in this checkout, so 617
unrelated 404s (clips, KayKit crowd, branding) and 1 pageerror
(`HTTP 404 17926A6CD2694320`, a clips-animit file) remain; none is
crowd/arena.
- Crowd: **160/160 unique audience GLBs HTTP 200** (32 LOD0 + LOD tiers).
- Arena: NWC_2K `attached:true, ready:true, loadFailed:null`, all 6 GLBs
  `ready`, merged 25 draws / 291 hidden; RAW_2K pair + both texmaps 200.
- Banners: `bannonFailLoudBanner`, `arenaLoadFailedBanner`,
  `ringGateFailBanner` all **null**; match HUD in DOM (ROUND 1, ZONE:
  RING, controls). Screenshots eye-checked, no banner:
  `bundle-boot.png` (menu), `bundle-match.png` (mode select after PLAY).
- `node scripts/build_web.cjs --check` **GREEN** (46 modules; Q3 synced
  the pre-existing src-ahead diff mid-lane — verified identical 5-hunk
  diff before/after Q2 on the old base, then rebased).
- `node tools/asset_404_gate.cjs` **PASS** (61 named + 46 Q2 GLBs).
- Retry path: raw URLs verified HTTP 200 (crowd + arena2k26, both repos
  public). In-browser retry NOT proven here — headless Chrome external
  network fails (`ERR_TUNNEL_CONNECTION_FAILED`); pattern mirrors L1.

— Muse Cape (Q2)
