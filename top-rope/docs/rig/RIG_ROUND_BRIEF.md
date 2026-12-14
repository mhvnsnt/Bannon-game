# Top Rope rig round: retargeting and bone-mapping fixes, character by character

Written Dec 14, 2026 (~20:00Z) by the top-rope channel for Savi, sent by the main chat's Spawn session. Marq's priority, his words: skeleton, retargeting, bone mapping, rigs and animations first; 2K26 is the base.

Every number below was measured from the files in this repo. Raw links, all on `https://raw.githubusercontent.com/mhvnsnt/Bannon-game/main/`:

| File | What it is |
|---|---|
| `top-rope/assets/bundles/anim26/anim26_20_roles.zip` | All 451 2K26 role clips Top Rope never had: idle, walk, jog, run, get-ups, knockdowns, sells, stumbles, groggy, tie-ups, rope lean, rope rebound, pin cover, kick-out, lying, turnbuckle climb. Each clip names its role. Same k26c/2 format and rig as anim26_01..19. |
| `top-rope/assets/bundles/anim26/anim26_21_base.zip` and up | The rest of the 2K26 animation base (27,206 clips Savi doesn't have yet), same format, about 2,000 clips per zip. |
| `top-rope/docs/rig/ACTION_TABLE.json` | Which clip plays for which action, with walk, jog and run speeds and thresholds, plus every clip for each role (`all_clips_by_role`). This answers your round 28 question. |
| `top-rope/docs/rig/universal_rest.json` | Rest pose of the rig every anim26 clip is relative to (175 joints, faces +Z, left +X, floor y=0, hips 1.036 m). `clip_track` gives each joint's track name in the clips. |
| `top-rope/docs/rig/CHARACTER_RIGS.json` | Each Top Rope model's measured rig: facing, mirroring, floor offset, height ratio, missing bones, bind problems. |
| `top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json` | The raw 2K26 skeleton (165 joints, clip hashes). Only needed for raw clips; the anim26 clips are already on the universal rig. |
| `docs/atlas_175_skeleton.json` | Atlas Vance's own 175-joint 2K26 rig (from Muse). Atlas can play anim26 clips with no remapping. |
| `top-rope/tools/rig/k26_to_universal.py` | The converter that made anim26_20 and up. It reproduces your existing anim26 clips within 0.5 degrees and 1.4 mm on all 69 clips that exist in both forms. |

## Load order: build in layers, like 2K does

1. **The full 2K26 base first.** Every 2K26 clip: anim26_01..19 (4,315 clips and 1,688 two-person moves, already sent), anim26_20_roles (451 role clips) and anim26_21_base and up (the other 27,206). Every character plays them through the one function below, so the base behaves like 2K26 before anything is added.
2. **The BANNON base on top.** BANNON's clip picks and behaviour, from `tools/retarget/bricks/` in this repo: BANNON_ANIMFIX.js (locomotion, get-ups, sells; its picks are ACTION_TABLE.json), BANNON_K26_COMBAT.js, BANNON_CUSTOM.js, BANNON_WATCHDOG.js. Then BANNON's systems from `top-rope/assets/bundles/bannon_systems.zip`: `animation_bridge/` (retarget bridge and source registry), `specs/EUPHORIA.md` (active ragdoll), `specs/CUSTOM-MECHANICS.md`, `specs/CONTROLS_SPEC.md`, `specs/BANNON_DIVING_FINISHERS_SPEC.md`, `data/bannon_move_library.json`, `data/authored_clips.json`, `data/moveset_schema.json`. These sit on the 2K26 clips; they don't replace them.
3. **Then Overgrowth's open-source code** (top-rope/assets/manifests/round33_universe_godwithin_overgrowth.md; code only, no packed Overgrowth art or levels), **MDickie's Wrestling Empire** and the other games Marq named, each as a layer on top, never under the 2K26 base.

## What is wrong today (found in the repo, not guessed)

1. **None of the 451 role clips were ever in your library.** Walk, jog, run, idle, get-ups, sells, tie-ups, pins, rope lean, rope rebound and climbs: 0 of them are among the clips in anim26_01..19. That is why round 28 said locomotion, sells and get-ups "still use older motion". anim26_20_roles.zip now has all 451, and ACTION_TABLE.json wires them.
2. **Playback is a 22-bone blend with an approximate joint map** (your rounds 28, 31 and 32). The clips carry 52 body and finger bones plus root, hips and helper tracks. Play all of them, by exact name, as below.
3. **Bannon, Brutus, Titan and Viper share one skeleton that faces +X with its Left bones on the +Z side.** A body that faces +X has its left side at -Z, so these four rigs are mirrored: the bone named Left sits on the body's right. Animations made for a +Z-facing rig land 90 degrees off and left-right swapped, which shows up as twisted wrists, forearms and knees and as feet sliding sideways.
4. **Titan is skinned to Bannon's 1.88 m skeleton but his body is 2.00 m.** His vertices sit 0.238 m from their bones on average, against 0.17 m for Bannon. That is why his surface breaks up when he moves. His soles are 7 cm below the skeleton's toes, so his boots sink into the boards when the toes touch the floor.
5. **Cain Elias and Kiko Tanaka were skinned in a different pose from their node rest pose.** At node rest their vertices are 0.99 m (Cain) and 1.56 m (Kiko) from their bones; at the bind pose stored in the skin, 0.20 and 0.23 m. Any code that uses the node rest as the rest pose throws their bodies apart. Kiko also faces -Z and her root node is turned -90 degrees about X (a Z-up export).
6. **All four mixamorig models are centred on their middle, not on their feet.** Their soles are at y = -0.94 m (Viper -0.90, Titan -1.00), so they need lifting to stand on the floor.

## How to play an anim26 clip on any Top Rope body

Do this once in one shared function, then the per-character table only sets its numbers.

1. **Name map.** Track `mixamorig:X` drives the model bone whose name ends in `X` (`mixamorig:Hips` drives `Hips` on Cain and Kiko). `J_*` helper tracks drive nothing on these bodies. Bones with no track (`bone_10`-`12`, `bone_17`-`19` on the 58-joint rigs) hold their bind pose.
2. **Rest pose.** Use the pose stored in the skin's inverse bind matrices (inverse of each inverseBindMatrix), never the node rest. They are the same on Bannon, Brutus, Titan and Viper and different on Cain and Kiko. BANNON_rigged.glb and TITAN.glb use EXT_meshopt_compression, so let the loader decode them before reading the matrices.
3. **Facing.** Before anything else, turn each body's bind pose so it faces +Z with Left on +X, like the universal rig. Mixamorig 58 family (Bannon, Brutus, Titan, Viper): swap the Left and Right bone names (they are mirrored), then turn -90 degrees about Y. Kiko: turn 180 degrees about Y, and keep her root node's -90 degree X turn as part of the bind. Cain already faces +Z.
4. **Rotations, in world space, per bone.** Run the clip's local quaternions through the universal rest (universal_rest.json) to get each bone's animated world rotation `Wu_anim`. For the model bone: `Wm = Wu_anim * inverse(Wu_bind) * Wm_bind`, then local = `inverse(parent Wm) * Wm`. This keeps each model's own bone axes, which fixes the twisted wrists (Maime's included), forearms and knees. Never copy clip quaternions straight onto model bones.
5. **Lengths stay the model's own.** Only the hips get a position. Root: `_root` (position and turn); hips: `_hipsLocal`. Multiply both positions by the character's `hips_height_ratio`, so a longer-legged body takes longer strides instead of skating. Use `_root` and `_hipsLocal`, never the hips track's `p` as well.
6. **Floor.** Add the character's `floor_offset_m` to the root height so the soles touch the floor at rest.
7. **Foot contact.** After posing, a foot whose toe is under 3 cm off the floor and moving under 0.15 m/s in the clip is planted: hold its world spot and solve the two-bone leg (UpLeg, Leg, Foot) to reach it, and keep the toe on the floor. Release when the clip lifts it. This removes sliding feet and the boots going through the boards.
8. **Locomotion.** From ACTION_TABLE.json: idle under 0.25 m/s, walk from 0.25, jog from 2.1, run from 3.6. Play rate = ground speed divided by the clip's authored speed times the character's `hips_height_ratio` (walk 1.58, jog 2.85, run 4.86 m/s), clamped 0.7 to 1.3, with a 0.2 s blend between bands.

