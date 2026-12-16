# Bannon playable match re-proof — 2026-12-16 (current main, deform fix in)

Plain words first: one complete match played with real keyboard inputs
on current main, recorded and eye-checked. Getting there found and fixed
a real boot-breaking bug in the deformation fix.

## Bug found and fixed first (measured)

Served from main `be46ff1` (deform fix 9e7d785 + batch6 1586873), the
game hung at "starting the engine 0%": every skinned-mesh vertex shader
failed GLSL compile. Two causes in the DQS skinning brick, both fixed
and landed before the match run:

1. `d83de4d` — stock three r128 `skinning_pars_vertex` ends `#endif`
   with no trailing newline, so the brick's append produced
   `#endif#ifdef USE_SKINNING` ('#' unexpected after conditional).
   Fix: prepend '\n' to the appended chunk.
2. `786ef17` — `skinnormal_vertex` and `skinning_vertex` both declared
   `vec3 dqsQ` in the same vertex `main()` (redefinition). Fix: rename
   the skinning one to `dqsQv`.

Both in BANNON_v150.html, BANNON_v150.src.html, index.html. DQS math
unchanged. After the fixes: zero shader errors, zero page errors.

## Match as played (run 4, served exactly from main 786ef17)

Video: `docs/evidence/playable-match-2026-12-16/bannon-playable-match-2026-12-16.mp4`
(768x432 upscale of 384x216 capture, 25 fps, ~831 s, 17.5 MB,
sha256 95d33c50a147b436f6ffe41811548d256f044d7427d2efa6d0f8318869c06aa0).
Timestamps: arena ready 79 s, entrances 148-199 s, locomotion 217-247 s,
grapple lockup 271 s / position 274 s / deliver 289 s, strike connected
371 s, repeated grapple offense cycles 427-781 s, winner 822 s.

- 2K arena default: `arena2k26_lod.glb` 200 at 61 s, ready:true at
  79 s (BUC_2K), match preset NWC_2K, loadFailed null, attached:true
  at end, no procedural banner. Zero arena/audience 404s
  (970 responses: 908x200, 53x206, 9x404 known set incl.
  DIVING_HEADBUTT_GABLE__RECV pair).
- BANNON (YOU, BANNON_rigged.glb, 58 bones, deform-fixed GLB + DQS)
  vs TITAN (CPU, titan_attire01.glb, 52 bones), both bound standing.
- Entrances played on camera, official match, no skip used.
- Locomotion: real WASD/arrow holds toward and around opponent.
- Grapple: G lockup stage 1, J position, K deliver, done=true;
  TITAN hp 13000 -> 12819 across the grapple.
- Strike: J connected, TITAN hp 12819 -> 12754.
- Finish: repeated grapple offense cycles (announces incl. SCOOP);
  opponent never reached `down`, so no pin cover could start
  (pinAttempts=0, pinfall finish still owed). Match-rules clock
  600 s (disclosed, same rules mechanism as the prior 180 s proof;
  180 expired during grapple delivery at capture speed in run 3)
  expired, decision by hp, gameState=winner, TITAN WINS screen with
  REMATCH / MAIN MENU. Easiest difficulty disclosed.
- HUD on throughout: BANNON/TITAN names, health bars, timer,
  labelled buttons, joystick. Bodies large and readable; grapple
  pair coherent, no crystal-triangle deform in eye-check frames.

Capture settings (disclosed, game defaults untouched): headless
Chromium SwiftShader, phone-LOD arena GLB, procedural crowd on 2K
layout, POTATO perf tier, same-key setArenaPreset guard, action
camera. Draft playability proof, not a performance claim.

## Frame-difference (320x180 grayscale, mean abs / % pixels >12)

70->160 s: 61.65/91.6% (boot->entrances); 160->240: 35.95/65.5%;
240->280: 19.72/48.8% (locomotion/grapple); 280->320: 19.43/48.7%;
320->365: 16.22/40.1% (deliver/strike); 365->620: 20.85/50.3%
(offense cycles); 620->820: 16.31/37.1% (finish/winner).
Not static in any interval.

## Board (moves only on this play proof)

Bodies/models 55% -> 57% (weight 18, +0.36: deform-fixed bodies
proven in a full input-driven match, DQS compile fixes landed);
overall 46.1 -> 46.5, reported **46% wired-and-proven**.
No other system moves: pinfall finish, retargeted 0/5 in-match,
desktop-GLB real-GPU proof still owed.

## Ranked next steps

1. Pinfall finish on video: knockdown route (finisher/heavy chain)
   -> DOWN+ZONE pin cover -> count, same harness.
2. Default-settings run on a real GPU (desktop arena2k26.glb +
   2k-real crowd) for the performance claim.
3. Retargeted rig2k prone-pose fix, then redo gate (0/5 -> proven).
