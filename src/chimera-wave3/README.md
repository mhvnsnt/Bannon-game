# Bannon-game Wave 3: chair / cage / pin rigs + tuning (Dec 26) — Muse Fringe

Original code + his own material only. No commercial retail assets, code,
animations, textures, meshes or audio downloaded/copied/added. Behaviour
exact, look his: his rig joints, his chair weapon item, his cage panels,
his pin count.

## Wired into the real game
Module `src/modules/BANNON_CHIMERA_WAVE3.js`, last in `src/modules/manifest.json`,
spliced after BANNON_CHIMERA_WAVE2 into `BANNON_v150.html` and `index.html`.
It wraps `Fighter.updateZone` (per-frame match loop: chair swing/flight/pose,
cage climb, tuning, AI chair/cage, HUD), `Fighter.posePinCover` (rig-targeted
cover pose after base + Wave 2 settle) and `window.startPin` (pin rig +
leverage-locked `__pinMods.kick`, so the count reads the rig number, not
Wave 2's pose-offset number). Keys: **C** chair context (pickup / swing /
stand / pull climber down / cage-top dive), **Shift+C** chair block,
**X** throw chair, **V** set up chair / sit / Con-Chair-To setup / climb
cage / door escape / hole pass. HUD prompt names the live action.

## Chair system
Pickup/carry (both hands locked on frame-rail grip points, carry pose),
swing (windup 0–0.22 s, contact window 0.22–0.42 s, recover to 0.75 s;
620 dmg, 496 downed), block (chair face plane, damage cut to 112, chair
integrity pays), throw (arc flight, 380 dmg on contact, lands pickupable),
set-up (open chair standing), sit (seat-pan contact pose, stamina regen),
Con-Chair-To (downed head on set-up chair + second-chair swing, 1450 dmg).
Integrity 120 (matches BANNON_WEAPONS STEEL_CHAIR), dents per hit, broken
chair drops as a wreck. Two chairs seeded at the ringside spawns so
Con-Chair-To is always buildable; holding the existing STEEL_CHAIR weapon
item counts as holding a chair. AI: fetch when opponent down/outside,
swing in range, block incoming swings, set up + Con-Chair-To when ahead.

## Cage completion
On top of BANNON_CAGE panels (matchType CAGE, door +Z): climb
(grab → climb at 0.55 m/s → top at 2.75 m → descend inside/outside),
door (locked; opens after opponent down 4 s near it or referee unlock;
crawl-out escape), escape win condition (both feet on floor outside →
`declareWinner`), panel dent/bent/hole (integrity 100, dented ≤70,
bent ≤40, hole at 0; in-place visual push + translucent hole panel),
hole re-entry/exit, top-of-cage dive (travel contact tiers, both men
down, missed dive crash), cage grapples (face grind 260, cage slam 520,
door slam 640 + slams door shut, climb pull-down 220 + 260/m). Body
velocity into a wall dents the panel. AI climbs when opponent is down,
pulls climbers down, opens/uses the door, cage-grapples at the wall.

## Pin rigs (replaces Wave 2 pose-offset)
10 distinct rig-targeted IK-style covers — lateral press, jackknife,
bridge, victory roll, turn & cover, feet-on-ropes (illegal, feet at rope
height 0.92 m), one-foot cocky (foot on chest), schoolboy, La Magistral,
crucifix — each a full attacker + victim joint-target set: both victim
shoulders pressed to the mat (≤0.10 m, contact ≥0.917), leg-hook hand on
the victim knee target, chest press point. Critically-damped blend,
alignment error measured per frame (settles <0.02 m, measured 0.0000).
Kick-out leverage = cover × shoulder-contact × victim hp, locked into
`__pinMods.kick` (cocky 1.518 vs feet-on-ropes 0.432 at 9% hp).
Referee count timing per cover (beat 0.825–1.65 s) with referee kneel/
slap contact target beside the shoulders; count-beat events emitted.

## Tuning pass (measured, state-gated)
Facing turn-rate clamp 7.5 rad/s (targeting smoothness), foot-slide
measure + halving correction past 0.045 m, fist-gap measurement in strike
states, hurt-reaction spring (stiffness 11/s), pin alignment root step
cap 0.03 m/frame, referee-to-shoulders contact distance (≤1.25 m clean).
Skips grappling/deliver/protected states entirely — no blanket changes.
`BANNON_CHIMERA_WAVE3.tuningReport()` returns live averages + samples.

## Protected / kept
Iron Knuckle Punch, Chokeslam, good collar-and-elbow frozen in
`PROTECTED_SEGMENTS`; grapple delivery/strike resolution never wrapped.
Broken Architect arena kept exactly, upgrade in place only.

## Gate / proof (headless, named honestly — no render in this lane)
- `node src/chimera-wave3/test/wave3.test.mjs` — 19/19 (proof/gate.log),
  including Wave 2 + Wave 3 stacked on the real entry-point shapes.
- Module `selfTest()` — 64/64 numeric checks (chair 620/112/1450,
  cage dive 900, pull-down 610, pin align max 0.0000).
- `node src/chimera-wave3/proof/headless-proof.mjs` — frame log
  (proof/headless-proof.log). Owner play-test owed for chair feel, cage
  climb/escape, pin cover look, tuning feel.

## Exact remaining (this lane's scope)
Buildable items remaining: 0. Named genuine blockers / owed outside
buildable scope: (1) owner play-test verdict (feel/look) — cannot be
self-approved; (2) chair/cage visual meshes are his existing GLBs
(demand-loaded, 25.7 MB chair) — logical chair works before load, mesh
grip alignment on the real GLB needs the in-engine eye-check;
(3) referee entity position fields (`BANNON_REF.state.x/z`) read
defensively — if the live ref stores position elsewhere, refereeDist
samples stay 0 and the count still runs on BANNON_REF.canCount.
