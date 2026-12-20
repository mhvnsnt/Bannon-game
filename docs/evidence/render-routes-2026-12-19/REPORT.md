# Render/capture routes audit (2026-12-19, owner 21:07 CST direction)

Direction: VM load/crash talk is regressing the work. Use top in-engine /
open routes (Godot, GDevelop, Kaggle, ffmpeg, node), fastest VERIFIED
route, stop slow browser contention as sole proof, benchmark.

Base: repo fb14c08 (Gate6 report). No game code edited, nothing committed
by this lane. Probe: `tools/harness/render_routes.cjs`
(`node tools/harness/render_routes.cjs [--bench] [--json]`), verified by
running an identical copy with `GAME_ROOT` pointed at this repo.

## Machine truth at audit time

- 4 CPUs, 7.8 GiB RAM, **no GPU** (no `/dev/dri`, no `nvidia-smi`).
  Every render route on this VM is CPU/software rendering, including
  Chromium SwiftShader and Godot/Blender. There is no hardware route to
  unlock here; speed comes from route choice + contention discipline +
  offload, not from a flag.
- Load during the audit: load1 swung 2.1 -> 35.9 -> 11.3, MemAvailable
  1.7-2.1 GB. That swing is the whole problem in one line: the same cheap
  command measured 1.8 s and 81 s minutes apart (below). Any benchmark or
  capture launched without a contention gate is measuring other crews.

## What is actually held (verified by running --version, 2026-12-20 UTC)

| # | Route | Status | Binary | Version |
|---|-------|--------|--------|---------|
| 1 | Node NO_RENDER gate eval on telemetry.jsonl | VERIFIED | /usr/bin/node | v24.22.1 |
| 2 | ffmpeg libx264 encode | VERIFIED | /usr/bin/ffmpeg | 8.1.2 (libx264, libaom-av1 present) |
| 3 | Godot headless --write-movie | VERIFIED binary, NO Bannon project | ~/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64 (146 MB, not on PATH) | 4.7.2.stable.official.ed1daf0bf |
| 4 | Playwright headless_shell segmented capture | VERIFIED | ~/.cache/ms-playwright/chromium_headless_shell-1148/.../headless_shell (full chromium-1148 also held) | Chromium 131.0.6778.33 |
| 5 | Blender background render | VERIFIED | ~/workspace/tools/blender-5.3.1-linux-x64/blender (not on PATH) | Blender 5.3.1 |
| 6 | GDevelop CLI export | **NOT HELD** | no gdevelop/GDevelop/gdexport on PATH, no game.json in repo | - |
| 7 | Kaggle kernels offload | **NOT WIRED** | no kaggle CLI, no ~/.kaggle/kaggle.json on this VM | - |

Also held: Xvfb/xvfb-run, Python 3.12.3 (numpy only of kaggle/playwright/
bpy/cv2 checked), Playwright ffmpeg builds in cache. Not on PATH does not
mean not held: Godot and Blender are real, current, and runnable today via
their ~/workspace/tools paths. The probe checks those paths explicitly so
no future lane reports them missing.

Honest limits per route:

- **Godot**: binary verified and `--write-movie <file>` + `--fixed-fps` +
  `--headless` confirmed in its own --help. But this repo has **no
  project.godot**; Bannon is a web build (index.html / BANNON_v150.html).
  Godot cannot render Bannon until a Godot scene/port exists. Claiming a
  Godot render route for Bannon today would be fake. It is the right
  in-engine route the moment a Godot build of the match exists, and the
  deterministic fixed-fps movie mode is exactly what proof capture wants.
- **GDevelop**: not installed, no project. Exact wire step if wanted:
  install the Linux build (gdevelop.io / github.com/4ian/GDevelop
  releases) so `gdevelop` is on PATH, then headless export is
  `gdevelop --no-sandbox --disable-update-check --run-command
  EXPORT_HTML5_EXTERNAL /path/to/game.json` (per GDevelop newIDE README,
  search-verified 2026-12-19); community alternative `npm i -g
  gdexporter` then `gdexport --in game.json --out dir`. Either way the
  export is HTML5 and still renders through headless_shell, so GDevelop
  adds an authoring/export layer, not a faster renderer for Bannon.
