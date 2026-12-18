# What Top Rope is missing from BANNON (sim vs arcade audit)

Dec 14, 2026. Marq: "It feels too arcadey and not simulation enough ... there's a lot of physics you're missing, a lot of like the apex forklift, a lot of like the strikes and different moves, the grapples."

Source read: mhvnsnt/bannon-game at e89d8f2 (Dec 14, 06:27 UTC), mainly BANNON_v150.src.html, assets/moves/moveset_schema.json and docs/HANDOFF_CURRENT_WORK.md.

What Spawn can't do (fact, from Spawn's docs read earlier): bodies are only character, static or dynamic. No ragdolls, no joints. So BANNON's active ragdoll, two-body PD spring coupling and real spinal bend can only be imitated with animation and scripted forces. Everything below is ranked by how much it adds to the sim feel that Spawn can still carry.

## Ranked gaps

1. **Apex forklift (crane stick).** BANNON: during a grapple the second stick is a crane. Up/down lifts and lowers the held man (pitch), left/right twists him. Stages: grab, hoist, full carry; while carrying you walk him around with the move stick. The forklift then decides the landing at release ("TGC release steer"): stick up gives bridging/sit-out finishes, down gives face-first in front, twist gives a rotated or tornado landing. Top Rope: the second stick only repositions holds.
2. **Exertion physics on every move (LIFTPHYS / EXERT).** Not a timing minigame. Strength, mass, stamina, fatigue, balance and the held man's resistance decide each lift: clean, struggle, dropped, collapse, crash or stall. The carry teeters forward and back and knees buckle when slipping. A gassed suplex grinds over slowly. Top Rope: one lift check with Mod to power through.
3. **Kinetic impact + stun model (Fight Night / UFC).** Damage comes from the striking limb's real speed, closing speed, body mass, fatigue and whether the victim moved into the shot. Hits fill a short stun meter: cross it and you are ROCKED (wobble, vulnerable window); a follow-up while rocked or a clean counter DROPS you. Chin wears down each time. No flat "big hit = knockdown". Every fall is different.
4. **Weight and planted feet.** Athletic knee bend stance, feet locked to the mat (no sliding), hits absorbed in the upper body with a catch-step only when balance is really lost. Heavy / towering locomotion styles per build.
5. **Position-first moveset (2K structure).** BANNON's moveset has 25 categories and 439 slots. Key ones Top Rope lacks: standing front AND rear light/heavy grapple, chain wrestling and collar-elbow struggle; ground moves by face up/down x upper/side/lower body; corner leaning front/rear, seated, tree of woe, top-rope stunned; rope leaning and 619/tangled; Irish whip rebound/pullback/hammer throw; apron and under-ring; springboards; groggy states (rope groggy, corner groggy, bent over, stunned upright) each with its own strike/grapple.
6. **Apex position layer.** While holding: turn opponent front/rear (go-behind), lift a grounded man off the mat, log-roll a downed man face up/down, avalanche perch and tree of woe in the corner.
7. **Per-move grip and delivery paths.** Hands wrap the right body part (facelock vs two-arm wrap). Each move family has its own path: slam straight down, suplex up and over, spike (DDT/driver) head into the mat, drop (neckbreaker/backbreaker) medium arc, vertical suplex held overhead then crashed.
8. **Directional strikes + rhythm.** Each strike button has 5 strikes by stick direction (plus neutral). Flow combat: the next strike inside the on-beat window builds flow (more speed and damage); mashing breaks rhythm; getting hit resets it.
9. **Selling and down states.** The body wears damage: limps, rib guards, sagging arms, hunching. Down time from stamina and health. Get-up styles (kip-up, handspring, sit-up). Idle hurt, groggy, winded.
10. **Pins three ways.** Down + Zone cover with pin types (lateral press, leg hook, jackknife...), procedural pins when a landing leaves both shoulders down, and roll-ups (small package, inside cradle, la magistral, sunset flip, victory roll). Harder kickout per pin type.
11. **Reach from the body.** Strike range from real arm and leg length; a stretch costs damage, past the limit it whiffs. Carries checked by strength against the other man's mass.
12. **Fighting styles.** Guard shape, head carry and stance height per fighter (powerhouse, giant, technician, high-flyer...).
13. **Shot Caller + match rating.** Call a spot, deliver it in the window, crowd and match rating go up; botch it and they drop.
14. **Paybacks and comebacks.** Named comeback chains (Ironhide, Turning Tide...), freezes, second wind, poison mist variants.
15. **Rope spring physics, breakable furniture, real stipulations.** Ropes bow and fling; chairs bend, ladders bend, tables shatter on force; cage/ladder/hell-in-a-cell as real objects.

