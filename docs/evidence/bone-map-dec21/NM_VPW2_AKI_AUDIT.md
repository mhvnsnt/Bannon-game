# Bannon-game lane 499 NM + VPW2/AKI bone-map — READ-ONLY AUDIT (2026-12-21)

Base verified via GitHub API: mhvnsnt/Bannon-game main
`cce2d47f44088efddc6d3dc1986d232bbca62c52` (orbit rerun Dec21).
Execution-risk flag fired on the existing local clone result, so per task
fallback this lane did NOT clone/check out/run repo code, did NOT land files,
did NOT commit, and claims NO gate/video/playable proof. All findings below
are from GitHub API tree/blob text reads + local filename search only.

## 1. NM 499 — FOUND, held, exact 499/499 (not landed yet)

- Bannon-game @cce2d47 tree: 20,106 entries, not truncated.
  `assets/moves/clips/` = 2,196 files (VPW2 352, AKI 68, NM 0).
  `assets/moves/no-mercy/` = 10 JSON indexes, NO clips/ subdir.
  `clips_available.json` count 2,692; its own _note says the 499 NM_* names
  were preserved with no file in this repo, CDN fallback only, and that
  "NM_* names live in assets/moves/no-mercy/clips/ (M3 lane)".
- Old repo mhvnsnt/Bannon main `bb9b2f830dec05c4a50540605e280d264e4f46a1`:
  subtree `assets/moves/no-mercy` (tree 1e8c32818ffe6f4efcb0a053e7b1767b01659566)
  = 510 blobs: 499 `clips/NM_*.json` + 11 index files (README, already-wired,
  batch-detail, batch-manifest, collision-source-names, g2-validation,
  moveset_sources.no-mercy, name-collisions, no-mercy-move-assignments,
  no-mercy-roster, verified-map).
- NM clip bytes total 12,081,265 (min 962, max 79,076), plain JSON.
- Name check: sorted NM names in old repo == sorted NM_* names in
  Bannon-game clips_available.json, EXACT match 499/499, 0 missing, 0 extra.
- pairs-aki-nomercy.json @cce2d47: aki_exact_pairs 25, aki_singles 18,
  nm_paired_bases 236, nm_single_bases 24 (260 bases, 499 entries).
- Other searches: gh code search `NM_3_4_TURN_NECKBREAKER user:mhvnsnt` = 0
  (code search does not index these JSON filenames; tree walk is the proof).
  Local workspace `find -maxdepth 4 -iname 'NM_*.json*'` = 0.
  Old repo `arcade/moveset` subtree = 24,798 blobs, NM_ = 0 (koc2/vpw2 banks).
  Old repo `assets/moves/clips` = 1,636 plain JSON (AKI 68, VPW2 0, NM 0).

### Exact landing plan (needs execution approval, then one batched commit)
1. Fresh full (non-sparse-commit) clone or Git Data API tree build from
   cce2d47 — never commit from sparse checkout (repo NO-SPARSE-COMMIT LAW).
2. Copy the 499 blobs from mhvnsnt/Bannon
   `assets/moves/no-mercy/clips/NM_*.json`, gzip each to
   `assets/moves/no-mercy/clips/NM_*.json.jgz` in Bannon-game (jgz route
   matching VPW2/AKI batches in assets/moves/clips/), preserving names
   byte-for-byte. Record per-file source blob SHA, source bytes, jgz bytes,
   sha256 in `docs/evidence/nm-vpw2-dec21/nm-manifest.json`.
   Decide loader path first from loader source text: clips_available _note
   says loader resolves NM under assets/moves/no-mercy/clips/; verify the
   actual fetch code (code search for no-mercy/clips and __clipJsonFetch in
   Bannon-game returned 0 — loader may be in the big HTML; grep the clone)
   and land at the path the loader really fetches, or fix loader+index
   together. No phantom names either way.
3. Regenerate/verify clips_available: 2,692 names, NM 499 now file-backed;
   count check names==files for NM subset 499/499, zero-byte check, gzip
   round-trip JSON equality vs source for all 499.
4. Additive only, zero deletions, deletion check before commit.

## 2. Clip formats decoded from plain-text held copies (no jgz unpacked)

AKI pair AKI_ANGLE_SLAM_P1 (+__RECV), old repo plain JSON:
`{dur, keys:[{t, pose:{joint:[x,y,z]}}], _aki:{file_id 0x381C, fps 60,
bank "No Mercy W3c corrected decode (5,787 clips)",
converter "tools/aki/aki_to_bannon.py v2 (rotation-only FK + pelvis ride +
floor IK)", root "OM-y pelvis height; OM-x/z dropped (v1)"}}`
42 keys, dur 0.7. 18 pose joints, POSITIONS ONLY (no rotations):
pelvis spineLow spineMid chest neck head shL shR elL elR haL haR
hipL hipR knL knR ftL ftR.
NM sample NM_3_4_TURN_NECKBREAKER_P1/__RECV: same 18-joint format
(dur 0.7167 / 0.4833). Note P1/RECV durations differ — pair alignment/
root placement must be measured, not assumed.

