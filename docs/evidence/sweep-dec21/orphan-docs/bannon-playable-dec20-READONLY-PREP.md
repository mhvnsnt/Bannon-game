# Bannon playable match — read-only prep (2026-12-20)

Status: BLOCKED on execution-risk approval. No code from the fresh clone
was run, checked out further, imported, or built after the risk notice.
No proof video, no gate numbers, and no movement claim exist from this lane yet.
Movement is NOT called fixed; owner verdict is still required after proof.

## Verified read-only facts
- Remote main verified before clone: mhvnsnt/Bannon-game
  0d7e816d66391b9a088b8c9ad3bcbb2e1dee2feb
- Fresh sparse clone created at ~/workspace/bannon-playable-dec20 (depth 1,
  blob:none). Sparse checkout of tools/godot-proof did NOT complete: the
  sparse-checkout call failed because a root file was passed as a directory,
  then the execution-risk notice stopped any retry.
- Root files present and read as plain text only: AGENTS.md, HANDOFF.md,
  README.md (plus other root files listed, unread).
- Godot binary already on machine: ~/workspace/tools/godot/
  Godot_v4.7.2-stable_linux.x86_64 (version printed before the risk notice:
  4.7.2.stable.official.ed1daf0bf). ffmpeg present.
- Prior local proof log (pre-existing, ~/workspace/bannon/godot-clean-run3.log):
  960x540 @30fps write-movie, 361 frames / 12s took 10m21s on llvmpipe
  (~1.13s/frame). Budget estimate only: a ~38s demo (~1,140 frames) is
  roughly 30-35 minutes render on this VM. Labelled estimate, not a promise.

## Exact approval wording needed from owner
Owner must say, in plain words, words to this effect (exact yes):

"Yes, go ahead and run the code from the Bannon-game clone at
~/workspace/bannon-playable-dec20 — check out tools/godot-proof and the
character/arena assets, edit the Godot proof scene there, run Godot and the
gate scripts, and render the proof movie. Do not push to main."

Until that yes is given, this lane stays read-only.

## Plan to execute immediately on yes (no re-briefing)
1. Sparse-checkout correctly (directories only):
   tools/godot-proof, assets/characters, and the arena/ring asset paths the
   existing proof already references. Confirm main is still 0d7e816.
   Never commit/push from the sparse tree; do not push main at all (task law).
2. Read tools/godot-proof/main.gd, main.tscn, project.godot, prep_clips.py,
   route_gate.py, run_movie.sh as text first. Reuse the existing cleanliness
   gate and route gate and their thresholds; extend frame coverage, do not
   weaken thresholds.
3. Inventory clips already wired (task states: waist lock, punch, chokeslam;
   locomotion idle/walk/run/strafe) and search the held clip bank for source
   clips for: entrance/start, down, getup, pin cover, referee count.
   Source clips only. If pin-cover / getup / referee source clips are not
   held, name that as a defect and fail loud — no hand-tooled pose, no
   procedural capsule referee, no procedural ring/crowd fallback.
4. Build the playable match in the Godot scene (new match script alongside
   main.gd, minimal edits to existing proof files):
   - States: START_BELL -> LOCOMOTION -> STRIKE -> GRAPPLE_LOCKUP ->
     LIFT_THROW (chokeslam) -> DOWN -> GETUP (once, mid-match) ->
     second throw -> PIN_COVER -> REFEREE_COUNT 1-2-3 -> WIN ->
     REMATCH_PROMPT. Rematch resets HP/momentum/positions.
   - Keyboard: WASD/arrows move (walk, Shift=run, A/D strafe relative to
     opponent facing), J strike, K grapple, L pin when opponent down and
     HP low, R rematch at prompt. Labeled buttons on HUD mirror these.
   - Simple AI opponent: approach when far, strafe/circle at mid range,
     strike/grapple in range on a cooldown, getup after down time,
     kick out of early pin only if HP above threshold (demo route forces
     the finish by HP, deterministically).
   - HP 100 each; strike -6, throw -18; momentum 0-100, +8 strike landed,
     +15 throw, decays slowly; momentum shown as bar. Pin succeeds only
     when defender HP <= 25.
   - HUD stays: BANNON / VIPER names, life bars, momentum bars, labeled
     buttons. Text dumps off: no debug overlay, no move-name banners;
     only bell, pin count 1-2-3, win lower-third, rematch prompt.
   - Camera: broadcast side angle, bodies large in frame, smooth follow
     of midpoint, no cuts during grapple/throw/pin.
5. Deterministic scripted demo route (seeded, fixed timestep inputs, same
   state machine as keyboard play — demo drives virtual inputs, not a
   separate animation timeline): bell, walk-in, strafe circle, run,
   strike exchange, waist-lock grapple, chokeslam, down, getup, second
   grapple/throw, pin cover, referee count 1-2-3, win, rematch prompt.
   Target ~36-40s at 30fps write-movie, 960x540.
6. Gates every frame of the demo: existing cleanliness gate (bone scale,
   joint sanity, floor penetration, NaN/root checks as already defined)
   plus route gate asserting every state above was entered in order,
   HP/momentum changed as specified, pin count reached 3, win fired.
   Report exact numbers: frames checked, failures per check, states hit.
7. Eye-check proof frames (tile sheet: bell, walk, strafe, strike,
   lockup, lift, impact, down, getup, cover, count, win) before sending.
   Bodies large, defects named honestly.
8. Deliverables: changed-file list (diff stat, no deletions), proof mp4 in
   ~/workspace/bannon/, tile png, gate log. Sweep verified local copies
   (import cache / .avi intermediate) keeping the proof mp4. Do not push.

## Known gaps to name in the eventual report (expected, verify on yes)
- Referee: no referee model was in the fighting-clean proof per the task;
  placement/count animation is a gap unless a held source referee asset/clip
  is found. Count may be HUD + bell only — that is a defect, not a feature.
- Crowd: real ring kit only; crowd/arena dressing completeness unverified
  in this lane (read-only). Name whatever is missing on screen.
- Camera: single broadcast angle; no hard-cam cuts, no replay.
- Pin cover / getup source-clip availability unverified until clip-bank
  search on yes. No substitute poses will be hand-tooled.
- AI is simple by design (approach/strike/grapple/getup), not 2K26 AI.

## Ranked next steps after yes
1. Execute plan above, one demo render, gates, eye-check, deliver proof.
2. Owner verdict on movement/cleanliness before any "fixed" claim or merge.
3. Only then: referee source asset + count clip, crowd dressing, entrance
   clips — each as its own proof wave.
