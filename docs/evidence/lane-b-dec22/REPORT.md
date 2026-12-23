# BANNON lane B — route wrist discontinuity + arena in-game shot + build manifest (2026-12-22)

Base: main 5d1c1ce at lane start (lane A PR #13 merged during lane; no file overlap).
Engine: Godot 4.6.stable headless/Xvfb, fixed-fps 60, 960x540.

## 1. Route discontinuity — root cause + fix
Lane5 FAIL was not wrist-only: at route f69 (grapple blend) and f221
(punch blend) EVERY major joint rotated ~143 deg in one frame, hips
position near-stationary. Attacker paired clips carry J_Root at
180 deg yaw, q ~= (0,1,0,+-eps), blended from idle identity.
_apply_blended decided the quaternion hemisphere flip from
qa.dot(qb) every frame; that dot is the eps, so when the clip root
w crossed zero (f69/f221) qb stopped being flipped and the slerp
reversed direction mid-blend. Godot Quaternion.slerp also flips qb
internally when qa.dot(qb) < 0, undoing any external alignment
(measured: signed qb y=-1, slerp out y=+0.59).

Fix (tools/godot-proof/main.gd _slerp_continuous, used by
_apply_blended and match.gd last_pose capture): freeze the qb sign
decision at blend start (alpha reset), keep it for the whole blend,
manual slerp of the signed pair. Probes (blend-end nominal,
measurements) pass commit=false so they never seed the decision.
Gate thresholds unchanged.

## Gates (honest)
- ROUTE GATE: PASS x3 reproducible (1 distinct frame hash
  71ce1c5120afae46) — 973 frames, jump 0.3565 m (was 1.0072),
  rot 33.43 deg (was 145.69), stretch [0.9794,1.0015], cuff [0,0],
  contact punch 0.1895 / grapple 0.2141 / throw 0.0414,
  arena_flat 0, crowd 64, referee in-frame 1.0.
- MATCH GATE: PASS — 6290 frames, jump 0.601 m, rot 50.2 deg,
  stretch [0.9771,1.0017] (metrics identical to lane5 baseline).
- CONTROLS GATE: PASS. ORBIT GATE: PASS match (camSwing 3.39 deg)
  and route (camSwing 5.0 deg, blendChordDevMax 0.028 m).
- ARENA SHELL WEB GATE: PASS flat_visible=0, 325/325 textured prims.

## 2. In-game arena screenshot (lane2 owed)
arena-ingame-faceoff.jpg + arena-ingame-grapple.jpg: frames from the
Godot route movie (write-movie, Xvfb), eye-checked — textured bf01
arena shell/truss/titantron, barricade, ring kit, rainbow crowd,
referee, fighters faceoff + collar-and-elbow tie-up, HUD/caption.
Honest limit: this is the Godot proof in-game; a web-loader
(BANNON_v150.html) in-game screenshot is still owed (browser capture,
not done in this lane). Crowd pastel/solid tint defect still visible.

## 3. build_web manifest 6 missing modules
BANNON_MENDO_REGISTRY/SURFACES/VARIANTS/REVERSALS/TIRED +
BANNON_WE_LOGIC_PILOT were on disk in src/modules but absent from
manifest.json and absent from the dist — dead code, and
build_web.cjs --check refused on the unlisted modules. All six are
self-contained IIFE pure APIs (window export only, selfTest PASS in
Node, node --check green; VARIANTS reads SURFACES so it is ordered
after it). Appended to manifest after BANNON_ARENA_2K26 and
byte-exact hand-spliced into BANNON_v150.html + index.html +
public/index.html at the end of the inlined module block (before
BANNON_RULES), the established ARENA pattern. Parity OK (mirrors
byte-identical).
Honest limit: build_web --check still RED, now at the next stage —
"BANNON_v150.html IS STALE", committed 146777 lines vs fresh build
146682, first difference line 266. That src/dist desync is
pre-existing and unrelated to these 6; a fresh build would delete
shipped dist-only work, so it was NOT run. reconcile_src_dist.cjs
is the owed fix, separately. Nothing calls the 6 APIs in the shipped
game yet; in-browser/device behaviour not verified.

Deletions: none.
— Muse Cape (lane B)
