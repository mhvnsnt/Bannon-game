# NORTH-STAR SYSTEM MAP — Neckbreaker + Ultra Violence in Bannon

**Corrections (2026-11-19):** the UVPW reverse-engineering pass (see `UVPW_DESIGN.md` in this folder) corrected the record this map was built from. What changed and why: (1) **Shot Caller attribution** — UVPW documented Shot Caller first (Apr 2021 unnamed, Apr 2022 named, Jun 2026 spot-caller thread); it is not Bannon's own idea. Bannon's implementation is original code from the described mechanic. P1 row updated with the UVPW source spec and the delta check; (2) **UVPW is CANCELLED** (Gackdaw, May 8, 2026), not "on indefinite hold" — intro fixed; a private/unpublished Steam page + Steam Deck-tested build exist (Dec 2025), though no public files ever did; (3) **a stamina system IS documented for UVPW** (Sep 2021 blue bar; Jun 2025 GAS attributes; Dec 2025 stamina/health-driven down states) — the down-state law is now wired (see the new wire-up section); (4) the old "16/16 tests" verification figure was stale — the true count at this branch's base is 18, and 21/21 with the 3 new UVPW tests (see below). A new section records everything the UVPW wire-up added. Everything else in this map stands as written.

Date: 2026-11-19. Lane C (owner-assigned; Grok Bot declined the pull-in — see
`HANDOFF_OWNER_REQUESTED_SOURCE_INTEGRATION.md`). Branch: `muse/owner-northstars`.

**W5 update (2026-11-19, verify-and-complete lane W5): the five systems below are
now WIRED into combat, not just built.** The audit found them complete with zero
callers; W5 built the caller — `UBannonCombatResolver` (BannonCore, on the match
manager), the resolution hub every typed entry fans out through (damage via
ApplyImpact, Shot Caller reports, Flow links, crowd feeds, stamina costs,
two-meter feeds). Attachments are in C++ now (match manager, fighter, arena).
See the per-row Status updates + the W5 section at the end of this file.
**W5 PR B (same day, stacked branch `muse/w5-northstars-p5-p9`): P5–P7/P9 are
built + wired into the same resolver** — light tubes, rope tangle, Create-A-Ring,
crowd-thrown weapons, announce tables, dive tiers, Create-A-Weapon, and the
overexertion extension. See the "W5 P5–P7/P9" section.

**M5 update (2026-11-19, verify-and-complete lane M5): the moves now play with
Bannon physics on top of them.** Mars's directive — get the actual moves from the
actual games wired up, then add the physics on top — landed as the move-execution
seam: `UBannonMoveExecutionPhysics` (BannonCore, on the match manager) runs every
wired move through lift / struggle / exertion / balance before the resolver routes
it (`ExecuteWiredMove`). The clips are choreography; the physics decides whether the
move completes, how much it costs, and what it does. Shot Caller now has BOTH forms:
pre-match planned spots (UVPW's form) + live impromptu calls (Bannon's form). See
the M5 section below + `docs/MOVE_EXECUTION_PHYSICS.md`.

**S5 update (2026-11-19, verify-and-complete lane S5): the four physics studies are
wired in as ONE coherent package.** CPW's animation↔ragdoll state switch governs
move execution, HFF's force layer governs grab/climb/loose play UNDER Bannon's
BANNON_LIFTPHYS decision layer (HFF has no stamina/strength gating — Bannon's is
the decision layer HFF never had), and Gang Beasts' torque-authority dial governs
floppiness/stiffness (`PDJoint::blend` IS the dial). Ten native law headers (Body
Description, Condition, the counter formula, kickout mash, botch gates, weld grab,
KO, rope, safety governors, state switch), the combat graph's Phase 1 (the resolver
consults it first, typed entries are the fallback), the pre-match Shot Caller
(UI/flow + data meeting M5's planned-spot queue), and the Ghoul system (meter +
headlock feed + finishers). HFF numbers are marked [HFF-PROVISIONAL] (decomp mirror,
not re-verified against the sourced DLL). See the S5 section below +
`docs/physics/S5_PHYSICS_DESIGN.md`.

**The short version:** neither game's files were obtained — both are unreleased
(Neckbreaker is TBA on Steam; Ultra Violence is CANCELLED, May 8, 2026 — Gackdaw's
own words, "consider cancelled"). UVPW has a private/unpublished Steam page with a
Steam Deck-tested build (Gackdaw, Dec 25, 2025; confirmed by the CRITICAL! Ep 114
host, Jun 2026), but no PUBLIC page or build ever existed, and the only path to the
build is Gackdaw handing it over (Mars owns that relationship). So this lane built
their *design DNA* into Bannon from the deep-dive research, as Bannon's own systems in
Bannon's own engine. No copied code, art, text, names, or likenesses. Evidence log:
`VERIFICATION_2026-11-19.md` in this folder.

