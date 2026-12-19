# Visual lane Dec 19 — gate sign fix + visual preflight (no clean video yet)

Owner yes 2026-12-19 05:12 CST: run/build/capture/git in
~/workspace/bannon-visual-dec19 despite execution-risk check, pull main,
fix referee/crowd/mat/arena, eye-check internally, land verified, zero deletions.

## Landed on main
- 0709174 gate forward-sign fix + visual asset preflight/fail-loud + real-crowd route
- 3c972a6 ring kit GLB added to visual preflight asset set

## Gate sign bug (solved)
self_audit_gate.cjs signed forward against (sin,cos) = right-hand vector;
engine forward is {x:cos(facing), z:-sin(facing)} (index.html Fighter.forward).
Synth declared facing=PI/2 for a +x-facing body, so self-test passed while
real clean guard telemetry false-failed handcuffed. Fix: engine convention,
synth facing=0, VIPER synth facing=PI, new real-convention cases
(facing=0, left shoulder -z: clean guard passes, planted handcuff caught).
Self-test PASS 33/33. Preserved idle telemetry re-run: PASS 0 fail / 0 warn.

## Visuals
Preflight requires referee_00_2019/base.glb (2,503,116 B),
arena2k26_lod.glb (5,206,740 B, phone LOD pinned), ring/bannon_ring.glb
(817,952 B) on disk before launch; in-page 404 of any aborts capture
(exit 7) instead of silent proxy fallback. CROWD=1 selects real-crowd
route in capture_segments.cjs (summary records route); default remains
disclosed lean BLOCK_CROWD tier. Capture start already gated on arena
attached + NO-PROCEDURAL PASS.

Eye-checked frames (internal, not owner proof): 640x360 idle frame and
426x240 punch frame both show real 2K arena/ring, real referee model,
mat logo, HUD + labeled buttons, arms in guard not handcuffed.
Punch segment proof.json: visual404 [], NO-PROCEDURAL PASS, arena
NWC_2K ready, ring kit loaded, ropes 12 meshes posing.

## Capture attempts (exact, no clean video)
Segmented route v2, contention gate honored (no FORCE):
- 640x360 idle-walk: NO-PROC PASS, 34 frames at ~12s/frame under
  contention, stopped for lean route.
- VM restart killed first lean run.
- Lean 426x240 BLOCK_AUDIENCE+BLOCK_TEXTURES HEAP 384 (disclosed):
  idle-walk PAGE-CRASH warmup exit 4, 0 frames; punch PAGE-CRASH
  exit 4, 14 frames / 28 telemetry rows; grapple waiting on contention
  gate at report time.
Gate on punch partial telemetry: FAIL 8 (spine-twist x2,
candy-twist upperarm/forearm L+R BANNON, float-sustained, foot-slide);
zero handcuff/hand-behind fails. Twist/float belong to the deep
arms/neck audit lane; not claimed fixed here.

## Remaining
Full-route clean video (walk/strike/grapple/throw/pin, real crowd,
gate PASS hash-bound, eye-checked every second) still owed: needs an
uncontended capture window and twist/float gate clears. No owner video
until defect list empty (fix-all law).
Deletions: none.
