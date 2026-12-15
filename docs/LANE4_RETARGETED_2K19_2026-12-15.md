# Lane 4: retargeted bodies wired + 2K19 conversion pilots — 2026-12-15

Owner approvals: pause lifted + run/build Bannon-game code and conversion
tools approved (2026-12-15). Base-exact law applied: every item below was
checked side by side against its source files (bones, file-given names,
pairing) before wiring; no invented names; unknowns stay unknown.
Move-bank binding is the parallel move-bank lane's work — this lane lands
conversion pilots and inventory only, no moveset binding, to avoid
duplication. Old `mhvnsnt/Bannon` read-only archive, untouched.
Follows `docs/RETARGETED_2K19_AUDIT_2026-12-15.md`,
`docs/RETARGETED_TITAN_2026-12-15.md`, batches 1-2
(`docs/ARENA_2K19_BATCH1_2026-12-15.md`, `..._BATCH2_...`).

## 1. Retargeted 2K26-rig bodies: 5/5 landed, 5/5 wired as variants

Wiring pattern = existing `window.CHAR_ALT_MODELS` attire-variant table in
`BANNON_v150.src.html` (rebuilt `BANNON_v150.html`,
`node scripts/build_web.cjs --check` GREEN) + `roster.json`
`model_sources` entry per body. Default bodies unchanged (attire01 stays
default/fallback; no default swap until in-match play proof).
`index.html` parity drift pre-existed this lane (verify_parity FAIL on
3753f47 before edits: index 08f654514a49 != v150 02d869d09d5c, plus
public/index.html missing) and was not touched here.

Loader check side by side: shipped loader has meshopt decoder vendored
(`assets/vendor/meshopt_decoder.js`, registered on every GLTFLoader
prototype) and NO Draco decoder (0 draco refs in shipped HTML). So the
size pass is meshopt, never Draco. Rig detection in shipped code
(`rig2k`: bones j_hips + j_root + j_foot_l/r) matches these bodies'
175-joint rig; bind path scales each GLB to target height (default
1.78 m), which normalizes the retargeted bodies' ~0.98-unit bind height.

| Body (file-given) | Source GLB bytes | SHA-256 verified vs reassembly note | Landed bytes | Landed path |
|---|---:|---|---:|---|
| titan | 8,737,872 | yes (e173c98) | 8,737,872 whole, uncompressed | assets/characters/titan/titan_2k26rig.glb |
| cain_elias | 92,437,688 | yes | 16,389,300 meshopt | assets/characters/cain_elias/cain_elias_2k26rig.glb |
| cornerstone | 108,638,156 | yes | 18,008,348 meshopt | assets/characters/cornerstone/cornerstone_2k26rig.glb |
| kinpo | 85,261,812 | yes | 13,550,960 meshopt | assets/characters/kinpo/kinpo_2k26rig.glb |
| michiko | 106,005,444 | yes | 18,000,464 meshopt | assets/characters/michiko/michiko_2k26rig.glb |

Size pass (glTF-Transform 4.5.1, top-level standard): texture resize cap
2048 + `meshopt` (EXT_meshopt_compression + KHR_mesh_quantization).
No decimation/simplify — geometry, skin weights and joint count are the
source body's (quantization only). Per-body verdict: all four fit sane
repo size compressed (13.5-18.0 MB, titan order of magnitude); none
landed byte-exact whole (85-109 MB each) and none chunked — archive
chunks in old Bannon remain the byte-exact source of record, SHA-256
pinned in each `<model>_REASSEMBLY.md`. Landed meshopt SHA-256:
cain_elias 05ffce7fa5664375290b6e76c69442db2f8d35224c7b130df817bc06f0639bb2,
cornerstone 4bc6f4221ea369e7cfe6bb7925230ec640f07e4bcf7fc6a40af5bea1f85a8f0c,
kinpo c6631232ae132d955953cfe074ffd5f1f145ef9fca4e73df66fb8da4cb1f7d60,
michiko 05b802c86bfb3be3ab9be235766a1fc44b7f4e7df64da7a427548c7ca983ff2a.

Identity (resolved from roster.json + shipped default-model table, side
by side): titan = Titan (canon), cain_elias = Cain Elias (canon);
cornerstone / kinpo / michiko are roster candidates with
`canon_name: null` — file-given names only, canon identity unknown and
not invented. All five already had default-table entries pointing at
`assets/characters/<name>/<name>_attire01.glb`; only titan + cain_elias
directories existed in Bannon-game, so cornerstone/kinpo/michiko gain
their first present body file here (variant, not default).

Proof (viewer with the game's own vendored three r128 + GLTFLoader +
meshopt decoder, target-height normalization + grounding as the bind
path does, report pose_test bends J_Elbow_L/J_Knee_L 90, J_Shoulder_L
45, J_Spine2 20): all five load textured, 175 joints, rig2k=true,
posed without skinning collapse. Evidence PNGs in
`docs/evidence/lane4-2026-12-15/`. Vertex counts in GLB POSITION
accessors: titan 95,386; cain_elias 1,113,551; cornerstone 1,470,372;
kinpo 1,000,659; michiko 1,405,476 (report rest verts are pre-export
counts). Facing differs per source report (titan/cornerstone/michiko
+Z, cain_elias [0.191,0,0.982], kinpo [-0.162,0,-0.987]) — visible in
proof frames; in-match facing/grounding is the rig2k adapter's job and
is NOT yet play-proven. Owed: in-match video per body (idle/walk/
grapple, feet grounded) before any default swap.