**The feel target (Mars, 2026-11-19):** the game should feel like everything WWE games
have always been missing, built on a commercial industry standard — the AKI / 2K / VPW2 /
King of Colosseum 2 moves and systems, driven by Bannon's physics (momentum, weight,
collision — not canned clips), with the Ultra Violence + Neckbreaker mechanics on top.
Shot Caller + Flow ARE that top layer. Spot steps key off move-library row ids (owned by
the move-data lanes) plus generic kinds, so the real move data slots straight in.

**Two pairs of eyes:** every row below shows the reference (the deep dive it came from)
next to the work (where it lives in the repo now). Read them side by side.

## Built this lane (P1, P2, P3, P4, P8)

| # | North-star system | Reference | Bannon home | Status |
|---|---|---|---|---|
| P1 | Shot Caller — live spot-calling | `ULTRAVIOLENCE_DEEP_DIVE.md` §7 · `UVPW_DESIGN.md` §8 | `native/include/bannon_shotcaller.h` · `unreal/Source/BannonCore/{Public,Private}/BannonShotCaller.{h,cpp}` · `native/tests/test_shotcaller.cpp` · `unreal/Source/BannonRules/Private/Rules/Rules_bannon_shotcaller.cpp` | BUILT + **WIRED (W5)**. Call a spot (≤6 steps, 20s window); execute in order for heat + multiplier (3-step spot: heat 57, mult 1.75x); off-script forfeits the bonus and raises chaos; AI booker picks spots by crowd heat/stamina; match record logged. Crowd feed: completion fires a new `SpotCompleted` crowd event (pop 8). Wiring: `UBannonCombatResolver` reports every resolved move (strike/grapple/weapon/dive/taunt/pin/whip/corner/turnbuckle/rope-run) with real zones from the arena; the component is attached to the match manager in C++. Move ids: AKI rows feed their AnimId; 2K rows pass -1 (kind/zone match) until the move-data lanes land row ids. GAS: real ability now — see below. **CORRECTED 2026-11-19 — attribution:** UVPW documented Shot Caller FIRST (Apr 2021 Dre41 interview, unnamed: 3 spots pre-match, shared 3-slot bar, promoter bonus; Apr 2022 @UVWPRO, named "Shot Caller"; Jun 2026 spot-caller thread: shared match-points bucket, dynamic load-in at a threshold). It is NOT Bannon's own idea — Bannon's implementation is original code from UVPW's documented mechanic. Delta check (`UVPW_DESIGN.md` §25.1): Bannon's is a live in-match variant (one spot at a time) vs UVPW's pre-match 3-spot form; reconciling the two (pre-match loadout, shared bucket, dynamic load-in) is a named follow-up. M5: BOTH FORMS now — `PlanSpot` queues up to 8 pre-match spots (UVPW's form); `StartNextPlannedSpot` activates the next one at the bell or automatically after a planned completion; a planned spot that breaks does not auto-advance (the plan is dead). The queue lives in the native `ShotCaller` (fixed arrays, same style as the log), pinned by `test_m5_physics_seam`. |
| P2 | Combo/rhythm scoring incl. taunts (BANNON_FLOW) | `ULTRAVIOLENCE_DEEP_DIVE.md` §4 | `native/include/bannon_flow.h` · `unreal/Source/BannonCore/{Public,Private}/BannonFlowScorer.{h,cpp}` · `native/tests/test_flow.cpp` · `Rules_bannon_flow.cpp` | BUILT + **WIRED (W5)**. Timing-window chaining (1.1s, taunts 1.6s); 5-chain scores 65 vs 50 unchained (+30%); mistimed input or silence breaks the chain; taunts link and pay crowd heat; score weighted by the hit's kinetic multiplier. Wiring: one scorer per fighter (created in `ABannonFighter`'s constructor); the resolver reports every resolved input with the hit's kinetic weight, and `ExecuteReversal` / `GrappleGrab` report reversals / grabs directly. |
| P3 | Turnbuckle API + corner trap | `NECKBREAKER_DEEP_DIVE.md` §3 | `native/include/bannon_turnbuckle.h` · `unreal/Source/BannonCore/{Public,Private}/BannonTurnbuckleDeformationPhysics.{h,cpp}` (was an empty stub) · `.../BannonCornerTrappedStateMachine.{h,cpp}` (was an empty stub) · `native/tests/test_turnbuckle.cpp` · `Rules_bannon_turnbuckle.cpp` | BUILT + **WIRED (W5)**. Verified first: the doc-named `exposeTurnbuckle`/`trapInCorner`/`climbTurnbuckle` never existed in code. Real API now: `ExposePad` / `IsPadExposed` / `SmashInto` (padded 4.95 vs exposed 19.8 damage at 3 m/s / 100 kg — 4x), deformation accumulates until the pad knocks loose, bleed-risk hook; `TrapInCorner` / `AttemptEscape` (stamina-gated struggle) / `SmashTrappedVictim`. Wiring: the turnbuckle component is attached to the arena and the state machine per fighter in C++; the resolver's `ResolveWhipIntoCorner` traps and `ResolveTurnbuckleSmash` smashes AND applies the returned damage via `ApplyImpact`; fighter Tick runs `AttemptEscape` off the mash input. `climbTurnbuckle` is BUILT (W5) — see below. |
| P4 | Impact-driven ragdoll blend | `NECKBREAKER_DEEP_DIVE.md` §1–2 | `native/include/bannon_ragdoll.h` (`motorBlendAfterImpact` / `ragdollWeightAfterImpact`) · `native/include/bannon_rig.h` (`applyHit` uses it) · `unreal/Source/BannonCore/{Public,Private}/BannonRagdollComponent.{h,cpp}` (`ImpactBlendFromKinetic` / `ApplyJointHitFromKinetic`) · `native/tests/test_ragdoll_blend.cpp` | BUILT + **WIRED (W5)**. Blend curve recorded in the test: damage 0 → motor 1.00, 2 → 0.74, 6 → 0.35 (the old flat constant, preserved as the reference point), 12 → 0.16, 30 → 0.05. Light taps barely loosen a limb; finisher-level impacts go near-limp. Old `ApplyJointHit` (0.35 default) kept for Blueprint compat. Wiring: the kinetic blend lives in `ABannonFighter::ApplyImpact` (the damage choke point — every path incl. Blueprint gets it); the two flat call sites switched to the kinetic variants with curve-pinned damage values (grab 30 → 0.95, dodge 1.6 → 0.20; pinned by `test_w5_wiring`). No `ApplyJointHit` call sites exist in C++ to switch. |
| P8 | Crowd Momentum → performance | `NECKBREAKER_DEEP_DIVE.md` §4 | `native/include/bannon_crowd.h` · `unreal/Source/BannonCore/{Public,Private}/BannonCrowdCoupling.{h,cpp}` · `unreal/Source/BannonCore/{Public,Private}/BannonFighter.{h,cpp}` (`StaminaRegenMultiplier`) · `unreal/Source/BannonCore/{Public,Private}/BannonLaws.{h,cpp}` (`PinKickoutWithCrowd`) · `native/tests/test_crowd_coupling.cpp` · `Rules_bannon_crowd.cpp` | BUILT + **WIRED END-TO-END (W5)**. Verified first: crowd state fed NOTHING into wrestler stats — the loop was open. Now closed: dead room = regen 0.80x / damage 0.95x / kickout +0.00; hot room = regen 1.40x / damage 1.10x / kickout +0.15. Stamina regen fully wired AND called (fighter Tick calls `RegenStamina`); a `UBannonCrowd` is created in C++ on the match manager; the resolver reads `GetOutgoingDamageMult` on every hit and routes pins through `PinKickoutWithCrowd`; the resolver's Tick feeds the crowd per-frame (`FeedAction` — nothing in C++ called it before); `crowdFavor` has live readers (resolver `GetCrowdFavor` + KoC2 spec §3.1). |

