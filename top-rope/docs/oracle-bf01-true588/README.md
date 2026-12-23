# bf01 true-588 extraction workflow pack (Dec 20, 2026)

## Why
The staged `bakedfile01` subset pulled Dec 20 was the wrong material (96 banks,
anim26_56 sentinel only, landed Bannon-game caf8c0eb; see
`~/workspace/top-rope-oracle-clips/bf01-dec20/SUMMARY.md`). The true target is
588 file-known motions / 831 records in 96 MotionArea `.clips` files
(25,721,792 expanded bytes) that exist only in `bakedfile01.cak`. This pack is a
new self-hosted Oracle workflow that re-extracts `bakedfile01.cak` from
`fg-01.bin` (proven `pull-animit-bf03.sh` pattern), pulls ONLY the 96 files,
verifies them three ways, deletes the CAK, and streams them to release assets.

Target source: `~/workspace/oracle-bf01-probe/bf01-588-targets.json`
(204,400 B, sha256 9e7ee9b00824e672788361a36a0cb6592a56decb2a4789f46dcafd0a1889e5cb).
All 96 files are `Animation/Acts/Basic/MotionArea_*.clips`.

## Pack files
| file | bytes | sha256 |
|---|---|---|
| oracle-bf01-true588-extract.yml | 26,704 | fc92a6262de1161cfc10929a2a0a03f1c82d91921cb518298fc1f45409a6fdc9 |
| targets-true588.tsv | 8,915 | 535032bbda49c00fe355976c7a54643ec29933c3a30bfaaa4bfac20dd7c3b0e8 |
| selection-true588.json | 5,298 | d3c9b39720cdd7fcafbeadb1dee32fe503a6b889859e58db92685cb06c1a819f |
| verify-motion-ids-true588.js | 2,097 | 804d5c75c1ea7679ffcc061290c1e1d0ae47deba8c94ae42a85c08981f8ca2db |
| extract-step.sh (mirror of YAML step 1) | 17,255 | f80e1e105a105dec331655eedd21204b761b58ba9dcfab7f44b1d587ef4bd202 |
| upload-step.py (mirror of YAML step 2 python) | 4,563 | 72c841a756d92e921d8244d6671a69e6cb72269028c794780c2b8cce31c8142e |

The YAML is self-contained (no checkout, nothing fetched): the 96-row targets
TSV (`relpath<TAB>catalog_expanded_bytes<TAB>motion_ids`) and the verify JS are
embedded as heredocs; selection JSON is generated from the TSV on the VM.
Expected git blob sha of the YAML after a byte-exact web-UI paste:
`c2711caf8fe5f3e22cc72dabc1701b82269a0c64`.

## What the workflow does (runs-on [self-hosted, oracle], contents:write)
1. Wipes its own runner workspace first (deploy-vm proven pattern), logs df.
2. Rerun shortcut: if the 96 files already sit in
   `/data/2k/extracted/2k26-subsets/bakedfile01-true588/` and pass size +
   motion-ID verification, extraction is skipped (any stray CAK removed).
3. Disk guard: aborts before unarc unless >= 8,000,000,000 B free on `/`
   (VM had 26G free Dec 20 17:57Z; CAK ~4.32GB + spill headroom).
4. Gates: planner/verifier/helper/oo2core/clips-layout/unarc/arc.ini/fg-01.bin
   present, node+wine present, no other unarc running.