## Not portable
- BANNON's WWE 2K26 animation clips and ring kit are 2K's assets, so they don't go to Spawn. Top Rope gets the same move families built fresh.
- Active ragdoll and PD coupling: imitated, not real (see above).

---

# Whole Bannon repo audit (Dec 14, 2026)

Marq, 14:28 UTC: "fully audit everything else that you might have overlooked that's in the BANNON repos, especially the big one that's over 100 gigs ... The animations, especially, and the targeting, the mapping, the skeletons ... We need it to pretty much be like WWE 2K at its base, how it plays, but with all of my buttons and inputs and systems and animations ... you gotta list it all."

What was read: the full file list of mhvnsnt/Bannon (main branch, read through GitHub on Dec 14 ~14:30 UTC). 249,607 files, about 155.6 GB uncompressed (GitHub reports 106 GB packed). One folder, docs/lane-records, was too big to list in full, so its counts are a floor. File contents were opened only where needed to tell what a file is.

## The whole repo in one table

| Group | Size | Files | Fits in Top Rope? |
|---|---|---|---|
| Files taken out of commercial games (2K26, 2K22, 2K19, No Mercy, King of Colosseum 2, Fire Pro, Def Jam, Tekken, Overgrowth, Gang Beasts, Human Fall Flat, Toribash, Red Faction, Wrestling Empire) | 145.5 GB | 221,359 | No. Listed below, one line per folder |
| Marq's character and arena models | 3.2 GB | 4,177 | Yes, per character (see Characters) |
| Design docs, specs, canon, books, evidence shots | 2.7 GB | 9,948 | Yes as design input (text), not uploaded as files |
| Third-party libraries (Mixamo-style mocap, box3d, plugin zips) | 1.9 GB | 1,028 | Only under their own license |
| BANNON move and animation data | 0.5 GB | 3,012 | His own parts yes (list below); the rest is extracted |
| BANNON code (engine HTML, TypeScript, tools, C++) | 0.3 GB | 5,557 | As systems to rebuild in Spawn's engine |
| Other (configs, logs, misc) | 1.5 GB | 4,526 | Not needed |

## 1. Animations (Marq's first priority)

His own, fits:
- `assets/moves/authored_clips.json` (55 KB): hand-keyed multi-hit clips made from his own video reference (e.g. BANNON_STRONG_STRIKE_COMBO). Pose keys per joint, ready to rebuild as Spawn animations.
- `assets/moves/bannon_move_library.json` (47 KB): his move catalog by position and style, his own move names, each mapped to a grapple position or dive type. This is the backbone of a 2K-style moveset.
- `assets/moves/moveset_schema.json` (148 KB): 25 categories, 439 slots. The 2K-shaped moveset structure.
- `assets/moves/motion_profile.json` (301 KB): his tool's measurements of each clip (arm extend, lift, travel, spin, verdict). Useful as a spec for what each move must look like.
- `assets/moves/move_clip_map.json`, `combat_clip_map.json`, `move_variants.json`, `move_name_index.json`, `moveset_priority.json`: maps of which move uses which motion. Useful as the wiring plan; the clips they point to are mostly extracted (below).
- The procedural animation in `BANNON_v150.src.html` (8.5 MB): stance, footwork, foot IK, sell overlays, forklift spine bend, falls. These are code, so Spawn can rebuild them.

