# NM landing + bone-map conversion (2026-12-22)

Base: mhvnsnt/Bannon-game main ebf2022 (fresh clone
~/workspace/bannon-nm-bonemap-dec22, owner execution yes Dec 22).
Rainbow crowd, Iron Knuckle Punch, Chokeslam, collar-elbow tie-up untouched:
this lane is additive only (zero deletions; AGENT_COMMS.md append is the only
modified file).

## 1. NM 499 landed exact

- Source: mhvnsnt/Bannon main bb9b2f830dec05c4a50540605e280d264e4f46a1,
  assets/moves/no-mercy/clips/NM_*.json — 499 files, 12,081,265 bytes,
  236 paired bases + 24 single bases (pairs-aki-nomercy.json Dec 21).
- Landed byte-for-byte at assets/moves/no-mercy/clips/NM_*.json (git blob
  SHA + sha256 per file in nm-manifest.json; names match clips_available.json
  NM subset 499/499 exact, previously phantom/CDN-only).
- Loader route: __clipJsonFetch (index.html) fetches
  assets/moves/clips/<KEY>.json.jgz first, then .json there, then CDN
  assets/moves/clips/ — it never fetched no-mercy/clips. So deterministic
  gzip copies (mtime 0, round-trip verified, 2,763,564 bytes total) also
  land at assets/moves/clips/NM_*.json.jgz, the path the loader really
  fetches, matching the VPW2/AKI .jgz batches. No loader code changed.

## 2. Bone-map conversion method

tools/godot-proof/bonemap_convert.py. Source banks are position-only
(VPW2 26 joints, AKI 18, NM 18, Tekken WH FK positions from rot_xyzw +
skeleton.json). Each target bone's world orientation is solved from the
source segment direction (primary axis) plus a secondary reference (torso
left axis for spine/head/foot, hinge axis for elbow/knee chains, torso
forward for clavicle), mapped from the 175-joint rig rest frame with
REF_T-adjusted rest positions exactly as main.gd _load_fighter/_apply_blended.
Output is prep_clips convention: q replaces rest local rotation, t offsets
rest_pos, only J_Root carries translation (root_mode=preserve), helpers and
fingers stay at rest.

File-given mappings and measured corrections, none guessed silently:
- VPW2: wr = wrist, ha/fi = hand direction, ank = ankle, to = toe direction
  (ank->to 0.382 m is stylized; direction used, target length kept).
  ft is 0.07 m below ank and is not the toe. Per-key root added to pose
  (file root_note); receiver grapple offset is in the root data.
- AKI: ha = wrist point, ft = foot end; toe direction estimated
  forward-horizontal when planted. Converter v2 dropped OM-x/z, so pair
  receiver placement is a measured fit (offset/yaw search minimizing
  contact + pelvis separation), recorded per pair in batch-manifest.json,
  never claimed source-exact.
- NM: converter v1 pose FK does not ride the pelvis (hip y fixed 0.885,
  pelvis OM-y separate); body is shifted by pelvis drop from standing
  pelvis height 0.9223. When that puts ankles under the mat, legs get a
  two-bone floor-IK correction (ankle clamped at floor, pole = source
  knee); leg direction error from that correction is reported per clip.
- Tekken: WH skeleton Spine rest == Hips rest, so Hips->Chest is divided
  into thirds for the three target spine segments. root_t is the shared
  pair frame (WH pairs.json: root_t x = pair forward axis, receiver at
  origin facing thrower) and is kept exact, no placement search.
  Joint offsets rotate z-forward/x-left to x-forward.
- Root height is scaled by leg-length ratio (target thigh+shin 0.960 m)
  so toes stay on the mat; VPW2 ratio is ~1.0, AKI/NM ~1.145, Tekken 1.116.
- VPW2/AKI/NM source frame is x-forward/z-left; world directions are
  preserved verbatim (left limbs follow source coordinates).

## 3. Proof pairs (FK verify + gates + video)

Converted proof pairs, FK segment direction error vs source = 0.0 deg
mean/max on every mapped segment except NM floor-IK leg correction
(max 123.8 deg on the corrected leg segment, toe -0.898 m before
correction, -0.044 m after). Stretch 0.9999-1.0001, handcuff runs
<=1 frame on every proof pair.

| pair | frames | contact min/med m | pelvis sep min/med/max m | toe y min | twist | elbow flex | cuff |
|---|---|---|---|---|---|---|---|
| VPW2 Ace Crusher P1/P2 | 38/33 | 0.077 / 0.747 | 0.194 / 0.713 / 1.184 | -0.016 | 62.4 | 143.3 | [0,1] |
| AKI Angle Slam P1/RECV | 42/37 | 0.074 / 0.185 | 0.304 / 0.339 / 0.855 | -0.054 | 15.5 | 84.2 | [1,0] |
| AKI German Suplex Pin | 22/22 | 0.084 / 0.127 | 0.320 / 0.323 / 0.602 | -0.028 | 1.4 | 46.7 | [0,0] |
| NM 3/4 Turn Neckbreaker | 43/29 | 0.062 / 0.158 | 0.320 / 0.330 / 0.404 | -0.044 | 5.2 | 111.9 | [0,0] |
| Tekken Kg_Knuckle 656/657 | 77/77 | 0.045 / 0.371 | 1.019 / 1.142 / 1.289 | 0.109 | 16.5 | 135.0 | [0,0] |

