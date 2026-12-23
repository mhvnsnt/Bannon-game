# TEKKEN 7 bone map → Bannon rig (2026-12-22)

Lane 1. Full clone of Bannon-game (3.3 GB) failed/killed on this VM, so this
landed via the repo-law route: Git Data API commit from verified tree SHAs
(AGENTS.md NO-SPARSE-COMMIT LAW #3), one batched push, branch → PR.

## File-proven sources
- T7 mannequin 23 joints: western-heart `tools/anim/t7_bl_pose.py` JOINTS
  (Koenji TekkenMannequin).
- T7 WH skeleton 21 joints + parents + rest: western-heart
  `game/assets/anim/t7/aki/skeleton.json` (glTF m, faces +Z, left = +X).
- Bannon target: `tools/retarget/skeleton_ref_26.json` (166 J_ joints).
- Prior state: `docs/TEKKEN7_WIRING_2026-12-21.md` — 2,787 moves decoded,
  gate 8/8, playable honest FAIL (no bone map).

## Landed
- `assets/data/tekken7/bone_map.json` — mannequin23 + WH21 → J_ rig.
  Only unmapped: `BODY_SCALE__group` (scale channel on J_Root, not a bone).
  Left/right preserved, no mirror claimed. Fingers/face excluded (T7 body
  clips carry 21 joints; hand/face are separate blocks).
- `tools/tekken7/bone_map_gate.py` — counts, targets exist in
  skeleton_ref_26, no duplicate targets, WH21 parent chains preserved as
  Bannon ancestors, left/right not crossed, playable not faked.

## Honest FAIL (unchanged)
Playable strike/throw NOT claimed. Still owed, in order:
1. Rest-frame delta quaternions per mapped joint (axis/sign proven, not
   guessed from names) — Bannon J_ rest transforms are non-identity
   (e.g. J_Hips euler pi/-pi/2), T7 mannequin rest rotations identity.
2. Per-frame cleanliness/contact/facing gate on one strike + one exact
   throw pair, rendered proof eye-checked.
3. Only then flip `playable_in_bannon` in registry + bone_map.

Punch/chokeslam/collar-elbow and rainbow crowd untouched. Deletions: none.

— Muse Cape (lane1)