5. Wine Temp -> /dev/shm (srep spill mitigation), restored on exit via trap.
6. unarc `bakedfile01.cak` from fg-01.bin into `/data/2k/extracted/2k26/`
   (timeout 7200s, output to log file). Exact CAK bytes were NOT findable in
   workspace catalogs/docs (only the bf03 script's "~4.32 GB" note), so the
   workflow discovers + logs `cak_bytes_discovered` and checks the `FDIR`
   header; it hard-fails only on missing/non-FDIR/<1GB (partial), never on a
   guessed exact size. A pre-existing FDIR CAK is reused unless
   `force_unarc=true`.
7. `cak-extract-plan.js` (budget 64MiB) + `run-batches.sh` pull ONLY the 96
   selected files via AuroraCakHelper; planner manifest must say totalFiles=96.
8. Verify, all must pass or the CAK is kept and the job fails:
   - `cak-verify.js`: `ok: 96 | missing: 0 | wrong-size: 0 | helper-reported-fail: 0`
   - every file size == catalog expanded bytes, sum == 25,721,792
   - every one of the 588 motion IDs present as a clip record
     (header u32 @ record offset 0x08 via clips-layout) in its own file
9. Deletes `bakedfile01.cak` (never staged beyond extraction).
10. Streams the 96 `.clips` + `manifest-true588.tsv` (relpath, bytes, sha256,
    asset_name) to release `oracle-bf01-true588-2026-12-20` in
    mhvnsnt/physics-playground-pwa, reusing the oracle-staged-clips-pull
    streaming uploader: skip-if-identical, refuse-overwrite, digest-checked.
    Asset name = relpath with `/` -> `__`.
11. Always wipes its workspace at the end. Concurrency group
    `oracle-clips-pull` serializes against staged-clips pulls.

Inputs: `release_tag` (default `oracle-bf01-true588-2026-12-20`),
`force_unarc` (default `false`).

## Validation done locally (no VM, no dispatch, no push)
- YAML parses (pyyaml); inputs/permissions/concurrency/runs-on/timeout asserted.
- `bash -n` passes on all 3 embedded run scripts; embedded upload python and
  extract-step python compile; `node --check` on verify JS.
- Embedded TSV/JS/python are byte-identical to the pack mirrors; TSV rows=96,
  byte sum=25,721,792, motion IDs=588; selection JSON matches TSV order.
- Verify JS mock-tested with a stub clips-layout: 96/96 files, 588/588 motions
  pass; corrupting one motion ID makes it fail naming the missing ID.
- NOT tested: unarc/planner/helper/cak-verify on the VM (bf03-proven pattern,
  adapted); planner manifest `totalFiles` key and cak-verify summary string are
  taken from pull-animit-bf03.sh exactly.

## Why this needs the browser (push evidence, no junk branch created)
- Current gh token scopes verified Dec 20: `gist, read:org, repo` — no
  `workflow` scope (`gh auth status` + `X-Oauth-Scopes` header). GitHub rejects
  creating/updating `.github/workflows/*` without it.
- Prior evidence: `~/workspace/oracle-bf01-probe/BF01-PROBE-DISPATCH-PLAN.md`
  section 3 ("API workflow edit is 403 — do not retry via API") and
  `~/workspace/top-rope-oracle-clips/MANIFEST.md` line 58 (same blocker).
- Read-only check Dec 20: physics-playground-pwa main = 2325f793;
  `.github/workflows/oracle-bf01-true588-extract.yml` does not exist yet (404).
- No throwaway branch/commit was attempted, per instructions.

## Exact parent browser steps
1. Open (creates the new file in the web editor):
   https://github.com/mhvnsnt/physics-playground-pwa/new/main/.github/workflows/oracle-bf01-true588-extract.yml
   If the filename field is empty, type `oracle-bf01-true588-extract.yml`.
2. Paste the FULL contents of `~/workspace/oracle-bf01-true588/oracle-bf01-true588-extract.yml`
   (26,704 bytes). Do not let the editor reformat; a trailing-newline-only diff
   is harmless, anything else re-check.
3. Commit directly to main, message:
   `Oracle bf01 true-588 extract: bakedfile01.cak 96 MotionArea clips (588 motions) to release assets`
4. Verify the blob:
   `gh api repos/mhvnsnt/physics-playground-pwa/contents/.github/workflows/oracle-bf01-true588-extract.yml --jq .sha`
   Expected `c2711caf8fe5f3e22cc72dabc1701b82269a0c64` (byte-exact paste).
5. Actions tab -> "Oracle bf01 true-588 extract (bakedfile01.cak -> release
   assets)" -> Run workflow on main with defaults
   (release_tag `oracle-bf01-true588-2026-12-20`, force_unarc `false`).
   (Equivalently `gh workflow run oracle-bf01-true588-extract.yml -R mhvnsnt/physics-playground-pwa`
   once the file is on main — dispatch needs no workflow scope.)
6. Watch the log gates in order: workspace wipe + df; `free_bytes >= 8000000000`;
   `cak_bytes_discovered` (~4.32GB expected, log the exact number) + `cak_magic=FDIR`;
   `plan_totalFiles= 96`; cak-verify `ok: 96 ...`;
   `VERIFY-TRUE588 files_ok=96/96 motions_ok=588/588`;
   `extracted_bytes=25721792`; `deleted /data/2k/extracted/2k26/bakedfile01.cak`;
   final `RESULT files=96 uploaded=96 skipped=0 ... total_bytes=25721792`.
7. Verify the release: tag `oracle-bf01-true588-2026-12-20` has exactly 97
   assets (96 `.clips` + `manifest-true588.tsv`); clip asset sizes sum to
   25,721,792; each asset digest matches its manifest sha256 row.
   `gh release view oracle-bf01-true588-2026-12-20 -R mhvnsnt/physics-playground-pwa --json assets --jq '.assets|length'`
8. Then downstream (separate lane): download assets locally, sha256 vs
   manifest, K26Decode + convert, dedupe vs anim26_01-56, bundle anim26_57+,
   bind recompute (588 motions / 831 records gross; net-new bound only after
   decode + move_bank_bound.py).

## Failure handling
- Disk guard abort: free VM space (deploy-vm workspace wipe route), re-dispatch
  same inputs. Do not lower the guard.
- unarc/planner/verify failure: CAK is kept on the VM for inspection; read
  `/data/2k/extracted/unarc-x01-true588.log` and the req-dir logs in the run
  output before re-dispatching. Use `force_unarc=true` only if the kept CAK is
  suspect (partial/corrupt).
- Upload failure after extraction: re-dispatch same tag — verified output
  skips extraction, identical assets skip, differing assets refuse-overwrite
  (bump the tag suffix rather than deleting assets if that ever triggers).
- Timeout: job cap 180 min, unarc cap 120 min (bf03's 2.04GB CAK took ~10 min;
  bf01 is ~2x and sits earlier in fg-01, so this should be ample).
