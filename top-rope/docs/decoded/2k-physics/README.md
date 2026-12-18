# 2K physics files, extracted and decoded

Dec 14, 2026. Marq, top-rope channel, 18:59:53Z (verbatim): "Yeah, extracting and decoding the physics files. Stop just saying what hasn't been done or opened yet or decoded yet and actually do it. Like, bro, I'm really tired of y'all doing that."

This folder holds the numbers and structures read out of Marq's own WWE 2K26 and WWE 2K22 physics files. It is for building Top Rope and BANNON against: ring bounce, ragdoll joints, prop weights, materials, break settings and damage presets. It contains decoded values and the scripts that produced them, not the game archives.

Where the files came from:
- **2K26 Havok files (170 `.hkt`)**: `mhvnsnt/bannon`, `2k26-raw/extracted/bakedfile01` and `bakedfile03` (Arena, Props). Havok SDK 20250100.
- **2K26 FlatBuffers files (`.jsfb`)**: `mhvnsnt/bannon`, the `bf01-jsfb` and `bf03-jsfb` extractions (`Arena/Ring_*`, `MoveData/`, `Havok/Ragdoll/`, `Props/*/PropConfig`).
- **2K26 bakedfile02 catalog**: read with cak-foundry's `cak-reader.js` from `mhvnsnt/wwe-2k-repo` branch `muse/2k26-raw`; its 197 files are extracted on the same branch.
- **2K22 files**: `alt-sources/wwe2k22/bf00` (`Havok/CharHavokNS/new_rig_proto.hkt`, `Havok/Ragdoll`, `Havok/PhysicsMaterials`, `Havok/StageHavokNS`). Same engine family. These are used where the 2K26 copy is in an archive that cannot be opened here (see "What resisted").

How to read the values:
- Distances are in metres, masses in kg, and angles in degrees unless a file says radians.
- `.tsv` files are one field per line: `path  raw value  value as a float`. In a FlatBuffers file the fields have numbers (`f3`) rather than names, because the format stores no field names.

## Still on 2K22, and the 2K26 file that replaces each

[`2K26_SOURCE_MAP.md`](2K26_SOURCE_MAP.md) lists the 42 bakedfile01 entries (about 1.1 MB stored) that replace every remaining 2K22 stand-in, with offsets, sizes, and every place searched.

## The 2K26 rig: skeleton, animation mapping and joint limits (`2k26/rig_2k26.json`)
Dec 14, 2026, ~19:45Z. Marq, relayed by the coordinator (19:40:04Z, verbatim): "2K26 is kind of the priority ... you keep getting sidetracked and bullshitting and not talking about any of the fixes on the animations or targeting or mapping or rigs or skeletons."

One file for Top Rope's skeleton, retargeting and bone mapping. Built by `top-rope/tools/2k-physics/rig_2k26.py` from files already on main.
- **Skeleton (2K26, complete).** 165 body joints (174 with the face joints below), one root (`J_Root`), up to 13 deep. Per joint: parent, children, depth, rest translate (cm) and rest rotate (radians, XYZ as stored).
  - Kinds: 81 `J_` joints, 74 `H_` helper/twist/jiggle bones, 5 camera, 2 foot IK targets, plus `J_Opponent`, `J_Dock` and `J_anim_origin`.
  - Spine: `J_Root > J_Hips > J_Spine1 > J_Spine2 > J_Chest > J_Neck > J_Head`.
  - Arm: `J_Chest > J_Clavicle_L > J_Shoulder_L > J_Elbow_L > J_Wrist_L`, then fingers.
  - Leg: `J_Hips > J_Leg_L > J_Knee_L > J_Foot_L > J_Toe_L`.
  - Rest pose: hips 108.703 cm from the root (stored as −108.703 on the bone axis), thigh 43.65 cm, shin 48.48 cm, upper arm 28.20 cm.
  - 9 jiggle bones carry their 2K26 settings: lats, pecs, gut (3) and quads.
  - Source: `tools/retarget/skeleton_ref_26.json`.
