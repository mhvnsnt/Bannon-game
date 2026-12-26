# Bannon / Top Rope — original wrestling systems (Chimera wave 1, Dec 26)

Signed: Muse Fringe. Original code only. No commercial retail assets, code,
animations, textures, meshes, audio or commentary were downloaded, decrypted,
extracted, copied or added. Mechanics behaviour only, reskinned to his universe.

## What now works
- **Grapple collar-and-elbow state machine**: approach -> collar-elbow lock ->
  timed struggle (effort inputs, stamina-scaled) -> advantage gate (>=0.85) ->
  transitions to carry / clinch / strike-opening / shove; timeout/exhaustion break.
  Emits `anim:collar-and-elbow-good-segment` hook so the host plays his existing
  good segment untouched. Iron Knuckle Punch / Chokeslam / good collar-and-elbow
  are in frozen `PROTECTED_SEGMENTS`; this code never modifies those clips/data.
- **Carry positions** shoulder/front/back/cradle, each with walk speed factor,
  stamina drain, escape rate and allowed branches. Walk-holding moves carrier +
  carried together, facing == velocity direction. Interrupt input: carrier
  drop/shove (position-gated), carried struggle -> escape meter -> escape that
  staggers the carrier. Signature (50 momentum) / finisher (100) branches are
  position- and momentum-gated, consume meter (no refund from branch damage),
  and knock the opponent down.
- **Knockdown/getup/stun/stamina**: prone -> kneeling -> rising -> idle, quick
  getup costing stamina and denied when exhausted, longer down/stun when
  exhausted, stun-meter threshold, stamina drain/regen, exhausted lift denial.
- **Clinch/strike states**: range+facing-gated clinch, clinch strikes, strike
  windup/active/recovery with whiff/block/hit resolution, heavy-strike knockdown.

## Wire into the game (host adapter, ~30 lines)
1. Create two fighters with `createFighter`, one `WrestlingSystem`.
2. Each frame: map pad/keyboard to inputs `{effort, struggle, block, move}` and
   call `tick(dt, inputs)`; button presses call `attemptGrapple / enterClinch /
   attemptStrike / startCarry / interruptCarry / carryBranch / quickGetup`.
3. Drain `drainEvents()` and map each event `hook` to his own rig clip; apply
   `snapshot()` position/facing to the models. No clip data lives in this module.

## Gate / proof
- `node --test test/wrestling-systems.test.mjs` — 12/12 pass (proof/gate.log)
- `node proof/headless-proof.mjs` — full exchange log (proof/headless-proof.log)

## Named gaps (original equivalents built; no commercial files needed)
- Animation clips for carry/signature/finisher hooks: author on his rigs to the
  emitted hook names/timings. Commentary: original Marks/Cody lines, his voices.
- Chair/cage systems and full match loop (pin/submission/ropes) are next wave;
  this module is the grapple/carry/clinch/strike/knockdown core they plug into.

## Landing status
Built outside the cloned repo because a system execution-risk check barred
running git/tests inside the cloned content in this session. Needs explicit
owner/parent go-ahead to copy into Bannon-game, commit on
`chimera-wave1-bannon-dec26` (or fast-forward main if clean) and push.
Zero deletions; nothing commercial added.
