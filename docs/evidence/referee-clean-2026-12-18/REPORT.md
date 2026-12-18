# Referee-clean core fix — 2026-12-18

Base: Bannon-game main 8e6ef9d. Owner direction 07:16-07:17 CST: fighters
as clean as the referee/source model; replace glitching homebrew
retarget/IK/pose-writer layers with the WWE 2K26 file/code setup;
source-exact animation first, physics variants on top; agents audit and
name defects themselves.

## Root cause (measured)
Referee = real 2K26 body (175 joints, 86 helper/twist bones, feet y=0).
BANNON/VIPER defaults were 58-joint Mixamo skeletons, 0 helpers, centred
bind, crossed L/R — no 2K clip can drive them, so every pose came from
procedural aim retarget: upright hips->head median 0.290/0.379 m (crushed),
arms crossed in idle 58/118 frames (cleanliness gate), full-route
self-audit 484 fail events / 81 grouped (this lane reproduction; prior
report 433/69), grapple never engaged.

## Fix
- Same BANNON/VIPER mesh/textures/proportions re-skinned onto the referee's
  exact 175-joint hierarchy (tools/model_diag/reskin_to_2k26.py): 52 mapped
  bones at source positions, 123 derived helpers, weights split onto
  twist/delt/bicep/knee/pec/lat/trap helpers, L/R by position. ~1.1 MB each.
  New CHAR_MODEL_DEFAULTS; Mixamo bodies kept as Legacy attires. BANNON alt
  attires that pointed at GLBs absent from the repo tree now name real files.
- Permanent model-cleanliness gate (tools/harness/model_cleanliness_gate.cjs):
  GLB audit (joints/helpers/weights/normals/bind) + telemetry audit
  (crush/cross/joint limits/stretch). New bodies PASS; old bodies FAIL;
  route17 telemetry PASS (spine 0.462/0.466, crush 0, cross 6/2) vs
  baseline FAIL (0.290/0.379, crush 23, cross 58/118).
- Single-writer placement/yaw for 2K bodies (was pelvis-vs-placement
  teleports to 2.85 m/frame; facing snaps 73 deg/frame). ANIMFIX publishes
  loco/getup yaw targets; container turns at 7 rad/s.
- ANIMFIX: clip-authority stamp (aim stands down), base-pose crossfades
  (substep slerp convergence snapped getup hips 0.84 m), olds queue (prev
  clip drops), prev promotion on re-want, react clips no longer blocked by
  K26 stamp, react/getup preload, action fade 0.12, DEPOP caps extended
  (600 deg/s hard states, toe chains, hips translation cap), sole+carry
  container height, studio clipBones stands down when ANIMFIX owns body.
- Engine: step-capped grapple park/lift settle (0.47 m teleport), animated
  pin drag + step-capped pin cover settle, capped/eased ground-contact
  snap (kick yanked container -0.52 m), aim stand-down in getup/down/falling,
  carry-height decay instead of snap.
- Harness route truthful: ArrowDown strafe-back (s was block), wait for
  opponent standing sustained, back away from downed opponent (auto-pin),
  closed-loop grapple approach, state-driven lockup/lift/throw, engagement
  asserted. Gate: marker joints excluded, signed loco rate/backpedal wrap,
  planted-slide standing states only, hp-drop hit re-entry legal.

## Numbers
- Self-audit route: 484 events/81 grouped (baseline, grapple never engaged)
  -> proof render run 414 frames, 2 fail events (both toe below-floor dips
  -0.047/-0.070 m), engagement lockup+lift44f+throw-down72f. Best telemetry
  run also 2 events. NOT yet gate PASS: toe dips remain, and some runs still
  show getup-entry hips snap / action prev phase jump / pinnedDown neck pop
  (variance by recover length). Foot-slide median 0 p90 0, facing max
  13.4 deg/frame, no crush, no model/root jumps in proof run.
- Facing fix found by eye-check: 2K bind faces +Z, engine facing 0 = +X;
  rig2k yawOffset +90deg (fighters faced camera/away before).
- Engagement every recent run: lockup + lift 44f + throw down 59-79f.
- Physics variance already in engine: stamina slows hoist/deliver
  (speedF formulas), grapple position/aim per entry. Two-delivery
  landing-difference measurement still owed; not claimed.

## Defects named by eye-check (proof frames)
- VIPER presents his back 3/4 to camera in idle/strafe (facing correct
  toward opponent, camera side); strafe loco lean reads bent-over.
- Crowd/arena dressing pale blocks at ring posts; arena tint step remains.
- Realtime FPS unproven (fixed-step capture only).
