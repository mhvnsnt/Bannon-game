# Bannon sweep / landing audit — 2026-12-21

Owner order Dec 21: push/merge cleanly into repo all work, conversations,
everything on computer, nothing held hostage, including hidden folders,
everything in repos verified. Secrets excluded: no .env, tokens, passwords,
keys, Secure Vault material, browser profiles/cookies were read or landed.
Secret-named paths under ~/workspace/bannon* (maxdepth 2): none found.
Hidden folders: only Bannon-named hit was
~/.local/share/godot/app_userdata/Bannon Godot Route Proof (Godot app data,
not landed). ~/.ssh and credential stores were not touched.

This sweep landed ADDITIVE material only (this directory + AGENT_COMMS.md
append) via GitHub API, because other lanes are concurrently landing
orbit/controls/matrix/Tekken/CakeTools/inventory on main. Zero deletions.
No force push. Local clone code was not run/built/applied by this lane
(execution-risk notices fired on clone operations; audit was read-only
git status/log metadata gathered before those notices, plus plain-text
reads). Owner plain yes is needed before any lane runs clone code.

## Inventory totals (2026-12-21 ~14:00 CST)
- ~/workspace top-level bannon* entries: 102 entries, 16,917,503,234 bytes
  total (top-level-inventory.tsv). Disk: 150G total, 65% used.
- Git clones among them: 19 (clones-audit.json).
- Non-git bannon* dirs/files: 83, incl. ~/workspace/bannon (2.72 GB loose
  proof dir: 119 top-level files + 11 subdirs, largest work/ 1.2 GB,
  proof-lane/ 436 MB).
- Loose top-level files hashed (workspace root bannon* files +
  ~/workspace/bannon/* files): 126 files, 922,233,384 bytes, sha256 in
  loose-artifacts.json. By basename against repo main tree (20,043 entries,
  not truncated): 17 already in repo, 109 not in repo by name
  (839,463,726 bytes: proof mp4s/tiles, moves-b* gate/telemetry jsons/logs,
  one 201,916,370-byte .avi over GitHub's 100 MB per-file limit).
  Big binaries are landed as manifest + sha256 + exact local path per sweep
  instruction, NOT bulk-pushed (~839 MB into a 3.28 GB repo while other
  lanes land would race them; chunk/storage-repo route is the follow-up).
- Orphan docs landed verbatim in orphan-docs/ (3 files, read plain-text,
  no secrets): GITHUB_SUPPORT_REQUEST_AND_STORAGE_PLAN_2026-12-13.md,
  bannon-playable-dec20-READONLY-PREP.md, visuals-dec20-readonly-prep.md.

## Clone dispositions (19 audited)
Sparse/partial working trees show mass staged "D" entries (up to 19,031).
These are sparse-checkout artifacts, NOT deletions to land; pushing them
would delete other lanes' work. None were pushed.
- bannon-2k22-dec21 (main c5c8640, 19,031 sparse-D, 0 unpushed): concurrent
  2K22 lane. Leave local.
- bannon-archive-dec20b (main 03020a3, sparse docs/tools, 255 D/M incl.
  AGENT_COMMS.md M): leave local, do not push deletions.
- bannon-bound-bf01-dec20 (main eebfbbe, 19,012 sparse-D, 21 untracked
  root entries): leave local.
- bannon-controls-dec21 (branch controls-restore-dec21 @ e015e19, dirty
  tools/godot-proof/match.gd M + untracked controls_gate.py, .clip-root/,
  assets/): CONCURRENT controls lane, in-progress. Not touched.
- bannon-crowd-dec20b (main 7f5449b, clean, untracked .clip-root/assets):
  head exists on GitHub. Leave local.
- bannon-deepaudit-dec19 (main 3cb93ce, 5 dirty incl. main.gd/prep_clips.py/
  project.godot/run_movie.sh + untracked evidence/proof dirs): in-progress
  Dec19 work, not landed by sweep (needs its lane/owner verdict).
- bannon-handcuff-arm-dec18: .git is an 89-byte file (worktree pointer),
  no HEAD resolved in audit. Leave local.
- bannon-integrate-dec20a (main f872616, clean): commit verified present
  on GitHub. Untracked proof-out/, assets/ remain local.
- bannon-integrate-final-dec20 (lane-d-collision-dec20 @ 006ab0e, clean):
  commit verified on GitHub.
- bannon-inventory-land (main 17b449d, clean): leave local.
- bannon-limb-ik-dec18b: empty/incomplete .git (no HEAD). Leave local.
- bannon-moves-dec20b (main eebfbbe, clean + stash@{0} "laneB-moves-wip":
  5 files, +302/-81 in match.gd/integrate_gate.py/match_gate.py/
  prep_match_clips.py/run_match.sh): stash NOT applied/pushed by sweep;
  recorded here so it is not held hostage invisibly. Needs lane-B owner call.
- bannon-nameplate-dec20 (branch orbit-rerun-dec21 @ e015e19, clean):
  CONCURRENT orbit lane. Not touched.
- bannon-orbit-dec20b (main 7d75b53 "Orbit audit 60 Hz", remote is local
  path ~/workspace/bannon-moves-dec20b, 19,009 sparse-D): commit 7d75b53
  NOT on GitHub (verified via API). Only truly unpushed commit found.
  Orbit lane is concurrently rerunning (orbit-rerun-dec21); sweep did not
  race it. Follow-up: orbit lane lands or supersedes 7d75b53 explicitly.
- bannon-owned-audit-dec21 (main c5c8640, 19,031 sparse-D): leave local.
- bannon-owned-audit-land-dec21 (main e015e19, clean): leave local.
- bannon-pilots-dec21 (main c5c8640, sparse, 19,031 D): leave local.
- bannon-playable-dec20 (lane/playable-match-segments @ 851853c, clean):
  commit verified on GitHub.
- bannon-visuals-dec20 (main 7ef79a1, 4 dirty + untracked
  docs/VISUALS_DEC20.md + evidence dir): in-progress Dec20 visuals work,
  not landed by sweep.
- bannon-sweep-dec21-land: this lane's fresh sparse clone @ b340672,
  created for landing, superseded by API landing; left local, safe to
  delete after verification (pure remote copy, no unique work).

## What remains local and exactly why
1. ~839 MB loose proof/telemetry binaries: manifest+hash landed; bulk
   binary landing needs chunk/storage-repo route, not a race with
   concurrent lanes. Exact paths+sha256 in loose-artifacts.json.
2. Concurrent-lane work (controls dirty tree, orbit-rerun branch, 2K22,
   CakeTools dir bannon-caketools-dec21, Tekken dir bannon-tekken-dec21,
   inventory dirs): owned by those lanes, untouched.
3. In-progress dirty trees (deepaudit, visuals, archive AGENT_COMMS M)
   and laneB stash: recorded above, need their lane/owner verdict.
4. Orbit commit 7d75b53: unpushed, orbit lane to land/supersede.
5. All sparse clones: verified-duplicate deletion NOT done, because
   basename presence is not hash verification and several trees hold
   untracked/dirty work. Nothing unverified was deleted (storage law).

## Owner orders Dec 20-21 checked in AGENT_COMMS.md
Present: collar-elbow, rainbow crowd keep, orbit, Xbox/Steam/physical
fetch. Missing and appended by this sweep: controls restore,
snowball/named-way, CakeTools, push-merge-nothing-hostage (Dec 21).
