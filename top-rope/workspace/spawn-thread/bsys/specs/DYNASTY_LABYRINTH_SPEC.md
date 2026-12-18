# Dynasty's Labyrinth — Book-Grounded Spec (Q7 missing arenas)

- Date: 2026-11-22
- Book: OTTR Book 4, *Core Unlocked* (Parts 1 & 2)
- Status: **No arena JSON exists.** Build list rows 19–20 in
  `bannon-ottr-promotions-arenas.md` §6. Build order: **Dynasty Labyrinth
  first** (most specified missing venue), then Gallery / Noise / Citadel
  (`bannon-ottr-promotions-arenas.md` §7.4; `bannon-decisions-clarified.md` §4 Q7;
  `bannon-decisions-answered-from-code.md` Q7).
- Method: secondary summaries only. **No Book 4 `.txt` file and no
  `canon/04_book4_core_unlocked.md` copy is on disk in this workspace, and
  the Bannon repo is private** (raw/API fetch returns 404 unauthenticated —
  see `bannon-decisions-clarified.md` method note). Every Book 4 fact below
  comes via `bannon-ottr-promotions-arenas.md` §4 (Book 4), which cites
  `canon/04_book4_core_unlocked.md`. Per-layer detail can only be settled by
  grepping the Book 4 `.txt` files — see §6.
- Rule throughout: **nothing below invents a canon fact.** Anything not in
  the sources is labelled GAP / UNDECIDED / DESIGN-ONLY.

## 1. What is book-grounded — the whole venue in one paragraph

> The Dynasty's **private Island** → **seven-layer walled Labyrinth**
> (each ring guarded by a Masterpiece gatekeeper, **a Key required**) →
> **Tower roof**.
> (`bannon-ottr-promotions-arenas.md` §4, Book 4, verbatim paraphrase.)

That is the complete venue progression as the summaries state it: a linear
gauntlet — Island (entry / Dynasty territory), Labyrinth (seven walled
layers, one ring per layer, gatekeeper + Key per ring), Tower roof (finale).

## 2. The factions and people (book-grounded)

| Entity | Book-grounded fact | Source |
|---|---|---|
| **The Dynasty** | Bk 4 antagonist faction/promotion. Core (Bannon's promotion) vs The Dynasty. Members: **Kray-Z, Ronye, Stan Combs, Edwin Kennedy, enforcer Krusha P** ("real-world-inspired moguls"). | promotions-arenas §4 Bk 4 |
| **The Masterpiece** | Chaotic agents tied to the Dynasty. Four named members: **The Minotaur, The Radiant Child, The Starry Knight, The Surrealist** — described only as **"(famous-painter models)"**. | promotions-arenas §4 Bk 4 |
| **Dynasty Authority** | **Corrupt police faction on the Island.** No leader, size, uniform, or arena named. | promotions-arenas §4 Bk 4 |
| **The Resistance** | **Maime + Finxsse ("twin")**, vs the Dynasty. | promotions-arenas §4 Bk 4 |
| **Shinobi and Jager** | Carefree mercenaries (Bk 4). | promotions-arenas §4 Bk 4 |
| **Warden Jack Slade** | **Runs the Tower / Labyrinth.** He also sets the War Games stipulation (§4). Note: Jack Slade separately runs **The Pit** (Bk 5, Industrial Zone Sector 3, steel cable ropes) — same man, two venues; the sources do not say the roles are the same job. | promotions-arenas §4 Bk 4; §4 Bk 5 / §5 |
| **Stick-Up's cult** | His Slaughterhouse congregation (Bk 4; separate arena `stickup.json` exists). | promotions-arenas §4 Bk 4 |

## 3. The Island (book-grounded, almost entirely unspecified)

- **Book-grounded:** it is **the Dynasty's private Island**; the Labyrinth
  and Tower sit on it; the Dynasty Authority polices it.
- **GAP — everything else:** no island name, location, size, look, accent
  colour, capacity, crowd, entrance, or arena JSON. No weekly show name.
- **Do NOT conflate with:** Shinobi's Island / Neon Olympus (Bk 5,
  `shinobi.json`, SATURDAY NIGHT LEVEL 99, THE CRASH) — a different Island
  under a different ruler (Shinobi/Jaleel, the Admin); nor with WWE 2K26's
  The Island / Orion (2K26 online hub, folded into God Within) — a
  different property entirely. The Dynasty's Island is Bk 4 only.

