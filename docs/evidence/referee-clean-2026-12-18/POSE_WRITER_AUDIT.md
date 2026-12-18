# Pose-writer audit vs WWE 2K26 setup (2026-12-18 referee-clean lane)

## Why the referee was clean and the fighters were not (measured)
- Referee: real 2K26 body, 175 joints, 86 helper/twist bones, feet at y=0,
  driven in the source setup. Cleanliness gate PASS.
- BANNON/VIPER defaults: 58-joint Mixamo skeletons, 0 helper bones, bind
  centred (feet at -height/2), facing +X, Left joints on +Z (crossed vs
  anatomical left for +X facing). No 2K clip can drive them; every pose came
  from homebrew procedural aim retarget. Measured upright hips->head median
  0.290 m (BANNON) / 0.379 m (VIPER) vs ~0.64 m class: permanently crushed,
  arms crossed in idle 32 / 112 frames. Gate FAIL both.
- Fix: same mesh/textures/proportions re-skinned onto the referee's exact
  175-joint hierarchy (tools/model_diag/reskin_to_2k26.py): 52 mapped bones
  at source world positions, 123 derived helpers at referee offsets scaled
  by height, weights split onto twist/delt/bicep/knee/pec/lat/trap helpers,
  L/R mapped by position. ~1.1 MB each. Gate PASS (175/86, weights sum 1).
  Now CHAR_MODEL_DEFAULTS; Mixamo bodies kept as Legacy attires.
- Existing *_2k26rig bodies (titan/cain) stand prone in the fighter path
  (measured hipsY 0.053 idle) and are 8.7-16 MB; not used as defaults.

## Writer-by-writer verdict for 2K-rig bodies
| Layer | 2K26 equivalent | Verdict |
|---|---|---|
| ANIMFIX native clips (idle/loco/stance/getup/react/action) | source clips on source skeleton | KEEP - this is the 2K setup |
| ANIMFIX DEPOP/GROUND/FOOTIK/ANTISINK | IK chains/poles/limits, foot planting | KEEP bounded |
| updateFighterModel container from procedural pelvis | J_Root placement | REPLACED 2026-12-18: single-writer f.x/f.z/floor (was 2.85 m/frame teleports when clip weight flickered) |
| m.rotation.y = f.facing instant | turn-rate cap | REPLACED: 7 rad/s cap (was 73 deg/frame snap) |
| Procedural mapped-bone aim retarget | none (homebrew) | STILL RUNS when no clip owns bone (grapple grab/grabbed, stumble under K26 stamp). Clip-authority skip keeps it off clip-owned bones. Grapple native pairs exist in ANIMFIX (opt-in ANIMFIX_NATIVE, unmeasured) - next lane: measure + enable, then aim retarget stands down in grapple too |
| BANNON_STATECLIP (Mixamo state clips) | none | already gated off for rig2k |
| GRIPIK / SOURCE_IK grapple hands | contact/grapple alignment | KEEP bounded to contact; lockup flush 21.5 cm measured at 8e6ef9d on Mixamo bodies - re-measure on 2K bodies |
| DIRECTOR overrides, AUTO-FACS, soft/jiggle | corrective/helper bones | face/soft only; helpers now weighted in skin |
| K26 combat baked clips on procedural rig | native pairs | stamps clipDriven, blocks ANIMFIX react (stumble clip None 212f measured); native-pair route is the replacement |

## Physics variance (source-exact first, not canned)
Already in engine: stamina slows hoist (speedF 0.35+0.65*stam) and deliver
(0.50+0.50*stam); grapple position/aim/direction chosen per entry.
Owed measurement: two deliveries of same move landing differently
(angle/velocity/torque/stamina) with gate clean. Not claimed yet.
