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

## Dec 18 16:14Z: roster pass
Script upgrades: sides come from the hip line (works whichever way a model faces), split/twist bones (`X.001`) sit midway after the fit, pelvis-owned verts hanging down a thigh join the leg blend, and a weights-only mode keeps the skeleton exactly as it is:
`python3 refit.py src.glb dst.glb 0 weights`

| model | what was wrong (measured) | output |
|---|---|---|
| Vain Abel (73 bones, Tripo) | bind 0.97 m off node rest; elbows sat 9-10 cm off the limb centre, knees 8 cm | `assets/models/vain_abel_refit.glb` (full refit, bind == rest) |
| TITAN | left elbow 50/50 point 13 cm past the joint, 63% all-or-nothing | `assets/models/reblend/TITAN_reblend.glb`: 0.2 cm, 9% |
| BANNON, BRUTUS, VIPER | elbow blends 11-18 cm wide and off-centre; pelvis-owned verts down the thigh | `assets/models/reblend/*_reblend.glb` (skeleton unchanged, so every retargeted clip still plays) |
| GOLEM, KAGE, MORTUS, RONIN, ZEPHYR | 152-160 vert stand-in boxes, nothing to blend | needs the real meshes |
| Buffalo Bill | correction: the 100% knee reading was a measuring mistake (weights.py compares against the empty split bone `Leg.001`); hardcut.py shows 0-1%, so the source blends are fine. A trial refit moved the knee 10 cm into the coat hem and is not shipped. | source kept |

The reblend files are added beside the originals (nothing replaced). Swap them in once they pass the in-engine check in Spawn.

Honest limit (testable hypothesis): the thigh-root number in weights.py samples a cylinder wide enough to catch the pelvis and the other thigh, so its 48-85% reading is not trusted yet. hardcut.py (+-4 cm slab) is the cleaner elbow/knee check.

## Dec 18 16:20Z: forearm twist spread (candy-wrapper pinch)
- addtwist.py adds LeftForeArmTwist/RightForeArmTwist bones (mid-forearm, child of the forearm) and moves the wrist half of each forearm's skin onto them: cain_elias_refit_twist.glb, kiko_tanaka_refit_twist.glb, vain_abel_refit_twist.glb.
- twist_spread.js drives each twist bone with half of the hand's roll every frame (after the mixer). Clips never touch these bones, so every retargeted clip still plays.
- Known fact: plain linear blend skinning collapses a limb that rolls 180 degrees at one joint; spreading the roll over two joints halves the collapse. How much this shows in Top Rope is a testable hypothesis until it runs in Spawn.

## coatfix.py (Dec 18): long coats and thick sleeves
`python3 coatfix.py in.glb out.glb [R=0.13] [FADE=0.02] [FRONT=0.85] [SLV=0.4]`
- Coat verts: below the hips, above the boots, more than R from both leg bone lines. They leave the shins and feet, ride the Hips, and take up to 50% (back) or 85% (front flaps) of the same-side thigh toward the knee line. Written as a `_CLOTH` vertex attribute (0..1) so the engine can run cloth on exactly those verts.
- Thick sleeve verts at the elbow get a re-centred smooth blend (half-width max(5 cm, 0.4 x distance from the bone)).
- Measure with `bash cstr.sh model.glb` (edge stretch in crouch and elbow poses) and `bash elb.sh model.glb` (elbow zone).
- Kiko (fact, measured): crouch edges stretched >2x 1761 -> 1354, >1.5x 2675 -> 1954; elbow zone >1.5x 181/151 -> 85/83 (L/R). 4,131 coat verts were owned by the shins/feet before. What's left in the crouch is the lap/thigh-root crease, not the coat.

