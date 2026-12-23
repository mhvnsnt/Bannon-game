# Bundle validation wave 2 — anim26 26-41 + 44-53 (Dec 23, 2026)

Owner yes: run Bannon code anyway in `~/workspace/bannon-bundle2-dec23`
(sparse worktree, branch `lane/bundle-validate2-dec23`, base origin/main
`d76e82e`). Bars unchanged, never loosened.

## Result

- Validated this wave: **43,252 rows** across 26 bundles
  (anim26_26_base … anim26_41_base, anim26_44_base … anim26_53_base),
  17,497 unique clips.
- **Pass 43,163 / quarantined 89 / unvalidated 0** in this wave.
- All 56 anim26 record indexes now validated: **72,335 rows total,
  72,106 pass, 229 quarantined, 0 unvalidated remaining.**
- Quarantine reasons (rows; 2 rows carry both):
  - arm snap/twist suspect >60 deg/frame: 83 rows
  - missing core joints: 8 rows (all anim26_28_base, motion 9170,
    reduced19 hierarchy, 8 clips)
  - 89 rows = 56 unique clips, 23 unique motion_ids.
  - Every quarantined row is named in `quarantined.json` (bundle,
    record_index, motion_id, clip_id, clip_file, reasons, metrics) and
    excluded from the bound by `tools/move_bank_bound.py`. Never bound
    as exact.
- Pass maxima: quat norm err 0.000913 (bar 0.01), arm step 59.999
  deg/frame (bar 60), elbow bend 145.71 deg (bar 160). Worst
  quarantined arm step 179.945 deg/frame (anim26_27_base
  27CB28C3B4385967).
- Hierarchy tiers (rows): full70 14,612; reduced62 3,296;
  reduced24 16,829; companion1 8,456; reduced32 18; reduced23 30;
  reduced19 8; reduced69 3. Rig on every row: universal 175-joint rig
  (PR #217); bind-relative quats (frame_map G=diag(1,-1,-1),
  k26_to_universal route); keyframe reduction error-bounded
  0.5 deg / 2 mm.
- Honest limits: staging drift fields are null on all 43,252 rows in
  these base bundles (no `_staging.drift_check` in the clips), so the
  20mm/2deg drift bar was not measured here — pass does not prove
  drift. Self-collision/handcuff body-space is not proven by this
  validator (no FK/body mesh in clip); arm metrics are joint-error
  proxies, named as such in the tool.

## Per-bundle rows / quarantined

26: 871/2, 27: 2736/1, 28: 780/12, 29: 701/10, 30: 4305/6,
31: 1527/4, 32: 1783/0, 33: 4881/8, 34: 6668/0, 35: 1881/0,
36: 3033/11, 37: 1040/0, 38: 774/1, 39: 1927/9, 40: 3970/0,
41: 457/1, 44: 440/3, 45: 772/1, 46: 926/1, 47: 545/5,
48: 450/0, 49: 433/2, 50: 372/4, 51: 401/2, 52: 827/1, 53: 752/5.
Full log: `validate.log`.

## Bound recount (tools/move_bank_bound.py, file-present, not play proof)

- Before (base d76e82e, `bound-before.json`): **7,098/14,999 records,
  4,426/8,168 motions**; anim26 unvalidated rows 43,252;
  quarantined excluded 140; archive unbound 5,143 motions /
  7,866 records.
- After (merged with origin/main 2784bd4, `bound-after.json`):
  **7,098/14,999 records, 4,426/8,168 motions — unchanged.**
  Anim26 unvalidated rows **0**; quarantined excluded **229**
  (140 + 89); anim26 records 5,286 / motions 4,180 unchanged;
  archive unbound 5,143 motions / 7,866 records unchanged.
  (clips-animit files 6,382 → 6,406 came from the main merge, bound
  counts did not move.) The feared worst case 7,097/4,425 did not
  happen: no quarantined row was the sole carrier of a bound
  record/motion.

## Render

**Skipped, not attempted.** At lane start (17:22 CST) RAM available
was ~265-321 MB with load average 6.42-6.5 (other lanes: Blender
~3 GB RSS, git pack-objects ~500 MB). This sparse worktree also holds
no render/match harness (only the 26 bundle zips + indexes + the two
tools), so a quiet render would have meant pulling the full match
tree under that load. No render proof is claimed for this wave;
validation + bound gates above are the proof.

## Landing

- Validation commit `4a3f489` (52 index files modified, 3 evidence
  files added, zero file deletions), merged origin/main `2784bd4`
  (439 files changed on main since d76e82e, zero overlap with this
  lane's paths, merge clean) as `549ac6a`, plus this report /
  bound-after / AGENT_COMMS entry. Pushed to main in one batched
  local-git push; origin verified after push (see AGENT_COMMS entry
  for the final main SHA).
- Worktree copies (243 MB bundle zips + indexes) swept after origin
  verification; the material lives on origin/main.
