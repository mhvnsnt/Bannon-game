# BANNON_DIVING_FINISHERS — wiring spec (draft brick)

Date: 2026-11-22. Status: **DRAFT — not live, not merged, not appended
to `BANNON_v150.html`.** Brick: `BANNON_DIVING_FINISHERS.html` in this
directory (`node --check` clean; see §6 for the check + headless harness).

Owner direction, 2026-11-22: Swanton off a ladder / through a table, off
the turnbuckle, off the top or middle rope as a finisher, dive through
the springboard, finisher off a ladder through a table, off the
Elimination Chamber, off the top of the cage — into people, just like
old games — and **NEVER default to a generic move when a finisher is
triggered from those spots**. Anything else not named also counts.

Research grounding: `~/workspace/bannon-removed-features.md` §0/§1a.

**CORRECTION 2026-11-22 (owner): do NOT claim cage-top finishers are freely selectable in 2K.**
Off a steel-cage top and off an Elimination Chamber pod, 2K forces a generic body splash /
diving attack on the ATTACK button (2K19 controls: 'Dive From Chamber', 'Dive From Pod',
'Dive From Cell' are all X / Square, NOT R2+X finisher; 2K17 skills 'Steel Cage Daredevil' /
'Elimination Chamber Daredevil' are diving attacks gated by Top Rope Diver skill, not a finisher
slot). Off HIAC cell top it is whatever move is on that attack button — still NOT your finisher.
A finisher MOVE happening off the cell (Ledge Finisher, certain wrestlers, R2+X prompt at the
edge, 2K24) is a narrow per-wrestler prompt, NOT free choice of YOUR finisher (Swanton etc.)
off cage top / Chamber pod / cell top. That freedom is exactly what Bannon must wire; it is the
point, not something 2K already gives you. The earlier headline in bannon-removed-features.md
('finishers off the cage were NEVER removed') is corrected by this note: the SPOT survived,
the FREE CHOICE of finisher did not.

The diving finisher off a ladder (L2: Frog Splash / Swanton / Super
Stomp / RKO off the ladder, incl. through a table) was last in WWE 2K20,
absent 2K22–24, **returned in WWE 2K25** — wire the 2K25 form. It is a
different move from the paired Ladder Finisher on the ladder (L3,
present 2K25) and from non-finisher Ladder Daredevil dives (L4, present
2K25); do not collapse them. Cell-top finishers (L8 Ledge Finisher,
verified 2K25 as a narrow per-wrestler R2+X prompt at the edge — NOT free finisher choice, see
correction above); cage-top *finisher* choice is NOT in 2K (L10) — a gap Bannon must wire,
not a proven removal. The Break-Out
Finisher (L6, throw through the cage wall = instant cage win, last
2K20, never returned) is a **different brick** — a throw, not a dive —
and is not wired here.

## 1. What the brick is

`window.BANNON_DIVING_FINISHERS`, pure logic, no DOM / THREE / Rapier
dependency (same pattern as `BANNON_MATCH_ENGINES.html`). It takes
fighter objects and callbacks from the caller, so it can be tested
headless before any live wiring.

Public API:

| Function | What it does |
|---|---|
| `listLaunchSpots()` / `registerLaunchSpot(id, def)` | Registry (§2). Open — new spots are added, never silently mapped onto a named spot. |
| `resolveFinisher(attacker, spotId, opts)` | **The core guarantee.** Resolves the attacker's OWN finisher slot + decoded clip for this spot. Refuses (with `fallback:'none'`) instead of playing a generic dive. |
| `genericDive(attacker, spotId)` | Separate, explicitly-called path for NON-finisher dives (L4). Never called from a finisher trigger. |
| `selectTarget(attacker, opponents, landingPoint, opts)` | Nearest grounded opponent first; airborne only for catch-type archetypes (RKO, L17). No target = refuse, never dive into empty space. |
| `tableBreakCheck(target, tables, spotId)` | Through-table FLAG only. Break threshold is pending-decode; the engine resolves the break once decoded. |
| `divePhases()` / `impact(resolved, target, tableCheck)` | `launch → airborne → impact → landing → pinPrompt`. Damage, fall duration, impact frame, height, pin window are all `null` (pending-decode). |
| `afterDiveWinCheck(matchType, impact)` / `pinAfterDive(matchType, impact)` | Win-check hooks (§4). Delegates to the live engine / `BANNON_MATCH_ENGINES`. |
| `applyDecodedRules(decoded)` / `applyDecodedClips(clips)` / `applyDecodedHeights(heights)` | Intake for the A1 / bank-search landing lane. Only fills slots the decode actually earns. |
| `setEnabled(on)` / `status()` | `localStorage` flag `bannon_diving_finishers_enabled`; status lists live blockers. |

