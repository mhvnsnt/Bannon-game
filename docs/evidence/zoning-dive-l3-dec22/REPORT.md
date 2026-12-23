# BANNON lane L3 — zoning ?zoning=1 screenshot + takeoff velocity into dive arc (2026-12-22)

Base: main 20bf683 (PR22 zoning splice + PR21 physics + PR23 anim wiring +
PR24 web shot), rebased onto ce1b879 before landing (lane-K controls
+16 lines in src.html; zoning module + gates re-verified on the rebase). Owner expansion folded in: all 2K26 positions / zoning /
springboard / running / physics / inputs in scope, held data only, no
scratch invention. Claimed files only: `src/modules/BANNON_ZONING.js`
(v1.1.0 -> v1.2.0), manifest entry, rebuilt dist + both mirrors (diff is
the zoning module only), new gate, this evidence, zoning doc owed-line.

## Takeoff -> dive arc (the owed wire)
- Springboard: takeoff table (running 4.2/3.4, corner 3.0/4.0, apron
  3.6/3.8, rope_grab 2.6/3.2, inside 3.2/3.6 m/s) now DRIVES flight.
  Vault in-between unchanged; at launch the ballistic state arms with
  direction to opponent, rope-grab coil scale 0.85-1.15 (the arc scale
  `startRopeSpringboard` always intended — it was being overwritten by
  the vault's `startDive` re-entry), sprint bonus +0.4 m/s horizontal at
  runCharge >= 0.72. `updateAerial` wrap integrates the parabola
  analytically (apex exact), limited air-steering (2.2 rad/s, speed
  preserved), exert `reachF` shortens the steer target (gassed dive
  flies short), `underRotated` skips the landing level-out, impact/
  crash radii unchanged from shipped dive. `airDur` = real flight T.
- Top/middle-rope dives: derived takeoff solving (vy, g) to preserve
  the tuned duration + parametric apex — same feel, true parabola.
- Landing: `diveImpact`/`diveCrash` wraps record airborne -> ring/
  apron/floor + `lastLanding {zone, result, kind, apex, apexSeen,
  flightT, takeoff}`. Previously landing transitions were never recorded.
- Bug fixed: rope-grab springboard was misclassified `inside` (launch
  airLift 0.20 failed the >0.45 test); state now classifies it.

## Gate — `tools/zoning/zoning_dive_gate.cjs` 90/90 (gate.json)
All 5 springboard kinds + top/middle dives driven vault -> ballistic ->
landing: apexSeen ~= apex (<=0.02m), analytic flight y, airDur = T,
springboard + landing transitions legal-path, coil/sprint change the
actual flight, far target crashes instead of teleport-homing.
Apex/T: apron 1.59m/0.96s, running 1.54/0.91, corner 1.77/1.01,
rope_grab 1.64/0.95, inside 1.61/0.94, top 2.19/0.72, middle 1.62/0.72.
Also: build_web --check GREEN (45 modules, 147354 lines), parity OK,
zoning_gate 62/62, splice_gate 29/29, selfTest 28/28, runtime 56/56.

## In-game ?zoning=1 screenshot — captured, eye-checked
Headless Chrome-for-Testing swiftshader (lane-J route, $0), local serve
with lane-J arena assets, `?dev=1&tier=potato&zoning=1`:
- `zoning-overlay-setup.png` — overlay live in match setup (bottom-left).
- `zoning-overlay-dive.png` — apron springboard launched:
  `ZONING airborne pos:airborne apron -> airborne sb:apron v=3.6/3.8`.
- `zoning-overlay-landed.png` — after stepping the real vault/ballistic
  chain in-page (match loop still blocked loading wrestler models
  upstream, lane-J blocker): `landed:ring/impact apexSeen=1.59`,
  transitions apron->airborne->ring both direct/ok, apex 1.586m,
  T 0.956s, impact at x=0.85. Overlay now also ticks on its own timer
  (menu/preview has no player updateZone) and shows zone/position/
  running/rebound/takeoff/flight/landing. 1 pageerror (pre-existing
  404), RING/CROWD FAILED banners are the game's own fail-loud with
  partial local assets — kept visible, not hidden.

## Expanded-scope audit (positions/running/inputs/physics)
Already live in shipped code (verified by reading, not re-claimed):
POSITION_TAXONOMY 12 positions, GRAPPLE_POSITIONS, ground HEAD/SIDE/
FEET x face-up/down, corner tree-of-woe/seated, rope lean/grab/coil/
climb mid->top/perch, apron 4-side + floor, zone button + E key,
run R-key/double-flick/auto-charge + rebound, dive air-control inputs,
weapon pickup/swing/throw/break, rope springs + rebound impulse.
Wired this lane (were missing): ballistic takeoff (above), landing +
rope-lean/grab/climb + whip-over-top-rope/apron-suplex-out transition
records, `positionOf()`, and the missing player inputs — attack
(J/K/L/Space) while holding toward the ropes/ring from apron, corner,
or inside-rope range now launches that springboard (2K26 trigger
shape; rebound/perch/midrope/rope-grab inputs already existed).
Pure decision `springboardInput()` gated; capture-phase keydown only
fires on a positive decision.

## Honest FAIL / owed
- Full in-match screenshot still blocked upstream: wrestler GLBs 404 /
  models never finish loading locally (lane J). Overlay + dive proof
  above is in the real shipped page, stepped deterministically.
- Anim refs still linkage-only per transition (lane I: springboard
  clips 0/161 held); ballistic flight does not play per-kind clips.
- `diveFromRopePerch` steps +nx (outward) before diving — reads like a
  sign bug vs its comment; left untouched (other lane's feel), flagged.
- Weapon vs rope/apron zone interactions still ungated; rope constants
  calibrated, not extracted (ring.hkt owed). Device run owed.
- Takeoff table is rebuilt tuning (no held 2K26 springboard velocity
  data); labeled as such in module header.

Deletions: none.
— Muse Cape (lane L3)
