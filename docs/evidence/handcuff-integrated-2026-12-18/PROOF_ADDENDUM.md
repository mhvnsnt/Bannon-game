# Handcuff integrated proof — addendum (2026-12-19)

Full-route integrated proof video produced on main d9893bf (handcuff
integration 856b0b4 + arm/twist/ghost evidence). NOT a gate PASS claim:
NO-PROCEDURAL PASS, self-audit/handcuff gate FAIL with defects named
below. Owner verdict owed; do not show as fixed.

## Run (exact)
OUT_DIR=proof-integrated ARENA_WAIT_MS=900000 NOPROC_WAIT_MS=900000
HEAP_MB=384 SKIP_REALTIME=1 BLOCK_AUDIENCE=1 BLOCK_TEXTURES=1
VIEW_W=426 VIEW_H=240 node tools/harness/selfaudit_proof.cjs

Lean routes disclosed: BLOCK_AUDIENCE + BLOCK_TEXTURES (new harness
envs, default off; real 2K arena + ring kit + fighters still load,
NO-PROCEDURAL gate still enforced). Crowd absent in video (seat blocks
only) and standalone textures aborted — crowd-dressed claim does NOT
stand for this run. Full route attempts this session: 640x360 crashed
arena-wait/OOM, 640x360 NO-PROC PASS 367.5s then PAGE-CRASH warmup,
640x360 BLOCK_AUDIENCE NO-PROC PASS then crash frame 6, 480x270 lean
both reached lift frame ~470 then PAGE-CRASH. Successful run above:
704 frames, 30fps fixed-step video / 60Hz audit, 23.47 game-seconds,
960x540 encode, wallMsPerFrameAvg 2695, phases idle/walkAway/walk/
strafe/strafeBack/runAway/run/settle/punch/recover/walk2/grapple/
lift/throw/pinWalk/pin, HP 10000/9000 -> 9741/7653.

## Gate numbers (measured, gate.json/proof.json in this dir)
- NO-PROCEDURAL GATE PASS [] (arenaReady true, NWC_2K, official true)
- ENGAGEMENT lockupFrames 1, liftFrames 44, throwDownFrames 34,
  grapplePresses 1, pinFrames 121, pinCoverFrames 37 — ENGAGED
- CLEANLINESS telemetry PASS, GLB PASS both bodies (175 joints)
- SELF-AUDIT GATE FAIL: 128 fail events, 2 warn. Kinds (95 listed):
  handcuff-pair-pelvis BANNON 9 / VIPER 2, hand-behind-torso 8/2,
  handcuff-outside-grapple 1/1, handcuff-chest-outside-grapple VIPER 1,
  candy-twist upperarm/forearm/thigh both bodies ~44, joint-
  discontinuity BANNON 9 / VIPER 2 (ropelean head/neck/wrist),
  below-floor VIPER 3, spine-twist BANNON 1, root/model-jump VIPER 1/1.
  First fail frame 3 idle: wristPelvisFwd L=-0.09 R=-0.12 sustained.
- Evidence binding: telemetrySha256
  c69deb9859963170b0f9ad2fb594aeb66c346a72e457ec1632cdc243fa6866bd
  (1408 telemetry frames), mp4Sha256
  5e40f93d9fb0167f835a8a02e711bb53475257d1f64d2d3d54995260db06da6f,
  commit d9893bf3523fcb33056f42b76925a6021bbbf0cc.

## Tile eye-check (tile.png, frames 10/120/180/260/360/445/470/510/600)
Bodies large, HUD names/bars/labeled buttons/captions readable, real
arena + referee visible, mat dark with logo readable. Arms at sides in
idle (slightly behind pelvis per gate), swinging walk, forward punch,
engaged collar-elbow/lift/throw, pin cover — no X-cross or cuffed-
behind-back pose visible in tile, but gate-measured handcuff/twist
fails above stand as defects. Crowd absent (lean route, named).

## Files
- proof.mp4.b64.00..04 — base64 chunks of the 19,889,492-byte mp4
  (cat proof.mp4.b64.* | base64 -d > proof.mp4; sha256 above).
- tile.png, gate.json, proof.json.
- Local copies: ~/workspace/bannon/bannon-handcuff-integrated-proof.mp4
  + bannon-handcuff-integrated-tile.png.

## Defects / next
1. Handcuff-pair/hand-behind at idle frame 3 + candy-twist both bodies:
   fix lane must clear gate to 0 before owner showing (fix-all law).
2. Ropelean joint discontinuity (head/neck 0.17-0.20m/frame).
3. Full-route (crowd+textures) capture still owed on quiet VM.
Deletions: none.
