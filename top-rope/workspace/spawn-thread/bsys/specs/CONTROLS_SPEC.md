# Bannon Controls Spec — 2K26 Base + Mars's Custom Layer

**Status:** DESIGN ONLY. No engine changes in this document. Implementation is queued
behind the playability fix (PR #171) and its deploy.

**Mars's directive (2026-11-20 ~14:23, voice-to-text):** "we going to use mostly the
2k26 inputs and stuff but then I have some custom inputs and some custom sticks and
mechanics in my game that we got a tie in and put on top of it… we got a whole bunch
of extra things that I kind of made that are like extra mechanics and extra input that
will build on top of the WWE 2K inputs and controls."

**Mars's corrections (2026-11-20 ~14:25):**
- 2K26 is the BASE. Puroresu/other games fill the gaps. He needs the BEST moves —
  the stuff from 2K26 PLUS anything he's missing.
- The constraint is INPUTS. There are only so many inputs, so a wrestler CANNOT have
  both versions (2K26 + puroresu) active at once. Keep every variant in the data;
  the game makes versions SWAPPABLE — one live at a time, player picks which.
  This is the WHOLE moveset, not just dives (dives were only the example).
- So the dive-input design is NOT "different inputs per dive so all dives are usable
  at once." The version swap IS the solution: the live version's dives fire on the
  base dive inputs (§5).

## Provenance — read this first

This spec mixes four kinds of material. They are labelled everywhere they appear:

- **MARS'S WORDS** — passages in Mars's own voice, from
  `docs/controls_and_mechanics_spec.md` in the Bannon repo (his design notes, typos
  and all) and from his 2026-11-20 directives. These are the law.
- **REPO** — design docs and code already in the Bannon repo (MOVESET_2K.md,
  GRAPPLING-SYSTEM.md, MDICKIE_QUEUE.md, the engine, native headers). Written by
  agents from Mars's direction and teardowns; not all of it is Mars's verbatim word.
- **2K26 VERIFIED** — WWE 2K26's real control scheme, from The SmackDown Hotel's
  full 2K26 controls guide (fetched 2026-11-20), corroborated by games.gg, spottis,
  and magicgameworld. 2K26 kept 2K25's scheme unchanged. 2K26's own files confirm
  the scheme exists in-game (`MM_Tile_Extras_Controls`, `InputSettings`,
  `ControllerAssignment_Screens.jsfb` in the UI catalog) but the button mapping
  itself was not decoded from the game's files — the public guides are the source.
- **PROPOSAL** — my design work: how the pieces compose, and answers to questions
  Mars hasn't ruled on yet. Clearly marked. Nothing here is presented as his word.

One warning about `docs/controls_and_mechanics_spec.md`: it is a paste of a Gemini
session about a prototype called "Sovereign Strike." It mixes Mars's own prompts
(his voice, his mechanics) with Gemini's elaboration (the "Contextual Virtual
Gamepad" breakdown: Drag to Sprint, Interact/Climb button, Modifier/Sovereign Sigil
toggle, swipe taunts, Target icon). **The Gemini parts are AI-generated design, NOT
Mars's words.** They are referenced in §6 only as a candidate mobile layout, and
one part of them CONFLICTS with Mars's own requirement (see §6).

---

## §1. Mars's custom mechanics — what I found

### 1a. Found in Mars's own words (docs/controls_and_mechanics_spec.md)

**C1. Full Xbox layout on mobile.** "Controls will be like this, Xbox controller
mapped out in a mobile style, ever button Xbox has is on the screen in a non
cluttered fashion. A b x y, d pad, directional joystick, camera joystick, lb rb RT
and LT, pause button. Need to be able to pause the game and control the menu and
select option and choices in the pause menu wit a and go back to the game wit b or
by pressing pause again. For controls it will look kind of like the mdickie games
on the screen. Transparent button UI, and a extra button that hides the controller
ui and makes it reappear. The controlls will closely mirror WWE 2k26. Exactly the
same pretty much."

**C2. Reversal prompt.** "I want a small y button want a visual prompt to flash on
screen above the models that has chance to reverses head when it is time to reverse
(like 2K)." — Same as 2K26's reversal icon over the Superstar's head. No conflict.

**C3. Taunts: 4 + 1.** "there will be crowd taunts, opponent taunts, wake up taunts.
Like 2k. 4 for each, and a 5th for each if u use the button modifer (LT)."
- 4 crowd taunts, 4 opponent taunts, 4 wake-up taunts, + a 5th of each on LT.
- 2K26 has 1 taunt per D-pad direction (+ favorites on Space+2/3 on keyboard).
  Mars wants 4 per direction + a 5th on LT. The 4-per-direction selection is a
  design gap — see §3 (proposal: tap cycles / hold-and-pick).

**C4. Directional attacks and grapples.** "same for attacks and grapples, one for
each direction, one for grapple and light grapple and heavy grapple."
- One attack/grapple per stick direction, in light and heavy. Matches 2K26's
  L-direction + X/A system. No conflict.

**C5. Five and five.** "5 signature slots, 5 finisher slots." Matches the 2K26
moveset model (MOVESET_2K.md: 5 Signature + 5 Finisher slots, 3-stock Finisher
meter, Super Finisher spends all 3). No conflict.

**C6. Momentum/spirit meter.** "a momentum/spirit meter that fills up by performing
moves and reversing opponent actions, and a taunts could also affect momentum boost."
- 2K26's Momentum meter fills by performing moves, taunting, and dealing damage.
  Mars adds: reversals fill it too. Small extension, no input conflict.

**C7. Signature feeds the finisher bank.** "Using a signature automatically fills one
of your finisher slots in ur finisher bank." — Same as 2K26 (landing a Signature
earns a Finisher immediately and empties Momentum). No conflict.

