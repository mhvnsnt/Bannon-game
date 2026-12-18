# ULTRAVIOLENCE PRO WRESTLING — Deep Dive

**Corrections (2026-11-19):** the UVPW reverse-engineering pass (see `UVPW_DESIGN.md` in this folder) overturned several claims in this doc. What changed and why: (1) Shot Caller IS a documented UVPW mechanic — UVPW had it first (Apr 2021 Dre41 interview, unnamed; Apr 2022 @UVWPRO, named "Shot Caller"; Jun 2026 "spot caller" thread) — §7 rewritten, takeaway #1 fixed; (2) a stamina system IS documented (blue bar, Sep 2021 reveal; GAS stamina attributes, Jun 2025; stamina/health-driven down states, Dec 2025) — added to §4; (3) tournament modes WERE planned to ship (build-your-own tournaments + historic "tape library", Apr 2021) — new §8; (4) a Steam page DOES exist — private/unpublished, with a Steam Deck-tested build (Gackdaw, Dec 25, 2025; confirmed by the CRITICAL! Ep 114 host, Jun 2026) — added to Platform/scope; (5) status is CANCELLED (Gackdaw, May 8, 2026, "consider cancelled"), not "suspended indefinitely"; (6) "Gorelando (Orland Death Squads)" corrected to Gorlando (Orlando Death Squad) — §6. Everything else in this doc stands as written.

Research date: 2026-10-05. All mechanics summarized in our own words; sources cited.
Outreach status: owner reached out to the creators offering help finishing the game — **no response as of 2026-10-05**. We build BANNON toward this design DNA as our own game in our own universe, regardless.

**Do not confuse with "Ultra Pro Wrestling"** (Sam Vallely / Hyperfocus Games, the WWF No Mercy successor with its own troubled history). Different game, different dev, different project. Everything below is Gackdaw's deathmatch game.

