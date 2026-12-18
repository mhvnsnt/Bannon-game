# Who sends Savi what (Top Rope on Spawn)

Marq's words (relayed from the top-rope channel, 2026-12-14 ~18:32Z): "I want both of y'all to be like doing work on both of them you know as a team so it can all get done faster"

Two agents work Top Rope and BANNON as one team. Savi takes one round at a time, so two rounds sent at once clash. Rule: **before sending Savi a round, write it here first; read this file before you send.**

## Lanes (claimed 2026-12-14 18:36Z)

| Lane | Owner | What it covers |
| --- | --- | --- |
| Spawn rounds: feeding BANNON's files into Top Rope and wiring them | **Claude (Spawn lane, main-chat task "Figure out Spawn")** | Raw-link manifests in `top-rope/assets/manifests/`, the round text sent to Savi, pictures, DEV_LOG entries. Current: round 32 (owner characters, mocap, songs, mod adapter) running; round 33 (universe base from BANNON, God Within, Overgrowth open code) queued. |
| BANNON side: bringing Top Rope's new systems back into BANNON | **Muse** (proposed; Muse confirm or change this row) | Reading Top Rope code back (needs the owner's Spawn agent key in his own coding session), landing it in BANNON through BANNON's own lanes and WORK_BOARD. |
| Rounds Muse sends Savi | **Muse** | Write the round here first with a time. Claude will not send a round within the same Savi turn; whoever is second waits for Savi to finish the first. |

## Queue (oldest first; next sender takes the top line)

1. Round 32 (Claude): done 18:42Z. Savi claimed Top Rope rigs and CPU finishes; proof in its handoff32.md on Spawn.
2. Round 33 (Claude): sent 18:45Z, done 18:53Z, partial. Ropes, 2K touch controls, missing screens, universe mode with BANNON's universe, show and week layout as the base, 2K universe menus, God Within mode, Overgrowth physics. Manifest: `top-rope/assets/manifests/round33_universe_godwithin_overgrowth.md`.

## Proof both ways