**C8. Signature meter fills 50% faster.** "the spirit meter for signatures fills 50
percent faster than the spirit meter for finishers." — A tuning rule, not an input.
No conflict.

**C9. STUN mechanic (yellow).** "A stun mechainic when u are knocked down that makes
a small circle gauge that gradually decreases as u tap buttons and helps u get up
faster and decrease the yellow stun bars, which lets u move and control ur
character again and u can get off the ground after ur not stunned anymore by
pressing LB."
- Knocked down + stunned → yellow circle gauge over your head → tap buttons to
  shrink it → when clear, press LB to get up.
- 2K26 has a Stun Meter (fills from light attacks; a stunned superstar can't
  reverse) and Instant Recovery (RB from the ground). Mars's version is a
  tap-to-recover gauge + LB to rise. The LB-to-rise input is custom.
- Presentation note: the gauge appears OVER THE PERSON'S HEAD. Per the Bannon
  Presentation Standard, a prompt over a body is a glyph only — the gauge is a
  circular meter, not text, so it complies.

**C10. DAZE meter (purple).** "a daze meter similar to the stun meter but that lasts
longer and makes the person who is dazed groggy for a longer time than a stun, and
it has a purple circle gauge bar instead of the yellow one, both stun and daze gauge
paper over the person who is stunned or dazed head when they are triggered whenever
they are triggered individually."
- Daze = stun, but longer-lasting and groggy; purple gauge instead of yellow.
  Same input handling as stun (tap to shrink, LB to rise once clear) — PROPOSAL;
  Mars didn't specify daze recovery inputs separately.