### The never-generic rule, stated once

`resolveFinisher()` refuses in exactly three cases, and in all three
the caller must hold / prompt / cancel — it must **not** play a generic
dive:

1. Attacker has no finisher slot for this spot.
2. Attacker has no finisher stock left (`finisherStocks <= 0`, when
   the engine supplies stocks).
3. No decoded clip ID for this finisher from this spot
   (`finisherClipId` null — no ladder/cage finisher clip is in hand
   yet; see §5).

An archetype label (e.g. `swanton`) is **not** a clip. A null clip is a
refusal, not a stand-in animation.

## 2. Launch-spot registry (12 entries)

| Spot id | Geometry today | Climb system | Through-table? |
|---|---|---|---|
| `ladder` | Extract-pending — `ladder_stock` (`BANNON_WEAPONS_2K26`, bakedfiles bf01/02/03); TLC 2009 `.cak` | ladder-climb (`BANNON_CAGES` tlc / `BANNON_MITB` shape; live climb blocked on multi-man) | Yes |
| `turnbuckle` | Live — `BANNON_RING_2K` ring kit (PR #351) | turnbuckle-climb (engine; pending playMatch tick hook) | No |
| `top_rope` | Live — ring kit | rope-climb | Yes — only when target is on/over a table at ringside |
| `middle_rope` | Live — ring kit | rope-climb | Yes — same rule as top rope |
| `springboard` | Live — ring kit ropes; springboard state is engine-side | springboard (run-up, no climb) | Yes — when target/table line up; gating pending `MatchCreatorTables` decode |
| `chamber_pod_top` | Extract-pending — `BANNON_CAGES` elimination_chamber (`Rev_Free_Pack_2026.cak`, 532,799,912 B, profile slot 183) | chamber-climb via `BANNON_CAGES.chamberPodOpen` | No |
| `chamber_top` | Extract-pending — same Chamber `.cak` | chamber-climb (needs extracted Chamber GLB) | No |
| `cage_top` | Extract-pending — `BANNON_CAGES` steel_cage (stock cage in bakedfiles, no file in hand) | cage-climb (fight-on-top; blocked on geometry + multi-man) | Yes — target on a table below (announce-table line, L8 family) |
| `cell_top` | Extract-pending — `BANNON_CAGES` hell_in_a_cell (`RedWolf_5_HIAC09.cak`, 75,634,723 B, profile slot 905) | cell-climb (fight-on-top; needs extracted cell GLB) | Yes — incl. through announce table (Ledge Finisher, L8) |
| `apron` | Live — ring kit apron | apron-climb (superplex family, L14) | Yes — through a table if one is placed at ringside |
| `barricade` | Extracted — `barricade_modern_led.glb`, 10,537,400 B / 48,448 tris (bakedfile01.cak) | barricade-climb (engine; pending tick hook) | Yes — when a table is set between barricade and target |
| `ladder_bridge` | Extract-pending — ladder + ring geometry (bridge = ladder laid across ring/apron) | ladder-climb (bridge placement via ladder weapon entry) | No |

Heights are `null` on every spot. Launch height is derived from the
extracted GLB / live ring **at load** (`applyDecodedHeights()`), never
hardcoded — no height is published anywhere for these spots.

**Catch-all ("anything else not named also counts"):** `resolveFinisher()`
accepts an unregistered spot id anyway and routes it to the finisher,
flagging `unregisteredSpot:true` so the geometry/climb gap is visible.
`registerLaunchSpot()` adds it to the registry properly (name required;
height stays `null` until measured). A finisher from an unregistered
spot is never silently mapped onto the nearest named spot.

## 3. How it hooks in

### 3.1 `BANNON_2K26_MATCHTYPES` (PR #174, merged, not appended)

- Match-type ids are the 33-type registry's ids (`mitb_ladder`,
  `steel_cage`, `hell_in_a_cell`, `elimination_chamber`, `table`,
  `finisher_match`, …). The brick takes `matchType` as a string and
  does not re-define any type.