Each round's pictures are saved under the owner's screenshots folder and listed in `top-rope/docs/DEV_LOG.md` with Savi's words. Muse: post your round's results in DEV_LOG the same way.
3. Round 34 (Claude): all weapons, ladders, tables, cages, all physics (`top-rope/assets/manifests/round34_weapons_physics.md`) plus GAP_LIST_ROPES_VIOLENCE.md sections 2 (violence, 18) and 3 (physics and feel, 12).
4. Round 35 (Claude): GAP_LIST_ROPES_VIOLENCE.md section 1 (ropes, the 15 less what round 33 lands) and section 4 (match types and modes, 12). Done 19:09Z: R6, R7, R10, M1 landed.
4b. Round 36 (Claude, sent 19:12Z): the 16 not-yet gaps, touch-input checks on every partial gap, Bannon's feet in the boards and the stretched arm on the corner climb, screens, universe, island, roster, handoff36.md. Correction owed in round 37: the round 36 message gave wrong names for R4 (rope-hung moves), R12 (things hung on ropes), M3 (surprise run-ins) and M5 (Shot Caller); the ids were right.
4c. Round 37 (Claude, sent before 19:25Z): the 11 not-yet gaps with correct names (R12, V15, V17, V18, P4, P5, P6, M5, M8, M10, M11), the name correction for R4/R12/M3/M5, touch checks on every partial, Bannon's feet in the boards, full ragdoll, screens, universe, island, roster, handoff37.md.
4d. Round 38 (Claude, sent ~19:25Z): P6, M10, M11; finish V15, V17, P4, P5, M5, M8; touch checks on every partial; Bannon's boots and the boards, full ragdoll, screens, universe, island, roster, handoff38.md.
4e. Round 39 (Claude, sent ~19:31Z): M11 import onto the shared skeleton keeping its own rig; M10 rooms with their own collision; V15 contraptions and chains; V17 every hit checked; M5 two-player test; M8 brackets and tapes; touch checks on every partial; Bannon's boots while moving, full ragdoll, screens, universe, island, roster, handoff39.md.
4f. Round 40 (Claude, sent ~19:39Z): finish M11 (uploads register into the cast, FBX converts, morphs and own clips survive; own full rig kept); V15 tubes toward the ring in every corner shape; V17 ladder, table, each sound; R5 every springboard; M8 full tape library; touch checks on every partial; Bannon's boots up close, full ragdoll, screens, universe, island, roster, handoff40.md. Round 39 done ~19:37Z: M10 and M5 landed.
4g. Round 41 (Claude, sent ~19:44Z, done ~19:46Z, no new gap closed; R15 edges and M3 run-in checked): finish M11 (permanent cast registration, FBX conversion, own clips and morphs in a full match, own full rig kept); R5 all 178 springboard moves by touch; M8 tape library; touch checks on every partial; Bannon's boots on exposed boards, full ragdoll, screens, universe, island, roster, handoff41.md. Round 40 done ~19:43Z: V15 and V17 landed.
4h. Round 42 (Claude, claimed ~19:46Z, sent ~19:47Z): RIG FIRST, per the top-rope channel's ask relayed 19:46Z. Savi retargets every Top Rope character's animations onto the decoded 2K26 skeleton (top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json, 165 joints, rest pose, clip hash map), each body keeping its own full rig; fixes sliding feet, twisted limbs, wrong heights and two-person alignment; before and after stills. Uses the top-rope channel's per-character fix brief once it lands in the repo. Then the gap work. Done ~19:57Z, partial: atlas hashes match all 165, Bannon and Viper pass the tie-up timing check, Maime wrists still fold, no wrestler passes the full walk, grapple, carry and pin sequence yet. Count unchanged.
4i. Rig lane brief (top-rope channel, updated Dec 15 ~01:10Z, nothing sent to Savi from that channel): `top-rope/docs/rig/RIG_ROUND_BRIEF.md`, all 21 characters in `CHARACTER_RIGS.json` (models in mhvnsnt/Bannon), all 451 role clips in `anim26_20_roles.zip`, the rest of the 2K26 base in `anim26_full_02.zip` through `anim26_full_15.zip` (de-duplicated against every zip in the folder; all 31,520 2K26 clips now in, checked Dec 18). The main chat's Spawn session sends it.
4j. Round 43 (Claude, claimed ~19:58Z, sent ~19:59Z, sends 4i when round 42 finishes, using the newest RIG_ROUND_BRIEF.md on main): before and after stills for Bannon, Brutus, Titan, Viper, Cain and Kiko, plus one grapple lining up. Layer order for every rig round after it (Marq, top-rope channel ~19:57Z): full 2K26 base first, then the BANNON base and what's built on it, then Overgrowth, Wrestling Empire/MDickie and the other named games. Top-rope session and Muse: hold Savi rounds until this reads done. Done ~20:03Z, partial: all six play staged poses on their own skins; Cain and Viper pass the tie-up timing and footing check; none passes the full brief. Savi loaded the earlier 46-clip roles zip plus anim26_01..19 (6,049 clips). Count unchanged: 21 landed, 36 partial.
4k. Round 44 (Claude, claimed ~20:14Z, sent ~20:14Z): rig only, 2K26 base layer. Load the new anim26_20_roles.zip (all 451 role clips) and anim26_21_base.zip and every later batch; Titan's skeleton refit x1.064 and re-bind; foot contact proof while moving; two-person start spots from J_Opponent with hand contact through a carry and a pin; Viper's rear boot; Maime and the rest measured and fixed by the brief's checks. Top-rope session and Muse: hold Savi rounds until this reads done.