## 2. 2K19 moves: inventory + pilot bank converted

`assets/2k19-packs/moves/moves-extracted/pac/ingame/motion/body/` in old
Bannon: 34 files, 165,150,720 bytes = 17 `*_mpc.pac` motion banks +
17 matching `*_param.pac` (16, 33, 34, 37, 40, 42, 45, 50, 51, 52, 54,
55, 56, 57, 58, 59, 60). Sizes: 16_mpc 1,187,840; 33_mpc 9,875,456;
34_mpc 12,541,952; 37_mpc 2,381,824; 40_mpc 3,532,800; 42_mpc
8,865,792; 45_mpc 14,249,984; 50_mpc 24,756,224; 51_mpc 8,282,112;
52_mpc 1,409,024; 54_mpc 5,445,632; 55_mpc 6,305,792; 56_mpc
10,096,640; 57_mpc 774,144; 58_mpc 17,582,080; 59_mpc 7,241,728;
60_mpc 6,774,784 (param files pair by number, 122,880-3,590,144 each).

Pilot: smallest bank `57_mpc.pac` (774,144 B) unpacked with the proven
western-heart `tools/wwe/pac_unpack.py` (HSPC; 1,026 files written,
716,544 bytes, 27 containers, 0 errors) -> 54 YANM clips catalogued
(`catalog_yanm.py`: 50 clips x 23-bone table, 4 x 2-bone). Clip
`BA6DAC283801C66F/DEAD/00000000.yanm` (189 frames @60fps, bone names
file-given: vector, J_Hips, Ch_rotation, J_Spine1, J_Head, J_Neck,
J_Clavicle/Shoulder/Elbow/Wrist L/R, J_Leg/Knee/Foot/Toe L/R, hash
names kept as hashes) converted with `yanm_to_gltf.py --no-morphs` onto
the staged ch10002 YOBJ -> animated GLB landed at
`assets/reference/wwe2k19/glb/ch/ch10002-57_mpc-DEAD-00000000.glb`
(19 rotation channels, 189 keyframes, 3.15 s). Viewer video proof in
evidence. Known decode limits carried from the toolchain (not hidden):
Part A rotations; knee (StartingID 0x0001) blocks and full root motion
still open in `yanm_to_gltf.py` — clip plays in place, straight knees.
Remaining: 16/17 mpc banks unconverted (+ all param pairing/naming,
which belongs with the move-bank lane; clip names stay file/hash-given
until param data names them).

## 3. ch PAC textures: mapping decoded, DDS files not held (gap exact)

7 ch GLBs + 42 prop GLBs have 0 embedded images (batch 2). Side-by-side
check of the source ch10002 YOBJ strings gives the file-given texture
names its materials want: `all_color`, `all_color_mr`, `head_mr`,
`eye_n`, `eye_ov`, `eye_mr`, `underwear_mr`, `l_kneepad_mr`,
`r_kneepad_mr`, `shoes_mr` (materials yCS_skin/gear/eye/eyeOv in the
YOBJ; yCS_skin_mat*/yCS_gear_mat0/yCS_eye_mat0/yCS_trans_mat1 in GLBs).
The DDS files themselves are NOT in either repo: held packs have no
`pac/ch/` (entrance-full pac/ = audio, evt, gimmick, menu, mov,
particle, prop), and INDEX.csv's 597 DDS are edit/ch CAW parts, not
ch10002/ch10102. Exact next step: pull `pac/ch/ch10002.pac` +
`ch10102.pac` (batch2-arena.txt filelist route / Steam depot), unpack
with pac_unpack.py + ooz, embed DDS->PNG by the names above. Until
then ch GLBs stay untextured reference; nothing was faked or substituted.

Props are different: prop PACs ARE held. Pilot proven end to end:
`0091_KendoStick(championentrance).pac` (552,960 B) unpacked
(pac_unpack.py + libooz built from zao/ooz, OODL x4, 6 files,
775,956 bytes) -> `WOBJ/0091/0000.yobj` + DDS `Shinai.dds` (512x512
DXT1), `Shinai_n.dds` (512x512 ATI2), `Shinai_p.dds` (512x512 DXT1,
purpose not decoded — not embedded, not guessed). Shinai embedded as
baseColor + Shinai_n as normal into a copy landed beside the original:
`assets/reference/wwe2k19/glb/props/0091_KendoStickchampionentrance_0091_0000_textured.glb`
(original untouched). Remaining: 41/42 props by the same route
(each PAC's DDS names are file-given inside its WOBJ folder).

## Board denominators after this lane

Retargeted: 5/5 bodies landed + wired as variants + viewer-posed;
0/5 default-swapped, 0/5 in-match proven -> 50%.
2K19 packs: arena presets + textures (batch 1), 42 props + 7 ch GLBs
(batch 2), moves pilot 1/17 banks, prop textures 1/42, ch textures
0/7 (DDS not held), entrances unconverted -> 20%.
