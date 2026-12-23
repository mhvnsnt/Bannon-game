# Lane BD — real assets, no procedural fallback

Owner: arena/crowd/models looked procedural/hand-tooled; why headless not headed.

## Root cause
Previewer (lane AN/BA) defined `ARENA.arena` GLB but never loaded it.
Stage was Box/Cylinder/Sphere geometry: mat, posts, ropes, apron, barricade,
ramp, tron, rainbow box crowd. Main game already had real ring kit, arena,
real audience bodies, referee — previewer ignored them.

## Fix
`src/modules/BANNON_MOVESET_PREVIEW.js` spliced into `BANNON_v150.html` + `index.html`:
- Real arena: `arena2k26_lod.glb` at y=-0.85 (main FLOOR_DROP)
- Real ring kit world-placed GLBs at kit y=-1.067 (main MAT_TOP, mat top y=0):
  ring_mat, led_apron x4, corner_post x4, rope x12 (ROPE_Y .46/.91/1.37, span 2.496),
  barricade_modern_led_lod2, floor, titantron
- Real crowd: M_00/F_00/M_01/F_01 textured audience GLBs cloned in bowl tiers
- Referee: referee_00_2019 GLB (already real)
- Zero procedural geometry (gate-asserted). Load failure fails LOUD,
  `api.assets`/`api.assetFailures` exposed, no substitute.
- All 13 asset URLs verified HTTP 200 on main 2026-12-23.

Gate: `tools/gameplay/realassets_gate.cjs` 11/11.

## Headed capture — honest blocker in this VM
Industry standard headed = Xvfb + headed Chrome, or device browser.
Tried: Xvfb :98/:99 (no X socket created in sandbox, connect_ex=2),
xvfb-run (hangs), headed Playwright (Missing X server), headless Chrome
(SIGTRAP on launch, minimal about:blank too, both chrome binaries).
Headed in-engine video therefore owed via parent device browser:
open playable `?moveset=1`, verify `BANNON_MOVESET_PREVIEW.assets`
all true + assetFailures empty, capture video. Do not claim headed proof
until that capture exists.

— Muse Cape (lane BD)