Not his to bring in (taken from the games' own files):
- `assets/moves/2k26/` (25.0 GB): 2K26 animation tables, clip maps and retargeted 2K26 clips.
- `assets/moves/clips/` clip prefixes AKI_ (No Mercy), T3/T7/T5DW (Tekken), K26 (2K26), WG; `assets/moves/aki-n64-five`, `nm`, `def-jam`, `koc2-*`, `mdickie_*`, `2k19`, `ik/2k`.
- `assets/retargeted-2k26rig/`, `assets/mdickie_extracted/`.

Third-party library:
- `assets/mocap/` (1.7 GB, 179 FBX): Mixamo-style clips (idles, boxing, turns, falls). Usable in a game under Mixamo's terms; a few are named after real wrestlers' signature moves, which stay out.

## 2. Retargeting, bone mapping, skeletons

His own, fits (as method and data):
- `animation_bridge/` (39 files): his retarget bridge code.
- `bannon_blender_rig.py`, `tools/` (2,475 files): rigging and conversion tools.
- `docs/AKI-RETARGET-PLAN.md`, `docs/ANIM_SEAM_RETARGET_PAIRED.md`, `docs/EUPHORIA.md`, `docs/idle-rig-fix/`: how his skeletons map and why.
- Spawn note: Spawn takes a rigged .glb and plays its clips; it has no retargeting step of its own. So the plan is to rig each BANNON character to one shared skeleton before upload (what Savi did with the six already) and author moves on that skeleton.

## 3. Inputs and buttons

His own, fits:
- `docs/CONTROLS_SPEC.md` (44 KB): his full touch and pad layout.
- `InputMatrix.ts`, the strike map and crane stick in `BANNON_v150.src.html`.
- Already in Top Rope: touch-first controls (rounds 2, 3), crane stick (round 6). Still missing: directional strike map (5 per button), Zone/Mod chords from CONTROLS_SPEC, Shot Caller input.

## 4. Systems

All are his code or specs, and all fit as rebuilds. Ranked list is at the top of this file (items 1 to 15). Extra systems found in the big repo that the bannon-game audit did not list:
- `docs/BANNON_DIVING_FINISHERS_SPEC.md`: dive and top-rope finisher rules.
- `docs/CUSTOM-MECHANICS.md`: his custom mechanics list.
- `docs/ANNOUNCE_DESK.md`: commentary and announce table.
- `MatchDirector.ts`, `CombatAI.ts`, `FighterEvolution.ts`, `KinematicCore.ts`, `PhysicsCollider.ts`: match flow, CPU, fighter growth, kinematics.
- `docs/BANNON_SHOWS.md`, `docs/BANNON_BOOK_SHOWS.md`: shows and weekly cards.
- `docs/DYNASTY_LABYRINTH_SPEC.md`, `docs/GODWITHIN-ISLAND-CONTENT.md`: story modes.
- `docs/CAW-INFINITE-SLOTS-LAYERS.md`, `docs/CUSTOMIZER.md`, `bannon-caw-infinite/`, `bannon-cas-swap/`: create-a-wrestler.

## 5. The 2K-labeled files

Two different kinds sit under 2K names:
- **Notes and specs Marq's team wrote about how 2K plays** (`docs/2K26-*.md`, `2K26_STOCK_COVERAGE.md`, `docs/2K26_CREATE_MOVESET_PULL.md` and similar). These are his writing. They fit as design input for "plays like 2K at its base".
- **The games' own data files** (Bink videos .bk2, 2K model and texture containers .mcd/.dds/.mdl/.tex, 2K19 .pac, game .dll/.exe). These are the games' files, not made by hand, so they are listed below and are not going into Spawn. Putting them in would also risk the Spawn account under Spawn's rules.

Folders of game data (not uploaded):
- `assets/reference/wwe2k26` 38.6 GB
- `assets/moves/2k26` 25.0 GB
- `alt-sources/overgrowth` 8.2 GB
- `alt-sources/wwe2k22` 5.7 GB
- `alt-sources/firepro` 5.1 GB
- `alt-sources/wwe2k19` 2.7 GB
- `alt-sources/human-fall-flat` 2.3 GB
- `alt-sources/gang-beasts` 1.3 GB
- `alt-sources/trauma` 1.2 GB
- `alt-sources/wrestling-empire` 0.4 GB
- `alt-sources/toribash` 0.4 GB
- `alt-sources/red-faction-guerrilla` 0.2 GB
- `docs/lane-records/joemashups-pull` 11.1 GB
- `docs/lane-records/bannon-full-2k26-pull` 6.8 GB
- `docs/lane-records/bf01-bf03-remainder` 3.5 GB
- `docs/lane-records/2k26-preextracted-hunt` 3.0 GB
- `docs/lane-records/bannon-dlc-personas` 2.4 GB
- `docs/lane-records/bannon-hunt-72` 2.0 GB
- `docs/lane-records/bannon-nxt-hunt` 1.1 GB
- `lanes/mod-content-hunt` 6.1 GB
- `arcade/moveset` 5.5 GB (King of Colosseum 2 conversions)
- `assets/models/2k26` 2.5 GB, `2k19` 1.2 GB, `2k20`, `2k24`, `2k25`, `koc2`
- `assets/2k19-packs` 1.2 GB
- `2k26-raw` 0.7 GB
- `assets/audio/2k26`, `assets/data/wwe2k26-sdb`, `assets/reference/{wwe2k19, wwe2k, other-games, defjam-vendetta-recomp, vpw2, wmxix-triple-h}`
- `moveset-creator/koc2-renders`, `moveset-creator/vpw2-renders`, `docs/mdickie/`

## 6. Characters

Already in Top Rope: Bannon, Brutus, Titan, Viper, Cain Elias, Kiko Tanaka.

His named roster still to bring (from ROSTER.md): Golem, Zephyr, Kage, Mortus, Ronin, Atlas Vance, Stick-Up (`cyborg_stick_up`), Jager, Master Sensei, Pablo, Tarzanian Devil, Wreck Patterson, Vain Abel, Buffalo Bill, Edwin J. Kennedy. Earlier these were held back because their model files were built on third-party parts; they get rebuilt on the shared skeleton instead.

Other character folders in `assets/characters` (awa_pop, bruno, cody_callahan, cornerstone, doc_frank, drago, kevin, king_tyrant, kinpo, kray_z, kronos, michiko, pantera, purple_rain, ronye, scimitar, silvertongue, skull, star, theory, trap_shinobi, yukihyo, zui) need Marq to say which are his originals. Three folders carry real wrestlers' names (johnny_mundo, keiji_muto, tiger_mask) and stay out.

Tripo models: `models/Models tripo3d` (36 GLB, 0.47 GB). His; fit after rigging.

## 7. Arena, ring, crowd, audio

- `assets/models/env` (0.2 GB), `assets/ring`, `assets/stages`: his arena pieces; fit, but Top Rope's arena look is to stay, so only parts like steel steps, tables and barricades are worth bringing.
- `assets/models/crowd` (0.2 GB): crowd models. Top Rope keeps its own crowd.
- `assets/audio` (except `2k26`), `voices/`: his crowd and voice audio; fit.

## Order to build it in

1. Rounds 7 and 8: items 5 to 8 and 9 to 12 from the ranked list (moves by position, apex positions, move paths, directional strikes; selling, pins, reach, styles), driven by `bannon_move_library.json` and `moveset_schema.json`.
2. Hand-keyed clips from `authored_clips.json` rebuilt as Spawn animations.
3. Roster: the 15 named characters rebuilt on the shared skeleton.
4. Items 13 to 15 (Shot Caller, paybacks, ropes, furniture, stipulations), then shows and announce desk.