4l. Dec 18 rounds (Claude, main-chat Spawn session): fold check ~16:21Z; Kiko coat cloth round 16:33Z, done 16:47Z, partial (coat and thigh shared triangles); roster rig round 16:52Z (7 current-best rigs, elbow corrective morphs, fold check), running.
4m. Next round (Claude, claimed 16:58Z): JOINT LIMITS AND FIGHT MOTION. Every model on the 2K26 skeleton playing the 2K26 clips, with an anatomical joint-limit clamp (override only for force, injury or trauma), and gates for spinning or windmilling arms and floating legs. Sends when 4l finishes. Top-rope session and Muse: hold Savi rounds until this reads done.
   4m update 17:15Z: the rig lane built the anatomy gate and guard for this ask (17:04Z, fb039139); this thread added direction-aware limits and the hand split. 4m is still Claude (Spawn thread) and sends next: load the reblend rigs (hand split + elbow correctives), anatomy_guard.js in playback with the retarget-drift and floating-foot checks, every 2K26 clip on every model, textured stills per batch. Rig lane: please do not send Savi a round until 4m reports. SENT 17:17Z.
   4m REPORTED 17:30Z: 7/7 pass motion gates (drift <=7.85 deg, planted soles <=2.04 cm, no joint past limit without cause); visual fails: Kiko strip and sleeve, Vain Abel right hand on strike, Brutus underarm, Cain vest, Viper hip flecks, BANNON thigh seams. Results in DEV_LOG 17:30Z.
4n. Next round (Claude, Spawn thread, SENT 17:30Z): new Kiko file + cloth pinning, the visual fixes above, 9 more characters onto the same playback/guard/gates (Maime, 5 stand-ins, Jager, Tarzanian Devil, Wreck Patterson), match view text off (PIN count, match rating). Rig lane: please hold Savi rounds until 4n reports. Still to send after 4n: Stick-Up, Master Sensei, Pablo, Buffalo Bill, Edwin Kennedy (all pass the hand gate as is; files in the Bannon repo, paths in RIG_ROUND_BRIEF).
5. Then: whatever Savi reports as left from 33 to 35, until all 57 gaps read done on the Top Rope side.

## The 57 gaps in GAP_LIST_ROPES_VIOLENCE.md

- Top Rope side: sent to Savi by the Spawn lane in rounds 33 to 35 above.
- BANNON side (gaps marked BANNON or Both): built in BANNON's web build through BANNON's own lanes and WORK_BOARD (engine lane / Muse). The Spawn lane does not edit BANNON_v150.src.html.
- Top Rope code back into Bannon-game main: Savi won't push to an outside repo, so the export needs the owner's Spawn agent key used in his own coding session (his step), or a project download from Spawn.

## The 57 gaps, one by one (Top Rope side)