## Two-person moves (grapples, carries, pins)

The spacing comes from 2K26's own paired data, checked on a raw 2K26 pair. In 2K26, the attacker clip's `J_Opponent` joint marks where the receiver stands. On the atomic drop pair (motion 50161, attacker clip 6BF06B3DA1BB5EBB, receiver clip 61A1A723651A7E48, both in `assets/moves/2k26/clips-animit` of mhvnsnt/Bannon), the receiver's root equals the attacker's root plus `J_Opponent`, minus `J_Opponent`'s first-frame value. The difference is 0.0 cm on every frame. BANNON's `tools/retarget/extract_opponent_tracks.cjs` found the same on motions 15409 and 4022.

So the receiver starts at the attacker's `J_Opponent` spot from frame 0, and after that each body plays its own `_root`. In the anim26 files:

1. Both performers share one clock (same frame index) and one space.
2. **976 moves** start both `_root` tracks at the origin and carry the attacker's `J_Opponent` `p` track. Place the receiver's start at the attacker's frame-0 `_root`, plus the attacker's frame-0 `J_Opponent` `p` with its y and z negated (anim26 stores `J_Opponent` in 2K's axes; `_root` already has y and z flipped), turned by the attacker's frame-0 `_root` turn. Example, atomic drop 3: stored `J_Opponent` (-0.198, 0, -1.471), so the receiver starts 1.47 m in front of the attacker, 0.2 m to one side.
3. **679 moves** already have that start offset baked into the two `_root` tracks (one body at the origin, the other 1.25 to 1.5 m away). Use them as they are.
4. **33 moves** have neither; play them as they are.
5. Scale the start offset and both `_root` tracks by the average of the two characters' `hips_height_ratio`, so a big and a small wrestler still meet.
6. Finish hand-to-body contact with arm IK on frames where a hand is within 5 cm of the partner, then foot contact.

## Character by character

| Character | Fix |
|---|---|
| **Bannon** | Swap Left and Right bone names, turn -90 degrees about Y, lift 0.94 m, ratio 1.038. Decode meshopt first. Then foot contact. Before and after: walk side view (feet planted), stance front view (left arm on the body's left). |
| **Brutus** | Same skeleton as Bannon: swap Left and Right, turn -90 degrees about Y, lift 0.94 m, ratio 1.038. |
| **Titan** | Same as Bannon, lift 1.00 m. Then refit his skeleton to his 2.00 m body: scale Bannon's skeleton by 1.064 from the floor, re-bind his skin to it (new inverse bind matrices), and his ratio becomes 1.104. Before and after: a turn and a walk up close (surface holding together, boots on the boards). |
| **Viper** | Same as Bannon, lift 0.90 m, ratio 1.038. |
| **Cain Elias** | Use the skin's bind pose (bind scale 0.9095), not the node rest. Already faces +Z. Ratio 1.032. No Pinky3 bones, so the last finger joint follows Pinky2. His tombstone piledriver is a two-person carry: use the two-person rules above. |
| **Kiko Tanaka** | Use the skin's bind pose (bind scale 0.8817). Turn 180 degrees about Y. Keep her root node's -90 degree X turn. Ratio 0.993. No LeftHandThumb3 or Pinky3: the tip follows the joint before it. |
| **Atlas Vance** | His rig is the 175-joint 2K26 rig itself (docs/atlas_175_skeleton.json), so the clips play by name with no remapping. Still do foot contact. |
| **Maime and everyone else** | No model file in this repo, so not measured. Run the same check in Spawn: which way the toes and face point, whether Left bones sit on the body's left, the skin's bind pose against the node rest, and soles against y=0. Then apply the matching row above. Maime's bad wrists are the bone-axis problem that step 4 fixes. |

## Proof for each character

Before and after picture pairs, menus and touch stick hidden:
1. Stance, front view: the left arm is on the body's left, and the feet are on the boards, not in them.
2. Walk and run, side view: the planted foot stays put on the boards.
3. A get-up and a sell from ACTION_TABLE.json playing (not older motion).
4. One grapple and one carry with two different-height characters: hands on the partner, both feet on the boards.

Then list which characters pass, and put every file path in the round's handoff file.

## What is still missing, and where I looked

- **Role clips:** none missing. All 451 in role-map.json were found as raw 2K26 clips in `assets/moves/2k26/clips-animit` of mhvnsnt/Bannon (31,521 raw clips there) and converted. Bannon-game's own clips-animit has only 188. 2K22 was not needed, because 2K26 had every role clip.
- **The rest of the 2K26 base:** 27,206 of those 31,521 clips are not in anim26_01..19. They go out as anim26_21_base and up.
- **Character models not in this repo:** Golem, Zephyr, Kage, Mortus, Ronin, Stick-Up, Jager, Master Sensei, Pablo, Tarzanian Devil, Wreck Patterson, Vain Abel, Buffalo Bill, Edwin J. Kennedy and Maime have no GLB in Bannon-game, so their rigs were not measured here.
