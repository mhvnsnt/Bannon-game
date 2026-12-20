# Bannon integrate final (lanes A+B+C) — 2026-12-20

Owner yes Dec 20 00:54 CST: run Bannon code in all three clones.
Merged into main 1504690, keep-both, zero file deletions:
- A f872616 (bannon-integrate-dec20a): M-Endorphin physics
  (mendo_physics.gd port of be1f1f4 modules) into playable match,
  crowd 64 / referee / single-owner lighting.
- B c6a6409 (bannon-integrate-dec20b): exact getup motion 70
  894EAF0D, pin cover motion 153 (80269246/80268E46), referee
  count candidate 803B1646, Viper-attacker mirrored exact pairs.
- C 46d4408 (bannon-integrate-dec20c): arena shell fail-loud gate,
  per-group flat telemetry, 132-entry bf01 fetch manifest.

Conflict resolution (match.gd / run_match.sh / AGENT_COMMS.md /
main.gd): B attacker/defender roles kept; A physics generalized to
those roles (velocity impulse per attacker approach speed, reversal
windows pre-contact, ground branch/tired/surface slide+earned yaw
on the down defender, slide away from centre). Punch / collar-elbow
/ chokeslam exact clips and placement untouched. Referee uses lane
B _apply_referee (steps to pin, kneeling count clip). Shell gate
also wired into run_match.sh (fail-loud before render, same as
run_movie.sh); missing texmap/GLB now exits 3 with a named message
instead of a traceback. integrate_gate.py updated to the final
route (5 physics moves, attackers [0,0,0,1,0], 3 downs, defenders
[1,0,1]); no threshold weakened.

## Gates (all PASS, movie telemetry 1728 frames)
- match_gate.py: PASS frames=1728 stretch=[0.9781,1.0015]
  jump=0.6134m rot=57.05d toeY=-0.0534 sepMin=0.2146 cuff=[0,0]
  contact punch=0.1909 grapple=0.1475 throw=0.0443
  throwHipsMax=1.8268 pin count 3, getup rise x2, referee count
  kneeling, crowd in frame.
- integrate_gate.py: PASS crowd=64 crowd_in_frame_max=51
  referee=referee_00_2019 lights gated; physics moves punch
  FAST/HARD imp=2.074 reversal approach p=0.616 fail, grapple
  entry p=0.441 fail, throw lift p=0.268 fail, Viper throw lift
  p=0.324 fail, final throw committed p=0; downs seated_clutch
  2.03s / bounce_sit_up 1.47s / ragdoll_loose TIRED 2.4s slide
  0.1m yaw 14.5deg, all CREATED labelled, kip never automatic.
- arena_shell_gate.py: PASS flat 94/94 (shell 64/hdr 20/curt 4/
  wallL 3/wallR 3), hidden 16, mapped 0, fetch manifest 132.
- route_gate.py x3: PASS 471f each, 1 distinct hash f5f49a0c,
  arena_flat_groups {shell 64, hdr 20, curt 4, wall 6}.

Gate JSON in this folder: match-gate.json, integrate-gate.json,
arena-shell-gate.json, route-gate.json. proof-tile.jpg eye-checked.

## Proof
~/workspace/bannon/bannon-integrate-final-proof.mp4
960x540, 30fps, 1728 frames, 57.6s, 40MB,
sha256 535bf9c30d414e87577e5dab7a2b28d6db9eff57b5f563918e03746f6c20ecab
Tile eye-check: punch, collar-elbow, chokeslam, Viper getup,
Viper-attacker chokeslam lift, Bannon getup, final chokeslam,
pin cover + referee kneeling, count 2. Models clean, HUD
names/bars/labeled buttons visible, crowd/referee in frame.

## Defects (named, not hidden)
- Arena shell 94 meshes flat/untextured (source textures unheld;
  bf01 fetch manifest is the route, gate fails loud on regression).
- Crowd pastel uniform tint, no seats/barricade, black announcer
  table.
- Referee count clip is a static kneeling hold (no slap motion;
  numbers are HUD).
- Reversal pair clips not wired: free-play reversal success =
  escape to faceoff, no fake clip.
- Created ground branches are rigid slide/yaw only; source poses
  never edited. Surface friction values are labelled estimates.
- Momentum bar decays to empty during long chokeslam clips.