Updated after each Savi round. Sources: 2K26 first (the owner's decoded 2K26 move library and clips, rope kit, physics constants, universe action files), other sources only where 2K26 has nothing. Full per-gap move lists and links: `top-rope/assets/manifests/gap57_sources.json`.

Count now: **21 landed, 36 partial, 0 not yet** (after round 41, no change; after round 40 the same). After round 39: 19 landed, 38 partial, 0 not yet. After round 38: 17 landed, 39 partial, 1 not yet. After round 37: 14 landed, 40 partial, 3 not yet. After round 36: 12 landed, 34 partial, 11 not yet. After round 35: 11 landed, 30 partial, 16 not yet. After round 34: 7 landed, 22 partial, 28 not yet. After round 33: 2 landed, 9 partial, 46 not yet. After round 32 it was 1 landed, 8 partial, 48 not yet.

| # | Gap | Top Rope | Sources |
| --- | --- | --- | --- |
| R1 | 2K rope model (12x17 nodes, sag, bow, reflected waves, rebound) | landed (r34: retest hit 0.173 m bow in a staged whip, 10.80 in, 10.53 out) | 2K26: none named; 2K26-RING.md, rope_2k_truth.log |
| R2 | Ropes react to every body contact | partial (r35) | 2K26: 334 moves; 2K26-RING.md |
| R3 | Rope tangle as a real position | landed (r36, touch struggle out) | 2K26: 3 moves; include (BANNON rope tangle) |
| R4 | Rope-hung moves | partial (r36) | 2K26: 66 moves; UVPW_DESIGN.md |
| R5 | Every springboard | partial (r41, 163 listed moves plus 15 apron picks land by touch against a standing target; they share motion families, not each move's own clip) | 2K26: 163 moves |
| R6 | Apron exit, middle and top rope climb | landed (r35: tap zone steps onto the apron, tap again for the floor; at a corner tap for middle, hold for top; passed on retest) | 2K26: 128 moves |
| R7 | Irish whip with all five branches | landed (r35: all five branches passed staged checks: evade countered, mod + evade reversed, pull-back light 11 hp, pull-back grab clinched, overcharge sent him outside; keyboard inputs, touch check still owed) | 2K26: 118 moves |
| R8 | Throw over the top rope or off the stage from a carry | partial (r35) | 2K26: 27 moves |
| R9 | Rope break the referee can miss; gassed reach | partial (r35) | 2K26: none named; g17-small-tables.md |
| R10 | Per-side ropes in create-a-ring (barbed, tubes, flaming, exploding) | landed (r35: gauntlet put wire, tubes, flame and blast on four different sides) | 2K26: none named; UVPW_DESIGN.md |
| R11 | Ropes that explode or break mid-match | partial (r35) | 2K26: none named; ULTRAVIOLENCE_DEEP_DIVE.md |
| R12 | Things hung on ropes and wedged in corners | landed (r37, touch: hung on ropes and wedged in a corner) | 2K26: 7 moves |
| R13 | Ghoul feed along barbed ropes | partial (r36, barbed drag needs touch proof) | 2K26: 164 moves; UVPW_DESIGN.md |
| R14 | Turnbuckle pad removal, exposed steel | landed (r33: mod + taunt strips the pad, pads loosen from smashes, tested) | 2K26: 14 moves |
| R15 | Six-sided ring | partial (r36) | 2K26: none named; NECKBREAKER_DEEP_DIVE.md |
| V1 | Thumbtacks | partial (r34) | 2K26: 203 moves |
| V2 | Stacked tables, pyramids, scaffolds | partial (r35: unverified change) | 2K26: 63 moves |
| V3 | Fire | partial (r34) | 2K26: 111 moves |
| V4 | Shopping cart weapon | partial (r35: unverified change) | 2K26: 40 moves |
| V5 | Title belt from pedestal as a weapon | partial (r34) | 2K26: 1 moves |
| V6 | Landing on floor props hurts more and draws blood | partial (r34) | 2K26: 35 moves; havok-physics-constants.json |
| V7 | Light tubes that shatter, cut and bleed | partial | 2K26: 1 moves; UVPW_DESIGN.md |
| V8 | Impalement on spiked boards | landed | 2K26: none named; NECKBREAKER_DEEP_DIVE.md |
| V9 | Stacking body effects (needles, glass fists, barefoot, barbed limbs) | partial (r34) | 2K26: none named; UVPW_DESIGN.md |
| V10 | Damage by surface, busted open | partial (r34) | 2K26: none named; UVPW_DESIGN.md |
| V11 | Debris that stays all match | landed (r34: broken tables stay past seven seconds, clear with the bout) | 2K26: none named; UVPW_DESIGN.md |
| V12 | Ring destruction in layers | partial (r36) | 2K26: none named; UVPW_DESIGN.md |
| V13 | Blood pooling, stains, wound close-ups | partial (r34) | 2K26: none named; UVPW_DESIGN.md, NECKBREAKER_DEEP_DIVE.md |
| V14 | Ghoul meter and ghoul finishers | partial (r36) | 2K26: none named; UVPW_DESIGN.md |
| V15 | Turnbuckle contraptions | landed (r40, the full door, tubes and glass chain fired in all ten corners, four square and six hex) | 2K26: none named; UVPW_DESIGN.md |
| V16 | Crowd-thrown weapons | landed (r34: Savi says already present) | 2K26: 46 moves; UVPW_DESIGN.md |
| V17 | Create-a-weapon | landed (r40, 54 chair and 108 ladder and table combinations do damage and match their sound cues; sounds checked by cue, not listened to one by one) | 2K26: none named; UVPW_DESIGN.md |
| V18 | Balcony and 20 ft ladder dives | landed (r37, 20 ft platform launch and balcony landing) | 2K26: 54 moves; NECKBREAKER_DEEP_DIVE.md |
| P1 | Active ragdoll on every impact | partial (r34) | 2K26: none named; BANNON_ACTIVERAGDOLL.js, havok-physics-constants.json |
| P2 | Lifts that teeter and collapse when tired | partial | 2K26: 22 moves; STRUGGLE_LIFT_RESEARCH.md, LIFTPHYS-EVERY-MOVE-PLAN.md |
| P3 | Heavier bumps, natural falls off ledges | partial (r35: unverified change) | 2K26: none named; havok-physics-constants.json, MOVE_EXECUTION_PHYSICS.md |
| P4 | Fall correction onto the target | landed (r38, touch: dive corrected for a one-meter sidestep and landed) | 2K26: none named; UVPW_DESIGN.md |
| P5 | Stalling grapples and catch counters | landed (r38, touch: grab caught an incoming dive, then held the stall) | 2K26: 12 moves |
| P6 | Carries (powerbomb, fireman) through glass or tables | landed (r38, touch: all four powerbomb and fireman carry pairings break the glass or table at zero airtime; glass no longer throws wood) | 2K26: 92 moves |
| P7 | Stamina bar gating reversals, winded cooldown | partial (r34) | 2K26: none named; 2k26-mechanics-data-spec.md |
| P8 | Five-segment reversal meter | partial (r34) | 2K26: 540 moves; UVPW_DESIGN.md |
| P9 | Time down set by stamina and health | landed (r34: time down scales with stamina and health) | 2K26: none named; UVPW_DESIGN.md |
| P10 | Whiffed grapple leaves you open | landed (r34: missed grabs leave you open longer) | 2K26: none named; UVPW_DESIGN.md |
| P11 | Crowd energy changes performance | partial | 2K26: none named; NECKBREAKER_DEEP_DIVE.md |
| P12 | Pre-bell options | partial (r34) | 2K26: 7 moves |
| M1 | I Quit, Three Stages of Hell, Inferno, Dumpster | landed (r35: staged knockdown beside the dumpster awarded the win; I Quit and Inferno have first-pass finish rules; Three Stages still open) | 2K26: 17 moves; bannon-weapons-cages-matchtypes-menus-part-matchtypes.md |
| M2 | Barricade fights and brawls into the stands | partial (r35) | 2K26: 103 moves |
| M3 | Surprise run-ins | partial (r36) | 2K26: none named; Universe (UNI_Action_* ambush files) |
| M4 | AI sequences you set | partial (r35) | 2K26: none named; g16-MoveSetComboLinkers.dump.json, g16-g7-timing-chains.md |
| M5 | Shot Caller in UVPW form | landed (r39, two players saw the same two call slots fill; threshold 30 hype from r38) | 2K26: none named; UVPW_DESIGN.md |
| M6 | Combo scoring, off screen | partial (r35: scoring kept off screen) | 2K26: none named; UVPW_DESIGN.md |
| M7 | Create-a-deathmatch palette and presets | partial (r35) | 2K26: none named; UVPW_DESIGN.md |
| M8 | Tournaments and a tape library | partial (r41, 24 original tape challenges with brackets and rematch setups; historical tape library open) | 2K26: none named; NECKBREAKER_DEEP_DIVE.md |
| M9 | Booker mode and endless career | partial | 2K26: none named; bannon-career-gm-universe-100.md |
| M10 | Portals to other areas | landed (r39, backstage, parking lot and underground have their own collision, walls and floors) | 2K26: none named; UVPW_DESIGN.md |
| M11 | Import your own FBX or glTF models | partial (r41, saved cast list for builder GLB uploads; test rig played its own taunt with its morph; fresh upload, reload and full match unverified; FBX needs separate conversion) | 2K26: none named |
| M12 | Depth of field and camera shake on big bumps | partial (r35) | 2K26: none named; CameraPrefabs |

- 4n REPORTED 17:44Z: all 16 pass motion gates (29,504 poses, drift max 7.85°, sole max 2.30 cm); visual pass 10/16; match HUD names+health only. Next for BANNON (4o): reload Jager/Tarzanian/Wreck (hipfix+elbowfix since 17:33Z), Brutus underarm, Kiko center fold, Maime chest, plus Stick-Up (fixed/STICKUP_rig.glb), Sensei, Pablo, Buffalo Bill, Edwin. Cape Jones Tripo round goes first (coordinator relay 17:38Z), one Savi round at a time.
