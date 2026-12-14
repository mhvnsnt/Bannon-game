# 2K physics files, extracted and decoded

Dec 14, 2026. Marq, top-rope channel, 18:59:53Z (verbatim): "Yeah, extracting and decoding the physics files. Stop just saying what hasn't been done or opened yet or decoded yet and actually do it. Like, bro, I'm really tired of y'all doing that."

This folder holds the numbers and structures read out of Marq's own WWE 2K26 and WWE 2K22 physics files. It is for building Top Rope and BANNON against: ring bounce, ragdoll joints, prop weights, materials, break settings and damage presets. It contains decoded values and the scripts that produced them, not the game archives.

Where the files came from:
- **2K26 Havok files (170 `.hkt`)**: `mhvnsnt/bannon`, `2k26-raw/extracted/bakedfile01` and `bakedfile03` (Arena, Props). Havok SDK 20250100.
- **2K26 FlatBuffers files (`.jsfb`)**: `mhvnsnt/bannon`, the `bf01-jsfb` and `bf03-jsfb` extractions (`Arena/Ring_*`, `MoveData/`, `Havok/Ragdoll/`, `Props/*/PropConfig`).
- **2K22 files**: `alt-sources/wwe2k22/bf00` (`Havok/CharHavokNS/new_rig_proto.hkt`, `Havok/Ragdoll`, `Havok/PhysicsMaterials`, `Havok/StageHavokNS`). Same engine family. These are used where the 2K26 copy is in an archive that cannot be opened here (see "What resisted").

How to read the values:
- Distances are in metres, masses in kg, and angles in degrees unless a file says radians.
- `.tsv` files are one field per line: `path  raw value  value as a float`. In a FlatBuffers file the fields have numbers (`f3`) rather than names, because the format stores no field names.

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

## What resisted, and what I tried

1. **Rope stiffness, sag and spring values are not in any file in the repos.**
   - The ring files (`Ring.hkt`, `Ring_*.jsfb`) place the 12 ropes but hold no rope physics.
   - The rope data is most likely in `Rope.mcd` or in the 2K26 bakedfile01 archive, and neither has been extracted into any repo. I also searched `ConstraintContinue.jsfb`, GameplayGroup and MotionParameterGroup.
   - The rope numbers in use stay BANNON's own measured 2K26 rope kit (`BANNON_ROPES_2K`, `docs/2K26-RING.md` in mhvnsnt/Bannon): 17-node chains, about 0.056 m sag, about 0.2 m thrown-body bow.
2. **The 2K26 v9.9 `.cak` archives (bakedfile02 and others) did not open.**
   - `cak20-reader` refuses the version, and a plain XOR and the cak20 XOR chain both gave garbage.
   - The 2K26 reader for this version is only on the Oracle VM. So the 2K26 character ragdoll (`new_rig_proto.hkt`) and stage collision are only listed in the catalog, and the 2K22 copies stand in.
   - The already-decoded 2K26 GameplayGroup and MotionParameterGroup tables in `mhvnsnt/bannon` `docs/2k26-decoded-tables/` cover the move-side numbers.
3. **2K22 `ring.hkt` and `ring_break.hkt` did not parse.** They use Havok SDK 20170200, and the extractor fails on that version's type table. The 2K26 `Ring.hkt` above covers the ring.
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
- `props_summary.py`: builds the PropConfig summary.

Always run them with `python3 -I`, on copies of the files in their own folder.
