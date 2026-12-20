# Node gate is the default verdict route (2026-12-19)

Verdict first, pictures second. Every Bannon proof round gets its
PASS/FAIL from the node self-audit gate on telemetry, with zero browser
and zero render. Browser capture exists only to show the owner what the
game looks like after the verdict is known. A video is never the verdict,
and UNKNOWN is never PASS.

Why: benchmarked 2026-12-19 under load1 27-32
(`docs/evidence/render-routes2-2026-12-19/REPORT.md`), the node gate
evaluated 1,878 telemetry frames across 5 segments in 17-51 s each plus
a 47.8 s self-test, no crash, no browser, under the same load that
killed every browser attempt in Gate6/7 at 107-580 s before any gate
ran. Telemetry streaming per frame + node eval is the crash-survivable
verdict path.

## Route order

1. **Node gate (default verdict).** Seconds to a minute, `nice -n 10`,
   no browser, no GPU.
2. **ffmpeg assembly.** Frames to mp4, contact-sheet tiles, re-encode.
   Never the bottleneck at proof sizes; contention is.
3. **Godot `--write-movie`.** In-engine deterministic capture the moment
   a Godot match scene is what is being proven (route proof exists:
   `tools/godot-proof/`, proof mp4 in the render-routes2 evidence).
4. **Browser capture (visual proof only).** Segmented headless capture
   of the web build, inside the contention gate, only to produce the
   watchable proof for a verdict the node gate already gave. It also
   produces the telemetry the gate reads
   (`tools/harness/selfaudit_proof.cjs` samples the running game).
   Never run a browser just to find out PASS/FAIL.

## 1. Node gate, exact commands

Default entry point (self-test first, then every telemetry file given,
PASS/FAIL summary with timing, gate exit codes preserved):

```sh
# self-test only
tools/harness/run_gate_default.sh

# verdict on captured telemetry
tools/harness/run_gate_default.sh path/to/telemetry.json

# several segments, WARN counts as FAIL
tools/harness/run_gate_default.sh --strict seg1.json seg2.json seg3.json

# skip the self-test (only when it just ran green in the same round)
tools/harness/run_gate_default.sh --no-self-test path/to/telemetry.json
```

What it runs, each under `nice -n 10`:

```sh
nice -n 10 node tools/harness/self_audit_gate.cjs --self-test
nice -n 10 node tools/harness/self_audit_gate.cjs <telemetry.json> [--strict]
```

Exit codes (the gate's own, preserved by the wrapper; worst code wins
across files, every file still runs):

- `0` PASS: self-test and every telemetry file passed.
- `1` FAIL: self-test or any telemetry file failed the gate.
- `2` usage/io error: bad flag, missing file, gate or node not found.

The self-test is adversarial: it plants every defect class (joint
discontinuity/reset, clip phase restart, state restart, blend-weight
pops, root jumps, foot slide, facing snap, bone stretch, below-floor,
NaN joints, harness writes during capture, plus the arm/twist/ghost v2
classes) in synthetic telemetry and requires detection, plus a clean
run that must pass. If the self-test fails, no telemetry verdict from
that gate build counts.

## 2. ffmpeg assembly, exact commands

Assembly only. ffmpeg never decides PASS/FAIL. Keep `-threads 2` and
`nice -n 10` on this VM so proof assembly never starves other lanes.

```sh
# frame sequence -> proof mp4 (30 fps)
nice -n 10 ffmpeg -threads 2 -framerate 30 -i frame-%03d.png \
  -c:v libx264 -pix_fmt yuv420p -preset veryfast proof.mp4

# contact sheet tile from a proof mp4 (one frame every 2 s, 384 px wide, 5x3)
nice -n 10 ffmpeg -threads 2 -i proof.mp4 \
  -vf "fps=1/2,scale=384:-1,tile=5x3" -frames:v 1 tile.png

# re-encode / trim a proof clip
nice -n 10 ffmpeg -threads 2 -i in.mp4 -t 10 \
  -c:v libx264 -pix_fmt yuv420p -preset veryfast out.mp4
```

Benchmarked 2026-12-19 (load1 23-28, 960x540 proof): 90 PNG to mp4 in
46.8 s, 5x3 tile in 110.7 s, 90-frame extract in 71.2 s. Eye-check the
tile and the assembled mp4 frame count before showing either; ffmpeg
stops silently at the first gap in a frame sequence.

## 3. Godot write-movie, exact commands

In-engine capture for Godot scenes. The wired runner handles the three
verified 4.7.2 gotchas (WebP-texture GLBs transcoded to PNG, Xvfb +
OpenGL Compatibility because `--headless --write-movie` crashes on the
dummy rendering driver, cached import):

```sh
# default: tools/godot-proof/out.avi at fixed 30 fps, 960x540
tools/godot-proof/run_movie.sh

# explicit output and fps
tools/godot-proof/run_movie.sh /path/to/out.avi 30

# force a fresh import
FORCE_IMPORT=1 tools/godot-proof/run_movie.sh
```

Underlying command the runner executes (Godot binary is held at
`~/workspace/tools/godot/Godot_v4.7.2-stable_linux.x86_64`, not on PATH;
override with `GODOT=/path/to/godot`):

```sh
xvfb-run -a -s "-screen 0 1280x720x24" "$GODOT" \
  --path tools/godot-proof --rendering-driver opengl3 \
  --write-movie out.avi --fixed-fps 30 --resolution 960x540
```

Fixed-fps write-movie output is deterministic frame-for-frame, which is
what makes it proof-grade capture. It proves the Godot scene it renders;
it does not replace the node gate verdict on match telemetry.

## 4. Browser capture, visual proof only

- Only after the node gate verdict, only to produce watchable proof of
  the web build, segmented, inside the contention gate.
- If the browser dies under load, the verdict still stands from node;
  retry the capture, never re-litigate the verdict through the browser.
- Telemetry capture (`tools/harness/selfaudit_proof.cjs`) is the one
  browser-side step the verdict depends on, and it streams per frame so
  a crash still leaves gate-readable telemetry behind.
