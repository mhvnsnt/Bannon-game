# Bannon TEKKEN bone-map + BF01/helper — read-only audit + plan (2026-12-21)

Base: Bannon-game main `cce2d47` (clone HEAD verified in clone log before flag).
Tekken lane `2bddc25`, CakeTools `96d4adf`, full-library `cdc01db`, controls `47a0af3`, orbit `cce2d47`.

## Execution flag — why no commit / video / gate run
The sparse-clone exec result failed an execution-risk check. Per task fallback
("If execution flag blocks, read-only audit+plan, no faked numbers") and repo
NO-SPARSE-COMMIT law: no repo code was run, no git commands inside the clone
after the flag, no local commit, no push, no proof video, no re-measured
elbow crush. All numbers below are read from files at `cce2d47` / WH main via
API text reads, or counted from those files in this audit. Anything not run
is labelled NOT RUN.

Clone left at `~/workspace/bannon-tekken-bf01-dec21` (root files only, sparse).

## 1. Tekken: what is actually held, and the exact missing link

Held in Bannon at cce2d47 (2bddc25, 9 files):
- `assets/data/tekken7/{inventory,registry,king_clipmap}.json`
  kin: 2,787 moves; rotsm 1,037 (467 attacks), common 1,628 (71), inline 122 (14);
  decoded rows 2,665 (0x64: rotsm 1,031 + common 1,542; 0xC8: 6 + 86),
  decode_errors 0, damage rows 552, clips in bank 1,138 + common 1,711.
  Counted again from king_clipmap.json in this audit: matches.
- `tools/tekken7/{t7_anim64,t7_clipmap,gate}.py`, `fetch_banks.sh`.
  Gate is 8 checks + playable_not_faked (honest FAIL), not a retarget gate.

Critical gap the port left behind (WH has it, Bannon does not):
- `t7_anim64.py` decoder output is unnamed: `bone_count x 3 floats`,
  descriptors 4..7 = rotation, else translation. No joint names, no skeleton,
  no frame conversion in Bannon.
- WH proven path (`western-heart tools/anim/`, 49 t7 tools):
  0x64 rotations are AXIS-ANGLE, not Euler
  (axis = Ry(Y)*Rx(X)*(0,0,1), q = axis*sin(Z/2), cos(Z/2));
  `t7_anim64_to_c8.py` samples with the game's own sampler (exe RVA 0x73ea30,
  Unicorn emulation, round-trip 3.6e-7 on 8 King clips), then
  `t7_c8_stance_bake.py` (Kiloutre applyRotationFromAnimdata on Koenji
  TekkenMannequin, FK self-check <=1e-5 m) bakes `rot_xyzw` + `root_t`.
  Bannon ported neither `t7_anim64_to_c8.py` nor the c8 bake nor skeleton.
  Applying decoder Euler triples directly = the documented crumple.
- WH King skeleton (`game/assets/anim/t7/king/skeleton.json`, wh-anim-skel/1):
  21 joints, identity rest rotations, rest = world positions, faces +Z,
  left = +X, root Hips y=1.15. Joints: Hips, Spine, Chest, Neck, Head,
  Left/Right Shoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot, ToeBase.
- WH throw receiver clips DO exist landed:
  `game/assets/anim/t7/king/throws/rotsm_*.json` incl. 654/655, 656/657,
  574/575, 578/579 etc., plus `pairs.json`, `contacts.json`, `index.json`.
  Pairing source: `docs/decode/bannon-paired-throws-king-t7.json`
  (_n thrower / _y receiver, receiver has no incoming cancels, break window,
  damage 0). Bannon king_clipmap itself has NO receiver/opponent field —
  pairing must come from that file, never guessed from names alone.

Bannon target (cce2d47):
- 175 joints in `assets/moves/2k26/clip-joint-hashes.json` (counted: 100 J_,
  74 H_, 1 `vector`; AnimIT skeleton 166, 9 names never match a track).
- Godot clip format (`tools/godot-proof/prep_clips.py` + `main.gd _sample_pose/
  _apply_blended`): `{hash,label,fps,frames,window,root_mode,tracks:{J_Name:
  {q:[[x,y,z,w]...], t:[[x,y,z]...]}}}`; q REPLACES rest rotation, t is an
  offset added to rest_pos; REF_T rest directions (mostly (1,0,0), clavicle/
  leg special) are source convention and must be kept exact.
  Therefore WH identity-rest local quats cannot be copied verbatim:
  conversion must conjugate into Bannon rest frame per joint and prove it
  by FK joint-position match vs WH bake (see gate below), or it crumples.