## 4. The seven-layer walled Labyrinth — what the books say, and the 4-vs-7 problem

### 4.1 Book-grounded facts

- **Seven layers, walled.** "Seven-layer walled Labyrinth."
- **One ring per layer.** The §4 line reads "each ring guarded by a
  Masterpiece gatekeeper" — i.e. each layer contains a ring. The build list
  (§5–§6) calls it "**The Labyrinth's seven rings**" / "seven rings +
  Tower roof War Games". Layer = ring 1:1 is the reading the files
  themselves use, but no source states the 1:1 mapping in so many words —
  treat it as the files' reading, not a quoted book line.
- **Each ring guarded by a Masterpiece gatekeeper, a Key required.**
  That is the whole gate rule as summarised: beat/pass the gatekeeper,
  get/have the Key, advance. No source says what the Key is (physical
  object? title? token?), how it is earned (beat the gatekeeper? find it?
  awarded?), whether one Key opens one layer or all later layers, or what
  happens if you fail.
- **Gatekeeper matches are a format/event**, mapped in the match-types
  lanes to the **Gauntlet queue** (gatekeepers in sequence, each a stage;
  `bannon-matchtypes-other-games-setup.md` §4; `bannon-matchtypes-expanded-wiring.md` §5).
  Status: NOT STARTED, book-canon only, no arena JSON.

### 4.2 The 4-vs-7 discrepancy — DO NOT paper over this

- **Seven layers/rings, but only FOUR Masterpiece members are named**
  (Minotaur, Radiant Child, Starry Knight, Surrealist).
- "Each ring guarded by a Masterpiece gatekeeper" implies seven
  gatekeepers; only four names exist in any accessible source.
- Possible readings (all unproven — do not pick one as canon):
  (a) three further gatekeepers exist in the Book 4 full text but were not
  quoted in the canon summary; (b) only four of the seven rings have a
  named Masterpiece gatekeeper and three have another kind of guard;
  (c) the summary condensed the structure and "each ring" is loose.
- **Exact step that settles it:** grep the Book 4 `.txt` files (see §6).
  Until then, **no gatekeeper may be assigned to any specific layer.**

### 4.3 Per-layer table — the honest version

No source names any layer, orders the gatekeepers, names any Key,
specifies any ring size/shape/ropes, or describes any layer's look or
props. The table below is therefore mostly GAP by design — that is the
finding, not an omission.

| Layer | Name | Gatekeeper | Key | Ring | Look | Props |
|---|---|---|---|---|---|---|
| 1 (outermost) | **UNKNOWN — no name in any accessible source** | **UNASSIGNED** — one of the 4 named Masterpiece, order unknown | **UNKNOWN — no name/type in any source** | **UNKNOWN** — Masterpiece row in build list says FourSided "(undecided)"; no per-layer ring spec | **UNKNOWN** | **UNKNOWN** |
| 2 | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 3 | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 4 | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 5 | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 6 | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 7 (innermost, before Tower roof) | UNKNOWN | UNASSIGNED — pool of 4 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |

Gatekeeper pool (all four, no order, no layer assignment):

