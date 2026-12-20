# Bannon Godot playable match — 2026-12-20

Owner direction: yes run Bannon code in all three clones; Iron Knuckle
Punch + Chokeslam looked good, keep untouched; grapple lockup is a
collar-and-elbow tie-up exact source, never waist lock presented as
lockup; models stay clean every animation; HUD names/life bars/labeled
buttons stay; no procedural ring/arena fallback.

## What is playable

`tools/godot-proof/run_match.sh --play` (or
`godot --path tools/godot-proof res://match.tscn`):

- Bell -> free locomotion (WASD/arrows, face opponent, Shift run,
  strafe by lateral move) -> J Iron Knuckle Punch -> K collar-and-elbow
  tie-up (motion 101 pair 00101a002/00101b002) -> U Chokeslam 6 ->
  down -> getup -> second chokeslam -> down -> L pin -> referee count
  1-2-3 -> win -> R rematch (HP/momentum/positions reset).
- Labeled HUD buttons mirror keys and are clickable; BANNON/VIPER
  names, life bars and momentum bars stay; no text dumps.
- Simple AI: Viper approaches when far, circles at mid range, holds in
  range, gets up after down time, kicks out of an early pin only if
  HP > 30. AI offence is a named gap (paired clips are Bannon-attacker
  exact; Viper-attacker pairing not wired yet).
- HP: punch -12, tie-up -8, chokeslam -30; pin succeeds at HP <= 30.
  Momentum +8/+6/+15, decays slowly, shown as bars.
- Real 175-joint 2k26rig BANNON/VIPER, real 2K ring kit
  + arena from the fighting-clean proof. Punch/chokeslam clip pair,
  placement and yaw are the proof's exact values, untouched; paired
  clip time is frozen during the 0.55 s entry blend so the full exact
  clip then plays unblended.

## Deterministic demo + gate

Demo drives virtual inputs through the same state machine
(`-- --demo --telemetry=<path>`), 1,189 frames / 39.6 s at 30 fps.
Match gate (`tools/godot-proof/match_gate.py`, same cleanliness
thresholds as route_gate.py, unweakened) PASS:

- segments bell,free,punch,free,grapple,free,throw,down,getup,free,
  throw,down,pin,count,win,rematch,bell
- stretch [0.9816,1.0015], jump max 0.6334 m/frame, rot max 57.05 deg,
  toe y min -0.0874, pelvis sep min 0.2426, handcuff runs [0,0]
- contact punch 0.1909, grapple collar/elbow 0.1566, throw 0.0257
- throw receiver hips y max 1.8058, end hips [1.1109,1.0852]
- body height fraction median bell 0.454, free 0.422, grapple 0.433,
  punch 0.407, throw 0.408 (bodies large)
- pin count reached 3, Viper HP 100->88->80->50->20, rematch reset
  HP [100,100]

Locomotion clips identified from the held bank: walk/jog cycle
5650ECD5 (non-move motion 50, 59f), run 5650EBD5 (38f), roots
stripped, engine owns position/facing.

## Named gaps / defects (not substituted, not hidden)

- Referee count clip: not held. Reach - Referee 011BF2B7 is a reach,
  not a count, and is not in clips-animit. Referee model
  (referee_00_2019, 176 bones, all majors present) eye-checked
  rendering as a wireframe/checker suit (jm_body texture), so he is
  hidden until a textured referee is wired; count is HUD 1-2-3 + bell.
  No procedural referee/count substitute.
- Getup clip: Instant Recovery - Supine motion 9150 / Prone 9160 are
  file-known with 0 clip records in the bank. Getup is a blend from
  the chokeslam defender down end pose to idle with a lift arc.
- Pin cover: plain cover clip not identified in bank; Rolling Pin
  pair 97D8E0AB/E2AEF4A2 (motion 50522) entered at its cover portion
  (frame 180/285). Eye-check verdict pending on proof tile.
- Strafe: no facing-opponent strafe cycle identified (motion 58
  clips turn to travel direction); lateral move uses walk cycle.
- AI offence: Viper does not strike/grapple yet (see above).
- Crowd/arena shell textures: same state as fighting-clean proof
  (shell texture mapping not held, 94 meshes dark-dressed).
- Camera: single broadcast angle, smooth midpoint follow, no cuts.

## Ranked next steps

1. Owner verdict on proof video/tile (movement, pin cover, getup).
2. Pull referee count + getup + plain pin cover source clips exact
   (general_purpose/referee/chain_wrestling banks in anim26 bundles
   41-55 are the classified source), wire with same gate.
3. Viper-attacker paired clips for AI offence; strafe cycle.
4. M-Endorphin physics variation layer on top of source-exact base.

## Proof video (2026-12-20)
- ~/workspace/bannon/bannon-godot-playable-match-proof.mp4 (38.9s,
  960x540) + bannon-godot-playable-match-tile.png, eye-checked:
  bell, punch contact/down, collar-elbow, chokeslam grip/down,
  second chokeslam, pin count. Bodies large and clean, HUD
  names/bars/labeled buttons visible.
- Full single render OOM-killed repeatedly under shared VM load;
  video is 4 deterministic demo segment captures concatenated
  (--demo-until / --demo-from=throw1/throw2/pin). The 0.8s free
  walk between getup and the second chokeslam is not in the video;
  it is in the gate telemetry. Demo is virtual inputs through the
  same state machine; playable is keyboard/buttons free play.
