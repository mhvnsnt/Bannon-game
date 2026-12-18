# Bannon — WWE 2K26 Create-A-Show / Universe / Island pull-in plan, to 100%

- Repo: `mhvnsnt/Bannon` (private), head `eb352e4` (PR #357, 2026-11-22) for the base docs; newer PRs cited below were open 2026-11-22 (#369 steps PropsSet, #371 commentary desk, #372 lane records)
- Date: 2026-11-22
- Method: GitHub read tools only + public web research. No local clone, no code changes, no downloads.
- Companions: `bannon-creator-freedom.md` (arena/show creator gap table, S1–S10), `bannon-ottr-promotions-arenas.md` (7 books, 17 promotion presets, 28-row build list), `bannon-animations-plan.md` + `bannon-universal-animations-plan.md` (clip inventory, merge path), `bannon-branded-rings-rebrand.md` (17 brands, reskin pipeline), `bannon-2k26-mods-pull-in.md` (mods survey — not present at write time; mods status taken from `bannon-mods/` on disk, see §2.5).
- Status labels: **in game** (live in the playable build the owner plays), **open PR** (on a branch vs `muse/web-upgrade`, not merged — counts as 0% wired by the audit's method), **workdir** (decoded/verified in a lane workdir only), **staged** (registry/brick exists, values inside unextracted files still missing), **missing** (catalogued but not extracted/decoded), **unknown** (not even catalogued), **N/A live-service** (cannot be replicated offline: online play, purchases, locker codes).

## 0. Corrections first — three things in the brief that are not as stated

1. **"Abandoned arcade" was a mishearing — it is the BANNON Arcade, live, not abandoned.** The Bannon Arcade / Universal Console in `arcade/` merged into main 2026-11-19, live at `http://132.145.194.139/`, EmulatorJS 4.2.3, 30 games: 13 playable in-browser, 12 desktop with guides, 5 coming soon. No ROMs/ISOs in the repo (server-side only). It is not a show/universe/island source and it is not abandoned; nothing in this plan treats it as one. (If the owner meant a different, older arcade, no file names one — see `bannon-universal-animations-plan.md`.)
2. **"Already extracted, decoded, already cracked" — the owner's clarification (MEMORY.md, 2026-11-22) changes what "cracked" means, and adds a standing direction on proprietary code.** The owner clarified: "cracked" means the code/files have ALREADY been cracked/decoded/extracted so we don't have to do it from scratch — **NOT** cracked/leaked SDKs. And the owner direction on proprietary code: **this is a mod — copy/use the proprietary code and files, build on top of them for everything. Do not make rules against proprietary code; not using it means not doing it right. Work from the already-extracted/decoded 2K26 files in the repo as the base.** That direction is followed in this plan: every phase works from the extracted base first (Tier 0 bf02, the 408 decoded Island `.jsfb`, the 37 `.arenaprofile` files, the 88 PropsSets, the registries) and builds on top of the 2K26 files themselves — no rule against proprietary code is made anywhere in this plan. What remains factual, and is not a contradiction of the owner: **not every file is in that extracted base yet.** The 12 main `.sdb` string databases are encrypted (whole-file outer layer — the Island `.jsfb` lane, 2026-11-21: `ENG_Orion.sdb` "is encrypted … Not cracked by this lane"). 7 of 14 CAKs (51, 56, 57, 60, 61, 80, 100 — 95.94 GB stored, 87.6% of all CAK stored bytes) are not even catalogued; their contents are unknown. The Oracle VM was at 100% disk (3.6 MB free) on 2026-11-20, so no big extraction could run that day. Those are the remaining extraction jobs in §5.2–5.3 — they are the parts of the base that are *not yet* extracted, not a claim that the extracted base does not exist. **No leaked/cracked SDKs are sought anywhere in this plan** (per the owner's own clarification) — extraction is from the owner's own 2K26 files / public mods only.
3. **Steps DO have a measured 2K26 default now — PR #369 (2026-11-22) supersedes the earlier "no default in the repo" finding.** The full-pull lane decoded all 88 arena PropsSets (`assets/reference/wwe2k26/arenas/wwe2k26-arena-propsets.json`, already in the repo). Prop 32 is the stairs (`0032_silver_stair_low.mcd`). Census: **28 of 88 sets place TWO stairs** at (+304.4, 0, −304.4) @ −45° AND (+304.4, 0, +304.4) @ 225° (propset coords, cm + yaw), including stock arenas 301/502/791, RAW_2019, most CAA + Gameplay sets; 21 place one stair at +304.4/+304.4, 9 place one at +304.4/−304.4, 3 diagonal variants; 61 of 88 place stairs at all, always on corner slots at |x| = |z| = 304.4 cm. Mapped to Bannon ring space (frame map `pos_ring = (x, −y, −z)/100`, `yaw_ring = −yaw_propset`): front-right (+3.044, 0, +3.044) yaw 45°, back-right (+3.044, 0, −3.044) yaw 135°. This is the measured 2K26 placement the steps plan was waiting for — it matches the owner's confirmed default (two staircases, stage side, one per corner) in count, and the corner/yaw mapping is now a file fact, not a guess. The steps plan's interim UE-builder default should be re-based onto this PropsSet measurement before any further steps work.

4. **Closed-source / unbuyable — owner direction (MEMORY.md, 2026-11-22): get ALL of it 100% wired up, including stuff marked closed / closed-source / unbuyable — go get it anyway possible, find the closest thing to it that's out there. Owner does not care if it's closed source.** Recorded and applied in this plan: where a 2K26 system cannot be pulled directly (live-service servers, encrypted Sdb, unbuyable middleware), the plan builds the **closest equivalent that exists** — community tooling on the owner's own files (Aurora/PortIT/BakeIT/AnimIT), cracking the outer layer of the owner's own extracted `.sdb` files, or a Bannon-original rebuild on the 2K26 table/structure (MyFACTION → BANNON_CARDS, online play → local equivalents). That is the plan's §5.2 and §5.4 approach, now recorded as the owner's standing direction rather than a plan assumption. It does **not** change the task's own rule or the owner's "cracked" clarification: no leaked SDKs and no pirated game copies are sought — extraction stays on the owner's own 2K26 files and public mods.

## 1. The percent — verified, not repeated

The owner said we were at 5% earlier in the morning and should be at 10–15% now. There are three different percents in the repo's own audit docs, with three different denominators. Conflating them is how the numbers drift. Here they are, each with its method:

### 1.1 The three measures (all dated 2026-11-20, v1.06)

| Measure | Number | What it counts | Source |
|---|---|---|---|
| Whole-game bytes, extracted | **≤1.8%** | 7,100 files / 2.90 GB out of the CAKs, of ≥157.53 GB expanded (floor); realistic total 320–415 GB → ~0.7–0.9% | `docs/2K26-COVERAGE.md` |
| Whole-game bytes, decoded + verified | **≤0.2%** | ~0.36 GB of usable Bannon-side outputs | `docs/2K26-COVERAGE.md` |
| Whole-game bytes, mapped (catalogued) | **38.5%** (upper bound) | 52,119 files / 60.71 GB known of ≥157.53 GB; 61% of bytes unmapped, so this can only go down | `docs/2K26-COVERAGE.md` |
| Whole-game, merged into `muse/web-upgrade` | **0%** | Zero PRs merged vs `muse/web-upgrade`; 5 spot-checked 2K26 paths 404 on branch head | `docs/2K26-COVERAGE.md` §4 |
| Content-surface score, overall (45 games) | **~8%** | Mean of 45 per-game scores (381/45 = 8.5%); "wired 100%" = working in the playable web engine | `docs/coverage/COVERAGE_AUDIT.md` |
| Content-surface score, WWE 2K26 alone | **~10%** | "Style/parity only (controls/HUD/entrance order from merged #96/#102/#106). Zero 2K26 data live." | `docs/coverage/COVERAGE_AUDIT.md` |
| Strict floor, source files literally loaded by the engine | **~0.3%** | 522 source-game files out of ~195,000 in hand | `docs/coverage/COVERAGE_AUDIT.md` |

### 1.2 The show / Universe / Island scope, scored by system (this plan's own count)

Denominator: the 28 systems inventoried in `docs/2K26-EVERYTHING-SWEEP.md` §3.5 (Modes) plus Create-A-Show (`docs/2K26_SHOWS.md`) and the Island inventory (`assets/data/godwithin/island-files.txt`, 896 paths). Score per system: **0** = missing / no source; **1** = structure inventoried + registry/brick exists, values inside unextracted files still missing; **2** = values decoded + wired + playable. "Structure" here means Bannon knows the system's shape (file list, table names, UI paths, counts) and has a registry or editor shell for it — not that its content is in hand.

| # | System | Score | Evidence |
|---|---|---|---|
| 1 | Create-A-Show (9 sections) | 1 | Editor mirrors all 9 sections one-for-one; no real 2K26 show data file in hand; `.showprofile` is Bannon-defined (19 fields), no 2K format exists |
| 2 | Universe (167 story actions) | 1 | 167 UNI_Action actions inventoried + registry + brick drives `BANNON_UNIVERSE.rivalry`; UniverseData.jsfb (238 KB, bf02) MISSING; subtitles MISSING |
| 3 | Universe Wizard | 0 | None in Bannon; Universe module has venues capacity/gate only |
| 4 | WWE Draft | 0 | None in Bannon |
| 5 | Watch Show mode | 0 | None in Bannon |
| 6 | Promos (11 files) | 1 | Structure wired; Subtitle_Promo.jsfb 329 KB MISSING (biggest subtitle file) |
| 7 | MyGM (30 tables) | 1 | 30 tables inventoried + registry; values inside unextracted `.jsfb` MISSING; stars/DCGs MISSING (bf02) |
| 8 | MyRISE (2,451 files) | 1 | Structure wired, maps onto BANNON_CAREER + BANNON_STORY; chapter contents inside unextracted `.jsfb` MISSING; subtitles MISSING |
| 9 | Showcase: Punked (89 files) | 1 | Structure wired; ShowcaseMaster/Config values MISSING; subtitles MISSING |
| 10 | MyFACTION (757 UI paths) | 1 | Structure wired; Bannon equivalent is BANNON_CARDS (offline only); card values in unextracted MyF files MISSING |
| 11 | Tournament (16 files) | 1 | Structure wired; flow/values MISSING |
| 12 | The Island / Orion (808 files) | 1 | Structure inventoried (127 worlds, 21 quests, 396 Features/Orion, 178 UI); fold-in v1 wired into God Within (30 zones, 16 quests); quest Story_*.jsfb NO SOURCE; subtitles/Sdb BLOCKED (encrypted); ranks/towers/events/badges NO SOURCE |
| 13 | Performance Center (13 drills) | 1 | List wired; drill contents MISSING |
| 14 | GhostWriter story system (22 files) | 0 | MISSING entirely — high value for God Within story work |
| 15 | Cutscene engine (12,728 files) | 1 | Refs wired; assembly contents MISSING |
| 16 | Highlight Reel (189 files) | 1 | Refs wired; contents MISSING |
| 17 | Jukebox / music | 1 | Engine has BANNON_JUKEBOX; 2K26 track list MISSING (MusicList.jsfb 64 KB) |
| 18 | Championships + MITB (99 belts) | 1 | Registry wired (99 belts, 12 logo groups); belt display names MISSING (Sdb); belt art/geometry MISSING (2.3 GB in bf01/02/03) |
| 19 | Match types (33) + rules | 1 | 33 types, 15 win conditions, 16 rule settings wired; per-type rule VALUES MISSING (MatchCreatorTables.jsfb 73 KB, bf02 — Tier 0) |
| 20 | Stables / tag teams | 0 | TeamsTable.jsfb 14 KB MISSING (bf02 — Tier 0); StableAnnounceStrings MISSING |
| 21 | MyStats | 0 | MyStats_Database.db 139 KB MISSING |
| 22 | Director (camera) | 0 | director2_wwe.iff 1.78 MB MISSING |
| 23 | Post effects / palettes | 0 | MISSING (bf01) |
| 24 | Hide/culling | 0 | HideCtrlData 6.8 MB MISSING |
| 25 | Tutorials / FTUE | 0 | TutorialModes.jsfb + FTUE subtitles MISSING |
| 26 | Community Creations (27 files) | 0 | Category data reusable; upload/download is live-service, not replicable offline |
| 27 | Online (94 files) | 0 | Live-service; rule/lobby config tables reusable offline, not yet pulled |
| 28 | String DBs (Sdb, 12 + 6 Orion) | 0 | 12 extracted, 0 decoded — encrypted; unlocks move names, belt names, UI strings, entrance motion names |

**Totals: 12 systems at 1, 0 systems at 2, 16 systems at 0. Structure score: 12/28 ≈ 43%. Values-decoded score: 0/28 at full marks. Merged into the playable game: 0% — every 2K26 show/universe/island brick sits on an open PR vs `muse/web-upgrade`, none merged.**

### 1.3 So where are we, really?

- **"5% earlier this morning"** matches the **raw push 5–7% by bytes** in the audit table, and the 2K19 ~5% content-surface score. It was a bytes/in-hand figure, not a wired figure.
- **"10–15% now"** is defensible **only as a content-surface score**: 2K26 alone scores ~10% by that method (style/parity, zero data live), and the show/universe/island structure score here is ~43% of systems with a registry — but that structure score is not the same unit as the audit's 10%, and neither is "wired".
- **The honest headline for this scope: ~10% by content-surface measure, ~0% merged into the game the owner plays, ~0% of systems fully values-decoded.** The gap to 100% is, in order: (a) merging what already exists (~40 open PRs across the program — the audit's single biggest finding: "Merging what already exists is worth more than any new extraction"); (b) the Tier 0 bf02 decodes (~1.1 MB, already extracted); (c) Sdb decryption; (d) disk relief + the 7 unknown CAKs; (e) the genuinely missing systems (Wizard, Draft, Watch Show, GhostWriter).
- Do not quote "10–15%" without the measure attached. The plan's Phase 0 re-baselines the percent with the same method after each phase, so the number moves honestly.

## 2. What WWE 2K26 Create-A-Show / Universe / Island actually is — the full inventory

### 2.1 Create-A-Show — there is no standalone creator; shows are made inside Universe

State this plainly because the "100%" claim depends on it: in 2K26, custom shows are made **inside Universe mode**, not in the Creation Suite. The structure (TheGamer's *Complete Guide to Universe Mode in WWE 2K26*, search-verified 2026-11-20, as recorded in `docs/2K26_SHOWS.md`) is 9 sections:

| Section | What it holds in 2K26 |
|---|---|
| Show Details | Show name, arena, theme song, graphics, slogan, colours, graphics theme, day of week |
| General Manager | The person who represents the show in the draft |
| Participants | The superstars who compete on the show |
| Number of Matches | Matches per show |
| Match Table | Match types auto-generated + how often |
| Edit Championships and MITB | Championships the roster competes for, incl. MITB briefcases |
| Edit Divisions | Each championship has its own division; which superstar fits where |
| Edit Power Rankings | How everyone is ranked; those near the top get an attribute boost |
| Day | Day of the week the show takes place |

Show data files in 2K26: `CreateShow/` **42 files** + `ShowPresentation.jsfb` (sweep §3.1). **No `.showprofile` file format exists** in the game or the mod community — 2K keeps custom shows in save data, not portable profile files like `.arenaprofile`. Bannon's `.showprofile` (19 fields, `ShowProfileStart`, `docs/2K26_SHOWS.md`) is Bannon-defined, modelled on `.arenaprofile`. The only real files checked: `UI/Screens/CreateShow/CreateShow_Screens.jsfb` and `UI/Projects/CreateAShow/create_show_select_theme.jsfb` — **catalogued, not extracted** (only `CAS_Screens.jsfb` was ever pulled). The `CreateShow/` + `GMMode/` + `Arena/` directories under `bakedfile02` are **empty**: catalogued paths only, nothing extracted (VM disk). The JCW Lunacy mod pack's "ShowAssets" are an arena profile + propmaps + a `.cak` + an intro `.wem` — no show file.

### 2.2 Universe mode (2K26) — the sandbox, and what is new in 2K26

Universe is the sandbox where the player controls weekly shows and PLEs, rivalries, and outcomes. 2K26's new additions (2K Ringside Report, Feb 17 2026, narrated by Bayley; Steam page; Insider Gaming):

- **WWE Draft (new)** — trade Superstars between show rosters over an entire week; create, edit, or remove drafts; max 8 drafted per playthrough (per creator-freedom file); draft rules/timeslot customisable or removable.
- **Universe Wizard (new)** — choose which weekly shows and PLEs will be featured, assign Superstars for each show, as well as their champions, then decide which month the calendar starts on.
- **Watch Show mode (new)** — watch an entire show as a pure sim experience.
- **Improved MITB cash-ins**; **additional promo types** — Self-Promos (turn hero/heel, switch division, set challenges, leave a show); Call-Out/Interrupt (challenger picks match type or title, champion picks a show for title matches).
- **Per show: up to 8 championships** (men's/women's, tag, intergender-supported) and **2 MITB briefcases**.
- Matchmaking sliders (card sorting, scoring, title-match/rivalry/match-type bonuses); blank-canvas option (remove all default rivalries).
- Underlying data: **558 Universe files; 167 distinct UNI_Action story actions** (Disrespect, Ambush, Attack, Brawl, Reversal, …); 4 screens + draft/show-presentation/edit-superstar. `Universe/DataTables/UniverseData.jsfb` (238,456 B, **bf02** — Tier 0). Subtitles: `Subtitle_Universe.jsfb` 118 KB (bf01, missing).

### 2.3 MyGM (2K26)

Brand-management simulation. 2K26: **50-week default season, 10 new match rules, 8 new match types, 11 new PLEs, intergender matches, 5/6/8-way + multi-man tags, Power Cards for PvP (toggleable), 3 new playable GMs, custom championships online, roster ~20–35 per brand.** Data: **44 files, 30 distinct tables** — Brands, Booking, Dramas (358 KB), PowerCards (70 KB), Perks + SuperstarPerkLibrary, ShakeUps, Scouting, Trades, HallOfFame, Logistics, Managers, CommissionerGoalData, DCGs, stars.jsfb (59 KB), AI/AIModelData, BeltsData, Params, RootTable. Dramas table also at `GhostWriter/MyGM/Dramas/MyGMDramasTable.jsfb` (358,372 B). Stars/DCGs are bf02 (Tier 0).

### 2.4 MyRISE (2K26)

Career story mode. 2K26: **2 new division-based storylines** where heel/babyface decisions impact the MyPLAYER "like never before" as part of their comeback story; keep playing after the main stories, more unlockables/achievements. Data: **2,451 CurrentYear files** + CareerChapters + CareerPivotalChoiceOverride (M/F) + Prototype 26 + PreviousYear 24 + CareerHUB/InGame screens. Subtitles: `Subtitle_Career.jsfb` 19 KB (bf01, missing). Chapter contents live inside unextracted `.jsfb` files.

### 2.5 Showcase: Punked (2K26)

CM Punk's personal journey — relive iconic matches, Fantasy Warfare vs WWE Legends, plus a custom **Showcase Gauntlet** mode. Data: **89 files (56 distinct)**: PNK000/PNK010/PNK020… + ShowcaseMaster + ShowcaseModeConfig. Subtitles: `Subtitle_Showcase.jsfb` 17 KB (bf01, missing). Master/Config values missing.

### 2.6 MyFACTION, Tournament, Performance Center, Promos

- **MyFACTION**: **757 UI paths** + MyFMode (9 files) + BattlePass (6 files) — live-service card mode; Quick Swap (fast-paced team mode, new in 2K26). Bannon equivalent is BANNON_CARDS (offline collection only — no server replicable); card values live in unextracted MyF files.
- **Tournament**: 16 files + TournamentFlow_Screens + TournamentMatchOptions/Values.
- **Performance Center**: **13 drills** (26 files): OUNCE_SJC_Tutorial, PC_BigSlams, PC_Final, PC_FreePlay, PC_Grabs, PC_HighFlying, PC_IQuit, PC_Running, PC_SpecialTechs, PC_Strikes, PC_TechWrestling, PC_ThirdPerson, PC_Weapons + Master + DrillsList. Tutorial content for BANNON_WARM/training; drill contents missing.
- **Promos**: 11 files — Self, Callout, SelfPromoInterrupt, IssueOpenChallenge, AcceptOpenChallenge, PostMatchInterview, PostMatchInterviewInterrupt + Talk screens (`Features/MyCAREER/Promo/`). Subtitles 329 KB missing.

### 2.7 The Island / Orion (2K26)

2K's WWE-themed online multiplayer world (introduced in 2K25, returns expanded in 2K26; on PC/Steam it requires internet + a linked 2K Account; Denuvo DRM). In 2K26:

- **Three factions, choose one, battle for control**: Order of Tradition (led by Cody Rhodes), Order of Shadows (led by Rhea Ripley), Order of Anarchy (led by CM Punk). Each faction has a new landmark location + dedicated PvP arena; all three fight for control of **The Scrapyard** (new arena, collision animations + weapon upgrades).
- **Story: 3 Chapters**, Chapter 1 at launch, Chapters 2–3 through the year (Chapter 2 + Order of Malice arrived in Season 3 / patch 1.12, with Drew McIntyre, Becky Lynch, Seth Rollins). Each Chapter: new cutscenes, Superstar voiceover, original characters, Order-specific questlines. Replay each Chapter up to 3 times, different Order each run. Quest-givers are WWE Superstars throughout the overworld and inside landmarks. Chapter 1 final quest: **Island Wrestler's Court** — 1,500 reputation in all Orders to impress Stephanie McMahon.
- **Multiplayer (2K26 upgrades)**: Triple Threats and Fatal 4-Ways selectable; **MyTAG** (long-term tag team with a friend, co-op 2v2 PvP); Seasonal Ranked Play (ranks Bronze 4 → Platinum 1, reset each Season with the Ringside Pass; leaderboards for 1v1, 2v2, Championships, Order Reputation).
- **Progression**: revamped progression system; prestige tiers **Recruit → Disruptor → Blueprint → Legend** (Disruptor unlocks at OVR 85; Legend caps at 100 OVR); Towers (small/medium/large; size sets run count; randomly generated stages = matches, rewards, choices, boss fights; Mega-Challenge Tower Events per season); new shops + branded gear; expanded MySUPERSTAR builder with face-scan importing; upgraded quests with cutscenes + dialogue screens; Scrapyard Brawl environment; Money in the Bank Event Tower (Dominik Mysterio, Season 3).
- **File inventory (from the CAK catalogs)**: **808 files** — Worlds 127, Quests 21, Challenges 4, Events 3, Ranks 3, TowerMode 3, Matches 2, Rewards 2, SuperstarRegistry 2, CASPartsRegistry 4, Props 19, GameObjects 7, StateMachine 8, UI 178, Features/Orion 396; 12 Orion screens; `*_Orion.sdb` per language. Full path list: `assets/data/godwithin/island-files.txt` (896 paths, incl. dupes across CAKs).
- **What Bannon does with it (owner rule, 2026-11-20): the Island is NOT a separate mode.** No Island menu entry, no Island mode select, no separate Island game. The Island's open hub and all of its stuff fold into **God Within** — walk out of the locker room, through the arena and the parking lot, onto the street, and the Island is there, as part of the same world. (`docs/ISLAND_FOLDIN_MAP.md`, v1 wired 2026-11-20.)

### 2.8 The rest of the modes surface (for the "everything" claim)

GhostWriter story system (22 files — CameraPresets, CameraZooms, Cameras, Costumes, GlobalFlagOption, HubPresets, Locations, MatchIDs, StorySystemAnimations; Talk DataTables; MoveSlotPresets) — **missing entirely**; high value for God Within story work. Cutscene engine: CutsceneAssembly 3,610 files + CdefDatabase + CsaDatabase + Lights 246 + Sequences 19 + ListData 35 (Cutscene/ total 12,728 files) — refs wired, contents missing. Highlight Reel (189 files) — refs wired. Jukebox (19 UI paths + CustomPlaylists + Soundtracks) — engine has BANNON_JUKEBOX; track list missing. MyStats (`MyStats_Database.db` 139 KB) — missing. Store/DLC (Purchasables 66 files + PurchaseDLCTable) — live-service, not replicable offline. Locker codes (28 UI paths) — live-service. Director (`director2_wwe.iff` 1.78 MB) — missing. Post effects (8Bit, 16Bit, BadVHS, Sepia, Vignette, CrossLensFilter, etc.) — missing. Hide/culling (6.8 MB) — missing. Credits, Gamepad (LightBar/TriggerEffect/Vibration), Loading screens, Tutorials/FTUE, Color palettes — all missing. Community Creations (27 files + MovesCategoryData + image flow) — category data reusable; upload/download live-service. Online (94 files) — live-service; rule/lobby config tables reusable offline.

## 3. What is ALREADY in Bannon — per system, with the file or PR

### 3.1 The three bricks that carry the show/universe/island surface

All appended byte-identically to `BANNON_v150.html` + `BANNON_v150.src.html` (append order matters; each later brick wraps/uses earlier ones). All on open PRs vs `muse/web-upgrade` — **none merged into the game the owner plays**:

| Brick | What it does | Status |
|---|---|---|
| `BANNON_ARENA_2K` | 4 presets (RAW_2K, SMACKDOWN_2K, WRESTLEMANIA_2K, NXT_2K) loading real 2K19 GLB arena sets + textures; `PRESETS` table exposed publicly — the composition hook | Open PR (arena-show lane, PR #188, 200 files) |
| `BANNON_CREATE_ARENA_2K26` (`tools/wwe2k26/bricks/BANNON_CREATE_ARENA_2K26.html`) | 37 real 2K26 `.arenaprofile` arenas, Create-A-Arena editor, `.arenaprofile` import/export (58-field round-trip verified), six-sided rings (FACE CLUB Def Jam / BANNON TNA, scaled ×1.20 / ×1.75) | Open PR #188; K2 reskin (right sheet, live preview) by the arena-show lane |
| `BANNON_CREATE_SHOW_2K26` | Create-A-Show editor mirroring all 9 2K26 sections one-for-one + Saved + card; RUN SHOW plays match 1 live through the real fight engine (`BANNON_UNIVERSE.playMatch` → `MATCH_SETUP` + `startFight`); PLAY MATCH runs one match; SIM SHOW resolves through the Universe sim (`simMatch`/`applyResult` — records, momentum, title changes land in the Universe) | Open PR #188; branch `muse/2k26-arena-show` |
| `BANNON_2K26_MODES.html` (13.3 KB, `tools/bricks-2k26/`) | Modes hub: Universe 167 actions (drives `BANNON_UNIVERSE.rivalry` + localStorage log), MyGM 30 tables, MyRISE 2,451 files + pivotal choices, MyFACTION 757 UI paths, Showcase, Tournament, Island structure, Performance Center drills, promos | Open PR #174 (everything sweep, `muse/2k26-everything-sweep`); bricks land as standalone files, NOT appended to the engine — `tools/bricks-2k26/append_bricks.py` appends them for the landing agent |
| `BANNON_GODWITHIN_ISLAND` (v1.0.0, `tools/godwithin-island/`) | Island fold-in: 30 walkable zones (locker room → arena → parking lot → street → Main Hub → 4 districts → 4 rings → 4 shops → arcade → Barber/Face Paint/Ink/CAS booth → Driporium/Mask/Nike/Truthwear → Fanatics/Jordan/Hurricane/Limited Edition/My Booth), 16 quests, factions, towers, shops, props; `walkable()` BFS proof over the live LIFE exit graph; headless harness 127/127 pass | PR #196 (Island fold-in), open; plugs into PR #186 (God Within foundation, open) — separate bricks so they merge cleanly |
| `BANNON_2K26_CHAMPIONSHIPS.html` (12.1 KB) | 99 belts, 12 logo groups; `setChampion`/`champion`; CAC editor with canvas belt preview (procedural stand-in, labeled); `renderBelt3D` placeholder | Open PR #174 |
| `BANNON_2K26_MATCHTYPES.html` (9.4 KB) | 33 match types, 15 win conditions, 16 rule settings; `applyToMatch` sets only values that follow directly from a type's definition | Open PR #174 |

### 3.2 Registries (JSON payloads on open PR #174 unless noted)

| File | Contents |
|---|---|
| `assets/modes/wwe2k26-modes-registry.json` (16.5 KB) | Universe (167 actions), MyGM (30 tables), MyRISE (2,451 files), MyFACTION, Showcase (89 files / 56 distinct), Island (808 files), Performance Center (13 drills), promos, GhostWriter refs |
| `assets/creation/wwe2k26-entrance-registry.json` (147 KB) | 80 motions, 286 non-move motions, 225 titantrons, 1,179 light chases, pyro index, CAE UI refs |
| `assets/creation/wwe2k26-championship-registry.json` (20 KB) | 99 belts (files, mcd, cacd, has_geometry), 12 logo groups, CAC UI/state machines, MITB block |
| `assets/matchtypes/wwe2k26-match-types.json` (22 KB) | 33 match types, 15 win conditions, 16 rule settings, 5 env settings, 11 minigames |
| `assets/data/wwe2k26-charid-names.json` (32 KB) | 255 charIds, 225 named |
| `assets/data/godwithin/island.json` + `assets/data/godwithin/island/` (637 KB compact tables) | Island content decoded from 408 `.jsfb` files (see §3.4) |
| `assets/reference/wwe2k26/arenas/arenaprofiles-2k26.json` | 37 real `.arenaprofile` files (community mod packs: byRev FREE PACK, ERAS 26 V4, T-MAX JCW Lunacy, WM42 MF, GM Construct) — decoded, real, but **not CAK data** (see COVERAGE.md §5.6) |
| `assets/reference/wwe2k26/arenas/wwe2k26-arena-propsets.json` | All 88 arena PropsSets decoded — incl. Prop 32 stairs, the measured steps default (§0.3) |
| `tools/wwe2k26/showprofile_parser.py` + `test_show_logic.cjs` (48 checks, all passing) | `.showprofile` round-trip (19 fields, `ShowProfileStart`); pre-v1.1 18-field files still parse |

### 3.3 Bannon's own Universe / Career / Story engine (the wiring target)

The 2K26 modes bricks hook into engine systems that already ship in Bannon: `BANNON_UNIVERSE` (rivalries, `applyResult` title changes, `playMatch`, sim `simMatch`/`applyResult`, records/momentum/titles), `BANNON_SEASON` (venue list — `venueList()` is where a booked show happens; venues capacity/gate only), `BANNON_CAREER` + `BANNON_STORY` Acts (MyRISE mapping), `BANNON_CARDS` (MyFACTION offline equivalent), `BANNON_JUKEBOX`, `BANNON_ENTRANCE`, `BANNON_TRON`, `BANNON_WARM`/training (Performance Center mapping), `BANNON_LIFE` (God Within exit graph — the Island walkable spine). The React `ShowCreator.tsx` (`bannon_show_v1`, PR #170) has 6 sections (Details, Music/JUKEBOX, Locations/towns-arenas, Bumpers, Graphics, Saved) — **no roster/participants, no championships, no divisions, no power rankings, no match table, no GM, no day-of-week**. The two show creators (React vs in-engine brick) are **not merged**; `.showprofile` saves upsert a compat entry in `bannon_show_v1` so the React creator lists them once PR #170 lands.

### 3.4 Island content actually decoded (2026-11-21 lane, branch `muse/island-jsfb-content`)

408 `.jsfb` files walked (12 from local `bf02-full/Orion/` + 396 from VM `2k26-subsets/bakedfile03/Features/Orion/`, 1.7 MB; 34 MB walker output in workdir, 637 KB compact tables landed in-repo). Earned, not invented:

- **Registries 12/12 done**: Superstars — rewards registry = 5 charIds 1465–1469, all named (Bobby Newton 1465, Marshall Thompson 1466, Odette Beaumont 1467, Dahlia Hex 1468, Delilah Hex 1469 — exactly the five Chapter 1 quest-reward unlocks in the public guide); CAS parts Available 1,617 / Purchasable 1,096 / Rewards 122 / DLC 2; weapon props 21 reward props.
- **OrionRewards.jsfb — DONE (861 rows)**: type 8 = CAS part reward (113/113 join), type 11 = weapon prop reward (17/17 join), type 10 = superstar reward (5/6 are charIds 1465–1469).
- **Quests**: `quests.jsfb` (24 rows) + `QuestMessages.jsfb` (34 rows, speakers verified 34/34 in the 922-profile charId set, incl. CM Punk 312, Rhea Ripley 816, Cody Rhodes 1025, Liv Morgan 734) + all 251 Features/Orion DCS scene files. DCS speaker profiles **corrected the v1 faction assignment**: 101A Tradition (Cody 87 lines + Odette 45), 102A Shadows (Rhea 95 + Hex twins 56), 110A/111A/112A Tradition, 130A/131A/132A Anarchy (Bobby Newton); 103A Anarchy and 120A/121A/122A Shadows confirmed. **Quest Story_*.jsfb files (16) have NO SOURCE in any extracted subset** — quest names come from the public guide, and the name→Story_-id mapping is not established by any decoded file.
- **Blocked**: Subtitle_Orion.jsfb **not found anywhere** (searched local bf02-full, bf01–bf03, whole VM tree); ENG_Orion.sdb exists on the VM but is **encrypted** — **no dialogue words anywhere**; the 251 DCS files carry structure + speakers + line IDs only. Ranks/Prestige/XP tables, TowerMode, Events, Badges/Boosts/ModsAndStips: **NO SOURCE**. Public-guide facts only: prestige Recruit → Disruptor → Blueprint → Legend; towers small/medium/large.

### 3.5 Mods on disk — what the browser pull changed (2026-11-22)

The 9 "failed download" files from `bannon-branded-rings-rebrand.md` §1.4 (Google Drive virus-scan warning HTML pages, ~2.4 KB) are **no longer all failed**: `arenas-free-pack-1-rev.zip` (533 MB) and `eras-2k26-b4g.zip` (533 MB) and `wrestlemania-42-heisenfick.zip` (90 MB) are now real archives on disk in `~/workspace/bannon-mods/` (browser task, 2026-11-22). Still HTML warnings (~2.4–2.5 KB) as of the same listing: `altbelts-2k26.zip`, `audiencelab-2k26.zip`, `golden-modders-move-weapon-pack.zip`, `hell-in-a-cell-2009.zip`, `the-colosseum-xeno.zip`, `tlc-2009-ses.zip`. New real files since that report: `EliasPorts.zip` (75 MB), `EnzoAndCassPorts.zip` (71 MB), `FinnBalorEntrancePort.zip` (74 MB), `wrestlemania-33-2k26.zip` (334 KB), `boothlab-2k26.zip` (14 MB), `too-cool-victory.zip` (3.5 MB), `light-tube-deathmatch-propset.zip` (5 KB), `og-elimination-chamber-fixed.zip` (1.6 KB — verify, suspiciously small). **Verify each with `file` + `unzip -l` before counting it as pulled** — the earlier failure mode was exactly this (a warning page wearing a `.zip` name). The browser task for prowrestlingmods.io is waiting on a Steam login (secure card in chat) — see §4.5.

## 4. How each promotion gets its show — the 17 brands + 7 weekly shows

Source of truth: `docs/BANNON_SHOWS.md` (7 shows, Book 5 *Level 99*), `docs/arenas/ARENA_CATALOG.md` (17 presets), `assets/images/bannon_show_images.json` (logo registry v1.0.0, 73 slots, 17 brands). Rule: **no WWE branding stays** — every 2K26 show structure is rebranded to Bannon canon via the reskin pipeline (`src/data/arena_reskin.ts`, `ReskinPlan` + `LogoSwap` mat/apron/tron/barricade/stage + `NameSwap` + `TrimSwap`); the `.arenaprofile` logo field ([33]) is rewritten to NONE on export.

### 4.1 The 7 weekly shows (Book 5, verbatim names — no renames)

| Show | Day | Brand | Arena | Slogan | Colours | Logo slots |
|---|---|---|---|---|---|---|
| MONDAY NIGHT NWC | Monday | NWC | NWC_2K | "They fight for honor. We fight for equity." | `#7a3ad0` / `#22ff88` | logo 20015, apron 20115, tron 20215 |
| WEDNESDAY NIGHT SLAUGHTERHOUSE | Wednesday | STICKUP | STICKUP_2K | "Blood for the Martyr." | `#ff2222` / `#1e1e1e` | logo 20025, apron 20125, tron 20225, floor 20315, wall 20415 |
| FRIDAY NIGHT JPCW | Friday | JPCW | JPCW_2K | "We are the bone-breakers. We are the architects of pain." | `#2c3e78` / `#33ccff` | logo 20014, apron 20114, tron 20214 |
| SATURDAY NIGHT LEVEL 99 | Saturday | SHINOBI | SHINOBI_2K | "I am the meta. I am the frame rate." | `#39ff14` / `#0a0a0a` | logo 20027, apron 20127, tron 20227, floor 20314, wall 20414 |
| SUNDAY NIGHT CORE UNLOCKED | Sunday | BUC | BANNON_2K | "You can't delete the root directory." | `#ffcf33` / `#111111` | logo 20011, apron 20111, tron 20211, floor 20311, wall 20411 |
| MONDAY NIGHT IRON | Monday | IRONDOJO | IRONDOJO_2K | "We don't fight for rations." — full: "We don't fight for ratings. We fight for rations." | `#8895a5` / `#34495e` | logo 20019, apron 20119, tron 20219 |
| WEDNESDAY NIGHT VOGUE | Wednesday | HOLLYWOOD | HOLLYWOOD_2K | "Tonight we don't wrestle. We perform." | `#d4af37` / `#111111` | logo 20026, apron 20126, tron 20226 |

Two Mondays + two Wednesdays is canon (Act I lineup vs post-Crash lineup, Book 5 ch. 25–29 vs 45–46), not a mistake. Each show maps onto the 2K26 show structure one-for-one: Show Details (name/arena/theme/slogan/colours/graphics/day) + GM + Participants + Number of Matches + Match Table + Championships + MITB (up to 8 titles, 2 MITB) + Divisions + Power Rankings. The 2K26 weekly-show list in the editor (RAW / SmackDown / NXT / WCW Nitro / ECW / Custom) is the template list; Bannon's 16 promotion brands sit on top of it (see `docs/BANNON_SHOWS.md`).

### 4.2 The 17 canon brands → 2K26 show/universe structure

| Brand | Full name | Tagline | Accent | Show (if any) | 2K26 source arena/show it rebrands from |
|---|---|---|---|---|---|
| BUC | BANNON Underground Championship | UNDERGROUND | `#ffcf33` | SUNDAY NIGHT CORE UNLOCKED | RAW 2026 (profiles 181/186/188) + 2K19 RAW set |
| BANNON | BANNON | THE ARCHITECT | `#ff7a1a` | — (house brand) | Generic / custom |
| AWE | Apex Wrestling Entertainment | GLOBAL SPECTACLE | `#ffcc33` | — (flagship spectacle; historic WrestleManias) | WrestleMania 1–12 (ERAS) + 2K19 WM set |
| JPCW | Japan Proresu Championship Wrestling | STRONG STYLE | `#33ccff` | FRIDAY NIGHT JPCW | SMACKDOWN 2026 (182/187/189) + 2K19 SD set |
| NWC | NWC (The Vandal / Cassian Thorne) | HOSTILE TAKEOVER | `#22ff88` | MONDAY NIGHT NWC | Halloween Havoc 98 |
| LUCHA | Lucha Eternal | LUCHA ETERNAL | `#e67e22` (tron `#ffd24a`) | — | **Six-sided ring — CONFIRMED as canon by the owner 2026-11-22**, even though the books never said so. AAA six-sided ring (video-only) → LUCHA six-sided |
| RISING | Rising Sun Circuit | KING'S ROAD | `#ff3b3b` | — | — |
| MAPLE | Maple Chain | MAPLE CHAIN | `#16a085` | — | — |
| IRONDOJO | Iron Dojo | SHOOT-STYLE | `#8895a5` | MONDAY NIGHT IRON | — |
| SANDLOT | Sandlot | BACKYARD WARFARE | `#b8862f` | — | Nuketown (paid, watchlist) → SANDLOT (proposal) |
| OCTAGON | Octagon League | NO ESCAPE | `#11cfff` | — | Elimination Chamber 2026 (proposal: OCTAGON variant) |
| LEGACY | Legacy Territories | TERRITORY DAYS | `#b8912f` | — | WCW Saturday Night / MGM / Bash at the Beach / Starrcade / RAW 93 / Boston Garden 88 |
| NETFED | NetFed | GONE VIRAL | `#2980f0` | — | JCW Lunacy (proposal) |
| PROVING | The Proving Ground | PROVE IT | `#7f8c8d` | — (developmental) | NXT template + 2K19 NXT set |
| STICKUP | Stick-Up Cult | THE CULT | `#ff2222` | WEDNESDAY NIGHT SLAUGHTERHOUSE | Halloween Havoc 99 |
| HOLLYWOOD | Hollywood | HOLLYWOOD | `#d4af37` | WEDNESDAY NIGHT VOGUE | WrestleMania 42 (WM42 Sat/Sun) |
| SHINOBI | Shinobi 99 | LEVEL 99 | `#39ff14` | SATURDAY NIGHT LEVEL 99 | Collision in Korea 95; Face Club six-sided → SHINOBI (proposal) |

Plus **canon-only, no arena yet: The Pit** (Jack Slade's promotion, steel cable ropes — `canon_the_pit.json` in Unreal, not in the web build). Factions map to shows/presets, not separate ring brands (Stick-Up Cult → STICKUP, NWC takeover → NWC, Iron Directorate → IRONDOJO, Trap Shinobi / Neon Olympus / The Island → SHINOBI, El Jefe's lucha temple → LUCHA, Samurai Temple dojo → IRONDOJO). If the owner wants faction-specific shows/rings, that is a new canon decision, not in the repo. **The 6 canon companies' names/palettes are still pending** (`docs/ARENA_MAP_WWE.md`) — no show can be branded for them until the owner names them. **No weekly show names exist in the repo for AWE/JPCW/NWC/etc. beyond the 7 in §4.1** — the books name supercards/tournaments, not weekly TV (see `bannon-ottr-promotions-arenas.md` §7); weekly show names for the other 10 brands are an owner decision.

### 4.3 What "a show" means per promotion in Bannon

One `.showprofile` (19 fields) + one arena preset + one reskin plan per show, wired so that: RUN SHOW applies the show's arena and plays match 1 live; SIM SHOW resolves the card through the Universe sim (records, momentum, title changes); the show's championships (up to 8) + MITB (up to 2) live in `BANNON_UNIVERSE`; divisions + power rankings drive card generation and sim boosts (top 3 ranked get a sim boost + show up more on generated cards). PLEs/supercards from the books (Life in Limbo, Ascension Tournament, Tower of Babel, THE CRASH, King of the Pit, The Last Bell & Kayfabe Protocol, etc.) are shows too — same structure, flagged as events rather than weeklies. The Island is **not** a show — it folds into God Within (§2.7); its 3 factions (Tradition/Shadows/Anarchy) are 2K26's, not Bannon's — Bannon's factions are the OTTR ones in §4.2, and the Island's quest content is re-skinned to God Within beats, not shipped as WWE content.

## 5. What is still missing / blocked — and how each piece clears

### 5.1 Tier 0 — already extracted, ~1.1 MB, decode first (cheapest unlock in the program)

All in bf02, fully extracted on the VM (`/data/2k/extracted/2k26-subsets/bakedfile02/`), waiting to be decoded. Tool: the `.jsfb` walker from PR #197 (`tools/2k26-pull-tiers/jsfb-walk.js`) — the same walker that decoded 408 Island files.

| File | Size | Unlocks |
|---|---|---|
| `Universe/DataTables/UniverseData.jsfb` | 238,456 B | Universe data values (the show/universe system's missing core) |
| `Entrances/EntranceListData.jsfb` | 375,016 B | Entrance assignments (who has which entrance) |
| `Entrances/SuperStarTronSetup.jsfb` | 19,092 B | Titantron setup per superstar |
| `Entrances/VictoryListData.jsfb` | 30,736 B | Victory assignments |
| `MatchCreator/MatchCreatorTables.jsfb` | 73,280 B | Per-type rule VALUES (the match-types brick's pending half) |
| `Stable/TeamsTable.jsfb` | 14,608 B | Stables / tag teams |
| `Roster/CharProfileTable.jsfb` | — | Character profiles (check bf02 listing at pull time) |
| `GMMode/stars.jsfb` + `GMMode/DCGs/` | 59 KB + — | MyGM stars / DCG phrases |

### 5.2 Sdb — the single highest-value decode after Tier 0

12 `.sdb` + 6 Orion `.sdb` already extracted; **0 decoded — encrypted** (whole-file outer layer). Unlocks: TBD move names (5,596 TBD + 887 unnamed records), belt display names, all UI strings, entrance motion names, Island dialogue words. Path: crack the outer layer (sibling lane hunts already-decrypted SDB content — check its result first, do not start a fresh crack from scratch), or find a community-decrypted copy. Until Sdb lands, every name in §3 stays ID-only and no dialogue words exist anywhere in the Island.

### 5.3 Disk relief + the 7 unknown CAKs

VM was at 100% disk (3.6 MB free) 2026-11-20. Each unknown CAK needs **13–22 GB free, one at a time**: extract → TOC-read (`tools/2k26-coverage/catcak.js`) → delete the CAK → next. The kinshasa lane proved the path (2026-11-20: `unarc` pulled `bakedfile03.cak`, 2.04 GB, out of `fg-01` in 17 minutes, then TOC-read it). `unarc` is not on `PATH` at present — locate or reinstall before the run. Community identification (PortIT `CakeSource.cs`): bf51/bf80 high-res textures, bf61/bf100 smaller textures (bf100 updates bf61); bf56/57/60 fully unknown. **A 15th Steam CAK arrived in a post-v1.06 patch** (SteamDB depot 3717071, manifest 25 Aug 2026: 15 CAKs / 113.90 GiB, 95 `.pck` / 27.16 GiB, 142.03 GiB total vs v1.06's 14 CAKs / 90 `.pck` / 128.35 GiB) — ~12 GB, number and contents not public; all percentages here are v1.06. Use community CAK readers (Aurora CAK Foundry, BakeIT.Core) — no hand-rolled CAK parsing. **Do not seek cracked/pirated game copies** — extraction is from the owner's own 2K26 files / public mods only (per task).

### 5.4 The merge gap — the biggest blocker that is not a file problem

- **Nothing from the 2K26 pull is merged into `muse/web-upgrade`** (COVERAGE.md §4, verified 2026-11-20). Five open 2K26 PRs wait on review: #169 (move→clip linkage), #170 (UI), #174 (everything sweep — entrances, belts, match types, modes, registries), #178 (SCALE), #188 (arena + show creator, 200 files). Three more lanes are workdir-only with no branch (models, CAW, movesets — branches 404). Newer open PRs (#369 steps PropsSet, #371 commentary desk, #372 lane records) are also vs `muse/web-upgrade`, unmerged. The audit's finding stands: **merging what already exists is worth more than any new extraction.**
- **CI is down for billing; Pages frozen at run #213 (Oct 14); `dist/` empty since Oct 8** (HANDOFF_CURRENT_WORK). Merging to main does NOT currently update the Pages PWA. The testable surface is the hosted VM build at `132.145.194.139/bannon/BANNON_v150.html`, proven by `phone_play`. Owner-gated fix: make the repo public (free GitHub-hosted runners) or set up a self-hosted runner.
- **#309/#310/#311 discrepancy**: HANDOFF.md says dirty with conflicts and unmergeable; the PR API says all three are **closed, merged True** (2026-11-22 05:04–05:17 UTC). Re-check the web-upgrade branch itself before blocking any queue on those numbers.
- **Two show creators, unmerged**: React `ShowCreator.tsx` (6 sections) vs in-engine `BANNON_CREATE_SHOW_2K26` (all 9 sections). Merge into one editor before any show ships.
- **Live tag/multi-way play**: card types exist and simulate; only singles play live (engine `playMatch` is 1v1). Follow-up work, not a blocker for shows that sim.
- **Show graphics**: match-up screen, transition, replay, overlay designs are a theme select in v1, not per-screen pickers.
- **UE never compiled**: the UE data model (`FBannonArenaSpec`) fields every 2K category plus Bannon-only ones, but UE 5.8 is not installed — no UE show/arena work can be proven until a UE 5.8 build machine exists (Phase 0).
- **Live-service parts cannot be replicated offline**: MyFACTION card values/server, online play, Store/DLC purchases, locker codes, Community Creations upload/download. Bannon equivalents are offline by design (BANNON_CARDS, localStorage saves). Do not plan server replication.
- **No `.showprofile` in 2K**: Bannon's format is Bannon-defined; there is nothing to "extract" for it — the extraction target is the `CreateShow/` + `ShowPresentation.jsfb` + UI screen files, checked against the editor.

### 5.5 The browser-task blocker (in flight)

The prowrestlingmods.io download task (browser-task, 2026-11-22) is waiting on a **Steam login** (secure card in chat) to pull free 2K26 mods. Until the owner signs in via that card, the remaining 6 HTML-warning packs (alt belts, AudienceLab, Golden Modders, Hell in a Cell, Colosseum, TLC 2009) stay unpulled from that source — find them from another public source instead if Drive will not work (per owner: "don't let anything be a blocker, go find them somewhere else"). Verify every landing file with `file` + `unzip -l` before counting it.

## 6. Ordered plan to 100%

**Definition of 100% for this scope** (so the percent can be re-measured honestly): every one of the 28 systems in §1.2 scores 2 — values decoded + wired + playable in the hosted build — for the systems that can be replicated offline; live-service-only systems score as "Bannon offline equivalent shipped" (BANNON_CARDS, localStorage shows) rather than 2, per the owner's closed-source direction (§0.4: find the closest thing to it that's out there); and every promotion in §4 has a show (`.showprofile` + arena + reskin plan) that RUNs and SIMs on the hosted build. Re-score with the §1.2 table after each phase.

### Phase 0 — Baseline + deployable surface (owner-gated items first)

0.1 Re-run the §1.2 score table against the current repo state and record the baseline in `docs/2K26-COVERAGE.md` style (do not reuse the 2026-11-20 numbers blindly — PRs #369/#371/#372 and the browser mod pulls landed after them).
0.2 Fresh `phone_play` census on the hosted build (`node tools/harness/phone_play.cjs --out <dir> --url http://132.145.194.139/bannon/BANNON_v150.html`), save `report.json`. Blocked in this environment (needs a VM checkout + Playwright) — run on the VM / machine that has the checkout.
0.3 Owner: make the repo public (free runners) or set up a self-hosted runner — unblocks CI + Pages, without which merging does not update the playable build.
0.4 Owner: Steam login on the prowrestlingmods card (or approve finding the 6 remaining packs from another public source).
0.5 Re-check the merge queue: PR states for #169/#170/#174/#178/#188/#196/#186, and the #309–#311 discrepancy against the web-upgrade branch itself.
0.6 Owner decisions from §7 (weekly show names for the 10 brands without one; six-sided house ring; Face Club → SHINOBI or keep; WM split AWE vs HOLLYWOOD; Chamber → OCTAGON or BUC; JCW/GM/Nuketown mappings; 6 canon companies' names/palettes).

### Phase 1 — Create-A-Show files (the owner's headline ask)

1.1 Decode the Tier 0 bf02 tables that feed shows: `UniverseData.jsfb` (238 KB), `MatchCreatorTables.jsfb` (73 KB), `TeamsTable.jsfb` (14 KB) — walker PR #197, land as compact JSONs next to `assets/data/godwithin/island/` pattern.
1.2 Extract `CreateShow/` (42 files) + `ShowPresentation.jsfb` + `UI/Screens/CreateShow/CreateShow_Screens.jsfb` + `UI/Projects/CreateAShow/create_show_select_theme.jsfb` — needs disk relief (§5.3) if they live in an unextracted CAK; check bf02 first (CreateShow/GMMode/Arena dirs under bakedfile02 were catalogued-empty — if the files live in bf01/bf03, they need the subset pull, not a full CAK).
1.3 Check the editor against the real screen layout once those files land; fix any section the public-docs structure got wrong.
1.4 Merge the two show creators into one editor (React `ShowCreator.tsx` + `BANNON_CREATE_SHOW_2K26`), keeping the `.showprofile` round-trip (48 checks in `test_show_logic.cjs` must stay green) and the `bannon_show_v1` compat upsert.
1.5 Ship one `.showprofile` + arena + reskin plan per show in §4.1 (7 weekly shows first), each proven by RUN SHOW (live match 1) + SIM SHOW on the hosted build.
1.6 Then the other 10 brands' shows (owner names the weekly shows first — Phase 0.6), plus the book supercards/PLEs as event shows.

### Phase 2 — Universe files

2.1 UniverseData.jsfb decode (Phase 1.1) → wire values into `BANNON_UNIVERSE` (rivalries, divisions, power rankings as data, not just structure).
2.2 Subtitle_Universe.jsfb (118 KB, bf01) — extract + decode; story text lands with it.
2.3 Build the missing Universe pieces as Bannon-original systems on the 2K26 structure (no 2K code copied): **Universe Wizard** (pick weekly shows + PLEs, assign superstars + champions, choose start month), **WWE Draft** (trade between shows over a week, max 8 drafted per playthrough, rules/timeslot customisable or removable), **Watch Show mode** (pure sim watch), improved MITB cash-ins, additional promo types (Self-Promo turn hero/heel, switch division, set challenges, leave a show; Call-Out/Interrupt).
2.4 Matchmaking sliders (card sorting, scoring, title-match/rivalry/match-type bonuses) + blank-canvas option (remove all default rivalries).
2.5 Verify: a full Universe week (all 7 shows + 1 PLE) sims and plays on the hosted build; draft moves a superstar between shows and the rosters update everywhere.

### Phase 3 — Island files

3.1 Sdb first: crack or find already-decrypted `ENG_Orion.sdb` + the 12 main `.sdb` — without it there are no dialogue words anywhere (Island §3.4 blocker). Check the sibling SDB lane's result before starting fresh work.
3.2 Pull the NO SOURCE Island files: `Orion/Quests/Story_*.jsfb` (16), `QuestStoryLines.jsfb`, `Orion/Ranks/*`, `Orion/Prestige/*`, `Orion/*XPDataTable.jsfb`, `Orion/TowerMode/*`, `Orion/Events/*`, `Orion/Badges/*`, `Orion/Boosts/*`, `Orion/ModsAndStips/*`, `Subtitle_Orion.jsfb` (not found in any extracted subset — needs further CAK extraction).
3.3 Wire the decoded content into `BANNON_GODWITHIN_ISLAND` (brick + `assets/data/godwithin/island/`), replacing Bannon-assignment stand-ins (5-node towers, numeric faction assignment) with real values where the files earn them; keep the "Bannon assignment" label where they do not.
3.4 Island systems that are live-service in 2K26 get Bannon offline equivalents, not server replication: MyTAG → local co-op tag (engine follow-up), Seasonal Ranked Play → local seasons + leaderboards in localStorage, Ringside Pass → offline reward track, shops → `LIFE.buy` / `LIFE.stock` (already the fold-in mapping).
3.5 Verify: walk the full 30-zone path (harness BFS, 127/127 must stay green), complete a Chapter 1 questline per faction, earn a reward unlock (Bobby Newton / Marshall Thompson / Odette Beaumont / Dahlia Hex / Delilah Hex) through play.

### Phase 4 — Wire each promotion's show + the remaining modes

4.1 MyGM: decode stars/DCGs (bf02, Tier 0) + Dramas table (358 KB) → wire the 30 tables into a Bannon GM system (Bannon-original, on the 2K26 table structure); 50-week season, Power Cards toggleable, 3 new GMs as Bannon promoters (renames per `docs/2k26-boltin-modes/RENAMES.md`: General Manager → Promoter).
4.2 MyRISE: decode chapter contents (2,451 files) → map onto BANNON_CAREER + BANNON_STORY Acts; 2 division-based storylines as Bannon career paths (heel/babyface decisions); keep playing after the main stories.
4.3 Showcase: decode ShowcaseMaster/Config values → build the Punked-equivalent as a Bannon showcase (CM Punk content is 2K's — Bannon's showcase uses Bannon canon characters/story; the *structure* is the pull, not the Punk footage).
4.4 MyFACTION → BANNON_CARDS (offline): card values from MyF files once extracted; Quick Swap as a Bannon team mode.
4.5 Tournament, Performance Center (13 drill contents → BANNON_WARM), Promos (subtitles 329 KB), Jukebox (MusicList.jsfb 64 KB), Championships (belt names via Sdb; belt art/geometry 2.3 GB via bf01/02/03 extraction), Match types (rule values via MatchCreatorTables — Phase 1.1).
4.6 GhostWriter (22 files) — extract + decode; the story/cutscene authoring system is the highest-value missing piece for God Within story work. If it cannot be extracted, build the Bannon equivalent on its documented table structure (CameraPresets, Locations, MatchIDs, StorySystemAnimations).
4.7 Renames throughout, per `docs/2k26-boltin-modes/RENAMES.md` (Superstar → Wrestler, MySUPERSTAR → Your Wrestler, General Manager → Promoter, Performance Center → The Training Ground, etc.) — no WWE branding ships; the reskin rule applies to modes as well as rings.

### Phase 5 — Merge to main + prove on the hosted build

5.1 Each phase lands as branch → PR → review → merge (CHECKPOINT.md first, no force pushes, no direct main pushes — Bannon standing rules). Merge order: Tier 0 decodes → show-creator merge → Universe pieces → Island content → remaining modes. The five open 2K26 PRs (#169/#170/#174/#178/#188) go first — they are the merge gap.
5.2 Deploy rule (from the animations plan): every new asset path goes in BOTH `build_deploy_tree.py` WHOLE_DIRS and `bundle_apk_assets.cjs`, or it 404s on the phone.
5.3 Verification per batch: decode proof → registry proof → brick proof (`test_show_logic.cjs` 48 checks, `test_brick_logic.cjs`, Island harness 127/127) → live-match proof (RUN SHOW match 1 on the hosted build) → whole-build `phone_play` proof. No batch merges on a local census alone.
5.4 Re-score the §1.2 table after each phase and record the new percent with its method. 100% is reached when §6's definition is met — not when the file count looks big.

## 7. Gaps and owner decisions (do not guess these)

1. **Weekly show names** for the 10 brands without one (AWE, BANNON, LUCHA, RISING, MAPLE, SANDLOT, OCTAGON, LEGACY, NETFED, PROVING) — the books name supercards/tournaments, not weekly TV.
2. **Six-sided house ring — RESOLVED by the owner 2026-11-22.** LUCHA ETERNAL can use a six-sided ring even though the books never said so — confirmed as canon. Out of the 17 brands, **two or three promotions** can use a six-sided ring (LUCHA is one; the other one or two are still the owner's pick — SHINOBI via the Face Club ring is the leading candidate, see item 3). **Ring types to support, per the same decision: four-sided, six-sided, eight-sided, UFC-style octagon, and any other ring types/sides that exist as mods.** That widens Phase 1/Phase 4 arena work: the arena/show creator needs ring-shape as a first-class option (the creator-freedom plan's ring size/shape gap), not just the six-sided mod. The OCTAGON brand's ring is a cage, not a ring, per the books — do not confuse the OCTAGON promotion with the UFC-style octagon ring type; the octagon ring type is a ring shape any brand can use.
3. **Face Club → SHINOBI or keep as its own variant?**
4. **WM1–12 / WM20 / WM30 split**: AWE vs HOLLYWOOD for historic WrestleManias. (Proposal: WM42 = Hollywood, historic WM = AWE.)
5. **Elimination Chamber 2026**: OCTAGON variant or BUC big-event variant?
6. **JCW Lunacy → NETFED? GM Construct → PROVING GROUND? Nuketown → SANDLOT?** (Proposals in §4.2.)
7. **The 6 canon companies**: names + palettes pending.
8. **Faction-specific shows/rings**: no repo source gives factions separate shows. Owner defines which factions get their own show vs sharing their promotion's.
9. **Repo public vs self-hosted runner** (Phase 0.3) — without it, merging does not update the playable build.
10. **Sdb crack vs already-decrypted copy** — check the sibling lane first.
11. **MyTAG / Ranked Play / Ringside Pass**: local equivalents are the plan; if the owner wants real online multiplayer, that is a separate project with a server, not a pull-in lane.
12. **Showcase content**: the Punked structure is the pull; the Punk footage/story is 2K's. Bannon's showcase needs its own canon subject — owner picks it (book character / Bannon himself?).

## Sources

- `docs/2K26-COVERAGE.md` (2026-11-20) — the percent math: 52,119 files / 60.71 GB mapped (38.5% upper bound), 7,100 files / 2.90 GB extracted (≤1.8%), ~0.36 GB decoded (≤0.2%), 0 merged; 7 unknown CAKs (95.94 GB); 15th Steam CAK; Tier 0 bf02 list; community sources (Aurora CAK Foundry, PortIT/BakeIT, AnimIT, SteamDB).
- `docs/coverage/COVERAGE_AUDIT.md` (2026-11-20) — ~8% overall content-surface, 2K26 ~10% (style only, zero data live), ~0.3% strict floor; merge gap as the biggest finding.
- `docs/2K26-EVERYTHING-SWEEP.md` (2026-11-20, PR #174) — full inventory: 51,899 catalog entries, §3.1 creation suite, §3.5 modes (Universe 167 actions, MyGM 30 tables, MyRISE 2,451 files, Island 808 files), §4 bricks + registries.
- `docs/2K26_SHOWS.md` (arena-show lane, PR #188) — Create-A-Show 9 sections, `.showprofile` 19 fields, honest gaps (no real show data file; structure from public docs).
- `docs/ISLAND_FOLDIN_MAP.md` (2026-11-20, PR #196) — Island folds into God Within, 30 zones, fold-in maps 1–2.
- `docs/GODWITHIN-ISLAND-CONTENT.md` (2026-11-21, branch `muse/island-jsfb-content`) — 408 `.jsfb` decoded, registries 12/12, OrionRewards 861 rows, Sdb encrypted/blocked, quest Story_* NO SOURCE.
- `assets/data/godwithin/island-files.txt` — 896 Island/Orion catalog paths.
- `bannon-creator-freedom.md` (2026-11-22) — creator gap table S1–S10, 2K26 creator 100%, Bannon's three layers, ring scaling.
- `bannon-ottr-promotions-arenas.md` (2026-11-22) — 7 books, 17 promotion presets, 28-row build list, missing arenas.
- `bannon-branded-rings-rebrand.md` (2026-11-22) — 17 brands + 7 shows with colours/slogans/logo slots, reskin pipeline, failed-download audit.
- `bannon-animations-plan.md` + `bannon-universal-animations-plan.md` (2026-11-22) — clip inventory, Bannon Arcade identification (30 games, live, not abandoned), merge/deploy path, phone_play gate.
- Web, 2026-11-22: 2K Ringside Report — Universe and Community Creations (https://2k.com/games/wwe-2k/wwe-2k26/ringside-report/universe-and-community-creations/); Steam WWE 2K26 page (https://store.steampowered.com/app/3717070/WWE_2K26/); The SmackDown Hotel Island guide (https://www.thesmackdownhotel.com/news/wwe2k26/wwe-2k26-the-island-guide-mission-list-and-unlockables); Insider Gaming Island expansion (https://insider-gaming.com/wwe-2k26-expands-the-island-with-new-multiplayer-options/); Take-Two 2K26 announcement (https://www.take2games.com/ir/news/best-world-cm-punk-graces-wwer-2k26-cover-four-new-match-types).
