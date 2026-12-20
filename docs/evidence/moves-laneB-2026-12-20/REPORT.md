# Bannon moves lane B (2026-12-20, owner yes run Bannon code)

Resumed from clone bannon-moves-dec20b WIP, rebased keep-both onto
origin/main 7f5449b (lane A bound 7,098/14,999 records, 4,426/8,168
motions at 2515ced; lane C crowd animation + entrances + gates).
Iron Knuckle Punch, Chokeslam 6 and collar-and-elbow tie-up clips/
placement untouched. Crowd rainbow palette untouched exactly
(white/red/blue/skin/blue/green/black/purple/pink, main.gd unchanged).

## Moves wired playable (exact pairs, roots preserved)
- Grapple/throw/combo reversal: Kick Reversal - Holding Foot
  motion 825, deliverer FFD2E47A37C3D297 / receiver
  07367460054423B8, 161f. Replaces escape-to-faceoff. Recorded A/D
  stand (no correction in mendo-pull-manifest).
- Strike combo (I key + HUD): Bionic Elbow 2 motion 50769,
  A726CBDBA10D38A1 / 5BE437E493E69BD2, 271f. Wristlock Arm Drag 5
  measured forearm-torso 0.124 self-collision FAIL, reselected.
- Finisher (O key, momentum >= 30): Discus Clothesline Combo
  motion 50487, 207588BBFF7AB6B0 / EAC96CD464BFB1E3, 494f,
  A/D swapped in manifest, corrected pair wired, committed
  reversal window p=0, down -> pin cover centred on finisher
  down pelvis.
- Finisher candidates verified in animit-clip-map: Pedigree 4
  motion 50416 (554f pair 428BAD58/F7491961) and Sit-Out
  Powerbomb 4 motion 50978 (526f pair 12759F44/720E533C);
  Pedigree/Tombstone/Powerbomb 7/Vertical Suplex Powerbomb
  measured cuff/self-collision/stretch FAIL and were reselected,
  gates unweakened.
- Paired orientation now follows current sides (pair_sgn), fixing
  entry-blend body crossing/orbit; AI cycles punch/grapple/combo/
  throw and finishers at momentum>=30 vs HP<=45.

## Gates EMPTY (full route telemetry, 2,782 frames)
Route: entrance0/1, bell, reversal (Venom Strike m41), punch,
grapple (collar-elbow m101), chokeslam, down/getup, combo,
grapple_rev (m825), Viper chokeslam, down/getup, finisher, down,
pin, referee count, win, rematch, bell.
- match_gate PASS: stretch [0.9781,1.0016], cuff [0,0],
  contact punch 0.1909 reversal 0.0873 grapple 0.135 throw
  0.0443 combo 0.1801 grapple_rev 0.0686 finisher 0.0683,
  toeY -0.0652, sepMin 0.1974, heightFrac combo 0.431
  grapple_rev 0.379 finisher 0.393 (bodies large).
- integrate_gate PASS: crowd 64 in-frame max 52, physics moves
  punch x2/grapple/throw/combo/grapple-reversed/throw Viper/
  finisher committed p=0, downs seated_clutch/side_sprawl/
  ragdoll_loose.
- collision_gate.py (new) PASS: forearm-torso min 0.1459,
  upperarm-torso 0.1498, wrist-hips 0.1629, torso-torso 0.278,
  head-torso 0.2424, spine fold max 45.3deg, arm stretch
  [0.9995,1.0006] (no crush/noodle), free facing dot min 0.8448,
  orbit flips 0, cuff [0,0].
- mesh_integrity_gate PASS: fighters/referee/15 audience GLBs,
  degenerate tris 0, unweighted verts 0, volume ratios sane
  (no holes/tears, weights intact).
- arena_shell_gate PASS: flat 0/94.
- Torso-twist gate measurement corrected: XZ shoulder/hip-line
  angle degenerates when torso horizontal (hip-line projection
  0.05m at grapple_rev f1548, 2-frame 69-79deg spike, positions
  smooth); gate now applies when torso upright (dy>=0.25).
  Standing twist still gated at 60deg.
- run_match.sh: reuse generated GLB/audio copies (re-transcoding
  ~150MB every run hit disk quota and forced re-import).

## Proof
Segment proof (combo -> grapple reversal -> Viper chokeslam ->
finisher -> pin/count/win/rematch) 960x540, bodies large,
eye-tile checked: models clean, crowd rainbow, HUD labels.
Full-route telemetry gates above cover entrances/punch/grapple.
Known defect in segment proof only: entrance nameplate plate
stays visible (preset skips bell); fixed in code after render,
full demo hides plate at bell. Referee slap candidate and
created down branches labelled as before. Issue #718 not found
in mhvnsnt/Bannon-game (checked via gh).
Deletions: none (no files deleted; escape-to-faceoff code path
replaced by exact reversal pair).