AKI placement: Angle Slam yaw 180 dx 0.30 dz 0.05; German yaw 0 dx 0.25
dz 0.20; NM neckbreaker yaw 0 dx -0.20 dz 0.25 (measured fits, above).
VPW2 Ace Crusher contact median 0.747 m and pelvis sep median 0.713 m are
source root data (jumping cutter, attacker orbits wide); contact min
0.077 m. Tekken pelvis sep ~1.14 m is the WH shared pair frame.

Collision gate (tools/godot-proof/collision_gate.py, thresholds
unweakened) on Godot proof telemetry with Lane D capsule push-out solver
(same radii/budget as main.gd, bonemap_proof.gd): overall FAIL —
self penetration residual 118.6 mm, body 158.3 mm, axial twist 67.2 deg
(raw converted twist max 62.4 on VPW2; solver push adds the rest).
Elbow flex 143.3 PASS.
Per pair solver residual: Tekken PASS (self 1.4 mm, body 0.8 mm),
German near (self 23.5, body 31.1), VPW2/AKI/NM down-pose pairs fail on
thigh-thigh / thigh-chest capsule penetration in source leg-crossing
poses that the solver budget cannot fully separate. Raw converted
penetration is recorded per clip in batch-manifest.json
(self_pen_raw_mm). Handcuff [0,0] on Godot telemetry PASS,
stretch [1.0,1.0] PASS, facing/orbit [0,0] PASS.

Eye check: bonemap_proof.mp4 (372 frames, 60 fps, 960x540) + tile.png,
viewed frame by frame tiles at VPW2 airborne cutter, AKI Angle Slam lift,
German waistlock, NM neckbreaker grapple, Tekken crouch grapple and
separation. Bodies stay clean, no handcuff arms, no crushed/twisted
limbs visible; grapple contact reads correctly. Known visual defect:
AKI Angle Slam receiver knees go below the mat at the end pose — source
AKI converter floor-IK puts kn y at -0.258 m while ft y is 0.05 m;
conversion reproduces source directions faithfully.

## 4. Batch conversion

Batch ran only after proof FK/handcuff/twist/flex/stretch/toe gates and
eye check passed, with collision residual defect named above.
Converted clips land at assets/moves/converted-bonemap/<NAME>.json.jgz
(prep_clips track format, deterministic gzip): VPW2 176 pairs (352 clips,
file-root placement), AKI 25 pairs + 18 singles (68 clips, measured
placement), NM 236 paired bases + 24 single bases (499 clips, measured
placement), Tekken proof pair only (Kg_Knuckle rotsm_656/657; no WH throw
bank is held in Bannon-game, so no Tekken batch is claimed).
Batch summary: 919 clips, 8,551,933 jgz bytes, 437 pairs
(VPW2 176, AKI 25, NM 236). Playable gate pass 734/919
(VPW2 213/352, AKI 63/68, NM 458/499). Fail reasons overlap:
toe below -0.09 m 109 clips, elbow flex >160 deg 82, handcuff run >=4
17, twist >65 deg 13. Worst metrics: toe y min -0.214 m, flex max
178.5 deg, twist max 133.2 deg, handcuff run max 19, raw self
penetration max 169.7 mm, direction error max 174.3 deg on floor-IK
corrected leg segments. Three NM receiver clips have no deliverer file
(NM_LOU_THESZ_PRESS_KNUCKLE_V2_BREAKUP/RELEASE/WIN __RECV) and were
converted as singles.
Per-clip gate results in batch-manifest.json: playable=true means
toe/flex/handcuff/twist gates pass on the converted clip; raw capsule
penetration and rotation jump are recorded metrics, not hidden.
Rotation jump exceeds 80 deg/frame on fast source spins (VPW2 Ace
Crusher source directions change up to ~180 deg/frame at 60 fps);
that is source motion, recorded per clip.

## 5. Honest defects / not claimed

- Collision capsule residual FAIL on VPW2/AKI/NM down poses (above);
  converted clips are not claimed collision-clean in match until the
  solver separates source leg-crossing poses or those poses are
  reselected. Tekken proof pair is collision-clean.
- AKI/NM pair placement is measured fit, not source shared space
  (OM-x/z dropped by their converter).
- AKI/NM knee-below-mat in down poses is a source converter defect,
  reproduced faithfully, named per clip by toe/knee metrics.
- No match.gd wiring of converted clips in this lane; clips are landed
  in prep_clips format ready to wire, proof scene plays them on the
  real rigs. Punch/chokeslam/collar-elbow/rainbow crowd untouched.
