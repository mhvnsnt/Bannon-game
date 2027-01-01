# Top Rope lane 7 — coherent fight flow spec — Jan 1 2027 — Muse Fringe

Owner v1082 verdict Jan 1 2027, exact: "They're literally just doing random
stuff the whole match they're not look like they're coherently fighting you
need to get everything from WWE 2K26 into this bro like I can't name
everything that's wrong bro it's too much stuff wrong with this."

Base: Bannon-game main 69c2aef0 (lane 2 donors) + audit d1e49dd40b +
lane 1 350e1f1d (controls tables, 263 extraction targets, state graph 0,
MirrorMoves offset held). CAM bound repo 1,684/14,999, file-known 11,727,
Savi wiring 5,278 reported. Idle was tie_up, walk stumble.

## Why it looks random — root cause, named

Dispatch today is position (13 in BANNON_GAMEPLAY_2K26 SLOTMAP) × input →
slot. There is no per-fighter state, no opponent-state validity check, no
phase lock, no range/facing gate at fire or contact, receiver is
plan-driven except 28 held opponent tracks, reversal pools (11 categories)
have no per-move window frames, CPU weights (cpu_logic) are not filtered by
state validity, and idle/walk picks were tie_up/stumble. Any one of those
reads as random; together they are the v1082 verdict. Coherence is not more
clips first — it is a state machine that refuses invalid moves.

## Held fight-flow material (audited this lane, counts in audit_held.json)

- CAM 14,999 records; clips-animit 6,405 + 216 pairs; MotionAreaData 393
  areas tiling motion IDs 0..65534 (bf01 file).
- CharMoveSetDataTable: 673 wrestlers × 358 slots, 156,905 assignments,
  5,443 motions. Moveset schema 25 categories / 439 slots / 71 styles /
  36 paybacks / 30 comebacks; AI priority/repetition/timing tables.
- Positions registry 32 positions / 3,246 entries; dispatch SLOTMAP 13
  positions; REV_POOL 11 reversal categories.
- Clip roles 101 (ATK 48 / VIC 29 / REV 23 / ENT 1); opponent tracks 28
  (lift 11 / deliver 11 / full 5 / carry 1), dock median J [0.759,0,-0.032];
  strike pools 141 clips with contactT (CANDIDATE, not wired — file status);
  contact timing strikes 5 / grapples 11.
- Zoning edges 15/15 dedicated-held; prematch 146, apron 71, rope-corner
  358, dive 301, edges 89 packs.
- CPU logic: 8 archetypes × 17 situations, Fire Pro AIParam shape
  (decompile-verified shape; percentages are Bannon defaults per the file's
  own note, never 2K26 values). Balanced 34 rows / 209 weighted options.
- MotionParameterGroup 44,736 tables + GameAnimData tables held, field
  names absent, semantics unproven (lane 1 evidence).
- Donor structure held: Tekken tkmovesets (owner game-reverse-engineering,
  479 files) t8-structures 20 tables — Reactions, Requirements, Hit
  conditions, Pushbacks, Cancels, Extra/Start/End properties, Moves
  (0x448), Parry; SF6 REE Content Editor pinned 9e2e0bb3 with
  Motfsm/Tmlfsm/MotList loaders in tree; Def Jam FFNY 1,678 / Vendetta 782 /
  Urban Reign 862 recomp files held in owner repo (lane 2 registry).

## Exact zeros (never claimed held)

Compiled 2K26 character state-machine graph 0. MirrorMoves.jsfb 0 held
(bf01 offset 2,756,718,378, stored 460 / expanded 1,356). Targeting/turn
graph 0. Per-move reversal window frames 0. Sell/reaction branch tables 0.
2K26 CPU AI weights 0. SF6 fsm data 0. Tekken 8 meshes/clips 0. Get-up /
sell / loco dedicated clips partial on older motion; 263 named extraction
motions / 62 banks (lane 1). Tree audit of Bannon-game main (24,314 paths):
statemachine 4, mirrormoves 0, motionparam 0, pairing 0, transition 0.

Pre-done pull routes: Aurora Forge free Stable + Oracle fg-01 stream for
MirrorMoves / MotionParameter / ADEFS payloads (lane 1, owner go-ahead gate
on running Aurora); REE Content Editor pinned for SF6 motlist/fsm from own
PC copy; tkmovesets held docs for reaction/cancel table structure; Fire Pro
PWGR via own Steam copy AssetRipper/ILSpy (lane 2). No scratch decomp.

