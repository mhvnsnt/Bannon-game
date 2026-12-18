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

## Everything to load, all of it

- **Full 2K26 base:** anim26_01..19 (4,315 clips, 1,688 two-person moves), anim26_20_roles (451 role clips), anim26_21_base, the other session's anim26_22..25_base, and `anim26_full_02.zip` through `anim26_full_15.zip` (the rest of the raw 2K26 clips, de-duplicated against every zip already in this folder). Together these hold every one of the 31,520 2K26 AnimIT clips in mhvnsnt/Bannon (checked Dec 18: none left out). Load every zip in `top-rope/assets/bundles/anim26/`.
- **BANNON base:** `tools/retarget/bricks/` (BANNON_ANIMFIX.js, its picks are ACTION_TABLE.json; BANNON_K26_COMBAT.js; BANNON_CUSTOM.js; BANNON_WATCHDOG.js) and `top-rope/assets/bundles/bannon_systems.zip` (animation_bridge, EUPHORIA, CUSTOM-MECHANICS, CONTROLS_SPEC, diving finishers spec, bannon_move_library.json, authored_clips.json, moveset_schema.json).
- **Overgrowth open-source code:** `top-rope/assets/bundles/overgrowth/overgrowth_anim_code.zip` (skeleton, animation blending, IK, ragdoll and the aschar.as character script from github.com/WolfireGames/overgrowth, Apache-2.0, LICENSE and credit inside; code only).
- **MDickie Wrestling Empire:** `top-rope/assets/bundles/mdickie/mdickie_layer.zip` (191 animation sequences with names and frame lengths, the parsed move scripts, BANNON's move vocabulary and weapon table, all from Marq's repos). Each move plays on a 2K26 clip.
- Clips with no root joint (props, cameras, vectors) now convert too: they carry `_raw2k` tracks and `partial_missing` in `_retarget`. Play only the body tracks; keep the rest.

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
| **Maime and everyone else** | All 21 are measured; each one's file, turn, lift and hips ratio is in the list of characters below and in CHARACTER_RIGS.json. Maime's folding wrists were his skin weights (hands riding the hips and thighs), fixed in MAIME_armfix.glb; step 4 still applies to him like everyone else. |

## Proof for each character

Before and after picture pairs, menus and touch stick hidden:
1. Stance, front view: the left arm is on the body's left, and the feet are on the boards, not in them.
2. Walk and run, side view: the planted foot stays put on the boards.
3. A get-up and a sell from ACTION_TABLE.json playing (not older motion).
4. One grapple and one carry with two different-height characters: hands on the partner, both feet on the boards.

Then list which characters pass, and put every file path in the round's handoff file.

## The other 15 characters (models in mhvnsnt/Bannon)

Raw links: https://raw.githubusercontent.com/mhvnsnt/Bannon/main/<path>. Every number is in CHARACTER_RIGS.json, with every other file of each character measured too. Same playback as above: turn, lift, scale by hips ratio, then the shared retarget from each skin's own bind pose.

