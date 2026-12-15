# Drive/Terabox second-backup plan — 2026-12-15

Plain words first: the old repo `mhvnsnt/Bannon` (101.7 GB, over
GitHub's 100 GB quota, pushes rejected, issue #718) is currently the
only copy of most raw material. It is read-only archive: never push,
delete or rewrite it. The second backup to Drive/Terabox is still not
done. This document is the exact plan with sizes, order and hash
verification, plus the one step that blocks starting.

## Access check on this machine (2026-12-15)

- **Google Drive: not connected.** The Drive connector status check
  returned not-connected with a connect link. No upload can start until
  the owner taps that one connect link. That is the single blocking
  step; no passwords or credential cards are needed beyond it.
- **Terabox: no route on this machine.** No Terabox connector, no
  `rclone` install/config found. Terabox would need a browser sign-in
  session first, so Drive is the first route and Terabox the second
  copy once a session exists.
- Note: Drive uploads through the connector ask for an approval card
  per upload batch by design. Plan batches per tree (below) so that is
  a handful of taps, not per file.

## What gets backed up, in priority order

Sizes measured 2026-12-15 by GitHub API tree listings where stated;
`docs/lane-records` size is the Dec 13/15 board figure (tree truncated
in listings, so treat as a floor).

| Order | Tree (old Bannon) | Files | Size | Why this order |
|---:|---|---:|---:|---|
| 1 | `docs/lane-records/` | 52,093+ | 33.48 GB+ | Biggest single tree, records/evidence, no other copy, not in Bannon-game |
| 2 | `alt-sources/` | 32,576 | 27,517,173,448 B (27.52 GB) | All raw other-game source material (catalogue: `docs/ALT_SOURCES_CATALOGUE_2026-12-15.md`) |
| 3 | `lanes/mod-content-hunt/downloads/` | 210 | 6,132,683,940 B (6.13 GB) | 2K26 mod packs, packed; small file count, fast win |
| 4 | `arcade/` | 25,039 | 5,803,241,920 B (5.80 GB) | Converted koc2/vpw2 move clips + arcade site; clips are being wired batch by batch, backup protects the unwired rest |
| 5 | Rest of old Bannon (`assets/`, `2k26-raw/`, `moveset-creator/`, root, etc.) | — | balance of 101.7 GB | Much already landed byte-exact in Bannon-game; back up after 1–4, tree by tree from the wiring board |

Known subtotal for orders 1–4: about 72.9 GB. Full old repo is
101.7 GB, so a Drive/Terabox quota check is part of step 1: confirm
the destination holds at least ~105 GB free before starting, or split
order 1 and 2 across Drive and Terabox.

## Hash-manifest method (no reassembly needed)

- `alt-sources/` and `lanes/mod-content-hunt/downloads/` already carry
  `MANIFEST.tsv` (original path, size, SHA-256, pieces) and
  `PIECES.sha256` (SHA-256 of every `.partNNN` piece). Back up the
  pieces **as-is** plus both manifest files; do not reassemble first.
  Verification after upload: download `PIECES.sha256` + a sample of
  pieces (or the whole tree on a second machine) and run
  `sha256sum -c PIECES.sha256`; full originals rebuild with the
  in-tree `reassemble.py`/`reassemble.sh`, which checks each rebuilt
  file against `MANIFEST.tsv`.
- `arcade/` and `docs/lane-records/` have no in-tree piece manifest.
  Before upload, generate one manifest per tree from the GitHub tree
  listing (path, size, git blob SHA — already collected for `arcade/`
  this lane: 25,039 files) and a `sha256sum` manifest from the local
  sparse checkout used for upload. Land the manifest TSVs in
  Bannon-game `docs/` so the index survives even if a destination
  account is lost.
- Every uploaded tree gets a `BACKUP_RECEIPT` note in Bannon-game
  `docs/`: destination, folder name, date, file count, total bytes,
  manifest name, verification result. Nothing counts as backed up
  until the receipt exists with a passed hash check.

## Upload mechanics once connected

1. Owner taps the Drive connect link (one step). Confirm free quota
   ≥ tree size.
2. Sparse-checkout one tree at a time from old Bannon (read-only;
   `--filter=blob:none` + sparse paths, the pattern in
   `2k26-raw/SPARSE_CHECKOUT.md`), upload that tree as one batch,
   verify hashes, write the receipt, delete the local checkout before
   the next tree (disk stays clean, nothing sits in downloads/temp).
3. Order: lanes (6.13 GB, 210 files) first as the proof batch, then
   arcade, alt-sources, lane-records, then the rest. (Priority table
   above is value order; lanes first is the mechanics proof because it
   is the smallest file count with a ready-made manifest.)
4. Terabox second copy: same manifests and receipts, once a signed-in
   session exists; do not hold the Drive backup waiting for it.

## Status

Not started. Blocked on exactly one owner step: connect Google Drive
via the connector link. Everything else (sizes, order, manifests,
verification) is ready in this plan and the alt-sources catalogue.
