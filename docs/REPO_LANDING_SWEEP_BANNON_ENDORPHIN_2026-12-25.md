# Repo-landing sweep Dec 25 — Bannon-game + M-Endorphin — Muse Fringe

Owner order Dec 25 12:10/12:12 CST: all work on the computer into
repos, merged cleanly to main, industry standard, no shortcuts.
Baseline disk 88G/150G (59%), 62G free. Signed: Muse Fringe.

## Verified origin/main at audit (read back via GitHub connector)

- `mhvnsnt/Bannon-game` main
  `9bab38f890b6431e8e97b9a3c33401cc66275723`
  (Apron/ring-entry exact 2K26, gates PASS). 0 open PRs.
- `mhvnsnt/M-Endorphin` main
  `26ea8bdd582a80a4f58d70271387a929b7e4888b`
  (Disk sweep audit Dec22). 0 open PRs.
- Archive `mhvnsnt/Bannon` (~101GiB) untouched: no slim work pushed
  into it, no archive pull. Western Heart and third-party vendor
  clones untouched. PR != main; staged != landed; no force, no
  blind/draft/HELD/deletion merge.

## Exact local counts (plain-read audit, nothing executed)

- 160 top-level `bannon*`/`*endorphin*` workspace dirs:
  113 bannon (11.86 GiB excl. `.git`, 54,583 files) +
  47 endorphin (0.39 GiB, 916 files) = 12.26 GiB / 55,499 files
  excl. `.git`; 17.84 GiB / 64,035 files incl. `.git`.
- 32 clones total (top + nested): 23 Bannon-game, 1 M-Endorphin
  (`m-endorphin-land-dec18/repo`, HEAD `77a565c08a78`, behind main),
  2 Bannon archive (sparse, HEAD `bb9b2f830dec`), 1 western-heart,
  3 third-party Exanima vendor, 1 local-path remote
  (`bannon-orbit-dec20b`), 1 broken/no-remote
  (`bannon-handcuff-arm-dec18`, worktree pointer only).
  139 top dirs are non-git work/output dirs (6.68 GiB);
  18 `*-out` dirs = 2.04 GiB; 57 dirs < 1 MiB.
- Hash dedupe (git-blob SHA-1, files <=200 MiB) vs Bannon-game
  main index (22,317 entries / 21,542 blobs, from the cage worktree
  whose HEAD == origin/main): 43,292 local files / 5.68 GiB already
  blob-identical on main. Local duplicate blob groups: 11,404,
  5.28 GiB extra copies.
- Modified tracked files in old clones (plain index-vs-tree hash):
  deepaudit 5, visuals 4, orbit 5, proof-lane 3 — every modified
  blob is absent from main and main's version of each path is
  newer (Dec 20-25 lanes). Merging them would regress main, so
  they are named superseded, not landed. All other parsed clones:
  0 modified; huge "dirty" counts are sparse-checkout missing
  files (e.g. cage 22,260 missing / 57 present, archive 285,814
  missing), not work. Untracked in clones is overwhelmingly
  ignored `tools/godot-proof/assets/` copies + evidence renders.
- your_files: 102 bannon/endorphin files, 437 MiB; 32 `bannon-*`
  are Bastard-show art (mask/dance/title), not Bannon-game;
  70 `m-endorphin-*` proof media. 1 blob-identical to Bannon-game
  main; 43 duplicate a local work-dir file (169 MiB).
  browser_downloads / home root / hidden / /tmp: 0 loose
  bannon/endorphin work files.
- Secret-name scan: only `.env.example` + a token-setup doc name
  inside the archive sparse clone; no secret values read or landed.
- Large binaries >50 MiB: 11 files (proof `.avi`/`.mp4` up to
  202 MiB, Endorphin Learning Edition installer 74 MiB in
  `endorphin/downloads/`). None chunked into git in this pass:
  see execution-risk gate below; precedent is release +
  SHA256 manifest, or `.b64` chunks, never a >100 MB blob.
- Active check: no bannon/endorphin/godot process running;
  newest trees are Dec 25 09:14 UTC cage/controls/apron-out,
  whose work is already main head `9bab38f`. Preserved as-is.

## Gate / reason nothing else was copied or swept this pass