- **Maime:** `top-rope/assets/models/MAIME_rig.glb` (Bannon-game repo; Dec 18 17:23Z: MAIME_armfix + hipfix + handsplit + elbow correctives LeftElbowCorrective/RightElbowCorrective, sit-and-bend edges >3x 270 -> 83, hand gate passes; same skeleton and placement as MAIME_armfix below), 58 joints, 1.88 m, turn -90°, mirrored, lift 0.94 m, hips ratio 1.067. Use this file, not MAIME_repaired: its arm joints sit on Maime's own arms and his hands and forearms are weighted to the arm bones, so the wrists no longer fold and the forearms no longer pull the pants. Raising his arms far still stretches the side of his chest (arms fused to the torso in the mesh).
- **Golem:** `top-rope/assets/models/GOLEM_rig.glb` (Bannon-game repo; Dec 18 17:25Z: same as GOLEM_rigged_fullsize but the fist follows the Hand bone, so the wrist turns; hand gate passes. Built by tools/rig/standin/handfix.py), 22 joints, 1.734 m, turn 0°, lift 0.0 m, hips ratio 0.871. Already scaled to full size (mesh, skeleton and bind matrices x10 from the 0.17 m original); load it as is. Finger tracks have no bones and are skipped.
- **Zephyr:** `top-rope/assets/models/ZEPHYR_rig.glb` (Bannon-game repo; Dec 18 17:25Z: same as ZEPHYR_rigged_fullsize but the fist follows the Hand bone, so the wrist turns; hand gate passes. Built by tools/rig/standin/handfix.py), 22 joints, 1.727 m, turn 0°, lift 0.0 m, hips ratio 0.871. Already scaled to full size (mesh, skeleton and bind matrices x10 from the 0.17 m original); load it as is. Finger tracks have no bones and are skipped.
- **Kage:** `top-rope/assets/models/KAGE_rig.glb` (Bannon-game repo; Dec 18 17:25Z: same as KAGE_rigged_fullsize but the fist follows the Hand bone, so the wrist turns; hand gate passes. Built by tools/rig/standin/handfix.py), 22 joints, 1.736 m, turn 0°, lift 0.0 m, hips ratio 0.871. Already scaled to full size (mesh, skeleton and bind matrices x10 from the 0.17 m original); load it as is. Finger tracks have no bones and are skipped.
- **Mortus:** `top-rope/assets/models/MORTUS_rig.glb` (Bannon-game repo; Dec 18 17:25Z: same as MORTUS_rigged_fullsize but the fist follows the Hand bone, so the wrist turns; hand gate passes. Built by tools/rig/standin/handfix.py), 22 joints, 1.736 m, turn 0°, lift 0.0 m, hips ratio 0.871. Already scaled to full size (mesh, skeleton and bind matrices x10 from the 0.17 m original); load it as is. Finger tracks have no bones and are skipped.
- **Ronin:** `top-rope/assets/models/RONIN_rig.glb` (Bannon-game repo; Dec 18 17:25Z: same as RONIN_rigged_fullsize but the fist follows the Hand bone, so the wrist turns; hand gate passes. Built by tools/rig/standin/handfix.py), 22 joints, 1.736 m, turn 0°, lift 0.0 m, hips ratio 0.871. Already scaled to full size (mesh, skeleton and bind matrices x10 from the 0.17 m original); load it as is. Finger tracks have no bones and are skipped.
- **Stick-Up:** `assets/characters/cyborg_stick_up/cyborg_stick_up_attire01.glb` (Bannon repo), 175 joints, 1.983 m, turn 0°, lift -0.0 m, hips ratio 1.049. cyborg_stick_up_attire01 is already on the 175-joint 2K26 J_ rig, faces +Z, feet on the floor: it plays anim26 clips with no retarget. STICKUP*.glb are the mirrored 58-joint Bannon skeleton.
- **Jager:** `top-rope/assets/models/JAGER_rig.glb` (Bannon-game repo; Dec 18 17:33Z: JAGER_repaired + handsplit + hipfix + elbow correctives, 419 hand-to-thigh bridge triangles cut, sit-and-bend >3x 705 -> 171, hand gate passes; same skeleton and placement as JAGER_repaired in the Bannon repo), 58 joints, 1.88 m, turn -90°, mirrored, lift 0.94 m, hips ratio 1.067. JAGER.glb, JAGER_coat and JAGER_beard have a skeleton that does not fit the mesh (hips joint 0.17 m up on a 1.9 m body, verts 0.84 m from their bones). Use JAGER_repaired.glb (fitted, 58 joints).
- **Master Sensei:** `top-rope/assets/models/MASTER_SENSEI_rig.glb` (Bannon-game repo; Dec 18 17:33Z: MASTER_SENSEI_repaired + hipfix + elbow correctives, sit-and-bend >3x 341 -> 254), 58 joints, 1.736 m, turn -90°, mirrored, lift 0.9 m, hips ratio 1.028. 
- **Pablo:** `top-rope/assets/models/PABLO_rig.glb` (Bannon-game repo; Dec 18 17:33Z: PABLO unpacked + hipfix + elbow correctives, >3x 171 -> 83), 58 joints, 1.95 m, turn -90°, mirrored, lift 0.975 m, hips ratio 1.1. The pablo_goldust_* files are on the 175-joint 2K26 J_ rig and play anim26 clips directly. PABLO*.glb are 58-joint mirrored Mixamo at 1.95 m.
- **Tarzanian Devil:** `top-rope/assets/models/TARZANIAN_DEVIL_rig.glb` (Bannon-game repo; Dec 18 17:29Z: out/TARZANIAN_DEVIL_repaired from the Bannon repo + handsplit + hipfix + elbow correctives, hand gate passes), 58 joints, 1.88 m, turn -90°, mirrored, lift 0.94 m, hips ratio 1.067. TARZANIAN_DEVIL_skinned (the one referenced) has a skeleton that does not fit the mesh (hips 0.17 m up, verts 0.88 m from bones). Use out/TARZANIAN_DEVIL_repaired.glb (fitted, 58 joints).
- **Wreck Patterson:** `top-rope/assets/models/WRECK_PATTERSON_rig.glb` (Bannon-game repo; Dec 18 17:29Z: WRECK_PATTERSON from the Bannon repo + handsplit + hipfix + elbow correctives, hand gate passes), 58 joints, 2.077 m, turn -90°, mirrored, lift 1.04 m, hips ratio 1.163. 58-joint mirrored Mixamo at 2.08 m, the tallest. The attire files in assets/characters are half size.
- **Vain Abel:** `assets/characters/vain_abel/vain_abel_attire01.glb` (Bannon repo), 73 joints, 1.986 m, turn 0°, lift 0.0 m, hips ratio 0.96. attire01..04 are 73-joint Mixamo, about 2.0 m, facing +Z, feet on floor, each with one built-in animation. The _rigged_wh files are half size and turned 90 degrees.
- **Buffalo Bill:** `assets/characters/buffalo_bill/buffalo_bill_attire03.glb` (Bannon repo), 73 joints, 1.808 m, turn 0°, lift -0.0 m, hips ratio 0.886. attire03 is rigged (73 joints, 1.81 m). attire01 and attire02 have no skin.
- **Edwin Kennedy:** `top-rope/assets/models/EDWIN_KENNEDY_rig.glb` (Bannon-game repo; Dec 18 17:33Z: EDWIN_KENNEDY unpacked + hipfix + elbow correctives, >3x 224 -> 151), 58 joints, 1.879 m, turn -90°, mirrored, lift 0.94 m, hips ratio 1.067. Same 58-joint mirrored skeleton as Bannon. The edwin_kennedy_attire files are half size (0.98 m) centred on the origin.