Supporting edits: `native/include/bannon_universe.h` (new `CE_SPOT_COMPLETED` crowd event,
pop 8) · `unreal/Source/BannonCore/{Public,Private}/BannonCrowd.{h,cpp}` (matching enum
value + mapping) · `unreal/Source/BannonRules/{Public/BannonRules.h,Private/BannonRules.cpp}`
(header set v2, 19 headers) · `native/CMakeLists.txt` (5 new tests).

## Verification state (honest labels)

- **Native laws: CTEST-VERIFIED.** 20/20 tests pass locally (18 on main at the W5
  base + `test_w5_wiring`, pinning the dodge/grab ragdoll-curve points, the
  1.10 crowd-damage ceiling, and ShotCaller move-id matching + `test_w5_p5p9`,
  pinning the light-tube shatter threshold, the Create-A-Weapon tradeoffs, rope
  contact / ring layer, the dive height tiers, rope tangle + escape, pin
  fatigue, and the submission struggle states), run 2026-11-19 with
  cmake 3.28 / g++ 13.3. The P4 change did not move the existing rig test (the
  reference hit still lands on 0.35 by construction). (M5: `test_m5_physics_seam`
  is written and registered — 20 on this branch when it runs — but its ctest run
  was blocked in the M5 session by a system execution-risk check on the git fetch;
  do not call it verified until another session runs it.) (S5: `test_s5_physics`
  is written and registered — 21 on this branch when it runs — same block, same
  rule: every expected value was hand-recomputed against the headers instead, and
  two real bugs were caught that way; the Oracle VM is the run target.)
