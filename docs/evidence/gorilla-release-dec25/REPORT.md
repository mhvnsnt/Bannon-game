# Gorilla Press animation release + simulation cage physics — Muse Fringe

Owner Dec 25 00:40 CST: the cage throw was unrealistic Hulk force;
he started to squat to finish the animation but the character was
thrown before the animation would have thrown him. Go with the
animation. Lift/hold/walk, press A for the Gorilla Press Slam
completion forward, cage collision, over ropes, over cage only
with enough force/height/max strength. Simulation game.

## Measured source frames (Gorilla Press Slam 2, motion 50880, 467f)
Attacker 425D2887F815C381, defender F8CD1490EC5FE1B2 root/hips
tracks measured from held clips-animit files:
- overhead plateau hold frame f204 (carry_t 3.4s)
- squat dip f280-295 (attacker hips), press peak f307
  (defender root lift max 249.7cm)
- throw/release f310, defender lands via clip f345
Old code released ballistically at charge time (~f252, before the
squat) at 8.4 m/s + 1.6 up, 1.25 panel damage, fresh detach.

## Fix
- Lift -> hold/walk frozen at plateau (legs layered walk mask).
- A/grapple or release RB: resume exact clip completion, slam
  forward, defender lands via clip. Signature/finisher same resume.
- Strike toss: resume exact clip; physics takes the body ONLY at
  release frame f310 (telemetry f311 at 60Hz step).
- Simulation velocity (cage_physics.gd throw_velocity_sim):
  speed = 2.6 + 2.4*(strength/100)*sqrt(atk_mass/def_mass)
  + 0.4*momentum. Bannon str90/118kg tossing Viper 102kg = 5.1 m/s
  total. Stats are engine tuning values, labelled in match.gd.
- Panel damage = impact kinetic energy 0.5*m*v_normal^2/1700J,
  cumulative. Normal toss: 0.727 bend, body stops/slides inside.
  Second toss same panel: cumulative 1.481 detach, hole, ejection
  land x=5.65 outside cage half 4.074.
- Fresh detach only near-max strength (99) + full momentum vs
  heavy defender (130kg) square-on (self-test).
- Over cage: arc must clear 2.794m at cage plane; normal press
  apex ~2.59m cannot; super-maxed strength + tall release can
  (self-test both). Over ropes branch when cage off/near ropes.
- Irish whip speed 6.2 -> 4.2 m/s, energy damage.
- Other carry positions: toss branch plays exact source completion
  (no measured environmental release frame yet, no ballistic launch).
- Bug found/fixed: defender tumble rotation.x persisted into the
  second press (pose rotated, pelvis at wall); reset on press/carry
  entry.

## Proof
- CAGE GATE PASS (release f311 both tosses, speed 5.1/5.19,
  first bend no detach, weakened detach, ejected outside,
  self-test 9/9).
- CARRY GATE PASS (7 positions, overhead contact median 0.291m).
- Video: normal speed + intentional slow motion, no burned labels.
- carry_moveset.json labels updated (release frame, simulation).

Honest limits: ragdoll-lite flight (ballistic root + source sell
pose + tumble), defender pose switches to throw_d sell in flight;
stats are engine tuning, not canon; owner play-test verdict owed,
movement not called fixed.
