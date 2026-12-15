# Pair builder recovery + The Last Ride 1 / Rock Bottom 1 paired — 2026-12-15 (lane 2)

Plain words: the missing pair builder is recovered and rebuilt, and the two
plain named moves now exist as playable attacker+receiver pair files in
`assets/moves/2k26/pairs-animit/`, staged the way the shipped
`BANNON_PAIR_STAGING` loader reads them. Video proof (hips side + top-down,
staged offset applied, both moves full length):
`docs/evidence/pair-builder-2026-12-15/pair-builder-last-ride-rock-bottom.mp4`.
In-game boot recording is still owed (this lane could not execute the game);
the pair files use the exact format/loader the Suplex 8 pair already uses.

## Builder recovery (repos first, then held outputs)

- `build_paired_move.py` itself: not in Bannon-game or old Bannon code search
  (2026-12-15, already recorded in `pair-candidates.json`). No web/modding
  tool needed: its output format is fully recoverable from held files.
- Recovered rule, verified: a pair's performers are byte-identical to the two
  `clips-animit-retargeted` singles (Suplex 8 tracks/_root/_hipsLocal equal
  to 5C4DB7777A3038D2 + A7904B6E8756D5A1), roles relabelled, plus `_staging`
  and `_retarget`.
- Staging formula recovered and regression-checked exact against held pairs:
  receiver.position = Fz(root.p + root.q * J_Opponent.p) at t=0,
  Fz=diag(1,1,-1), y=0. Reproduces Suplex 8 (0.3639,0,-1.2176),
  55256__080 (-0.8294,0,-0.022), 55257__025 (-0.0134,0,-1.1109).
  No J_Opponent + attacker _root carries offset: receiver at origin
  (40944 zero-staging pattern).
- Rebuilt builder landed at `tools/retarget/build_paired_move.py` with a role
  gate (attacker ends standing, receiver lifted + ends lying) so a wrong
  branch/role fails instead of landing.

## Plain named move selection (right branch, not variant/reversal)

| Move (CAM name) | Motion | Group used | Why plain | Shorter groups rejected |
|---|---:|---|---|---|
| The Last Ride 1 | 50596 | 577f pair | starts standing both, receiver lifted to hips +0.966 m, ends lying -0.983, attacker ends standing -0.020 | 156f: one starts lying -0.94 (ground branch); 234/233/117f sub-segments |
| Rock Bottom 1 | 50695 | 421f pair | starts standing both, receiver lifted +0.435 m, ends lying -0.961, attacker ends standing -0.063 | 126f: both start lying -0.94 (downed branch) |

Roles are measured from the files (hips_p.y), never guessed; the retargeted
singles both carried role "attacker" by default and that was not trusted.

## Side-by-side vs actual 2K26 files

| Item | 2K26 source | Bannon pair | Verdict |
|---|---|---|---|
| Last Ride attacker | clip 020554B4ED398B5D, MotionArea_50375_50990.clips bakedfile03, 577f/64tr, move_name "The Last Ride 1" | performers[0] verbatim from retargeted single, role attacker | exact |
| Last Ride receiver | B72F40BDE06EE6EE, 577f/64tr | performers[1] verbatim, role receiver, staging (0,0,0) root-carried (attacker root p0 z=1.202, receiver root p0 ~0) | exact; hips xz contact min 0.145 m at t=3.57 |
| Rock Bottom attacker | 5943BAD35C7E701D, 421f/73tr, move_name "Rock Bottom 1", J_Opponent present | performers[0] verbatim | exact |
| Rock Bottom receiver | 0E6DA6DC4FB3CBAE, 421f/73tr | performers[1] verbatim, staging (0.2878,0,-1.557) from attacker J_Opponent | exact; hips xz contact min 0.326 m at t=1.88, lift +0.435 m at t=2.0 |
| Facing/alignment | attacker/receiver root quats in clips (Last Ride attacker yaw 180 vs receiver identity = facing each other) | unchanged in pair; receiver yaw_deg 0 per held-pair convention | eye-checked in video: approach, lift, slam, receiver lying, attacker standing |

## Wiring

- Pair files: `animit_the_last_ride_1.json`, `animit_rock_bottom_1.json`
  (loader: `BANNON_PAIR_STAGING.loadPair('animit_the_last_ride_1')`).
- `k26-clip-roles.json`: ATK/VIC entries added for the 4 clips so the existing
  `tools/retarget/bake_k26_direct.cjs` route can bake STUDIO
  K26_50596_ATK/VIC + K26_50695_ATK/VIC clips next bake (not baked here).
- `pair-candidates.json`: both motions marked built with pair ids.
- Bound count: paired ATK+VIC motions 14 -> 16. Board mocap row updated,
  % unchanged until in-game play proof.

## Ranked next

1. In-game boot + record both pairs firing (stagePair + playback), owner eye-check.
2. Bake K26_50596/50695 ATK/VIC STUDIO clips + LIFT/DLV via bake_k26_direct,
   repoint combat/move maps (THE LAST RIDE 1 / ROCK BOTTOM 1 keys do not exist yet).
3. Run builder over remaining pilot motions (GTS 2/3, Suplex City,
   Sit-Out Piledriver 2, Standing Shiranui 3) same gate.
