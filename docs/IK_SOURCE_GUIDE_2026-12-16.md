# IK source guide — why bodies were not doing IK like the source, and the fix (2026-12-16)

Owner verdict on the deform video (Dec 16 21:44 CST): visual models/body/skeleton/
bones not doing IK like the source; why not fully source? Diagnosed side-by-side
from the actual files, fixed with a source-skeleton guide + two-bone IK, measured
per bone group on Death Valley Driver 2 (motion 50900) and Chokeslam 6 (50585),
both performers. Proof video: `proof/bannon-ik-source-guide-dvd2.mp4` (guide
skeleton overlaid on the mesh, before left / after right). Numbers:
`docs/evidence/ik-2026-12-16/measure.json`, reproducible with
`python3 tools/ik/source_guide_ik.py --measure`.

## Diagnosis, ranked (all measured from files, file-given names only)

1. **The source clip carries no IK targets; retail IK is a runtime layer we
   never built.** `433DBA69CA414EE2` / `E33DCE634B674131` (DVD2) carry 73 hash
   tracks: body joints are rotation-only (`t` = 0 on every frame except
   `J_Root`, `J_Hips`, `J_Opponent`, `J_anim_origin`, `vector`), and
   `J_FootIK_L` / `J_FootIK_R` are identity zero tracks. Playing the clip
   "fully source" therefore means FK **plus** a runtime IK/contact layer.
   We only ever played the FK half.
2. **FK rotations cannot place hands/feet on a differently-proportioned
   body.** Source skeleton (`tools/retarget/skeleton_ref_26.json`, 166 joints,
   74 `H_` helpers): upper arm 0.282 m, forearm 0.281 m, thigh 0.436 m, shin
   0.485 m, clavicle 0.190 m. Auto bodies (`BANNON_rigged.glb`, `VIPER.glb`,
   58 joints, 6 unnamed `bone_*`, no twist/RBF helpers): upper arm 0.234 m
   (−17%), forearm 0.234 m (−17%), thigh 0.474 m (+9%), shin 0.485 m,
   shoulder segment 0.148 m. Same joint angles ⇒ hands land ~9 cm short per
   arm segment before any other error; contacts, grips and foot plants miss.
3. **Rest-relative playback on a non-corresponding bind.** Pair tracks are
   canonical-skeleton local quats (identity rest, T-pose). The deform proof
   (and the engine's non-absolute path, `rest * clip`) applies them as deltas
   on the auto bodies' A-pose bind whose axes do not correspond (front −X,
   left +Z). Measured against the source guide FK, that reading starts the
   move in the bind pose, not the source stance, and bone directions run
   46–87° mean error (table below). Absolute reading is worse (51–56 cm mean
   joint error in the probe); neither is the guide pose.
4. **Engine pose writers then chase, clamp and leash instead of reaching.**
   Aim retarget slerps 0.3–0.7/frame toward puppet joints, `_clampQ` caps
   bend, arms are leashed 25% back to rest when not attacking, DE-POP clamps
   bone speed, clip fade weight blends at head/tail. The one real IK in the
   engine, `BANNON_GRIPIK` (CCD), only runs grapple stages 1–3 hands. Ground
   contact is a whole-model Y snap, excluded in grab/deliver/grabbed/down
   states — feet never plant during a paired move. Opponent alignment is
   staging at t=0 only (`J_Opponent` formula in the pair file); the live dock
   places the receiver 0.62 m ahead and cannot express the pair offset.
5. **Helper layer absent on auto bodies.** 74 `H_` RBF/twist/jiggle helpers
   on the source rig have zero clip tracks (driven procedurally in retail)
   and no counterpart on the 58-joint bodies; DQS + smoothed weights cover
   volume, nothing distributes twist. Twist helpers on auto bodies were
   already measured worse under DQS (deform roster lane) — not re-added.
6. **Sampling is not the problem.** Pair keyframe reduction is error-bounded
   0.5°/2 mm; hips/root tracks carry the travel (DVD2 attacker root z range
   2.61 m, receiver hips lift +0.67 m) and guide hips match pair hips p to
   the centimetre. Interpolation (slerp/nlerp, Euler-continuous baked keys)
   contributes millimetres, not the decimetres measured above.

