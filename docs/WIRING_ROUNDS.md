# BANNON slimmed rebuild — wiring rounds

Each round wires a piece of the 100+ GB `mhvnsnt/Bannon` archive into this playable build, then
measures it in the game's own engine (`tools/harness/roster_sweep.cjs`, one live CPU-vs-CPU match per
character) and shows pictures. Numbers come from `node scripts/asset_usage_report.cjs`.

## Rig round 2 (2026-12-14, 19:30Z) — skeleton and retargeting: what was ruled out, one fix landed

Marq's goal, in his words (Dec 14): "BANNON skeleton/retargeting/rigging/bones/animation fully correct." Each model keeps its own full rig, bones, morphs and animations; a shared skeleton is only a retarget target.

### Map of the path (measured from the code and the files)
- **Three rig families in the roster.** Mixamo 58-joint (`mixamorig:*`, e.g. BANNON_rigged, VIPER); the 22-joint Blender template with bare Mixamo names (`Hips`, `LeftUpLeg`…; every `*_rigged.glb` from `tools/models/rig_*.py`: GOLEM, KAGE, O_GODD_DAMME, PERK_SPANGLED, RONIN, STONE_CORE, WILDEBEEST, ZEPHYR); and 2K `J_*` bodies (HARDCORE_HARRY, MASATO_IIDA, RYUJI_TATSU, THE_REPETITION).
- **The template rigs are built 10x small** (whole model 0.17 m in the file, hips at 0.09) and fit-scaled up at load. Their bone frames differ from Mixamo: thigh rest 180/0/0 vs Mixamo ±168/-5/4–7, knee 0/0/0 vs -1/-18/15, arms -89/∓7/±83 vs ±31/0/0. All eight template files have the identical skeleton; the broken ones and ZEPHYR (works) do not differ in bones.
- **Idle clip per fighter**: BANNON_STATECLIP picks from BOX_IDLE, GEN_IDLE_STANCE, GEN_GUARD_HIGH, ACTION_IDLE_TO_STANDING_IDLE by name hash (the last one is rejected as non-looping). The broken fighters are spread over all three, so no single idle clip is the cause.
- **Clip convention** (absolute vs rest*clip) comes from `assets/moves/clip_conventions.json` (835 clips).

### Ruled out, with numbers (new tool: `tools/model_diag/clip_convention_fk.mjs`)
Posed offline, feet as a fraction of leg length below the hips (-1 = straight leg):
| Rig | Clip | Table says | Table's reading | Other reading |
|---|---|---|---|---|
| VIPER (Mixamo) | BOX_IDLE | absolute | -0.89 / -0.98 | +0.88 / +0.76 (folded) |
| RONIN (template) | BOX_IDLE | absolute | -0.94 / -0.94 | +0.94 / +0.95 (folded) |
| RONIN | GEN_IDLE_STANCE | offset | -0.91 / -0.88 | +0.93 / +0.93 (folded) |
| RONIN | GEN_GUARD_HIGH | offset | -0.94 / -0.93 | +0.94 / +1.00 (folded) |
| RONIN | GEN_WALK_FWD | offset | -0.57 / -0.63 | +0.57 / +0.63 (folded) |
So the convention table is right for the template rig too. The folded legs come from a writer AFTER the clip block, not from the bone files and not from the clip convention. Library idle/walk clips carry no bone translations, so the 10x unit size does not move bones through clips either.

### Fix landed this round
- **The anti-sink check never saw template-rig feet.** BANNON_ANIMFIX's `feetMinY` looked for `J_Foot_*`, `mixamorig…LeftFoot` or `foot_l`; bare `LeftFoot` matched none, so every template body was never lifted when it sank (GOLEM, KAGE, WILDEBEEST "sunk 12–35 cm"; the sunk half of RONIN, PERK_SPANGLED, O_GODD_DAMME, STONE_CORE). The same prefix rule kept those bodies out of de-pop's shared arm and leg chain budget. Both now accept bare Mixamo names (`(^|mixamorig.*)LeftFoot` etc.). Changed in `tools/retarget/bricks/BANNON_ANIMFIX.js`, injected into both HTML files; 3 lines each, nothing else touched.
- **Not yet seen in the render.** This workspace has no browser, so roster_sweep could not re-run; the next roster_sweep on the VM shows whether GOLEM, KAGE and WILDEBEEST stand on the mat.

### Next suspects for the folded legs, in order
1. The Mixamo procedural aim retarget (`mapped` bones) on template rigs, whose knee and arm frames differ from Mixamo's; check which writer touches LeftUpLeg after the clip block on a calm frame (`window.__CLIP_TRACE`).
2. Foot IK (`FIK`) leg lengths on a 10x-small rig.
3. The other systems that write the same leg bones (HANDOFF.md: up to six).
Then: MDICKIE_LEGEND and STONE_CORE size, THE_REPETITION not animating, the referee T-pose.

