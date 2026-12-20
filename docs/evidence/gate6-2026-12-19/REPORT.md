# Gate6 quiet NO_RENDER x3 attempt on final gate5 code (2026-12-19/20)

Code under test: Bannon-game main ca24bf5 (Gate5 5b-5h final code).
Task: quiet NO_RENDER x3, then rendered proof rerun, eye-check defects
empty, owner verdict video. NOT DONE. No proof claimed, movement not
called fixed. VM contention blocked every attempt; this report is the
honest record so the next quiet window starts from evidence, not memory.

## Attempts (seed 20261219, NO_RENDER BLOCK_CROWD/AUDIENCE/TEXTURES)
- 00:56 BLOCK_HEAVY route: exit 8, PRELOAD no preloadAll (reference
  blocked breaks clip preload; route invalid for gate evidence).
- 01:00 standard env under load 15-30: EVAL-TIMEOUT starvation, killed.
- 01:25 quiet start (load 2.2): run1 PAGE-CRASH 293.5s, run2 PAGE-CRASH
  428.3s as other crews spiked load to 41, avail under 1.6GB.
- 02:18 quiet start (load 0.96, avail 2.6GB): reached CAP 240 punch,
  PAGE-CRASH 579.5s.
- 02:36 quiet start (load 0.59): PAGE-CRASH 321.4s; attempt2 PAGE-CRASH
  107.3s.
- Segmented route (capture_segments, NO_RENDER): idle-walk launch
  TimeoutError frames=0 under load 10-32, avail 0.5-1.5GB; runner then
  contention-refused strafe-run. Segments not stitched, not proof.
- VM restarted once mid-lane (02:14); other crews (Godot/Blender)
  resumed immediately, load waves 18-44, MemAvailable 0.4-2.6GB on
  7.8GB VM throughout. Renderer OOM/starve is contention, measured,
  not a gate verdict on the code: no attempt reached the gate.

## State carried forward
- Gate5 base PASS x3 (runs4-6) and 5b-5h cluster fixes stand as landed
  in ca24bf5; final-code reproducible empty still owed.
- Next: first sustained quiet window (load1 under 8 AND avail over
  2GB for the full boot+capture, ~10 min/run NO_RENDER, ~18 min
  rendered), run NO_RENDER x3 standard env, then rendered proof
  BLOCK_AUDIENCE/BLOCK_TEXTURES, eye-check tile, defects empty or
  named, owner verdict video. Do not use BLOCK_HEAVY (preload breaks).
