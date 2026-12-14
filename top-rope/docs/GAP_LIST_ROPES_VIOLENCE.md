# Ropes, violence and sim-feel gap list: 2K26, Ultra Violence Pro Wrestling, Neckbreaker

Dec 14, 2026. Marq, top-rope channel, 18:36:57Z (verbatim): "Yeah, we need the 2K26 rope physics, and then we need to build it up to Ultra Violence Pro Wrestling and Steve Masson Neckbreaker Visceral Pro Wrestling levels. Do research on those of everything we're missing from all of them, and everything we're missing from BANNON, and get it all into the game, into Top Rope Architect, and into BANNON, getting it all working 100%."

This is the research half of that ask. The Spawn build lane (see `LANES.md`) builds from it; it is not sent to Savi from here.

## The three sources

- **WWE 2K26** (Visual Concepts / 2K, out March 13, 2026). Facts from 2K's own gameplay page, the full control list, Operation Sports' detail roundup and Wikipedia. 2K publishes very little on rope physics itself; the rope numbers here are BANNON's own measurements of the 2K26 ring kit (`BANNON_ROPES_2K`, `docs/2K26-RING.md` in mhvnsnt/Bannon).
- **Ultra Violence Pro Wrestling (UVPW)**, by Gackdaw, a deathmatch wrestling game. Marq's name for it matches this game, not "Ultra Pro Wrestling" (Hyperfocus Games, a No Mercy-style game with no deathmatch focus). Facts from Fightful and DailyDDT coverage plus BANNON's own deep research in mhvnsnt/Bannon `docs/northstars/UVPW_DESIGN.md` (dev interviews, tweets, transcripts, each dated). That research records the game as cancelled by its developer on May 8, 2026. Marq, Dec 14 (verbatim): "And even if Ultraviolence Pro Wrestling was canceled, that doesn't really matter. We're still studying it and using stuff from it and making like our own version into this." So UVPW stays a full source.
- **Neckbreaker: Visceral Pro Wrestling**, by Steve Masson (Steam app 3083730, release "to be announced"). Facts from its Steam page plus BANNON's `docs/northstars/NECKBREAKER_DEEP_DIVE.md`.

## How to read the marks

