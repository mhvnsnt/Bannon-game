# Deep-audit fix (2026-12-19, owner yes 06:13 CST)

Base main 105daa3 + visuals gate-sign 0709174/3c972a6 merged. Patch script:
tools/harness/apply_deepaudit_dec19.py (anchors asserted), ANIMFIX brick
injected, build UP TO DATE 145863 lines, gate self-test PASS.

## Root causes fixed
1. Idle behind-pelvis/handcuff: sign test degenerate. Engine forward
   (cos,-sin); guard+gate dotted (sin,cos)=right vector, perpendicular to
   forward, so square idle measured exactly backwards (wrists +0.09/+0.12
   forward read -0.09/-0.12) and guard was blind to true centre cuff.
   Visuals lane gate fix verified independently (Fighter.forward src:5810,
   referee FK idle wrist-pelvis median +0.138/+0.145, pair-behind 0);
   same one-line fix applied to limbGuard in ANIMFIX brick. Thresholds
   unchanged, no blanket net.
2. Ropelean neck snaps: procedural poseRopeLean fought ANIMFIX rope_lean
   clip, wrote world normal root-local (head sheared off shoulder line),
   auto-exit/re-entry cycle reset lean+fade. Now single writer (clip owns
   rig2k), axis-fixed fallback, re-entry latch, rope_lean fade 0.12->0.30
   (fade-complete head snap 0.184m/f measured).
3. Lift teleport: uncapped world tether wrapper instant-clamped receiver
   to 0.68 ring + settle-window expiry set root tight. Both now capped
   convergence (0.90 stage2 / 1.95 carry, anchor travel + convergence).
4. Candy-twist: gate metric wrong frame (prox-local q projected on world
   axis) + not bind-relative; referee idle forearm read 123>95, i.e. clean
   source body failed. Now prox-frame axis, bindRelInv sampled from
   skeleton inverse binds, thresholds source-FK calibrated (upperarm/
   thigh axial 0 in source clips -> 35, forearm pronation max 69 -> 80),
   missing bind telemetry fail-closed. Spine twist about spine axis
   (XZ projection inflated on lean). Below-floor detail names state.
5. Below-floor toes: soleGround attack was capped 0.9m/s despite comment
   (toe -0.08..-0.107 for ~7f); now instant attack, eased release.
   Receiver states grabbed/deliver get ankle-IK toe grounding (container
   lift would break grip), maxIk 0.10->0.12.
6. Volume helpers: 49/54 weighted H_* at rest (zero clip tracks, retail
   RBF pass absent). Bind-relative swing-follow driver in ATTIRE postPose
   (twist stripped, cap 25deg, rotation only; axial/scale drive would
   double-rotate / origin-scale under DQS). HELPER_RBF=false disables.

## Gate evidence (segmented, NO_RENDER telemetry, lean crowd tier disclosed)
Proof root needed full clips-animit set: lean asset set missing ANIMFIX
clips left aim layer posing arms side-swapped (clip=None) — capture-route
asset completeness, not game code. With clips resident:
- idle-walk: PASS (gate true, engaged true), handcuff/ropelean/float/
  twist/spine fails all zero.
- strafe-run: FAIL handcuff-outside-grapple 11f walk (threshold >10).
- punch: FAIL spine 71 attack, forearm twist 88, upperarm 72,
  handcuff attack 39f, VIPER stumble root/model jump 0.24-0.25m,
  foot-slide p90.
- grapple: FAIL elbow discontinuity 0.30m/f at grab entry both bodies
  (idle clip -> procedural grab pose + grip engage, tie_up fade w=0.12),
  thigh/upperarm twist 47-99 in grab/grabbed (aim/grip writer axial roll),
  hand-behind idle 1 run.
- throw-pin (earlier run): FAIL grab/deliver twist, elbow/wrist
  discontinuity, spine idle 92 post-throw, below-floor toe climb,
  hips discontinuity midrope.
Full-route gate is NOT empty; no proof video claimed from these runs.
Remaining ranked: grab-entry writer blend + grip correction cap;
aim/grip axial-roll constraint in attack/grab (source clip or writer
twist limit); stumble root-jump cap; walk handcuff 11f limbGuard
pelvis-plane alignment; climb toe grounding; midrope hips cap.
