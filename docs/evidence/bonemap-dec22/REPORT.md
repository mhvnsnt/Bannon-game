# Bone-map lane evidence (2026-12-22)

Gate run locally against real `tools/retarget/skeleton_ref_26.json` +
`assets/data/tekken7/registry.json` fetched from main:

```
PASS mannequin23_count 23
PASS wh21_count 21
PASS targets_exist_in_skeleton_ref_26
PASS only_unmapped_is_scale_group
PASS no_duplicate_targets_mannequin
PASS no_duplicate_targets_wh21
PASS wh21_parent_chains_preserved []
PASS left_right_not_crossed []
PASS core_chain_present
PASS playable_not_faked per-frame retarget gate not yet run
PLAYABLE: FAIL (honest)
BONE-MAP GATE: PASS (names/chains only)
```

Full clone (3.3 GB repo) failed/killed on VM; landed via Git Data API from
verified tree SHAs per NO-SPARSE-COMMIT LAW. Deletions: none.

— Muse Cape (lane1)
