# Bannon next round — 2026-12-20 (from main 14b4849)

Owner task: unpack bf01 shell textures route, crowd tint/seats/barricade,
reversal pair clips, referee slap, archive extraction bound. Clean proof,
land verified.

## Headline correction: shell textures were held

The integrate-final defect "arena shell 94 flat, textures not held" was
wrong. The five bf01 parts were extracted Nov 2026 and the finished
textured GLBs sat on mhvnsnt/Bannon main. Fetched, sha256-verified, and
landed in `assets/models/2k26/arena/`:

- fleetcenter_new__bakedfile01.glb 31,351,344 B, 71 meshes/281 prims/28 mats/54 imgs
- header__bakedfile01.glb 1,595,452 B, 21/27/5/9
- curtain__bakedfile01.glb 3,340,160 B, 5/7/5/10
- wall_l__bakedfile01.glb 2,332,172 B, 4/5/5/9
- wall_r__bakedfile01.glb 2,332,152 B, 4/5/5/9

Godot scene loads the five textured parts at source origin; flat
arena2k26_lod shell + category dressing retired. Visible 94 meshes,
hidden 11 (GI blockers/caa scroll/Curtain_Back), flat 0. Derived copies
cap images at 1024 (transcode --max-image) to bound import memory; repo
sources untouched. `arena_shell_gate.py` rewritten: sha/size/census +
flat 0 fail-loud. `unpack_bf01_shell.py` validates the 132-entry bf01
manifest against the held catalog (91 DDS/5 MCD/5 MTLS, stored
20,151,954 B, expanded 89,019,912 B) and runs the Aurora helper route
when CAK/Oodle/helper/key are supplied; no CAK unpack needed for shell.

## Crowd tint / seats / barricade

- Tint: chroma-mask shader per variant. Neutral grey cloth in the b0
  atlas takes the per-person tint; skin/shoes (higher chroma/dark)
  render source-identical. Deep/saturated + neutral palette, index
  decorrelated from variant. Pastel whole-body dye gone.
- 15 textured audience variants (was 6), deterministic jitter
  x/z/yaw/scale, 12 phase buckets.
- Far rows moved behind the barricade (z -9.15/-10.0/-10.85; rows 1-2
  were inside the perimeter). Real barricade_modern_led at source
  origin, 24 meshes, gated.
- Seats: one real arena_chair high-LOD mesh instanced per person
  (64, 1 draw call, other 3 LODs excluded). Fans stand at seats; no
  seated source clip held, labelled.
- Announcer set dressed: cover + 3 monitors + 2 commentator chairs.
  Table stays source-dark; no brightening.

## Reversal pair + referee slap

- Demo first punch is reversed by the exact pair Reversal - Venom
  Strike - Left, motion 41, deliverer 8FF43441 / receiver 451E424A,
  211f, gate pass, A/D corrected per mendo-pull-manifest. Contact
  0.0896, cuff [0,0]. (Punch-reversal pairs tried: 170f cuff run 4,
  262f/184f contact 0.29/0.42 — rejected by gate, named.)
- Landed Iron Knuckle Punch, collar-elbow, chokeslams untouched.
- Grapple/throw reversal success still escapes to faceoff (no exact
  pair wired yet, named gap, no fake clip).
- Referee: kneeling hold 803B1646 through pin; motion-153 slap
  segment 80269446 (26f, FK wrist travel 0.65 m) plays on each count
  number. Gate asserts kneeling hips + slap wrist travel in
  [0.12, 0.60] instead of the old static-hold assertion.

## Archive extraction bound

`tools/move_bank_bound.py` recomputes from the git tree (file-present
bound, not play proof): bound 5,354/14,999 records, 3,271/8,168
motions (clips-animit tier 1,575 records/1,137 motions; anim26 record
indexes 22-55 add 2,512 records/2,357 motions). Archive file-known
unbound remainder: 6,282 motions / 9,568 records. Stored index bound
1,039 was stale Dec 17. Remaining extraction is bf01 MotionArea banks
(ranked in bank-decode-ranked.json) via fg-01 re-extract + K26Decode;
not claimed done.

## Gates (all PASS, thresholds unweakened)

- arena_shell_gate: visible 94, hidden 11, flat 0, manifest 132.
- bf01 route check: 132/132 catalog-exact.
- match_gate: 1896f, stretch [0.9781,1.0015], jump 0.6134, rot 76.87,
  toeY -0.0534, sepMin 0.2146, cuff [0,0], contact punch 0.1909 /
  reversal 0.0896 / grapple 0.202 / throw 0.0443, pin count 3.
- integrate_gate: crowd 64, variants 15, barricade 24, seats 64,
  announcer dressed, flat 0, physics moves punch(reversed)/punch/
  grapple/throw/throw/throw, final committed p=0, downs
  seated_clutch/bounce_sit_up/ragdoll_loose TIRED.
- route_gate x3: PASS 471f, 1 distinct hash 0690d920, crowd in-frame
  median 50, arena flat 0.

## Defects named

- Crowd tint vivid/saturated; seats mostly occluded by standing crowd.
- Shell upper bowl dark; derived-copy images capped at 1024.
- Reversal pair wired for punch only; grapple/chokeslam reversal
  escape-only. Referee slap is a motion-153 candidate segment,
  eye-checked in proof tile.
- Archive extraction remainder 6,282 motions still owed (bf01 banks).
- Momentum bar decays during long chokeslam clips (carried).
- Software-render timing is not a device FPS verdict.

## Proof

~/workspace/bannon/bannon-next-proof.mp4 — 960x540, 30fps, 1896
frames, 63.2 s, sha256
2512ecb5ec3ecb7e7ff02e498c4b23e2d8dfdb0f0f5dd51ba65994395a86183f.
Tile proof-tile.jpg eye-checked: reversal, punch, collar-elbow,
chokeslam lift, getup, Viper-attacker down, final chokeslam, pin +
referee kneeling count. Models clean, HUD names/bars/labeled buttons,
textured shell/barricade, saturated crowd behind barricade.