## Fix landed

- `tools/ik/source_guide_ik.py` — the measurable solver: guide = FK of the
  actual source clip on the actual source rest skeleton (k26-direct Mg
  conventions); hips root aligned to guide hips; spine/neck/clavicle aimed
  segment-by-segment at guide joints; analytic two-bone IK arms (target
  guide wrist, pole guide elbow) and legs (target guide foot, pole guide
  knee); hand/head orientation from the guide through rest correspondence;
  foot aimed at guide toe. Targets beyond limb reach are clamped along the
  reach direction and counted (DVD2: 39/244 attacker, 85/244 receiver
  solves clamped — the short arms, honestly reported).
- `tools/retarget/bricks/BANNON_SOURCE_IK.js` + `inject_source_ik.py` —
  engine layer, injected into all three engine files after
  `BANNON_ANIMFIX:END`: while a clip drives a non-2K-rig fighter, mapped
  bones are aimed exactly at the clip's guide joints (the puppet joints the
  baked clip pose set from source FK), chain order, no slerp/clamp/leash;
  upper+fore aimed at elbow/knee then hand/foot is the two-bone solution,
  shortfall measured in `BANNON_SOURCE_IK.stats()` (hand/foot error cm
  before/after). Kill switch `window.SOURCE_IK=false`. 2K-rig bodies
  skipped (FK already exact there; their missing layer is the `H_` helper
  driver, still owed).

## Measured before/after (mean/p95/max; pos cm, dir deg vs source guide)

Death Valley Driver 2, attacker BANNON (61 samples):

| group | pos before | pos after | dir before | dir after |
|---|---|---|---|---|
| spine/head | 20.4/78.0/108.5 | 6.0/17.4/18.5 | 45.8/123.7/142.9 | 4.8/14.1/19.7 |
| arms | 46.2/87.9/105.4 | 11.8/17.7/21.7 | 86.1/146.2/170.5 | 29.0/53.0/55.3 |
| hands | 82.5/126.4/141.7 | 2.1/13.3/18.1 | — | — |
| legs | 35.7/94.6/107.5 | 11.4/15.9/19.9 | 57.1/140.7/172.9 | 12.0/20.9/24.4 |
| feet | 84.5/180.3/215.8 | 3.2/6.7/6.7 | 67.2/129.7/145.4 | 0.0/0.0/6.0 |

Death Valley Driver 2, receiver VIPER: hands 66.2→3.9 cm mean, feet
81.3→3.3 cm, spine/head dir 63.7→5.7°, arms dir 86.8→25.4°, legs dir
52.8→12.3°. Chokeslam 6 both performers: hands 78.9/61.2→4.2/2.5 cm,
feet 66.7/95.5→3.2/3.3 cm, spine/head dir 29.2/51.5→3.9/3.6°.
Full per-group tables in `docs/evidence/ik-2026-12-16/measure.json`.

Not perfect, and not claimed perfect: residual error is bone-length
difference (arms −17% cannot reach every guide wrist; spine segment sum
differs), visible in the overlay where the guide hand sits past the mesh
hand on clamped solves. Closing that last gap needs proportion-matched
bodies (2K-rig bodies already are) or authored reach compensation, not
more IK iterations.

## Still owed, ranked

1. In-game play proof of the brick on the owner's device (offline solver +
   overlay proven here; brick syntax/gate unit-checked in node, not yet
   seen in a live match). `BANNON_SOURCE_IK.stats()` gives hand/foot cm.
2. `H_` helper driver for 2K-rig bodies (RBF/twist from pose, retail-style)
   — the remaining "not fully source" layer on exact-FK bodies.
3. Dock receiver placement from pair `_staging` (angle-aware) so opponent
   alignment holds in live matches, not only staged playback.
4. Guide-IK bake for pair playback path (apply solver when staging pairs)
   and per-body reach compensation table from clamped-solve counts.
