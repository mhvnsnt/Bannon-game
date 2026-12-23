# Lane Q3 gamepad input — landed via PR (2026-12-23)

Base: mhvnsnt/Bannon-game main c426cfb at task start; clone HEAD 7671a52;
main 78a36da at landing (compare verified: none of this lane's files
changed since 7671a52 — zoning/clips/weapon-apron files only — and the
land script re-asserts every modified file's blob against current main
before uploading).

## Design (lane K owner law)
Pad drives the SAME BANNON buttons/joysticks as touch, through the same
dispatch path: `src/modules/BANNON_GAMEPAD.js` (new manifest module,
appended last after BANNON_ZONING, spliced by build_web at the modules
marker) synthesizes the exact mousedown/mousemove/mouseup events
setupInput() already listens for, on the exact elements:
`.act-btn[data-btn]` (6 owner buttons), `#btnZone/#btnRun/#btnMod` pills,
`#joystick` (MOVE), `#craneStick` (APEX LIFT), `.taunt-btn`, `#pauseBtn`.
No parallel action system — every position/zone behaviour in
controls_input_map.json (ring/corner/ropes/apron/floor/running/
springboard/grapple/down/air) inherits: RB fires btnZone context
(pin/climb/whip/springboard), APEX flick-release runs csEnd ->
BANNON_APEX.cmd, L2 press runs block hold + __tryReversal, downed-mash
gate sees pad presses like taps. `assets/data/controls_input_map.json`
gained a `controls.gamepad` section (axes/deadzone/threshold/buttons/
pad names/kill switch) gate-checked equal to the module MAP.

## Mapping (W3C standard mapping)
Left stick axes0/1 = MOVE · right stick axes2/3 = APEX LIFT ·
Square/X LIGHT ATK · Cross/A HEAVY ATK · Circle/B GRAB · Triangle/Y
STRIKE+ · R2/RT FINISHER (analog ≥0.35) · L2/LT DODGE/REV hold ·
R1/RB = RB pill · L1/LB = RUN hold · L3 or Share/Back = MOD hold
(refcounted) · D-pad = taunts · Start = pause. Radial deadzone 0.18
rescaled; edge-only firing (no auto-repeat); disconnect releases all
(no stuck RUN/block/stick); pad does not hijack a stick touch holds;
connect shows owner controls (.touch rule) + pad badge.
Kill switch: window.BANNON_GAMEPAD_OFF.

## Proof (in-repo, owner-approved run 2026-12-23)
- `node scripts/build_web.cjs --check`: BUILD UP TO DATE — 46 modules,
  147651 lines. Parity: BANNON_v150.html = index.html =
  public/index.html, sha256
  56a18ff1834efdca53270f768da8aeead7d55505f10d3b77eb29e08c2a8908a4.
- `node tools/gamepad_gate.cjs`: PASS 63/63 (mocked standard pad + fake
  DOM: mapping coverage vs lane-K set, edge-only, held pairs, analog
  threshold, MOD refcount, deadzone/rescale, MOVE/APEX coords at touch
  max 46/42px, flick release, disconnect release-all, static
  src/dist/index/public + manifest + input-map parity).
- `python3 tools/controls_owner_gate.py`: OWNER CONTROLS GATE PASS.
- `gamepad-diagram.png`: mapping diagram, eye-checked.

## Build note (honest)
Plain `build_web.cjs` refused: committed dist was not a pure build of
committed source (pre-existing src/dist desync). Verified the diff
before forcing: exactly 5 hunks, all in the audio module — src was
AHEAD (Dec 22 commentary transcription/meaning-labeled pools,
commPoolUrls/isTitleMatch) and dist still carried the stale
"content-unlabeled" version. `build_web.cjs --force` therefore ships
already-merged src into dist (nothing hand-edited in dist was lost;
the stale lines are the only line deletions besides 2 comma lines in
manifest/input-map). 0 files deleted (verified-tree on main's tree).
Merge gate in land_laneQ3.py accordingly checks mergeable + 0 removed
files, not 0 line deletions.

## Honest limits
- No physical pad on this machine: hardware feel, non-standard-mapping
  pads, and browser pad permission prompts are unverified.
- DEVICE_VERIFIED: no.

— Muse Cape (Q3)
