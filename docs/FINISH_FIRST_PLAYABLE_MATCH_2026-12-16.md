# Bannon FINISH FIRST playable match — 2026-12-16

Plain words first: one complete match, start to finish, played with real
keyboard inputs in the shipped game, recorded on video and eye-checked.
Boot menu -> 2K arena attached -> entrances -> bell -> locomotion ->
grapple lockup/position/deliver -> strike that connected -> time-limit
finish -> winner screen. This is the locked-scope finished draft under
the FINISH FIRST law (owner, 2026-12-16); polish after.

Owner go-ahead: Dec 16, 2026 10:42 CST, run Bannon-game code anyway
for proof. Served exactly from mhvnsnt/Bannon-game main
`bfda07afb98ea9a175f61042ca8f43900dcb3cb0` (sparse tree + on-demand blob
materialization; a 404 means truly absent from that main).

Video: `docs/evidence/finish-first-2026-12-16/bannon-finish-first-match-2026-12-16.mp4`
(768x432 upscale of 384x216 capture, 25 fps, ~413 s, 11 MB,
sha256 eaa0333db7444df16579b6576695ea2e0f36f675bf3e39cae4060c04d158721e).
Timestamps: menu ~95 s, entrances ~130-170 s, locomotion ~213-239 s,
grapple lockup ~260 s, carry/deliver ~278-343 s, strike ~343-359 s,
winner (TITAN) ~390-395 s.

## Match as played (measured, run 7)

- Arena ready BEFORE the match: `arena2k26_lod.glb` 200 at 83.2 s,
  `BANNON_ARENA_2K.status().ready:true`, preset BUC_2K -> match preset
  NWC_2K, `loadFailed:null`, no procedural banner. The 2K arena is the
  default and visible (bowl, crowd, ring, MONDAY NIGHT NWC apron).
- BANNON (YOU, default `assets/models/BANNON_rigged.glb`, 58 bones) vs
  TITAN (CPU, default `assets/characters/titan/titan_attire01.glb`,
  52 bones), both bound at 145.2 s, standing, not prone. The prone
  defect is specific to the `*_2k26rig` retargeted variants
  (docs/RETARGETED_REDO_ATTEMPT_2026-12-15.md); default bodies stand and
  play. Retargeted in-match stays 0/5, no default swap.
- Entrances played on camera (announces TITAN / BANNON), official match
  at 193.8 s, no skip chip used.
- Locomotion: real WASD/arrow holds, camera-basis closed loop toward and
  around the opponent, distance closed to 1.62 m.
- Grapple: G pressed from walk state at 246.8 s, LOCKUP stage 1 at
  260.1 s, J position, K deliver, delivered (opponent stumble/ragdoll).
  Grapple-lock fix that worked, minimal and in the harness only: grapple
  FIRST from idle/walk before any strike (strike leaves p1 in `attack`
  for minutes of SwiftShader wall time, which is what ate the lockup in
  the redo lane), press G only when state is idle/walk, approach to
  <=1.25 m first. No game code changed.
- Strike: J at 343.4 s connected, TITAN hp 12896 -> 12835.
- Finish: game's own match-rules time option 180 s (disclosed, set via
  `bannon_match_rules`, SINGLE fall), decision by hp at time-up,
  `gameState=winner`, winnerName TITAN, winner menu shown (REMATCH /
  MAIN MENU). A pin was attempted in the prior run (S+Tab DOWN+ZONE)
  but the opponent was stumble/ragdoll, not `down`, so no pin cover
  started; pinfall finish is still owed, this finish is the time
  decision. Easiest difficulty (difficulty=0, the game's own menu
  option) disclosed.
- HUD on throughout: BANNON / TITAN names, health bars, timer, labelled
  buttons (DODGE/REV, LIGHT ATK, HEAVY ATK, FINISHER, STRIKE+, PAUSE,
  RB/RUN/MOD, joystick). Bodies large and readable in the action camera.

## Capture settings (disclosed, game defaults untouched)

Headless Chromium, SwiftShader (~1 FPS POTATO tier), phone-LOD arena GLB
(`bannon_arena_2k26_lod='phone'`; desktop default stays arena2k26.glb),
procedural crowd on the 2K layout (`bannon_crowd_mode='2k'`), POTATO
perf tier, same-key `setArenaPreset` capture guard, action camera
(height -0.8, baseFov 42), viewport 768x432 at deviceScaleFactor 0.5
recorded 384x216. This is a playability draft proof, not a performance
claim; default-settings desktop-GLB + real-crowd proof still needs a
real GPU.

## Counts

945 responses (908x200, 28x206, 9x404). Categories: arena 1/1,
audience 9/9, audio 22/22, other GLBs 100/100, clips 499 loaded —
zero arena/audience/audio 404s. The 9 404s are the known set:
`DIVING_HEADBUTT_GABLE__RECV` pair, `health` probe,
`wwe2k26-teams.json`, three `BANNON_mocap_full_data*.json` probes
(7 unique paths).

## Frame-difference (320x180 grayscale, mean abs / % pixels >12)

95->130 s: 58.73/84.7% (menu->entrances); 130->170: 26.75/53.2%;
170->220: 39.42/70.9%; 220->255: 22.26/48.8% (locomotion/grapple);
255->285: 17.15/38.9% (carry); 285->350: 19.33/44.5% (deliver/strike);
350->395: 39.23/77.7% (finish/winner). Not static in any interval.

Eye-check (frames in `docs/evidence/finish-first-2026-12-16/`):
menu with PLAY/CREATE-A-SHOW/CREATE-A-ARENA; entrances with ring, crowd
bowl, HUD names/bars/timer 180; both bodies standing large in ring with
referee; grapple carry with TITAN holding BANNON; TITAN WINS screen with
REMATCH/MAIN MENU. No LOADING text, no procedural-arena banner in match
frames.

## Board (moves only on this play proof)

Overall 45% -> 46% wired-and-proven
(docs/WIRING_AUDIT_BOARD_2026-12-15.md weights): Arena/shows 65% -> 70%
(weight 10, +0.5: arena-ready-before-match + entrances + full match in
the 2K arena on video; desktop-GLB real-GPU proof still owed) and
Menus/HUD/creator 50% -> 60% (weight 6, +0.6: boot menu, HUD
names/bars/labelled buttons, winner menu all proven in play; creator
slot-by-slot still owed). 45.0 + 1.1 = 46.1, reported 46%. No other
system moves: retargeted stays 0/5, pinfall finish, ropes/mat/apron
physics, creator proof still owed.

## Ranked next steps

1. Pinfall finish on video: knockdown -> DOWN+ZONE pin cover -> count,
   same harness, longer clock.
2. Default-settings run on a real GPU (desktop arena2k26.glb + 2k-real
   crowd) for the performance claim.
3. Retargeted rig2k prone-pose fix, then redo gate (0/5 -> proven).
4. RYUJI_TATSU generator-source removal + owner call on 29 candidates.
5. Full 76-character re-sweep on current main.
