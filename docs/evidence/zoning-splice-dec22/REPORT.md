# BANNON lane H — zoning spliced into playable HTML (2026-12-22)

Base: main ddf4118 (task base 1ae524a PR21 + docs-only sweep; claimed HTML
files byte-identical between the two, verified by compare). Lane F reconcile
(PR19) had made `build_web --check` GREEN; lane D zoning (PR16) was standalone
9 zones / 23 edges, gate 62/62, NOT spliced (honest FAIL). This lane closes
that FAIL.

## Splice route (proper build, parity preserved)
- `src/modules/BANNON_ZONING.js` v1.1.0: lane D graph/rope/ballistic kept,
  lane H adapter appended (gameZoneOf, springboardKind, validateTransition,
  recordTransition, Fighter wraps, selfTest).
- `src/modules/manifest.json`: BANNON_ZONING appended LAST (45th module) —
  spliced at the modules marker after Fighter is defined and after earlier
  updateZone/zoneAction wraps; later inline wraps chain over it.
- `node scripts/build_web.cjs` (baseline --check was GREEN first, so dist was
  a pure build product; --force used only because no git HEAD/stamp in the
  staging copy). Dist diff vs shipped: **+278 / −0 lines, insertion-only**
  (the zoning module verbatim). Zero dist-only work deleted.
- `BANNON_v150.html` copied byte-identical to `index.html` + `public/index.html`.
  `BANNON_v150.src.html` unchanged (marker route).

## Wiring to existing controls/movement (minimal, honest)
- Zone button `zoneAction`: ring→apron→floor→apron recorded + validated.
- Movement `updateZone` push-out ring→apron etc recorded; rope springs
  stepped per frame, impulse on rebound (rope_lean/whip path).
- Push-to-corner `startClimb`: corner→turnbuckle→middle_rope, middle→top_rope.
- Perch/mid-rope strike `startDive(sb=false)`: top/middle→airborne dive.
- Rebound/vault `startDive(sb=true)`: springboard variants classified
  apron / running / corner / rope_grab / inside, takeoff velocity computed
  and stored (`_zoningSpringboard`, `BANNON_ZONING.lastSpringboard`).
- `?zoning=1` debug overlay: current zone, last transition, springboard
  kind, rope deflection, transition count. Default UI unchanged.
- NOT altered: movement/dive physics. Existing zone clamp + DIVE arc still
  drive motion; takeoff velocity does not yet feed the dive arc (owed).
  Illegal/no-path transitions are recorded with ok=false, not blocked
  (blocking would break throws/ragdoll landings; enforcement owed separately).

## Gates (denominators)
- `node scripts/build_web.cjs --check` — **GREEN**, 45 modules, 147072 lines.
- `node scripts/verify_parity.cjs` — **PARITY OK** (dist/index/public identical;
  android.yml/pages.yml warnings pre-existing, files not in staging copy).
- `node tools/zoning/zoning_gate.cjs` — **PASS 62/62** (unchanged lane D gate).
- Adapter `selfTest()` — **19/19**.
- `node tools/zoning/zoning_splice_gate.cjs` — **PASS 29/29**: manifest order,
  byte-exact module once in each HTML, parity, fake-Fighter drive of the real
  wraps (11 transitions recorded, all legal-path; 5/5 springboard variants).
- `node scripts/verify_modules.cjs` — **RUNTIME GATE OK 56/56**.
- `node --check src/modules/BANNON_ZONING.js` — green.

## Proof / honest FAILs
- `proof.png` eye-checked: headless transition record + ring diagram,
  labeled NOT in-engine.
- **FAIL owed: in-game screenshot.** Chrome-for-Testing download was
  egress-blocked in the background session and system Chromium is
  policy-blocked; not faked. Capture via live browser with `?zoning=1`.
- Anim refs still linkage only, not played per-transition (lane D owed item).
- Device verification: no.

Deletions: none. Claimed files only (HTML splice + zoning integration);
anim clip bank (lane I) and screenshot evidence (lane J) untouched.
— Muse Cape (lane H)
