# BANNON — the slimmed BANNON rebuild

**This repo (`mhvnsnt/Bannon-game`) is the slimmed BANNON rebuild:** the playable BANNON wrestling game — its code plus the converted assets the game actually loads — rebuilt lean so pushes and builds work again. The full 100+ GB library lives in the archive repo `mhvnsnt/Bannon` (over GitHub's 100 GB quota, kept untouched; nothing deleted). That library is meant to be IN the game, so it is wired in here piece by piece, each piece proven in the running game before it counts.

- **Play:** serve this folder over HTTP and open `BANNON_v150.html` (e.g. `npx http-server -p 8080 .`). Build gate: `node scripts/build_web.cjs --check`.
- **What the build uses vs. what is still in the archive:** `node scripts/asset_usage_report.cjs` (counted from disk, not estimated). Status of each round: `docs/WIRING_ROUNDS.md`.
- **Which characters work:** `node tools/harness/roster_sweep.cjs --out <dir> --all` boots the game, puts each wrestler in a real match and measures the drawn body (real GLB bound, standing on the mat, animating, shaded) with a close-up screenshot per wrestler.
- **Play it like a phone:** `node tools/harness/phone_play.cjs --out <dir> --skip` taps the real on-screen controls.
- Decision log for the split: `docs/REPO_SPLIT_LOG_2026-12-13.md`. Top Rope (the Spawn game) lives in `top-rope/`.

---

# BANNON

A wrestling game inspired by the "Off The Top Rope" book series, drawing on
MDickie's wrestling sim games, WWE games, and Steve Masson's Neckbreaker /
Visceral Pro Wrestling active ragdoll physics work.

## What this is

BANNON is a single-file, browser-based 3D wrestling engine built with Three.js
(`index.html` / `BANNON_v150.html`), currently packaged as an Android app via a
Kotlin WebView wrapper (`com.bannon.game`). Development is active and ongoing.

## Status

BANNON is being built natively in Unreal Engine 5 (C++), under `unreal/`.
This is the primary, actively developed version of the game, targeting a
real installable mobile app (Android/iOS).

The original Three.js/HTML build (`index.html` / `BANNON_v150.html`) is kept
as a legacy/retro mode — a nostalgia arena and model option inside the game,
not the main experience.

## License

All rights reserved. See LICENSE.md. This repository is public for
development/reference purposes only — no license to use, copy, modify, or
distribute any part of it is granted.

## Repository housekeeping note

This repo previously had a COPYING.txt (GPL-3.0) file and README content
belonging to an unrelated third-party project (a Unity ML-Agents grid-sensor
tool) that was accidentally included via a dropped-in archive. That content
has been removed — it was never integrated into BANNON and does not apply to
this project.

## Chimera build and mod (owner direction, 2026-12-14)
BANNON and Top Rope are one WWE 2K26 + Wrestling Empire chimera build and mod, kept parallel. Read docs/CHIMERA_MOD_DIRECTION.md and top-rope/docs/OWNER_DIRECTION.md before any work.