**C11. Ground fighting.** "U can fight and move and grapple and strike while u are
in the ground, and when standing."
- The DOWNED wrestler can fight from the ground — strikes and grapples from your
  back — not just get up. This goes beyond 2K26 (where being grounded mostly means
  you're being attacked or recovering). Same face buttons, grounded context.
  Deliberate deviation from 2K26, per Mars's words.

**C12. Every position and situation.** "multiple variations of wrestling moves from
different places and positions like kneeling, sitting, siitin in the corner. Facing,
from behind, opponent grounded and u standing in the corner. Corner springboards,
apron to inside the ring or outside the ring spring boards and planchas, same fire
from the corner and every position, corner front, corner from behind, avalance, top
rop from behind, middle rope, top rode dive, middle rope dive, opponent on apron,
oppont outside of ring, etc, every position and situation that y can do in wrestling
empire or WWE 2k26 pretty much."
- The moveset already covers this (358 slots, position-based). No new inputs —
  position + button selects the move, the 2K26 way.

**C13. Match pacing options.** "the health and stamina and momentum do not run out
or fill too fast, so the match feels real paced, unless u set for slow or fast
momentum or set up the match or match options where it starts with low or high
health or start wit finishers or signatures or not etc." — Match options, not
inputs. No conflict.

**C14. Surface damage.** "a robust arena and wrestling ring fully made with full mat
and rope physics with difference in damage from hitting a concrete floor, a padded
flor, a wrestling mat, or landing on a table, apron, or ring post, turnbuckle, turn
turnbuckle with pad, safety barricade or metal guard rail, ladder, steel chair,
steel steps, barb wire, thumbtacks, glass, etc, trashcan, anything u can possibly
collide into or impact, that we know and feel the difference." — Physics, not
inputs. No conflict.

**C15. Busted open / blood.** "the opponent can be busted open by any move to the
face or back or too of the head at anytime… a bloodshed or blood state that only
activated at certain points when a hit or attack does just enough or a random
critical amount of damage to the head or face and causes the opponent to be cut or
gashed… blood gradually becomes more flowing and messy as they take face or head
damage, until they are dripping blood on the mat or floor." — A hidden Cut Value
system. No input. No conflict.

**C16. Anatomical hitboxes + lift physics.** "Mapping actual collision volumes to
every bone… a kick to the leg actually affects leg health and can cause a limp" and
"a 'Point of Attachment' system where the wrestler delivering the move literally
'drivers' the opponent's ragdoll into the mat." — Physics, not inputs. The
LIFTPHYS struggle system (§1b) is the live form of the lift physics.

### 1b. Found in the repo (implemented or designed — REPO, not all Mars's verbatim words)

**R1. Apex position stick** (MDICKIE_QUEUE.md — implemented, verified in-harness).
"persists on-screen during a match; flick / IJKL = turn front<->rear,
lift-grounded (new startGroundLift), avalanche-perch, tree-of-woe."
- THIS IS A CUSTOM STICK. An on-screen stick that stays up during a match. Flick
  it (or IJKL on keyboard) to turn the opponent front-to-rear, lift a grounded
  opponent, perch for an avalanche, or set a Tree of Woe.
- 2K26 covers turn (R-stick direction = reposition) and lift (R-stick up) on the
  Right Stick. Avalanche-perch and Tree of Woe are position-specific grapples in
  2K26. So the Apex stick's functions compose with the base — see §3.

**R2. Shot Caller — BOTH forms** (native/include/bannon_shotcaller.h, PR #123).
- Pre-match (UVPW's form, documented 2021): both players call 3 spots, shared
  3-slot bar, "promoter bonus."
- Live (Bannon's own): a SPOT is an ordered sequence (max 6 steps, 20 s window,
  one active); steps match by KIND (whip, corner, turnbuckle, dive, strike,
  grapple, taunt, pin, weapon, rope run, submission) + zone, optionally by
  move-library row ID. Hitting steps in order banks crowd heat; completing banks
  a score multiplier; improvising off-script forfeits the banked bonus and raises
  chaos; timeout same.
- NO INPUT BINDING IS DOCUMENTED for calling a spot mid-match. Open question (§9).

**R3. Ghoul system** (native/include/bannon_ghoul.h, PR #123, native only).
Meter fills from weapon/deathmatch spots; head-lock feed mechanic; 3+3 finisher
slots; pose gate/reading; cinematic cameras; wrestler-chosen signatures; NOT
match-enders; ghoul spots never leave a victim below 5% HP.
- NO INPUT BINDING IS DOCUMENTED for firing ghoul spots. Open question (§9).

**R4. Reversal system — 5 segments** (native/include/bannon_reversal.h, PR #123,
from the UVPW wire-up). The reversal window has exactly 5 segments. How the
segments map to timing/inputs is not documented in the header summary — open
question whether this replaces or layers over 2K26's reversal + breaker system.

**R5. Combo scoring** (UVPW, Tony Hawk-esque — confirmed documented for UVPW).
A scoring system, not an input: it reads the moves you do and scores chains.
No input binding needed. The Bannon combo-scoring design is a pending item
(blocked on the execution-risk go-ahead, same as the other queued work).

**R6. LIFTPHYS struggle lifts** (web engine + native headers, PRs #129/#144).
Struggle lifts with a mash component: resist = 0.6·poise·(0.35 + 0.65·stam_held)
+ 0.4·mash. The mash input is tap-any-face-button during a lift struggle —
  consistent with the stun tap-to-recover (§1a C9). No new input.

**R7. Exertion / muscle model** (PRs #160–163). Stamina drains 16/s × MA;
gassed rise 3.56 s vs fresh 1.10 s; taunts REST the muscle model at 4× rate
(plan default — Mars hasn't ruled on taunts rest-or-cost; open question §9).
No new input — taunts are D-pad.

**R8. Grappling design notes** (GRAPPLING-SYSTEM.md — Def Jam teardown notes,
NOT Mars's words; build is Mars's call D7).
- One grapple input; tap-vs-hold decides weak vs strong ("the depth is in the
  struggle, not the input").
- Two-gate finishers: Finisher meter is gate one; a victim-state gate (stunned /
  low-health / danger zone) would be gate two — the victim-state gate does NOT
  exist yet.
- Combos as data with meter rewards; environmental grapples; tag indirection.
- The tap-vs-hold weak/strong grapple CONFLICTS with 2K26's light/heavy grapple
  (X vs A inside the grab). If Mars wants tap-vs-hold, it replaces X-vs-A for
  grapple strength. Flagged in §9 — do not implement without his word.

**R9. God Within roam** (GOD_WITHIN_mode.md). Free 8-way roam (left stick);
proximity prompts: TALK (promo + relationship) / CHALLENGE (a real physics match)
 / LEAVE. Entry from PLAY submenu → GOD WITHIN. See §7.

**R10. Moveset system** (MOVESET_2K.md). 109 curated slots / 358 underlying;
17 categories + 3 Bannon rows (COMBOS ★, PAYBACKS ★, TAUNTS ★); 30 combos;
19 paybacks (up to 2 per wrestler, switchable mid-match); AI settings per slot
(Priority / Repetition / Timing); Moveset DNA sharing; personas (each persona
points at an attire label and a moveset).

### 1c. Searched the books — NOTHING on controls there

Searched all seven Off the Top Rope books (hosting checkout text files) for
button / controller / joystick / thumbstick / input / dodge / stun / daze /
"spirit meter" / "momentum meter" / taunt:
- "Dodge" appears as STORY, not inputs — e.g. Book 2/Book 5: "The Shadow Slip
  (a series of rapid dodges and low drops that makes him seem invisible)" is a
  book character's SIGNATURE MOVE, not a control. It could become a dodge-style
  signature in the game, but the books say nothing about what button fires it.
- "Stun" and "taunt" appear as story (characters stunned, characters taunting).
- NO "spirit meter" and NO "momentum meter" anywhere in the books. The
  momentum/spirit meter is from Mars's design notes (§1a C6), not the books.
- **The books describe moves, characters, and story. They contain no control
  scheme, no input bindings, and no stick mechanics.** If Mars's other custom
  mechanics live anywhere written down, it is not in the books.

### 1d. What I could NOT find (gaps — do not guess)

1. **The other custom sticks.** Mars said "custom sticks" (plural). Only ONE
   custom stick is documented anywhere: the Apex position stick (R1). The
   "camera joystick" in his controls passage (C1) is a 2K26-standard stick, not
   a custom one. There may be more custom sticks in his head that he has never
   written down. **Open question #1 (§9).**
2. **Dodge inputs.** Mars's directive says dodge is "going to have different
   inputs" and he hasn't "figured out a way that we can use them all." No
   document anywhere specifies what the dodge inputs are. 2K26 has ONE dodge
   input (Y + direction). §4 proposes a dodge design — it is a PROPOSAL, not
   his words.
3. **Shot Caller live input.** No binding documented for calling a spot
   mid-match.
4. **Ghoul input.** No binding documented for firing ghoul spots.
5. **Reversal 5-segment mapping.** The 5-segment reversal exists in native code;
   how it maps to the player's timing/inputs vs 2K26's reversal + breaker system
   is not documented.
6. **Taunt selection.** Mars wants 4 taunts per direction + a 5th on LT. How the
   player picks WHICH of the 4 is not documented.
7. **Stun/daze recovery buttons.** Mars says "tap buttons" — WHICH buttons is
   not specified.

---

## §2. The 2K26 base control scheme (2K26 VERIFIED)

Xbox notation first (Mars's controls passage is Xbox); PlayStation in parentheses.
Source: The SmackDown Hotel 2K26 controls guide, corroborated by games.gg,
spottis, magicgameworld. 2K26 kept 2K25's scheme unchanged.

### Core combat

| Action | Xbox | PS5 |
|---|---|---|
| Move Superstar | Left Stick | Left Stick |
| Run | Hold LT + Left Stick | Hold L2 + Left Stick |
| Grab (enter Grapple State / lock-up) | B | O |
| Light Strike / Light Grapple (inside Grab) | X (+ Left Stick dir) | Square (+ dir) |
| Heavy Strike / Heavy Grapple (inside Grab) | A (+ Left Stick dir) | X (+ dir) |
| Irish Whip (inside Grab) | B | O |
| Strong Irish Whip (inside Grab) | Hold B (+ dir) | Hold O (+ dir) |
| Finisher | RT + A | R2 + X |
| Signature | RT + X | R2 + Square |
| Submission | RT + B | R2 + O |
| Payback | RT + Y | R2 + Triangle |
| Second finisher from the same position | HOLD RT + A | HOLD R2 + X |
| Super Finisher (3 stocks) | RT + A with 3 stocks | R2 + X with 3 stocks |

### Defense — five options, not one button

| Action | Xbox | PS5 |
|---|---|---|
| Reversal (tap just before the hit; icon appears over head) | Y | Triangle |
| Dodge (directional, just before the hit) | Y + Left Stick dir | Triangle + dir |
| Block / Guard (hold; stops strikes + running attacks, not grabs/specials) | Hold Y | Hold Triangle |
| Breaker vs Light Strike/Grapple (combo or inside grab) | X | Square |
| Breaker vs Heavy Strike/Grapple | A | X |
| Breaker vs Grapple Combo Ender | B | O |
| Mid-Move Reversal (when prompted mid-grapple) | Y | Triangle |

Notes: stamina gates reversals (empty stamina = no reversal). A filled Stun Meter
means the stunned superstar can't reverse. Wrong breaker guess during a combo
locks you out of breakers for the rest of that combo.

### Pins, submissions, getting up

| Action | Xbox | PS5 |
|---|---|---|
| Pin Opponent | Right Stick DOWN | Right Stick DOWN |
| Kick Out (timed pin minigame: flick when cursor hits the zone) | Right Stick UP | Right Stick UP |
| Kick Out (alt: button mash, gameplay option) | Mash A | Mash X |
| Rope Break (when prompted near ropes) | B | O |
| Submission wheel (attacker red / defender blue; overlap to win) | RT rotate CW / LT rotate CCW | R2 / L2 |
| Submission boost | A | X |
| Submission (alt: rapid changing button presses, gameplay option) | Mash shown button | Mash shown button |
| Instant Recovery (from ground) | RB | R1 |
| Release Hold / Pin | LB | L1 |

### Position, carry, drag

| Action | Xbox | PS5 |
|---|---|---|
| Climb | RB + Left Stick dir | R1 + dir |
| Exit / Enter Ring / Climb Top Rope | Hold RB + dir | Hold R1 + dir |
| Exit Into Apron / Climb Middle Rope | Tap RB + dir | Tap R1 + dir |
| Lean To Ropes for Springboard | Tap LB + dir | Tap L1 + dir |
| Reposition Opponent / Turn Opponent | Right Stick dir | Right Stick dir |
| Lift Opponent Up (grounded opp.) | Right Stick UP | Right Stick UP |
| Drag Opponent (inside Grab) | LB (+ dir) | L1 (+ dir) |
| Initiate Carry (inside Grab) | RB (+ dir) | R1 (+ dir) |
| Carry: Powerbomb / Cradle / Fireman's / Shoulder | RB + L-up / L-down / L-left / L-right | R1 + dir |
| Carry: Slam / Environmental Attack / Throw Over Ropes | A / X / B | X / Square / O |
| Carry: Change Position / Release / Escape (defender) | Right Stick / LB / B | Right Stick / L1 / O |

### Dives — contextual, not a dedicated button

2K26 has NO dedicated dive button. Dives fire from POSITION + ATTACK BUTTON:
- Standing on the top rope + X (light) or A (heavy) = top-rope dive. Which dive
  fires depends on the moveset's dive slots (2K26 slots 188–195 top rope,
  196–203 outside, 204–211 apron) and the target's position (standing / grounded /
  outside).
- Leaning on the ropes (Tap LB + dir) + X/A = springboard attack.
- From the barricade + X/A/B = barricade dive.
This is why the version swap (§5) IS the dive-input solution: the inputs stay
fixed; the live version's dive slots decide which dive comes out.

### Taunts, paybacks, targeting, weapons, tag

| Action | Xbox | PS5 |
|---|---|---|
| Wake Up Taunt | D-pad Up | D-pad Up |
| Crowd Taunt | D-pad Left | D-pad Left |
| Opponent Taunt | D-pad Right | D-pad Right |
| Toggle Primary Payback | D-pad Down | D-pad Down |
| Pull Down Straps (certain superstars) | RT + D-pad Down | R2 + D-pad Down |
| Pick up Object / Weapon | LB | L1 |
| Weapon: Primary / Secondary Attack | X / A | Square / X |
| Weapon: Throw / Drop / Throw In-Out of Ring | B + dir / LB / LB + dir | O + dir / L1 / L1 + dir |
| Set up Ladder / Table | A | X |
| Tag In / Tag Out Partner | LB | L1 |
| Display Target / Control Tag Partner | View | Touch-pad |
| Change Stance | Click Left Stick | Click Left Stick |
| Change Target | Click Right Stick | Click Right Stick |
| Pause Game | Menu | Options |

### 2K26 meters (for §3 composition)

- **Momentum meter** → Signature (RT + X). Fills by performing moves, taunting,
  dealing damage. Landing a Signature earns a Finisher immediately and empties
  Momentum.
- **Finisher meter** → 3 stocks. Finisher = RT + A (1 stock). Super Finisher =
  RT + A with all 3 stocks.
- **Stun Meter** → fills from light attacks; full = can't reverse.
- **Stamina** → gates reversals; empty = no reversal.

---

## §3. The custom layer — how Mars's mechanics compose with the 2K26 base

Rule: **no base input is overwritten unless Mars's design says so.** Every custom
mechanic below either (a) matches 2K26 already, (b) fires in a context where the
base input has no 2K26 function, or (c) is flagged as a conflict needing his word.

| # | Custom mechanic | Input | Composition |
|---|---|---|---|
| C1 | Full Xbox layout on mobile | All buttons on screen (touch) | Mobile presentation (§6). No conflict — it's the same buttons, on glass. |
| C2 | Reversal prompt (Y icon over head) | Y (tap) | SAME as 2K26. No conflict. |
| C3 | Taunts 4+1 per direction | D-pad dir = taunt 1; **PROPOSAL:** tap D-pad again within 1 s to cycle 2→3→4; LT + D-pad dir = 5th | D-pad dirs are 2K26 taunts. Cycling adds selection without new buttons. LT + D-pad: LT is run in 2K26, but taunts are stationary — LT + D-pad while stationary has no 2K26 function. No conflict. The cycle timing (1 s) is a proposal. |
| C4 | Directional attacks/grapples | X/A + Left Stick dir | SAME as 2K26. No conflict. |
| C5 | 5 sig + 5 fin slots | RT+X / RT+A | SAME as 2K26. Position selects which of the 5 fires (2K26 rule). No conflict. |
| C6 | Momentum fills from reversals too | (passive) | Extension of 2K26's meter fill. No input. No conflict. |
| C7 | Signature fills a finisher stock | (passive) | SAME as 2K26. No conflict. |
| C8 | Sig meter 50% faster than fin meter | (tuning) | No input. No conflict. |
| C9 | STUN: tap to shrink yellow gauge, LB to rise | Tap any face button (X/A/B/Y) to shrink; **LB to get up once clear** | While down + stunned, LB has NO 2K26 function (can't pick up / drag / tag while down). No conflict. WHICH buttons to tap is open (§9) — proposal is any face button. |
| C10 | DAZE: purple gauge, longer, groggy | Same as stun (PROPOSAL) | Same reasoning as C9. Daze recovery inputs not specified by Mars — proposal only. |
| C11 | Ground fighting (fight from your back) | X/A/B while grounded | **DEVIATION from 2K26:** in 2K26, being grounded means recovering or being attacked; the grounded wrestler's face buttons don't attack. In Bannon, X/A/B while grounded = ground strikes/grapples FROM your back. No 2K26 input is overwritten (those buttons do nothing for a grounded wrestler in 2K26), but the behavior is new. Per Mars's words. |
| C12 | Every position/situation | Position + button (2K26 rule) | No new inputs. The 358-slot model covers it. No conflict. |
| C13 | Pacing options | Match options menu | No in-match input. No conflict. |
| C14 | Surface damage | (passive physics) | No input. No conflict. |
| C15 | Busted open / Cut Value | (passive) | No input. No conflict. |
| C16 | Anatomical hitboxes / Point of Attachment | (passive physics) | No input. No conflict. |
| R1 | Apex position stick | Mobile: persistent on-screen stick, flick = turn / lift-grounded / avalanche-perch / tree-of-woe. Controller: **PROPOSAL:** Right Stick in grapple/grounded context (turn = R-dir, lift = R-up — same as 2K26; avalanche-perch / tree-of-woe = R-dir in corner/top-rope context) | On mobile it is an EXTRA on-screen stick alongside the move stick and camera stick (§6 screen-space question). On controller it rides the Right Stick, which already does turn + lift in 2K26 — no new input, but the corner/top-rope flicks need the context rule. |
| R2 | Shot Caller (pre-match) | Pre-match UI: pick 3 spots from the spot list | Pre-match, not in-match. No conflict. |
| R2 | Shot Caller (live) | **OPEN — proposal:** mobile = dedicated CALL SPOT button; controller = HOLD View (tap View stays 2K26 target display) | Hold View has no 2K26 function (View is tap-only in 2K26). Proposal only — needs Mars's word (§9). |
| R3 | Ghoul spots | **OPEN — proposal:** RT + A (finisher input) when ghoul meter is full AND the position matches a ghoul finisher slot | Uses the finisher input in a context where a ghoul slot applies. Proposal only — needs Mars's word (§9). The ghoul meter fills passively (weapon/deathmatch spots); no input to fill it. |
| R4 | Reversal 5-segment | (timing model) | OPEN: how the 5 segments map to the player's Y-tap timing vs 2K26's reversal + breaker system is not documented. Do not design the mapping without the header or Mars's word (§9). |
| R5 | Combo scoring | (passive scoring) | No input. No conflict. |
| R6 | LIFTPHYS struggle mash | Tap any face button during a lift struggle | Same tap input as stun recovery. No conflict. |
| R7 | Exertion (taunts rest 4×) | D-pad taunts | No new input. The rest-or-cost rule is Mars's call (§9). |
| R8 | Tap-vs-hold weak/strong grapple | **CONFLICT — do NOT implement without Mars's word** | Def Jam note says one grapple input, tap-vs-hold = weak/strong. 2K26 uses X vs A for light/heavy grapple. These are DIFFERENT designs for the same decision. The 2K26 base (X vs A) stands unless Mars picks tap-vs-hold (§9). |
| R9 | God Within roam | Left Stick to move; contextual TALK / CHALLENGE / LEAVE prompts | Roam mode, not match mode. See §7. No conflict. |

### Conflicts summary

- **Real conflict (needs Mars's word):** R8 tap-vs-hold grapple strength vs 2K26's
  X-vs-A light/heavy grapple. Pick one.
- **Resolved by context (no new inputs):** C3 (LT + D-pad while stationary),
  C9/C10 (LB while down + stunned), C11 (face buttons while grounded),
  R1 (Right Stick in grapple/grounded/corner context).
- **Open bindings (proposal only):** R2 live Shot Caller, R3 Ghoul, R4 reversal
  segments, C3 taunt cycling, C9/C10 tap-buttons identity.

---

## §4. Dodge inputs (PROPOSAL — Mars hasn't specified these)

Mars's directive: dodge is "going to have different inputs" and he hasn't "figured
out a way that we can use them all." 2K26 has ONE dodge input (Y + direction).
No document anywhere specifies Mars's dodge inputs. The design below is a
PROPOSAL for his word — it is not his design.

### The proposal: three dodge inputs, one base + two extras

| Dodge | Input | What it does | Cost / risk |
|---|---|---|---|
| **Dodge (2K26 base)** | Y + Left Stick direction, just before the hit | Roll (small superstars) or sidestep (large); directional; i-frames on good timing | Higher risk than block, more rewarding (2K26 rule). Stamina-gated like reversals. |
| **Sidestep (quick)** | Double-tap Left Stick direction (no button) | Fast short sidestep, no roll; less distance than Dodge; fewer i-frames | Small stamina cost. Usable anytime (not just before a hit). For repositioning, not for escaping a combo. |
| **Duck (low dodge)** | Y + Left Stick DOWN (toward yourself) | Drop low under a high strike / clothesline / lariat; stays in place | Beats high strikes; loses to low strikes, kicks, and grapples. |

Why these three: they use inputs 2K26 doesn't use for anything else in that
context (double-tap direction has no 2K26 function; Y + down is a Dodge direction
in 2K26, re-specified here as a low duck — the direction already picks the dodge
animation in 2K26, so this is a refinement, not an overwrite). The base Dodge
stays exactly 2K26.

### What this does NOT do

- It does not add a dedicated dodge BUTTON. 2K26's Y stays the dodge/reversal
  button. If Mars wants a separate dodge button, that's a different design and
  it needs a button freed up — see §9.
- The Shadow Slip (Book 2/5 signature: "a series of rapid dodges and low drops")
  is a SIGNATURE MOVE, not an input. If it becomes a playable move, it fires on
  the Signature input (RT + X) like any signature — it does not need dodge
  inputs of its own.

### Dodge + stun interaction

A stunned superstar can't reverse (2K26 rule). The same applies to Dodge:
stunned = no Dodge. Sidestep and Duck while stunned: PROPOSAL is no — stunned
means you can't defend until the gauge clears (C9). Flagged for Mars's word.

---

## §5. Moveset version swap — the mechanism (2K26-base, per Mars's corrections)

### The rule

- Every wrestler's moveset data keeps ALL versions: the 2K26 version (base),
  the puroresu version (VPW2/KoC2), and any other source-game version (No Mercy,
  Fire Pro, etc.).
- ONE version is LIVE at a time. The live version's moves fill the slots. The
  inputs (§2 + §3) drive whatever is live. Switching versions changes WHAT comes
  out of each input — never the inputs themselves.
- 2K26 is the base version. Where the 2K26 version has an empty slot, the
  puroresu/other-game move fills it (gap-fill — the fill program owns that data).
  The pure per-source versions stay available as swaps.
- Keep ALL the dives. The live version's dive slots fire on the base dive inputs
  (§2: position + X/A). 2K26 version live → 2K26 dives. Puroresu version live →
  puroresu dives. Same inputs, different dives. No new dive inputs needed.

### Where the player picks

The roster already lets the player pick a MODEL and a MOVESET separately per
wrestler (multi-source rule). The version swap extends that picker:

```
Character select (per wrestler):
  MODEL:    [ 2K26 ▾ ]  — 2K26 / VPW2 / KoC2 / No Mercy / ...
  MOVESET:  [ 2K26 ▾ ]  — 2K26 (BASE) / Puroresu / No Mercy / Fire Pro / ...
            shows: version name, source game, slot fill (e.g. 267/358)
```

- MODEL and MOVESET VERSION are picked separately, exactly like today. A 2K26
  model + a puroresu moveset is fine; a VPW2 model + a 2K26 moveset is fine.
- The 2K26 version is the DEFAULT whenever the wrestler has one. If a wrestler
  has no 2K26 moveset (not in 2K26), the default is the fullest version.
- The pick is saved per wrestler in the profile (same as the model pick).

### Where the player swaps

| When | Where | Allowed? |
|---|---|---|
| Character select | Model/Moveset picker | YES — primary swap point |
| Pre-match screen | Moveset version row | YES |
| Moveset editor | Version switcher at the top of the editor; each version edits independently | YES |
| Mid-match | — | NO (default). Swapping mid-match would change what every button does mid-fight. If Mars wants mid-match swapping, that's his call (§9). |

### Editor behavior

- The moveset editor shows the LIVE version. A version switcher at the top flips
  between versions to view/edit each one. Editing one version never touches
  another.
- Moveset DNA: each version has its own DNA string (version ID + slots). Sharing
  a version shares that version only.
- The editor's slot counter shows fill per version (e.g. 2K26: 267/358,
  Puroresu: 235/358).

### What the live version drives (worked example: Nakamura)

- **2K26 version live:** X + direction = his 2K26 light strikes; RT + A =
  Kinshasa (his 2K26 finisher, slots 42–44); top rope + X/A = his 2K26 dives.
  Empty 2K26 slots are gap-filled from puroresu (fill program data).
- **Puroresu version live:** the SAME inputs fire his VPW2/KoC2 moves — X +
  direction = his puroresu light strikes; RT + A = his puroresu finisher;
  top rope + X/A = his puroresu dives (e.g. the Bomaye-era dives).
- The player picks which Nakamura they want to play. Both are in the data. Both
  are full movesets. Neither is trimmed.

### Data note (for the fill program, not this spec)

Our Nakamura is currently puroresu moves in 2K26's slot structure (267/358) —
his actual 2K26 moves (Kinshasa variants at slots 42–44 etc.) are NOT in there
yet. The real 2K26 movesets are decoded in `real2k26_movesets.json` and the move
library has the 2K26 records with clip linkage (PR #169). Landing the real 2K26
Nakamura moveset as the base version is the fill program's job (arcade side),
not this spec's.

---

## §6. Mobile presentation — Mars's full-Xbox-layout requirement

**MARS'S WORDS (C1):** every Xbox button on the screen, uncluttered: A B X Y,
D-pad, directional joystick, camera joystick, LB RB RT LT, pause. MDickie-style
on screen. Transparent button UI + a button to hide/show the controller UI.
Pause menu: A to select, B or pause to go back.

### The layout (PROPOSAL applying his words)

| Screen area | Controls |
|---|---|
| Left half | Directional (movement) joystick — floating, centers where the thumb lands |
| Right side, bottom | Action diamond: X (light) / A (heavy) / B (grapple) / Y (reversal) |
| Right side, above diamond | RT (modifier — finisher/signature/submission/payback) + LT (run + 5th-taunt modifier) |
| Right side, top | LB (pick up / drag / release / tag) + RB (climb / carry / instant recovery) |
| Left side, above joystick | D-pad (taunts + payback toggle) |
| Right side, edge | Camera joystick (Mars's words: a camera joystick is on screen) |
| Persistent, edge of screen | Apex position stick (R1 — flick for turn / lift / avalanche-perch / tree-of-woe) |
| Top corner | Pause button + hide/show controller UI button |
| Top center | Target icon (tap to cycle targets in multi-man matches) — from the Gemini proposal; PROPOSAL, not Mars's words |

### The tension (flagged, not resolved)

The Gemini "Contextual Virtual Gamepad" in the same doc CONSOLIDATES the layout:
Drag to Sprint instead of an LT button, a single contextual Interact button
instead of LB, a Modifier toggle instead of RT, swipe gestures instead of a
D-pad. That contradicts Mars's "ever button Xbox has is on the screen." This
spec follows MARS'S WORDS (every button on screen). The Gemini consolidation is
an AI proposal, not his design. If Mars prefers the consolidated layout, he can
say so — but the default here is his words.

### Screen-space question (open, §9)

Mars's layout has THREE sticks on screen at once (movement + camera + Apex
position) plus the full button set. On a phone that is a lot of glass. The
transparent UI + hide/show button help, but the Apex stick's placement (where it
lives without blocking the action or colliding with the camera stick) is a
layout question for the implementation pass. The spec does not solve screen
space here — it records the requirement.

### What exists now (current engine — REPO)

- Touch controls: floating joystick + 3×2 action grid (DEPLOY.md).
- The engine's button set (BANNON_v150.html `BUTTONS`): jab / cross / kick /
  grab / special / block / zone / run / mod / tag — 10 touch buttons.
- That is NOT the 2K26 layout. The gap between the current 10-button grid and
  the §2 + §3 scheme is the implementation work (queued behind the playability
  fix). This spec does not change the current engine.

---

## §7. Roam mode (God Within) controls

God Within is Bannon's roam/story mode (docs/GOD_WITHIN_mode.md), not a separate
mode. Controls are the same left stick for movement + contextual prompts:

| Action | Input |
|---|---|
| Move (free 8-way roam) | Left Stick |
| Run | Hold LT + Left Stick (same as match) |
| Talk to a nearby character | Contextual TALK prompt button (appears in proximity) |
| Challenge a nearby character to a match | Contextual CHALLENGE prompt button |
| Leave / exit the interaction | Contextual LEAVE prompt button |
| Enter God Within | PLAY submenu → GOD WITHIN |

The roam mode reuses the match movement inputs; the interaction prompts are
contextual buttons, not face-button functions. No conflict with the match
scheme. The daemon core (mask on/off, Maime breaking through) swaps persona
mid-match — no input binding is documented for triggering it; open question (§9).

---

## §8. What exists now vs what's designed (gap list)

| Piece | Now | Designed here |
|---|---|---|
| Touch controls | Floating joystick + 3×2 grid (jab/cross/kick/grab/special/block/zone/run/mod/tag) | Full 2K26 Xbox layout on glass (§6) |
| Strikes/grapples | Engine routes 29 grapple keys + 16 dive keys through resolveGrapPos | 2K26 grab-then-X/A system (§2) |
| Reversal | Engine has reversal logic; prompt behavior not verified | Y-tap + icon over head (C2, = 2K26) |
| Breakers | Not in the web engine (native only, PR #123 reversal header) | X/A/B match-the-attack (§2) |
| Dodge | Not a distinct input in the web engine | §4 proposal (3 dodge inputs) |
| Stun/daze gauges | Not in the web engine | C9/C10 (§3) |
| Meters | 2K26 two-meter HUD landed (PR #170: Signature READY, Finisher READY, 3 stocks, Vitality, Resiliency) | C6/C7/C8 meter rules (§3) |
| Taunts | Taunt slots exist in the moveset (crowd/opponent/wakeup/favorite) | 4+1 per direction (§3) |
| Apex position stick | Implemented, verified in-harness | §3 (mobile stick + controller Right Stick) |
| Shot Caller | Native header only (PR #123); NOT in the web engine | §3 (binding open) |
| Ghoul | Native header only (PR #123); NOT in the web engine | §3 (binding open) |
| Moveset versions | One moveset per wrestler (puroresu moves in 2K26 slots for Nakamura) | §5 version swap |
| Ground fighting | Not in the web engine | C11 (§3) |
| Combos | 30 combos per wrestler in the moveset data; combo scoring is native/pending | §2 combo system + R5 scoring |

---

## §9. Open questions for Mars

These need his word. Nothing below is guessed.

1. **The other custom sticks.** Only the Apex position stick is documented.
   What are the other "custom sticks" he mentioned? (Names, what they do, what
   they look like on screen.)
2. **Dodge inputs.** §4 proposes three dodge inputs (Y+dir base, double-tap
   sidestep, Y+down duck). Is that what he wants, or does he want dodge on a
   different button / different dodge types? What does "different inputs for
   dodge" mean to him?
3. **Shot Caller live input.** Which input opens the spot-call menu mid-match?
   (Proposal: hold View / dedicated mobile button.)
4. **Ghoul input.** How do ghoul spots fire? (Proposal: RT + A when the ghoul
   meter is full and the position matches a ghoul slot.)
5. **Reversal 5-segment mapping.** The native reversal has exactly 5 segments.
   How does that map to the player's Y-tap timing — does it replace 2K26's
   reversal + breaker system, or layer over it?
6. **Taunt selection.** 4 taunts per D-pad direction — how does the player pick
   which of the 4? (Proposal: tap again within 1 s to cycle.)
7. **Stun/daze recovery buttons.** "Tap buttons" — which buttons? (Proposal:
   any face button.)
8. **Mid-match version swap.** Allowed, or pre-match/editor only? (Default in
   this spec: pre-match/editor only.)
9. **Tap-vs-hold grapples.** The Def Jam note says one grapple input,
   tap-vs-hold = weak/strong. 2K26 says X vs A = light/heavy grapple. Which
   one does he want?
10. **Taunts rest-or-cost.** Exertion plan default: taunts REST the muscle model
    at 4× rate. Does he want taunts to rest, cost, or neither?
11. **2K26 version gap-fill.** The 2K26 version is the base; empty slots get
    filled from puroresu/other games. Confirm that's right (vs keeping the 2K26
    version pure with empties).
12. **Mobile layout.** Every Xbox button on screen (his words) vs the Gemini
    consolidated layout (gestures + fewer buttons). Confirm every-button.
13. **Daemon core trigger.** How does the player trigger the mask on/off /
    Maime breakthrough in God Within? (No input documented.)
14. **Dodge while stunned.** Stunned = no Dodge (2K26 rule). Does that extend
    to Sidestep and Duck, or can a stunned wrestler still sidestep/duck?

---

## Appendix — source index

| Source | What it gave this spec |
|---|---|
| `docs/controls_and_mechanics_spec.md` (Bannon repo) | Mars's own words: full Xbox layout on mobile (C1), reversal prompt (C2), taunts 4+1 (C3), directional attacks/grapples (C4), 5+5 slots (C5), momentum/spirit meter (C6), sig→finisher (C7), 50% faster sig meter (C8), stun (C9), daze (C10), ground fighting (C11), every position (C12), pacing (C13), surface damage (C14), busted open (C15), anatomical hitboxes + Point of Attachment (C16). ALSO contains Gemini's AI-generated "Contextual Virtual Gamepad" — flagged, not treated as Mars's words. |
| `docs/MOVESET_2K.md` | 109 slots / 358 underlying, 17 categories + 3 Bannon rows, 30 combos, 19 paybacks, meters, AI settings, DNA, personas. |
| `docs/GRAPPLING-SYSTEM.md` | Def Jam teardown notes: one grapple input, tap-vs-hold, two-gate finishers, combos as data, environmental grapples. D7 pending. |
| `docs/MDICKIE_QUEUE.md` | Apex position stick (implemented, verified in-harness). |
| `docs/GOD_WITHIN_mode.md` | Roam mode: 8-way roam, TALK / CHALLENGE / LEAVE. |
| `~/workspace/moveset-library-2k/SPEC.md` | 2K26 slot structure: 673 wrestlers × 358 slots; top-rope dives 188–195, outside dives 196–203, apron dives 204–211; signature/finisher block 38–47; slots 314–338 empty; evasion 90–91; pins 177–178. |
| `~/workspace/bannon-2k26-ui/research/wwe2k26_ui_catalog.json` | 2K26's own files confirm a Controls screen (`MM_Tile_Extras_Controls`), `InputSettings`, `ControllerAssignment_Screens.jsfb`. Button mapping not decoded from game files. |
| The SmackDown Hotel, "WWE 2K26 Controls Scheme" (fetched 2026-11-20) | Full 2K26 control table (§2). Corroborated by games.gg, spottis, magicgameworld. |
| BANNON_v150.html `BUTTONS` (line 57901) | Current touch buttons: jab / cross / kick / grab / special / block / zone / run / mod / tag. |
| Off the Top Rope Books 1–7 (hosting checkout text files) | Searched for controls/inputs — narrative only. Shadow Slip (rapid dodges) is a signature, not an input. No control scheme in the books. |
| Native headers (PR #123, per program records) | Shot Caller, Ghoul, Reversal (5 segments), Contraption, Impalement, Downstate, Aim Assist, Stall, Surface, State Effects. Headers not readable from this sparse clone; summaries used. |
| Mars's directives 2026-11-20 ~14:23 / ~14:25 | 2K26 base + custom layer on top; 2K26-base movesets with gap-fill; inputs are the constraint; versions swappable, one live at a time, whole moveset. |
