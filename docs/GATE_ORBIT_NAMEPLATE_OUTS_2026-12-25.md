# Bannon gate/orbit/nameplate outs — release batch Dec 25 — Muse Fringe

Owner orders: Dec 25 12:10 CST land all work in repos merged cleanly
to main; 12:12 industry standard, cleanly, no shortcuts; 18:27 plain
yes push staged packs and work flagged clones cleanly to main.

## What landed

GitHub releases `gate-orbit-nameplate-outs-2026-12-25-part1/-part2/-part3`
(GitHub caps release assets at 1,000; split 1,000/1,000/306 uploaded
unique assets + 1 zero-byte exception below, each manifest entry
carries its `release_tag`) on
`mhvnsnt/Bannon-game`, target main
`530e172702a949265cf2a01fb7173f81a9628ad7`:

- `bannon-gate2-dec19` — 1,420 files / 540,798,837 bytes
- `bannon-gate5-dec19` — 791 files / 439,476,962 bytes
- `bannon-orbit-dec20-out` — 29 files / 504,247,025 bytes
- `bannon-nameplate-dec20-out` — 74 files / 541,848,727 bytes

Total 2,314 files / 2,026,371,551 bytes (1,932.5 MiB). Identical
SHA256 duplicates uploaded once: 2,306 unique assets uploaded /
1,992,999,856 bytes; 7 duplicate files recorded as `alias_of` in the
manifest. One unique asset is zero-byte
(`bannon-gate5-dec19__run14.log`, sha256
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,
with 2 zero-byte .avi placeholders aliasing it): GitHub's
release-assets uploads API rejects 0-length bodies (HTTP 400
Bad Content-Length; urllib, curl and chunked all tried Dec 25), so
those 3 empty files are recorded in the manifest only and are
reconstructible byte-exact from it (bytes=0). Every uploaded asset
digest-verified sha256 + size against the manifest, bad=[].

Asset naming per proof-release precedent:
`<source_dir>__<relative path with / replaced by __>`.

Manifest: `docs/GATE_ORBIT_NAMEPLATE_OUTS_2026-12-25_MANIFEST.json`
(every file: source_dir, path, asset, bytes, sha256, alias_of,
upload_exception where applicable).

Local copies verified file-by-file against the prepared manifest
before upload (0 missing / 0 extra / 0 mismatch / 0 secret-pattern
hits in text files) and swept only after release digest
verification, re-hashing each file before delete.

## Not in this batch

Flagged clone trees (deepaudit, handcuff, proofroot, orbit clone,
nameplate clone, `bannon/`) and superseded modified files remain
exactly as recorded in
`docs/REPO_LANDING_SWEEP_BANNON_ENDORPHIN_2026-12-25.md`; nothing
superseded was merged. Archive repo `mhvnsnt/Bannon` untouched.

— Muse Fringe
