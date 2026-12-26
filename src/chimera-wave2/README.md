# Bannon-game Wave 2 wiring (Dec 26) — Muse Fringe

Original code + his own material only. No commercial retail assets, code,
animations, textures, meshes or audio downloaded/copied/added.

## Wired into the real game
Module `src/modules/BANNON_CHIMERA_WAVE2.js`, last in `src/modules/manifest.json`,
spliced after BANNON_COVERAGE into `BANNON_v150.html` and `index.html`
(build_web.cjs order). It wraps the real entry points found by inspection:
`Fighter.updateZone` (per-frame match loop), `Fighter.zoneAction` (zone
button, player + AI), `startClimb`, `startDive`, `diveImpact`, `posePinCover`,
`window.startPin` (deferred, after BANNON_PINS), `BANNON_SHOWTIME.act`
(entrances). Wave 1 `wrestling-systems` is embedded as the classic-script
splice of that exact original module and ticked each frame from updateZone
with effort/struggle/block/move inputs; events buffer on
`BANNON_CHIMERA_WAVE2.events`.

## What changed in play
- Zoning states floor / apron / ring-entry-through-ropes / ring / corner /
  turnbuckle / climb / middle_rope / top_rope / rope_lean / rope_grab /
  pad_removal / airborne, with a transition table.
- Entrance fix (owner verdict: clip/phase, no apron zoning): root cause was
  `zoneAction` snapping x/z/zone in one frame and entrance `act('ring')`
  doing one FLOOR->APRON hop then finishing. Now entrances and zone-button
  navigation walk staged legs floor -> apron (climb, zoneY rises) -> through
  the ropes (existing poseRopeExit duck + rope impulse) -> ring, and back.
  Max entrance step measured 0.0414 m/frame at 60 fps — no teleport.
- Rope/turnbuckle/corner/climb states via startClimb + zoneStateOf; pad
  removal (P in a corner, AI rarely, `wave2RemovePad()`) exposes steel and
  feeds dive-contact damage in that corner.
- Dynamic pin: any-position IK-style setup from relative angle, victim
  facing/down/prone, rope distance, zone, hp/momentum — distinct covers
  (lateral, jackknife, bridge, victory roll, turn & cover, feet-on-ropes
  illegal, one-foot cocky, schoolboy/La Magistral/crucifix roll-ups) with
  shoulder/leg-hook IK targets and leverage fed into the existing
  count/kick-out via `__pinMods`. AI pins a downed opponent in the ring;
  AI outside returns through apron + ropes instead of clipping.
- Dive contact check: full/partial/glancing/miss by distance, height,
  downed state, exposed turnbuckle; a clear miss crashes instead of a
  phantom impact.
- HUD prompt names the current zone action / pin cover / pad prompt.

## Protected / kept
Iron Knuckle Punch, Chokeslam and the good collar-and-elbow segment are
frozen in `PROTECTED_SEGMENTS`; grapple delivery/strike resolution is never
wrapped (grapple zoneAction whip/suplex-out delegates to the original).
Broken Architect arena kept exactly; upgrade path documented in the module
header and `ARENA_UPGRADE_PATH` (pad/post meshes, crowd/lighting on the
existing rainbow crowd, stage/ramp dressing, apron/post art — in place,
never replaced).

## Gate / proof
- `node --test src/chimera-wave2/test/wave2.test.mjs` — 28/28 (proof/gate.log)
- `node src/chimera-wave2/proof/headless-proof.mjs` — frame log
  (proof/headless-proof.log). Headless named honestly: no render in this
  lane; owner play-test owed for entrance feel, pin covers, dive contact.
