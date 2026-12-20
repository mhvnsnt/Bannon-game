# Gate7 contention workaround attempt (2026-12-19/20) — interim, NOT proof

Base fb14c08. Segmented 5 own-browser NO_RENDER 320x180 interim,
full NO_RENDER x3 quiet-window retry, render-route audit/benchmark.
No stitched proof claim, movement not called fixed, no gate verdict:
no run reached the gate.

## Segmented interim (labelled, not stitched)
All 5 segments 0 frames, gatePass=false: idle-walk PAGE-CRASH 296s,
strafe-run PAGE-CRASH 158s, punch PAGE-CRASH 383s (bind never),
grapple NO-PROCEDURAL GATE FAIL 444s (ring kit not attached, refused
procedural fallback — gate working), throw-pin PAGE-CRASH 274s.
Launch contention ok each time; load spiked 35-45 mid-run, 6 OOM kills.

## Full NO_RENDER x3
Only run1 launched after 23min wait for sustained quiet; load spiked
2.99->47.60 mid-run, PAGE-CRASH 365s before capture, 0 frames.
Runs 2-3 never launched (wait budget). Contention, not code verdict.

## Render routes (owner Dec19 21:07 engine-render direction)
Verified held: Godot 4.7.2 (~/workspace/tools/godot, --write-movie/
--fixed-fps/--headless; no project.godot in repo yet, not a current
Bannon route), Blender 5.3.1 CPU, ffmpeg 8.1.2 libx264, Node 24,
Playwright headless_shell Chromium 131. Not held: GDevelop (no binary/
game.json; HTML5 export still headless_shell), Kaggle (no CLI/token on
VM; wire steps in render-routes report). No GPU on VM.
Benchmarks: ffmpeg 512x288 veryfast 90f 1.82s best (49fps); node gate
eval 1878 frames 3.5-4.8s vs browser attempts dying 107-580s pre-gate;
headless screenshot 6.5s load~6 vs 45.9s load~32.
Ranked: node NO_RENDER gate first, ffmpeg assembly, segmented headless
only inside contention gate, Blender stills, Godot --write-movie once
scene exists, Kaggle after wire+round-trip, GDevelop if authored.
Probe: tools/harness/render_routes.cjs. Detail:
docs/evidence/render-routes-2026-12-19/REPORT.md.

## Next
Serialize against other browser lanes / pause competing lanes for one
sustained window, then segmented + full x3 + rendered proof eye-check.