## hipfix.py (Dec 18): lap and buttock crease at the top of the thigh
`python3 hipfix.py in.glb out.glb [K=1.0] [WMIN=0.10]`
- Cause (fact, measured on Kiko): verts at the front of the hip carried Spine + UpLeg mixes (e.g. 0.6 Spine / 0.4 LeftUpLeg) right next to Hips-only verts, so a 60 deg hip bend tore the lap. Spine has no business blending with the thigh.
- Fix: below hip joint + 15 cm, any Spine/Spine1 weight on a vert that also has thigh weight moves to Hips; then the Hips/UpLeg pair is re-blended on the bisector plane at the hip joint, half-width max(10 cm, 1.0 x distance from the thigh line). Coat verts (_CLOTH) untouched.
- Measure: `bash hip.sh model.glb` (edges within 18 cm of each hip joint, knees 100 / hips 60 pose).
- Results (fact), edges stretched >2x, L/R: Cain 377/352 -> 23/29; Kiko 322/277 -> 206/180; Vain Abel 1366/955 -> 555/458. Pinch (<0.5x) Vain Abel 153/136 -> 200/161 (slightly more fold in front of the hip, which real hips do).

## Current best rig per model (load these)
- assets/models/cain_elias_rig.glb = refit + forearm twist + hipfix + elbow correctives + forearm handsplit
- assets/models/kiko_tanaka_rig.glb = refit + forearm twist + coatfix (`_CLOTH`) + hipfix + seamsplit + elbow correctives + clothsplit
- assets/models/vain_abel_rig.glb = refit + forearm twist + hipfix + elbow correctives
- Elbow correctives: morph targets `LeftElbowCorrective` / `RightElbowCorrective` (mesh.extras.targetNames; three.js morphTargetDictionary). Drive each weight = smoothstep(elbow flexion deg / 100) every frame. Made by `elbowfix.py src dst 1.0`: poses the elbow at 100 deg, relaxes the elbow zone back to rest edge lengths, stores the push in bind space. Elbow-zone edges squashed <0.6x at 100 deg (L/R): Cain 18/33 -> 0/1, Kiko 22/22 -> 0/0, Vain Abel 211/220 -> 0/0; stretched >1.5x: Cain 396/294 -> 156/100, Kiko 85/83 -> 42/46, Vain Abel 1124/942 -> 198/213.
- Kiko seam split: `seamsplit.py src dst` gives the coat its own copy of the 155 verts where coat triangles met leg-owned verts (3.95 m of seam), so the cloth coat never drags the thigh. The waist stays joined.
- assets/models/MAIME_rig.glb = MAIME_armfix + hipfix + handsplit + elbow correctives (Dec 18 17:23Z): hip zone edges >2x L/R 29/27 -> 14/6, hand-to-thigh bridges 63 -> 0, sit-and-bend edges >3x 270 -> 83, elbow-zone <0.6x L/R 12/3 -> 0/0
- assets/models/reblend/{BANNON,BRUTUS,TITAN,VIPER}_rig.glb = reblend + hipfix + handsplit + elbow correctives (Mixamo rigs, weights only). Reports beside each: *_rig_handsplit.json, *_rig_elbowfix.json
- Hip measure for any facing: `bash hip2.sh model.glb` (bends about the hip line). Hip edges >2x (L/R): Titan 11/28 -> 2/13, BANNON 20/19 -> 0/0, Brutus 73/91 -> 5/5, Viper 49/54 -> 10/10.