- **Top Rope**: missing or only partly in Top Rope, judged from `DEV_LOG.md`, `GAP_LIST_2K.md` and `SIM_GAP_AUDIT.md` (Savi's own reports).
- **BANNON**: missing from the playable BANNON web build (`BANNON_v150.src.html` on Bannon-game main, fa0ce17), found by searching its code. "Native only" means BANNON has it as a C++ law or Unreal spec in mhvnsnt/Bannon (`native/include/`, `NORTHSTAR_SYSTEM_MAP.md`) but not in the game you can play.
- **Both**: missing from both.
- Source tags: **2K26**, **UVPW**, **NB** (Neckbreaker).

## Where each gap comes from (Dec 14, after Marq's 2K-first call)

Marq, 18:48:59Z (verbatim): "Yeah, you can get all of that stuff straight from the commercial games, and what's not in the commercial and industry standard games, we can get it from wherever else we can. And you got to make sure you're actually like getting all the stuff. All of that stuff sounds like most of it will come straight from WWE 2K. You're bullshitting, bro. And then all the stuff that isn't there you can get from somewhere else."

Every gap below now ends with its source, checked against Marq's own 2K files in mhvnsnt/Bannon: the 2K26 move list (`assets/moves/2k26/animit-move-map.json`, 8,321 named moves), the 2K26 models (`assets/models/2k26/weapons`, `arena`), and the extracted 2K22 game data (`alt-sources/wwe2k22/bf00`: `Havok/`, `MoveData/`, `Props/`, `Arena/`), which is the same engine family. The 2K26 physics files themselves are not extracted yet, so 2K physics settings point at the 2K22 copies.

- **From 2K: 19 gaps.** The move, model or physics file is in the 2K files, or it is a 2K rule copied from the game itself where no file holds it (marked "2K behaviour").
- **From 2K, plus another source: 17 gaps.** 2K supplies the animations or models; one piece (usually the deathmatch extreme) comes from UVPW or Neckbreaker.
- **Another source: 21 gaps.** Not in 2K at all; mostly UVPW (ghoul systems, contraptions, create-a-weapon, Shot Caller) and Neckbreaker (hex ring, impalement, crowd energy, career). For barbed-wire and exploding ropes, Fire Pro Wrestling World is a second commercial source; its install is in `alt-sources/firepro`, not decoded.

Not found in 2K's files by name: I Quit and Three Stages of Hell rule data, a rope-tangle state, barbed-wire ropes, the turnbuckle pad-removal animation, AI sequence slots, run-in data, and any blood file. The 2K22 `.jsfb` and `.hkt` physics files are present but not decoded.

## 1. Ropes

1. 2K rope model: 12 ropes as 17-node chains, sag about 0.056 m, thrown-body bow about 0.2 m, traveling waves that reflect off the turnbuckles, 2K rebound timing. 2K26 (BANNON's measured kit). **Top Rope** (BANNON has it as `BANNON_ROPES_2K`). **From 2K.** In files: BANNON's measured 2K26 ring kit (`assets/models/2k26/arena` rope, turnbuckle, corner post) and 2K's own ring physics files `Havok/StageHavokNS/data/ring.hkt`, `ring_pole.hkt` (2K22 extraction, same engine; the 2K26 physics files are not extracted yet).
2. Ropes react to every body contact, not only struggles: lean bow, whip bow, a thrown body bowing the rope and getting flung back, snap-back in about a second. 2K26. **Top Rope** (only struggle tension so far). **From 2K.** In files: Turnbuckle Lean 1-3, the whip reactions, "Barricade Whip Reaction - Lean" and other lean moves in the 2K26 move list, plus `ring.hkt`.
3. Rope tangle as a real position: caught in the ropes, a sell pose, a struggle to escape, a 619 setup. NB. **Top Rope** (asked in round 5, only "evade to shorten tangle" confirmed). BANNON has a rope tangle system. **From 2K, plus another source.** 2K26 has the poses ("MidRope Draped" reactions, Rope Hung moves, the 619 set). A named tangle state with a struggle to escape is not in 2K's files; that part comes from Neckbreaker.
4. Rope-hung moves: opponent strung up on the ropes, moved along them and thrown down as a finisher setup; hung DDT-style spots. UVPW (manipulate button). **Both** (BANNON has rope lean, no rope-hang state found). **From 2K, plus another source.** 2K26 has the moves: Rope Hung Neckbreaker, Rope Hung Jawbreaker, Rope Hung Lungblower, Rope Hung Double Foot Stomp, Hangman's DDT, Hanging Choke, Hanging Armbreaker. Moving the hung man along the ropes is UVPW.
5. Every springboard: running, standing, corner, plus "lean to ropes for springboard" (LB + direction). 2K26. **Top Rope** (apron springboard only). **From 2K.** In files: 178 springboard moves in the 2K26 list (2K26 Springboard Plancha, Running Springboard Bulldog, Corner Springboard Spear and more).
6. Exit to apron and climb to the middle rope by tap, top rope by hold. 2K26. **Top Rope** (exit to apron still open). **From 2K.** In files: Ring Exit to Apron, Normal, Jumping, Sliding and Rolling Ring Outs, and 55 apron moves in the 2K26 list.
7. Irish whip with all five branches: counter, reverse, pull-back strike, grapple, overcharge; the run stops after a couple of rope hits; whip over the top rope, into a cage or over an edge. UVPW, 2K26. **Top Rope** (whip still open); overcharge over the top rope **BANNON** (not found). **From 2K, plus another source.** 2K has the whip: 92 whip moves in the 2K26 list plus 2K's `whip.anims` and `reversals.anims` banks. The overcharge branch is UVPW.
8. Throw over the top rope or off the stage from a carry. 2K26. **Top Rope**. **From 2K.** In files: "Drag - Throw to ringside over top rope", "Drag to Rope - Inferno Match - Throw over top rope", the "Ledge Ring Height" carries and Throw Into Ring.
9. Rope break in pins and submissions that the referee can miss, and that a gassed wrestler struggles to reach. 2K26, NB (overexertion). Referee miss and stamina reach: **Both** (BANNON native only for the stamina part). **From 2K, plus another source.** 2K26 has the reach animations (11 "Reach - Grab Top Rope" moves). The referee missing a break and a tired wrestler struggling to reach are rules, not in the files; the tired part is Neckbreaker.
10. Per-side ropes in a create-a-ring: front, back, left, right each set to normal, barbed wire, none, light tubes, flaming or exploding, with colors. UVPW. **Top Rope** (normal, none and light-tube asked; barbed, flaming, exploding missing). **BANNON** (native only). **From 2K, plus another source.** 2K's files have rope colour sets (15 colours under `Arena/Commonness/Rope`). Barbed wire, flaming and exploding ropes are UVPW; Fire Pro Wrestling World's deathmatch rings (its install is in `alt-sources/firepro`, not decoded) are a second commercial source.
11. Ropes that explode or break mid-match. UVPW. **Both**. **Another source.** UVPW, with Fire Pro Wrestling World's exploding barbed-wire ring as the commercial reference. 2K's `ring_break.hkt` breaks the ring, not the ropes.
12. Things hung on the ropes and wedged in the corners: light tubes on ropes, flaming bundles, tubes wedged in turnbuckles, boards across barricades. UVPW; corner wedging is also a 2K26 control. **Both**. **From 2K, plus another source.** 2K26 has wedging chairs and ladders in the corner and a light-tube model (`4116 light-tube`). Tubes on the ropes and flaming bundles are UVPW.
13. Ghoul feed: head lock used to drag the opponent along barbed-wire ropes and into hazards. UVPW. **Both**. **Another source.** UVPW. 2K26 has no barbed-wire rope or drag move by name.
14. Turnbuckle pad removal (by you or a tag partner), referee fixing it, and exposed steel hurting more than a padded corner. 2K26, NB. **Top Rope**. **From 2K.** In files: the 2K26 `turnbuckle_cover` model, 10-Count Turnbuckle Smash and Slam Head into Turnbuckle. The pad-removal animation itself was not found by name yet.
15. Six-sided ring choice with rope and corner physics that follow the hexagon. NB. **Top Rope**; **BANNON** partial (corner climbs still use the four-sided ring). **Another source.** Neckbreaker. No six-sided ring in 2K's files.

## 2. Violence, blood and damage

1. Thumbtacks poured on the mat or apron: they scatter, stick in the skin, hurt on every slam, cause limps and winces; the tack bag is also a weapon. 2K26. **Top Rope**; **BANNON** partial (tacks are a surface type, no sticking or limp tie-in found). **From 2K.** In files: 2K26 thumbtack (`9426`) and thumbtack pouch (`9431`) models. How tacks stick and cause limps is 2K behaviour that is not in a decoded file, so it is copied from the game itself.
2. Stacked tables (drive through two), table pyramids and six-table scaffolds to fall from. 2K26, UVPW. **Both**. **From 2K, plus another source.** 2K26 has the stackable table (`4410`) and dynamic table (`4418`) models. Table pyramids and six-table scaffolds are UVPW (2K's files also have a scaffolding prop, `Scaffolding_01a`).
3. Fire: set the opponent alight (flames grow with each bump), ignite a table, flaming elbow. 2K26, UVPW. **Both** (BANNON lists Inferno but marks it not playable). **From 2K, plus another source.** 2K26 has the Inferno moves (Drop into Flames and Hold against flame for all four carries, "Drag to Table on Fire"), a side-flame texture, and torch and fire-stick props. Flames that grow with each bump are UVPW.
4. Shopping cart as a weapon (drag into it, whip into it, push it). 2K26. **Both**. **From 2K.** In files: the 2K26 cart model (`0013-cart`) and 24 cart moves (Throw into Cart, Scoop into Cart, cradle into an empty cart, push over, ledge dump, cart escape).
5. Title belt grabbed from a ringside pedestal as a weapon. 2K26. **Both**. **From 2K.** In files: "Weapon - Championship - Belt DDT" and the belt models (`0317_Belt`, 124 files under `Belts`). A ringside pedestal was not found.
6. Landing on props lying on the floor (chairs, belts, tacks) does more damage and raises the chance of blood. 2K26. **Top Rope**. **From 2K.** In files, not decoded yet: 2K's `MoveData/DamageLevelPresets.jsfb`, `AttackData.jsfb` and `Havok/PhysicsMaterials/HavokPhysicsMaterials.jsfb`.
7. Light tubes as handheld weapons that shatter, cut and bleed, with a bonus when laid on the opponent first. UVPW, NB. **Top Rope** partial (glass ropes in); **BANNON** partial (light tube is in the weapon list, shatter and cut not found). **From 2K, plus another source.** 2K26 has the light-tube and light-stick models. Shattering, cutting and bleeding, and the laid-on bonus, are UVPW and Neckbreaker.
8. Impalement: a spiked board's spikes lodge in the back and hurt until pulled out. NB. Top Rope has it (spike removal tested). **BANNON** (native only). **Another source.** Neckbreaker.
9. Stacking body effects: needles in the head (damage over time, head takes 2 to 3 times damage), glass-shard fists, barefoot (feet hurt on glass), barbed-wire-wrapped limbs. UVPW. **Both**. **Another source.** UVPW. 2K26's barbed-wire bat (`4118`) is the only barbed-wire item in its files.
10. Damage by surface: a DDT on exposed boards or concrete can bust someone open. UVPW. **Top Rope**; **BANNON** partial (surface damage table exists, busting open by surface not found). **From 2K, plus another source.** 2K's surface materials file (`HavokPhysicsMaterials.jsfb`) and damage presets. Busting open by surface is UVPW.
11. Debris that stays all match: glass and table pieces remain, change how later bumps land, and you can drag someone through the glass. UVPW. **Both**. **From 2K, plus another source.** 2K's `MoveData/Havok/PropsData_BreakSettings.jsfb` (how props break) and the breakable door (`4412`). Debris that stays all match and dragging through glass are UVPW.
12. Ring destruction in layers: tear the mat, expose the boards, pull the boards, barbed-wire net underneath. UVPW. **Both**. **From 2K, plus another source.** 2K's ring-break physics file `ring_break.hkt`. Tearing the mat, the boards and the barbed-wire net are UVPW.
13. Blood driven by spots and weapons, with pooling, persistent stains on mat and body, deep gashes, and close camera on wounds. UVPW, NB. **Both** for pooling and wound close-ups (splatter and staining are in both). **Another source.** UVPW and Neckbreaker. No blood file found in the extracted 2K data.
14. Ghoul meter and ghoul finishers: a meter filled by weapon spots, three normal plus three ghoul finisher slots, a wrestler-specific signature spot, not a match ender, close body-horror camera. UVPW. **Both**. **Another source.** UVPW.
15. Turnbuckle contraptions: chain-reaction traps set off from the corner (door, light tubes, glass). UVPW. **Both**. **Another source.** UVPW.
16. Crowd-thrown weapons when the crowd is hot. UVPW. **Top Rope** (asked in round 5, not confirmed); **BANNON** (native only). **Another source.** UVPW.
17. Create-a-weapon by gluing parts: light tubes on chairs, barbed wire wraps, fire. UVPW. **Top Rope**; **BANNON** (native builder only). **Another source.** UVPW.
18. Balcony and 20 ft ladder dives, with fall speed tuned per height. NB, UVPW. **Both** (dive tiers exist in both; no balcony or 20 ft heights found). **From 2K, plus another source.** 2K26 has the 12 ft ladder model, the cage and Cell falls and 489 dive moves. Balcony and 20 ft heights are Neckbreaker and UVPW.

## 3. Physics and feel

1. Active ragdoll on every grapple, slam and strike, so no two impacts match. NB. **Top Rope** (Spawn has no ragdoll, so it is imitated); BANNON has it. **From 2K, plus another source.** 2K's ragdoll files: `Havok/Ragdoll/RagdollGroup.jsfb` and `Havok/CharHavokNS/new_rig_proto.hkt`. Every impact being different is Neckbreaker's design.
2. Lifts that teeter, buckle and collapse when the lifter is tired, not one strength check. NB. **Top Rope** partial (weight check plus Mod to power through). **From 2K, plus another source.** 2K26 has "Move Start - Cradle Lift - Exhausted". Teetering, buckling and collapsing is Neckbreaker.
3. Heavier bumps; bodies fall naturally off ledges and react to uneven objects (steps, announce tables); no invisible walls at ledges. 2K26. **Top Rope**. **From 2K.** In files: 2K's stage collision (`StageHavokData.jsfb`, ring, ramp and announce-table `.hkt` files) and the ledge carry and ledge-dump moves.
4. Fall correction onto the target (a dive or a throw lands on the table you aimed at). UVPW. **Both** (BANNON native only). **Another source.** UVPW.
5. Stalling grapples (hold a heavy grapple to pick a finish, carry to the outside through a table) and catch counters (catching powerbomb through a table). UVPW. **Both** (BANNON native only). **From 2K, plus another source.** 2K26 has 7 stalling moves (2K26 Stalling Suplex, Stalling Superplex) and the Leg Caught set. Holding a grapple to pick the finish is UVPW.
6. Carries: walk and run with the opponent in powerbomb or fireman's position and drive him through glass or tables. UVPW, 2K26. **Top Rope** (carry types still open; BANNON has the forklift carry). **From 2K.** In files: 148 carry moves in the 2K26 list (Fireman's, Cradle, Powerbomb and Shoulder carries, into tables, into the ring, to the Tree of Woe).
7. Gold stamina bar that gates reversals and a "winded" cooldown that blocks them, with AI that feels its own fatigue. 2K26. **Both**. **From 2K.** 2K behaviour. The files have 38 stunned, dazed and groggy animations and the exhausted lift; the stamina numbers are not in a decoded file.
8. Five-segment reversal meter that refills over time and faster when you attack; a late counter in the window is worth more. UVPW. **Top Rope** (asked in round 5, not confirmed); **BANNON** (native only). **Another source.** UVPW. 2K's `reversals.anims` gives the counter animations, not the meter.
9. Time down set by stamina and health. UVPW. **Top Rope** (asked, not confirmed); **BANNON** (native only). **Another source.** UVPW.
10. Whiffed grapple leaves you open for a beat and turns the crowd. UVPW. **Both**. **Another source.** UVPW.
11. Crowd energy that rises and falls and changes how well you perform. NB. **Top Rope** partial (crowd energy feeds momentum); **BANNON** partial (native coupling, live link not confirmed). **Another source.** Neckbreaker. 2K26 has the Crowd Approval taunts (1 to 17) as animations only.
12. Pre-bell options: play to the crowd, handshake, chain wrestling, trade blows, jump the opponent. 2K26. **Both**. **From 2K.** In files: Handshake Cheap Shot, Waist Lock Grab & Lockup, the chain grapple moves and the Crowd Approval taunts.

## 4. Match types, modes and other

1. I Quit, Three Stages of Hell, Inferno and Dumpster matches. 2K26. **Top Rope** (four types so far: normal, no DQ, falls count anywhere, count-out); **BANNON** partial (I Quit and Inferno listed but not playable). **From 2K.** Inferno is in the files (the Inferno moves) and 2K's dumpster model is too (`Dumpster_01`). I Quit and Three Stages of Hell are 2K match rules with no data file found, so they are copied from the game itself.
2. Fight on top of the barricades, dive from them, brawl into the stands. 2K26. **Both**. **From 2K.** In files: the 2K26 barricade models, the barricade dives (450, moonsault, swanton, cannonball and more), Barricade Vault, 2K's barricade collision files, and a crowd-fight arena collision file (`FleetCenter_New_NoCrowdFight`).
3. Surprise run-ins during a match. 2K26. **Top Rope**. **From 2K.** 2K behaviour. No run-in data file found.
4. AI sequences: move chains you set in the moveset that CPU wrestlers try to run. 2K26. **Both**. **From 2K.** 2K behaviour. The 2K26 moveset files (673 wrestlers) have no AI sequence slots, so it is copied from the game itself.
5. Shot Caller in UVPW's form: both sides call three spots before the bell, a shared three-slot bar, the spots load into the arena at a points threshold, a bonus for each one hit. UVPW. **Top Rope**; **BANNON** partial (a live in-match spot caller, not the pre-match form). **Another source.** UVPW.
6. Combo scoring that counts taunts and weapon spots, kept off screen per Marq's no-text rule. UVPW. **Top Rope**. **Another source.** UVPW.
7. Create-a-deathmatch: a searchable palette to place tables, scaffolds, ropes and weapons before the match, saved as shareable presets. UVPW. **Both**. **Another source.** UVPW. 2K's prop list (about 150 objects in `Misc_Objects`) can stock the palette.
8. Tournaments (knockout or round robin, a different stipulation per match) and a tape library of classic deathmatches with spot goals. NB, UVPW. **Top Rope**; **BANNON** partial (tournament tab exists, tapes not found). **Another source.** Neckbreaker and UVPW.
9. Booker mode and an endless career from rookie to hall of fame. NB. **Top Rope** partial (shows and weekly cards in); BANNON has booker and career layers. **Another source.** Neckbreaker.
10. Portals: whip the opponent through a doorway into another area (car park, rooftop, truck). UVPW. **Both**. **From 2K, plus another source.** 2K's backstage area collision (`2k22Backstage.hkt`), Backstage Whip and the ambulance moves. Doorway portals into other areas are UVPW.
11. Import your own FBX or glTF wrestler models. UVPW. **Top Rope**. **Another source.** UVPW.
12. Camera depth of field and camera shake on big bumps (camera only, no flashes). 2K26. **Top Rope**. **From 2K.** In files, not decoded yet: 2K's per-move camera file `MoveData/CAMMoveData.jsfb`.

## Sources

- 2K, WWE 2K26 gameplay page: https://2k.com/games/wwe-2k/wwe-2k26/ringside-report/gameplay/
- WWE 2K26 full controls (The SmackDown Hotel): https://www.thesmackdownhotel.com/news/wwe2k26/wwe-2k26-controls-scheme-full-guide-for-ps5-xbox-series
- Operation Sports, WWE 2K26 little details: https://www.operationsports.com/wwe-2k26-a-look-at-the-little-details/
- Beebom, WWE 2K26 gameplay features: https://beebom.com/wwe-2k26-gameplay/amp/
- Wikipedia, WWE 2K26: https://en.wikipedia.org/wiki/WWE_2K26
- Fightful, Ultra Violence developer update: https://www.fightful.com/wrestling/ultra-violence-wrestling-game-developer-provides-update-game/
- DailyDDT, Ultra Violence preview: https://dailyddt.com/2021/09/24/ultra-violence-video-game-preview/
- Neckbreaker on Steam: https://store.steampowered.com/app/3083730/Neckbreaker_Visceral_Pro_Wrestling/
- BANNON's own research (mhvnsnt/Bannon): `docs/northstars/UVPW_DESIGN.md`, `ULTRAVIOLENCE_DEEP_DIVE.md`, `NECKBREAKER_DEEP_DIVE.md`, `BANNON_GAP_PLAN.md`, `NORTHSTAR_SYSTEM_MAP.md`, `docs/2K26-RING.md`, `docs/handoff/web-upgrade-ropes*.md`.
