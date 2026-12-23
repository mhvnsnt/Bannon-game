# BANNON audit — stubbed/broken/empty, modes/RPG, best pull games (lane AX)

Tree 23,106 files, src 353. Zero-byte 5. Stood-down duplicate modules are NOT broken: live copy in BANNON_ARENA_2K26.js.

## Gaps
- **RPG/career**: No src career/RPG module; storyEngine.ts 1995B, UniverseHub page only. Best: HCTP/SYM season, Def Jam FFNY, Wrestling Empire. Expand: choices, title-shot request, show transfer, faction, gym/train attrs 0-50, perks, money/fans, relationships. Status: wired BANNON_RPG_MODES career/train/reward/relationships.
- **Booking/GM**: assets/modes MyGM+Universe data held, GM engine only top-rope/ not src. Best: SvR06/07 GM, Wrestling Empire booking/territory. Expand: book card, sign/release, territory, ratings, PPV calendar. Status: wired bookShow/sign/nextWeek.
- **Story designer/promos**: BannonStoryStaging component, no designer. Best: SvR2010/11 Story Designer, Empire interviews. Expand: script scenes, promo choices, contract signing. Status: owed.
- **Backstage roam**: no roam module. Best: SYM backstage, Empire roaming/city. Expand: boiler room, miss-match risk, roaming consequences. Status: owed.
- **Match types**: zoning/contact strong; grapple_apron 0 named in positions. Best: 2K26, HCTP, AEW FF, TNA Ultimate X, Backyard. Expand: cage/HIAC/ladder/TLC/Rumble/Chamber/Ultimate X/backyard props full rules. Status: partial, owed per-type.
- **AI/difficulty**: sim/contact present, opponent AI binding owed. Best: Fire Pro logic, Tekken AI, Empire AI. Expand: per-wrestler logic, difficulty, comeback. Status: owed.
- **Entrances/presentation**: EntranceEditor component, audio/menu stood-down duplicates live in arena bundle. Best: 2K26, Def Jam cinematics, All Stars. Expand: entrance timing, pyro, commentary, crowd signs. Status: partial.
- **Creation**: creation suite + parts held. Best: 2K26 CAW, Fire Pro Move Craft, AKI Anvil. Expand: create-a-move/finisher/story/arena/show/title wired end-to-end. Status: partial.
- **Online/multiplayer**: no src online module found in tree audit. Best: SvR online, 2K26 online, FPW online. Expand: lobbies, rollback, community creations. Status: owed.
- **Controls/gameplay**: glass/gamepad/input 156 cells; device/in-match binding owed. Best: 2K26 base + custom Apex etc. Expand: physical pad, animation binding per cell. Status: owed.
- **Extraction**: springboard143/161 top25/59 TEX5/2456 baked0/42 old clips0/145+94. Best: modding packs, owned games, Oracle. Expand: decode/retarget/IK grips. Status: owed, routes named.
- **Empty/stub files**: 5 zero-byte files; ~18 stood-down duplicate modules (live copy in BANNON_ARENA_2K26.js, not broken). Best: repo. Expand: delete/redirect zero-byte, keep single-install law. Status: listed, not deleted (anti-clobber).

## Best games to pull (extracted/decoded modding, owner owns sources)
- **WWE 2K26** — base everything: moves/controls/universe/MyGM/creation. Route: CakeTools/CAK owned.
- **HCTP + SYM** — season career choices/backstage/challenge/damage. Route: 387-move pack, SYM hidden, owned disc.
- **SvR06/07 + 2010/11** — GM depth, Story Designer, Universe. Route: owned disc extracts.
- **Def Jam FFNY** — RPG attrs/gym/charisma/cinematics/environment. Route: ISO held, recomp/Workshop.
- **Wrestling Empire** — booking/territory/relationships/roaming/any-to-any. Route: owned data.
- **Fire Pro World** — logic AI, Move Craft, Workshop moves. Route: Steam Workshop.
- **AKI N64 VPW/No Mercy** — 27,789 anims, grapple system, story branching. Route: AKI Anvil decoded.
- **King of Colosseum II** — personalized anims, sim grappling. Route: owned disc, IK fix.
- **Tekken7/8 + Urban Reign** — strikes/strings/region reversal/editor hitboxes. Route: held T7, UR Redux editor.
- **AEW Fight Forever / TNA iMPACT / DoR1-2 / All Stars / Backyard** — match types, Ultimate X, momentum, classes, props. Route: Nexus/disc/owned.
- **God Hand / Beat Down / Yakuza / Nioh / Skyrim (combat/RPG systems)** — heat actions, brawling, perks/quests/loot loops. Route: study systems, labelled custom.

Wired now: `src/modules/BANNON_RPG_MODES.js` career/attrs/train/money/fans/relationships/booking/sign/territory/universe week. Thresholds BANNON tuning labelled.

— Muse Cape (lane AX)
