# Ropes, violence and sim-feel gap list: 2K26, Ultra Violence Pro Wrestling, Neckbreaker

Dec 14, 2026. Marq, top-rope channel, 18:36:57Z (verbatim): "Yeah, we need the 2K26 rope physics, and then we need to build it up to Ultra Violence Pro Wrestling and Steve Masson Neckbreaker Visceral Pro Wrestling levels. Do research on those of everything we're missing from all of them, and everything we're missing from BANNON, and get it all into the game, into Top Rope Architect, and into BANNON, getting it all working 100%."

This is the research half of that ask. The Spawn build lane (see `LANES.md`) builds from it; it is not sent to Savi from here.

## The three sources

- **WWE 2K26** (Visual Concepts / 2K, out March 13, 2026). Facts from 2K's own gameplay page, the full control list, Operation Sports' detail roundup and Wikipedia. 2K publishes very little on rope physics itself; the rope numbers here are BANNON's own measurements of the 2K26 ring kit (`BANNON_ROPES_2K`, `docs/2K26-RING.md` in mhvnsnt/Bannon).
- **Ultra Violence Pro Wrestling (UVPW)**, by Gackdaw, a deathmatch wrestling game. Marq's name for it matches this game, not "Ultra Pro Wrestling" (Hyperfocus Games, a No Mercy-style game with no deathmatch focus). Facts from Fightful and DailyDDT coverage plus BANNON's own deep research in mhvnsnt/Bannon `docs/northstars/UVPW_DESIGN.md` (dev interviews, tweets, transcripts, each dated). That research records the game as cancelled by its developer on May 8, 2026; I could not re-check that date today.
- **Neckbreaker: Visceral Pro Wrestling**, by Steve Masson (Steam app 3083730, release "to be announced"). Facts from its Steam page plus BANNON's `docs/northstars/NECKBREAKER_DEEP_DIVE.md`.

## How to read the marks

