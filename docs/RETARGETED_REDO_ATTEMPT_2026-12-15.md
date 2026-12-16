# Retargeted redo attempt — gate NOT passed, claim stays withdrawn — 2026-12-15

Plain words first: the redo was recorded the right way this time — real
2K arena attached before the match, both retargeted bodies fully loaded
before any beat, real keyboard inputs driving locomotion and a strike
that connected, HUD on, bodies large with the game's own action camera.
It still does **not** pass the gate in
`docs/RETARGETED_VIDEO_REJECTION_2026-12-15.md`: the grapple never
locked up, and eye-checking the frames shows both bodies prone/crawling
on the mat during idle/walk/attack states instead of standing and
playing the source animation recognizably. Per the gate ("or don't
send/claim"), **no proof video is claimed, retargeted in-match proven
stays 0/5, default-swapped stays 0/5**, and no default was changed.
This doc lands the measured attempt so the next lane starts from
evidence, not from zero.

Owner go-ahead on record: Dec 15, 2026 13:28 CST "Yes, go ahead and
build/boot/record and bake/land with Bannon-game tools anyway", and
17:09 "Get all that done". Roster counts use the corrected
denominators from `docs/ROSTER_AUDIT_ARENA_VIDEO_GATE_2026-12-15.md`
(76/76 roster characters + 29/29 candidate proposals; RYUJI_TATSU is
not a character and was not used).

## Method (proof route from the roster-audit doc, followed)

- Served Bannon-game main f479acc exactly (sparse checkout + on-demand
  blob materialization; a 404 means truly absent from main).
- Capture-only settings, disclosed, game default untouched:
  `bannon_arena_2k26_lod='phone'` (arena2k26_lod.glb; desktop default
  stays arena2k26.glb), procedural crowd `bannon_crowd_mode='2k'`,
  POTATO perf tier, disclosed same-key `setArenaPreset` capture guard
  (re-attach spiral, docs/ARENA_ATTACH_RETRY_2026-12-15.md), and in
  run 3 the game's own action camera (`CAM_CFG.mode='action'`,
  height -1.6, baseFov 36) for large bodies.
- Harness fails the capture unless `BANNON_ARENA_2K.status().ready`
  is true before `startFight()`, and unless both fighters bind to
  `*_2k26rig.glb` URLs before beats. Inputs are real keyboard events:
  D/ArrowDown locomotion (camera-basis closed loop toward/around the
  opponent), J/K/L strikes, G grapple then J position / K deliver.
- Match: TITAN (YOU, `TITAN_2k26rig`) vs CAIN_ELIAS (CPU,
  `CAIN_ELIAS_2k26rig`). Headless Chromium, SwiftShader, shared cell
  under heavy parallel-lane load (load average 10-50 during runs;
  renderer OOM/crash and disk-quota kills ended most attempts).

## Measured results (runs 2 and 3, the two complete beat runs)

Run 2 (512x288 broadcast cam):
- Arena: `arena2k26_lod.glb` 200 at 801.9 s, `ready:true` preset
  BUC_2K at 808.3 s, match preset NWC_2K, `loadFailed:null`, no
  banner. 951 responses (921x200, 21x206, 9x404); categories arena
  1/1, audience 9/9, audio 12/12, other GLBs 102/102, clips 504
  loaded — **zero arena/audience/audio 404s**. The 404s are the known
  `DIVING_HEADBUTT_GABLE__RECV` pair, `health` probe,
  `wwe2k26-teams.json` and three `BANNON_mocap_full_data*.json`
  probe paths.
- Both bound before beats at 1028.3 s: titan_2k26rig.glb rig2k=true
  175 bones; cain_elias_2k26rig.glb rig2k=true 175 bones. HUD names
  clean ("TITAN" / "CAIN ELIAS", no LOADING) from bind on.
- Locomotion: D held in closed loop, TITAN x -1.5 -> -0.83, distance
  to opponent closed to 1.57, then ArrowDown circle step.