## The spec (this pack, machine-readable)

- `state_graph.json` — 33 states, 69 transitions. Every state/transition
  source-tagged HELD_FILE / HELD_MODULE / HELD_DOC / DONOR_STRUCTURE /
  GAP_NAMED. Diagram: ENTRANCE→IDLE⇄WALK/RUN/TURN; IDLE→STRIKE /
  GRAPPLE_FRONT / GRAPPLE_BACK / BLOCK / APRON / TOP_ROPE / WEAPON_HELD /
  TAUNT / PIN_ATTACKER; GRAPPLE→CHAIN/LIFT/CARRY/DELIVER/WHIP_RUN/
  SUB_ATTACKER; DELIVER→DOWN_FACEUP/FACEDOWN/SELL_STAND; SELL_STAND→
  IDLE/GROGGY; GROGGY→DOWN; DOWN→DOWN_SELL→GETUP→IDLE or PIN/SUB
  defender; WHIP_RUN→ROPE_LEAN/CORNER_LEAN→RUN/GRAPPLE; TOP_ROPE→DIVE→
  DELIVER/miss DOWN; REVERSAL_WINDOW swaps ATK/VIC into DELIVER;
  PIN/SUB→FINISH.
- `pairing_targeting_rules.json` — P1–P10: paired binding on one clock,
  opponent-track anchor + grip-lock no-float, facing cones, reach numbers
  from moveset_schema (closure 0.62, clean 0.82, max 1.14), zone validity,
  MirrorMoves-only mirroring, contact-frame-only hits, no fallback bank.
- `reaction_chains.json` — 10 chains (light/heavy strike, grapple slam,
  whip, corner, pin, submission, reversal, dive, getup pressure) + sell
  table gap named with Tekken Reactions structure as donor shape.
- `ai_decision_flow.json` — state pair → cpu situation → tier → weighted
  pick → validity filter (G1–G6) → priority/repetition/timing → same
  dispatch as player; decision cooldown in locked states.
- `anti_random_gates.json` — G1–G12. Law: no move without state + pairing
  + target validity; failed gate = no fire + named log, never a random
  substitute. G8 is the direct fix for CPU randomness; G9 bans tie_up idle /
  stumble walk picks; G12 logs every fired move for audit.
- `validate_fight_flow.py` — runnable gate checker: spec integrity
  (reachability, dead-ends, guards, sources) + 10 simulated gate decisions
  (grapple-downed, strike-through-pin, unpaired grapple, out-of-range hit,
  groggy grapple all rejected). PASS Jan 1: 33 states, 69 transitions.
- `audit_held.json` — counts, zeros, donor holdings, root cause.

Owner controls/physics/extras stay on top of this base (apex lift stick,
dynamic pins, misdirection, selectable reversals, zone/mod/jog buttons):
they enter as extra transitions/guards on the same graph, never as a
parallel random dispatch.

## Ranked wiring order for Savi

1. Per-fighter state variable + state_graph transitions in dispatch;
   G1/G2/G6 gates first (kills most randomness alone).
2. G9 idle/loco pick fix (GEN_IDLE_STANCE / LOCO_* role-asserted) +
   facing=velocity, TURN state.
3. Pairing binding G3 + opponent-track anchor for lift/carry/deliver;
   receiver on same clock, end-pose state G11.
4. Range/facing/zone gates G4/G5 using moveset_schema reach + 32-position
   registry; contact-frame hits G10/P10 (wire strike-pools contactT).
5. Reaction chains: SELL_STAND/GROGGY/DOWN_SELL/GETUP timers + stun meter;
   sell/getup clip extraction from lane 1 targets.
6. Reversal windows G7: category pools now, per-move window frames when
   ADEFS/MotionParameter payloads land.
7. CPU: bind cpu_logic situations to state pairs + G8 validity filter +
   decision cooldown; archetype/style weights on top.
8. Pin/submission flow states + meters, rope-break, whip/rebound chain.
9. G12 match log + validator in CI; coherence proof = full-match log with
   zero gate violations + video, not stills.
10. Extraction waves behind it: MirrorMoves, MotionParameter semantics,
    263 motions, SF6 fsm/Tekken reaction tables as donor structure.

Sign: Muse Fringe