## Rig round 5 (2026-12-14, ~19:36Z) — MDICKIE_LEGEND rigged

Marq's goal: "BANNON skeleton/retargeting/rigging/bones/animation fully correct." Each model keeps its own
pieces; the shared skeleton is the retarget target.

**Before:** `mdickie_legend_default.glb` was one node with 80 rigid pieces, no bones, in a T-pose, drawn as a
statue ("static, display only"). The 80 pieces were every variant MDickie's character maker offers for each
slot, stacked on top of each other: a second torso, duplicate feet, open-hand palms and ten fingers under the
fists, 10 heads, 18 hair styles, hats, glasses and horns.

**Now:** `assets/models/2k26/mdickie_legend/mdickie_legend_rigged.glb` (the original file is kept unchanged).
Made by `tools/model_diag/rig_mdickie_legend.mjs`:
- One variant per slot, 23 pieces: pelvis, torso, both legs (thigh and trunks layers, shin and boot-top layers,
  boot), upper arms, forearms (two layers), gloved fists, neck, the plain face head and the short hair.
- The 22-joint template skeleton the `*_rigged.glb` bodies use (bare Mixamo names, RONIN_rigged's joint
  rotations), with joint positions measured on this mesh (hips 335, knees 190, ankles 50, shoulders 512 units).
- The T-pose arms lowered to the template's bind direction (upper arm 7 degrees out from straight down,
  forearm 2 degrees), pieces and normals rotated about the shoulder and elbow.
- Each piece weighted 1.0 to one joint: rigid limbs, the way MDickie's own bodies move.
- Checked offline: joint positions read back exactly; bind pose and a bent pose (knee, elbow, head turn)
  rendered with the pieces following their joints (software renderer, `/home/claude/rigaudit/raster.py`).

**Wired:** the roster entry, the model list ("static — display only" removed), `src/data/model_sources.json`
and `src/data/roster.json` now load the rigged file; the original stays listed as the second source.
`assets/asset-manifest.json` lists the new file.

**Still to check in the running game:** the legend walking and fighting with clips; height after fit-scale
(target 1.80 m).

## Rig round 4 (2026-12-14, ~19:27Z) — 2K26 bodies: the walk cycle is wired; guard-walk no longer slides

Marq's goal: "BANNON skeleton/retargeting/rigging/bones/animation fully correct."

**Round 2's "no 2K walk cycle is wired" was wrong.** BANNON_ANIMFIX (v1.6.0) already drives every 2K body's
idle, walk, jog and run from real decoded 2K26 clips, rate-matched to ground speed (CFG: idle A55F81B6E80E4928,
walk CBEF2D6D73B16E4E, jog 5650ECD59002AE53, run 5650F2D59002B885), and switches the old held-stance path
(BANNON_K26.auto) off. All nine of its clip files are in `assets/moves/2k26/clips-animit/`. Read offline
(`/home/claude/rigaudit/clipvar.cjs`): the walk clip turns 52 of 64 tracks by more than 5 degrees (max 101),
jog 22 of 26 (max 90), run 22 of 26 (max 107). THE_REPETITION's GLB has the same 175-joint 2K skeleton as
STING, which the sweep passes.

**What was really frozen:** guard and block. `want()` returned the stance clip at rate 0 (frame 0 of
'Reach - Chop') for `block`/`guard` whatever the fighter's speed, so a 2K body that moved with its guard up
slid on still feet. A guarding CPU (THE_REPETITION is a TECHNICIAN) also fails the sweep's "animated" check
(under 30 degrees of bone turn over the window).

**Fixed (v1.6.1):** moving under guard (ground speed over 0.25 m/s) now steps on the 2K26 walk clip, backpedal
reversed, like any other movement; standing guard keeps the held stance. `window.ANIMFIX_GUARDWALK = false`
reverts. Edited in the canonical brick `tools/retarget/bricks/BANNON_ANIMFIX.js` and in BANNON_v150.html,
BANNON_v150.src.html and index.html (one copy each). The guard arms are not held while stepping yet; a guard
upper body over the walk legs is the next step if it reads wrong in play.

**Still to check in the running game** (this session has no renderer): THE_REPETITION guarding and moving,
feet stepping, no slide. In-game pictures are coming from the session with the render setup.

**Next:** rig MDICKIE_LEGEND (one variant per slot from its 80 pieces, split into named parts, T-pose arms to
the rest layout); the referee's first-second stand-in.

