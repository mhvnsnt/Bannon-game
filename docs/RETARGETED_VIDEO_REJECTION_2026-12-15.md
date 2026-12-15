# Retargeted in-match video REJECTED by owner — claim withdrawn — 2026-12-15

## Owner verdict, verbatim as relayed Dec 15, 2026 17:11 CST

> OWNER REJECTION Dec15 17:11 retargeted video: no movement, static/tiny
> bodies, CAIN ELIAS LOADING, procedural arena. Retargeted in-match claim
> WITHDRAWN. Redo gate: input-driven locomotion+strike+grapple,
> frame-difference measured + eye-checked, bodies large, HUD on, 2K arena
> visible or don't send. No default swap until redo passes. Document
> verbatim in repo.

Plain words: the video that was sent as proof of the retargeted
titan / cain_elias bodies in a match did not show what it claimed.
The bodies did not visibly move, they were tiny/static on screen,
CAIN ELIAS was still loading, and the arena shown was the procedural
arena, not the real 2K arena. That is not proof. The claim built on it
is withdrawn in full.

## What is withdrawn, exactly

- `docs/ROSTER_SWEEP_RETARGETED_2026-12-15.md` said: "Count: retargeted
  in-match proven 2/5 (titan, cain_elias)" and called titan/cain_elias
  "the evidence-backed candidates for owner-approved default swap",
  based on `docs/evidence/next-ranked-2026-12-15/bannon-retargeted-proof.mp4`.
  **That in-match-proven count is withdrawn: retargeted in-match proven
  is 0/5, not 2/5.** The video file stays in the repo as a record of
  what was rejected; it proves nothing and must not be cited as proof.
- No default swap was made before the rejection and **no default swap
  will be made until the redo gate below passes**: default-swapped
  stays **0/5**. TITAN and CAIN_ELIAS keep their existing default
  bodies (`assets/characters/titan/titan_attire01.glb`,
  `assets/characters/cain_elias/cain_elias_attire01.glb` in
  `CHAR_MODEL_DEFAULTS` / `roster.json` `default_model`); the
  `*_2k26rig.glb` bodies stay selectable variants only
  (`CHAR_ALT_MODELS` TITAN_2k26rig / CAIN_ELIAS_2k26rig).
- Creator-slot proof and ropes/mat/apron physics proof were part of
  the same expand-B lane and were **not** produced or claimed. They
  remain owed, under the same video standard.
- What still stands, because it never depended on that video: 5/5
  retargeted bodies landed and wired as variants with viewer-posed
  proof (docs/LANE4_RETARGETED_2K19_2026-12-15.md), and measured-
  working roster 108/108 (docs/RYUJI_TATSU_SUNK_FIX_2026-12-15.md).
  Board row unchanged and already correct:
  docs/WIRING_AUDIT_BOARD_2026-12-15.md, Retargeted animation 50%,
  "0/5 default-swapped, 0/5 in-match play-proven".

## Redo gate — all of it, or the video does not get sent

1. **Input-driven, not idle CPU drift:** the recording drives real
   inputs and shows, in order, locomotion (walk/run toward and around
   the opponent), a strike that connects, and a grapple/move with
   both deliverer and receiver playing the source animation so it
   looks like the source move on both bodies (source-animation law),
   with physics variation on top, not instead.
2. **Frame-difference measured:** movement is measured, not asserted —
   extracted frames compared numerically (frame-to-frame difference
   and body position/size change across the locomotion, strike and
   grapple beats), numbers reported with the video. A static or
   near-static capture fails its own measurement before it is sent.
3. **Eye-checked before sending:** frames from the actual final video
   file are looked at by the agent first: bodies moving, feet
   grounded, no loading text, no floating, no clipping through
   mat/ropes.
4. **Bodies large in frame:** close camera framing where skinning,
   facing and grounding are actually visible. Broadcast-distance tiny
   bodies do not count as proof of anything.
5. **HUD on:** names, life bars and labelled buttons visible the
   whole time (text dumps off never means HUD off).
6. **2K arena visible:** the real 2K arena (arena2k26.glb) is the
   arena on screen, with no procedural-arena fallback and no arena
   404 in the boot log — or the video does not get sent.
7. **Both bodies fully loaded before the action starts:** no
   "CAIN ELIAS LOADING" or any loading state inside the proof beats;
   bind state (model url, rig2k, bone count) logged from the running
   game and matching the bodies on screen.
8. **No default swap until this gate passes** for that body, per
   body: titan and cain_elias each earn the swap on their own redo
   proof, and cornerstone/kinpo/michiko stay variants until they have
   a roster match key and the same proof.

## Status of the redo

Not yet recorded. The next lane records it under the gate above and
lands the video, the frame-difference numbers and the bind log
together; percentages and the default swap move only on that proof.
Issue #718 (old Bannon archive) carries the same correction.
