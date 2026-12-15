# Drive backup prep: hash manifests + proof batch ready — 2026-12-15

Plain words: everything that can be prepared without the Drive
connection is prepared and landed. The one remaining step is the
owner tapping the Google Drive connect link once
(https://agent.meta.ai/connectors/connect/google_drive — connector
status checked 2026-12-15 this lane: not connected). No password or
credential card beyond that tap. The moment it is connected, the
proof batch below uploads first, then the trees in order, each
verified against the manifests landed here. Nothing counts as
backed up until a receipt with a passed hash check exists; this
document is prep, not a backup claim. Plan of record stays
docs/BACKUP_PLAN_2026-12-15.md.

## Hash manifests landed (docs/backup/)

Generated from the held GitHub tree listings of old mhvnsnt/Bannon
(read-only archive): one row per file, path + size_bytes +
git_blob_sha, gzipped TSV. The git blob SHA is a content hash of
every file, so any uploaded copy can be verified file by file
against this index even if a destination account is lost.

| Tree | Files | Bytes | Manifest | TSV sha256 | .gz bytes |
|---|---:|---:|---|---|---:|
| lanes/mod-content-hunt/downloads | 210 | 6,132,683,940 | docs/backup/lanes-manifest.tsv.gz | 0c2a799f58cbdc19752eeb2c118961f319a526a81a368159c51d9647995e2add | 6,709 |
| arcade | 25,039 | 5,803,241,920 | docs/backup/arcade-manifest.tsv.gz | 2858ba42caeca31c0f3c4817efedc21a2b7afaed1d923e97e847ba583a3899e2 | 827,385 |
| alt-sources | 32,576 | 27,517,173,448 | docs/backup/alt-sources-manifest.tsv.gz | 6a8a3beaff935f99775906af6ded1abad96b5d86441814bee4f4215e7dfeb8e5 | 1,020,323 |

docs/lane-records (52,093+ files, 33.48 GB+) has no held tree
listing (listings truncate), so its manifest is generated from the
sparse checkout at upload time, same columns, and landed here
before its upload starts. Rest of old Bannon (balance of 101.7 GB)
follows tree by tree from the wiring board, manifest first each
time. Destination needs ~105 GB free for the full archive, or
split lane-records / alt-sources across Drive and Terabox.

## Proof batch, ready to upload first

lanes/mod-content-hunt/downloads (210 files, 6,132,683,940 bytes)
is the mechanics proof: smallest file count, ready-made in-tree
manifests. Fetched byte-exact from old Bannon and landed beside
this doc so the check survives either way:

- docs/backup/lanes-MANIFEST.tsv (22,813 bytes, sha256
  3456e0ccdcaeb8b1c77f1b65eb58bf56b02dbed0719daa2c238ed4b676f48dcd):
  161 original files, 6,132,646,438 original bytes, each with
  size + sha256 + piece count.
- docs/backup/lanes-PIECES.sha256 (8,555 bytes, sha256
  14436ebb25a1c62126e6f3c5c8bfd738ee6cfa678e9f359a4a989c7a758f4e46):
  53 piece files; verified this lane that all 53 piece paths are
  present in the lanes tree listing (53/53).

Upload order once connected: (1) lanes proof batch, verify
`sha256sum -c PIECES.sha256` on the downloaded-back copy, write
receipt; (2) arcade; (3) alt-sources (pieces as-is plus its
in-tree MANIFEST.tsv/PIECES.sha256, never reassembled first);
(4) docs/lane-records; (5) rest of old Bannon. One tree at a
time: sparse-checkout, upload as one batch, verify, receipt in
docs/, delete the local checkout before the next tree. Drive
uploads ask an approval card per batch by design, so this order
is a handful of taps total, not per file.

## Status

Prep done and landed. Upload not started: blocked on exactly one
owner tap, the Drive connect link above. Terabox remains the
second copy once a signed-in session exists; do not hold the
Drive backup waiting for it.
