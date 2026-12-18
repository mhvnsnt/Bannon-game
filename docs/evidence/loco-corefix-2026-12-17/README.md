# Locomotion core fix 2026-12-17 (ANIMFIX v1.7.0)

Base: mhvnsnt/Bannon-game c1304858, cloned full to ~/workspace/bannon-corefix-loco2. No push.

## Diagnosis confirmed in code
- idle clip A55F81B6E80E4928 = role-map `tie_up`; walk clip CBEF2D6D73B16E4E = role-map `stumble`.
- OWN excluded `run`; jogMin 2.1/runMin 3.6 vs game speeds walk 1.35 / run 2.43 m/s (move2D), so run clip unreachable.
- Rate clamp 0.55..1.6 + wrong native speeds = skating.
- Order was footIK -> antiSink -> DE-POP: depop rotated planted feet off their locks.
- ANIMFIX clock was real dt; engine moves fighters on sdt = frameDt * SIM_PACE (0.88): clips ~14% fast, substeps dt=0.
- Travel-facing at all speeds (no opponent-facing strafe/backpedal except reversed backpedal).
- Non-rig2k bodies: reactions only, no locomotion clip.

## Fix (tools/retarget/bricks/BANNON_ANIMFIX.js, injected into BANNON_v150.html/.src.html + index.html)
FK-measured on sting_havoc89 skeleton, clips from role-map 13-clip locomotion pool + standing_other:
- idle 24DB13C4454FC334 (standing_other, travel 0.05 m, seam 0.001)
- walk 9DCFBEA9605B0438 frames 97-157 loop window, native 1.49 m/s, seam 0.056
- jog 5650ECD59002AE53 full loop, native 2.84 m/s, seam 0.001
- run 5650EBD59002ACA0 full loop, native 4.37 m/s, seam 0.000
- strafe AB0BA9D782E66425 frames 116-148, native 1.04 m/s, travel +62 deg from facing
- OWN += run/running; thresholds jogMin 1.95, runMin 3.4
- rate = groundSpeed/nativeSpeed (distance matching), safety clamp 0.35..1.45
- phase carried normalized inside loop windows across walk/jog/run/strafe
- opponent-facing walk/strafe/backpedal (measured faceOff per clip), travel-facing jog/run
- one sim dt (window.__lastDt * SIM_PACE) for clip advance, ground speed, DE-POP, foot IK
- order: step -> groundLock -> DE-POP -> antiSink -> foot IK LAST
- non-rig2k: idle/walk/jog/run/strafe through the 2K proxy (mixReact), in-place pelvis, same rates/windows

## Evidence
- fk_sim.py / fk-sim.jsonl: offline FK simulation at game speeds. Pre-lock planted-foot slide
  median: v1.7 walk 0.637 m/s vs v1.6.1 stumble-walk 1.393 m/s; step freq walk 2.0/s, run(jog) 1.83/s,
  dash(run) 4.0/s. With foot lock (IK last) planted slide 0, lock coverage 100% of planted frames.
- loco-harness.cjs + analyze.cjs: headless scripted idle/walk/strafe/backpedal/run with foot-slide,
  step-frequency, facing measurement and video. NOT completed: machine load 30-56 from parallel lanes;
  arena reached ready and both rig2k bodies bound once (run-sting.log history, BOUND at 845.9s in the
  first STING run) but phases/video did not complete; later runs NOT BOUND / ARENA NOT READY.
  Rerun: `P1=STING P2=LOCOMOTIVE TAG=sting node docs/evidence/loco-corefix-2026-12-17/loco-harness.cjs`
  then `node docs/evidence/loco-corefix-2026-12-17/analyze.cjs sting`.
  Non-2K check: `P1=BANNON P2=TITAN TAG=main node .../loco-harness.cjs`.