An execution-risk security check flagged the audited clone
content in this lane (same pattern already recorded in
AGENT_COMMS for `bannon-bf01-helper-dec23b` and
`bannon-fullmatch-dec23b`). Plain reading/hashing was used;
running git inside, or copying files out of, the flagged trees
needs the owner's plain yes naming those clones. Therefore:

- Landed this pass: this audit doc + manifest only (authored,
  secret-scanned, UTF-8), to Bannon-game main and the matching
  doc to M-Endorphin main, read back on origin/main.
- GB freed: 0. No dir was fully hash-verified as a clean
  duplicate: the two closest, `bannon-deepaudit-proofroot`
  (742 MiB, 8,239/8,243 files on main, 4 superseded residuals)
  and `bannon-handcuff-arm-dec18` (1,022 MiB, 9,313/9,336 on
  main, 23 residuals), still hold non-main versions, so deleting
  them would lose material. Hash-sweep only after owner yes.

## Remaining hostages (path / size / reason / next)

1. Dec 25 proof outs (cage/carry/press/recovery/apron,
   ~0.76 GiB, renders+telemetry for commits already on main
   `53919ca`..`9bab38f`) — release+manifest or sweep after
   owner yes naming the clones; code itself is on main.
2. Gate/proofroot/handcuff/deepaudit/orbit/nameplate trees
   (~4.5 GiB) — mostly blob-identical to main or superseded;
   residuals named above; sweep only after owner yes.
3. `bannon/` (1.34 GiB excl. `.git`) + `bannon-sweep-preserved-
   dec19`, `bannon-2k22-dec21-out` (archive pilot) — mixed
   proof/registry material, partly on main (3,558 files);
   unique remainder needs owner-yes copy-out, then
   docs/evidence landing, archive parts stay out of slim repo.
4. 47 endorphin dirs (0.39 GiB) + 70 your_files proof media —
   M-Endorphin main already carries the Dec 22 sweep audit;
   unique proof media to release+manifest after owner yes.
5. Sparse/old clones (23 Bannon-game, 1 M-Endorphin behind
   main) — fast-forward or delete only after owner yes;
   never blind-merge their superseded modified files.

— Muse Fringe

## Continuation Dec 25 evening — Muse Fringe

Owner plain yes Dec 25 18:27 CST: "Yes, push the staged
Bannon/Endorphin/God/music/cartoon packs and work the flagged
clones cleanly to main". Origin/main rechecked unchanged
`9bab38f890b6431e8e97b9a3c33401cc66275723`, 0 open PRs, no
bannon/godot process running, secret-pattern scans clean
(staged pack + proof outs).

Landed in this continuation:

- This audit doc + `docs/REPO_LANDING_SWEEP_2026-12-25_MANIFEST.json`
  + `docs/PROOF_DEC24_25_2026-12-25_MANIFEST.json` + AGENT_COMMS
  append, one atomic commit to main (read-back in AGENT_COMMS /
  lane report `bannon-continuation-dec25.md`).
- Dec24-25 proof outs (cage/carry/press/recovery/apron):
  48 files / 753,703,706 bytes / 0.702 GiB, 0 on main, code
  already on main `53919ca..9bab38f`, to GitHub release
  `proof-dec24-25-2026-12-25` with per-asset SHA256 in the
  proof manifest above; release digests verified before sweep.
  Local proof-out dirs swept only after that verification.

Still not landed (execution-risk gate re-triggered on audited
clone content; plain-hash only, named exact, owner yes on
record): `bannon-deepaudit-dec19` 1,583.3 MiB (5 modified
superseded, 140 untracked 76.6 MB), `bannon-handcuff-arm-dec18`
1,021.9 MiB (23 residuals), `bannon-deepaudit-proofroot`
742.3 MiB (4 superseded residuals), `bannon-orbit-dec20b`
446.9 MiB (5 modified superseded, 1,071 untracked 468.4 MB),
`bannon-nameplate-dec20` 400.7 MiB + `-out` 516.7 MiB,
`bannon-gate2-dec19` 515.7 MiB, `bannon-gate5-dec19` 419.1 MiB,
`bannon-orbit-dec20-out` 480.9 MiB, `bannon/` 1,334.9 MiB
(archive material stays out of slim Bannon-game;
`mhvnsnt/Bannon` archive untouched). Modified tracked files in
deepaudit/visuals/orbit/proof-lane are superseded by newer main
and must not land. No force/blind/draft/HELD/deletion merge.

— Muse Fringe