- **How 2K26 animations drive it.** AnimIT clip tracks name a joint only by an FNV-1a-64 hash of its name.
  - All 165 joints have a hash. Recomputing FNV-1a-64 over each name reproduces the shipped table 165 out of 165.
  - The hash table also holds 9 face joints that `skeleton_ref_26.json` lacks: `J_Jaw`, `J_Eye_L/R`, `J_Tongue1`–`4`, `J_upperTeeth` and `J_lowerTeeth`. They are now in the rig file (see the next bullet), so every hashed joint has a bone.
  - Source: `assets/moves/2k26/clip-joint-hashes.json`.
- **Face joints added from Muse's skeleton (Dec 14, ~20:00Z).** Muse pushed `docs/atlas_175_skeleton.json` (commit a15c360), read from the converted wrestler model `ATLAS_VANCE_rigged.glb`.
  - Checked against `skeleton_ref_26.json` before merging. All 165 shared joints have the same parents, and the same bone lengths to within 0.0001 cm. So it is the same rig.
  - It adds the 9 face joints above, under `J_Head` (jaw, eyes, upper teeth) and `J_Jaw` (tongue chain, lower teeth). The rig file now has **174 joints, all with a clip hash**.
  - The face joints keep the model file's quaternion under `rest_rotate_quat_xyzw_glb_frame`, and each is marked `from`. Their rotations are not mixed into the Euler field: for the 165 shared joints, the model's rotations sit a median 10° from `skeleton_ref_26`'s Eulers read either as XYZ or as ZYX, so the two use different frames. `skeleton_ref_26` stays the rotation source for the body. Details are under `atlas_merge` in the rig file.
  - This skeleton is **not** from `bakedfile01.cak`. It is the standard male skeleton from one converted model. It has no wide-build, female or `new_rig_proto` data.