- **Top Rope**: missing or only partly in Top Rope, judged from `DEV_LOG.md`, `GAP_LIST_2K.md` and `SIM_GAP_AUDIT.md` (Savi's own reports).
- **BANNON**: missing from the playable BANNON web build (`BANNON_v150.src.html` on Bannon-game main, fa0ce17), found by searching its code. "Native only" means BANNON has it as a C++ law or Unreal spec in mhvnsnt/Bannon (`native/include/`, `NORTHSTAR_SYSTEM_MAP.md`) but not in the game you can play.
- **Both**: missing from both.
- Source tags: **2K26**, **UVPW**, **NB** (Neckbreaker).

## 1. Ropes

1. 2K rope model: 12 ropes as 17-node chains, sag about 0.056 m, thrown-body bow about 0.2 m, traveling waves that reflect off the turnbuckles, 2K rebound timing. 2K26 (BANNON's measured kit). **Top Rope** (BANNON has it as `BANNON_ROPES_2K`).
2. Ropes react to every body contact, not only struggles: lean bow, whip bow, a thrown body bowing the rope and getting flung back, snap-back in about a second. 2K26. **Top Rope** (only struggle tension so far).
3. Rope tangle as a real position: caught in the ropes, a sell pose, a struggle to escape, a 619 setup. NB. **Top Rope** (asked in round 5, only "evade to shorten tangle" confirmed). BANNON has a rope tangle system.
4. Rope-hung moves: opponent strung up on the ropes, moved along them and thrown down as a finisher setup; hung DDT-style spots. UVPW (manipulate button). **Both** (BANNON has rope lean, no rope-hang state found).
5. Every springboard: running, standing, corner, plus "lean to ropes for springboard" (LB + direction). 2K26. **Top Rope** (apron springboard only).
6. Exit to apron and climb to the middle rope by tap, top rope by hold. 2K26. **Top Rope** (exit to apron still open).
7. Irish whip with all five branches: counter, reverse, pull-back strike, grapple, overcharge; the run stops after a couple of rope hits; whip over the top rope, into a cage or over an edge. UVPW, 2K26. **Top Rope** (whip still open); overcharge over the top rope **BANNON** (not found).
8. Throw over the top rope or off the stage from a carry. 2K26. **Top Rope**.
9. Rope break in pins and submissions that the referee can miss, and that a gassed wrestler struggles to reach. 2K26, NB (overexertion). Referee miss and stamina reach: **Both** (BANNON native only for the stamina part).
10. Per-side ropes in a create-a-ring: front, back, left, right each set to normal, barbed wire, none, light tubes, flaming or exploding, with colors. UVPW. **Top Rope** (normal, none and light-tube asked; barbed, flaming, exploding missing). **BANNON** (native only).
11. Ropes that explode or break mid-match. UVPW. **Both**.
12. Things hung on the ropes and wedged in the corners: light tubes on ropes, flaming bundles, tubes wedged in turnbuckles, boards across barricades. UVPW; corner wedging is also a 2K26 control. **Both**.
13. Ghoul feed: head lock used to drag the opponent along barbed-wire ropes and into hazards. UVPW. **Both**.
14. Turnbuckle pad removal (by you or a tag partner), referee fixing it, and exposed steel hurting more than a padded corner. 2K26, NB. **Top Rope**.
15. Six-sided ring choice with rope and corner physics that follow the hexagon. NB. **Top Rope**; **BANNON** partial (corner climbs still use the four-sided ring).

## 2. Violence, blood and damage

1. Thumbtacks poured on the mat or apron: they scatter, stick in the skin, hurt on every slam, cause limps and winces; the tack bag is also a weapon. 2K26. **Top Rope**; **BANNON** partial (tacks are a surface type, no sticking or limp tie-in found).
2. Stacked tables (drive through two), table pyramids and six-table scaffolds to fall from. 2K26, UVPW. **Both**.
3. Fire: set the opponent alight (flames grow with each bump), ignite a table, flaming elbow. 2K26, UVPW. **Both** (BANNON lists Inferno but marks it not playable).
4. Shopping cart as a weapon (drag into it, whip into it, push it). 2K26. **Both**.
5. Title belt grabbed from a ringside pedestal as a weapon. 2K26. **Both**.
6. Landing on props lying on the floor (chairs, belts, tacks) does more damage and raises the chance of blood. 2K26. **Top Rope**.
7. Light tubes as handheld weapons that shatter, cut and bleed, with a bonus when laid on the opponent first. UVPW, NB. **Top Rope** partial (glass ropes in); **BANNON** partial (light tube is in the weapon list, shatter and cut not found).
8. Impalement: a spiked board's spikes lodge in the back and hurt until pulled out. NB. Top Rope has it (spike removal tested). **BANNON** (native only).
9. Stacking body effects: needles in the head (damage over time, head takes 2 to 3 times damage), glass-shard fists, barefoot (feet hurt on glass), barbed-wire-wrapped limbs. UVPW. **Both**.
10. Damage by surface: a DDT on exposed boards or concrete can bust someone open. UVPW. **Top Rope**; **BANNON** partial (surface damage table exists, busting open by surface not found).
11. Debris that stays all match: glass and table pieces remain, change how later bumps land, and you can drag someone through the glass. UVPW. **Both**.
12. Ring destruction in layers: tear the mat, expose the boards, pull the boards, barbed-wire net underneath. UVPW. **Both**.
13. Blood driven by spots and weapons, with pooling, persistent stains on mat and body, deep gashes, and close camera on wounds. UVPW, NB. **Both** for pooling and wound close-ups (splatter and staining are in both).
14. Ghoul meter and ghoul finishers: a meter filled by weapon spots, three normal plus three ghoul finisher slots, a wrestler-specific signature spot, not a match ender, close body-horror camera. UVPW. **Both**.
15. Turnbuckle contraptions: chain-reaction traps set off from the corner (door, light tubes, glass). UVPW. **Both**.
16. Crowd-thrown weapons when the crowd is hot. UVPW. **Top Rope** (asked in round 5, not confirmed); **BANNON** (native only).
17. Create-a-weapon by gluing parts: light tubes on chairs, barbed wire wraps, fire. UVPW. **Top Rope**; **BANNON** (native builder only).
18. Balcony and 20 ft ladder dives, with fall speed tuned per height. NB, UVPW. **Both** (dive tiers exist in both; no balcony or 20 ft heights found).

## 3. Physics and feel

1. Active ragdoll on every grapple, slam and strike, so no two impacts match. NB. **Top Rope** (Spawn has no ragdoll, so it is imitated); BANNON has it.
2. Lifts that teeter, buckle and collapse when the lifter is tired, not one strength check. NB. **Top Rope** partial (weight check plus Mod to power through).
3. Heavier bumps; bodies fall naturally off ledges and react to uneven objects (steps, announce tables); no invisible walls at ledges. 2K26. **Top Rope**.
4. Fall correction onto the target (a dive or a throw lands on the table you aimed at). UVPW. **Both** (BANNON native only).
5. Stalling grapples (hold a heavy grapple to pick a finish, carry to the outside through a table) and catch counters (catching powerbomb through a table). UVPW. **Both** (BANNON native only).
6. Carries: walk and run with the opponent in powerbomb or fireman's position and drive him through glass or tables. UVPW, 2K26. **Top Rope** (carry types still open; BANNON has the forklift carry).
7. Gold stamina bar that gates reversals and a "winded" cooldown that blocks them, with AI that feels its own fatigue. 2K26. **Both**.
8. Five-segment reversal meter that refills over time and faster when you attack; a late counter in the window is worth more. UVPW. **Top Rope** (asked in round 5, not confirmed); **BANNON** (native only).
9. Time down set by stamina and health. UVPW. **Top Rope** (asked, not confirmed); **BANNON** (native only).
10. Whiffed grapple leaves you open for a beat and turns the crowd. UVPW. **Both**.
11. Crowd energy that rises and falls and changes how well you perform. NB. **Top Rope** partial (crowd energy feeds momentum); **BANNON** partial (native coupling, live link not confirmed).
12. Pre-bell options: play to the crowd, handshake, chain wrestling, trade blows, jump the opponent. 2K26. **Both**.

## 4. Match types, modes and other

1. I Quit, Three Stages of Hell, Inferno and Dumpster matches. 2K26. **Top Rope** (four types so far: normal, no DQ, falls count anywhere, count-out); **BANNON** partial (I Quit and Inferno listed but not playable).
2. Fight on top of the barricades, dive from them, brawl into the stands. 2K26. **Both**.
3. Surprise run-ins during a match. 2K26. **Top Rope**.
4. AI sequences: move chains you set in the moveset that CPU wrestlers try to run. 2K26. **Both**.
5. Shot Caller in UVPW's form: both sides call three spots before the bell, a shared three-slot bar, the spots load into the arena at a points threshold, a bonus for each one hit. UVPW. **Top Rope**; **BANNON** partial (a live in-match spot caller, not the pre-match form).
6. Combo scoring that counts taunts and weapon spots, kept off screen per Marq's no-text rule. UVPW. **Top Rope**.
7. Create-a-deathmatch: a searchable palette to place tables, scaffolds, ropes and weapons before the match, saved as shareable presets. UVPW. **Both**.
8. Tournaments (knockout or round robin, a different stipulation per match) and a tape library of classic deathmatches with spot goals. NB, UVPW. **Top Rope**; **BANNON** partial (tournament tab exists, tapes not found).
9. Booker mode and an endless career from rookie to hall of fame. NB. **Top Rope** partial (shows and weekly cards in); BANNON has booker and career layers.
10. Portals: whip the opponent through a doorway into another area (car park, rooftop, truck). UVPW. **Both**.
11. Import your own FBX or glTF wrestler models. UVPW. **Top Rope**.
12. Camera depth of field and camera shake on big bumps (camera only, no flashes). 2K26. **Top Rope**.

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
