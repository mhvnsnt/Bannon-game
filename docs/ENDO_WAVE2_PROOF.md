# M-Endorphin Wave 2 proof — Dec 15, 2026

Video: `proof/m-endorphin-wave2-spear-clothesline-proof.mp4`
(h264, 960x540, 24fps, 17.6s, faststart, ffprobe-verified)

What it shows, in order:
1. Real 2K26 arena (`arena2k26_lod.glb`) wide shot, ring, both real
   game models (BANNON_rigged, VIPER).
2. Spear 4 (`motion_42596`) — both bodies driven by the real 2K guide
   IK targets from the 85-guide registry, facing corrected.
3. Clothesline 14 (`motion_42556`) — same generic guide pipeline,
   models swapped attacker/defender.
4. Spear 4 sell variant — same source core, defender yaw + slide
   physics variation on top.
5. Spear 4 again with the source skeleton (green) behind the bodies,
   side-by-side check against the retail guide.

Capture route note (plain): the in-game desktop capture route was
attempted first (scripts/endo_wave2_capture.cjs, owner go-ahead
18:27 CST); the headless browser binary was swept off disk mid-run
and re-download is denied in this background session, so proof was
rendered headless in Blender from the same real arena GLB, same real
rigged models, and the same registry guide data
(scripts/endo_wave2_render.py). The in-game guide-IK brick itself
(BANNON_ENDORPHIN, landed interim 96d53f6) still needs its in-browser
eye-check on a machine with a browser; this video proves the guide
data drives both real bodies through the real moves.

Batch check over all 85 guides: docs/ENDO_WAVE2_BATCH_CHECK.md
(checked 85, passed 69, failed/flagged 16; paired 34, single 51).
