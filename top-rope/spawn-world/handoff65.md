# Top Rope · 65 · 2026-12-18 · seven primary rigs

Exact GitHub main GLBs as supplied, top-rope/assets/models, *_rig.glb suffix. SHA-256 below, local names omit the suffix. Uppercase bodies from reblend/. gear0–5.js = BANNON, VIPER, BRUTUS, TITAN, cain_elias, kiko_tanaka. source76.js = vain_abel. `before65` retains previous references. Existing source8, 28 and 74 share primary models. No edits to input joint weights, triangles, clips or wardrobe. No HUD or effects edits. In choreography.js cast 40 now gets Vain Abel's original body (slot 76) rather than Titan's visual placeholder, retaining his cast stats. Also use it on the reserve bench for 40 and 1339. Alternate attires not certified. design.md records revision.

## Correctives
choreography.js keeps the stored model handle on the performer for shape names. twist63.js collects each final local forearm pose (YXZ), computes flexion between the incoming arm and outgoing hand vectors in forearm bind space, using the final forearm delta on the outgoing vector. Shortest angle, zero for straight. Each side separately: t=clamp(degrees/100,0,1); influence=t*t*(3-2*t). Existing half-roll on the matched wrist pair retained. Native LeftElbowCorrective and RightElbowCorrective via morph for Cain and Vain; same logic for native Kiko. performer.js stores local left65/right65 for custom cloth draw. Checked both = 1 in all three 100° crouches. Example independent Kiko sample 48.658°/35.668° => .47987/.29091. This verifies the driver, not an offline edge-collapse count. Position target entries with nonzero displacement L/R: Cain 1300/1409, Kiko 940/970, Vain 12327/10815.

## Kiko
Rebuilt drape64.js geometry pack from that GLB, matching source image 0 pixels with previous base color. 45,881 vertices, 68,755 triangles. 24 floats/vertex, first 16 same layout as 64, then both actual position deltas as padded vec4s, axes and height normalized as for positions without offset. Morph before skinning; both deltas zero throughout the moving panels. 8,576 positive _CLOTH vertices including 155 appended, 5,647 moving points plus 327 fixed anchors. Group by position AND marked status to avoid rejoining the pants. 24 words per adjacency record (up to 20 neighbors plus two anchor words); maximum 17 neighbors observed. Same variable-step Verlet, gravity, damping, weighted pullback, seams and five capsules. 0 moving points inside at both sampled poses; does not certify triangles, seams or other times. Mid-walk: AB0BA9D782E66425 phase ~.224.

## Visual test, not motion-wide clearance
Isolated pre-bell performer, clean camera, real game skin and pose pipeline. drive43.js inspect63 now aims thighs 60° from down. Both elbows and knees measured 100° and both hips 60° across all seven using target rig directions. Left side visible in profiles. Outside controls cropped off; paired front/side images, no retouching. Fold pass = no obvious limb collapse or bridging in these views; cosmetic defects noted separately.

- Cain: pass gross limb folds, dark seams and uneven surface near elbow under full correction. Arms asymmetrical in front.
- Vain: pass gross limb folds, dark flecks around outside of exposed elbow.
- Kiko: fail visual clearance. Independent hem, but crease/notch in sleeve and angular projections at coat side/back; strip between legs in stride. Cloth obscures some of thigh.
- BANNON: pass gross limb folds; dark patches across thighs and abdomen. No clean surface pass.
- Brutus, Titan, Viper: fail. Visible long triangles from hands to hip/upper leg. Titan broadest, Brutus dark bands, Viper thin strips. New TITAN_rig replaces the prior locally repaired glove weights, so the old inspection result no longer applies.

## Source diagnostics
cross65.txt (tab separated): primitive 0, face index and three vertex IDs zero-based. For each vertex sum normalized JOINTS_0/WEIGHTS_0 whose names include Hand or ForeArm; separately Hips or Leg. Flag a face if max of each group over its three vertices is >0.60. Threshold is my diagnostic, not an engine rule. Titan 185, Brutus 135, Viper 7, BANNON 0. Lower bound on cross-region candidates; not a proof of the intended bone for each vertex. Doesn't classify unnamed bone_* indices. Example TITAN 2156 fully LeftHand vs adjacent 2157 88.93% LeftUpLeg / 11.07% Hips. Check hand surface connectivity before running the lap reblend; exclude fingers and gloves. No local weight edits over these files for this inspection.

## SHA-256
    fabc4faf17f7b416f3c236e527ff8ee7bd778b379dc465be34387ad3e3a180f5  BANNON.glb
    7f7b6d357eb53984f217bbf5867b7056899b1c7b8b222cb73b5b05149cfb6d3d  BRUTUS.glb
    9a187ce3e81e57af3be136ca1b0ec4e47490753d85e8005176af8c87591ea2f3  TITAN.glb
    1288141c9be3cf9d8571c3f981218c1c11e350442a1da7c754e459546df93829  VIPER.glb
    6bc9b2a4ada43fa668687599355d1e608f597afc311da39d4c1deb89d98ef131  cain_elias.glb
    aa2c01c8655555b6ebcbfa20a4b870b31ec6df15514427da3a606fb0cc1e5624  kiko_tanaka.glb
    f8b24a187b2d845d8fc1830902755a6219a85f0840863672ac25c4ed56f32806  vain_abel.glb
