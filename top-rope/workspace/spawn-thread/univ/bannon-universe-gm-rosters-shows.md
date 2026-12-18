# Bannon Universe / GM Mode / Rosters / Weekly Shows — Bannon first, WWE kept as extras

Owner order: use all the weekly shows, all the branding, all the stuff already made, all the books. The books set up the base rosters (who goes to what roster) and the general managers. Use the actual WWE 2K26 Universe mode code and GM mode code and roster code and how it works. Make show images / show logos at 2K's measured aspect ratios. Leave WWE logos/images/creation stuff in there as extra options — do NOT delete them. Our stuff at the forefront, theirs as extras.

Record saved 2026-11-23. Working dir: `~/workspace/bannon-universe-gm-rosters-shows/`

## 1. Headline

- **Weekly shows named in the books: 9** (not 7). The 7 Book-5 shows verify verbatim, plus UNLOCKED (Wed, The Core) and CIPHER (Fri, JPCW).
- **Named GMs: only 2 people in all 17 TXTs** — Cody Callahan (UNLOCKED/The Core) and Hall Nighter (Island booking, no weekly show). 8 of 9 weeklies have NO named GM.
- **Rosters fully named: 0 of 17 brands.** Best is JPCW (16 named). 86 book-named people total, all era-pinned partial.
- **Show images/logos made: 72/72** — 7 weeklies × 3 + 17 brands × 3, PIL-verified, eye-checked. No WWE files touched, deleted, or overwritten.
- **Bricks built: 3** (Universe, GM Mode, Rosters) + 1 JSON registry. Tests: **50 passed, 0 failed**, node --check clean.
- **Live / merged: nothing.** Workspace drafts only — no branch, no PR, no append, no deploy.

## 2. Weekly shows (9, book-verified)

| # | Show | Day | Brand | GM | Book citation |
|---|---|---|---|---|---|
| 1 | MONDAY NIGHT NWC | Mon | NWC | GAP — Manager, not GM | Book 5 Act I |
| 2 | WEDNESDAY NIGHT SLAUGHTERHOUSE | Wed | STICKUP | GAP — Manager, not GM | Book 5 Act I |
| 3 | FRIDAY NIGHT JPCW (JPCW SHOGUNATE) | Fri | JPCW | GAP — Manager, not GM | Book 5 Act I; "JPCW SHOGUNATE" is the book text |
| 4 | SATURDAY NIGHT LEVEL 99 | Sat | SHINOBI | GAP — Manager, not GM | Book 5 Act I |
| 5 | SUNDAY NIGHT CORE UNLOCKED (PIRATE FEED) | Sun | BUC | GAP — Manager, not GM | Book 5 Act I |
| 6 | MONDAY NIGHT IRON | Mon | IRONDOJO / Iron Directorate | GAP | Book 5 fuller variant only (`Level_99__1_`, 8,421 lines) |
| 7 | WEDNESDAY NIGHT VOGUE | Wed | HOLLYWOOD / The Gallery | GAP | Book 5 fuller variant only |
| 8 | UNLOCKED | Wed (premiere) — conflicts, see §6 | The Core | **Cody Callahan** — the only weekly with a named GM | Bk4 |
| 9 | CIPHER | Fri | JPCW | GAP | Bk3 |

Notes: JPCW: Zero Hour is a PPV, not a weekly. AWE has an unnamed weekly broadcast (Bk2:283). The five Book-5 shows have Managers + Executive Liaisons, never a "General Manager" — a distinct job title in the books' own words. Kennedy's offer to be GM was refused on the spot.