- MAJORS (22): J_Hips, J_Spine1, J_Spine2, J_Chest, J_Neck, J_Head,
  J_Clavicle_L/R, J_Shoulder_L/R, J_Elbow_L/R, J_Wrist_L/R, J_Leg_L/R,
  J_Knee_L/R, J_Foot_L/R, J_Toe_L/R. Plus J_Root for root track.

Candidate bone map (21 WH -> 22 majors + root; NOT file-given equivalence,
anatomical/rest-position correspondence to be FK-proven, see bone-map.json):
Hips->J_Hips (+root_t->J_Root), Spine->J_Spine1 (J_Spine2 = rest, AMBIGUOUS:
WH Spine rest == Hips rest y=1.15, Bannon has two spine joints — decide by
FK error Spine1-only vs Spine2-only vs split, never by eye alone),
Chest->J_Chest, Neck->J_Neck, Head->J_Head,
LeftShoulder->J_Clavicle_L (rest x 0.105, clavicle origin),
LeftArm->J_Shoulder_L (x 0.2373), LeftForeArm->J_Elbow_L, LeftHand->J_Wrist_L,
LeftUpLeg->J_Leg_L, LeftLeg->J_Knee_L, LeftFoot->J_Foot_L,
LeftToeBase->J_Toe_L, mirrored Right. All H_ helpers + fingers/eyes/jaw/
tongue/teeth/IK/cam/dock/opponent: no T7 track, rest (existing cleanliness
reset in main.gd). Left/right sign: WH left=+X faces +Z; Bannon paired clips
face +/-X in shared space — yaw/axis conversion is part of FK proof, not assumed.

Chosen exact clips (file-given names only):
- Strike: `Kg_hiziru` / `Mkg_hijiupA(DVD)`, rotsm clip 472, 0x64, 28 frames,
  damage 18, active [18,20]. Short, single hit, active window known.
- Throw pair: `Kg_Knuckle_n` `mokg_knuckle_f(DVD)` rotsm_656 (77f, dmg 15)
  + `Kg_Knuckle_y` `mokg_knuckle_y(DVD)` rotsm_657 (77f, dmg 0, receiver
  ends idle, break [1,15] req 131). Equal frame counts; WH baked pair files
  rotsm_656.json (60,961 B) / rotsm_657.json (61,003 B) already landed in WH.
  Note: crouch throw per paired file — demo entry must start crouched or
  label the entry blend honestly; do not present as standing throw.
  Standing alternative: Kg_FLnage00_n/y rotsm_574/575 (130f, dmg 35).

Ready-to-run conversion plan (next lane, execution allowed):
1. Port WH `t7_anim64_to_c8.py` + `t7_c8_stance_bake.py` lineage into
   `tools/tekken7/` (headers/provenance kept), or consume WH baked
   throws/rotsm_656/657.json + bake strike 472 the same way. Pin source
   sha256 (kinrotsm 67c6938d..., common b3455609..., kinmot de4acf32...).
2. `tools/tekken7/t7_to_bannon.py`: WH rot_xyzw/root_t + skeleton.json ->
   godot-proof clips.json entries `t7_strike_a`, `t7_throw_a`, `t7_throw_d`
   via bone-map.json; per-joint rest-frame conjugation; root_mode=preserve
   for throw pair (shared space), strike root travel from root_motion_fwd_m
   convention (raw root z, mm) — lateral 0 until sign proven.
3. Wire demo segment in main.gd route AFTER existing segments (punch/
   chokeslam/tie-up untouched): idle -> t7_strike (receiver idle/hit react
   only if exact reaction clip paired in file, else no fake reaction) ->
   reset -> t7_throw pair -> hold. Captions file-given names only.
4. Gates (all must pass, thresholds unweakened):
   FK: Bannon FK major-joint positions vs WH FK (scaled by leg/height ratio
   recorded, not hidden) max err reported per joint; segment stretch
   0.97-1.03; elbow flex <=160; handcuff run <4f; capsule pen residual
   <=25mm (warn >15mm); facing dot velocity >=0.85 when moving >0.35 m/s
   outside paired segment; contact: strike wrist-to-receiver capsule min
   distance in active frames [18,20] reported, throw pelvis sep + contact
   min reported; cleanliness: arm-volume (below) + mesh integrity.
   Adversarial: swapped L/R map and Euler-direct apply must FAIL FK gate.
5. Eye proof: full-route video, tile sheet, zoomed strike-contact and
   throw-contact frames; defects named. NOT RUN in this lane.

## 2. BF01 / helper: exact state at cce2d47

