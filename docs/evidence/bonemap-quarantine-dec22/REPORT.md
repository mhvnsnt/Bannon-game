# Bone-map quarantine audit (2026-12-22)

Base: mhvnsnt/Bannon-game main 3381a72438133381ec799c6268ae8041b006b0df.
Owner verdict Dec 22: VPW2/AKI/NM converted moves broken, bad targeting,
inferior vs WWE 2K26 which covers most; Tekken Kg_Knuckle punch good, only
correctly targeted one, keep it.

## Counts

- Converted audited: 919 (VPW2 352, AKI 68, NM 499)
- Quarantined: 919 / 919 (VPW2 352, AKI 68, NM 499)
  - Gate-pass but quarantined: 734 (playable gate alone does not override
    owner targeting verdict + collision FAIL)
  - Gate-fail quarantined: 185
- Kept from converted banks: 0
- Tekken kept: 2 (TEKKEN_KG_KNUCKLE_N_rotsm_656,
  TEKKEN_KG_KNUCKLE_Y_rotsm_657)
- Retarget/map/IK passes proven this lane: 0. No proof video claimed.
- Match-wired quarantined clips: 0. Registry status QUARANTINE,
  match_wired=false for every VPW2/AKI/NM clip.
- Zero deletions: no clip files removed or renamed; quarantine is a
  registry label forbidding match wiring, not a deletion.

## Why no retarget pass is claimed

Retargeting limbs the WWE way requires proven source placement and
contact. That proof does not exist for these banks in the landed evidence
(docs/evidence/nm-bonemap-dec22/REPORT.md):

- AKI/NM: pair placement was a measured fit, not source shared space
  (converter dropped OM-x/z). Inventing IK targets on a fitted placement
  would be guessing, not source-exact.
- VPW2: file-root placement exists, but owner rejected targeting on eye
  check, proof-pair contact median was 0.747 m / pelvis separation median
  0.713 m, and raw self-penetration is recorded per clip.
- Batch collision gate FAIL: solver residual self 118.6 mm, body
  158.3 mm, twist 67.2 deg on VPW2/AKI/NM down poses.
- No per-move WWE 2K26 coverage list is held in repo evidence, so no
  clip is claimed unique / not covered by 2K26. Owner stated 2K26 covers
  most; the honest label for all 919 is quarantine pending either the
  exact 2K26 move or a proven retarget (source placement + contact +
  collision-clean + eye check), per clip.

## Tekken Kg_Knuckle kept

Shared pair frame root_t kept exact, no placement search; contact min
0.045 m; collision PASS (self 1.4 mm, body 0.8 mm); owner Dec 22: good,
only correctly targeted, keep. Untouched by this lane. Iron Knuckle
Punch, Chokeslam, collar-elbow tie-up, rainbow crowd also untouched.

## Files

- quarantine-registry.json — per-clip status/reasons/metrics, 919
  quarantined + 2 Tekken kept.
- tools/godot-proof/bonemap_quarantine_gate.py — validates counts,
  Tekken keep, zero match-wired quarantined clips. Run:
  python3 tools/godot-proof/bonemap_quarantine_gate.py
- AGENT_COMMS entry text in agent_comms_entry.md in this folder.