## What is still missing, and where I looked

- **Role clips:** none missing. All 451 in role-map.json were found as raw 2K26 clips in `assets/moves/2k26/clips-animit` of mhvnsnt/Bannon (31,521 raw clips there) and converted. Bannon-game's own clips-animit has only 188. 2K22 was not needed, because 2K26 had every role clip.
- **The rest of the 2K26 base:** 27,206 of those 31,521 clips are not in anim26_01..19. They go out as anim26_21_base and up.
- **Character models:** none missing. All 21 characters have models in mhvnsnt/Bannon (assets/models, assets/characters/<name>, models/Models tripo3d, out/). My earlier note that 15 had none was wrong: I had only searched top-rope/assets/models in Bannon-game.


## Gate: hands follow arms (Dec 18)
Every character file must pass `python3 top-rope/tools/rig/gate_hands_follow_arms.py <model.glb>`: bending an elbow 90° moves that hand at least 0.10 m, and lifting a thigh 45° moves the hands no more than 5 mm. MAIME_repaired fails it, MAIME_armfix and BANNON_rigged pass. No character goes back to a file that fails it.

- Raised Dec 18 17:15Z (Spawn thread): hand verts are now picked by skin weight (half or more on the Hand or any bone under it), the thigh test uses the 95th percentile instead of the median, and any triangle joining a forearm/hand-owned vert to a legs/hips-owned vert fails the gate. That is the strip Savi saw from gloves to thighs. All 7 rigs on main pass.
## Gate: anatomy and fight motion (Dec 18)
Marq (16:55Z): no legs floating like a broken action figure, no arms windmilling or spinning, nothing twisting past where a real body stops unless force, injury or trauma did it.
- **Limits (fact, measured):** `docs/rig/JOINT_LIMITS_2K26.json`. For each of the 21 body joints: the 99.9th-percentile bend, the twist range and the peak turning speed across all 33,236 2K26 clips, measured on the universal rig with clips whose names say hit, sell, fall, slam and the like left out. 2K22's ragdoll limits sit beside them for reference only (they are tighter physics-ragdoll numbers). 2K26's own ragdoll limits are still inside bakedfile01.
- **Clip gate:** `python3 top-rope/tools/rig/gate_clip_anatomy.py CLIP.json|BUNDLE.zip [--report out.json]`. Fails a clip that bends or twists a joint past its limit (+10°), or turns it faster than 1.25x the fastest 2K26 motion, unless the move name, file name or a `_cause` field names a hit, sell, fall, slam, throw, knockdown or injury; those may go up to 1.35x. Whole library: 32,758 pass, 65 over a limit with a cause (allowed), 413 fail. The list is `docs/rig/CLIP_ANATOMY_REPORT.json` (twist 309, spin 244, bend 109; most are hands, arms, toes and the head).
- **In-game guard:** `tools/rig/runtime/anatomy_guard.js` (plain ES module, no imports). Every frame, after sampling the clip and before retargeting (between steps 3 and 4 above): `clampPose(deltas, { cause, dt, prev })` keeps each joint inside its bend and twist limits and stops it turning faster than any 2K26 capture. Pass `cause` while a hit, sell, fall or injury reaction plays; then the joint may go 1.35x past the limit, never further. Proof (measured offline): all 409 readable flagged clips pass the gate after the guard; on 300 clean clips the mean change is 0.0004° and 51 of 475,070 keys move more than 1°.
- **Retarget check:** `retargetDrift(Wm, Wm_bind, Wu_anim, Wu_bind)` per bone. Over 8° means the retarget itself is wrong (that is what windmilling arms are), and the round fails.
- **Floating feet:** `footCheck(soleY, floorY, planted)` while step 7 holds a foot planted: more than 3 cm above or 2 cm below the canvas fails.
- **Strike feet (Dec 18 18:13Z, raised after round 4o):** on every frame of a strike (punch, chop, kick, any attack that is not a jump), at least one sole must be on the canvas (within 3 cm). `strikeFeetCheck(leftSoleY, rightSoleY, floorY, { jump })` in anatomy_guard.js fails a frame with both feet up; pass `jump: true` only for moves that leave the mat on purpose (dropkick, crossbody, springboard, top-rope moves). Why: round 4o's still sheet showed Cain Elias and Vain Abel with both feet off the mat in WIND_UP_PUNCH (testable hypothesis from the stills; Savi's planted-foot check only looks at frames the clip marks as planted). A repo-side clip gate over packed k26c clips is pending the rest/clip frame mapping (a first forward-kinematics try gave wrong sole heights).
- **Facing and arms-raised (Dec 18 18:27Z, raised after round 4p):** in the same clip and frame, every fighter faces within 15° of the roster's median facing, and in an arms-raised pose both wrists are above the top of the head. Why: round 4p's stills showed six fighters (Jager, Tarzanian Devil, Stick-Up, Pablo, Buffalo Bill, Edwin Kennedy) side-on with arms not clearly up while 15 faced the camera with hands overhead (testable hypothesis: root turn or shoulder retarget error). Asked of Savi in round 4q.
- **Surface stretch and poke-through (Dec 18 18:27Z):** in walk, strike and arms-raised poses, a fighter fails when any skin or cloth triangle stretches past 1.6x its bind-pose edge length, or when body faces show through clothing by more than 5 mm. This makes the visual check a measured number instead of an eyeball call. Asked of Savi in round 4q; a repo-side version will run on the skinned GLB with gate_rig_motion.py's Python skinning.
- **Surface gate, measured way (Dec 18 18:41Z, raised after round 4q):** round 4q showed the raw 1.6x stretch test fails all 21 because tiny bind edges blow up the ratio (Buffalo Bill peaked at 537,102x). Measure it this way: first weld duplicate vertices closer than 0.1 mm; skip triangles whose shortest bind edge is under 2 mm; then fail a fighter when any remaining triangle stretches past 1.6x, or when more than 0.5% of its triangles stretch past 1.3x. Poke-through needs no face pairing: from each body vertex, cast along its normal; if a clothing surface lies within 3 cm, that vertex is under clothing, and it fails when it sits outside that clothing surface by more than 5 mm in walk, strike or arms-raised. Report peak and count per fighter per pose.
- **Texture fixes keep detail (Dec 18 18:41Z):** a seam or band fix may not blur the skin. Fill seam gaps by padding UV islands outward from neighbouring skin texels and repairing the UV seam; the before and after must show the same muscle lines at the same zoom. Attire texels never change.
- **Motion gates rerun each round (Dec 18 18:41Z):** motion passes are measured on a fresh match run every round, never carried over from an earlier round.
- **Skin and garment are separate surfaces (Dec 18 23:24Z, raised after round 4r):** round 4r showed seam welds and weight changes can't clear side pulls or poke-through while skin and clothing share one fused mesh. Every fighter's body and garments must be split (by UV island first, color only to break ties), with a body shell 2 mm under each garment so it can slide. Open capes, vests and robes are cloth pinned at collar/shoulder or waist, colliding with body capsules. A fighter can't pass the surface gate while its garments are fused to skin.
- Self-test: `node top-rope/tools/rig/runtime/test_anatomy_guard.mjs`.