- **Joint limits (2K22 values, because 2K26's are not here).** 21 joints, under `limits`. All 22 2K22 ragdoll bodies are named after 2K26 joints, so every limit lands on the same-named 2K26 bone.
  - Knees, toes and elbows are limited hinges. Knee: −140° to −5°. Elbow: −10° to 100°. Toe: −10° to 30°.
  - The rest are cone-twist joints. Hip: twist −15° to 30°, cone 40°. Shoulder: twist −90° to 0°, cone 45°.
  - Mass: 318 kg across 22 bodies.
- **Still missing from 2K26.** These files exist only inside `bakedfile01.cak`. A search on Dec 14 found it in no reachable repo, branch, release or LFS store (see `top-rope/docs/DEV_LOG.md`). A request for it is in `docs/HANDOFF_CURRENT_WORK.md`:
  - `Havok/CharHavokNS/new_rig_proto.hkt`: the 2K26 ragdoll bodies and joint limits.
  - The body-type skeletons in `AnimSystem/wwe/characters/assets/skeletons/`: `skel_male_std`, `skel_male_wide`, `skel_fem_std` and `skel_fem_lyra_valkyria`.

## The numbers that matter most

### The 2K26 ring mat bounces 8 cm (`2k26/ring_mat_items.json`)
- The ring base is a static box with half extents 2.97 × 0.39 × 2.97 m, so the ring is 5.94 m square.
- `RB_RingTop` is a 50 kg box (half extents 2.93 × 0.226 × 2.93) on a **prismatic (slider) constraint along Y**. Its pivot is at y −1.0668 and its linear limit is **±0.08 m**. That is the mat's give: it travels up to 8 cm when a body lands.
- The mat material has friction 1.75 and restitution 0, so the bounce comes from the slider, not from the material.

### The 2K26 corner posts (`2k26/ring_posts_items.json`, `ring_led_posts_items.json`)
- There are 8 bodies: `Post01`–`Post04` plus four `Query_RingPosts` bodies (sensor shapes for "is a wrestler at this post").
- Friction is 1.6494 and the stored restitution value is 1.8242. The posts sit at about ±2.118 m from the centre. The shape masses are 57.27 kg and 1,137.26 kg; the second value is most likely the mass of the post's query volume, not of a real object.
- The LED ring version has `LED_Apron_RB`, 4 posts and 16 poles: 20 capsules and 1 convex hull.

### The 2K26 ring layout (`2k26/ring_layout_scenegraph.json`)
- `Ring_Default.jsfb` is the ring's scene graph: 12 ropes, 12 turnbuckles, 12 turnbuckle covers, 4 aprons and 4 poles, with their node names and placement.
- **It holds no rope stiffness or tension values** (see "What resisted").

### Every 2K26 prop and arena piece (`2k26/havok_170_files_physics.json`)
Each of the 170 files has body and shape masses, friction, restitution, welding tolerance, heavy-object factor, collision cut-off distance and motion limits. Shared by every 2K26 prop:

| Setting | Value |
|---|---|
| gravityFactor | 1.875 (2K26 props fall 1.875× harder than real gravity) |
| maxLinearSpeed / maxAngularSpeed | 3.640625 / 3.390625 |
| linear / angular damping | 0 / 0 |
| deactivation thresholds | 0.0025 / 0.0025 |
| friction | 1.75 on most props, 2.5625 on the ladder |
| welding tolerance | 0.05 |
| heavy-object factor | 1.875 |
| collision cut-off distance | 2.3125 |

Examples:
- Steel chairs (`0004`, `4323`, `4324`, `4325`, `4328`, `6504`): body 4.08 kg.
- Sledgehammers: 10 kg.
- Light tube: 10 kg.
- Ladder (`0011`): 20 kg.
- Tables (`0005`, `4410`, `4411`): three bodies, 5 kg + 5 kg + 20 kg (the legs and the top).
- Breakable door (`4412`): 20 kg.
- Motorcycle chair: 10 kg.

Restitution is stored as 1.5742 or 1.6992 on props and 1.8242 on the posts. Those are the raw stored numbers. Havok normally keeps restitution between 0 and 1, so 2K either scales it or packs another value into the field; this is not proven either way.

### The 2K22 character ragdoll, decoded body by body (`2k22/character_ragdoll_new_rig_proto.json`)
The ragdoll has 22 bodies totalling 318 kg:
- 20 kg each: Hips, Spine1, Spine2, Chest, Head, both Legs, both Knees, both Clavicles, both Shoulders.
- Neck 12 kg, Elbows 10 kg, Feet 6 kg, Wrists 5 kg, Toes 2 kg.

Every body has the same motion settings: gravityFactor 1, max linear speed 200, max angular speed 100, no damping. There are 59 collision capsules (radius 0.06–0.12 m).

The 21 joints are 15 ragdoll joints and 6 hinges:

| Joint | Twist (°) | Cone (°) | Friction torque |
|---|---|---|---|
| Legs | −15 / 30 | 40 | 5 |
| Spine1, Spine2, Chest | ±15 | 20 | 5 / 5 / 3 |
| Feet | ±15 | 30 | 1 |
| Neck | ±15 | 12.5 | 3 |
| Clavicles | ±5 | 20 | 2 |
| Head | ±5 | 6 | 5 |
| Shoulders | −90/0 left, 0/90 right | 45 | 2 |
| Wrists | ±90 | 50 | 1 |

| Hinge | Min / max (°) |
|---|---|
| Knees | −140 / −5 |
| Toes | −10 / 30 |
| Left elbow | −10 / 100 |
| Right elbow | −100 / 10 |

- Joint springs: tau 0.8, damping 1.0.
- Ragdoll motors (how hard the body tries to hold its animated pose): max force 100, min force −1,000,000, tau 0.8, damping 1.0, recovery velocities 5.0 and 0.2.
- Materials: friction 1.0, 0.2988 or 0.5977; restitution 0, 0.0996 or 0.1992; collisions switch off past 5.0 m.
- The ragdoll has 22 bones mapped onto a 67-bone animation skeleton (two mappers, 22 mappings each).

### Ragdoll groups (`2k26/ragdoll_group.json`, `2k22/ragdoll_group.json`)
- 2K26 and 2K22 are nearly identical: 280 groups and 597 entries.
- Each entry is `[index 1–22, value A, value B]`:
  - A is one of 50, 100, 10, 200, 120, 150, 80, 20, 30, 400, 350, 250, 70 or 700.
  - B is mostly 20, with some 25, 15, 10, 30, 40, 5, 60 or 35.
- Extra vectors: 5.0 / 0.8 / 1.1 in 2K26 (1.5 in 2K22), and 0 / 1 / 1 / 1 / 0.4 / 0 / 5 / 20.
- 2K26 adds per-profile values such as 0.63 / 0.75 / 0.4 / 0.02 / 3 / 4 / 9 / 10 and 20 / 50 / 1.15 / 1 / 1 / 1.25.
- The pattern of A (motor strength-sized numbers) and B (small numbers) looks like per-body motor strength and damping for ragdoll reaction profiles. That is an inference, not proven.

### Damage presets (`2k26/damage_level_presets.tsv`, `hp_damage_presets.tsv`)
- `DamageLevelPresets`: 11 presets of three small numbers (2–8), for example (2,3,2) and (6,8,7). These are most likely damage levels for three body areas.
- `HPDamagePresets`: 50+ presets, each one damage number: 30, 40, 50, 55, 60, 100, 110, 120, 125, 140, 150, 225 or 350.

### How props break (`2k26/props_break_settings.tsv`)
- `PropsData_BreakSettings.jsfb` has 749 records over 259 prop ids (for example 842, 33027, 22001, 441–448, 51029).
- Per record:
  - f1 is the part or stage (1, 10, 11, 12, 20, 100–102).
  - f3 is 10–130, likely the hit or force threshold.
  - f4 is 255 by default or 5–142.
  - f5 is mostly 2.
  - f6 is a bitmask (63 = all).

### Prop configs (`2k26/prop_configs_69.json`)
- There are 69 `PropConfig.jsfb` files, one per prop (`0003_Ringbell` to `9438_Title_Belt_Pedestal`).
- Each holds the prop id, two small numbers (41/41 on chairs and the bell, 29/33 on the table, 21/25 on the ladder), a type number (551/552/557) and a list of attachment slots. The slots point at shared ids 15150–15157 and 15113/15114, the same set on every prop, which looks like grip and hit points.

### 2K22 extras (`2k22/`)
- `ring_pole_items.json` and `cage_items.json` are the 2K22 corner post and cage dumps.
- `havok_physics_materials.tsv` is the surface materials table: 16 and 30, then 0.01/0.1 for one material and 1.0/1.0 for another.
- `stage_havok_data.tsv` holds only hashed keys.

### The 2K22 ring and the broken ring (`2k22/ring_hkt.json`, `2k22/ring_break_hkt.json`)
These were the files the first round could not parse. They use Havok SDK 20170200, which names its type tables `TSTR`/`FSTR` instead of `TST1`/`FST1`. The extractor now reads both.
- `ring.hkt`: `RB_RingTop` is a 50 kg dynamic box, half extents 2.93 × 0.2262 × 2.93, on `hkPrismaticConstraint002` along Y, pivot y −1.0668, linear limit **±0.08 m**, motor off. Friction 0.5, restitution 0.3984. So 2K22 and 2K26 give the mat the same 8 cm travel.
- `ring_break.hkt` (the ring after a rope breaks): 21 static bodies.
  - 12 rope capsules, **radius 0.099 m, 5.8 m long**. The rendered rope is 0.032 m thick, so the collision rope is about three times thicker than the one you see.
  - Rope material: **friction 0, restitution 0.3984**. A body slides along the rope and comes off at about 40% of its speed. That is the rope rebound.
  - The broken side's ropes droop from the post end to the mat: Rope20–22 drop 0.554, 0.749 and 0.992 m; Rope30–32 drop 0.577, 1.084 and 1.483 m.
  - Posts: capsules radius 0.0834 m, 2.674 m long. Post pads: radius 0.495 m, 1.0 m long. Post material: friction 0.2988, restitution 0.7969.

### Every other 2K22 Havok file (`2k22/stage_havok_35_files.json`, `arena_havok_126_files.json`, `arena_props_havok_282_files.json`)
443 more files decoded with `k22_stage.py` and summarised with `k22_stage_summary.py`: each file's bodies with name, mass, motion type, shape type and position, its shape counts and its materials.
- StageHavokNS (35 files): 696 bodies, one dynamic body and one constraint, both the ring top above. Materials: 652 at friction 0.5 / restitution 0.3984, 32 at 0.2988 / 0.7969 (posts), 12 at 0 / 0.3984 (ropes).
- Arena (126 files): 2,240 bodies, all static, all friction 0.5 / restitution 0.3984.
- bf00 Arena props (282 files): 2,222 bodies, all static, same single material.
- So in 2K22 everything except the ring top is static collision. The arena pieces do not move; props that break are handled by the break settings, not by these files.

### Ropes, everything the data holds (`rope_physics_summary.json`)
One file with every rope number from both games and the list of every file searched. In short: the collision capsule, the rebound material, the broken-rope droop, the post sizes, the ring-top give, and the 2K26 rope rig (25 bones per rope, 0.208 m apart, 2.6801 m line, heights 0.4531 / 0.9031 / 1.3531 m, 0.0322 m thick).

### The 2K26 bakedfile02 archive (`2k26/bakedfile02_catalog.json`)
- It now opens here. The reader is cak-foundry's `cak-reader.js`, which already sits in `mhvnsnt/wwe-2k-repo` on branch `muse/2k26-raw` (`2k26-raw/tools/cak-src/cak-foundry/cak-foundry/electron/`). It handles the FDIR 9.9 format that `cak20-reader` refuses. `cak_catalog.js` in the tools folder runs it.
- All 197 file names resolve: 88 Environment, 53 CAS, 12 Orion, and smaller sets (Arena, Belts, Roster, MatchCreator, MoveData and others). 27.4 MB expanded.
- Every one of the 197 files is also already extracted on the same branch (`2k26-raw/extracted/2k26-subsets/bakedfile02/`). Sizes match the catalog.
- **bakedfile02 holds no physics.** It is data tables: costumes, character setup, prop placement sets, match lists, arenas, belts and strings. The two Arena tables (`ArenaData.jsfb`, `ArenaList_DefaultDisplayedArenas.jsfb`) list arenas; they hold no ring or rope settings.

## What resisted, and what I tried

1. **Rope stiffness, damping, tension and break force are not in any 2K data file.**
   - Searched, all with no simulation values: 2K26 `Rope.mcd` and `Rope.mtls` (mesh and material only), the four 2K26 ring scene graphs (`Ring_Default`, `Ring_Double`, `Ring_Archives`, `Ring_Scrapyard`), 2K26 `Ring_Mat.ycl`, all 197 bakedfile02 tables, 2K26 `HavokSoundTags.jsfb`, the 170 2K26 Havok files, 2K26 `rope.glb`, 2K22 `Rope.mdl` (3 variants), about 444 2K22 Havok files, 2K22 `.ycl` cloth and `.tbl` prop tables, `StageHavokData.jsfb`, `ConstraintContinue.jsfb`, and the earlier lane research. The full list is in `rope_physics_summary.json`.
   - The rope bend and bounce are run by the game's compiled code. What the data does give (collision size, zero friction, 0.398 rebound, broken-rope droop, the 25-bone rig) is in `rope_physics_summary.json`.
   - Correction (Dec 14, ~19:45Z): the names `CAARope` and `2K18_ropebreak` in the 2K26 catalogs are not rope physics. `Logo/CAARope.jsfb` is a logo. `UI/Projects/ingame_HUD/2K18_ropebreak.jsfb` is a HUD file in bakedfile03, already extracted on `mhvnsnt/Bannon` (`assets/reference/wwe2k26/bf03-jsfb/raw/`). `MatchCreator/.../RopeBreak.jsfb` is the rope-break match rule setting.
   - The rope numbers in use stay BANNON's own measured 2K26 rope kit (`BANNON_ROPES_2K`, `docs/2K26-RING.md` in mhvnsnt/Bannon): 17-node chains, about 0.056 m sag, about 0.2 m thrown-body bow.
2. **The 2K26 character ragdoll body file is not here.**
   - bakedfile02 opens now (see above) but does not hold it. The 2K26 catalogs show `Havok/CharHavokNS/new_rig_proto.hkt` only in bakedfile01.
   - bakedfile01 is 4.32 GB inside the repack's `fg-01.bin`. The repos hold a 3,156-file extracted subset of it (arena, rope, characters, animation) without that file, and 74 of the 626 `fg-01.bin` pieces. The archive's directory sits at its end, in pieces that are not there, so it cannot be read from the repos.
   - The 2K26 ragdoll group settings are 2K26 already (`2k26/ragdoll_group.json`, from bakedfile03). Only the body shapes and joint limits still come from the 2K22 `new_rig_proto.hkt`.
3. **2K22 `ring.hkt` and `ring_break.hkt`: fixed.** Decoded above.
4. **Some fields are decoded as numbers without a confirmed meaning:**
   - the compressed mass-properties bit-packing (raw bytes kept, mass decoded)
   - the field names inside the prismatic constraint atom
   - whether the ragdoll joints' planes limits are min/max or a cone pair (kept as raw radians in the JSON)
   - what the RagdollGroup index 1–22 points at (it does not line up with the 22 bodies in order)
   - every FlatBuffers field name, since the format stores none
5. **Not opened on purpose:** `DenuvOwO_SRC_V4.rar`, the split `WWE2K26_x64.exe.part*` files and `assets/reference/wwe2k26/fg04/DenuvOwO_SRC_V4/`. Those are copy-protection material, not physics data.

## Tools (`top-rope/tools/2k-physics/`)
- `hkt_extract.py`: reads Havok TAG0 tagfiles.
- `hkt_items.py`: dumps every item with type, size and a float view. Run `python3 -I hkt_items.py hkt_extract.py <file.hkt>`.
- `hkt_raw.py`: helpers for reading raw item bytes.
- `k26_physics_table.py`: builds the 170-file table.
- `k22_ragdoll.py`: builds the body-by-body ragdoll decode from an item dump.
- `jsfb_dump_fixed.py dump <file.jsfb> <out.json> --depth 6`: dumps a FlatBuffers file.
- `compact.py`: makes the `.tsv` view, re-reading untyped fields as floats.
- `ragdollgroup.py`: restructures RagdollGroup into groups.
- `k22_stage.py`: decodes a 2K22 hknp stage file (bodies, shapes, materials, motion settings, constraints). Run `python3 -I k22_stage.py hkt_extract.py <file.hkt> <out.json>`.
- `k22_stage_summary.py`: folds a folder of `k22_stage.py` outputs into one summary. Run `python3 -I k22_stage_summary.py <dir> <label> <out.json>`.
- `cak_catalog.js`: lists a 2K CAK archive with cak-foundry's reader. Run `node cak_catalog.js <cak-reader.js> <archive.cak> <out.json>`. It reads the catalog only.
- `props_summary.py`: builds the PropConfig summary.

Always run them with `python3 -I`, on copies of the files in their own folder.
