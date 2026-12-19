# Capture attempts this lane (2026-12-18 night, VM contention)
1. Full arena selfaudit_proof (640x360): official match reached, arena
   attach PAGE-CRASH/OOM at 455s (load 23-35, other lanes). Exit 4.
2. BLOCK_HEAVY 480x270: frame 0 EVAL-TIMEOUT (240s) under load; FATAL.
3. BLOCK_HEAVY+NO_RENDER telemetry: route reached CAP 180 walk
   (60Hz telemetry, jointQuats sampled; idle wrists forward/out in
   guard, not cuffed), frame 188 EVAL-TIMEOUT + OOM kill. No gate
   verdict from partial route; not claimed as proof.
Fix/gate landed on main in 8ad80fd (sibling integrator, same wave);
this folder adds FK60 pelvis/run calibration + weight/chain audit.
Video proof: evidence commit on 8ad80fd code (armfix-universal folder)
or re-run selfaudit_proof on an uncontended VM; harness now retries
frame eval x3 and logs CAP summary instead of telemetry MBs.