## Gate: joint limits by direction (Dec 18, Claude, Spawn thread; adds to the anatomy gate above)
The rig lane and this thread measured the same 2K26 library at the same time. The anatomy gate above (anatomy_guard.js, gate_clip_anatomy.py, JOINT_LIMITS_2K26.json) is the one in the pipeline. This adds two things it does not cover:
- **Direction-aware limits (fact, measured):** `docs/rig/JOINT_LIMITS_2K26_SECTORS.json`, built by `python3 tools/rig/joint_gate.py build` from all 33,229 clips (no clips left out). Each joint's swing limit is given in 24 directions around the bone, so a knee may bend 160 deg one way and only 3 deg sideways or backward; a single bend number allows a backward knee as far as a forward one. Twist range and top speed per joint too.
- **Key sign flips (fact, counted; effect is a testable hypothesis):** `python3 tools/rig/joint_gate.py check FILE|ZIP...` also counts keys where a joint's quaternion flips hemisphere (3,251 source clips, mostly knees: docs/rig/GATE_2K26_SOURCE_SCAN.json). With shortest-path slerp this is harmless; with plain component blending (crossfades, additive layers) it shows as a sudden spin.
- **Alternative runtime:** `tools/rig/joint_guard_runtime.js` (`makeJointGuard(limits)`, `apply(id, bones, dt)`, `override(id, seconds)` for a hit/injury/trauma, `report()`) does hemisphere continuity, then the direction-aware clamp, then the speed cap. Node tests: a knee bent 40 deg backward is held at 5 deg; 40 deg forward is unchanged; under an injury override the backward knee reaches 30 deg; a 170 deg arm jump in one frame is slowed to about 42 deg. Savi may fold its direction table and continuity step into anatomy_guard.js rather than run two guards.
## Gate: body motion, universal (Dec 18)
Every character file must pass `python3 top-rope/tools/rig/gate_rig_motion.py <file.glb>` before it goes to Savi or the game.
It reads any file (any facing, size, naming: mixamorig, Bip01, Unreal, plain, 2K26 J_) and skins it in Python from the
bind pose stored in the inverse bind matrices (brief step 2), not the node rest. Checks, each side:
- height 1.40 to 2.40 m;
- elbow 90: the hand moves at least half as far as a rigid forearm would (hands follow arms);
- thigh 45: no hand vertex rides along (75th percentile at most 5 mm);
- knee 90: the foot moves at least half as far as a rigid shin would;
- elbow bend: chest and belly stay put (95th percentile at most 2 cm);
- joints sit inside their limb: elbow and wrist within 4.5 cm of the limb's centre, knee and ankle within 6 cm;
- **no skin bridges**: in fight-range poses (elbows 90 + wrists 40, arms raised 70, each knee up 70/90 with ankle 35) no
  mesh edge that joins an arm to the other arm or to a leg, or a forearm/hand to the body, stretches past 3x and 8 cm.
  Skin joining the two legs (skirts, coats) is reported for cloth, not failed.