## Rig round 3 (2026-12-14, ~19:20Z)

Marq's goal, his words: "BANNON skeleton/retargeting/rigging/bones/animation fully correct."

### Fix landed: MDICKIE_LEGEND stood 3.33 m
- The fit-scale that sizes every body to its target height was clamped at a floor of 0.005. MDICKIE_LEGEND's mesh is 665.8 units tall, so it needs 1.78 / 665.8 = 0.00267; the floor held it at 0.005 x 665.8 = **3.329 m**, the exact height the roster sweep measured. The floor is now 0.0001 in BANNON_v150.html, BANNON_v150.src.html and index.html. Any body taller than 356 units was capped the same way; this one was the only one the sweep caught.
- MDICKIE_LEGEND is still one mesh with 80 pieces and no bones, so it will now stand at the right height but stay still. Rigging it means splitting the 80 pieces onto the body's joints (next item below).

### Read from the round 1 sweep rows (no new render)
- Every template-rig body sank 0.18 to 0.31 m at idle (GOLEM 0.18, RONIN 0.29, STONE_CORE 0.31) while VIPER on the Mixamo rig sat within 4 cm. That is the anti-sink gap fixed in rig round 2 (it never found bare-named feet), so these bodies should now be lifted to the mat.
- **STONE_CORE's "size" flag is not a size problem.** Its file is the same scale as RONIN and GOLEM (mesh 0.177, bones 0.004 to 0.156). The sweep's height comes from its last sample, which was mid-attack (0.71 m); VIPER's last sample was also mid-attack at 0.73 m and passed. Its "legs-raised" comes from the same attack frames.
- The template rig itself is clean: every bone's child sits on its own +Y, and the leg rest rotations match Mixamo's (thigh about 180 degrees on X). Foot IK in the anim-fix brick only runs on 2K bodies, so it never touched these legs. The procedural aim reads each bone's own child direction, so it handles the template frames.

### Next, in order
1. Re-run roster_sweep (needs a browser; the other repo session is taking the screenshots) to confirm the template bodies now stand on the mat.
2. Rig MDICKIE_LEGEND: split the 80 pieces onto joints and pose its T-pose arms to the engine's rest layout so the rigid-part rig can drive it.
3. THE_REPETITION and the other 2K26 bodies holding one stance frame while walking (no 2K walk cycle wired).
4. The referee's T-pose for the first second of a match.

## Round 1 (2026-12-14) — bodies, clips, arena; characters load as themselves

### What the live build now uses from the archive
| Library | In this build | In the archive | Still unwired |
|---|---|---|---|
| Character/prop GLBs named by the code | 152 (≈328 MB) | 805 (≈5.1 GB) | 653 (≈4.8 GB) |
| Roster default bodies | 129 of 357 | 357 | 228 — these now get a working body (their own other attire, else an archetype body) instead of none |
| Motion clips (`assets/moves/clips`) | 1,616 of 1,636 (gzipped 296 MB → 39 MB) | 1,636 | 20 |
| Decoded 2K26 clips (`clips-animit`) | 188 of 31,521 (gzipped) | 31,521 | 31,333 |
| Arena / ring / crowd / props / audio / branding | the sets one match loads | — | other venues |

One BANNON vs VIPER match loads 338 files, 184 MB, all local.

### Fixes this round (all measured first)
1. **The wrong wrestler showed up** (load race). A model request made before the match started joined
   BANNON's in-flight download and bound it ~2 s later onto the NEW fighter, which made the character
   the player picked arrive "stale" and get thrown away. TITAN played the whole match in BANNON's body.
   Joins are now requests: stamped, and dropped when a newer request or a new fighter takes the side.
2. **Dead second skeleton** (`titan_attire01.glb`). The file carries a rig nothing is skinned to;
   three.js renamed the real bones `Hips_1`, so every name lookup drove the dead rig. Unused rig roots
   are now detached at load and the real bones get their names back. Same pass makes skinned bones win
   name lookups in the bone map.
3. **TITAN half size / floating**: mesh 0.98 m on a 1.98 m skeleton (ratio 2.016). Fixed in the file with
   `tools/model_diag/rescale_mesh.cjs` (pulled in from the archive). He now loads at 1.97 m on the mat.
4. **Idle/walk/taunt clips never loaded off-thread**: the clip worker asked for `.json`, this build ships
   `.json.jgz`. GEN_WALK_FWD, BOX_IDLE, TAUNT_* 404'd every time. It now goes to the loader that reads `.jgz`.
5. **Bodies floated 0.3–0.7 m during strikes and tie-ups** (every Mixamo-named body, BANNON included):
   the foot plant only ran when calm. It now runs in moves too, while the physics feet are on the mat,
   eased and clamped so a hop in a strike can't drag the body through the floor.