- **Kaggle**: owner has an account (standing direction 2026-12-09, free
  fallback for heavy renders), but on this VM there is no CLI and no
  token, so it is not a usable route yet. Exact wire step:
  `pip install kaggle`, put the account API token at
  `~/.kaggle/kaggle.json` (chmod 600, kaggle.com/settings -> Create New
  Token, never committed), verify `kaggle kernels list --mine`, then
  prove one kernel push/run/pull round-trip. Only after that round-trip
  may it be ranked as the heavy-render offload. Nobody should claim
  "render it on Kaggle" before that proof exists.
- **Blender**: verified, CPU-only here. Right for model stills/
  turntables (`blender -b file.blend -o out -f 1`), wrong tool for match
  capture. Its --version probe alone took 10.8-12.6 s under load.

## Benchmarks (cheap routes, contention stated, not cherry-picked)

ffmpeg encode, testsrc2, libx264, -threads 2:

| Case | Wall | Rate | Load context |
|------|------|------|--------------|
| 512x288 veryfast, 90f (3 s @30) | 1.82 s | 49 fps | load falling |
| 512x288 veryfast, 90f, repeats | 2.91 s / 4.75 s / 5.30 s / 5.60 s | 31 / 19 / 17 / 16 fps | load1 11-36 |
| 512x288 ultrafast, 90f, nice -n 10 | 81.15 s | 1.1 fps | load1 31.6 (contention outlier, kept on purpose) |
| 1280x720 ultrafast, 90f | 2.15 s | 42 fps | load falling |
| 150f encodes (5 s @30), 4 cases total | 46 s for all four | - | load1 8.6 -> 27.8 during |

Node gate eval on existing telemetry (proof-deepaudit-segments, 5
telemetry.jsonl, 1,878 frames, 11,152,276 bytes, phases settle..pin):
full parse + phase count **3.52-4.75 s** across three runs under load1
11-36. That is the entire gate-evidence re-evaluation cost with zero
rendering. Compare Gate6: rendered/NO_RENDER browser attempts died at
107-580 s under the same contention without reaching the gate.

Headless shell launch: --version 0.82-1.9 s; blank 512x288 screenshot
6.5 s at load1 ~6, **45.9 s at load1 ~32**. Browser launch itself is
cheap; browser rendering of the game under contention is the cost, which
is why capture stays segmented + contention-gated
(docs/evidence/capture-route-2026-12-19) and never sole proof.

Version probes: godot 0.40-1.08 s, node 0.19 s, ffmpeg 1.92 s,
headless_shell 0.82-1.9 s, blender 10.8-12.6 s (all under load).

## Ranked route order from now on

1. **Node NO_RENDER gate eval first, always.** Seconds, crash-survivable
   telemetry already streams per frame. Logic/gate verdicts come from
   this, not from watching a render.
2. **ffmpeg** for assembling frames/contact sheets. Encode is never the
   bottleneck at proof sizes; keep -threads 2 so it does not add to
   contention.
3. **Segmented headless_shell capture** (existing capture_segments.cjs)
   only inside its contention gate, one segment per process, for the
   visual proof video. Quiet bar from Gate6: load1 <= 8 and
   MemAvailable >= 2 GB sustained.
4. **Blender background** for model/attire stills and turntables.
5. **Godot --write-movie** the day a Godot match scene exists:
   deterministic fixed-fps in-engine movie, no browser, no SwiftShader
   page lifecycle. Until then it is verified-but-unusable for Bannon.
6. **Kaggle offload** after the CLI+token+round-trip wire step above;
   that is the real answer to "heavy render vs shared VM" because it
   leaves the VM entirely.
7. **GDevelop** only if a GDevelop project is ever authored; it does not
   speed up rendering this web build.

## What this lane did not do

No installs, no downloads, no logins, no game-code edits, no commit/push.
Kaggle token placement and any Godot port are owner/parent decisions;
the exact steps are above and encoded in the probe output so no lane has
to re-derive them.
