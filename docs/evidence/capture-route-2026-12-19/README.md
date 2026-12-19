# Capture route v2 (2026-12-19) — why full-route capture kept dying, and the segmented route

Owner law in force: fix all defects before showing; no partial/broken video
as deliverable. This doc is the internal route fix, not proof footage.

## Measured root causes (13 attempts, CAPTURE_ATTEMPTS.md + capture logs)

1. **Realtime boot rendered through the whole load.** `REALTIME_BOOT=1`
   meant SwiftShader rendered the menu/arena/entrance continuously:
   `renderMsEma` 8,148–10,847 ms/frame, `frameMsEma` 93,859 ms, arena-wait
   evals starving in 36 s timeouts, first capture frame 211 s wall, arena
   attach OOM `PAGE-CRASH` x5. The game already ships the designed load
   route — `?capture=loadpause` pauses render/sim at boot but leaves timers
   real (model-load sequencing is timer-driven; virtual clock installs on
   first `BANNON_CAPTURE.step()`). The harness never used it.
2. **Heap cap 384 MB** (`--max-old-space-size=384`) crashed the renderer
   during GLB/clip parse. Set to 640 (`HEAP_MB` env; 1024 let the renderer grow into system OOM under contention, measured 2026-12-19).
3. **One process, full route** (~1,000+ frames idle→pin) under VM
   contention (load 20–61, 7.8 GB RAM, other crews' Blender/Godot) meant
   peak memory + wall time were maximal exactly when the VM was saturated.
4. **Telemetry held in RAM** and written only at the end: a crash lost the
   whole run's gate evidence. 3x240 s eval retries per starved frame.

## Route v2 (landed in tools/harness/)

- `selfaudit_proof.cjs`: `BOOT_MODE=loadpause` default (`realtime`/`pause`
  still selectable, disclosed in proof.json); `SEGMENT=` one of
  `idle-walk | strafe-run | punch | grapple | throw-pin | full` with
  disclosed staging gap + hard frame cap (260/340/160/560/900/1400);
  telemetry streams to `telemetry.jsonl` per frame (crash-survivable);
  `FRAME_WALL_MAX_MS` watchdog aborts a starved segment cleanly (exit 6,
  telemetry preserved) instead of retry-hanging; Chromium extensions/
  background-networking/sync off, one renderer process, muted;
  `FRAME_Q` jpeg quality (0.82); `BLOCK_CROWD=1` tier blocks crowd/reference/standalone textures while 2K arena+ring+fighters still load and the no-procedural gate still must pass (disclosed in proof.json); headless-shell discovery across installed
  Playwright builds. Gate v2 + cleanliness + no-procedural gate unchanged;
  engagement asserted per segment (lockup+lift for grapple/throw-pin/full,
  plus pinCover for throw-pin).
- `capture_segments.cjs`: runs each segment in its **own node+browser
  process**, gates on contention before every launch (`MAX_LOAD1=12`,
  `MIN_AVAIL_MB=2500`, waits up to `WAIT_MIN=20`, refuses with evidence —
  exit 5 path — rather than launching into a saturated VM; `FORCE=1`
  overrides and is disclosed), per-segment timeout, cooldown between
  segments, `summary.json` with exit codes, frame counts, gate numbers and
  telemetry/mp4 sha256 per segment. Partial segments are never stitched
  or presented as proof.

## Run

```
node tools/harness/capture_segments.cjs            # all 5 segments
node tools/harness/capture_segments.cjs grapple    # one segment
VIEW_W=512 VIEW_H=288 node tools/harness/capture_segments.cjs punch
```

Full-route single-process capture remains available
(`SEGMENT=full node tools/harness/selfaudit_proof.cjs`) for an
uncontended machine; on this VM the segmented route is the standard.

## Honest limits

- Segment staging gaps are disclosed harness staging (same class as the
  existing staged-once placement); no harness writes during capture.
- A segment PASS is gate evidence for that segment only. The assembled
  full-route proof video is still owed and must not be claimed from
  segments alone.
- Contention gate refusing to launch is correct behaviour, not a failure
  to hide: summary.json records load/MemAvailable at refusal.
