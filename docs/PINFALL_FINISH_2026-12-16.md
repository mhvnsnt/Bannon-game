# Pinfall finish, closer camera — playable proof (2026-12-16/17)

BANNON vs TITAN, real keyboard input end to end, owner-approved run of the
game code (2026-12-16). Highlight video:
`docs/evidence/pinfall-2026-12-16/pinfall-highlight.mp4` (105s, 768x432,
25fps, upscaled from the 320x180 capture; segments 135-160s entrances/match,
200-235s strikes, 818-853s finisher + pin + three-count, 862-872s winner).
Harness: `docs/evidence/pinfall-2026-12-16/pin-harness.cjs`. Full run log:
`pin-run.log` / `pin-log.json` in the same folder.

## What happened in the proof run

- Arena: `arena2k26_lod.glb` returned 200; arena ready/attached, preset
  `NWC_2K`, `is2K:true`; no procedural fallback banner in any eye-checked
  frame. Final arena state ready/attached `NWC_2K`.
- Fighters bound: BANNON `assets/models/BANNON_rigged.glb` 58 bones; TITAN
  `assets/characters/titan/titan_attire01.glb` 52 bones. Entrances done
  official at 144.1s.
- Camera: default broadcast (no action-cam override), sampled
  `[-0.4, 3.22, 5.63]` at match start after the closer-camera change.
  HUD, names, life bars and labelled buttons (RB / RUN / MOD, joystick,
  labelled action buttons) visible in every eye-checked frame. No debug
  lines seen in any frame; no Skeleton/Axes/Box helpers exist in the match
  scene code (only a GridHelper in the moveset-preview viewport).
- Offence: 31 strikes, 0 grapples, 1 finisher, 2 pin attempts, 16
  opponent-down samples. TITAN HP 13000 -> 10642 before the finisher.
- Finisher at 822.9s: Shift+Space, momentum 100, bank 0, positions
  p1 `1.2,0.81` p2 `1.85,1.65`. Announce `GERMAN SUPLEX / BANNON` at
  829.8s (file-given finisher `THE STRUCTURAL COLLAPSE`, grapple,
  `BACK_SUPLEX`, deliver `toss`; German release phase 0.2222 from German
  Suplex 6 motion 50984 — `BACK_SUPLEX` 0.1436 is German Suplex 7 motion
  15409 and was not overwritten).
- Pin input at 841.5s: `s+Tab` (down + ZONE), distance 0.62, zone label
  sampled `ZONE: IRISH WHIP / TOSS`, TITAN HP 10417/13000. Pin state at
  842.8s: active, attacker `pinCover`, victim `pinnedDown`, label
  `Turn & Cover`, victim HP ratio 0.801, count 0 of 3.
