# Fold fix (refit) for Cain Elias and Kiko Tanaka

Marq, Dec 14 23:37Z: "On some of the models, it's still some weird bending and folding at like the biceps and the thighs and near the knees and elbows ..."

## What was wrong (measured fact, from the source GLBs)
- Cain: mesh in an A-pose (arms ~45 deg down) but the skeleton's bind had the arms hanging straight down. The upper-arm bone owned the torso flank down to the hip (5,265 verts) while the forearm owned 428. Elbow blend smeared over 46 cm. A thumb joint sat 0.9 m off the hand. Node rest 0.89 m off the bind pose.
- Kiko: skeleton in a T-pose but the mesh arms hung ~16 cm below the arm bones. Shoulder bones owned 0 verts. ~50% of verts near each knee were hard-cut (all-or-nothing weights), with the 50/50 point 7 cm off the knee.
- Neither rig has twist bones, so plain linear blend skinning gives the "candy wrapper" pinch at the forearm and upper arm (known fact about the method; how much it adds here is a testable hypothesis).

## What refit.py does
`python3 refit.py src.glb dst.glb <flip 0|1>` (Kiko = 1)
1. Converts to metres, +Z facing, floor y=0, centred on the hips.
2. Fits shoulder/elbow/wrist and hip/knee/ankle joints to the centres of the limb cross-sections.
3. Moves torso-flank verts off the arm bones onto a spine blend; adopts cuff/sleeve verts at the arm ends into the arm chain.
4. Rebuilds smooth-step blends: elbow +-5 cm, wrist +-3 cm, shoulder 5 cm, knee +-6 cm, hip 6 cm, ankle +-3 cm. Finger weights are kept.
5. Re-poses into the universal rig's rest directions and bakes, so bind pose == node rest.
6. Writes float accessors and fresh inverse bind matrices.

## Results (weights.py)
| joint | before | after |
|---|---|---|
| Kiko knees, hard-cut share | 52% / 49% | 1% / 0% |
| Kiko knees, 50/50 point off the joint | 6.9 / 6.6 cm | 0.6 / 0.3 cm |
| Kiko left elbow, joint off the limb centre | 15.4 cm | 7.3 cm |
| Cain left elbow, blend width | 45.8 cm (smeared) | 6.3 cm |
| Cain left elbow, joint off the limb centre | 12.9 cm | 6.1 cm |
| bind vs node rest | 0.89 m (Cain) | 0.000 m |

Pictures: top-rope/docs/screens/fold/ (before = source, after = refit; panel 1 rest, panel 2 elbows bent 100 deg, panel 3 knees bent 100 deg, hips 60 deg).

## Gate
A rigged character must pass `weights.py` with: bind == node rest (0.000), knee/elbow hard-cut share <= 20%, knee/elbow blend width 4-15 cm. No regressions past this.

## Next
Twist distribution (forearm/upper-arm twist spread) for the candy-wrapper pinch; same pass over the rest of the roster.
