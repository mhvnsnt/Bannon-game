# Bannon defect audit A — convergence wave1 proof (owner verdict Dec 18 22:07 CST)
Read-only audit. No repo pushes. Video: bannon-convergence-wave1-proof.mp4
(32.03s, 960x540, 30fps, 961f). Eye-checked 128 frames @4fps in 8 labelled
contact sheets (sheets/), every sampled frame in each range below showed the
defect unless noted. Footage commit = 9aeed0e (no-procedural proof); HEAD
2af8fc9 already adds a handcuff detector from another lane — merge, don't dup.

## Structure (itself a defect)
- 0.00–3.00 title card admits: footage is the OLD Dec 18 no-procedural proof
  (781f, "gate PASS"), pin NOT in footage, new capture OOM x7. Convergence
  wave1 shipped reused footage; gate result was not bound to this video.
- 3.00–28.9 gameplay (781f route). 29.0–32.0 defects card (referee stick
  proxy, crowd mannequins, mat dark, throw overlap, walk cut at edge).

## Timestamped defects
- 3.00–4.25 IDLE: both fighters arms pinned behind torso, hands hidden at
  hips/butt (handcuff), Viper arms straight down behind thighs. No guard.
- 4.50–7.25 WALK: Bannon hunched ~45deg head-down, both arms behind back,
  zero arm swing, torso twisted; legs step clean-ish (owner: walking kind
  of clean, arms must match legs). Viper idle arms behind whole phase.
- 7.50–8.00 STRAFE: Bannon arms crossed low/behind, legs scissor.
- 8.25–9.75 RUN: arms tucked behind, no arm pump, torso twist, wide
  scissor legs, random high knee ~9.50.
- 10.00–12.50 PUNCH COMBO: no visible jab/cross extension in any sample;
  Bannon arms stay tucked at waist/behind while Viper bends/reacts at
  distance (ghost reaction); 11.75 Viper doubled over, no contact visible;
  12.00–12.50 Bannon back turned to Viper, arms behind.
- 12.75–13.75 RECOVER: Viper random leg-lift/stumble, Bannon back-turned
  handcuff; ~13.50 head/hair whip warp.
- 14.00–19.75 RECOVER (~6s puppet idle): Viper hands clasped low at crotch
  frozen, Bannon arms behind; ~18.75 Bannon sudden crouch/arm swing, no cause.
- 20.00–21.75 Viper falls/crawls/rises detached from any Bannon action;
  20.25–21.25 butt-up head-down warp, legs splayed; Bannon watches, arms behind.
- 22.00–23.25 both back/side-turned, arms behind/clasped (facing fail).
- 23.50–24.25 GRAPPLE approach: Viper lunge, leg extended random, arms not
  reaching; no collar/elbow contact until ~24.0 despite caption.
- 24.50–25.00 lift entry: bodies overlap, Viper legs dangling/scissoring.
- 25.25–27.00 THROW: bodies fused/warped, Viper inverted, legs wrap Bannon
  torso/head, candy-wrapper twist, arms indistinguishable inside bodies.
- 27.25–28.75 Viper down legs splayed; Bannon standing, arms behind again.
- Whole footage: referee = white stick proxy, crowd = white mannequins.

## Why the gate PASSed (gate.json @9aeed0e: 781f, 0 fail)
BANNON armBehind=0, limbBehind=1/673 outside grapple; VIPER outside=0 —
while hands are behind backs on screen nearly the whole route.
1. Chest-plane + deep thresholds: wrist fail only <-0.25m behind CHEST,
   elbow <-0.28. Hunched chest moves plane forward; hands at butt read
   ~-0.12..-0.22 and pass. Elbow -0.28 was calibrated from the defective
   guard median (-0.23) — defect normalised as baseline.
2. Gate looser than the in-game limb guard (guard pulls wrist to -0.20,
   elbow -0.16): gate can mathematically never trip on a guard-limited pose.
3. % allowances: limb-behind/joint-limit fail only >8% of outside-grapple
   frames (~53f of handcuff allowed); deep-X >2f; float >5f.
4. Cross needs BOTH wrists >0.12 past centre: single-arm cross, waist X,
   hands clasped at crotch all pass.
5. No twist/candy detection at all: only segment-length stretch vs the
   run's own median (twist preserves length; always-twisted = median).
   model_cleanliness_gate.cjs is not called by selfaudit_proof.cjs and its
   telemetry audit is idle-cross only.
6. No causality: flinch/stumble/fall/getup entry never checked against
   opponent strike active+range, contact, or hp drop => ghost reactions
   invisible. Grapple states blanket-exempt from limb checks.
7. Forward signed by engine `facing`, not rendered modelYaw; lateral from
   shoulder/bicep line (J_Shoulder falls back to J_Bicep) — twisted/swapped
   shoulders flip the test. Missing joints silently skip checks (no
   fail-closed); outsideGrapple <30f skips the limb gate entirely.
8. No evidence binding: telemetry.json not retained in repo evidence,
   gate.json has no video/telemetry hash; reused footage carried old PASS.

## Prototype (this folder)
detectors.cjs + test_detectors.cjs — ALL TESTS PASS (17 cases):
clean guard passes; handcuff pair, single hand behind, waist X, clasped
low, elbow fold, candy twist 120deg, ring-area volume loss, twist-helper
out of distribution, spine twist, random leg lift, ghost reaction,
uncaused attack, layer-introduced-behind, missing-telemetry fail-closed
all caught; caused reaction and brief 3f swing pass. Key repro: OLD gate
analyze() PASSes the synthetic handcuff pose (limbBehind=0, armBehind=0,
same signature as proof gate.json); new gate FAILs it.
Design: pelvis plane + rendered yaw; wrist <-0.08 / pair <-0.04 / elbow
<-0.14 sustained >=6f (no % allowance); single-wrist cross + forearm
segment proximity; elbow/knee limits; swing-twist angle from joint world
quats (upper arm >75, forearm >95, thigh >70) + helper distribution +
skin-ring area <0.55; ghost = react entry without cause in prior 0.35s;
layer-stack (owner 22:08 correction): layers fixed+stacked on 2K26 base,
each layer emits before/after joints, gate names layer that moves wrist
behind pelvis / twists — proves stack, not base alone. Fail-closed on
missing joints/quats/cause ledger.

## Files parent implementer should patch
1. tools/harness/self_audit_gate.cjs — merge detectors.cjs into analyze()
   (keep HEAD handcuff detector; add pelvis-plane, sustain, cross/clasp,
   twist/candy, ghost, layer, fail-closed; delete 8% allowances).
2. tools/harness/selfaudit_proof.cjs — sample jointQuats, twistHelpers,
   ringAreas, cause/input/AI-decision events, per-layer before/after;
   retain telemetry.json in evidence; bind gate.json to mp4+telemetry hash;
   refuse reused footage as new proof.
3. tools/harness/model_cleanliness_gate.cjs — call from capture path;
   extend telemetry audit beyond idle.
4. BANNON_v150.html + BANNON_v150.src.html (ANIMFIX) — limb-guard limits
   tighter than gate thresholds; emit layer deltas + cause events.
   (Fix/stack layers on 2K26 base per owner correction; do not delete.)