| Gatekeeper | Book-grounded fact | GAP |
|---|---|---|
| **The Minotaur** | Masterpiece member; "famous-painter model". | Which painter he models — UNKNOWN. Which layer — UNKNOWN. Look/attire/moveset — UNKNOWN. Do NOT import the Greek-myth Minotaur (bull-headed, centre of the Cretan Labyrinth, slain by Theseus) as book fact — that is real-world myth, design reference only (see §5). |
| **The Radiant Child** | Masterpiece member; "famous-painter model". | Painter, layer, look — all UNKNOWN. |
| **The Starry Knight** | Masterpiece member; "famous-painter model". | Painter, layer, look — all UNKNOWN. (The name evokes Van Gogh's *The Starry Night*, but no source says so — do NOT assert it.) |
| **The Surrealist** | Masterpiece member; "famous-painter model". | Painter, layer, look — all UNKNOWN. (The name evokes Dalí / surrealism, but no source says so — do NOT assert it.) |

Key rule, restated: **a Key is required per ring** (singular "a Key" in
the source line). Key names, Key appearance, Key mechanics: **all GAP**.

**Do NOT conflate the Labyrinth Keys with the Admin Keys.** Book 5's
THE CRASH is a "winner-take-all War Games for the Admin Keys" — different
keys, different book, different event. No source links them.

## 5. The Tower and the Tower roof

- **Book-grounded:** there is a **Tower**; Warden Jack Slade runs the
  Tower/Labyrinth; the venue progression ends at the **Tower roof**; the
  50-person War Games is fought there (§4).
- **GAP:** no Tower name, height, floor count, look, construction, or
  roof dimensions; no statement of how the Labyrinth connects to the Tower
  (stairs? lift? climb?); no roof props.
- **UNRESOLVED — do NOT conflate with the Tower of Babel (Book 2).**
  Book 2 has a **seven-stage Tower of Babel Tournament** (Fatal 4-Way vs
  Atlas, El Toro, Rey Fuego) and a **TLC Scaffold Match atop the Tower**
  vs "The Executioner" (Cain Elias). No accessible source says Book 4's
  Tower IS the Tower of Babel, or that it is a different tower. The Book 4
  summary just says "the Tower". This is a real continuity question for
  the Book 4 `.txt` grep (see §6) — do not merge the two towers in a build
  until it is settled. (Note also the canon summary's own flagged
  discrepancy: Book 4's internal "Master Summary" labels its arc "END OF
  BOOK 3: THE ISLAND ARC" despite the files being named Book 4 —
  `bannon-ottr-promotions-arenas.md` §1.)

## 6. The finale: 50-person "War Games" Tournament Turmoil (book-grounded)

| Field | Book-grounded value |
|---|---|
| Event name | **50-person "War Games" Tournament Turmoil** |
| Book / place in story | **Book 4 finale** |
| Venue | **Tower roof** |
| Structure | **Two rings, one cage** (Warden Jack Slade's stipulation) |
| Headcount | **50 persons** |
| Stipulation author | **Warden Jack Slade** |
| Status in Bannon | **NOT STARTED (book-canon only). No arena JSON. Not a house ring** — an event structure, not a promotion's everyday ring (`bannon-ring-types-assignments.md` §1.5; `bannon-matchtypes-bannon-inventory.md` F2). |

**GAP — not in the books as summarised:** team split (e.g. 25v25 is NOT
stated — do not assume it), entry interval / order, win condition
(pin? submission? surrender? — NOT stated for the book event), whether
it is single-match or tournament-bracket ("Tournament Turmoil" suggests a
tournament wrapper, but bracket shape is unstated), participants/roster,
and any roof on the cage (the book summary does not say roofed or
roofless).

**2K26 reference (NOT book canon — do not present as such):** 2K26's
WarGames type (#13 of 33) is `PinSubmission`, two rings + one cage,
alternating team entries, rule settings `TeamAdvantage` (who enters
first / extra man) and `EntranceInterval` (value pending decode of
`MatchCreatorTables.jsfb`, 73,280 B, Tier 0). The Bannon lanes map the
book event onto that type plus a 50-person tournament wrapper in
`BANNON_UNIVERSE` (`bannon-matchtypes-other-games-setup.md` §4).
**Scale warning (file-grounded):** 50 exceeds every commercial reference
in hand — AKI Rumble queue proves 4–40 entrants, Wrestling Empire's
30-man Rumble is the nearer perf reference. Lanes flag: **prove 30 live
before promising 50**; live play today is 1v1 only
(`bannon-matchtypes-expanded-wiring.md` §5; `bannon-matchtypes-bannon-inventory.md` F2).

**Show format (book-grounded, applies here):** Book 4's own text:
"in this book and all off the top rope books we treat every show and
ple or ppv, even weekly and recurring shows, as full card showcased event
broadcasts with intros, low, mid, high card matches, job era, openers,
and promo and backstage segments." The War Games finale is therefore a
full-card broadcast, not a single-match show.

## 7. What exists in Bannon today vs what is missing

| Item | Status |
|---|---|
| Dynasty arena JSON | **None.** Build list row 19: "No arena — build new." |
| Masterpiece arena JSON | **None.** Row 20: "No arena — build new (painter-gatekeeper Labyrinth rings)", ring FourSided "(undecided)". |
| Dynasty Authority arena | **None.** |
| Labyrinth seven rings / Tower roof JSON | **None.** |
| Dynasty accent colour / capacity / arena shell | **None in any source.** (For comparison, the 17 existing presets all carry an accent, e.g. BANNON `#ff7a1a`, STICKUP `#2a2a2a` — Dynasty has no equivalent value anywhere.) |
| Dynasty weekly show name | **None found.** The books name supercards/tournaments, not weekly TV, for Dynasty. Owner decision if a weekly is wanted. |
| Dynasty show / event | **War Games Tournament Turmoil (Bk 4 finale)** — the only named Dynasty event. |
| War Games engine (2K26 type #13) | Definition + sim only; live multi-man engine not built; entry-queue state machine is the shared build (Rumble/Chamber/WarGames/Gauntlet). |
| Labyrinth gatekeeper matches | NOT STARTED; Gauntlet-queue mapping only. |

## 8. Web reference — design context only, NOT OTTR canon

Searched 2026-11-22. No "seven-layer wrestling labyrinth" exists in real
wrestling — the Labyrinth structure is OTTR book-original. What the web
does give is reference for the two borrowed shapes:

- **WarGames (real world):** created by Dusty Rhodes, Jim Crockett
  Promotions, 1987. Two rings side by side inside one cage; original
  NWA/WCW version had a **roof** (no climbing out / diving off);
  staggered alternating entries (one per team to start, 5 min, then a
  coin-toss advantage, then a new entrant every ~2 min); win originally
  by submission/surrender only, no pinfalls; modern WWE version (NXT
  2017–, Survivor Series 2022–) is **roofless** and allows pinfalls.
  Sources: WWE.com "complete history of WarGames"; Wikipedia "WarGames
  match". Use as the design reference for the two-ring cage; the roof
  question for the Tower-roof War Games is a **design decision** (the book
  does not state roofed/roofless) — note the irony that a roofed cage on a
  Tower *roof* needs an explicit call.
- **Minotaur / Labyrinth (myth):** Greek myth — Minotaur (man’s body,
  bull’s head/tail) dwelt at the centre of the Cretan Labyrinth built by
  Daedalus for King Minos; Theseus navigated it with Ariadne’s thread.
  In Dante, the Minotaur is gatekeeper of the seventh Circle. Reference
  only — the book's Minotaur is a "famous-painter model", not the myth
  creature, unless the Book 4 text says otherwise.
- **Seven / Tower (general):** "seven" recurs in the books (Tower of
  Babel is *seven*-stage, Bk 2; Labyrinth is *seven*-layer, Bk 4) — the
  parallel is observable, not explained in any source. Do not assert a
  deliberate link.

## 9. What must be designed (owner/design decisions, NOT canon)

These are the decisions a build cannot avoid. Each needs an owner call
or an explicit labelled design choice — none may be silently presented
as book fact:

1. **The 4-vs-7 gatekeeper gap** — resolve by Book 4 `.txt` grep first
   (§6). If the text truly names only four, the owner decides: 3 more
   gatekeepers invented, 3 layers unguarded / differently guarded, or
   4 gatekeepers covering 7 layers some other way.
2. **Layer names, order, and gatekeeper→layer assignment.**
3. **Key names, appearance, and mechanics** (won by beating the
   gatekeeper? found? one Key per layer or one master Key?).
4. **Which painters** the four Masterpiece model (and their looks,
   attires, movesets, ring presentation).
5. **Per-layer ring spec** (size, shape, ropes — FourSided undecided in
   the build list; nothing per-layer), **look, lighting, walls, and props**
   (wall height/material, gates/doors, torches, paintings, maze corridors
   between rings — all undesigned).
6. **Island look, Tower look/height, Tower-roof dimensions and props,
   and how you travel Island → Labyrinth → Tower roof.**
7. **Dynasty branding:** accent colour, logo, tron, apron, arena shell,
   capacity — none exist.
8. **War Games specifics:** team split, entry interval/order,
   win condition, roofed vs roofless cage, 50-person live-vs-sim scope
   (prove 30 first), tournament bracket shape.
9. **Tower identity:** Book 4 Tower vs Book 2 Tower of Babel — same or
   different (settle by text grep, not by assumption).
10. **Dynasty weekly show name** (if a weekly is wanted at all).

Design guidance that IS file-grounded (not canon, but the lanes'
established approach): build the Labyrinth as **one arena with seven
ring stages + a Tower-roof arena** (two rings + one cage as a freely
placeable arena part on extracted cage geometry); drive gatekeeper
progression with the **single entry-queue / Gauntlet state machine**
shared by Rumble/Chamber/WarGames/Gauntlet; keep Dynasty Authority as
ambient/police presence, not a separate ring brand, unless the owner
wants a faction show.

## 10. Exact step that settles the gaps (no owner action needed)

From a machine with a Bannon checkout (or the Drive folders holding the
`.txt` books), over `Off The Top Rope Book 4_ Core Unlocked.txt` +
`pt 2.txt` (and `canon/04_book4_core_unlocked.md` if reachable):

```
grep -in -E "labyrinth|seven|layer|gatekeeper|masterpiece|minotaur|radiant|starry|surrealist|key|tower|warden|slade|dynasty authority|war games|tournament turmoil" <book4>.txt
```

Then record, with file + line per fact: (a) each layer's name/order;
(b) each gatekeeper's layer and painter model; (c) each Key's name and
how it is earned; (d) whether the Tower is the Tower of Babel;
(e) War Games team split, entry order, win condition, roof. Anything
that grep does not return stays GAP and goes to the owner as a design
decision under §9 — it must not be filled from the summaries.

## Sources

- `~/workspace/bannon-ottr-promotions-arenas.md` §4 (Book 4), §5–§7 —
  sole source for all Book 4 Labyrinth facts; build list rows 19–20.
- `~/workspace/bannon-decisions-clarified.md` §4 Q7; `bannon-decisions-answered-from-code.md` Q7 — build order (Labyrinth first).
- `~/workspace/bannon-matchtypes-bannon-inventory.md` F2 (War Games 50-person), §4 formats; `bannon-matchtypes-expanded-wiring.md` §1 #13, §5; `bannon-matchtypes-other-games-setup.md` §4 (Labyrinth gatekeepers, War Games) — engine mapping, NOT STARTED status, scale warning.
- `~/workspace/bannon-ring-types-assignments.md` §1.5 — War Games as event structure, not a house ring.
- `~/workspace/bannon-2k26-show-universe-island.md` §4.2 — Dynasty has no show; Island-fold-in is 2K26's Island, not the Dynasty's.
- Web 2026-11-22: WWE.com WarGames history; Wikipedia "WarGames match", "Minotaur" — design reference only.
