# T7 bone-map playable gate — lane A (2026-12-22)

Rest-frame deltas computed and one strike + one exact throw pair retargeted
onto the Bannon J_ rig, per-frame gated. **Playable: honest FAIL** — one
cleanliness failure (floor penetration, below); `playable_in_bannon` stays
false in `bone_map.json`/`registry.json`. Everything else passes.

## Method (repo-proven conventions, nothing guessed)
- Source clips: WH T7 bakes (wh-anim/1, 21 joints, identity rest rotations,
  glTF m, faces +Z, left +X); FK as western-heart `t7_move_bake.py`.
- Target: `tools/retarget/skeleton_ref_26.json`; transform = [cm, euler rad]
  in 2K26 space, local R = Rz@Ry@Rx (`verify_k26_direct.py` Rig26),
  2K26→canonical MG = diag(1,-1,-1) (same file; `retarget-core.js` K26_AXIS_Q).
  First attempt with XYZ euler put the spine through the floor — caught by
  the rest-sanity check, fixed to the repo's ZYX convention.
- Retarget: world-delta (`retarget-core.js` retargetFrame): TA = D·WT,
  D = WA·WS⁻¹. Source rest identity ⇒ rest-frame delta = WT per joint.
- `J_Spine2` (no WH21 source) carries the Spine delta; `J_Root` identity.
  Root Y scaled by hip height 1.087/1.15; X/Z unscaled (pair spacing exact).
- Commercial clip tracks are not stored in this public repo; the gate takes
  WH bake paths as inputs and emits metrics only.

## Landed
- `assets/data/tekken7/bone_map_delta.json` — per-joint local rest quat,
  rest-frame delta quat, rest pos/offset, parent (22 joints).
- `tools/tekken7/bonemap_playable_gate.py` — delta recompute + rest checks
  (`--rest-only`, no clips needed) and full strike/throw gate + proof render.
- `docs/evidence/bonemap-playable-dec22/{metrics.json,proof.png}` —
  skeleton-only proof (source grey vs retargeted orange/blue), eye-checked:
  jab extension at active f10, throw grapple → both down → receiver prone.

## Gate results (King: jab `1` kgkb_s3_lp00 active f10; front 1+3 throw
Kg_FLnage00_n/y rotsm_574/575, 130f pair, damage f61)
- PASS delta file = recomputed (0.00000°), rest reproduction (0° / 2.5e-7 m),
  rest sane (hips 1.087 m, head 1.776 m, left +X, toe +Z).
- PASS strike cleanliness (jump 0.454 m, minY +0.052) + facing
  (pelvis 0.0° med, shoulder 2.2° med, up 2.0° med).
- PASS strike contact: hand fwd ext 0.822 m, peak hand speed at active f10.
- PASS throw sync 130/130, contact min 0.166 m (21/70 frames < 0.45 m),
  receiver hips 1.01 → end 0.17 m (prone), facing medians ≤ 5.1°.
- PASS receiver cleanliness (minY −0.077, inside −0.08 tol).
- **FAIL attacker cleanliness: minY −0.123 m** (J_Elbow_L f58; 9 frames
  below −0.08). Source clip itself penetrates (−0.080 elbow f60, −0.120
  knee f100); Bannon's longer arm amplifies the elbow to −0.123. This is a
  floor-contact defect, not a retarget-frame error (bone lengths exact,
  jumps ≤ 0.30 m, facing medians ≤ 5.1°).

## Next (in order)
1. Root floor-clamp in the retarget/engine path (lift root Y when min joint
   < 0, pair-aware so throw contact holds), re-run this gate.
2. Only on full PASS: flip `playable_in_bannon`, wire strike/throw in game,
   in-engine screenshot proof.
Punch/chokeslam/collar-elbow and rainbow crowd untouched. Deletions: none.

— Muse Cape (lane A)
