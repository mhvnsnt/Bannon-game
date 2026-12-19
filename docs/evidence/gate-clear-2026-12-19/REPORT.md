# Gate-clear round (2026-12-19, base main 77b81e4)

Patch script: tools/harness/apply_gateclear_dec19.py (anchors asserted).
Route: python3 apply + inject_animfix + revert dist + build_web + parity cp.
Build UP TO DATE 146,055 lines, parity OK, gate self-test PASS.

## Root causes fixed (the six ranked clusters + found-in-route)
1. Grab-entry elbow 0.30m/f: GRIPIK first CCD solve uncapped (~0.53m hand
   correction), clip reset wrist each frame so cap must measure from
   previous FINAL pose. Engage blend: seed CCD from prev-final, tau
   0.07->0.025 over 0.25s grip age, 9rad/s link backstop, stale-state clear.
2. Aim/grip axial roll (thigh 39-126, upperarm 46-82, forearm 88-113):
   segment-only aim, PT roll unconstrained. Axial clamp in ANIMFIX
   (bind-relative prox-frame, gate metric; caps 28/72/28) after limbGuard,
   before foot replant; GRIPIK fore-vs-arm clamp after CCD; falling incl.
   Spine cap 48deg (shoulder vs leg line; sign measured, midrope incl.).
3. Stumble root/model jump 0.236/0.251: Brick126 setTimeout teleported
   root toward attacker during hitstop + direct state assignment. Timer
   now only restores spine tightness; direction from attacker forward;
   instant send-back capped 0.045m (vx carry delivers rest).
4. Walk handcuff 11f: gate/guard definition mismatch, normal run swing.
   Gate pelvis cuff = centre/deep/elbow condition (broken-idle calibration
   still caught); guard gains pelvis centre/deep + idle single floor.
5. Climb toe -0.27 / midrope hips 0.293m/f: airLift never reached rig2k
   container (both writers), midrope missing from FALLS/SOLE_AIR/gc/
   faceOpponent exclusions (antiSink +0.27 teleport, 178deg rotation).
   airLift in both container writers + gc surface, reclimb phase seed,
   exitAerial ease-down instead of instant drop.
6. Deliver wrist 0.521 / idle-entry 0.284: J.snap teleports removed,
   aim angular cap 12rad/s vs previous final. Pin endPin state-restart
   guard. Release placement cap 0.05m. Depop rates 900/600 -> 500/450.

## Gate evidence (NO_RENDER telemetry segments, lean crowd disclosed)
- idle-walk PASS, strafe-run PASS (was handcuff 11f FAIL)
- punch PASS 0 fail/1 warn (was spine71/forearm88/upperarm72/handcuff39/
  stumble jumps/foot-slide)
- grapple PASS 0/0 (was elbow 0.30 both bodies, twist 47-99, hand-behind)
- throw-pin run1 FAIL 10: deliver/idle wrist, hand-behind, state-restart,
  falling twist — all addressed phase3-5; climb toe + midrope hips fails
  GONE in that run. Run2 route variance (pin kickout -> pinWalk/climb/
  perch long route) FAIL: midrope spine (fixed phase4), pinWalk root
  jumps, perch elbow discontinuity, AI idle hand-behind, foot-slide.
- full route run1 FAIL 12 (wrist idle, foot pinCover, falling root jump —
  addressed phase5); run2 route variance (pinFrames 0, climb/perch)
  FAIL 96 incl. climb hips 0.961, perch elbow, cleanliness idle cross.
Full-route gate is NOT empty across route variance; no full-route proof
claimed. Remaining ranked: perch/climb aim discontinuity + hips jump,
pinWalk AI root teleports, AI idle hand-behind (loco clip, state idle),
foot-slide planted definition, cleanliness idle wrist-centre.
