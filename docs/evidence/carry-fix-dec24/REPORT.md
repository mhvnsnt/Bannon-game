# Cage slow-motion + grapple facing fix + carry system (Dec 24-25)

Owner verdicts Dec 24 23:28 CST: cage proof played in slow motion
(intentional or lag?); grapple Bannon turning wrong direction away
from opponent, opponent floating mid-air, no contact. Fix every
move with the same bug, name it, industry-standard way, no
shortcuts. Then: full throw impact/detach/ejection proof, more
moves like that, explain source-exact animation files; WWE carry
system (powerbomb, fireman's, other positions, toss branches);
expand carry to any move / signature / finisher / grapple hold RB,
carry walk, labelled moveset creator slots.

Signed: Muse Fringe

## Slow motion: capture bug, not intentional, not lag
Demo sim advanced exactly 1/60 s per rendered frame regardless of
movie fps. The cage proof movie was written at --fixed-fps 15, so
248 frames = 4.13 s of sim played over 16.53 s = 4x slow motion.
Fix: _process substeps the 60 Hz sim by round(delta*60) per
rendered frame (delta = 1/movie-fps). Normal speed at any movie
fps, telemetry stays 60 Hz, fixed-fps 60 route unchanged (1 step).
Proof: cage-throw-normal-speed.mp4 227 frames / 30 fps / 7.57 s
(sim 453 frames / 60 = 7.55 s). Intentional slow version is a
separate encode, cage-throw-intentional-slow-motion.mp4, 4x
setpts, 30.23 s, no burned-in label (owner law Dec 24 23:43).

## The grapple bug, named
Paired-animation dock/yaw inversion (paired-animation placement
error): the cage press placed the defender with node yaw =
attacker yaw + 180 and attacker node yaw toward the wall. The
clips already carry facing in their root quaternions (attacker
root yaw 180, defender identity), so the extra 180 double-flipped
the defender and the attacker body faced away from him; attacker
root motion then carried him away from the floating receiver.
Measured before: overhead wrist-to-defender-hips/chest contact
median 1.267 m (no contact). Industry fix (how WWE 2K docks
paired animation): defender node at attacker J_Opponent frame-0
offset, both nodes share pair yaw, pair yaw set so the attacker
body faces the throw direction. J_Opponent offset conversion
measured (x,-y,z) cm->m. After: contact median 0.300 m, min
0.180 m (registry contact_min for this pair 0.184).

## Every wired move evaluated for the same bug
All other paired moves already use the correct dock and were not
changed: Iron Knuckle Punch, Reversal - Venom Strike,
Collar-and-Elbow Tie-Up (motion 101), Bionic Elbow 2 combo,
Kick Reversal - Holding Foot, Discus Clothesline finisher,
Chokeslam 6, pin cover (motion 153) all place via _place_pair /
shared pair yaw (fyaw both pair_yaw_deg) with roots preserved;
getup is single-actor. Cage press was the only +180 defender
placement in the game. New carry positions use the same two
correct docks only: J_Opponent (_place_jopp_pair) or shared-space
(_place_pair), gated by carry_gate.py contact per position.

## How the move is made (source-exact files)
Gorilla Press Slam 2, WWE 2K26 motion 50880. Attacker clip
425D2887F815C381 (root grounded, J_Opponent track frame-0
(-15.4, 0, -127.1) cm), defender clip F8CD1490EC5FE1B2 (root
rises to -250 cm overhead). Registry mode
defender_at_attacker_j_opponent_frame0_yaw, gate pass, contact
0.184. Clips baked verbatim (roots preserved, quaternion/translation
axis conversion only) by prep_match_clips.py into clips_match.json;
175-joint 2K26 rigs play them FK exactly as authored; charge is
throw strength only (WWE way), release hands the defender to
ballistic cage physics (panel dent/bend/detach/hole/eject).

## Carry system (WWE 2K way)
Hold RB (joypad right shoulder) / G / APEX LIFT near opponent +
direction picks position; walk while holding (both nodes docked
rigid, attacker legs layered from exact walk clip, upper/lower
body mask); release RB = slam branch (exact clip resumes),
strike = toss branch (ballistic, cage detach/eject when cage on),
combo = signature branch, finisher = finisher branch (30
momentum). Labelled moveset slots: tools/godot-proof/
carry_moveset.json.
- overhead: Gorilla Press Slam 2 motion 50880 (above)
- fireman: Fireman's Carry Roundhouse Kick motion 50774,
  71EFD44308715D97 / BDA5102B40E56EC4, J_Opponent (-3,0,-86) cm
- powerbomb: Powerbomb 4 motion 50871, CECFE9A9B3F2DAD5 /
  6D8435B2091331A6, shared-space pair
- shoulder: Samoan Drop 5 motion 50856, C1FC03FE0CF123B2 /
  0B8C17F518A70581, shared-space pair
- tombstone: Tombstone Piledriver 3 motion 50676,
  A356D13F097B876A / EE2CC5361645F579, J_Opponent (-5,0,-103) cm
- marching: Marching Suplex motion 50864, 862B4FFAF1446B4B /
  7BDC8BE0B4A38AD8, J_Opponent (-21,0,-106) cm
A/D roles measured by root height (grounded = attacker).
carry_t per position = defender root-height plateau frame/60.

## Proof / gates
- Cage route: release level 3 from overhead (0.298, 1.940),
  panel 10 detach damage 1.185, ejected land x=6.710 outside
  cage half 4.074. CAGE GATE PASS.
- Carry route (all 6 positions lift/hold/walk/slam):
  CARRY GATE PASS, hold wrist-contact medians fireman 0.302,
  powerbomb 0.282, shoulder 0.381, tombstone 0.206, marching
  0.363, overhead 0.291 m.
- Videos (workspace bannon-carry-dec24-out): normal-speed cage
  throw full impact/detach/ejection, intentional 4x slow-motion
  version, carry positions proof. Eye-checked tile: overhead
  contact, throw to cage, panel detached/hole, body outside.

## Honest limits
- Carry hold pose is the exact source carry frame; walk legs are
  layered, defender pose frozen at carry frame while walking.
- AI does not use carry yet. Cage smash audio still owed.
- Owner play-test verdict owed; movement not called fixed.

Signed: Muse Fringe