- Strike: J/K/J/L pressed; CAIN_ELIAS hp 12500 -> 12308, state
  stumble — strike connected.
- Grapple: G pressed 3 attempts, **no lockup any time**
  (`GRAPPLE-NO-LOCKUP p1state=attack` x3). TITAN's attack state
  persisted for minutes of wall time under SwiftShader time dilation,
  so approach inputs could not move him into grab range (<=1.6 m).

Run 3 (854x480 action cam, bodies large):
- Arena `ready:true` at 248.9 s, both bound 379.0 s (same urls,
  rig2k, 175 bones), HUD on, life bars and labelled buttons visible.
- Locomotion closed distance to 1.76; strike J connected,
  CAIN_ELIAS hp 12500 -> 12412.
- Grapple beat started; capture was killed by a VM/service restart
  during the wait-for-idle before G. Later attempts (runs 4-26) were
  ended by renderer OOM/crash, disk-quota (EDQUOT) kills including
  deletion of the Playwright Chromium install, and boot-brick stalls
  under parallel-lane load. No later run beat run 3.

## Frame-difference numbers (run 3 video, 320x180 grayscale)

Mean absolute pixel difference / % pixels changed >12, 20-45 s apart
across locomotion+strike beats: 26.42/55.81%, 21.63/48.57%,
0.43/0.0%, 13.35/31.39%, 11.43/27.97%, 12.85/31.99%, 10.45/26.74%,
0.40/0.0%. Movement is real and measured, but much of the difference
is camera motion; two intervals are near-static. Numbers alone do
not pass the gate — the eye-check below is why.

## Eye-check (frames from the actual run 3 video)

Evidence frame: `docs/evidence/retargeted-redo-2026-12-15/run3-frame-460.png`
(plus frame-diff JSON beside it). What the frames show: real 2K arena
bowl, crowd, ring, HUD names/life bars/labelled buttons — and both
retargeted bodies **prone/crawling on the mat** across idle, walk and
attack samples (TITAN orange/blue lying left, CAIN_ELIAS horizontal
right), referee standing normally behind them. That is not the source
animation recognizable on both bodies, feet are not grounded standing,
and a grapple/move with deliverer+receiver playing the source move
was never reached. Gate lines 1 (grapple), 3 (eye-check) fail; lines
4 (bodies large), 5 (HUD), 6 (2K arena, no 404), 7 (both loaded
before beats) pass in run 3. Line 2 (frame-difference) is measured
above. Line 8: no default swap, per body or otherwise.

## Counts and board

- Retargeted in-match proven: **0/5** (unchanged). Default-swapped:
  **0/5** (unchanged). TITAN/CAIN_ELIAS keep attire01 defaults;
  `*_2k26rig` bodies stay selectable variants.
- Board: Retargeted animation stays 50%, overall stays 45%
  (docs/WIRING_AUDIT_BOARD_2026-12-15.md). Roster counts are the
  corrected 76/76 + 29/29, not 108.
- Creator-slot proof and ropes/mat/apron physics proof: still owed,
  not produced or claimed here.

## Next steps, ranked

1. Fix the prone in-match pose for rig2k retargeted bodies (state
   idle/walk/attack, model prone): check clip hips/root driving and
   ground snap for the 175-joint rig in-match vs the viewer pose
   test that passed. This is the real blocker, ahead of capture.
2. Re-record on an unloaded cell / real GPU with the same harness
   route; wait for idle before G, approach to <=1.2 m, lockup ->
   position -> lift -> deliver, eye-check frames before sending.
3. Cain Elias body is 1,113,551 verts (lane 4 doc) — a decimated/
   LOD variant would stop SwiftShader time dilation killing beats;
   titan is 95,386 verts by comparison.
4. Same-key arena guard in game code (already named in arena docs)
   so captures need no harness guard.