- `afterDiveWinCheck()` is the seam: the match-type brick (or
  `applyToMatch`) calls it after `impact()` lands, and it returns the
  win/pin decision for that type (§4). It does not re-implement
  pin/submission — the live engine owns those.

### 3.2 Match engines (`BANNON_MATCH_ENGINES.html`)

| This brick | Match-engines counterpart |
|---|---|
| `tableBreakCheck()` flag | `breakAttempt()` — the live TableBreak check. Break itself is pending `tableBreakThreshold` decode. |
| `afterDiveWinCheck()` Finisher Match branch | `finisherGate()` — only a finisher counts. This brick always *is* a finisher by construction; a generic dive would fail the gate. |
| `afterDiveWinCheck()` default branch | WinChecks pin prompt — prompt only, no win invented. Pin window pending-decode. |
| Cage-escape / Chamber / LMS / KO outcomes | Their own checks in `BANNON_MATCH_ENGINES` — this brick only reports that a diving finisher landed. |
| Live multi-man roster / legal-man | `createMultiMan()` — diving finishers in MITB / Chamber / Cage matches need live multi-man first (prove 4, then 8, then 30). |
| Ladder grab verb (MITB win) | `grabAttempt()` — a different verb from a diving finisher off the ladder. Do not conflate: grab wins the briefcase, the dive is the finisher. |

Call order in the live engine (once the tick hook lands):

```
resolveFinisher(attacker, spotId)          // refuse => hold, never generic
  -> selectTarget(attacker, opponents, landingPoint)
  -> tableBreakCheck(target, tables, spotId)
  -> impact(resolved, targetSel, tableCheck)   // phases only, values null
  -> afterDiveWinCheck(matchType, impactRecord) // TableBreak / pin prompt / Finisher gate
```

### 3.3 Ladder climb (`BANNON_CAGES` tlc / `BANNON_MITB`)

- The ladder spot's climb is the ladder-climb shape in `BANNON_CAGES`
  (tlc interactions: `ladder-climb`, `grab-hanging`) and the
  `ladderGrabCheck()` shape in `BANNON_MITB` (blocked on live
  multi-man). This brick does **not** own the climb — it consumes the
  climb state (attacker is on the ladder, at the top) and only then
  offers the finisher trigger. The climb lane must surface "attacker
  is on ladder top" as a boolean; this brick does not invent a climb
  height or a climb duration.
- MITB briefcase geometry stays extract-only (bf01/02/03, not
  extracted) — extract, do not model a briefcase.

### 3.4 Cage climb (`BANNON_CAGES` steel_cage / hell_in_a_cell)

- Cage top: `BANNON_CAGES` interactions `climb-out`, `fight-on-top`,
  `enclosure-collider`. Cell top: `climb-cell`, `fight-on-top`,
  `fall-through-roof`, `door`. Both need their extracted GLB first
  (steel cage: bakedfiles; cell: HIAC 2009 `.cak`). Until the GLB
  lands, `cage_top` / `cell_top` report `extract-pending` in the
  registry and `resolveFinisher()` still refuses on the missing clip
  — the geometry gap and the clip gap are independent blockers, and
  clearing one does not clear the other.
- Cage-top finisher throw specifically: unverified beyond 2K20 (L10).
  `PENDING_2K26.cageTopFinisher` stays null until a clip/decode earns
  it; do not cite a 2K25 source for it.

### 3.5 Chamber pods (`BANNON_CAGES` elimination_chamber)

- Pod state machine is `BANNON_CAGES.chamberStart(entryIntervalSec)` /
  `chamberPodOpen(podIndex)` — the interval is a required parameter
  from the `MatchCreatorTables.jsfb` decode, and `chamberStart()`
  refuses without it. This brick consumes pod state (which pod is open,
  who is out) and offers `chamber_pod_top` / `chamber_top` as launch
  spots; it does not own the entry interval or the pod-door timing.
- Pod People (spear through a Chamber pod, L16, verified 2K23) is the
  paired/pod-breakout cousin — same geometry, different move. It is
  not this brick's dive and is not wired here.

## 4. Win-check hooks

`afterDiveWinCheck(matchType, impactRecord)`:

| Match type | Through-table? | Result |
|---|---|---|
| `table` | Yes | **Win** — `TableBreak`, via `BANNON_MATCH_ENGINES.breakAttempt`. Break itself pending `tableBreakThreshold` decode. |
| `table` | No | Pin prompt (default branch). |
| `finisher_match` | — | Counts (`finisherGate` passes — this dive *was* a finisher). Pin/sub resolution is the live engine's. |
| Any PinSubmission type (Singles, Chamber, HIAC, Cage, …) | — | Pin prompt. A diving finisher earns a pin attempt; it does not itself end the match. Pin window `null` (pending-decode). |
| LMS / KO / cage-escape / Chamber elimination | — | Delegated: decided by their own checks in `BANNON_MATCH_ENGINES`, not here. This hook only reports the dive landed. |

`pinAfterDive(matchType, impactRecord)` is the pin-only convenience
wrapper over the same hook.

Table-match note: the table mesh in hand is `0005_table`
(`BANNON_WEAPONS_2K26`, 8,871,252 B `.mcd`, GLB verified) — the
through-table flag is about the *target/table geometry*, not about
which table mesh is loaded. Announce-table dives (L8/L13) use the
announce-desk stock slot, which is still extract-pending.

## 5. What is still blocked on clips (and on decodes)

Every value in `PENDING_2K26` is `null` in the brick. Nothing below
has been invented to fill it.