- Referee count: `referee: ONE!` at 846.0s, `referee: THREE!!! PINNED!`
  at 849.3s (the TWO announce fell between harness samples; ONE and THREE
  are in the log and the count interval is the game's 1500ms beat).
  TITAN HP went to 0.
- A second `s+Tab` cover at 849.3s (HP 0) started another `Turn & Cover`
  and counted ONE at 865.8s before the winner state landed — the game
  allows a cover on the already-pinned man during the winner delay. Named
  here, not hidden; it is in the highlight's last segment.
- Winner: `BANNON WINS / 1 — 0` at 869.9s; winner screen reads
  `BANNON DESTROYS TITAN IN BRUTAL SHOWDOWN AT ARENA!` (frame f-871).
- Responses: 1030 total — 930x200, 91x206, 9x404. Unique 404s:
  `health`, `assets/moves/clips/DIVING_HEADBUTT_GABLE__RECV.json.jgz`,
  `assets/moves/clips/DIVING_HEADBUTT_GABLE__RECV.json`,
  `assets/data/wwe2k26-teams.json`, `BANNON_mocap_full_data.json`,
  `BANNON_mocap_full_data__1_.json`, `assets/BANNON_mocap_full_data.json`.
  Zero arena/audience 404s.

## Code changes that made the finish reachable

All in `BANNON_v150.src.html`, built to `BANNON_v150.html`, copied to
`index.html` (byte-identical). No file deletions.

1. Closer broadcast camera: distance `clamp(4.2 + sep*0.45, 4.6, 8.0)`,
   target height 2.9 low / 3.3 standing, `hardZ = 3.1 + dist*0.55`
   (was ~9.4-11.5m out at 4.5m high; now ~5.7-7.6m, still outside the
   ropes, separation-scaled).
2. `DMG_SCALE` 8.0 -> 20.0 (measured: solid strike ~130-190 vs TITAN
   13000 HP at 8.0, 68-100 landed hits; 52 strikes only reached 11835).
3. Strike finisher/signature hits force knockdown in `applyDamage`.
4. AI pin kickout: one roll per needle entry into the green zone instead
   of a roll every 20ms tick (was ~13.5%/tick at full HP, escape in
   ~0.15s; pinfall mathematically unreachable). Formula
   `min(0.92, 0.05 + 0.65 * victimHpRatio^1.5)` — fresh victim still
   kicks out, finisher + cover at ~65-80% HP can finish (this run:
   ratio 0.801, counted three). Invisible `window.__pinState` added for
   logging.
5. Earned grapple finisher/signature: `_finisher`/`_signature` marking,
   `_earnedGrapple` stamp through `execGrappleMove`/`grappleDeliver`,
   delivery effort scaled for earned moves (load x0.42, severity 0.45,
   rateFloor 0.90, stallT 3.0 — rateFloor alone could not help when load
   ratio >= 1), suplex bridge no longer floors the attacker on an earned
   move, attacker recovers to idle at release instead of staying in
   `deliver` ~23s while the victim got up.
6. Turn & Cover drag: a cover near the ropes drags victim and attacker
   toward ring centre (victim clamped x ±2.3, z ±1.45) before the count.
   Without it every corner finisher died on an instant rope break
   (victim z=-1.87/-1.96 vs rope-break threshold 1.83, pin broken at
   count 0 repeatedly).

Pin animation pairing is the code's own: attacker `pinCover` ->
`pin_cover` clips `803B0F4645F97C38` / `803B104645F97DEB` /
`803B114645F97F9E`; victim `pinnedDown` -> `lying_idle` clips
`4807A1A0BE608F22` / `5BD4C6B48349BD6D` / `8026904645E7FB61`; kickout
role `pin_kickout` `12994B88AE6261E4` / `12994D88AE62654A` /
`129CCF88AE657807`. Hash names only, as given in the files. Eye-check:
cover frames show attacker over the downed victim in the ring; at
320x180 capture the pose reads dark and small — named as a capture limit,
not claimed as clean source-identical animation.

## Capture settings (disclosed)

Headless Chromium SwiftShader, viewport 640x360 deviceScaleFactor 0.5,
video 320x180 upscaled to 768x432 for the highlight. Phone-LOD arena GLB,
procedural crowd on the 2K layout, POTATO perf tier, same-key
`setArenaPreset` guard, easiest difficulty, rules time INF / SINGLE /
koWin false (INF is the game default). Match setup via game API
(BANNON YOU vs TITAN CPU); all gameplay keyboard input.

## Proven / not proven

Proven: opponent down from the finisher, DOWN+ZONE pin input, pin state
(`pinCover`/`pinnedDown`), referee count to THREE PINNED, BANNON win
state and winner screen, 2K arena default ready/attached with no
procedural fallback, HUD/names/life bars/labelled buttons on, closer
default broadcast camera, no debug lines in frames.

Not proven: TWO announce sampled in the log (fell between samples);
pin pose readability at capture resolution; signature banking reliability
(Shift+J often did not spend momentum in earlier runs); balance beyond
this matchup; real-device performance. Board stays 46% — this proof
closes the pinfall + closer-camera items owed from the 2026-12-16 board
without a stated denominator change to move the percentage.
