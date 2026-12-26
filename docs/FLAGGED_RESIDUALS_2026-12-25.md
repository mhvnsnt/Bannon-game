# Bannon flagged-clone residuals — Dec 25, 2026 — Muse Fringe

Owner fresh post-gate yes Dec 25 23:35 CST verbatim: "Yes, copy out and land all three: Bannon residuals, Exanima + fnv_helper, and the 115 clean No Man's Sky files, wired and gated".

## What landed

Release `flagged-residuals-2026-12-25` on mhvnsnt/Bannon-game:
538 assets / 250,707,069 bytes, SHA256 digest-verified bad=[] before and
after publish. Contents:

- 536 distinct residual files / 250,688,848 bytes covering all 1,169
  residual entries / 581,738,106 bytes from the 5 flagged trees
  (bannon-deepaudit-dec19, bannon-handcuff-arm-dec18,
  bannon-deepaudit-proofroot, bannon-orbit-dec20b,
  bannon-nameplate-dec20). Duplicate-hash entries alias to the one
  uploaded asset in the manifest. Asset name =
  `<source_dir>__<path with / as __>`.
- 482 distinct unique residuals (1,072 entries / 413,743,095 bytes):
  wired active in the registry.
- 54 distinct superseded old versions (97 entries / 167,995,011 bytes):
  asset names prefixed `UNUSED__`, labeled UNUSED in manifest +
  registry, NEVER merged over main paths.
- 2 local-only commit bundles, labeled UNUSED, never merged without an
  owner call: orbit `7d75b531646b7638f682d8bb31b1204cb086375f`
  (10,600 bytes) and nameplate `ca740bdfa83f106605117e082b7f55934d5574fd`
  (7,621 bytes), each the delta vs parent
  `eebfbbe70b928260458f00ed75ee35d4027aa220` which is on GitHub.
  Restore in a clone containing that parent:
  `git fetch <bundle-file> refs/heads/main`.

0 zero-byte assets (no zero-byte exception needed), 0 secret-pattern
hits. Sets re-hashed unchanged vs the audit manifest before upload
(1,169/1,169, bad=[]).

## Wiring + gate

- Manifest: `docs/FLAGGED_RESIDUALS_2026-12-25_MANIFEST.json`
  (every entry: source tree, path, bytes, SHA256, class, label, asset,
  alias).
- Registry: `assets/data/flagged_residuals_2026_12_25_registry.json`
  (active = unique residuals only; superseded + bundles in
  unused_entries, UNUSED/never_merge).
- Consumer/gate: `tools/flagged_residuals_registry.py --check`
  (PASS: 1,169 entries, 538 assets, 1,072 active, 97 superseded UNUSED,
  2 bundles). `--asset-for <source_dir> <path>` resolves any entry to
  its release asset.

Local flagged trees are swept only after release digest verification
and this manifest/registry landing read back on origin/main; exact
swept totals are appended to AGENT_COMMS.md in the same session.

Signed: Muse Fringe.