**10 brands still lack a weekly name:** AWE, BANNON, LUCHA, RISING, MAPLE, SANDLOT, OCTAGON, LEGACY, NETFED, PROVING — or 9 if BANNON claims UNLOCKED (books support it, repo's BUC mapping disputes it — owner call, §6). Sandlot and NetFed have **zero hits** in any book TXT. "Maple"/"Rising Sun"/"Octagon" hits are finisher names or a flashback heading, not brands. "Proving Ground" hits are Kennedy's "Sovereign Proving Ground", a different thing.

## 3. Rosters + GMs from the books

Full per-show/brand tables with file+line citations: `bannon-universe-gm-rosters-shows/rosters-from-books.md` (454 lines, ~38 KB). Nothing invented; every gap flagged GAP.

- **GMs named: 2.** Cody "Corduroy Kid" Callahan — GM of UNLOCKED/The Core, also "GM of the underground sector". Hall Nighter — becomes GM of the Island's booking after Team Nighter wins; no show/brand named.
- **Rosters: 0 fully named.** Partial era-pinned: AWE 13, JPCW 16, NWC 10, STICKUP 5, BUC 4, LUCHA 7, IRONDOJO 7, HOLLYWOOD 5, PIT 3; SHINOBI groups-only ("Buffed Elite", "Ninja Faction"); 7 brands zero book presence. The Core's UNLOCKED roster is never enumerated at all.
- **86 book-named people**, all `rosterAssignment: TBD` pending an era snapshot (Bk3 / Bk4 / Bk5-Act-I / Bk5-post-Crash / Bk5-pt2). 13 people are on two-plus rosters (timeline moves — Finxsse, Chainmail, Stick-Up, Machine Tiger, Iida, Pablo, Cain Elias, Saito, Cody, etc.). Universe mode must pick an era snapshot; the bricks refuse to sim/assign without one.
- **Championships: 12 named.** Full JPCW 7-title table (Bk3:66–72) with in-book revision (Ch. 4 replaces Iida→Machine Tiger for Openweight, Arashi→Finn Mac for Cruiserweight); AWE World Heavyweight lineage Bannon→Zenith→Executioner→Bannon; Unified Title (Saito), Level 99 title (unnamed, Shinobi), Mayan Title Belt (explicitly "not a title… it is a Key"). No titles named for NWC, Slaughterhouse, Core, Iron, Vogue, Hollywood, Lucha, or the 7 zero-presence brands.
- **Caveats:** Book 5's short draft (1,912 lines) ends before Ch. 45–46, so Iron/Vogue exist only in the fuller `Level_99__1_` variant — citations use file tags to distinguish variants. Directory holds 20 files; 17 narrative/reference TXTs searched (41,404 lines); `story-mode-grep.txt` and `match-candidates.txt` are derivative outputs, the Claude-feedback file is not a book. Two citations are ranges, not exact lines (Ch. 45 Noise membership, Bk5(1):7247–7364). Cast file's "41 characters" claim does not reconcile (Finxsse listed twice).

## 4. Show system wiring (draft bricks)

All in `bannon-universe-gm-rosters-shows/`:

- `BANNON_SHOWS_WIRING.json` (89 KB, valid JSON, verified this run) — single source of truth: 9 weeklies, 10 TBD slots, 21 book event shows, 18 brands, 2 confirmed GMs, 7 managers, 86 book-named people, 12 named championships, MyGM 30-table structure, UNI_Action registry, WWE extras, 21 gaps.
- `BANNON_UNIVERSE.html` (79 KB) — `window.BANNON_UNIVERSE`: weekly shows, 19-field show profiles, booking, rivalries via UNI_Action, draft (max 8), sim (refuses while roster is TBD).
- `BANNON_GM_MODE.html` (78 KB) — `window.BANNON_GM_MODE`: MyGM 30-table structure, 50-week season, confirmed GMs + managers, budget (refuses), draft, season start (refuses with blockers).
- `BANNON_ROSTERS.html` (75 KB) — `window.BANNON_ROSTERS`: roster data model, era-pinned partial rosters, `assignPerson` refuses without an era snapshot.
- `WIRING_NOTE.md`, `build_bricks.py` (regenerates all three bricks from the JSON), `apply_lane1.py` (idempotent Lane 1 patch), `test_bricks.cjs`.

**Tests:** `node test_bricks.cjs`: **50 passed, 0 failed**; node --check clean on all three bricks' extracted scripts. Verified: Bannon-first ordering, 19-field profiles, rivalry accepts only the 5 named UNI_Actions and refuses others citing the 162 unnamed, draft allows exactly 8 then refuses the 9th, sim/budget/season/assignment all refuse rather than invent, `pickGM` assigns Cody only to UNLOCKED.

**Bannon-first ordering** (`bannonFirst: true, wweExtras: true`) throughout. WWE kept as extras, never deleted: 29 decoded Universe shows (only 4 names in hand), 167 UNI_Actions (5 named), MyGM 30 tables (20 named), 479 stars (0 names in hand), 40 teams (0 names in hand).

**Correction made mid-run:** Lane 2's first pass listed 10 brand owners as "GM candidates"; Lane 1's grep proved the books never call any of them GM. Registry, bricks, and tests were rewritten to Lane 1 (`apply_lane1.py`); the wiring note documents the correction.

## 5. Show images / logos (72/72)

In `bannon-universe-gm-rosters-shows/images/` (new directory; no WWE files touched):

- **7 weekly shows × 3 = 21** in `shows/`: each with full show name + book slogan verbatim.
- **17 canon brands × 3 = 51** in `brands/`: BANNON first, then BUC, AWE, JPCW, NWC, LUCHA, RISING, MAPLE, IRONDOJO, SANDLOT, OCTAGON, LEGACY, NETFED, PROVING, STICKUP, HOLLYWOOD, SHINOBI — canon palette + tagline each.
- **Index:** `images/INDEX.md` lists every file, ratio, 2K use, palette, tagline/slogan, TBD items. Builder: `build_show_images.py` (re-runnable); QA: `verify2.py`. Contact sheets: `contact-sheet-logos.png`, `contact-sheet-wordmarks.png`, `contact-sheet-show-images.png`.

### Ratios (2K-measured)

| Type | Canvas | Aspect | Where 2K uses it |
|---|---|---|---|
| Logo | 512×512 | 1:1 | Registry logo slot 200xx; menu tile / Create-An-Image logo; mat-centre composite; turnbuckle pads. Transparent corners, dark disc backing. |
| Wordmark | 2048×512 | 4:1 | Bannon-defined horizontal lockup; apron family (apron canvas 1024×256 is 4:1; wordmark is the 2× lockup) |
| Show image | 1024×512 | 2:1 | Titantron / mini-tron / stage wall / stage panel canvas, and arena banner |

Correction: the wordmark (2048×512, 4:1) is NOT the titantron size — the titantron canvas is 1024×512 (2:1). The show image is the titantron/banner art. Other measured ratios (apron 1024×256, mat 1024×1024, posters 1024×1536, crowd signs 1024×1280) belong to other surfaces and were not used here.

### Method + verification

- Deterministic PIL vector-style text art (DejaVu Sans Bold), not AI generation — exact pixel sizes by construction, logo/wordmark/banner art only, no AI wrestler faces, no renders. This deliberately avoided the media-generation HTTP 429 rate limit that stopped earlier branding lanes.
- **PIL verification: 72/72 PASS** — exact target size, correct mode, non-blank (luminance std 54–84), canon accent present in every file, saturated-colour pixels present in every file.
- **Eye check:** all three contact sheets inspected — all names/taglines/slogans legible, including the longest (WEDNESDAY NIGHT SLAUGHTERHOUSE, FRIDAY NIGHT JPCW's full slogan). Two defects found and fixed in a rebuild: long monograms (HOLLYWOOD, IRON DOJO) now vertically centred; dark-navy JPCW show accent (#2c3e78) small text lightened toward white (same hue) when accent luminance < 70 — bars/rings keep the exact canon hex.
- Grey canon brands (IRONDOJO #8895a5, PROVING #7f8c8d, MONDAY NIGHT IRON): background gradient and logo inner ring use a saturation-boosted tint of the same hue so the art doesn't read as flat grey; bars/rings/text accents stay exact canon hex. No grey/untextured images.

### Still missing (images)

- 10 brands with no weekly show name — brand art only; weekly names need owner/books (NETFED/PROVING/SANDLOT already flagged GAP).
- The 6 canon companies: names + palettes still pending from the owner — no art made.
- Other surfaces (apron, mat, floor/wall, barricade, posters, crowd signs, pads, announce table) live in the 20-surface packs under `~/workspace/bannon-branding/` (137/340 there); nothing here duplicates or overwrites that work.
- Registry slot IDs (200xx/201xx/202xx) not assigned to these files — wiring into `bannon_show_images.json` / `arena_reskin.ts` is follow-up work.

## 6. Owner calls owed (do NOT guess)

1. **Era snapshot for rosters** (Bk3 / Bk4 / Bk5-Act-I / Bk5-post-Crash / Bk5-pt2) — sim/season cannot run until one is picked; 13 people are on multiple rosters across eras.
2. **GMs for 8 of 9 weeklies** — books name none; Managers/Show Runners are a separate role in the books.
3. **BUC vs BANNON for Sunday / UNLOCKED** — books support BANNON claiming UNLOCKED; repo's BUC mapping disputes it.
4. **UNLOCKED day conflict** — Wednesday per its premiere, but "Friday Night. UNLOCKED." at Bk4(1):759.
5. **NWC "Covenant" vs "Cult"**; **Solari-vs-Guardian** tag-partner naming; plus the 5 Story Mode owner questions from `bannon-story-mode.md` §5.
6. **Weekly names for the 10 GAP brands**; **6 canon companies' names + palettes**.

## 7. Still blocked / not done

- **Rosters: 0 fully named** — no brand has a complete weekly-show participant list.
- **162 UNI_Action names, 25 Universe show names, 10 MyGM table names, 40 team names, 479 star names** — decoded in repo JSONs but not read in this workspace (no repo checkout here); read them from the repo, don't guess.
- **Repo-wide:** Tier 0 brick is in none of the three append scripts and Tier 0 JSON dirs are in neither deploy list; nothing from the 2K26 pull is merged into `muse/web-upgrade`; live play is 1v1 only; two show creators unmerged; 19-field `.showprofile` order unverified against the repo parser.
- **These bricks are workspace drafts** — no branch, no PR, no append, no deploy, nothing live or merged.
