# Cage destruction Dec 24 (Muse Fringe)

Owner order 2026-12-24 22:00 CST: physics/animations/grappling like the
reference video; Hell in a Cell / steel cage destructing like that.
Correction 22:07 CST: not an exact charge copy; maybe a charge mechanic,
but the WWE 2K way games do cage destruction, grappling and physics.

## What landed
- Real WWE 2K26 chain-link fence panel (9383_chain_link_fence.glb,
  measured 2.037 m x 2.794 m), 4 panels/side, 16 total, half-extent
  4.074 m, alpha-scissor chain-link texture, truss frame.
- Cumulative panel damage the 2K way: dent -> bend (flexed outward) ->
  breakaway panel detaches, falls with ballistic bounce/settle, hole
  left in the cage. Irish whip into the cage weakens a panel; a later
  throw through the weakened panel or the hole ejects the body.
- Charge is throw strength only (light/medium/heavy-max): speeds
  4.4/6.2/8.4 m/s, panel damage 0.28/0.55/1.25, detach at cumulative
  >= 1.0. Fresh max-charge throw detaches; lighter throws dent/bend
  and stop the body inside.
- Overhead press grapple: exact Gorilla Press Slam 2 pair, motion
  50880, attacker 425D2887F815C381 / defender F8CD1490EC5FE1B2,
  J_Opponent placement. Hold G / APEX LIFT to lift and charge, release
  to throw toward the nearest cage side; hold too long and the source
  slam plays. F / MOD Irish-whips into the cage. C toggles cage,
  --cage / --demo-from=cage start in it.
- Ballistic flight with tumble and source sell/down pose (ragdoll-lite:
  root physics + source pose, not full joint ragdoll). HP/momentum
  applied. Rematch resets panels.

## Proof
- cage_physics self_test: 7/7 pass (light dent, medium bend weakened,
  heavy detach weakened, fresh max detach, ejection through hole,
  panel rests, light body stopped inside).
- Route-check telemetry: cage_press -> cage_fly -> cage_down, release
  level 3, impact detach panel 10 damage 1.192, landed ejected at
  x=6.83 (cage half 4.074), HP 100 -> 70. cage_gate.py: PASS 19/19.
- Segment render eye-checked: real chain-link cage, defender held
  overhead horizontal, charge HUD, rainbow crowd, sticks/buttons/HUD
  present. Full segment render timed out under shared load twice;
  partial proof video shows press/charge; impact/ejection proven by
  telemetry gate, full-length video still owed.

## Honest limits
- Ragdoll-lite, not full joint ragdoll.
- AI does not use cage press/whip yet.
- No cage smash audio wired yet.
- Ejected defender getup/re-entry is basic.
- Cage off by default; C / --cage / cage segment enables it.
- Owner play-test verdict owed; movement not called fixed.

Signed: Muse Fringe
