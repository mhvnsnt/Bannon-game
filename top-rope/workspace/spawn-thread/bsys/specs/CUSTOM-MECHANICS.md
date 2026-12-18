# CUSTOM MECHANICS ON TOP (lane (d))

Mars's documented custom mechanics, built on the 2K26 combat base (PR #438).
Spec sources: `docs/controls_and_mechanics_spec.md` (Mars's words) +
`~/workspace/bannon-controls/CONTROLS_SPEC.md` (provenance). Only what those
specs document is built here; proposals are flagged, conflicts excluded.

Layering law (banked): this layer CALLS existing combat/physics code —
`registerHit`, `triggerKnockdown`, `exitRagdollToGetup`, `move2D`,
`performTaunt` — and never reimplements combat maths.

## Files

| File | Role |
|---|---|
| `tools/retarget/bricks/BANNON_CUSTOM.js` | Canonical brick (IIFE). Edit here, re-inject; never hand-edit the injected copy. |
| `tools/retarget/inject_custom.py` | Anchor-count-guarded injector for both engine files (14 edits; aborts if any anchor count != 1). `python3 tools/retarget/inject_custom.py --check` audits anchors without writing. |
| `BANNON_v150.html`, `BANNON_v150.src.html` | Engine files, injected (brick + splices). |
| `docs/CUSTOM-MECHANICS.md` | This file. |

## What it builds

### C9 — STUN (yellow gauge, tap to shrink, LB to rise)

Mars: "A stun mechanic when u are knocked down that makes a small circle
gauge that gradually decreases as u tap buttons and helps u get up faster
and decrease the yellow stun bars, which lets u move and control ur
character again and u can get off the ground after ur not stunned anymore
by pressing LB."

Measured before this work: the v154 yellow ring reads `downTimer`, which
only the corner module ever sets (tree-of-woe / rope-drape slumps,
1.0–1.2s). Normal ragdoll knockdowns never set it, so the gauge never
showed and `__stunMash` never helped. This system owns the clock instead:

- On knockdown (ticker in the `Fighter.prototype.update` wrapper —
  `updateProcedural` is not called while ragdoll), `f._customStun =
  { t, max, daze }` with `t` mirroring the engine's own rest formula
  (1.3 × stamina × hp × self-hurt), so the stun clock matches the natural
  rest the engine already computed. `downTimer` is zeroed on init so the
  v154 gauge hands over cleanly — one gauge is ever visible.
- The gauge drains by time (dt) and by mashing (any face button tap
  −0.14s, the v154 `__stunMash` value, extended by wrapping `__stunMash`
  to also drain `_customStun.t`). Yellow ring over the head (46px SVG,
  same geometry as v154), projected via `worldJoint('head')`.
- While the clock runs, the fighter CANNOT rise: `exitRagdollToGetup` is
  wrapped and returns without rising (all rise paths funnel through it).
- Once the gauge clears, the PLAYER stays down until LB — the ZONE button
  (the engine's documented LB equivalent) or TAB on keyboard — is pressed;
  the CPU rises on its own once clear. While down, the zone label reads
  `ZONE: STUNNED` or `ZONE: GET UP`.
- Fail-safe: past 8s down (the watchdog's own threshold) the rise is
  allowed regardless, so a dead ticker can never trap a body. KO'd
  fighters (hp ≤ 0) are untouched by the gate.

### C10 — DAZE (purple gauge, longer, groggy)

Mars: "a daze meter similar to the stun meter but that lasts longer and
makes the person who is dazed groggy for a longer time than a stun, and it
has a purple circle gauge bar instead of the yellow one."

- Same system as stun, purple ring (`#b26bff`), duration 2.2× the stun
  clock. Recovery inputs are the stun's (tap to shrink, LB to rise) —
  PROPOSAL (CONTROLS_SPEC §3; Mars didn't specify daze recovery
  separately).
- TRIGGER (implementation decision — Mars specified the mechanic, not its
  trigger): a knockdown while the fighter was already rocked (`rockedT >
  0`) or in `stun`/`stumble` state dazes instead of stunning — the
  engine's own escalation path (a follow-up while rocked drops you), so
  the daze marks the harder drop. No separate finisher rule: finishers
  usually land on an already-rocked opponent, so they daze through this
  rule.
- GROGGY: after rising from a daze, `_groggyT = 3s` and move speed is
  0.6× (a `move2D` wrapper scales the intent — the engine's own movement
  function, not a reimplementation). No reversal block while groggy (not
  specified).

### C11 — GROUND FIGHTING (fight, move, grapple, strike from the ground)

Mars: "U can fight and move and grapple and strike while u are in the
ground, and when standing."

Before this work there was no ground-fight path at all: `playerAttack`
and `startAttack` both refuse down/ragdoll, and the touch handler swallows
every action-button tap while down into `__stunMash`.

- GATE: ground fighting is available when down AND the stun/daze gauge
  has cleared. While stunned, face buttons mash the gauge (C9). Once
  clear, the same buttons fight. The touch handler's down-gate and the
  `playerAttack` down-guard (the keyboard choke point — J/K/L call
  `playerAttack` directly) are both spliced to ask the brick.
- STRIKE (X/A = jab/cross/kick while down): up-kick / ground elbow.
  Range check (≤ 1.1m), face the opponent, impulse the striking limb on
  the ragdoll (the ragdoll IS the animation), then the real
  `registerHit(f, move)` with a complete move object — damage, block,
  knockback and momentum all come from `registerHit`. Out of range = a
  visible leg kick that whiffs.
- GRAPPLE (B/grab while down): leg-grab trip. Range check, face opp, leg
  impulse, then `registerHit` with a THROW move (pierces block, LOW,
  power 30) + `opp.triggerKnockdown(f.dir, 1.0)` for the reliable drop.
- MOVE (stick while down, stun clear): CRAWL. The ticker reads the
  brick's own stick state (own read-only listeners on `#joystick` +
  WASD/arrows — `joy`/`keys` are lexical in the input IIFE, not on
  `window`) and applies a small per-frame pelvis impulse toward the stick
  direction (0.05 × V2IMP/frame — slow by construction; tuning knob).
  Player only; the CPU rises once clear instead of crawling.
- Cooldown: 0.5s between ground attacks. CPU ground-fighting is NOT in
  this PR (the AI brain would need a ground-fight decision) — follow-up.

### C8 — Signature meter fills 50% faster (uniform rule)

The hit path already embodied it (7.5 below the 50-point signature
threshold vs 5 above). The brick's `window.__momGain(f, amt)` applies the
same one-function rule to every other in-match gain: combo +4, run +dt×9,
rope rebound +22, impact-taunt +5, taunt +7/9, reversal +16 (7 injector
splices, each with a defensive ternary so a missing brick degrades to the
old amount instead of throwing inside a hot path). Untouched: decay,
spends, Crowd momentum (universe/sim), payback/ability momentum.

### C3 — TAUNTS 4+1 per direction

Mars: "there will be crowd taunts, opponent taunts, wake up taunts. Like
2k. 4 for each, and a 5th for each if u use the button modifer (LT)."

- The brick builds a 5-slot kit per fighter per direction
  (`kit5Of(f)`). Slot 1 is the fighter's existing kit entry (equipped
  overrides respected). Slots 2–5 are deterministic draws from
  `BANNON_TAUNTS.catalogue()` (19 clips), distinct within a direction;
  the 20th draw necessarily repeats one clip — the repeat lands on
  down[4] (the LT 5th of down).
- SELECTION (PROPOSAL — Mars specified 4+1, not the selection mechanism):
  tap a D-pad direction = slot 1; tap the same direction again within 1s
  = cycle 2 → 3 → 4 → 1; LT + direction = slot 5. LT = RUN button
  (`heldBtns['run']`) or the 'R' key.
- Integration: the brick wraps `window.performTaunt` outermost (after
  BANNON_TAUNTS' own `__bt` wrap), sets `f._tauntKit[dir]` to the
  selected entry, and calls the original — the announce label, impact /
  strike mode, momentum and animation all follow the selected entry with
  zero changes to the taunt module.

### C15 — Busted open / Cut Value

Mars: blood "only activated at certain points when a hit or attack does
just enough or a random critical amount of damage to the head or face."

The random-crit half already existed (`applyDamage`: head hit + impact
> 150 + head parts > 60 → chance to set `isBleeding` + "BUSTED OPEN!"
announce; blood decals drip). This PR adds the hidden accumulator: every
head strike banks `impactIntensity` into `opp._cutValue`; over the
threshold (`window.CUSTOM_CUT_THRESHOLD`, default 1200 ≈ 6–8 solid head
strikes) and not already bleeding → `isBleeding = true` + the same
announce. The probability path is untouched — both routes coexist, exactly
as Mars worded it (threshold OR random crit).

## Verified present — no code (documented here so nobody re-builds them)

| # | Mechanic | Evidence |
|---|---|---|
| C2 | Reversal prompt (◇ glyph over head) | v154 module: `◇` glyph projected over the player's head during the reversal window; `__tryReversal` with mistimed lockout + AI rolls. |
| C5 | 5 sig + 5 fin slots | `pickEquipped(f,'SIGNATURE'/'FINISHER')` cycles equipped slots; signature spends 50 + banks a finisher, finisher fires at 100 or banked. |
| C6 | Momentum from moves + reversals + taunts | Hit, combo, reversal (+16), taunt (+7/9), impact-taunt (+5) gains all present. |
| C7 | Signature fills a finisher slot | `p.momentum-=50; p._finBank=min(3,+1)`; banked finisher spends below 100. |
| R1/R6/R7 | Apex position stick, struggle mash, exertion | Implemented. |

## Out of scope (explicitly)

- **C1 full Xbox mobile layout** — PHASE 2, separate PR. A UI + input
  feature at least as large as these mechanics (camera joystick, RB
  wiring, CSS/HTML rework). The mechanics here are input-agnostic (they
  ride the existing buttons: zone = LB, run = LT, mod = RT, action
  buttons, taunt cluster) and work under either layout.
- **R8 tap-vs-hold grapple strength** — CONFLICTS with 2K26 X-vs-A; needs
  Mars's word. The 2K26 base stands.
- **R2 Shot Caller live input, R3 Ghoul input, R4 reversal 5-segment
  mapping, §4 dodge inputs** — no binding documented; proposals only.
- **C13 pacing options** — match-options menu; separate UI work.
- **C14 surface damage, C16 anatomical hitboxes / Point of Attachment**
  — physics lane territory.
- **R5 combo scoring** — blocked on execution-risk go-ahead.
- Pin re-probe, chop reach, lariat root motion — combat lane follow-ups.

## Injector splices (14, all anchor-count-guarded)

1. `custom-brick` — the brick, right after the K26 combat brick.
2. `registerHit-exposure` — `window.__registerHit = registerHit;`
   between `registerHit` and `applyDamage` (belt-and-braces; the brick
   prefers the live `window.registerHit` and falls back to this).
3. `action-gate` — the v154 mash line in the action-button handler
   becomes the brick gate (stunned: mash + consume; clear: fall through).
4. `playerAttack-ground` — the down-guard routes downed fighters to
   `BANNON_CUSTOM.groundFight` (the keyboard choke point).
5. `zone-lb-rise` — top of the zone button's `fire` handler: while down,
   ZONE is rise-only (no pin/sub/whip fall-through).
6. `zone-context-label` — `getZoneContext()` returns `ZONE: GET UP` /
   `ZONE: STUNNED` while down.
7. `mom-combo`, `mom-hit`, `mom-run`, `mom-rebound`,
   `mom-impact-taunt`, `mom-taunt`, `mom-reversal` — the C8 sites.
8. `cut-value` — the C15 accumulator in `applyDamage`'s blood block.

Brick wraps (no splices needed): `Fighter.prototype.update` (ticker),
`Fighter.prototype.exitRagdollToGetup` (rise gate),
`Fighter.prototype.move2D` (groggy), `window.__stunMash` (mash drains the
clock), `window.performTaunt` (4+1). Every wrap is try/catch-guarded and
never throws; the ticker runs on the hottest path in the engine and HEAL
quarantines methods that throw.

## Verification

- Static: injector anchor audit (14/14 in both files), `node --check`
  on the brick, `check_syntax.cjs` on both injected engine files
  (293 script blocks, 0 errors), brick smoke test
  (`custom/test_brick.cjs`, Node harness with stubbed engine globals —
  stun/daze/ground/taunt/momentum assertions all pass).
- Live (VM playtest, gated on mem avail > 4 GB sustained): stun gauge
  appears / mash shrinks / LB rises / no rise while stunned; daze purple
  + longer + groggy slow move; ground X = up-kick (opp hp drops), B =
  trip (opp goes down), stick = crawl; momentum gains 1.5× below 50;
  taunt D-pad cycles 4, LT + D-pad plays the 5th; `_cutValue` grows and
  eventually sets `isBleeding`. Video proof in real matches, phone
  conditions 412×915 throttled. Probe live state with
  `window.BANNON_CUSTOM.stats()`.
