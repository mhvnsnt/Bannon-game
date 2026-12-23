# Oracle-staged 2K26 material — pull attempt (2026-12-14)

## What is staged (verified from handoff doc)
- Source doc: `mhvnsnt/WWE-2k-repo` main
  `assets/reference/wwe2k26/bf03-clips-handoff.md` (lane k5, 2026-11-22),
  copied here as `bf03-clips-handoff.md`.
- Staged on VM `bannon-oracle-vm` under
  `/data/2k/extracted/2k26-subsets/bakedfile03/`:
  **290 .clips paths listed** (counted from the doc: 219 Animation/Acts,
  40 animbanks, 31 CaeAdvanced). Doc counts: 62 already staged + 228 pulled
  (~190 MotionArea + ~38 animbanks); 3,310 clips unblocked from
  "bank not extracted".
- Complete source on VM: `/data/2k` 118.8 GB; fg-01.bin 61.9 GB is the
  streaming extraction source for MirrorMoves.jsfb (stored 460 B /
  expanded 1,356 B, not in any repo checked).
- Local disk: 56 GB free of 150 GB — staged .clips subset fits easily;
  fg-01.bin does not, extraction must stream on the VM.

## Access found
- VM public host is recorded in Bannon repo docs (CLAUDE.md /
  HANDOFF_CURRENT_WORK.md): Oracle Always-Free A1 (arm64), machine name
  `bannon-oracle-vm`, self-hosted GitHub runner `oracle-bannon` runs on it,
  nginx serves the game over HTTP — **VM confirmed up** (HTTP 200,
  2026-12-15 00:18 UTC).
- No SSH user, key, host alias, or tenancy details anywhere checked:
  `~/.ssh/` holds only this machine's default keypair, no config;
  Secure Vault has no Oracle login; memory 2026-12-11 records access
  remains with the other crew ("key in" was their job, Dec 9 broadcast).

## Access attempted from this machine
- Direct SSH to the VM (ubuntu/opc/root, BatchMode): connection reset by
  the egress proxy — SSH egress from this VM is blocked.
- SSH via proxy CONNECT: timed out, no tunnel.
- Tailscale: not connected; joining needs user approval (not done).

## Exact missing access (one of these unblocks the pull)
1. SSH user + authorized key for `bannon-oracle-vm` **plus** an egress
   route for SSH from this machine (proxy CONNECT to port 22 currently
   refused/timed out), or
2. Tailscale join approval + VM on the tailnet (SSH then rides the
   tunnel proxy), or
3. A GitHub Actions job on the self-hosted `oracle-bannon` runner that
   tars `/data/2k/extracted/2k26-subsets/bakedfile03/` (290 files) and
   extracts MirrorMoves.jsfb from fg-01.bin streaming, uploading both as
   artifacts/repo landing — runner already lives on the VM, no SSH needed.
   Note runner disk was reported full Dec 13 (6 MB free); free space first.
4. The other crew (Claude) pulling it — they hold the key per Dec 9/11 records.

## Not done
- No files pulled (no access route). No repo pushes, no Savi message,
  no repo toolchain run locally. MirrorMoves.jsfb not extracted.

## GitHub Actions route check (2026-12-14 18:21 CST)
- Bannon runner `oracle-bannon` labels [self-hosted, Linux, X64, oracle, bannon]: **OFFLINE** (gh API). Queued self-hosted runs piling up Dec 14; keepalive queued since Dec 14 06:40Z. No existing workflow tars/uploads staged .clips. Closest: `vm-belt-recon.yml` read-only list/count on [self-hosted], last success Dec 6; `deploy-vm.yml`, `emergency-disk-check.yml` (growpart/cleanup, do not dispatch blindly), `drive-sync/keepalive/deploy` on [self-hosted, bannon].
- WWE-2k-repo / Bannon-game: no root .github/workflows, no runners. XXXSL: no runners.
- physics-playground-pwa runner `oracle-ppp` labels [self-hosted, Linux, X64, oracle]: **ONLINE**, but its ci/deploy workflows require label `physics-pwa` which the runner does not carry (runs queued/cancelled Dec 12). Host identity unverified (RUNNER_DISK_FIX.md: may not be bannon-oracle-vm; disk-full failures Dec 5).
- Prepared, NOT pushed: `oracle-staged-clips-pull.yml` in this folder. runs-on [self-hosted, oracle]; hostname/df/staged-dir checks, aborts if wrong host or free space < staged size + 2 GiB; read-only tar of 290 .clips to runner temp, sha256 + list, upload-artifact 7d; MirrorMoves only reported if already present, no toolchain run. YAML validated.
- Push blocker: gh token scopes gist/read:org/repo (no workflow scope); connector cannot write .github/workflows (per vm-belt-recon header). Landing it needs browser/web-UI push or workflow-scoped token. Correct home Bannon (runner offline) vs physics-playground-pwa (runner online, host unverified, cross-repo) is parent/owner call.
