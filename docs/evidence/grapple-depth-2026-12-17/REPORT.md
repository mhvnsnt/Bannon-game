# Grapple depth + resetting self-audit — 2026-12-17

## What was wrong (ours to name)
- Corefix2 grapple segment never engaged: depth offset 0.85m, VIPER down, captions claimed lockup/lift/throw anyway.
- Attacker kept stale facing; victim dragged sideways onto his front line.
- Resetting/flopping: Spring3 velocity derivative sign/magnitude wrong (|vel| ~30m/s on 1m step, cap reversed it, A-B-A oscillation); STATECLIP could switch clips mid-state when preferred loaded, hard-cut blend in/out, double-stamp; clip convention cached before table loaded; solveFootIK gait swung a foot through lockup (1.55m teleport measured); depth turn+park coupled into an orbit that swapped sides and broke the hold.

## Fixes (game code, BANNON_v150.src.html, rebuilt + parity)
- Depth-aligned entry: attacker turns/steps to opponent depth in entry window only; victim park slowed; stale lift spring cleared.
- Spring3 exact critically-damped derivative.
- STATECLIP stable pick per fighter/category, 0.18s blend ramp, single stamp per instant; clip fade-out decay; convention not cached pre-table.
- solveFootIK stands down in grab/grabbed/deliver; DE-POP grapple cap 300deg/s, deliver 600deg/s.

## Self-audit gate (mandatory before video, in harness)
Per frame: GLB bone + procedural joint discontinuity, A-B-A reset, clip phase restart, blend jumps, root/model jump, foot slide, facing snap. Video encodes only on PASS.
Final: PASS. BANNON boneJumpFrames 6 max 0.758, boneReset 0, phase 0, blend 0, rootJumpMax 0.143, facingSnapMax 0.101. VIPER boneJumpFrames 8 max 0.945, boneReset 0, phase 0, blend 0, rootJumpMax 0.185, facingSnapMax 0.101.
Before fixes: BANNON jointJumpFrames 9 max 1.553, VIPER 35 max 1.231, facingSnap 1.17.

## Proof
135 frames, 30fps fixed-step, 4.5s, 960x540. Entry dist 1.36 dz 0.80 -> lockup end dist 0.603 dz 0.343. Lift pelvisY max 1.797. HP VIPER 9000->8648. Arena BUC_2K ready (caption row preset NWC_2K), HUD on, captions from live state only.
Frame-diff mean 6.86 max 27.67 (f00108, throw impact).
Realtime SwiftShader 0.78 render FPS, game-speed ratio 0.094 — GPU-less VM, not a phone verdict.
Video: proof-grapple/bannon-grapple-depth-proof.mp4 (workspace copy ~/workspace/bannon/).

## Honest gaps
- Lockup still hunched/clipping at close range; hand-to-chest median 0.537m (grip reads, not flush).
- Referee in frame left; crowd pale; yellow turnbuckle pads oversized.
- Both men down after standard delivery; pinCover begins at end.
- Foot slide still measured (BANNON max 6.0m/s planted-foot metric, 17 frames) — metric includes authored stance shifts; not zero.
- Bone jump frames remain at entry reach-in, lift hand reposition, throw delivery (motion, no A-B-A reset).
- Staging disclosed in harness: depth-offset start, opponent held (isPlayer/aiTimer/stamina pinned), referee pinned far corner (still visible), arena preset pinned phone LOD, manual bell.

## Next, ranked
1. Lockup posture/contact flushness (chest anchor + grip gap) with bone-contact audit.
2. Delivery follow-through so attacker stays up on standard slam.
3. Referee out of broadcast frame / crowd + turnbuckle art.
4. Realtime perf on device (SwiftShader numbers are not a verdict).
