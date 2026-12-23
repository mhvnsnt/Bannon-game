# BANNON lane5 proof — 2026-12-22

Base: main 15cb249 (sparse proof checkout, exact-file asset fetch).
Engine: Godot 4.6.stable headless, fixed-fps 60, 960x540.
Owner approval: "Yes, process Bannon-game fully" 2026-12-22 18:35 CST.

## Gates (honest)
- MATCH GATE: PASS — 6290 frames, full route entrance0..rematch/bell,
  stretch [0.9771,1.0017], jump 0.601m, rot 50.2d, toeY -0.0243,
  sepMin 0.5215, cuffRuns [0,0], throwHipsMax 1.8268.
- CONTROLS GATE: PASS — 9 cluster buttons, stick_max_mag 1.0,
  stick_move_frames 471, stick_run_frames 31, accepted
  combo/finisher/grapple/pin/strike/throw.
- ORBIT GATE (match telemetry): PASS — fps 60, yawRateMax [240,240]deg/s,
  camSwing 3.39deg, blendChordDevMax 0.019m.
- ORBIT GATE (route telemetry): PASS — 973 frames, camSwing 5.0deg.
- ROUTE GATE: FAIL — 973 frames, discontinuity only:
  joint jump 1.007 m/frame BANNON J_Wrist_L f221 > 0.67;
  joint rotation 145.7 deg/frame BANNON J_Wrist_R f69 > 80.
  All else clean: stretch [0.9794,1.0015], cuff [0,0], arena_flat 0,
  crowd 64, referee in-frame 1.0. Wrist-snap fix owed in proof route
  (match route already passes).

## Proof render
- Full match movie render started; CPU render ~9s match per ~2min,
  stopped after entrance segment (partial AVI not landed, 81MB).
- tile-entrance.jpg eye-checked: Bannon entrance walk, rainbow crowd,
  referee in ring, left stick + right labeled cluster, HUD bars,
  textured arena/ring. Defects named: crowd solid/pastel tint,
  dark shell backdrop, nameplate overlap top-center.
- Telemetry (44MB match / 6.8MB route) not landed; gate txt/json landed.

Deletions: none.
— Muse Cape (lane5)
