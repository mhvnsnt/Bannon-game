# Render routes executed (2026-12-19/20) — node gate, ffmpeg, Godot movie, Kaggle wire

Base 7d035a0 (Gate7), merged origin 6847487 before landing. Owner
21:07 CST: stop VM-load talk, use top in-engine/open routes, fastest
verified, benchmark. This lane EXECUTED the ranked routes, not just
probed them. Movement is NOT called fixed by this lane; no gameplay
proof is claimed here.

## 1. Node NO_RENDER gate route first — benchmarked, zero browser

`node tools/harness/self_audit_gate.cjs <telemetry.json>` on the 5
existing segment telemetry files (captured 2026-12-19T13:34Z, i.e.
pre-Gate3/4/5 code; gate code = current). This is a ROUTE benchmark
and gate re-evaluation, not a current-gameplay verdict.

Load1 27-32, MemAvailable ~1.0-1.2 GB, nice -n 10, child max RSS 170 MB:

| Segment | Frames | Wall | Verdict |
|---------|--------|------|---------|
| idle-walk | 268 | 21.9 s | PASS 0/0 |
| strafe-run | 138 | 18.3 s | PASS 0/0 |
| punch | 174 | 26.0 s | FAIL 12/2 |
| grapple | 120 | 17.2 s | FAIL 14/0 |
| throw-pin | 1178 | 51.0 s | FAIL 97/4 |
| --self-test | - | 47.8 s | SELF-TEST PASS |

1,878 frames evaluated, no crash, no browser, under load that killed
every browser attempt in Gate6/7 at 107-580 s pre-gate. Even nice'd
down behind other crews the gate verdict route completes. Telemetry
streaming per frame + node eval is the crash-survivable verdict path.

## 2. ffmpeg assembly — benchmarked, eye-checked

Source: bannon-gate5-proof.mp4 (960x540, 30 fps, 563 frames, 18.8 s).
-threads 2, nice -n 5/10, load1 23-28:

| Job | Wall | Output |
|-----|------|--------|
| tile 5x3 (fps=1/2, 384px) | 110.7 s | ffmpeg-tile.png 1.3 MB |
| extract 90 frames 480x270 PNG | 71.2 s | frame-001..090.png |
| assemble 90 PNG -> mp4 30 fps veryfast | 46.8 s | ffmpeg-assembled-90f.mp4 136 KB |
| re-encode 10 s 960x540 veryfast | (killed by VM restart once, rerun completed) | 3.0 MB |

Eye-check (tile viewed): real arena/ring/referee, HUD names/life
bars/labeled buttons, idle/walk/strafe/run/punch/grapple/throw/pin
readable, no handcuff/X visible at tile scale. Defects named: mat
dark/blotchy, crowd pale blocks, referee large in pin frames, tile
black fill after frame 9 (fps=1/2 over 18.8 s). Assembly is never the
bottleneck at proof sizes; contention is.

## 3. Godot scene + --write-movie — REAL route now, proof rendered

`tools/godot-proof/` (project.godot, main.tscn, main.gd,
run_movie.sh, transcode_glb_webp.py). Real 175-joint
bannon_2k26rig.glb + viper_2k26rig.glb, HUD names/life bars, camera
orbit, models large. Labelled on screen: route proof, not gameplay.
Proof: bannon-godot-route-proof.mp4 + godot-tile.png in this folder
(960x540, 181 frames, 30 fps fixed, 6.03 s; recorded in 2m16s wall
under load1 15-29, 4% real-time; deterministic fixed-fps output).

Eye-check (tile viewed): both models textured, clean bind pose, no
crush/twist/X, grounded on platform, orbit readable across tiles.
Defects named: plain platform staging (not the 2K arena), bind pose
only (no animation in GLBs), no ropes/crowd. This proves the capture
route, not a game port.

Three real blockers found and fixed in the runner, so no lane
rediscovers them:
1. Godot 4.7 glTF importer FAILS on EXT_texture_webp textures
   ("Couldn't load image ... image/webp", import error, both GLBs).
   Fix: transcode_glb_webp.py rewrites copied GLBs' textures
   WebP->PNG (mesh/skin untouched). BANNON 1 image 83 KB->948 KB PNG,
   VIPER 3 images. Any future Godot port hits this on every
   webp-textured model in the roster.
2. --headless --write-movie crashes (dummy rendering driver,
   texture_2d_get null, signal 11). Fix: xvfb-run + --rendering-driver
   opengl3 (Compatibility), still no browser/GPU.
3. --import re-runs every launch (68-111 s under contention). Fix:
   cached-import check, FORCE_IMPORT=1 to redo.

## 4. Kaggle — credentials NOT held, exact wire state

Checked existence only, contents never read: ~/.kaggle/kaggle.json
ABSENT, no kaggle CLI, no kaggle python package, no KAGGLE env.
Owner has an account (standing direction); token is not on this VM,
so no kernel round-trip is claimed.

Wired in repo, ready the moment the token lands:
tools/kaggle-proof/{kernel-metadata.json, bannon_render_kernel.py,
wire_check.sh}. Kernel script reports GPU/ffmpeg/node on-kernel and
encodes a 90-frame route-proof movie, writes proof.json.
Exact remaining steps: kaggle.com/settings -> Create New Token ->
~/.kaggle/kaggle.json (chmod 600, never committed); set username in
kernel-metadata.json; `kaggle kernels push -p tools/kaggle-proof`;
`kaggle kernels output <user>/bannon-render-route-proof -p out`.
CLI install route: pip --target ~/workspace/tools/kaggle-pylibs
(PEP 668 blocks --user; venv has no pip on this VM).

## Ranked route order (unchanged, now executed)
1. Node NO_RENDER gate eval first — verdicts in seconds-minutes, crash-survivable.
2. ffmpeg assembly/tiles — never the bottleneck.
3. Godot --write-movie (xvfb+opengl3, webp-transcoded GLBs) for in-engine deterministic capture; grows into the port.
4. Segmented headless_shell only inside contention gate for web-build visual proof.
5. Kaggle offload after token + one round-trip proof.
6. GDevelop only if authored; Blender for stills/turntables.