Result for the 21: `docs/rig/BODY_MOTION_GATE_21.json`, 21/21 pass. The file to use for each character is `use_file` in
`CHARACTER_RIGS.json` (most are in `top-rope/assets/models/fixed/`, each with a `.json` saying what was changed).

How a failing file is fixed (all tools in `top-rope/tools/rig/`, run in this order, each only where its check fails):
1. `joint_center_fix.py in out`: a joint outside its limb moves to the centre of the skin's own hinge line (where the
   weight to that joint and below crosses 0.5). Rotations, weights and the rest pose stay. Fixed Stick-Up's elbows,
   wrists and ankles (7 to 13 cm out), Wreck's and Edwin's ankles, Jager's wrists.
2. `limb_reweight.py in out`: arm skin labelled by distance over the skin, smooth UpperArm/ForeArm/Hand weights, forearm
   and hand weight taken off the body. Fixed Golem, Zephyr, Kage, Mortus, Ronin (hands were weighted to the thighs), Sensei.
3. `hand_claim.py in out`: hand skin fused into a thigh goes back to the hand (Jager's left hand, 168 vertices).
4. `bridge_cut.py in out`: triangles that weld an arm to a leg, to the other arm, or a forearm/hand to the body, and tear
   in fight poses, are removed. Nothing else changes. Brutus, Titan, Viper, Golem, Zephyr, Kage, Mortus, Ronin, Jager,
   Sensei, Tarzanian Devil, Maime, Wreck.
Stills: `python3 tools/rig/pose_stills.py out.png label=file.glb ...` (rest; elbows 90 + wrists 40; arms raised 70;
knee up + ankle 35; front and side). Python skinning, not the game engine.

Stick-Up note: `cyborg_stick_up_attire01.glb` is on the 2K26 J_ rig but its mesh has arm skin stretched out to the
skeleton's T-pose ("wings"). `STICKUP_HQ.glb` (58-joint Bannon skeleton, retarget like Bannon) is the clean mesh; its
fixed copy `fixed/STICKUP_rig.glb` is the one to use (84 MB, high-poly).

Flank fans (Dec 18, later): the bridge check also fails upper-arm-to-body skin more than 0.12 x height below the shoulder
joint (the real armpit sits above that; below it the inner arm was welded to the flank and fanned to the waist when the
arms went up). bridge_cut.py removes it. 21/21 pass again; still `docs/rig/stills/flank_fix_after.png`.
Still to do (fact, from the stills): where welded skin was cut, the flank and inner arm now show open gaps when the arm
lifts (Titan, Sensei most). Next: close each gap with new skin weighted to the body side. Kiko's file with the cut is
`fixed/KIKO_TANAKA_rig.glb`; the main chat's `kiko_tanaka_rig.glb` is untouched.

Dec 18 17:43Z: Buffalo Bill: `top-rope/assets/models/BUFFALO_BILL_rig.glb` = Bannon repo buffalo_bill_attire03 (meshopt unpacked)
+ elbowfix (elbow zone <0.6x: 2696->13 left, 2800->22 right), packed with pack_weights.py (74 MB). hipfix is NOT applied:
on this rig (.001 twist bones) it raised sit-and-bend >3x from 9,192 to 12,654. Remaining stretch sits on thighs and breast
bones (~0.3% of edges); needs an in-game look. Hand gate PASS, check.py PASS.
Stick-Up: `fixed/STICKUP_rig.glb` now has hipfix + elbowfix (>3x 17,695 -> 12,922; elbow zone 896/935 -> 26/6), packed to 84 MB.
## Rebuild on the newest bases, close cut gaps, off-chain gate (Dec 18, 19:40Z)
- Fact: Brutus, Titan and Viper in fixed/ are now rebuilt from the main chat's reblend files with the hand split and elbow
  correctives (f236e98). Jager, Tarzanian Devil, Wreck Patterson, Master Sensei, Pablo and Edwin Kennedy are rebuilt from
  the main chat's hipfix + elbowfix files (59b325f). Nothing of that work is lost: my steps only add on top
  (joint_center_fix where joints sat outside the limb, hand_claim on Jager, bridge_cut, fill_gaps).
- New tool tools/rig/fill_gaps.py: closes each hole bridge_cut leaves, from its own rim, one side of the cut at a time
  (body flank closed, inner arm closed, nothing joining them). Closed holes on Titan, Jager, Pablo, Edwin, Sensei, Kiko,
  Maime, Buffalo Bill.
- New gate check no_off_chain_stretch in gate_rig_motion.py: when only the arms move, leg skin must not stretch, and when
  only a leg moves, arm skin must not stretch. Found Pablo and Edwin (spike off the hip when the arm lifts) and Buffalo
  Bill (hands dragged by the knees). New tool tools/rig/offchain_fix.py moves that stray weight onto the vertex's own
  limb. All three fixed; Bill then re-cut and filled.
- Order for any new character: joint_center_fix -> limb_reweight or hand_claim if hands follow the thigh ->
  offchain_fix -> bridge_cut (twice) -> fill_gaps (pre-cut file, cut file) -> glb_compact.py -> gate_rig_motion.py.
  21/21 pass. glb_compact drops the old index lists the cut and fill leave behind (Buffalo Bill went 120 MB to 73 MB;
  GitHub refuses files over 100 MB). Buffalo Bill is rebuilt from the main chat's elbow-corrective file (6b842ae).
- Still to do: armpit fans at a 70 degree arm raise are the same size as on the approved Cain Elias, so they pass; a
  smoother armpit blend would look better. Engine check of all 21 on Savi waits on the main chat's round.
