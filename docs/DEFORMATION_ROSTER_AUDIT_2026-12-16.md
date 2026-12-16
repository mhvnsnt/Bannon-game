# Deformation roster audit — all 76 characters (2026-12-16)

Follow-up to `docs/DEFORMATION_FIX_2026-12-16.md` (BANNON + VIPER fixed, DQS brick
in engine). That doc owed: (1) same normal/weight audit across the rest of the
roster, (2) twist helper layer. This lane did both, measured. Roster = 76 actual
characters (RYUJI is not a character; 29 candidates separate, not audited here).
Defaults taken from the shipped game data (embedded `default_model` + attire map
in `BANNON_v150.src.html`, cross-checked against
`docs/evidence/lane-d-2026-12-15/roster76-static-resweep.json`; 74/76 default
files present in git).

## Method (every default GLB, every skinned primitive)

Split-vertex normal disagreement (shattered = crystal facets), normal length,
skin-weight sum / zero-weight verts / influence sets (JOINTS_1), edge weight-jump
L1 (unsmoothed auto-transfer weights), bind/inverse-bind error, joint node scale
(non-uniform = shear), twist-helper (`*_tw*`) presence. Thresholds calibrated on
the prior lane's measured values (BANNON shattered 83deg / edge p95 0.70;
smoothed 0.1deg / 0.44) and on authored 2K bodies (body prim split ~0deg,
edge p95 ~0.49, edges>0.5 ~4.5%).

## Result: 74/76 pass or fixed, 2/76 remaining (missing default files)

| Class | Count | Verdict |
|---|---:|---|
| Auto-skinned single-prim bodies, unsmoothed weights | 16 | **FIXED this lane** |
| Auto-skinned single-prim bodies already clean | 5 | PASS (BANNON, VIPER, CODY_CALLAHAN, CAIN_ELIAS, TITAN) |
| Authored multi-prim bodies with twist helpers (2K/retro) | 43 | PASS as authored, untouched |
| Rigid segmented bodies (22-joint, 100% single influence/segment) | 10 | PASS as authored, untouched |
| Default file missing from repo | 2 | REMAINING: JAGER, KIKO_TANAKA |

No body anywhere had weight-sum deviation >0.01, zero-weight verts, JOINTS_1
second influence sets, missing normals, or non-uniform joint scale. Bind error
<1e-6 on all fixed bodies (CAIN_ELIAS/KIKO quantized bodies: skin matrices are
the exact uniform-scale+offset that maps quantized positions to metres — bind
correct, verified by matrix inspection).

### Fixed (16 roster defaults + KIKO attire01 file in repo)

Constrained Laplacian weight smoothing (rigid authored verts barely move, blend
zones widen), top-4 influences, renormalized — same pipeline as BANNON/VIPER.
Normals on these bodies were already smooth (split-mean ~0deg) and are preserved
byte-for-byte, as are positions, UVs, indices, node hierarchy/names, joint order,
inverse-bind matrices, materials and textures (hash-verified per file).
STICK_UP/KIKO meshopt/quantized weight encoding dropped to plain GLB (file grows;
dead data removed elsewhere).

| Body | Edge p95 before -> after | Edges>0.5 before -> after |
|---|---|---|
| AARON_RUBEN | 0.80 -> 0.45 | 9.8% -> 3.7% |
| BRUTUS | 0.95 -> 0.50 | 10.7% -> 5.0% |
| CIPHER | 0.64 -> 0.38 | 6.8% -> 2.4% |
| ECHO | 0.86 -> 0.50 | 10.6% -> 5.1% |
| EL_TORO_DE_ORO | 0.70 -> 0.42 | 8.1% -> 3.1% |
| FINXSSE | 0.75 -> 0.47 | 8.2% -> 4.2% |
| HALL_NIGHTER | 0.87 -> 0.48 | 10.4% -> 4.6% |
| HOLLOW | 0.73 -> 0.46 | 8.8% -> 4.1% |
| KARMA | 0.74 -> 0.46 | 8.2% -> 4.0% |
| KOBRA | 0.79 -> 0.44 | 9.4% -> 3.5% |
| ONYX | 0.70 -> 0.48 | 8.2% -> 4.4% |
| QUEEN_TYNESHIA | 0.72 -> 0.42 | 8.2% -> 3.4% |
| STAN_COMBS | 0.63 -> 0.41 | 7.3% -> 2.8% |
| STATIC | 0.64 -> 0.41 | 7.3% -> 2.9% |
| TRIPLE_XXX | 0.66 -> 0.39 | 7.8% -> 2.2% |
| STICK_UP | 0.54 -> 0.37 | 5.8% -> 1.9% |
| KIKO_TANAKA attire01 (not the default pointer) | 0.59 -> 0.43 | 8.0% -> 3.8% |