## handsplit.py (Dec 18): hands and forearms torn off the thighs
`python3 handsplit.py src.glb dst.glb` (writes dst.glb.json)
- Cause (fact, measured; Savi saw the same): Tripo meshes are fused, so the glove and wrist triangles touch the thigh and hip triangles. Those shared verts carry both arm and leg weight, and a sit-and-bend stretches a strip from hand to thigh.
- Groups are built by bone ancestry, not names (the reblend finger bones are unnamed bone_10..19): FORE = under Left/RightForeArm, ARM = under Left/RightArm, LEGS = UpLeg/Leg/Foot/Toe + Hips, TORSO = LEGS + Spine*. Pairs (FORE,TORSO) and (ARM,LEGS).
- For each pair: a vert holding more than 0.02 of both keeps only the bigger side (renormalised). A triangle with one corner mostly arm and one mostly leg goes to its majority side, and each opposite-side corner gets its own duplicate vert weighted like the triangle's own side. Morph targets are extended to the duplicates. Compaction reuses seamsplit.py's code.
- Results (fact), bridge triangles / verts split: Titan 329/179, Brutus 366/226, Viper 117/63, BANNON 52/32. Sit-and-bend edges stretched >3x: Titan 452 -> 117, Brutus 422 -> 47, Viper 61 -> 5, BANNON -> 1. What is left is ordinary elbow and knee crease.
- Measure: `bash fstest.sh model.glb` (knees -100, thighs 60, forearms 100 about the hip line; counts edges >3x and >2x and which bone pairs own them). `bash armtest.sh model.glb` for arms only.
- pose.py is now facing-aware: forward = cross(hip line, up), so Mixamo reblends (left = +Z) bend the right way.
- Elbow correctives on the reblends (elbowfix.py K=1): elbow-zone edges <0.6x, L/R: Titan 18/10 -> 0/0, Brutus 35/23 -> 0/0, Viper 23/34 -> 0/0, BANNON 21/17 -> 0/0.
- `HS_PAIRS=fore python3 handsplit.py ...` splits only forearm/hand from torso and legs, leaving upper-arm/hip blends alone. Used on Cain (Dec 18 17:15Z): 64 bridge triangles, 37 verts split, sit-and-bend stretch unchanged (125 edges >3x before and after). The full mode cleaned 1,206 mixed verts on Cain and made the crease slightly worse (137), so it is not used there.
- Hand gate (fact, Dec 18 17:15Z): the first gate_hands_follow_arms.py picked hand verts with a fixed position box; on wide models (Titan, Brutus) more than half of that box was thigh, so it failed them falsely and also passed files that still had hand-to-thigh bridges. It now picks hand verts by skin weight and also fails any triangle that joins a forearm/hand vert to a leg/hips vert. All 7 current rigs pass; the old Titan and Brutus files fail with 285 and 317 bridges, and Cain failed with 10 before his split.

## Gate: runs anywhere (Dec 18)
No tool here may load a file by a path that exists only on one agent's machine. Helpers load from the script's own folder or $FOLD. Check: `grep -rn "/home/" top-rope/tools/rig/refit_fold/*.py top-rope/tools/rig/refit_fold/*.sh` must print nothing.

## clothsplit.py (Dec 18 17:21Z): coat freed from the shins and boots
`python3 clothsplit.py src.glb dst.glb` (writes dst.glb.json). Check and gate: `python3 clothtest.py model.glb` (exit 1 if any coat vert carries shin/foot weight or any triangle joins a coat vert to a shin/foot-owned vert).
- Cause (fact, measured on Kiko; matches the thin orange strip Savi's still showed from the coat's front hem to the boot): 129 coat verts still had shin/foot weight and 43 triangles joined coat to shin/foot verts.
- Fix: coat verts' shin/foot/toe weight moves to the same side's UpLeg; bridge triangles go to their majority side and the other corner gets its own copy (copies on the coat side stay _CLOTH, copies on the shin side are not cloth). 176 coat verts reweighted, 31 verts split.
- Results (fact): coat verts with shin weight 129 -> 0; coat-to-shin triangles 43 -> 0; sit-and-bend edges >3x 561 -> 544 (fstest). Elbow correctives, _CLOTH and the hand gate all kept.
- Tried and left off (fact): a centre-line blend of the coat toward Hips (CS_CENTER) cut walk stretch only 265 -> 240 and raised sit stretch 325 -> 426. The strip between Kiko's legs mid-walk is coat cloth between two thighs swinging opposite ways; skin weights cannot fix both sitting and walking, so it is the cloth sim's job (pin the coat at the hips, let the panel between the legs swing). Hypothesis, to test in Savi's build.

## Known gap (Dec 18 17:23Z): multi-part models
Every tool here and gate_hands_follow_arms.py read only the first mesh primitive. The 22-joint stand-ins (Golem, Zephyr, Kage, Mortus, Ronin) are 22 separate parts, one per limb piece, so the tools see one arm piece and report nothing (fstest 0, hand gate "0 hand vertices"). They are rigid low-poly parts that cannot fold, but the gates must read every primitive before they can be trusted on attire files with several parts. Next fix.
