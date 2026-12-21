# Full owned inventory beyond the 12 titles — Bannon registry (2026-12-21)

Owner Dec 21 13:54 CST: way more than 12 titles across Xbox, Steam and
physical — get all needed, wire working. This registry extends
`docs/evidence/inventory-dec21/` (landed c5c8640; the 12-title pass) and
replaces nothing. Base checked: Bannon-game main
`e015e1940aaec4c49cbc99ff1eeda5335da8164a`, tree 20,032 paths, held counts
below are tree path counts measured this pass (file-present, not play proof).

**Owned is not in hand.** Every record separates verified-owned /
physical-mentioned / repo-implied, and held vs missing. Exact titles only;
unknown stays unknown. No game files, passwords or keys in this registry.

## Where the full library was found (no browser needed for this part)

- **Steam, 88 entries**: `mhvnsnt/steam-games-list` `STEAM_LIBRARY.md`,
  owner-pasted 2026-11-19 from his own library page (56 played with
  playtimes + 32 owned/no-playtime). Plus 3 $0 claims Dec 20 (Gladio and
  Glory, Brawlhalla, Half Sword Tech Demo) = 91 records. The Nov 19 list
  contains 1 placeholder entry ("Game Migrated to Another Steam Page"), so
  87 named + 3 claims = 90, matching the verified vil3m 90 licenses
  Dec 21. That reconciliation is an inference, labelled as such.
- **Xbox verified**: WWE 2K26 Monday Night War + Season/Ringside Passes 1-6
  + Street Fighter Elite Pack, GTA VI Ultimate, UFC 6 Ultimate (Dec 21
  broadcast), WWE 2K25, WWE 2K24 Forty Years. Game Pass Ultimate active to
  Jan 12, 2027 (subscription, not ownership). Series X, no PC/disc route.
- **Owner-stated, unenumerated**: "owns 2K26 and ALL earlier 2K games on
  Xbox" (owner correction 2026-11-19, recorded in steam-games-list). The
  chain there names 2K23 explicitly; earlier titles are NOT enumerated
  anywhere found and are not invented here.
- **Physical-mentioned**: AEW Fight Forever (Xbox), GTA V (disc),
  No Man's Sky (physical + Game Pass). "Many physical games" beyond these
  is owner-stated; the shelf list is a browser/owner ask below.
- **Repo-implied (15)**: teardown/mod repos imply a title was studied or
  material held — NOT ownership proof. Persona 5, Pokemon HGSS, Pokemon
  BW2, Fallout: New Vegas, Yakuza Kiwami, Dead or Alive 4, WWF No Mercy,
  WWE WrestleMania XIX, Def Jam: Fight for NY, Tekken 3, LSD: Dream
  Emulator, VPW2, Human Fall Flat, Endorphin Learning Edition 2.7.1,
  Exanima (owner-claimed free source, unlocated — unverified).

## Counts by category

| Category | Count |
|---|---|
| Steam records (88 Nov 19 entries + 3 Dec 20 claims) | 91 |
| Xbox records (5 verified + 2K23 owner-stated) | 6 |
| Physical-mentioned | 3 |
| Repo-implied (not ownership proof) | 15 |
| Bannon wiring queue (priority < 9, real target) | 28 |

## Wiring wins already file-proven in tree (register, then wire)

These need no download and no browser: the material is already in
Bannon-game, this registry is the map that was missing.

1. **WWF No Mercy — 1,624 tree paths** and **VPW2 — 398 paths**: biggest
   held wrestling banks after 2K26; wire as named banks beside
   `assets/moves/2k26/`, file-given names, clean-model gate.
2. **Toribash — 114 paths** incl. `assets/audio/toribash/*.wav`, plus
   ToriLLE GPL in M-Endorphin: joint-control reference is held, wiring
   proof in the match is the gap.
3. **Gang Beasts census already in tree**
   (`assets/data/gang-beasts/held_census.json`): parameter extraction from
   the held v1.27 install replaces ESTIMATE labels in M-Endorphin
   surfaces/variants only where file-proven.
4. **Human Fall Flat catalogue held**
   (`assets/data/human-fall-flat/catalogue.json`): grab/positioning
   reference for M-Endorphin; ownership still to verify.
5. **Overgrowth anim-code bundle held**
   (`top-rope/assets/bundles/overgrowth/overgrowth_anim_code.zip`).
6. **Def Jam waza index + parts catalogs held**
   (`assets/moves/def-jam-waza-index.json`, defjam CATALOG.json x2);
   **WMXIX parts/skeleton held** (24 paths, `wmxix-skeleton-70.json`).
7. **2K23 models held** (9 paths, 3 GLBs) — the chain link the 12-title
   pass missed entirely.
8. New Steam wrestling/physics titles now on the queue with exact routes:
   Drunken Wrestlers 2 (7.5 hrs), Pro Wrestling X, TRAUMA Pro Wrestling,
   Toribash Next, Half Sword Tech Demo, Gladio and Glory — all
   census-first from the readable own Steam install, format from files,
   never guessed.

Top of the queue is unchanged from inventory-dec21 and still correct:
2K26 bf01 (biggest unblock, unreadable Xbox copy), TEKKEN 7 held banks
(fastest win, wiring only), 2K19/2K22/2K25 readable-bank fallback.
Full per-title need/held/missing/route/target: `steam.json`,
`xbox-and-physical.json`, `repo-implied.json`, `wiring-queue.json`.
Gate: `validate_registry.py` (counts, category separation, no dupes).

## Browser inventory still needed from parent (signed-in, exact)

1. FULL Xbox library title list, all accounts ("more Xbox accounts/games"):
   exact titles + editions/packs, incl. every earlier WWE 2K title behind
   "ALL earlier 2K games on Xbox" and the AEW Fight Forever edition.
2. FULL Steam re-check, account vil3m (90 licenses Dec 21) vs the Nov 19
   88-entry list: confirm the 3 Dec 20 claims, resolve the placeholder
   entry, list anything added/removed since Nov 19.
3. Game Pass Ultimate catalogue sweep (to Jan 12, 2027) for
   wrestling/fighting/physics titles — labelled subscription, not owned.
4. Physical shelf list from owner: exact titles/platforms beyond AEW
   Fight Forever, GTA V disc, No Man's Sky.
5. Ownership check for the 15 repo-implied titles before any owned claim.

## Laws carried

Source-exact first, physics on top; models clean every frame, gate FAIL
never progress; 2D is 2D (Fire Pro/Brawlhalla reference only, never 3D
models); rainbow crowd kept; collar-and-elbow lockup from 2K26 +
M-Endorphin pairing; Iron Knuckle Punch/Chokeslam untouched.
