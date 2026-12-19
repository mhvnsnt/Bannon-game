# Oracle staged clips pull — release-asset route (2026-12-19)

## Facts
- Runners back online Dec 19: `oracle-ppp` (physics-playground-pwa, private) and
  `oracle-bannon` (Bannon, public), both on bannon-oracle-vm.
- Root cause of cancelled probes: VM disk 100% full (290G, 736K free).
  Emergency workflow freed ~380M. NEVER fill the VM disk again.
- Re-probe run 50532698747: staged
  `/data/2k/extracted/2k26-subsets/bakedfile03` = **290 .clips files,
  1,567,154,752 bytes**. Upload-artifact failed: GitHub Actions artifact
  storage quota. Clips not pulled yet.
- SSH: proxy CONNECT reaches the VM, local key is not authorized
  (Permission denied publickey, verified 2026-12-19). Tailscale not connected.
- Workflow-file writes: gh token has no `workflow` scope; GitHub connector
  app has no `workflows` permission (403 verified 2026-12-19). Editing
  `.github/workflows/*` needs the GitHub web UI (browser) or a
  workflow-scoped token. That is the one remaining step.

## Industry-standard workaround (no artifacts, no disk copy)
Stream each staged file read-only from the VM straight to a **GitHub Release
asset** in the private physics-playground-pwa repo (release storage is not
artifact quota; multi-GB releases already proven in this repo, and
clips-hq-batch in Bannon). No checkout, no tar, no copy on VM disk: manifest
only in /dev/shm, disk guard aborts under 150MB free. Asset name = relpath
with `/` -> `__`. Per-batch manifest asset carries index, relpath, bytes,
sha256, asset name. Uploads verify size + GitHub digest vs local sha256;
existing identical assets are skipped (idempotent resume, zero deletions).

Workflow ready to paste: `oracle-staged-clips-pull.yml.txt` in this folder
(YAML + bash + embedded Python syntax-validated). It replaces
`.github/workflows/oracle-staged-clips-pull.yml` in
mhvnsnt/physics-playground-pwa (current blob b6f1cae5, light probe only).

## Run plan (after workflow file lands via web UI)
1. Dispatch batch_start=0 batch_count=1 (one file first). Verify asset +
   manifest in release `oracle-bf03-clips-2026-12-19`; download locally,
   sha256 must match manifest.
2. Dispatch batches of 50: starts 0, 50, 100, 150, 200, 250 (count 50,
   last 40). Existing identical assets skip, so overlap is safe.
   Optionally batch_count=0 first for a full 290-file hash manifest.
3. Verify locally: 290 assets + manifests, total bytes 1,567,154,752,
   every sha256 matches its batch manifest.
4. Convert/bind: decode .clips banks (MotionArea/animbanks/CaeAdvanced),
   convert with top-rope/tools/rig/k26_to_universal.py, build record index
   (record -> motion -> clip hash -> exact game name or TBD, role unknown
   unless file-proven), bundle anim26_26+ under
   top-rope/assets/bundles/anim26/, land Bannon-game main, attach to Savi
   in <10MB batches, report bound-count change from 1,635/14,999.
5. Remove oracle-runner-watch cron when pull completes (or after Dec 21).

## Rejected routes, with evidence
- Actions artifacts: quota full (run 50532698747).
- Tar/copy on VM: only ~380M free, staged set is 1.57GB.
- drive-sync vehicle: sparse checkout is 1.66GB (assets/mocap/drive),
  would refill the disk; also Bannon is public.
- guard vehicle: sparse checkout ~280MB (tools/ 250MB) vs 380M free.
- SSH: key unauthorized. Connector/gh workflow write: 403 / no scope.
