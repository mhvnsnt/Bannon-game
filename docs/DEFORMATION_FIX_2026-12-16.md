# Deformation fix — crushed crystal-triangle bodies (2026-12-16)

Owner verdict on the batch-5 pair proof (Death Valley Driver 2 motion 50900 + Chokeslam 6
motion 50585, main bfda07a): animations perfect like source; models deform/crush into squashed
crystal-triangle shapes. Owner approved running Bannon-game code for proof. This lane diagnosed
the actual pipeline side-by-side against source and applied the industry fix.

## Diagnosis (measured, both bodies in the proof: BANNON canon + VIPER default)

| Check | BANNON_rigged.glb | VIPER.glb | Verdict |
|---|---|---|---|
| Mesh | 14,050 v / 17,998 tris | 12,037 v / 17,998 tris | Decimated auto-skin bodies (~2.2 cm mean edge); source 2K rig is 175 joints, these ship 58 |
| Split-vertex normals | **mean 83.3° apart, p95 123°, max 180°** | 0.0° mean | **BANNON normals shattered** — faceted crystal shading in any pose |
| Skin weights sum | 1.0000 all verts | 1.0000 all verts | Normalization fine |
| Edge weight-jump (L1) | mean 0.163, p95 0.701, 9.0% of edges > 0.5 | mean 0.160, p95 0.715, 8.6% > 0.5 | **Unsmoothed nearest-transfer weights** — neighbouring triangles fold independently |
| Influences | 16% single, max 4 | 28% single, max 4 | OK count, noisy field |
| Bind / inverse-bind | IBM det 1.000, singular ratio 1.000, bind-skin error 5e-7 | same | Bind exact, no shear |
| Bone node scale | identity (all 58) | identity | No non-uniform scale |
| Clip tracks | rotation + hips translation only, zero scale tracks | same | No scale/shear from animation |
| Helper/corrective bones | 6 unnamed `bone_*`, no twist/RBF helpers | same | **No twist distribution / volume correctives** (2K source: 175 joints incl. RBF helpers) |
| Fighter LOD | none (LOD tiers are crowd/barricade only) | none | Not a cause |
| Dead data | 4.20 MB file, unused accessors from optimize pass | 0.90 MB | Cleaned in rebuild |

Root cause, plain: three stacked defects — (1) BANNON's normals were shattered, so every
triangle shaded like a separate crystal facet; (2) both bodies' skin weights were raw
auto-transfer with no smoothing, so triangles next to each other bent by different amounts;
(3) linear-blend skinning loses volume at every bend, and with no helper/corrective bones
nothing put the volume back — the candy-wrapper crush.

## Fix applied

1. **GLBs rebuilt** (`assets/models/BANNON_rigged.glb`, `assets/models/VIPER.glb`):
   welded angle-weighted smooth normals; constrained Laplacian weight smoothing (rigid
   authored verts barely move, blend zones widen), top-4 influences, renormalized.
   Positions, UVs, indices, node hierarchy/names/TRS, skin joint order, inverse-bind
   matrices, materials and textures preserved byte-for-byte where untouched.
   Edge weight-jump p95 0.70 → 0.44 (BANNON) / 0.42 (VIPER); edges > 0.5: 9.0% → 3.4% /
   8.6% → 3.4%; dominant bone preserved on ~95% of verts; bind-skin error < 1e-6.
   BANNON file 4.20 MB → 0.99 MB (dead accessors + meshopt dropped, plain GLB).
2. **Dual-quaternion skinning brick** in `BANNON_v150.src.html` / `BANNON_v150.html` /
   `index.html` (identical insertion after the meshopt registration): swaps the three r128
   skinning chunks for volume-preserving DQS for every skinned mesh. Bone scale is extracted
   and blended (exact at scale 1 = match play; close approximation under CAW bone scaling).
   Kill switch: `window.BANNON_DQS=false` before boot restores stock LBS.

## Measured before/after (DVD2 + Chokeslam 6, both performers, rest-relative pose, 16 samples/move)

| Model | Setup | Volume min | Volume mean | Triangle-area p5 min |
|---|---|---|---|---|
| BANNON | before (LBS, orig weights) | 0.883 | 0.980 | 0.631 |
| BANNON | after (DQS, smoothed weights) | 0.894 | **1.003** | **0.691** |
| VIPER | before (LBS, orig weights) | 0.889 | 0.984 | 0.646 |
| VIPER | after (DQS, smoothed weights) | 0.891 | **1.007** | **0.682** |

Volume is mesh volume ÷ bind volume (1.000 = perfect preservation). Proof video:
`proof/bannon-deform-fix-before-after.mp4` (same two moves, before left / after right,
bodies large, Blender workbench render of the exact posed meshes; labels burned in).
Frame tiles eye-checked before landing.

## Still owed / next ranked

1. In-game play proof on the owner's device (this lane rendered the exact posed meshes
   offline; the DQS brick is syntax-checked and chunk-verified in node, not yet seen in the
   live match). If anything looks wrong, `BANNON_DQS=false` reverts shading only; the GLB
   normal/weight fixes stand alone.
2. Twist helper bones + driver (forearm/upper-arm/thigh) and shoulder/hip correctives —
   the remaining 2K-standard layer; DQS + smoothed weights cover most of the crush, helpers
   finish the twist zones.
3. Same normal/weight audit across the rest of the roster GLBs (auto-skinned decimated
   bodies likely share defect 2; BANNON's shattered normals may not be unique).
4. Full-res source bodies: 18k tris is the decimated ceiling held in repo; if higher-res
   originals exist they should replace these under the same smoothed-weight pipeline.
