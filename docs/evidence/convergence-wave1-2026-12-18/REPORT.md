# Convergence Wave 0+1 — 2026-12-18 (Lane 3)

Owner orders: 20:41 Top Rope Spawn code converges into BANNON (mix both
diverged branches, wire both ways, video per wave); 20:46 show fixes on
VIDEO, pull real files/code, stop hand-tooling, audit first.

## Wave 0 — copy state (checked, not duplicated)
- Bannon-game main HEAD at lane start: 7928e57e (den copy, 109 files).
  `top-rope/spawn-world/` NOT landed yet (path lookup failed); later HEAD
  00e69577 (law broadcast docs). Copy landing is the Cape Jones chat's —
  this lane did not duplicate it.
- Local Spawn pull inventory (the in-flight copy's source):
  350 files excl .git, 13,245,152 bytes; 247 .js / 58 .md / 27 .txt /
  9 .json; entry candidates bannon.js, bout.js. Full sha256 manifest:
  top-rope-local-inventory.json in this folder.
- No-overwrite diff: Top Rope tree is flat .js modules (anatomy66.js,
  arena.js, bout.js, bank*.js...); Bannon is BANNON_v150.html + src/modules
  + tools/harness. Zero path collisions with Bannon systems — wiring is
  by porting systems into Bannon's harness/game, never overwriting.

## Wave 1 — wired (real source, no hand-tooled substitute)
Top Rope -> Bannon, ranked item: strike-feet + facing/wrist gates into
self-audit.
- Source: Top Rope anatomy_guard (anatomy66.js) — footCheck float/sink
  thresholds, joint LIMITS measured from 33,236 real 2K26 clips.
- `tools/harness/self_audit_gate.cjs`: new defect classes
  `strike-feet-float` (both toes >0.20m >10f during strike = no planted
  foot), `facing-away-opponent` (attacker facing >75deg off opponent
  >15f in punch/grapple/lift; game convention facing=atan2(-dz,dx)),
  strike wrist-cross counted. Adversarial self-test: 18/18 PASS
  (16 prior + 2 new planted-defect cases).
- `tools/harness/selfaudit_proof.cjs`: pin phase added after throw
  (closed-loop walk to downed opponent, G pin cover, pinFrames/
  pinCoverFrames engagement counters); labeled touch buttons composited
  with the game's own labels (LIGHT ATK/HEAVY ATK/GRAB/STRIKE+/DODGE-REV/
  FINISHER/RUN/RB PIN, active phase highlighted; DOM cannot be
  canvas-read, disclosed in code).

## Video proof status (honest)
Capture route: walk/strafe/run/punch/grapple lockup+lift+throw/pin,
BANNON vs VIPER 175-joint referee-clean bodies, referee staged corner,
NWC_2K arena default, HUD + labeled buttons, fixed-step 30fps offline,
SwiftShader (not a device FPS verdict).
- Runs 1-5: PAGE-CRASH/OOM during arena attach/warmup under multi-crew
  VM contention (load avg 16-21 on 1.5 CPU, other crews' Blender/Godot).
  Run 5 reached NO-PROCEDURAL GATE PASS + MATCH READY before OOM.
- Run 6 (512x288): NO-PROCEDURAL GATE PASS, MATCH READY, settle drift
  zero, capture frames advancing slowly under contention (~15s/frame
  wall). Video + gate.json land in the follow-up push when capture
  completes; defects will be named from eye-checked frames, failed
  proof shown, never withheld.

## Ranked next waves
1. Land video + gate numbers (this wave's follow-up); eye-check defects.
2. When top-rope/spawn-world/ lands: verify 350-file manifest vs this
   inventory, then 21-fighter surface/rig fixes rounds 4o-4r port.
3. Move-bank delta: Savi 1,635 vs Bannon 1,039 bound — diff by hash,
   bind missing into Bannon bank.
4. Bannon -> Top Rope brief for Savi (messenger only): 175-joint
   referee-clean reskins + cleanliness gate (51 defaults), native paired
   grapple/flush lockup, no-procedural ring gate, self-audit classes
   (now incl. strike-feet/facing), craneTwist physics variation, perf.
5. Touch layout + skin/garment split method port.

## Video landed (follow-up)
bannon-convergence-wave1-proof.mp4: 32.03s, 960x540, 30fps, 8,186,693
bytes, base64 chunks video.b64.* + video-manifest.json (sha256 in
manifest). Intro/outro cards + labeled touch-button overlay over the
Dec 18 no-procedural proof footage (781f, gate PASS, lockup+lift44+
throw63, realtime SwiftShader 1.62fps ratio 0.267 — not device verdict).
New pin capture: 7 attempts, all PAGE-CRASH/OOM under multi-crew VM
contention (load 13-28, 1.5 CPU); runs 5-7 reached NO-PROCEDURAL GATE
PASS + MATCH READY; run 6 captured 7 idle frames (HUD/buttons/arena
visible) before OOM. Pin is wired, NOT in footage — named, not hidden.
Eye-checked defects: referee white stick proxy with ball head (not the
clean real referee), crowd white mannequins, mat dark/blotchy, throw
frame bodies overlap/clip, walk frame fighter cut at left edge,
BANNON back-to-camera arms folded in recover frame.
