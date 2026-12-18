# Bannon CORE FIX integrated — locomotion + strike/grapple + fixed-step/capture (2026-12-17)

Base: mhvnsnt/Bannon-game main c1304858. Three uncommitted lanes integrated into
one tree; strike and perf patches applied cleanly onto the locomotion tree with
no overlapping hunks. `node scripts/build_web.cjs --check` passes
(38 modules, 144544 lines); BANNON_v150.html and index.html byte-identical;
the same change set is present in BANNON_v150.src.html (source form, modules
inlined by the build). ANIMFIX v1.7.0 and BANNON_SOURCE_IK bricks verified
injected in src/built/index; loop unit test passes.

## Lane A — locomotion (ANIMFIX v1.7.0)
Root causes: idle clip was role-map `tie_up`, walk clip was `stumble`; OWN
excluded `run`; jog/run thresholds above game speeds made the run clip
unreachable; rate clamp + wrong native speeds = skating; foot IK ran before
DE-POP, which rotated planted feet off their locks; ANIMFIX clock was real dt
while the engine moves fighters on sdt = dt x SIM_PACE; travel-facing at all
speeds; non-rig2k bodies had no locomotion clip.
Fix: real clips idle 24DB13C4, walk 9DCFBEA9 (frames 97-157, native 1.49 m/s),
jog 5650ECD5 (2.84 m/s), run 5650EBD5 (4.37 m/s), strafe AB0BA9D7;
distance matching (rate = groundSpeed/nativeSpeed); phase carried across
clips; opponent-facing walk/strafe/backpedal; one sim dt; order
step -> groundLock -> DE-POP -> antiSink -> foot IK last; non-rig2k locomotion
through the 2K proxy. Offline FK: planted-foot slide median pre-lock
0.637 m/s (walk) vs 1.393 m/s for the old stumble-walk; with foot lock,
slide 0 and lock coverage 100% of planted frames.
Detail: docs/evidence/loco-corefix-2026-12-17/README.md

## Lane B — strike + grapple
Root causes (17, measured): poseAttack wrote hip/chest rotation into joint .z
(sideways slide, square shoulders); envelopes never unwound; no step-in so
fists could not reach at registerHit range; straight punches overwrote
two-bone elbow IK; post-step solveLimbIK discarded strike/grapple elbows;
VRM pole forward sign inverted; _twoBoneIK fought springs; feet skated;
fist height in wrong space; GLB bone catch-up FPS-dependent; grapple hands
never gripped; victim faced backward in front lockup; victim struggle writes
were no-ops; no braced feet; GRIPIK targeted chest/chest, Mixamo names only;
BANNON_SOURCE_IK brick injected into no html file; late bricks parse late.
Fix: real yaw rotation + unwind, step-in plan, elbow IK preserved, pole sign
corrected, planted feet with lead step/rear pivot, collar-and-elbow stage-1
grip, braced/staggered feet, victim facing from hold, GRIPIK 2K aliases +
collar-elbow override, SOURCE_IK injected (brick_refs=8 in src/built/index).
Measured before/after in docs/evidence/strike-grapple-corefix-2026-12-17/REPORT.md
(e.g. pelvis z -0.386 -> 0.000, shoulder travel 0.068 -> 0.289, grapple facing
diff 0deg -> 180deg, victim foot slide 5.68/9.98m -> 0.61/0.39m best run).

## Lane C — fixed timestep + capture
Root causes: shipped loop capped game time per rendered frame, so at capture
machine FPS the match ran at ~1/7 real speed (the laggy/slow proof videos);
render cost with tier applied before arena attach; per-frame waste (identity
composer passes, HUD DOM churn); arena-rebuild recursion freeze at match
start; camera NaN poisoning; render-rate clocks.
Fix: fixed 1/60 accumulator decoupled from render FPS with measured CPU
budget and counted dropped time; root interpolation; offline capture
(window.BANNON_CAPTURE) advancing exactly 1/30 game-second per rendered frame
on a virtual clock (timers included); tier re-apply after arena attach;
exact-pixel pass/HUD cuts; recursion guard; NaN camera guard.
Detail: docs/PERFORMANCE_FIXEDSTEP_CAPTURE_2026-12-17.md

## Integrated proof
Harness: tools/harness/corefix_proof.cjs — real BANNON vs VIPER, default 2K
arena, walk -> LEO CROSS -> collar-and-elbow grapple lockup, HUD + move
captions, fixed-step offline capture at 30fps game time (disclosed on
screen), realtime FPS measured separately. Staging disclosed in the harness
header (entrance-skip leaves fighters zone=FLOOR stacked at centre; zone
corrected, opponent AI held idle during walk/punch, closer broadcast-shot
camera framing, HUD composited from live game state because canvas readback
cannot include DOM).
Numbers (proof.json beside this report, run 2026-12-18): 147 frames at
exactly 1/30 game-second each = 4.90 s smooth 30 fps video (960x540 upscale
of 448x252 capture), phases idle/walkAway/walk/settle/punch/walk2/grapple,
BANNON vs VIPER real models, BUC_2K arena attached (phone-LOD shell pinned
in harness, disclosed; menu show-cycling OOM'd SwiftShader repeatedly under
lane contention), HUD + small lower-third captions, fixed-step disclosure on
screen. LEO CROSS landed (VIPER hp 9000 -> 8745), grapple lockup engaged
(stage 1, VIPER state grabbed). Realtime measured separately on SwiftShader
POTATO tier: 2.17 render FPS, game-speed ratio 0.28, 202 fixed steps in
12 wall-s, dropped 3.1 s counted — software rendering on a GPU-less VM, not
a phone/GPU verdict. Eye-check defects: referee stands centre-frame early,
arena floor tint settles mid-clip, VIPER idle reads bent-over, crowd reads
white/untextured at this tier. Harness staging disclosed in its header
(early startFight on a 2K preset, both controls YOU so no CPU ambush before
staging, manual ringBell after entrances with both men in ring because the
phase poll starves under the capture virtual clock, in-page key dispatch).
