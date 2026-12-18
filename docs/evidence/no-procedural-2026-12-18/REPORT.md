# No-procedural arena/ring + limb guard + meshopt 18 — 2026-12-18

Base: Bannon-game main 82fa1d0. Owner direction Dec 18 10:40–10:42:
arms folding behind back / X across chest, legs floating, IK not
targeting the animation path, resetting/jittering; ring/ring-mat
regressed to low-quality procedural Three.js parts; restore the
high-quality made parts with a permanent gate so fallback never
silently shows; audit/watch frames ourselves; smoother/faster/FPS.

## Root causes (measured)
1. Capture never had the arena and proceeded anyway: sparse clone
   lacked `assets/models/2k26/arena/` + `assets/reference/wwe2k26/glb/arena/`
   + audience; harness ARENA2 wait timed out and fell through to
   capture; gate had zero ring/arena assertions. Integrated tile
   showed flat grey mat, pale blocks, no bowl/crowd/ropes.
2. Arena attach-on-apply missing: 2K26 preset registration lands
   after the last buildArena (tail bricks + retry), nothing
   re-attached — `arena2k26_lod` state stayed `pending` forever.
3. Procedural ring built visible; hiding was async-success-only.
   Silent fallbacks: `loadRing3D` early returns (embedded
   RING_GLB_B64 never defined — dead path), RG brick
   `fallback-procedural`, ring-kit essential-missing "staying
   procedural".
4. Limb-behind/float outside grapple (781f route): BANNON float
   toe 0.087 idle (container sole lift + yBase stack; VIPER 0.002),
   wrist behind chest in walk/attack/ropelean, VIPER stumble wrist
   −0.282 frozen. Gate counted totals only, no per-state split;
   elbow threshold −0.20 counted normal guard-stance elbows
   (median −0.23, wrists forward).

## Fixes
- Procedural ring starts hidden unless explicit player choice
  (localStorage ring mode/source = procedural). Every silent
  fallback → `ringGateFail` (console.error + red banner +
  `window.__RING_GATE`, procedural hidden). Octagon embedded-missing
  gate-fails; default ring owned by 2K kit. Kit essential-missing
  gate-fails, never substitutes. Kit swap-in clears gate/banner.
- `window.__NO_PROCEDURAL_GATE()`: ring kit ready+attached,
  procedural hidden (or player-chosen), no ring/arena fail flags,
  2K arena ready+attached. Harness hard-fails (exit 3) before
  capture if it does not pass; BLOCK_HEAVY/NO_RENDER labelled
  telemetry-only, never proof. First gated run aborted exactly
  this way (arena pending + embedded-ring false gate), proving
  the gate trips instead of shipping procedural.
- Arena attach-on-apply: after 2K26 entries register, if current
  preset is a 2K26 key and arena not attached, re-run preset once
  (reentry-guarded) so attachPreset fires on real entries.
- Capture clone sparse-adds arena + ring-kit + audience assets
  (already in repo; capture route now serves real geometry,
  phone LOD shell disclosed).
- Limb guard (ANIMFIX, universal rig2k): outside grapple states
  (idle/walk/run/attack/ropelean/react), wrist >0.20m or elbow
  >0.16m behind chest plane is pulled forward to the limit plane
  with analytic two-bone IK (pole = clip's own elbow, wrist
  orientation kept, correction capped 0.18m). Grapple/grabbed/
  deliver/down/getup source poses untouched.
- Sole settle-down: standing idle/ropelean with both toes >0.045
  above mat settles bounded −0.055 eased (BANNON toe 0.087 → 0.01).
- Gate: per-state limbByState + outsideGrapple counts with fail
  thresholds (deep X >2, limb-behind >8%, float >5, joint-limit
  >8%); float = both toes >0.12 in idle/non-loco walk (ankle
  height varies by body); limb-behind = wrist <−0.25 or elbow
  <−0.28 deep fold; ropelean auto-spring re-entry exempt from
  state-restart. Adversarial self-test PASS (16 cases incl.
  planted X/behind/float).
- Meshopt 18 attire: EXT_meshopt_compression decoded
  (meshoptimizer), decimated ~1.0–1.6M verts → 60k tris /
  35–43k verts (simplifyWithAttributes, err 0.0009–0.0030),
  prealign for 4 rotated-bind bodies, reskinned to 175-joint
  2K26 rig, textures downscaled to 1024 max (224MB → 56MB
  total), cleanliness gate PASS all 18, defaults repointed,
  registry 51 re-skinned / 0 meshopt fail / 4 unskinned.
  PANTERA technical reskin per explicit task, flagged (struck
  for XXXSL presentation; tail rigid to J_Hips).

## Proof (this run)
- NO-PROCEDURAL GATE PASS: ring kit ready+attached (all 20 GLBs
  loaded), procedural hidden, arena NWC_2K ready+attached,
  currentIs2K26 true.
- Self-audit gate PASS: 781 frames, 0 fail / 1 warn, engagement
  lockup + lift 44f + throw-down 63f. Outside grapple:
  BANNON limb-behind 1/673, float 0, deep-X 2; VIPER 0/544 all.
- Video eye-checked (tile.png): real ring/ropes/mat, NWC tron,
  crowd, barricade, referee clean, fighters upright, lockup →
  lift → throw. Defects named: crowd pale/white, mat pattern
  dark/heavy, recover phase long (opponent down/stumble),
  realtime FPS SwiftShader-only (below).
- Realtime FPS: 1.62 render FPS / game-speed ratio 0.267 on
  GPU-less SwiftShader VM at POTATO tier — NOT a phone/GPU
  verdict. Fixed-step capture 30fps disclosed on screen.
  On-device measurement still owed.

## Ranked next
1. On-device realtime FPS (phone) + perf tiers with real arena.
2. Crowd pale/white dressing; mat pattern contrast.
3. Integrated proof with 2 meshopt-reskinned bodies as fighters
   (deformation under animation; source Tripo weight quality).
4. Recover-phase route length / stumble duration tuning.
