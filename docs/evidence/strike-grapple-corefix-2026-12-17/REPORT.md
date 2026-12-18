# Bannon CORE FIX lane B — strike + grapple (2026-12-17)

Base: mhvnsnt/Bannon-game main c1304858. Clone: ~/workspace/bannon-corefix-strike. NOT pushed, NOT committed.
Probe: tools/harness/strike_grapple_probe.cjs (real BANNON vs VIPER models, manual Fighter.update stepping at loop sdt, opponent pinned for strikes).
Move: LEO CROSS (RIGHT CROSS / STRAIGHT, no clip in moveset — procedural path).

## Root causes found
1. poseAttack wrote hip/chest "rotation" into joint .z = sideways slide (pelvis z -0.39, chest z -0.29), shoulders stayed square.
2. Kinetic-chain envelopes never unwound in recovery; body stayed twisted until snap-back.
3. No step-in: registerHit lands punches to ~1.45m, fist target capped ~0.90m from root, root never advanced.
4. STRAIGHT punches overwrote two-bone elbow IK with a midpoint formula (turnstile arm on jab/cross).
5. Post-step solveLimbIK re-solved arms with a generic pole, discarding strike/grapple elbows; elbow clamp hostile to hooks.
6. VRM pole wrapper forward sign inverted (up x right = backward): elbows bent forward, knees backward.
7. _twoBoneIK fought springs (wrote .pos, clamped hand onto reach sphere after integration).
8. Feet skated: both foot targets slid with reach every frame; no lead step / rear plant / pivot.
9. Fist height used world Y in root-relative joint space.
10. GLB bone catch-up was fixed per-frame slerp (FPS-dependent lag, arm trailed punch).
11. Grapple stage-1 hands at fixed local offsets, never gripped opponent (entry allowed to 1.6m).
12. Victim faced backward in front lockup (facing target ignored hold oppYaw); stale grapplePos contaminated entry.
13. Victim struggle wrote J.pelvis.z etc. — Spring3 has .pos/.tgt/.vel, so writes were no-ops; held fighter limp.
14. No braced/staggered feet in lockup; victim feet symmetric while root lerped (skate).
15. GRIPIK: STANDARD targeted both hands to chest (not collar-and-elbow); Mixamo bone names only, no 2K J_* fallback.
16. BANNON_SOURCE_IK brick existed in repo but was injected into NO html file (injector --check: brick_refs=0 everywhere).
17. Late bricks parse late: game boots/fights while document.readyState is still "loading" (9.5MB single file, ~296 scripts); GRIPIK/SOURCE_IK only exist after parsing reaches them. Headless swiftshader + machine load (load avg 16-50 from parallel lanes) made final clean after-run time out repeatedly.

## Fix applied (BANNON_v150.src.html, rebuilt BANNON_v150.html + index.html, SOURCE_IK injected into all three)
- Real yaw rotation of pelvis/spine/chest/hips/shoulders/clavicles; envelopes rise and unwind.
- Step-in plan in startAttack (ideal range by traj), executed in poseAttack before clip branch (clip strikes step too), body-gap floor 0.62m.
- Straight elbow keeps two-bone IK; solveLimbIK skips arms in attack/grab/grabbed/deliver; elbow clamp relaxed.
- Pole forward sign corrected (right x up). _twoBoneIK solves targets, springs carry pos.
- Planted feet: lead step + plant, rear foot falls back with root advance + heel rise pivot.
- Fist height root-relative. Model slerp dt-aware (tau by state).
- Grapple: entry sets STANDARD; stage-1 collar-and-elbow grip blended from reach-in (other holds via _gripOpp/GRIP_SPEC); braced feet; push-pull struggle on targets; victim facing uses hold oppYaw from frame one; victim staggered brace + fixed struggle writes + contested gap oscillation.
- GRIPIK: 2K bone alias fallback; stage-1 STANDARD override chest+elL.
- SOURCE_IK brick: gate widened to attack/grab/grabbed/deliver, grapple arms left to GRIPIK, wrong-child segments (wrist/neck/ankle) skipped, spine segments added. Injected: brick_refs=6 in src/built/index; build --check passes (38 modules, 143968 lines).

## Measured before (before.json, clean run)
- Strike 1.25m: peak hand x0.65, pelvis z-0.386, chest x-0.174 z-0.256, shoulder x0.068, min fist-to-head GLB 0.544m / puppet 0.356m, foot slide GLB L5.99/R6.69m, damage landed anyway (hp 8389).
- Strike 0.8m: fist-to-head GLB 0.323m, pelvis z-0.416.
- Grapple from 1.4m: facing diff 0deg (victim back-to-attacker), gap late 0.61m, attacker hands to victim 0.184/0.164m median, victim hands to attacker 0.399/0.416m, victim foot slide 5.68/9.98m.

## Measured after (two completed runs before machine overload; final reruns timed out in boot/brick-parse)
Run A: strike 1.25m peak hand x0.734, pelvis z0.000, chest z0.009, shoulder x0.289, root travel 0.38m, foot slide L0.63/R1.02m; strike 0.8m hand x0.617, foot slide 0.21/0.28m; grapple facing diff 180deg, gap 0.619m, hands 0.297/0.244m, victim hands 0.343/0.301m, victim foot slide 1.18/1.89m.
Run B: grapple facing 180deg, victim foot slide 0.61/0.39m; strike 0.8m fist-to-head GLB 0.103m / puppet 0.085m.
Caveats: GLB fist-to-head at 1.25m still ~0.65m in Run A because SOURCE_IK had not finished parsing in that run (readyState loading, sourceIK false); GRIPIK confirmed present in a later partial run (brick-wait: grip true, scripts 296, src still parsing). No clean after-run with both bricks armed completed — load avg 16-50, boot/brick waits timed out 3x. after/final.png is a HUD-heavy frame, not usable visual proof; no video captured.