Bound: 7,098/14,999 records, 4,426/8,168 motions
(`docs/evidence/archive-bound-laneA-2026-12-20/move-bank-bound.json`;
archive unbound 5,143 motions / 7,866 records). File-present, not play proof.

Not held (searched this audit):
- Bannon tree cce2d47: 20,106 entries, not truncated; zero paths matching
  `*.cak`, `*.hkt`, `oo2core`, `aurora`, `rbf`, helper-drive.
- Workspace filename search (pruned browser cache): no `bakedfile01.cak`,
  no `*.cak`, no `oo2core*`, no `new_rig_proto.hkt`. Hits were only
  `bakedfile01_needed_entries.json`, oodle.py/oodle_krk.py scripts (not run,
  not a binary/key), AuroraForge installers (different tool, not the Aurora
  CAK helper), wwe_aurora_*.py workflow scripts.
- Held instead: bf01 catalog `top-rope/.../catalogs/bf01.json.gz`
  (41,298 entries), shell manifest 132 entries (stadium 75/header 13/
  curtain 14/wall_l 16/wall_r 14; 91 DDS/5 MCD/5 MTLS/4 HKT/17 JSFB...),
  5 textured bf01 arena GLBs, `tools/godot-proof/unpack_bf01_shell.py`
  (fails loud exit 3 without CAK+Oodle+helper+key; FDIR magic check;
  helper request/verify protocol already written),
  `bakedfile01_needed_entries.json` incl.
  `Havok/CharHavokNS/new_rig_proto.hkt` offset 2,757,590,810
  stored=expanded=90,452 protected=true, skel_male_std.jsfb etc.

CakeTools (96d4adf) — does it unlock bf01/helper? Partly, one piece:
- Registry `tools/caketools/registry.json`: 21 archives, box-storage release
  `caketools-dec21-2026-12-21`; vendored in git only small zips
  (CakeHook x3, ModLauncher, MDL addons x3).
- `CakeTools2023_v1.03.10.zip` (35,356,890 B, sha256 d13378a0...) description
  lists `oo2core` inside — that is a held Oodle binary candidate (2K22/23 era,
  version unproven for 2K26 CAK), in box-storage, NOT in git tree.
- CakeView v1.92 (133,551,087 B, 2K20-26) + CakeHook 60 (2K26) held in
  box-storage. Pilot bf01__Belts__122 GLBs are WWE 2K22 pilot material —
  not 2K26 bakedfile01.cak, do not conflate.
- Still absent after CakeTools: bakedfile01.cak itself, Aurora helper,
  archive key, helper/RBF drive values, new_rig_proto.hkt bytes.
  So bf01 extraction remains blocked on supply, not on tooling alone.
  Next test when execution allowed: extract oo2core from the held zip,
  record version/hash, try unpack_bf01_shell.py check-only + helper
  protocol against a supplied CAK; CakeView 1.92 as alternate CAK reader.

Helper drive / elbow crush:
- main.gd lines 77-85 at cce2d47 (task cited 73-76, orbit lane shifted):
  helper counter-rotation measured OFFLINE and REJECTED
  (tieup shoulder 0.911->0.831, throw elbow 0.834->0.792,
  collision_gate --arm-volume); 2K26 helper drive values not held;
  helpers follow parents at rest local (weight share 6.7% Bannon /
  9.7% Viper); LBS elbow crush min 0.813 in throw = named honest defect.
  NOT re-measured in this lane (execution flag) — 0.813 is the file value.
- Current `--arm-volume` helpers-on is invented factors
  (twist 0.5 / jiggle 0.15 / other 0.35 counter-rotation in
  collision_gate.py fk()), 5 sample poses only, no pass threshold.
  That is exactly what must be replaced by file-given drive values.

Fetch manifest + helper gate design: see `bf01-fetch-manifest.json`.
Gate (ready to run): every frame of tieup/punch/throw (both fighters),
arm cross-section vs bind for J_Shoulder_L/R + J_Elbow_L/R;
PASS only if min >= 0.85 AND helpers-on min > helpers-off min per bone;
report min/mean per bone/segment, worst frame; adversarial zero-drive
must equal helpers-off, invented-factor drive must be labelled non-source
and cannot pass as source-exact.

## Defects / honest limits
- Playable Tekken in Bannon: still FAIL (no bone-map proof, no video).
- Spine mapping ambiguous; root/lateral sign unproven; crouch-throw entry.
- bf01/helper supply absent as above; elbow crush 0.813 unre-measured.
- No commit SHA from this lane (execution flag + sparse law). Parent must
  re-dispatch with execution allowed, full (non-sparse) tree or Git Data API
  commit, to land conversion + video + gates.
