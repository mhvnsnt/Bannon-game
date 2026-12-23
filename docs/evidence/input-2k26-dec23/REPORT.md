# BANNON lane T — 2K26 input layer under owner controls (2026-12-23)

Owner law: ◇ DODGE/REV, □ LIGHT ATK, ✕ HEAVY ATK, ★ FINISHER, △ STRIKE+,
○ GRAB + MOVE joystick + APEX LIFT joystick + RB/RUN/MOD — on top of the
full WWE 2K26 action layer.

- Matrix: `assets/data/input_2k26_matrix.json` — 13 positions/zones/states
  (ring, corner, middle rope, top rope, ropes-inside, apron, floor, running,
  grapple/carry, downed, airborne, grapple-back, weapon-held) × 12 owner
  inputs = **156 dispatch cells**, each with 2K26 category + held/named
  denominator + source.
- Extract-sourced: 2K26 categories/denominators from modding-community
  registry (`2k26_everything_registry.json`), superseded where later lanes
  verified (springboard 143/161, middle 90/98, top 25/59, turnbuckle 9/11,
  apron 33/121, weapon 158/212). Zoning edges 15/15 dedicated-held.
  No 2K input code exists in held files — none claimed.
- Rebuilt-labelled: owner mapping + `src/modules/BANNON_INPUT_2K26.js`
  resolver/dispatch/DOM recorder, spliced last in manifest (47 modules),
  verbatim in dist/index/public parity, `?input=1` overlay, kill switch.
- Gate: `tools/input/input_2k26_gate.cjs` **323/323 PASS** — owner set exact,
  all 156 cells reachable + denominators, springboard variants
  (rope-grab/apron/running/corner/inside) resolve, dispatch exercised 156.
- Honest: device run unverified; categories with held<named remain
  extraction-owed per registry banks (Oracle/TEX/artifacts unchanged).

— Muse Cape (lane T)