- **UE components: STRUCTURALLY_VERIFIED.** No UE toolchain exists in the sandbox, so no
  UE code was compiled here. Every component was written against the existing patterns it
  sits next to (BannonArena's native-header include, BannonCrowd's event mapping,
  BannonRagdollComponent's bridge comments, BannonLaws' forwarding style) and reviewed
  for include/UHT/delegate correctness — but the first real UE compile is still ahead,
  and it may find something. Do not call the UE side "verified" until it compiles.
  (W5: every new cross-reference was hand-checked against the header it calls — the
  resolver, the fighter/manager/arena attachments, the climb, and the GAS ability all
  resolve to real signatures (93-check grep verification, all pass) and the P5–P7/P9
  systems likewise (135-check verification, all pass) — but that is still structural,
  not a compile.)
- **Bannon CI is billing-blocked** (Actions minutes exhausted ~Nov 5) — local checks only.

## W5 wiring (2026-11-19) — what the audit found missing, now built

- **The hub:** `UBannonCombatResolver` (`unreal/Source/BannonCore/`) — the resolution
  C++ never had. Typed entries for strike / grapple / weapon / dive / taunt /
  reversal / rope-run / whip-into-corner / turnbuckle smash / pin, each fanning out
  to Shot Caller + Flow + crowd + stamina + two-meter. All BlueprintCallable, so
  the Blueprint combat that exists today calls these instead of doing ad-hoc damage.
- **Attachments (C++ `CreateDefaultSubobject`):** match manager gets `UBannonCrowd` +
  `UBannonShotCaller` + `UBannonCombatResolver` + `UAbilitySystemComponent`; each
  fighter gets `UBannonFlowScorer` + `UBannonCrowdCoupling` +
  `UBannonCornerTrappedStateMachine`; the arena gets
  `UBannonTurnbuckleDeformationPhysics`. The components' BeginPlay auto-find scans
  stay as the Blueprint fallback.
- **`climbTurnbuckle` — BUILT.** `UBannonALSMovementComponent::ClimbTurnbuckle`
  (corner 0..3, must start near the post; climbs to the perch at post top +
  rope height, faces the ring centre, waits in `TopRope` state for the dive
  system; `DismountTopRope` gets back down). `ABannonFighter::ClimbTurnbuckle`
  forwards to it.
- **Real GAS ability — BUILT.** `UBannonShotCallerAbility` (`UGameplayAbility`,
  AbilityTag `Bannon.ShotCaller.SpotCompleted`): the match manager grants it and
  the Shot Caller's `OnSpotCompleted` delegate activates it; it holds
  `Bannon.ShotCaller.SpotBonus` on the ASC for 10 s and the resolver reads the tag
  as its x1.10 damage window. `GameplayAbilities` (+ `GameplayTags`,
  `GameplayTasks`) added to `BannonCore.Build.cs` (public dep — the ability's
  public header includes GAS types); tags registered in
  `unreal/Config/DefaultGameplayTags.ini`. The bonus rides as a loose tag because
  Bannon has no attribute set yet for a GameplayEffect modifier to target — when
  attributes land, this becomes a duration GE and the resolver's tag read stays.
- **Move ids:** AKI rows feed their AnimId into spots today; 2K rows pass -1
  (kind/zone match) until the move-data lanes land row ids.
- **Blueprint caveat (from the audit, still true):** Blueprints are binary and
  unauditable from source. If a Blueprint already called `ReportMove` /
  `ReportInput` / `RegenStamina` or attached these components, the C++ wiring
  here runs ALONGSIDE it — a Blueprint that also calls `RegenStamina` per tick
  would double-regen stamina, and a Blueprint that also reports moves would
  double-report. First UE-editor pass should check for that duplication.

## W5 P5–P7/P9 (2026-11-19, stacked PR B) — the deferred systems, built + wired

