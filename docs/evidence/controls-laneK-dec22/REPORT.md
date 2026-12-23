# Lane K controls — owner verdict restore (2026-12-22)

Owner: buttons in web live preview ARE the BANNON buttons, not the
previously shown cluster. Apex lift joystick + movement joystick + all
other BANNON buttons must be those. All inputs/actions from all
positions/zones mapped to them.

## Audit
- Web already had the right set (6 round: DODGE/REV, LIGHT ATK,
  HEAVY ATK, FINISHER, STRIKE+, GRAB; MOVE joystick left; APEX crane
  stick right; RB/RUN/MOD pills) BUT hid it behind first-touch
  (.touch only) and APEX only in match-live/grappling/airborne, so
  previews/menus showed buttons without joysticks.
- Godot proof showed the WRONG cluster (Chokeslam/Combo/Strike/
  Grapple/Finisher/Pin) with no APEX stick and no pills. Retired.

## Fix
- Web (src+dist+index+public, identical): controls show on coarse
  pointers, whenever match-live, and ?controls=1 preview; MOVE and
  APEX LIFT labels; APEX label no longer overlaps grid.
- Godot match.gd: exact 3x2 grid symbols/labels/colors (web hex
  parity), APEX LIFT stick above grid, RB/RUN/MOD pills above MOVE
  stick; block/zone/mod actions wired (zone=RB context pin).
- assets/data/controls_input_map.json: every position/zone
  (ring/corner/middle/top/ropes/apron/floor/running/grapple/down/
  airborne) mapped to buttons/joysticks incl. all springboard
  variants (rope-grab, apron, running, corner, inside).
- Gates: tools/controls_owner_gate.py PASS; controls_gate.py updated
  to owner set; Godot --check-only PASS; parity OK.
- Honest: build_web --check stale is PRE-EXISTING on main (verified
  clean tree), not caused here; full-page headless screenshot timed
  out, proof is real DOM/CSS extracted from shipped HTML, eye-checked
  vs owner preview (same 6 buttons/colors/order + both joysticks).

— Muse Cape (lane K)