## The developer
- **Gackdaw** ("Adam" per standing doc), solo developer. X: @Gackdaw, @UVWPRO.
- ~14 years in the games industry; was on the development team for the **Arkham games** (Rocksteady's Batman series). His exact role/title is UNVERIFIED from public sources — but the lineage matters: Arkham's freeflow combat (rhythm strikes, counters, chained takedowns, crowd-control flow) is the design literacy behind this game's combat feel.
- Status: **CANCELLED** — Gackdaw, May 8, 2026 ("consider cancelled": quality within a reasonable timespan). Previously recorded here as "unreleased, suspended indefinitely"; the May 2026 cancellation supersedes that. No publisher, and he has said he does not want crowdfunding (Fightful).

## Sources
- Fightful interview via Dre41gaming: https://www.fightful.com/wrestling/ultra-violence-wrestling-game-developer-provides-update-game/
- DailyDDT 2021 preview: https://dailyddt.com/2021/09/24/ultra-violence-video-game-preview/
- Gameplay/dev footage roundup (YouTube): https://www.youtube.com/watch?v=WuTdgznrl1U

## Design thesis: "the logistics of deathmatches"
His own framing, and the single most important idea to steal: rather than spreading systems thin across match types, he poured all complexity into the **one-on-one violent brawl**. No tag teams, handicaps, or fatal four-ways at launch — explicitly so the deathmatch itself gets the depth ("When you add a third person into the mix, gameplay gets complicated to manage. If I start trying to do that, I'll probably never finish."). Lesson for BANNON: environmental-state depth beats roster breadth.

## Mechanics, concretely

### 1. Create-A-Ring (the standout system)
- Per-side rope customization: one side of the ring can be barbed wire, another side can have **no ropes at all**, another side a string of light tubes (Fightful).
- Layered ring destruction: tear up the ring mat → expose the boards underneath → remove the boards → expose barbed-wire netting (Fightful).
- Player-built ring setups with barbed wire, exposed ring floors (DailyDDT).

### 2. Create-A-Weapon
- Player-authored weapons, not just a weapon list (DailyDDT). Details of the authoring UI are UNVERIFIED publicly.

### 3. Light-tube ropes + six table scaffoldings
- Ropes made of light tubes as a ring configuration (DailyDDT).
- "Six table scaffoldings" — stacked-table structures as climbable/fall-through set pieces (DailyDDT). Exact configurations UNVERIFIED.

### 4. Tony Hawk-esque scoring / combo layer
- A scoring system where you **link moves and taunts** into scored sequences — the combo/rhythm layer, Arkham-lineage (DailyDDT).
- A **reversal meter** shown in gameplay footage (DailyDDT) — five segments; each successful reversal uses one slot; slots refill over time and performing moves speeds the refill (SmackTalks gameplay reveal, Sep 2021).
- A **stamina system** is documented: a blue stamina bar that drains when performing moves (SmackTalks gameplay reveal, Sep 2021); Gameplay Ability System (GAS) gameplay attributes for stamina (Gackdaw tweets, Jun 2025); stamina/health-driven down-state duration — a knocked-down opponent "stays down depending on stamina or health" (CRITICAL! Ep 100, Dec 25, 2025).
- Pre-alpha footage confirmed real grapple moves, not just weapon melee (DailyDDT).

### 5. Crowd throws weapons to you
- The audience participates: weapons get thrown into the ring from the crowd (DailyDDT). This is a match-logistics mechanic, not decoration.

### 6. Real deathmatch wrestlers, real bumps
- The promotion **Gorlando (Orlando Death Squad)** assisted with bump and spot animations — i.e., real deathmatch wrestlers providing the motion reference (DailyDDT). Gorlando ("Gore + Orlando") also build real DIY deathmatch contraptions; Gackdaw planned to bring at least 10–15 of their existing spots into the game plus 5–10 brand-new designs (Dre41 interview, Apr 2021) — the source of the "Tom and Jerry" turnbuckle contraptions (see `UVPW_DESIGN.md` §19).
- Roster waves included real deathmatch names: G-Raver, Ruckus, Lou King Sharp, Akira the Death Samurai, John Wayne Murdoch, Reed Bentley. Small roster by design: 8–16, wrestlers from different eras. **American deathmatch style, explicitly not Japanese** (Fightful/DailyDDT).
- IP NOTE: these are real people's names/likenesses — BANNON must not copy them. Take the *system* (real-wrestler motion reference), not the roster.

### 7. SHOT CALLER (signature mechanic)

**CORRECTED 2026-11-19 — Shot Caller IS a documented UVPW mechanic, and UVPW had it first.** The earlier version of this section said no public source described it mechanically. Three sources across five years do (full detail in `UVPW_DESIGN.md` §8):
- **Apr 10, 2021 (Dre41 interview):** unnamed. Before a match, the two players jointly "call out like three spots" — three is "just a magic number". A bar at the top of the screen holds three shared slots. During the match the called spots load in and are placed where pre-defined; when a spot is pulled off, "everybody gets a bonus... almost like a promoter bonus". A missed spot is "just gone".
- **Apr 18, 2022 (@UVWPRO):** named the **Shot Caller** mechanic, to be shown in the vertical slice alongside "the unique high spots and combo systems".
- **Jun 23, 2026 (@UVWPRO, "favourite design bits" thread):** described as the **spot caller**. Premade spots called in a pre-match loadout menu; both fighters build match points into a shared bucket; at a threshold the called spots "dynamically load in and place these spots around the world". Purpose: "replicates calling spots before a match as a joint effort" and "eliminates frustration of building spots with AI".
- **Attribution:** the spot-calling layer is UVPW's documented mechanic, not Bannon's own idea. Bannon's implementation (Lane C, PR #107; W5, PR #117) is Bannon's own original code from the described mechanic — a live in-match variant (one spot at a time, ≤6 steps, 20 s window) rather than UVPW's pre-match 3-spot form. Reconciling the two is a named follow-up (see `UVPW_DESIGN.md` §25.1).
- BANNON has a `MatchDirector.ts`, but it is a *narrative/career* pacing layer (rivalry heat from fight history) — not a live spot-calling system. Nothing overlaps.

## 8. Tournament modes (planned to ship)

- **Build-your-own tournaments** of any length, with each match's deathmatch stipulation set per match (e.g. match 1 barbed-wire ropes, match 2 scaffold, match 3 flaming) — Dre41 interview, Apr 2021.
- **Historic tournaments / "tape library":** working with "a couple of promotions" (nothing set in stone) to build the matches and venues of real past tournaments for replay in-game — "almost like... a tape library... with these events that you can just sit down... boot them up and you can play these tournaments [that] happened before" (Apr 2021). Evolved by Jun 2026 into "Tapes": lightweight story mode — VHS tapes of classic deathmatches with goals to hit the iconic spots.

## Platform/scope
- PC release planned. Pre-alpha footage existed (jobber brawls, a tattoo-needle spot, Ruckus's finishers). 1v1 only at launch.
- **Steam:** a private/unpublished Steam page exists, with a build tested on Steam Deck — Gackdaw, Dec 25, 2025: "we have a Steam page that's just not public and it is playing and it's building and it's on Steam Deck... that's what I've been testing it on." Confirmed by a second source (CRITICAL! Ep 114 host, Jun 2026, asking to play the Steam build). No PUBLIC page or build ever existed. The only path to the build is Gackdaw handing it over; Mars owns that relationship — do not contact Gackdaw directly.

## What BANNON takes from this (design DNA, not assets)
1. Shot Caller — live spot-calling/direction layer (UVPW documented it first, Apr 2021–Jun 2026; no SHIPPING game has anything like it; Bannon's implementation is original code from the described mechanic).
2. Combo/rhythm scoring that includes taunts, not just strikes.
3. Create-A-Ring depth: per-side rope configs + layered ring destruction (mat → boards → wire).
4. Create-A-Weapon authoring on top of the classified weapon library.
5. Deathmatch logistics: crowd-thrown weapons, scaffold/table structures, light-tube ropes.
6. Real-wrestler motion reference for bumps/spots (our own performers, our own canon).