Measured on the owner's proof moves (Death Valley Driver 2 + Chokeslam 6, both
performers, 16 samples/move), volume = mesh volume / bind volume:

| Body | Before (LBS, orig weights) vol mean | After (DQS, smoothed) vol mean |
|---|---|---|
| BRUTUS | 0.977 | **1.004** |
| AARON_RUBEN | 0.982 | **1.004** |
| BANNON (prior lane, for reference) | 0.980 | 1.003 |

Proof video: `proof/bannon-deform-roster-before-after.mp4` (BRUTUS vs
AARON_RUBEN, same two moves, before left / after right, bodies large, Blender
workbench render of the exact posed meshes; labels burned in). Frame tile
eye-checked before landing.

### Authored bodies (43) — why untouched

Body primitives measure at the authored standard (split normals ~0deg, edge
p95 ~0.49). Small primitives (hair, gear, eyes, teeth) show hard-edge split
normals and rigid weight jumps by design — authored hard seams and rigid
attachments, not the crush defect. Smoothing them would regress base-exact
material. All 43 carry the 2K twist-helper set (`H_Elbow_L/R_tw01/tw02`,
`H_Neck_tw`, plus RBF collar helpers) and the engine `BANNON_TWIST` driver
(bind-relative since 2026-12-06) drives them every frame. STICK_UP also carries
the helper set (auto body on the 175-joint rig); its weights were smoothed
above, helpers untouched. No bones stripped anywhere; nothing removed.

### Rigid segmented bodies (10) — why untouched

GOLEM, KAGE, MORTUS, RONIN, ZEPHYR, O_GODD_DAMME, PERK_SPANGLED, STONE_CORE,
WILDEBEEST, MDICKIE_LEGEND: 22-joint segmented bodies, every vertex 100%
single-influence, flat-faceted low-poly segments. They deform by segment
rotation — there is no skin crush to fix, and smoothing their facets/weights
would change their authored look. DQS brick applies to them in engine like
every skinned mesh.

### Twist helpers on auto bodies — tested, measured, NOT landed

The remaining prior-doc item was adding forearm/upper-arm/thigh twist helper
bones to the auto bodies. This lane built it (12 helpers/body, axial tent
weight distribution calibrated against authored 2K helper weight shares,
bind-exact) and measured it on BRUTUS: under the engine's dual-quaternion
skinning, helpers made twist crush **worse** (120deg forearm twist, region
triangle-area p5: DQS alone 0.99, DQS+helpers 0.87; full arm chain 0.76 ->
0.57), at full, half and third distribution strength, with and without
post-smoothing. DQS already distributes twist volume-preservingly on these
bodies; axial-partition helpers double-apply it. Landing them would regress
the owner's bodies, so they were not landed. If helpers are still wanted, they
need authored-style weight painting plus driver tuning against DQS, not an
axial partition — ranked below.

### Remaining (2/76)

- JAGER: default `assets/characters/jager/jager_attire01.glb` not in repo
  (no JAGER GLB in git at all). Needs the body file landed, then it enters
  this audit.
- KIKO_TANAKA: default pointer `kiko_tanaka_attire02.glb` not in repo;
  `kiko_tanaka_attire01.glb` is in repo and was fixed above. Either land
  attire02 or owner-approved default-pointer change to attire01.

## Next ranked

1. Owner eye verdict on the proof video + in-game match with a fixed body
   (e.g. BRUTUS) — DQS kill switch `window.BANNON_DQS=false` still reverts
   shading only; GLB weight fixes stand alone.
2. Land JAGER body + KIKO attire02 (or pointer decision), run this audit on
   both, fix if they measure like the other auto bodies.
3. Same audit on the 29 candidate bodies and non-default attires (this lane
   covered the 76 defaults + KIKO attire01).
4. Authored-style twist helpers for auto bodies only if owner wants them
   after seeing DQS numbers above; needs weight painting, not partition.
5. Full-res source bodies to replace the 18k-tri decimated auto bodies under
   this same smoothed-weight pipeline, if originals exist.

Evidence: `docs/evidence/deform-roster-2026-12-16/roster_deform_audit_summary.json`
(per-body class, metrics before/after), `fix_results.json`.
