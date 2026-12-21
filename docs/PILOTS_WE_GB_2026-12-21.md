# Pilots lane 1/4 — Wrestling Empire + Gang Beasts (2026-12-21)

Owner yes Dec 21 03:21/03:22: run Bannon code in all clones; all owned-game
files/code wired where needed, fix broken, audit really look, no guessing,
source-file evidence for every wire. Base: Bannon-game main `c5c8640`.
Zero downloads in this lane. Zero deletions. Rainbow crowd unchanged.
Models stay clean every frame; nothing here deforms a model.

## Wrestling Empire — logic pilot, wired where file-proven

Evidence: `assets/data/wrestling-empire/main_census.json` (UnityPy 1.25.4,
52 main-data files, 19,453 objects; `docs/WE_MAIN_SYSTEMS_2026-12-15.md`).
Re-audited Dec 21, arithmetic exact: object-type sum = per-file sum =
19,453; AnimationClip 67, all sample_rate 30, all wrap_mode 0.

**Audit correction (broken shorthand fixed):** "238 classes" is wrong as
stated. The census holds 238 Assembly-CSharp MonoScript *entries* with
duplicates (Player x35, Promo x15, Friends x6, Match x4, ...); unique class
names = **146**. Census file itself unchanged (zero deletions); correction
recorded in `assets/data/wrestling-empire/logic_pilot.json` (generated from
the census, sha256-pinned, gate-recomputed — no transcribed numbers).

File-proven structure wired into `src/modules/BANNON_WE_LOGIC_PILOT.js`
(Node-safe, `selfTest()`, same pattern as `BANNON_MENDO_*`):

- Paired slots Execute01–11 + Execute13 / Receive01–11 + Receive13.
  Index 12 absent on both sides; reason **UNKNOWN**, pilot refuses slot 12.
- Standard00–13 solo slots; Assist11 the only assist slot.
- Crowd/sign frame clips catalogued as presentation only (rainbow crowd
  untouched, not applied). "Take 001" x22 meaning UNKNOWN, never assigned.
- Logic classes present by name: Match, Anims, Character(s), Roster,
  Contract, Progress, SaveData, SaveSystem, World, Weapon(s), Costume,
  Taunt, Chain. Names are file-proven; internals are NOT held, so no WE
  AI weights / reversal probabilities / timings are claimed. Caller must
  supply the slot; the pilot never guesses a selection weight.
- WE clips are slot-structure reference only, never a Bannon animation
  source (fidelity far below 2K26/Tekken).

Not held / next extraction: MonoBehaviour field values, AnimationClip
curves, DefaultData decode (1,316,207-char BinaryFormatter SaveData).

## Gang Beasts — held-material census + ready-to-run extraction

Evidence: `git ls-tree` at `c5c8640` — **0 Gang Beasts paths in this repo**
(only unrelated chain_wizard_gang / Gangrel hits). Held elsewhere per
`docs/evidence/inventory-dec21/steam/manifest.json`: alt-sources raw Unity
v1.27, 204 files / 1.313 GB, unextracted; physics params, joint/grab
values, stage prefabs, rig colliders all missing. Route on record: IL2CPP,
MelonLoader v0.7.5 + CementSource v4.6.2 + GBMDK (Unity 2021.3.33f1) +
AssetRipper. No GB value is invented or borrowed from memory.

Landed: `assets/data/gang-beasts/held_census.json` (exact held state),
`assets/data/gang-beasts/census_schema.json`, and
`tools/pilots/gang_beasts_census.py` — ready to run against the held copy
when mounted: stdlib inventory by default (zero downloads, objects=null =
UNKNOWN, never 0-by-guess), `--unitypy` object census when UnityPy is
already installed, physics values only per-object with file + path_id +
FILE-PROVEN. Entries-vs-unique MonoScript counts kept separate (WE lesson).

ESTIMATE labels preserved exactly: all 8 surfaces in
`BANNON_MENDO_SURFACES.js` stay ESTIMATE, reversal/variant numbers stay
OURS/CREATED, until a value is read from a held file and relabelled
per-value with citation. Jelly/soft-body deformation never on Bannon
models — GB is joint-drive / grab-struggle / limp-transition parameter
reference only.

## Gate

`python3 tools/pilots/pilots_gate.py` — 11 checks, all PASS Dec 21:
census arithmetic, 238=146 correction, paired-slot structure,
logic_pilot.json recompute+sha, module selfTest under node, GB held state /
schema / tool fixture (objects=null), ESTIMATE labels intact (8 surfaces).

## Defects named (not hidden)

- WE slot 12 absence unexplained in files; "Take 001" x22 unidentified.
- WE logic values not held — pilot structure only, thresholds OURS.
- GB extraction not yet run: held copy is not in this repo/machine path;
  tool + schema are ready, census run is the next step when mounted.
- This lane adds no in-match visual change; playable-match defects (orbit
  proof rerun, controls layout, helper elbow crush 0.813) belong to the
  parallel lanes and are untouched here.

## Addendum Dec 21 — full-tree audit correction (pilot v2)

Pilot v1 understated held WE material. Full `assets/data` audit found WE
move tables already in repo, now wired into the pilot module
(`validateMoveTable` / `moveById`) and gate-checked:
`assets/data/we/moves.json` 387 moves, ids 208–1366 unique, defaultRange
8.0, 40 with range field (source as stated in file: WE v1.77 move database
decompiled from Assembly-CSharp.dll); `assets/data/godwithin/we-v180-moves.json`
6 further v1.8.0 ids (369, 370, 442, 669, 670, 671) absent from moves.json.
Total known WE move ids = 393. `assets/data/cpu_logic/*` is Fire Pro-model
with Bannon percentages — not WE, excluded. Still not held: WE AI selection
weights, reversal probabilities, MonoBehaviour values, clip curves.
Gate now 15 checks.
