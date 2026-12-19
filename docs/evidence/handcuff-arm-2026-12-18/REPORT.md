# Handcuff arm root cause + fix — 2026-12-18

Owner Dec 18 17:30: arms still swapped/twisted, cross behind back like
handcuffs in the no-procedural proof; fix industry/WWE 2K26 way, then
animations clean; pull M-Endorphin help. Addenda 17:35/17:39 (corrected):
everything M-Endorphin that fixes/corrects animations stacks onto Bannon
models (missing/broken/all animations, cleaner source mapping/mechanics);
Bannon characters do NOT go into M-Endorphin; M-Endorphin procedural
models/ring do NOT come to Bannon. Coordinator documents verbatim in
AGENT_COMMS/repos.

Base: Bannon-game origin/main 3c2d523. Lane branch lane/handcuff-arm-dec18,
local commit only.

## Root cause (measured, not guessed)

Not swapped sides, not skin weights, not clip channel mapping, not pole
vectors. **Bind/rest translation mismatch from the referee-clean reskin.**

- Weights/bind audit (`tools/harness/arm_weight_audit.py`, new): BANNON and
  VIPER 175-joint GLBs — 0 wrong-side arm-dominated verts, 0 cross-side
  weight mass, weight sums exact, IBM vs bind error 0.0000, chains
  J_Wrist<-J_Elbow<-J_Shoulder<-J_Clavicle<-J_Chest correct both sides.
  Helper/twist bones parented correctly (H_Bicep under J_Shoulder,
  H_Elbow_tw under J_Elbow) and carry real mass.
- Node TRS diff vs referee `base.glb`: rotations identical on all 186
  nodes; 70 nodes differ in local TRANSLATION. Referee segment offsets sit
  on bone +X (J_Elbow_L t=(0.282,0,0), J_Wrist_L t=(0.281,0,0)). The
  reskin solved translations to the source body's arms-down bind
  positions: BANNON J_Elbow_L t=(0.172,-0.159,0), J_Wrist_L
  t=(0.120,-0.200,0.018) — offsets bent ~43-59 degrees off +X.
- 2K26 clip rotations are absolute local rotations authored for the
  referee hierarchy (conv q=(x,-y,-z,w) verified: idle clip conv matches
  referee rest on hips/clavicle/leg). Rotating bent offsets folds the
  wrists behind the pelvis at centre = handcuffs. Leg offsets stayed near
  +X, which is why walking/running read good (owner verdict) while arms
  cuffed in idle/walk/run/recover frames of the no-procedural proof.
- Offline FK (`tools/harness/arm_fk_audit.py`, new; game sampling exactly),
  BANNON idle f60 before: wristL fwd -0.08 lat -0.02, wristR fwd -0.13
  lat +0.03 (chest frame), elbows fwd -0.08/-0.09. Walk f120 wristL fwd
  -0.37. Run wrists lat -0.01/+0.10 (crossed to centre). The old gate
  passed this: deep-X needed |lat|>0.12 crossed, limb-behind needed
  wrist fwd <-0.25 — handcuffs at centre/behind -0.1 were invisible to it.
  The old limb guard likewise only triggered at wrist fwd <-0.20.

## Fix (source-exact hierarchy, M-Endorphin mechanics)

1. Engine 2K rig adapter (`BANNON_v150.src.html`, rebuilt html + index):
   `RIG_2K_TNORM` at bind — every clip bone's local offset takes the
   referee direction at the body's own segment length (angle guard 2deg:
   genuine 2K bodies are a no-op), then `skeleton.calculateInverses()` so
   the mesh is unchanged at bind and follows the source skeleton under
   clips. Universal rig2k/roster, no BANNON/VIPER special case, locomotion
   untouched (leg directions already near +X; ankle FK y 0.14 -> 0.08 =
   rest height). `window.RIG_2K_TNORM=false` disables.
2. `tools/model_diag/reskin_to_2k26.py`: future reskins emit template
   offset direction at body segment length for all J_ bones (IBM already
   inverse(newW), bind skinning stays exact) — correct at source.
3. ANIMFIX v1.8.2 limb guard safety net: both-wrists-cuffed detection
   (same definition as gate) pulls each wrist to just forward of the
   chest plane, capped 0.18m, grapple states excluded — authored holds
   untouched, no blanket change to source-correct grapple poses.

FK after (BANNON): idle f60 wristL fwd +0.11 lat +0.29, wristR fwd +0.13
lat -0.25 (guard stance); walk f120 contralateral swing wristL fwd -0.12
lat 0.00 / wristR fwd +0.19 lat -0.32; run wrists fwd +0.07/+0.03 lat
+0.18/-0.13; jog fwd +0.13/+0.01. Full-clip handcuff frame counts
(fk-audit.txt, BANNON and VIPER identical): idle 272/281 -> 0, walk
5/60 -> 0, jog 35/59 -> 0, run 19/38 -> 0, strafe 11/32 -> 0, stance
45/138 -> 0. Idle wrist fwd median -0.10 -> +0.11, lat-out median
-0.02 -> +0.28.

## Permanent HANDCUFF gate

`tools/harness/self_audit_gate.cjs`: every frame, both fighters —
handcuff = both wrists fwd <-0.02 (chest plane), below chest-0.15, and
centre/crossed (latL<0.02 & latR>-0.02, or wrist dist<0.25 with both
|lat|<0.15). Thresholds justified vs FK above (broken -0.08/-0.13 lat~0;
fixed +0.11/+0.13 lat +-0.27; referee bind lat +-0.73; one-arm hammerlock
cannot trip a both-wrists rule). Grapple states counted by state, not
failed; outside grapple >2 frames fails `handcuff-outside-grapple`.
Stats add handcuff/handcuffByState/handcuffOutside/wristFwdMin.
Adversarial self-test: planted handcuff FAILS, guard-stance wrists pass,
all 18 cases PASS.

## Verification state / defects remaining

- Gate self-test PASS (18 cases). Build parity: build_web --check PASS,
  index.html == BANNON_v150.html (md5 match), brick verbatim in src.
- In-game telemetry/proof run NOT completed this lane: VM load ~37 from
  parallel lanes; the BLOCK_HEAVY run died at frame 0 after ~240s
  (browser closed by timeout, renderMs EMA 8.1s). Coordinator/integrator
  must run selfaudit_proof on the integrated branch and eye-check tiles
  for handcuffs before calling it fixed in game; FK + gate numbers above
  are the lane evidence.
- Helper/RBF bones (H_Pec/H_Bicep/H_Elbow_tw) still hold rest local
  rotation under clips (2K26 pose-drives them); rigid follow may still
  read as some arm twist under extreme shoulder rotation. Not the
  handcuff cause; next lane candidate.
- Roster GLBs already shipped keep bent translations on disk; runtime
  TNORM corrects every rig2k body at bind, reskin tool fixed for future
  exports. Re-exporting the roster is optional cleanup, not required.

## Ranked next
1. Integrated selfaudit proof run + tile eye-check (handcuff gate counts).
2. Helper-bone pose drive (twist distribution shoulder->elbow) from 2K26
   setup, measured against referee.
3. Roster re-export with fixed reskin tool; drop runtime TNORM reliance.
