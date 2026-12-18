# Grapple flush lockup + attacker stays up + idle single-writer — 2026-12-18 (lane A)

Rebased onto 6ff9e90 (arena tint + run distance matching preserved:
`declareAmbient` sites and ANIMFIX v1.7.3 bands untouched by this lane).
Harness: `tools/harness/grapple_flush_proof.cjs` (real BANNON vs VIPER,
NWC_2K arena, HUD + state-proven captions, fixed-step 1/30 capture disclosed
on screen; staging disclosed in the harness header). Video:
`proof/bannon-grapple-flush-proof-dec18.mp4` (171 frames, 960x540, 30fps,
5.7 game-seconds). Raw: `proof.json`, `tile.jpg` (idle/lockup/lift/throw/after).

## Measured (full-render run; NO_RENDER run in brackets)

- Lockup flush, settled second half of 31 lockup frames, median hand-bone to
  opponent chest-bone: attacker collar hand **21.5 cm** [21.4], held man's
  collar hand **22.0 cm** [21.6]. Gate bar 26 cm (chest surface sits ~12 cm
  out from the Spine2 centre the distance is measured to). Before this lane
  the collar hand grasped air ~54 cm off the chest.
- Attacker stays up after standard slam delivery: down/falling frames **0**,
  min pelvis Y **0.856 m** [0.858], end state idle standing over VIPER down.
- Idle pose-writer isolation: idle clip phase advance mean **0.0333 s/frame**,
  max 0.0334 (expected 1/30 = 0.0333) for both fighters — exactly one writer
  advancing at sim rate.
- Harness self-audit gate: **PASS** both runs (bone resets 0/0 render,
  1/0 NO_RENDER; phase restarts 0; blend jumps 0; root jump max 0.036 m).
- Build `--check` GREEN, parity OK (dist/index/public identical),
  permanent gate self-test PASS.

## Root causes fixed

1. Lockup geometry: root gap 0.64→0.52 m, lockupGap clamp 0.36–0.42 m,
   held man leans into the tie-up instead of away, collar hands target the
   chest surface (12 cm out from centre), mutual collar-and-elbow both ways,
   CCD steps 1.0→0.35 rad with 24 iterations.
2. GRIPIK script block never parsed: a `//` comment swallowed its closing
   `} ];`, so the grip solver silently never armed (SyntaxError in page
   errors, grip stats null). Fixed; page errors now empty.
3. GRIPIK is last writer on grapple hands: SOURCE_IK's spine solve ran after
   it and carried the solved hand off the chest (59→13 cm decay over ~15
   frames). SOURCE_IK now re-solves the grip on the final spine.
4. Grip reroute flips through the hoist snapped the hand 37–50 cm/frame:
   grip-bone hysteresis plus a 7 cm/solve target-travel cap (re-grip glide).
5. Attacker floored himself: release steer read `craneLift` at release
   (driven to -1/+1 by the swing) instead of the player's input at the
   deliver call, so every slam was a full sit-out and every toss a bridge.
   Steer is now captured at `grappleDeliver`; toss/slam/choke/drop are
   standing deliveries, suplex bridge still takes the attacker down,
   sit-out only for powerbomb/spinebuster or explicit hard forward steer.
6. Idle discontinuity: `_clipDriving` expired on a 120 ms wall-clock window;
   under load/GC poseGuard procedural overwrote the idle clip pose for one
   frame (head/hand A-B-A resets). Stateclip-owned idle is now owner-based,
   not wall-clock; stance drop and DIRECTOR bounce stand down for the clip
   owner; STATECLIP stamps once per sim step (frame key, not wall instants)
   and never stamps over a 2K-rig (ANIMFIX-owned) idle.
7. Hold/down safety timers were wall-clock; a stage-1 lockup broke itself
   after 6 real seconds under any frame-rate dip. Sim-time now.
8. AI escape roll was per-call 3.5% at 60 Hz (attempt every ~0.5 s, half of
   lockups broke inside a second). dt-scaled.

## Permanent self-audit gate (selfaudit_proof, NO_RENDER + BLOCK_HEAVY)

Idle phase: **zero fail events** (previous lane: discontinuity from idle
frame 1 — fixed, item 6 above). The full 575-frame route still FAILS
(433 events, 69 grouped) starting in walk (frame 45, J_Neck discontinuity),
through punch/model-jump/below-floor; grapple phase never engages on that
route (VIPER down 234 frames from the punch phase). Those are pre-existing
and outside this lane's idle/grapple scope — not claimed PASS. Next lane:
walk neck discontinuity + selfaudit staging so grapple actually engages.

Realtime FPS measured separately in proof.json (SwiftShader software
rendering on a GPU-less VM; not a phone/GPU verdict).