VPW2 pair VPW2_ACE_CRUSHER__P1/__P2: Bannon-game jgz pair in
pairs-vpw2.json (176 pairs; P1 10,752 B blob 0ec0e3b3, P2 9,321 B blob
c657e542). Plain-text twin in old repo
arcade/moveset/data/converted/vpw2/vpw2_ace_crusher__P1.json:
same {dur, keys, _aki} shape, 38 keys dur 0.6333 (P2 33 keys 0.55),
26 pose joints = AKI 18 + wrL wrR fiL fiR ankL ankR toL toR.
_aki: file_id 0x259C, fps 60, converter vpw2_to_bannon_v13.py v1.3
(extended wrist/finger/ankle/toe + per-rig REST + pair lift),
root "OM-x/z integrated, scale 0.00525 m/unit; OM-y pelvis height",
"pose pelvis is root-relative (x/z=0)". Converter source not found via
code search (0 hits) — ft vs ank semantics must be confirmed from held
converter/rest data before mapping; do not guess.

## 3. Target rig + godot-proof convention (file-given)

- assets/moves/2k26/clip-joint-hashes.json: 175 hashes -> 175 unique joints
  (J_Root, J_Hips, J_Spine1, J_Spine2, J_Chest, J_Neck, J_Head,
  J_Clavicle_L/R, J_Shoulder_L/R, J_Elbow_L/R, J_Wrist_L/R, finger chains,
  J_Leg_L/R, J_Knee_L/R, J_Foot_L/R, J_Toe_L/R, H_* helpers, J_Cam*/J_Dock/
  J_Opponent/J_anim_origin skipped for posing).
- tools/godot-proof/prep_clips.py convention: baked JSON
  {name:{hash,label,fps,frames,window,root_mode,tracks:{joint:{q:[[x,y,z,w]],
  t:[[x,y,z]]}}}} sampled on 175-joint skeletons; raw 2K26 q=[w,x,y,z]
  applied (x,-y,-z,w), t cm -> (x,-y,-z)*0.01 over TNORM rest;
  root_mode strip (idle) vs preserve (paired fighting clips).
  prep_match_clips.py extends this for match.gd.

## 4. Proposed explicit bone map (UNPROVEN — gate must pass before playable)

Source is position-only, so conversion = solve bone rotations from joint
position chains against rig rest (TNORM), write q/t tracks in prep_clips
format, root_mode=preserve for pairs. Map by file joint names only:

| Source (AKI/NM 18, VPW2 26) | Rig joint | Note |
|---|---|---|
| pelvis | J_Hips (+J_Root t) | root placement measured per pair |
| spineLow | J_Spine1 | |
| spineMid | J_Spine2 | |
| chest | J_Chest | |
| neck | J_Neck | |
| head | J_Head | |
| shL / shR | J_Shoulder_L / _R | J_Clavicle_* unmapped (rest) initially |
| elL / elR | J_Elbow_L / _R | |
| haL / haR (AKI/NM) | J_Wrist_L / _R | hand-end position |
| wrL / wrR (VPW2) | J_Wrist_L / _R | ha* then = hand end, check chain |
| fiL / fiR (VPW2) | UNMAPPED | finger chain choice needs file evidence |
| hipL / hipR | J_Leg_L / _R | |
| knL / knR | J_Knee_L / _R | |
| ftL / ftR (AKI/NM) | J_Foot_L / _R | |
| ankL / ankR (VPW2) | J_Foot_L / _R | pending converter confirmation |
| toL / toR (VPW2) | J_Toe_L / _R | |
| ftL / ftR (VPW2) | UNMAPPED | ambiguous vs ank; resolve from source |
| all H_* helpers, fingers, jaw/eyes | rest / unmapped | cleanliness gate decides |

## 5. Exact proof plan (after approval to execute)
1. Convert ONE VPW2 pair (VPW2_ACE_CRUSHER P1/P2) + ONE AKI pair
   (AKI_ANGLE_SLAM_P1/__RECV) via new prep script following prep_clips
   convention; FK-verify solved joints vs source positions (max err mm).
2. Wire as selectable demo segment in match/route proof, HUD on, bodies
   large; punch/chokeslam/collar-elbow untouched.
3. Gates: cleanliness/contact/handcuff/facing + stretch/jump/toe/sep from
   match_gate/collision_gate, unweakened; eye-check tile + video.
4. Batch (176 VPW2 / 25 AKI / NM 236 paired) ONLY if both proof pairs pass.
5. Local commit only, no push (per task); report SHA + gate numbers.

## Honest defects / unknowns
- NM files found but NOT landed; index still phantom in Bannon-game today.
- No bone-map proof exists yet; table above is a plan, not a result.
- AKI/NM root OM-x/z dropped in converter v1 note: pair shared-space
  placement/contact may be unrecoverable from positions alone — measure.
- P1/RECV duration mismatch (NM sample 0.7167 vs 0.4833; VPW2 0.6333 vs
  0.55): alignment rule must come from file/converter evidence.
- VPW2 ft/ank and fi semantics unconfirmed; converter source not located.
- Loader NM fetch path unverified in Bannon-game text search (0 hits).
