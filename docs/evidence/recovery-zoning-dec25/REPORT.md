# Knockdown / getup / stun / stamina / limb damage / ring zoning — Dec 25

Signed: Muse Fringe

Owner: opponent was getting up and floating back into the ring
automatically. Pull WWE 2K26 knockdowns, getups, stuns, stun
meter/buildup + option off, stamina + option off, damage meter,
hurt-location reactions, getup timing, apron/ring zoning and
animations, wire it all. No slow-motion videos unless asked.

## What was wrong

- `cage_down` waited a fixed 2.6 s, then `getup` clamped the
  down pelvis inside the ropes and `_enter_free_faceoff`
  clamped both fighters to the ring centre bound: an ejected
  opponent rose outside and glided/floated back in.
- Carry demo teleported both fighters to start spots between
  positions; cage demo teleported for the second press.
- Stamina was a derived fraction, no meter, no winded state;
  no stun meter, no limb damage, no getup meter.

## Wired (recovery_physics.gd + match.gd)

- **Knockdown/getup timing:** down duration from move severity
  + stun + stamina + HP + worst limb + M-Endorphin branch
  selector, 2.0–9.5 s. Getup meter HUD fills over it; player
  mashes strike/grapple to fill faster; RB Instant Recovery
  spends 15 momentum once meter ≥35% (2K quick getup). Exact
  getup clip motion 70 in place where he landed, rate from
  stamina/worst limb. Pin only in-ring.
- **Stun:** meter fills per attack (head moves most), decays
  after 2 s without a hit; full = standing stunned state,
  cannot move or reverse, duration from overflow/stamina/head
  damage. Reversal attempts while stunned are blocked and
  logged. Option: `--no-stun`, F1 in play, HUD shows STUN ON/OFF.
- **Stamina:** meter drains on offence/run/reversals/carry,
  regens resting/down (red torso halves regen); empty = winded
  (purple bar), cannot reverse/run/carry until >35. Option:
  `--no-stamina`, F2 in play, HUD shows STAMINA ON/OFF.
- **Damage/limb:** HP bar plus head/torso/arms/legs damage per
  move target, yellow ≥15 / orange ≥40 / red ≥70 HUD letters.
  Reactions: red head stuns 1.5× faster, red legs slow travel
  and zoning, red torso slows stamina regen, worst limb slows
  getup. Hurt part logged on every knockdown; getup HUD names
  the hurt part and zone.
- **Zoning:** ring / apron / ringside / outside_cage zones with
  zone bounds in locomotion (ropes stop, apron strip, ringside
  outside ring footprint at floor height). Crossing only via
  `zone_move` waypoints: step through ropes (slow, step clip),
  climb apron/down (height proportional to horizontal progress,
  feet climb), walk ringside. Cage re-entry: walk to hole →
  through broken panel → ringside → climb apron → through
  ropes → ring. RB/E context: pin / instant recovery / exit to
  apron / enter ring / climb apron (2K RB+direction way).
- Demo routes no longer teleport: second cage press walks into
  range aligned on the weakened panel; carry queue continues
  after getup + walk back into range.

Numeric tuning is ours, labelled; no retail values held. Rules
follow public WWE 2K26: stun fills from attacks and blocks
reversals, stamina gates reversals/winded, limb damage
yellow→orange→red, RB enter/exit/apron.

## Proof

- Cage route telemetry: first toss bend panel 10, down ringside
  4.96 s, getup in place, zone_move climb_apron/ropes, walk to
  second press, detach panel 10, ejected land (5.79,-1.067,
  -0.84), down outside_cage 5.48 s, getup outside in place,
  zone_move walk/hole/walk/climb_apron/ropes, free in ring.
- Gates: `cage_gate.py` PASS, `recovery_gate.py` PASS
  (self-test, options, knockdowns, hurt part, outside getup,
  hole/apron/ropes path, no float/teleport pelvis speed).
- Normal-speed segment video (no slow motion):
  `recovery-segment.mp4` in the Dec 25 out folder, tile
  eye-checked: down outside cage with GET UP meter, rise
  outside, walk through hole, climb apron, step through ropes.

## Honest limits

- Stunned sell is exact idle slowed + root sway; no dedicated
  stun clip baked yet. Down sell clips remain the exact source
  end poses; limb clutch animations not baked.
- Full-length cage movie render timed out under shared load
  (partial AVI only); segment proof + telemetry gates stand.
  Full match render still owed.
- Owner play-test verdict owed; movement not called fixed.