- **P5 light tubes:** native `lightTubeImpact` (60 N shatter threshold, cut damage
  + bleed) + `BannonDynamicObjectShattering` built out (was a shell) with the
  `OnObjectShattered` delegate; the resolver's `ResolveLightTubeHit` applies the
  cut (or blunt damage when the tube holds). **Rope tangle:** native `ropeTangles`
  + `ropeEscapeStep` + the `Tangled` state on the corner-trap machine (escape via
  the fighter's per-tick `AttemptEscape` — no fighter change needed);
  `ResolveRopeContact` tangles slow/gassed bodies.
- **P6 Create-A-Ring:** native `RingSide`/`RingLayer` + `ropeContact`/
  `ringLayerImpact`; the arena owns 4 ropes (one per side, configs applied in
  `BeginPlay`) + the deck layer, and `MakeNativeArena` carries the same config
  into the native arena. **Crowd-thrown weapons:** `ThrowWeapon` + `OnWeaponThrown`
  on the handoff; the resolver's `ResolveCrowdWeaponHandoff` evaluates + throws
  (weapon classes are Blueprint-populated — no weapon actor classes exist in C++
  yet). **Announce tables:** `BannonDestructibleAnnounceTables` built out (was a
  shell) over the existing `tableImpact` law at the 250 N announce threshold;
  `ResolveTableSpot` applies the poise shock (spine damage is computed but has no
  fighter-side pool yet — logged, not applied). **Dive tiers:** native `diveTier` +
  `diveDamage` — the damage comes from the FALL (sqrt(2gh)), deliberately NOT
  capped at MAX_BODY_VEL and NOT on the existing damage curve: the gap plan said
  "on the existing damage curve", but the cap would make a balcony dive hit like
  a top-rope splash, which defeats the tiers. `ResolveDive` floors damage on the
  fall height; the catching slam applies it too.
- **P7 Create-A-Weapon:** native `buildCustomWeapon` (mass/length/material/barbed
  with real tradeoffs) + `UBannonCreateAWeaponLibrary` (BannonEngine) +
  `FBannonMovesetState.CustomWeapons` persistence. Honest limit: the builder +
  persistence are built, but no in-match weapon actor equips a custom weapon yet
  (same gap as the handoff's class map — no weapon actor classes exist in C++).
- **P9 overexertion extended:** the fighter's `UpdateSubmission` no longer
  random-walks — the hold is a real joint driven by the native `submissionStep`
  law (organic tap), with `submissionStruggleState` mirroring the lift model's
  outcomes. Pin fatigue: every escaped pin adds 0.25 `PinFatigue`; the resolver
  threads it through `pinKickoutFatigued` / `pinKickoutCrowdFatigued` (up to -35%
  of the next pin's reserve). Rope-break escapes reuse the corner-escape shape
  with wrap depth as the progress bar (see P5).

## UVPW reverse-engineering wire-up (2026-11-19, branch `muse/owner-uvpw-reverse`)

The UVPW reverse-engineering lane reconstructed Gackdaw's cancelled game from
everything public (interviews, dev diaries, gameplay videos, tweets, podcasts) and
this wire-up carried the findings into the repo. Source of truth: `UVPW_DESIGN.md`
in this folder (27 sections, every claim sourced + dated). No public files exist for
UVPW or Neckbreaker anywhere (30+ sources checked — see `UVPW_DESIGN.md` §23), so
there are no game files to commit: the wire-up is docs + native laws + tests.

**New native laws (header-only, `native/include/` + `native/tests/`, ctest-verified):**

| System | UVPW/Neckbreaker source | Bannon home |
|---|---|---|
| Reversal meter — exactly 5 segments, time refill accelerated by performing moves, Gears-style late-window timing bonus | UVPW Sep 2021 reveal | `bannon_reversal.h` · `test_uvpw_core.cpp` |
| Down states — stamina/health-driven down duration | UVPW Dec 2025 (Ep 100) | `bannon_downstate.h` · `test_uvpw_core.cpp` |
| Helping-hand aim assist — falls auto-correct onto the intended spot | UVPW May 2021 | `bannon_aimassist.h` · `test_uvpw_core.cpp` |
| Stalling grapples + catch counters — hold a heavy grapple for options; catch an airborne opponent (through a table: 1.8x) | UVPW May 2021 | `bannon_stall.h` · `test_uvpw_core.cpp` |
| Gorlando contraptions — turnbuckle-triggered Rube-Goldberg traps (the Four Loko: door + light tubes + glass plane) | UVPW Apr 2021 | `bannon_contraption.h` · `test_uvpw_hazards.cpp` |
| Impalement — spiked objects lodge in a wrestler's back (Neckbreaker's "Spike" plank, after the Moxley spot Mar 19, 2025) | Neckbreaker, Apr 2025 | `bannon_impalement.h` · `test_uvpw_hazards.cpp` |
| Surface-aware damage + persistent debris — damage reads the surface material (exposed wood/concrete bust open); debris persists for the match and changes bump reactions; drag-through-glass | UVPW Jan 2020 + Apr 2021 | `bannon_surface.h` · `test_uvpw_hazards.cpp` |
| Ghoul system — meter from weapon/deathmatch spots, head-lock feed into hazards, 3+3 finisher slots, pose-reading gate; ghoul spots never finish the match (victim left on ≥5% HP) | UVPW Apr 2021 + Jun 2026 | `bannon_ghoul.h` · `test_uvpw_ghoul.cpp` |
| Stat effects / context tags — visual + gameplay payload packages that stack (needles: head ×2.5; Taipei gloves: fists ×2; flaming elbow; barefoot); every effect carries context tags | UVPW Apr 2021 + Jun 2025 | `bannon_stateffects.h` · `test_uvpw_ghoul.cpp` |

**Verification state (this wire-up):** native laws CTEST-VERIFIED — **21/21 tests pass**
locally (18 pre-existing + 3 new: `uvpw_core`, `uvpw_hazards`, `uvpw_ghoul`), run
2026-11-19 with cmake 3.28 / g++ 13.3. Note: the "16/16" figure in the Verification
section above was already stale when this lane started — the true count at this
branch's base (main `e3f2d4b0`) is 18. UE-side work is STRUCTURALLY_VERIFIED only
(spec-only, no UE code added — no UE toolchain in the sandbox).

**Spec-only (UE-side follow-ups, no native law — they don't fit the native pattern
cleanly):** Create-A-Deathmatch presets + sharing, Tournament + Tapes modes, Portals
(SmackDown 2-style area transitions), FBX/GLTF model import, cinematic ghoul cameras,
the full context-tag GAS architecture, the XP store UI, Spotify/MP3 entrance music,
mod.io/Steam Workshop integration. Each is specified in `UVPW_DESIGN.md`
(§25.1 has the full status table).

**Relationship to W5 (PRs #117 + #118, open at the time of writing):** this wire-up
extends, not duplicates, W5. W5's ring-layer law (`ringLayerImpact` on its branch)
covers the RING's layers; `bannon_surface.h` is the general surface-material read
for every surface plus the debris field. W5's pin fatigue (`pinKickoutFatigued`)
covers kickouts; `bannon_downstate.h` covers how long a wrestler stays down after a
knockdown. No symbol is defined twice. Merge note: both W5 PRs and this PR append to
`native/CMakeLists.txt` and edit this map — expect trivial merge conflicts on those
two files, resolved by keeping both sides' additions.


## M5 move-execution seam (2026-11-19) — the physics on top of the wired moves

- **The seam:** `UBannonMoveExecutionPhysics` (`unreal/Source/BannonCore/`, on the
  match manager, wired into the resolver). A move request (a DataTable row,
  referenced by MoveID) flows into `UBannonCombatResolver::ExecuteWiredMove`, which
  runs it through the seam BEFORE the choreography plays: (1) LIFT — the native
  lift sim (`liftStep`: muscle fatigue + Hill hoist + balance pendulum) for moves
  whose EngineKey hoists the victim (18-key table, `UPROPERTY`, row-driven);
  (2) STRUGGLE — the victim's resistance (`liftResistance`), integrated in the
  sim for hoists, the lock-on verdict for submissions (crank vs resist through the
  `submissionStep` law's own net), the kickout law for pins; (3) EXERTION — the
  row's `StaminaCost` + the hoist drain (16/s × MA) + the botch cost, spent through
  the existing `SpendStamina` path, with fatigue (MF) persisting across moves;
  (4) BALANCE — post-move stability from the sim's teeter / the botch knockdown /
  the predicted crumple (UE poise rule: 2× impact). Every move kind flows through
  all four gates (Mars's extension); a gate that does not apply records
  `NotApplicable`, never silence. The clips are choreography; the physics decides
  whether the move completes, how much it costs, and what it does.
- **Degrade path:** a failed lift degrades or fails through the sim's own outcomes —
  Dropped (the victim falls from height, the attacker stays up), Collapse / Crash
  (both men go down), Stall (never got him up). Botch damage comes from
  `botchRelease` (HP units, converted to impact units before `ApplyImpact`) and
  applies directly — no typed path, no Shot Caller report, no Flow link (the called
  step did not happen) — with a `BotchOrStall` crowd reaction at the victim.
- **Shot Caller, both forms:** `PlanSpot` (pre-match, up to 8 queued) +
  `StartNextPlannedSpot` (at the bell, or auto-advanced after a planned completion);
  a planned spot's window does not run until it activates, and a broken plan does
  not auto-advance. `ResetForMatch` clears the plan — the booking flow plans the
  card after match setup. `FBannonSpot.bPlanned` marks the form.
- **Native additions:** `LIFT_STAMINA_DRAIN_PER_SEC` = 16.0 + `liftStrengthRatio`
  in `bannon_solvers.h` (homed from their docs — not invented); the planned-spot
  queue in `bannon_shotcaller.h`. Pinned by `test_m5_physics_seam.cpp` (written,
  not run in the M5 session — see Verification above).
- **Proof set:** the 10 AnimId-linked 2K moves (core_stunner, piledriver,
  multiple_german_suplex, german_suplex_pin, german_suplex, frog_splash,
  ankle_lock, gore, spear, senton_splash) — row-driven, nothing hardcoded; the
  seam works on all 181 rows today (it reads the row, not the clip). Full design:
  `docs/MOVE_EXECUTION_PHYSICS.md`.
- **Blueprint caveat (new):** if a Blueprint calls `ExecuteWiredMove` AND a typed
  entry for the same move, stamina is spent twice (the typed entry spends the row
  cost both times). Each move goes through ONE entry — first UE-editor pass must
  check.

## S5 physics wire-up (2026-11-19) — the four studies, one coherent package

- **The reconciliation (the one hard design problem):** CPW, HFF, and Gang Beasts
  disagree about what a wrestler IS (state switch vs full active ragdoll vs
  procedural torque animation). S5 assigns each model to the layer where it
  belongs — one model, three layers. Move execution is CPW's STATE SWITCH
  (animated while conscious, ragdoll when incapacitated, blend back — explicitly
  NOT active ragdoll, so move choreography stays precise). Grab/climb/loose play
  is HFF's FORCE LAYER (weld grabs, lift-by-force, throws) executed UNDER
  BANNON_LIFTPHYS — HFF has no stamina/strength gating, and Bannon's decision
  layer is the one HFF never had (a refused grab never forms; a botched lift
  releases the weld into a fall). Floppiness/stiffness is GB's TORQUE-AUTHORITY
  DIAL — `PDJoint::blend` IS the dial (1.0 posed, 0.0 limp, ramping in recovery).
  Full write-up: `docs/physics/S5_PHYSICS_DESIGN.md` §1, with the architecture
  diagram (`docs/physics/s5_physics_architecture.svg/.png`).
- **Native laws (10 headers, `native/include/bannon_*.h`):** Body Description
  (15-part ragdoll, volume×density mass, 146 POIs, reach/grapple range — S2 §3,
  MIT CCCP numbers); Condition (Health/Energy/Momentum → one coefficient, weights
  per scenario — S2 §4); the counter formula (CPW-published EXACT: 2% floor, 75%
  ceiling, six biases — S2 §9); kickout mash (8 taps/s, 6–24 presses by Condition
  — S2 §11); botch gates (skill/rope-run/springboard — S2 §5); weld grab +
  lift-by-force (S3 §4, S4 §6–§7); KO (impulse trigger + damage spike → one down
  state, velocity damage — S3 §4.8, S4 §9–§10); rope verlet sim + over-the-top
  detection (S3 §4.10, S2 §12); safety governors (angular cap 7 rad/s — the
  reconciled choice over HFF's 10 — velocity-delta clamp, NaN rejection — S3 §3,
  S4 §3); state switch (S2 §2, S4 §4.4/§12, S3 §4.6/4.7). Pinned by
  `test_s5_physics.cpp` (written, not run in the S5 session — see Verification
  above). Formulas chart: `docs/physics/s5_physics_formulas.svg/.png`.
- **Combat graph, Phase 1 (S1 §4.12):** `UBannonCombatGraph` (BannonCore, on the
  match manager) — content-driven graph, three-input signature (intent gameplay
  tag + instigator state + target state, both states reusing
  `EBannonOpponentState`), context tags as entry points, GAS-coupled. The
  resolver's `ResolveViaGraph` consults it first and falls back to the typed
  entries. Phase 2 moves the typed entries' routing into graph data; Phase 3
  removes the typed entries.
- **Pre-match Shot Caller (S1 §1):** `UBannonPreMatchSpotCaller` (BannonCore, on
  the match manager) — the UI/flow + data side meeting M5's native planned-spot
  queue (it does NOT rebuild the queue). Set-piece catalog (6 entries,
  `assets/data/prematch/set_pieces.json` — incl. the 4-stacked-tables set piece
  and the six-table scaffolding max); call-out flow (3 picks per side, 1P = player
  picks + AI agrees); shared match-points pool fed by the resolver (Flow events,
  weapon hits, big bumps); threshold unlock + spawn at pre-defined placement
  (during a camera cut); three-slot tracker (Pending → Armed → Hit | Missed);
  promoter bonus to BOTH fighters via the existing GAS path, tagged
  `Bannon.ShotCaller.PreMatchSpot`. The UMG widget is Blueprint work (not in this PR).
- **Ghoul system (S1 §2):** `UBannonGhoulMeter` + `UBannonGhoulFeed` (BannonCore,
  one per fighter). Meter 0–100, no decay (weapon hit +8, weapon spot +20, feed
  tick +2/s — BANNON TUNING); 3 pose-gated finisher slots, meter cost 100, meter
  resets to 0; templates in `assets/data/ghoul/ghoul_finishers.json` (Weed Whacker,
  Kenzans, Needles — per-wrestler assignment is follow-up). A finisher plays the
  cinematic close camera on the VICTIM (camera director's `TriggerCloseUp`) and
  leaves a lingering effect (DoT + weakened) that NEVER ends the match (the bleed
  clamps at 1 HP). The feed is its own component (lockup → rear hold → headlock,
  3 s/stage, context spots from nearby environment features).
- **Wiring:** the resolver feeds the Ghoul meter on weapon hits and the pre-match
  pool on Flow events / weapon hits / dives; the match manager creates the graph +
  pre-match caller and binds `OnSetPieceHit` to the GAS ability; the fighter gets
  a Ghoul meter + feed; the camera director gains `TriggerCloseUp` + the
  off-screen swap window (a general service, not a Ghoul-only trick). Tags:
  `Bannon.Ghoul.*` + `Bannon.ShotCaller.PreMatchSpot`. Rules wrapper:
  `Rules_bannon_physics_s5.cpp` (one TU, all ten headers).
- **Provenance (honest labels):** CPW numbers are published-exact; GB numbers are
  observed (grab break + stamina drains INFERRED); HFF numbers are
  [HFF-PROVISIONAL] — decomp mirror, re-verification against the completed download
  pending (S3 §6.1, blocked on the disk freeze); everything else is BANNON TUNING,
  marked in the code. Full table: `S5_PHYSICS_DESIGN.md` §5.

## The KoC2 connection (recorded per the parent's note)

King of Colosseum 2 (Lane E) has a crowd-psychology system where you **please the crowd
to advance** — the same idea as P8's crowd-momentum coupling, from the other direction.
P8 spends crowd energy on in-match performance; KoC2 spends it on career advancement.
Both read the same number: `crowdFavor` (0..1) in `bannon_crowd.h` is the shared
currency. When the KoC2 crowd-psychology data lands, it should read `crowdFavor` (via
`UBannonCrowdCoupling::GetCrowdFavor`) rather than inventing a second crowd score — one
crowd, two directions.

## P5–P7/P9 — built this lane (W5, stacked PR B)

All four deferred rows are built now; the table keeps the original build plans
with the built status attached (see the "W5 P5–P7/P9" section above for the detail).

| # | System | Reference | Build plan (home named) + status |
|---|---|---|---|
| P5 | Light tubes + rope tangle | UV §3, §5; NB §3 | **BUILT + WIRED (W5).** (a) Light tubes: native `lightTubeImpact` + `BannonDynamicObjectShattering` built out; resolver `ResolveLightTubeHit`. (b) Rope tangle: `BannonDynamicRope` + `Tangled` state on the corner-trap machine, escape via `ropeEscapeStep` (the `cornerEscapeStep` shape, wrap depth as extra distance); resolver `ResolveRopeContact`. Acceptance met: light-tube strike shatters with damage (+ the `OnObjectShattered` delegate for debris); a whipped opponent can end tangled with a working escape. |
| P6 | Deathmatch logistics pack | UV §1, §3, §5; NB §3 | **BUILT + WIRED (W5).** (a) Create-A-Ring: `RingSide`/`RingLayer` + `ropeContact`/`ringLayerImpact` in `bannon_arena.h`; `ABannonArena` owns 4 ropes + the layer config. (b) Crowd-thrown weapons: `ThrowWeapon` + `OnWeaponThrown` on `BannonCrowdWeaponHandoff`; resolver `ResolveCrowdWeaponHandoff`. (c) Table scaffolds: `BannonDestructibleAnnounceTables` built out over the `tableImpact` law (250 N); resolver `ResolveTableSpot`. (d) Dive height tiers: native `diveTier`/`diveDamage` — fall-velocity based, deliberately NOT on the existing (capped) damage curve; `ResolveDive` floors damage on the fall height. |
| P7 | Create-A-Weapon authoring | UV §2 | **BUILT (W5) — in-match equipping still open.** Native `buildCustomWeapon` (mass/length/material/barbed tradeoffs) + `UBannonCreateAWeaponLibrary` + `FBannonMovesetState.CustomWeapons` persistence. The builder + persistence meet the acceptance; a built weapon appearing in-match waits on weapon actor classes (none exist in C++ yet — same gap as the handoff's class map). |
| P9 | Overexertion extended | NB §2 | **BUILT + WIRED (W5).** Rope-break: `ropeEscapeStep` (corner-escape shape, wrap depth as the progress bar). Kickout: `pinKickoutFatigued` / `pinKickoutCrowdFatigued` threaded through the resolver (+0.25 fatigue per escaped pin, up to -35% reserve). Submission: `UpdateSubmission` rewired onto the native `submissionStep` law (no more random walk) + `submissionStruggleState` mirroring the lift model. Acceptance met: a gassed wrestler fails a heavy kickout they would make fresh (pinned by `test_w5_p5p9`); the attempt still costs stamina (the law drains it). |

## IP guardrails (from the gap plan — followed)

- No real wrestler names/likenesses, no real promotions, no trademarked terms. Systems
  and design DNA only. (The deep dives name real deathmatch wrestlers as a warning —
  none of those names appear in any file this lane wrote.)
- No copied code, art, or text — everything is re-implemented from described mechanics
  in Bannon's own engine and universe.
- No partnership claims. Outreach got no response as of 2026-10-05.
- "Shot Caller", "Flow", "Crowd Momentum" are generic descriptive names for the
  mechanics as described in public sources, implemented originally here.

## What still needs Mars's call

- The GameplayAbilities module dep + real GAS ability and `climbTurnbuckle` are DONE
  (W5, above), and P5–P7/P9 are built on the stacked `muse/w5-northstars-p5-p9`
  branch (PR B). What is left is the first real UE compile (needs a machine with the UE
  toolchain), and wiring the arriving AKI/2K/VPW2/KoC2 move data into Shot Caller spots
  (spots get dramatically better the moment they can name real moves — move-data row
  ids still wait on the move-data lanes).
- (M5) The move-execution seam + planned Shot Caller spots are DONE (above) on the
  stacked `muse/m5-physics-seam` branch — merged to `main` in sweep 6. The
  M5 native test still needs its ctest run (blocked in the M5 session, see
  Verification above), and the first real UE compile is still ahead.