6. **Feet sunk different amounts per model**: grounding assumed a 10 cm boot sole for everyone. Each
   model's real sole is now read off its bind pose.
7. **Checked at the door** (from Top Rope's Spawn method: refuse bad input where it comes in). A body
   whose file can't load tries up to 3 of the wrestler's own other attires, then an archetype body that
   matches his build. KIKO_TANAKA now loads his own attire01 instead of a stand-in; JAGER (nothing
   shipped yet) gets KOBRA instead of no body. Cain Elias and Kiko Tanaka's phone-sized bodies, the same
   ones Spawn checked, are wired from `top-rope/`.

### Which characters work — 96 of 108 measured
WORKS = the requested body loads, stands with feet on the mat in calm frames (median), animates,
and is shaded. "settles" = the first frame after the walkout skip reads up to ~0.3 m low, then plants.
Broken ones are named with the reason. Full per-sample data:
[`docs/evidence/round1/roster_sweep_rows.json`](evidence/round1/roster_sweep_rows.json).

| Character | Result | Body file | Height (m) |
|---|---|---|---|
| AARON_RUBEN | WORKS | models/AARON_RUBEN.glb | 1.721 |
| ABYSS | WORKS | models/2k26/abyss/abyss_default.glb | 1.521 |
| AJ_STYLES | WORKS | models/2k26/aj_styles/aj_styles_june_02.glb | 1.54 |
| ARASHI | WORKS | models/wk1/arashi/arashi_wk1.glb | 1.48 |
| ATLAS_VANCE | WORKS (settles) | models/ATLAS_VANCE_rigged.glb | 1.486 |
| AUDITOR_PRIME | WORKS | models/2k26/auditor_prime/auditor_prime_default.glb | 1.749 |
| AVALANCHE | WORKS | models/2k26/big_cass/big_cass_default.glb | 1.711 |
| AVIATOR | WORKS | models/2k26/komander/komander_default.glb | 1.67 |
| BANNON | WORKS | models/BANNON_rigged.glb | 1.602 |
| BIG_TOP_TANNER | WORKS | models/2k25/big_top_tanner/big_top_tanner_default.glb | 1.454 |
| BOOGEYMAN | WORKS | models/2k26/boogeyman/boogeyman_default.glb | 1.459 |
| BOOKER_T | WORKS | models/2k26/booker_t_announcer/announcer_attire.glb | 1.75 |
| BRAIN_DAMAGE | WORKS | models/2k26/brain_damage/brain_damage_default.glb | 1.673 |
| BRISK_CJ | WORKS | models/2k26/brisk_cj/brisk_cj_lio_rush_2k22.glb | 1.887 |
| BRUTUS | WORKS | models/BRUTUS_repaired.glb | 1.719 |
| CAIN_ELIAS | WORKS | characters/cain_elias/cain_elias_attire01.glb | 1.965 |
| CAPTAIN_UNITY | WORKS | models/2k26/captain_unity/captain_unity_fully_loaded.glb | 1.558 |
| CHRIS_BENOIT | WORKS | models/2k26/chris_benoit/chris_benoit_default.glb | 0.918 |
| CIPHER | WORKS | models/CIPHER_rigged_repaired.glb | 1.47 |
| CODY_CALLAHAN | WORKS | characters/cody_callahan/cody_callahan_attire01.glb | 1.618 |
| CODY_RHODES | WORKS | models/2k26/cody_rhodes/default_attire.glb | 1.438 |
| COLD_FROST | WORKS (settles) | models/2k26/cold_frost/cold_frost_hase_koc2.glb | 1.635 |
| CRIMSON_MASK | WORKS | models/2k26/mistico/mistico_default.glb | 1.721 |
| EBB | WORKS | models/2k26/ebb/ebb_default.glb | 1.643 |
| ECHO | WORKS | models/ECHO_repaired.glb | 1.216 |
| EL_TORO_DE_ORO | WORKS | models/EL_TORO_DE_ORO_repaired.glb | 1.584 |
| FINANCE_DEMON | WORKS | models/2k26/finance_demon/finance_demon_default.glb | 1.612 |
| FINXSSE | WORKS | models/NPC_FINXSSE_repaired.glb | 1.677 |
| GOLDBERG | WORKS | models/2k26/goldberg/goldberg_default.glb | 1.642 |
| GOLDUST | WORKS (settles) | models/2k26/goldust/default_attire.glb | 1.494 |
| GOLEM | BROKEN: sunk  | models/GOLEM_rigged.glb | 1.155 |
| GORGON | WORKS | models/2k26/gorgon/gorgon_mabel_wwf.glb | 1.63 |
| GREAT_KHALI | WORKS | models/2k26/khali/khali_default.glb | 1.504 |
| GREAT_WHITE_NORTH | WORKS | models/wk2/great_white_north/nakanishi_wk2.glb | 1.269 |
| HALL_NIGHTER | WORKS | models/HALL_NIGHTER_repaired.glb | 1.527 |
| HAMMER | WORKS | models/2k26/hammer/hammer_default.glb | 1.398 |
| HANK_HEATER | WORKS | models/2k26/hank_heater/hank_heater_default.glb | 1.536 |
| HARDCORE_HARRY | BROKEN: sunk  | models/koc2/hardcore_harry/hardcore_harry_default.glb | 1.613 |
| HEATH_BROKER | WORKS | models/vpw2/heath_broker/heath_broker_default.glb | 1.686 |
| HIKARU_ARASHI | WORKS | models/vpw2/hikaru_arashi/hikaru_arashi_default.glb | 1.951 |
| HOLLOW | WORKS | models/HOLLOW_repaired.glb | 1.223 |
| JAGER | WORKS via fallback body (KOBRA) | models/KOBRA.glb | 1.859 |
| KAGE | BROKEN: sunk  | models/KAGE_rigged.glb | 1.804 |
| KAITO_YAMAMURA | WORKS | models/2k26/kaito_yamamura/kaito_dutt.glb | 1.384 |
| KARL_ANDERSON | WORKS | models/2k26/karl_anderson/karl_anderson_default.glb | 1.63 |
| KARMA | WORKS | models/2k26/karma/karma_default.glb | 0.453 |
| KAZUNARI_MURAKAMI | WORKS (settles) | models/wk2/kazunari_murakami/murakami_wk2.glb | 1.303 |
| KENJI_SAITO | WORKS | models/vpw2/kenji_saito/kenji_saito_default.glb | 1.769 |
| KEVIN_NASH | WORKS | models/2k26/kevin_nash/kevin_nash_default.glb | 1.764 |
| KID_GLIDE | WORKS | models/2k26/kid_glide/kid_glide_neville_nxt.glb | 1.695 |
| KIKO_TANAKA | WORKS (own attire01) | characters/kiko_tanaka/kiko_tanaka_attire01.glb | 1.415 |
| KOBRA | WORKS | models/KOBRA.glb | 1.586 |
| KRAY_Z | WORKS | characters/kray_z/kray_z_default.glb | 1.186 |
| LADY_RHIANNON | WORKS | models/2k26/lady_rhiannon/lady_rhiannon_default.glb | 1.561 |
| LIL_BILL | WORKS | models/2k26/lil_bill/lil_bill_lio_rush.glb | 1.713 |
| LOCOMOTIVE | WORKS (settles) | models/2k26/locomotive/locomotive_albert_1999.glb | 1.647 |
| LUCHADOR | WORKS | models/2k26/mistico/mistico_default.glb | 1.57 |
| LUKE_GALLOWS | WORKS | models/2k26/luke_gallows/luke_gallows_default.glb | 1.646 |
| MARS | WORKS | models/2k26/mars/mars_bronson_reed.glb | 1.69 |
| MASATO_IIDA | BROKEN: legs-raised sunk  | models/koc2/masato_iida_hashimoto.glb | 1.471 |
| MDICKIE_LEGEND | BROKEN: size  | models/2k26/mdickie_legend/mdickie_legend_default.glb | 3.329 |
| MELISSA_KENNEDY | WORKS | models/2k26/melissa_kennedy/melissa_kennedy_chyna_build.glb | 1.574 |
| MINORU_TANAKA | WORKS (settles) | models/wk2/minoru_tanaka/tanaka_wk2.glb | 1.375 |
| MORTUS | WORKS | models/MORTUS_rigged.glb | 1.972 |
| NAOFUMI_YAMAMOTO | WORKS | models/wk2/naofumi_yamamoto/yamamoto_wk2.glb | 1.509 |
| NEXUS_PRIME | WORKS (settles) | models/2k26/nexus_prime/nexus_prime_nanao_2k25.glb | 1.727 |
| NORTH_STERLING | WORKS | models/2k23/north_sterling/north_sterling_default.glb | 1.282 |
| O_GODD_DAMME | BROKEN: legs-raised sunk  | models/O_GODD_DAMME_rigged.glb | 1.351 |
| ONYX | WORKS | models/ONYX_skinned.glb | 1.506 |
| ORANGE_BULLET | WORKS | models/2k23/orange_bullet/orange_bullet_default.glb | 1.08 |
| OSAMU_NISHIMURA | WORKS | models/wk2/osamu_nishimura/nishimura_wk2.glb | 1.424 |
| PERK_SPANGLED | BROKEN: legs-raised sunk  | models/PERK_SPANGLED_rigged.glb | 1.361 |
| QUEEN_TYNESHIA | WORKS | models/TYNESHIA_repaired.glb | 1.309 |
| RANDY_ORTON | WORKS | models/2k26/randy_orton/randy_orton_retro.glb | 1.63 |
| RICOCHET | WORKS | models/2k26/ricochet/ricochet_pwg.glb | 1.59 |
| ROAD_DOGG | WORKS | models/2k26/road_dogg/road_dogg_default.glb | 1.636 |
| RONIN | BROKEN: legs-raised sunk  | models/RONIN_rigged.glb | 1.571 |
| RUSEV | WORKS | models/2k26/rusev/rusev_wm42.glb | 1.657 |
| RYBACK | WORKS | models/2k26/ryback/ryback_2013.glb | 1.662 |
| RYUJI_TATSU | BROKEN: sunk  | models/wk2/ryuji_tatsu/tenryu_wk2.glb | 1.58 |
| SAWYER_WRECK | WORKS | models/2k26/sawyer_wreck/sawyer_wreck_default.glb | 1.513 |
| SCOTT_HALL | WORKS | models/2k26/scott_hall/scott_hall_default.glb | 1.685 |
| SKIP_SHEFFIELD | WORKS | models/2k26/skip_sheffield/skip_sheffield_joe_2k23.glb | 1.706 |
| SKY_BRIDGE | WORKS | models/2k24/sky_bridge/sky_bridge_default.glb | 1.61 |
| SLEDGE | WORKS | models/2k26/necro_butcher/necro_butcher_default.glb | 1.632 |
| SLICK_WILLY | WORKS | models/wk2/slick_willy/inoue_wk2.glb | 1.455 |
| SOLARIS_JUSTICE | WORKS | models/2k26/solaris_justice/solaris_justice_komander_2k23.glb | 1.634 |
| STAN_COMBS | WORKS | models/STAN_COMBS_gear_repaired.glb | 1.728 |
| STAN_HANSEN | WORKS (settles) | models/wk2/stan_hansen/hansen_wk2.glb | 1.666 |
| STATIC | WORKS | models/STATIC_repaired.glb | 1.896 |
| STICK_UP | WORKS (settles) | characters/cyborg_stick_up/cyborg_stick_up_attire01.glb | 1.331 |
| STING | WORKS | models/2k26/sting/sting_havoc89.glb | 1.582 |
| STONE_CORE | BROKEN: size legs-raised sunk  | models/STONE_CORE_rigged.glb | 0.714 |
| SUICIDEMDICKIE | WORKS | models/WRECK_PATTERSON.glb | 1.857 |
| SUMMER_BUTTERFLYMAIME | WORKS | models/WRECK_PATTERSON.glb | 1.3 |
| TAIYO_KEA | WORKS | models/wk2/taiyo_kea/kea_wk2.glb | 1.428 |
| TANK_SHACKLE | WORKS | models/2k26/tank_shackle/tank_shackle.glb | 1.561 |
| THE_CUBIST | WORKS | models/2k26/the_cubist/the_cubist_vader_raw_12.glb | 1.62 |
| THE_GUARDIAN | WORKS | models/2k26/guardian/guardian_rhyno.glb | 1.717 |
| THE_REPETITION | BROKEN: animated | models/2k26/the_repetition/the_repetition.glb | 1.588 |
| TITAN | WORKS (settles; floats ~0.5 m in some moves) | characters/titan/titan_attire01.glb | 1.02 |
| TRIPLE_XXX | WORKS | models/TRIPLE_XXX_repaired.glb | 1.531 |
| VADER | WORKS | models/2k26/the_cubist/the_cubist_vader_raw_12.glb | 1.791 |
| VIPER | WORKS | models/VIPER.glb | 0.73 |
| VORTEX | WORKS | models/2k26/rey_mysterio/rey_mysterio_default.glb | 1.606 |
| WILDEBEEST | BROKEN: sunk  | models/WILDEBEEST_rigged.glb | 1.296 |
| ZENITH | WORKS | models/wk1/zenith/misawa_wk1.glb | 1.573 |
| ZEPHYR | WORKS (no calm frame) | models/ZEPHYR_rigged.glb | 1.498 |
### Still broken or open (next rounds)
- **Legs folded up at idle**: PERK_SPANGLED, RONIN, O_GODD_DAMME, STONE_CORE, MASATO_IIDA (foot bones
  0.75–1.35 m off the mat while calm). Same `*_rigged.glb` family; next suspect is the clip rotation
  convention (absolute vs offset) on these rigs.
- **Wrong size**: MDICKIE_LEGEND (rigid, 3.3 m), STONE_CORE (0.71 m, low-poly).
- **Sunk 12–35 cm at idle**: GOLEM, HARDCORE_HARRY, KAGE, RYUJI_TATSU, WILDEBEEST.
- **Not animating**: THE_REPETITION.
- **Floats in some moves**: when the physics feet leave the mat the body is not planted (by design, so
  jumps stay airborne) — TITAN and BANNON still read 0.4–0.7 m up in some carries/strikes.
- **Referee** stands in a T-pose; **crowd** bodies are untextured; the broadcast camera is far and dark.
- **Red decals** cover the mat from the first second of a match — not identified yet.
- 228 roster bodies, 4.8 GB of GLBs and 31k 2K26 clips are still only in the archive.

### Pictures (the game's own renderer, CPU vs CPU, quality tier 1)
![BANNON vs VIPER](evidence/round1/BANNON_vs_VIPER_01.png)
![BANNON vs VIPER](evidence/round1/BANNON_vs_VIPER_03.png)
![TITAN vs CAIN ELIAS](evidence/round1/TITAN_vs_CAIN_ELIAS_02.png)
![TITAN vs CAIN ELIAS](evidence/round1/TITAN_vs_CAIN_ELIAS_04.png)
![TITAN close-up: own body, full size, on the mat](evidence/round1/TITAN_closeup.png)
![STONE_CORE: still broken (low-poly, wrong size)](evidence/round1/STONE_CORE_broken.png)

### Re-run it
```
node scripts/asset_usage_report.cjs
node tools/harness/roster_sweep.cjs --out /tmp/rs --chars BANNON,TITAN,JAGER --secs 6 --run-missing
node tools/harness/showcase_shots.cjs --out /tmp/show --p1 BANNON --p2 VIPER --tier 1
```

## Round 2 (2026-12-14) — referee, feet on the mat, and checking round 1's broken list

Method (AGENTS.md working law): every item below was looked at in the running game first (stills + numbers),
changed, then checked again in the running game. Harnesses: `tools/harness/ref_probe.cjs`,
`tools/harness/legs_probe.cjs`, `tools/harness/roster_sweep.cjs --html <old build>` (control run of the
previous build against the same assets).

### Fixed this round (with before/after proof)
- **Referee T-pose.** The 2K26 referee body was drawn in its bind pose every frame. Cause: his recolour
  swapped in new materials without `skinning: true` (three.js r128), so the GPU ignored his bones.
  Fixed, plus a pose pass: arms hang at his sides, the right arm slaps the count during a pin, legs swing
  as he jogs (`REF_POSE=false` reverts). Measured shoulder→wrist dirY −0.253 → −0.97; skinned body
  half-width 0.76 m → 0.28 m. A/B in one run:
  ![before: REF_POSE off, T-pose](evidence/round2/referee_before_tpose.png)
  ![after: arms at his sides](evidence/round2/referee_after_arms_down.png)
- **Bodies sinking into the mat while standing.** The ground-contact step only ran when BOTH physics
  ankles were within 0.15 m of the mat; in a normal stance one sits at 0.19 m, so it switched off and the
  body sank. Now it runs when either ankle is planted (under 0.25 m; dives and dropkicks lift both), and
  the boot sole is measured live from the foot-weighted vertices (`GLB_LIVE_SOLE=false` reverts).
  PERK_SPANGLED at idle: −0.24 m → −0.03 m.
  ![before: boots inside the mat](evidence/round2/PERK_SPANGLED_before_sunk.png)
  ![after: boots on the mat](evidence/round2/PERK_SPANGLED_after_on_mat.png)
  Control sweep, previous build vs this one, median calm-frame depth (positive = into the mat, one run each):
  BANNON −0.19 → −0.05 · RONIN 0.21 → 0.11 · WILDEBEEST 0.24 → 0.10 · O_GODD_DAMME 0.25 → 0.11 ·
  AARON_RUBEN −0.05 → 0.02 · VIPER −0.02 → 0.06 · TITAN 0.06 → 0.15 (no better; see below).
  Raw rows: `evidence/round2/sweep_control_before.json`, `evidence/round2/sweep_after.json`.

### Round 1 items that were measured wrong (corrected, not fixed)
- **"Legs folded up at idle"** (PERK_SPANGLED, RONIN, O_GODD_DAMME, STONE_CORE, MASATO_IIDA) — wrong.
  Thigh/shin direction measured in idle and walk: dirY −0.93 to −1.0, legs point down. Round 1 read foot
  bone heights during the settle frames right after the walkout skip.
- **"STONE_CORE is 0.71 m"** — wrong. Measured 1.71 m drawn at idle; the 0.71 m was a mid-load frame.
- **"Red decals on the mat"** — that is the red BANNON mat logo at ring centre (readable in
  `evidence/round1/BANNON_vs_VIPER_01.png`), not a defect.
- **"Crowd is untextured"** — wrong. 256 of 256 crowd materials carry a texture (2K26 audience bodies).
  They read pale because most wear light clothes under the dim, sepia-graded arena light.

### Still broken (seen in the running game this round)
- **TITAN** sits ~0.15 m into the mat at idle in both builds.
- **No Mercy bodies** (RONIN, WILDEBEEST, O_GODD_DAMME, STONE_CORE) still 6–13 cm into the mat in the
  sweep's idle frames (down from 21–25 cm).
- **Bodies leave the mat during moves**: O_GODD_DAMME 1.29 m, RONIN 0.82 m, STONE_CORE 1.89 m,
  HARDCORE_HARRY sinks 0.5–0.88 m in attacks. That is the move pose path, not the stance.
- **2K26 bodies walk in a frozen stance**: THE_REPETITION (and every 2K26 body) holds one stance frame
  while moving — no 2K walk cycle is wired yet, so the feet slide.
  ![THE_REPETITION, frozen 2K stance](evidence/round2/THE_REPETITION_frozen_stance.png)
- **MDICKIE_LEGEND** is an unrigged static mesh (1 node, 80 pieces, no textures): it cannot animate
  until it is rigged.
- **Referee look**: his clothing colours are a placeholder (zebra canvas + flat colours), not his real
  2K texture, and for the first second of a match he is the procedural stand-in until his GLB loads.
- **Camera** is far and the arena is dark in the default broadcast shot.
- 228 roster bodies, 4.8 GB of GLBs and 31k 2K26 clips are still only in the archive (unchanged).

### Re-run round 2
```
node tools/harness/ref_probe.cjs --out /tmp/ref --tag check --clean --ab
node tools/harness/legs_probe.cjs --p1 PERK_SPANGLED --idle --out /tmp/legs
git show HEAD~2:BANNON_v150.html > /tmp/old.html
node tools/harness/roster_sweep.cjs --html /tmp/old.html --out /tmp/ctl --chars BANNON,TITAN,RONIN --secs 6
```


## Rig round 6 (2026-12-14, ~19:38Z) — referee no longer stands in a T-pose at the first bell
- Problem: the referee brick built the procedural zebra stand-in first and only started loading the 2K26 referee GLB (assets/models/2k26/referee_00_2019/base.glb) when the first match began, so for about a second the stand-in showed before the real referee swapped in.
- Fix (BANNON_v150.src.html, BANNON_v150.html, index.html): the referee GLB now starts loading at page load (refPreload). build() takes the preloaded model through refLoad(), and the stand-in stays hidden until the GLB swaps in (2.5 s safety timeout; it also shows at once if the load or swap fails, so a match never has no referee).
- Revert: set `window.REF_PRELOAD = false` before the match loads; the old load-on-first-match path runs unchanged.
- Checked: the referee script block parses in all three files. Needs a live look from the render session.

## Rig round 7 (2026-12-14, ~19:42Z) — a probe for the folded legs
- The folded legs at idle (RONIN, PERK_SPANGLED, O_GODD_DAMME, STONE_CORE, MASATO_IIDA) still need a live frame: offline the clips give straight legs, so something writes the thigh or knee after the clip block. Reading the code ruled out the grip IK (arms only) and found one more leg writer that runs on every rig with bare names, BANNON_FOOTIK (`Fighter.prototype.update` wrapper, last pose pass, two-bone solve on UpLeg/Leg/Foot).
- New file `tools/harness/leg_writer_trace.js`: paste it into the console during a CPU-vs-CPU match with one of those bodies. After about 6 seconds it lists, per thigh and knee, which call site wrote the bone last in each frame, every call site that touched it, and how folded each fighter's legs are. That names the writer. Changes nothing in the game.
- Quick split while it runs: `window.FOOT_IK = false` turns BANNON_FOOTIK off; if the fold goes away, the two-bone solve is the writer.
- 19:44Z: the other repo session reports its workspace can't render the BANNON web build either (no browser installed, Chromium download refused). So rig rounds 4 to 7 (guard-walk, MDICKIE_LEGEND, referee preload, leg trace) have no live check yet. They need a browser on the owner's device or a session that has one: open the build, start a CPU-vs-CPU match with RONIN, paste `tools/harness/leg_writer_trace.js` into the console.