| Blocker | What clears it | Lane |
|---|---|---|
| **No diving-finisher clip decoded yet** (`clipIds`) | Clip-name search in the 2K26 banks (4,829 clips — search `Ladder*`, `Cage*`, `Cell*`, `Chamber*`, `Dive*`, `Superplex*`, `OMG*` in the bank manifests), then decode hits. Cheapest source — already in hand in bank form. | Clip / bank lane (VM) |
| No launch height (`heightsM`) | Derived from extracted GLB / live ring at load via `applyDecodedHeights()` | CAK / ring-kit lane |
| No fall duration / impact frame (`fallDurationSec`, `impactFrame`) | Decoded clip + engine attack-timing (clip impact frame drives engine timing — HANDOFF_CURRENT_WORK item (c)) | Clip-decode + engine lane |
| No damage numbers (`damage`, incl. self-damage) | Decoded clip + `MatchCreatorTables.jsfb` values | Batch A1 decode |
| No table-break threshold (`tableBreakThreshold`) | `MatchCreatorTables.jsfb` decode (73,280 B, bf02, Tier 0, Batch A1) | Batch A1 (VM, `tools/2k26-pull-tiers/jsfb-walk.js`, PR #197) |
| No pin window (`pinWindowSec`) | Same decode | Batch A1 |
| No springboard / Chamber-pod gating (`springboardRules`, `chamberPodRules`) | Same decode | Batch A1 |
| Cage-top finisher throw unverified beyond 2K20 (`cageTopFinisher`) | A clip or a decode that earns it — not a web claim | Clip lane |
| Cage / Chamber / cell geometry extract-pending | CAK lane, cages first: Rev (Chamber) → HIAC → TLC (see `bannon-weapons-cages-matchtypes-menus.md` §4) | CAK lane (VM) |
| Live multi-man engine not live | Prove 4 live first (AKI 4-in-ring cap), then 8, then 30 | Multi-man lane |
| Live playMatch tick hook not landed | Engine lane — the hook `BANNON_MATCH_ENGINES` and this brick both wait on | Engine lane |
| Brick not appended / not merged | Landing PR: branch → append via `append_bricks.py` → deploy-tree check in BOTH lists → fresh `phone_play` census (same V5/A3 flow as the weapons/cages/MITB bricks) | VM-only (`gh` not logged in here; private repo cannot be cloned from this sandbox) |

Refusal rules (restated): no clip ID, damage number, height, frame
count, threshold, or interval is written in the brick as a real value.
Anything that looks like a number in the brick is a count of entries,
a byte size already measured elsewhere, or an explicit `null`. A
refused call returns `{ok:false, reason}` — it is a result, not a
crash — and a refused finisher trigger never plays a generic dive.

## 6. Deploy-list paths + phone / PWA notes

### Deploy lists (landing PR must add to BOTH, or the brick 404s on phone/APK while passing locally — same trap as the 2K26 ring kit)

- `tools/hosting/build_deploy_tree.py` — `WHOLE_DIRS` (at head
  `eb352e4` this was still just `["assets/moves/clips",
  "assets/mocap"]`; the rings/2K-kit dirs were not listed — verify,
  do not assume the fix landed).
- `scripts/bundle_apk_assets.cjs` — the APK asset list.

This brick itself is pure logic (no GLB, no texture, no audio), so it
adds no tri budget and no asset weight. Its *dependencies* do:

- Ladder / cage / Chamber / cell GLBs land under
  `assets/reference/wwe2k26/glb/cages/` (cages brick) and
  `assets/reference/wwe2k26/glb/weapons/` (weapons brick — ladder).
  Each GLB dir must be added to BOTH deploy lists in its own landing
  PR, or the geometry 404s on phone while the logic brick loads fine
  — a silent failure mode: `resolveFinisher()` would still refuse on
  the missing clip, so the user would see "no finisher" rather than a
  crash, and the cause would look like a clip gap when it is a deploy
  gap. `status()` lists both blockers separately for exactly this
  reason.
- Ring-kit geometry (turnbuckle / ropes / apron) is already live via
  PR #351; barricade GLB is extracted (10,537,400 B / 48,448 tris) and
  wires through `BANNON_WEAPONS_2K26` `EXTRACTED_DONE`.

### Phone / PWA notes

- **Tri budget:** this brick adds 0 tris. Watch the dependencies:
  617k tris is the live-build top priority (PR #357 handoff); the
  barricade alone is 48,448 tris (~8% of budget). Chamber / cell /
  cage GLBs must be decimated before phone wiring, like the weapons
  lane's 0046 (142,433 tris) and 4412 (146,073 tris) decimation owed.
- **`phone_play` gate:** run the fresh `phone_play` census in the
  landing PR (same V5/A3 flow as the weapons/cages/MITB bricks).
  Diving finishers are a high-motion, multi-actor spot — do not mark
  phone-ready until the census passes with the geometry loaded.
- **No per-frame cost in SIM mode:** the brick has no tick loop of its
  own; the live engine calls it on events (finisher trigger, landing).
  Do not poll it per frame.
- **localStorage:** one flag only, `bannon_diving_finishers_enabled`
  (default on unless set to `'0'`). No save data lives in this brick;
  holder/persistence state (if any) belongs to `BANNON_UNIVERSE` /
  `BANNON_MITB`, not here.
- **Rapier 0.14.0 pinned** (do not bump): fall/impact colliders are
  built from the loaded GLB at attach time (trimesh for fence/roof,
  cuboid from mesh bounds) per the cages brick — this brick supplies
  only the phase record (`launch → airborne → impact → landing →
  pinPrompt`) for the engine to drive HUD/camera/pin prompt off. It
  never ships Havok (`.hkt` files are reference only).

### Check performed this lane

```sh
mkdir -p ~/workspace/bannon-wiring-diving-finishers
# extract the <script> block and node --check it, plus a headless harness:
node --check /tmp/diving_finishers.js   # clean
node /tmp/diving_harness.js            # resolveFinisher refuses without a clip
                                        # (fallback:'none', never generic);
                                        # selectTarget picks nearest grounded;
                                        # tableBreakCheck flags through-table;
                                        # afterDiveWinCheck: Table+throughTable => TableBreak,
                                        # otherwise pin prompt
```

No branch or PR was created in this lane (VM-only: `gh` not logged
in here, private repo cannot be cloned from this sandbox). Landing
follows the weapons/cages/MITB V5/A3 flow in
`bannon-wiring-weapons-cages-mitb/VM_HANDOFF.md`.


## 8. Revision 2026-11-22 — springboard + announce-table / ladder-surface freedom

Owner, 2026-11-22: springboard finishers (through a table, onto an opponent), finisher onto an
opponent laid on a ladder outside, finisher onto an opponent laid on an announce table, finisher
from the ring / turnbuckle / corner post to the announce table — Swanton from the corner post,
NOT a moonsault, NOT an elbow drop — and every other spot where 2K26 defaults you to a generic
move instead of YOUR finisher.

### 8.1 The 2K default-generic mechanism (researched this revision)

1. **Moveset-slot gating.** A finisher only fires from a spot if that exact move is assigned in
   that exact slot: `Top Rope Dive vs. Supine` (Swanton Bomb 1, 2K26 patch 1.14), `Announce Table
   Finisher` (per-move variants in 2K26 — F-5 1, Hammerlock Lariat 1, Snap Suplex 7, …), `Ladder
   Finisher`, `Table Finisher`. No assignment in that slot → R2+X gives you the generic move on
   that button (moonsault / elbow drop off the turnbuckle).
2. **Prompt gating.** The prompt only appears in a narrow state: finisher stored, opponent
   down/supine, correct distance/angle. Ladder-Swanton-through-table in 2K26 is not direct at
   all — the community workaround (Coltttv, 2026-08-07) is: carry the opponent, powerbomb-position
   throw them onto the announce table, climb the ladder TWICE until the finisher prompt appears.
   It works only with a top-rope finisher. A modder (GORILLA, Patreon 2026) is still fighting
   2K26's finisher restrictions for a ladder-to-table Swanton mod.
3. **Table-break gating.** Even when the Swanton lands in 2K26, the table can stay intact
   (MainEventMinute comparison, 2026-07-26: 'No Swanton through tables is criminal!' — SYM let
   you climb the stage and Swanton through a table; 2K26 ladder Swanton lands on the opponent
   and the table does not break). Bannon: the table BREAKS (tableBreakCheck + threshold).
4. **Springboard input trap.** In 2K25/26 a springboard is fired by STRIKE buttons
   (X / Square / Circle) after Lean To Ropes (Tap L1 + LS) — running, standing, corner, and
   apron springboards all work this way. The finisher button (R2+X) is never the springboard
   input, so there is no springboard-finisher route in 2K at all. Super heavyweights
   (Strowman, Omos, Reed, Andre) cannot springboard at all in 2K25. 2K26 new springboard moves:
   Double Spring Moonsault 3/4, Springboard 450 2, Springboard Codebreaker, Springboard Headbutt 2,
   Running Springboard Headbutt 2, Running Springboard Poison 'Rana 2 — all strike-button moves,
   none a finisher.
5. **Announce-table placement is kept, the variant gate is dropped.** 2K25's announce-table
   sequence is real and Bannon keeps it as the PLACEMENT verb: store a finisher → throw opponent
   out → clear the table (L1/LB) → whip / drag them to it → RS up to lay them flat → climb the
   turnbuckle → R2+X. What Bannon drops is the gate that only fires if a table/announce-table
   finisher variant is assigned. Any finisher, any launch spot, any surface it can reach.

### 8.2 New registry in this revision (brick, verified by headless harness)

- **Launch spots 12 → 23:** `springboard_running`, `springboard_standing`, `springboard_corner`,
  `springboard_apron` (the old `springboard` kept as the generic entry), `turnbuckle_to_announce_table`
  (the owner's exact spot), `top_rope_to_announce_table`, `ladder_to_announce_table`,
  `cell_top_to_announce_table`, `cage_top_to_announce_table`, `apron_to_announce_table`, `stage_top`.
- **Target surfaces (new `TARGET_SURFACES`, 13):** mat, table, announce_table, ladder,
  ladder_bridge, barricade, floor, steel_steps, apron, crowd, cell_roof, chamber_pod, stage.
  `targetOnSurface()` is a PLACEMENT check (is the opponent actually laid on it?) — never a
  moveset gate. Wrong surface = refuse with 'place them there first', never a generic move.
- **New archetypes (clipId null, pending decode):** `springboard_450`, `springboard_codebreaker`,
  `springboard_moonsault` (Double Spring Moonsault), `springboard_poison_rana`,
  `springboard_headbutt`, `springboard_cutter`.
- **New API:** `resolveFinisher(attacker, spotId, {targetSurface})`,
  `resolveFinisherToSurface(attacker, spotId, surfaceId, {target})`,
  `listTargetSurfaces()`, `targetOnSurface(target, surfaceId)`.
- **New PENDING_2K26 slots:** `cageTopFinisher`, `chamberPodFinisher`, `cellTopFinisher`,
  `announceTableRules`, `ladderSurfaceRules`, `springboardFinisherRules` — all null, none invented.
- **Harness (this revision):** `node --check` clean; 23 spots listed; 13 surfaces listed;
  `resolveFinisher` with a clip routes turnbuckle→announce_table and springboard_apron→announce_table
  to the attacker's own finisher; without a clip it refuses (`fallback:'none'`, never generic);
  `targetOnSurface` refuses when the target is on the mat instead of the announce table.
