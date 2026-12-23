# BANNON Controls Spec — Canonical (owner intent archaeology, 2026-12-23)

Owner order 2026-12-23: go through repo documentation and development/production
conversations for how he wanted controls, pull in all WWE 2K26 inputs/everything,
build his inputs/gameplay on top of that full base. This is the canonical
consolidation. It does not replace the source spec; it cites it and states the
gap against the shipped build (PR #28 touch, PR #37 gamepad).

## Sources searched (cited, not paraphrased away)

- `top-rope/workspace/spawn-thread/bsys/specs/CONTROLS_SPEC.md` (43,513 B, also
  archive `mhvnsnt/Bannon:docs/CONTROLS_SPEC.md`, identical size) — design spec:
  2K26 base + custom layer, provenance-labelled (owner words / repo / 2K26
  verified / proposal). Status in that file: DESIGN ONLY.
- Archive `mhvnsnt/Bannon:docs/controls_and_mechanics_spec.md` (19,998 B) — owner
  design notes mixed with Gemini elaboration; owner passages are law, Gemini
  "Contextual Virtual Gamepad" consolidation is NOT owner design.
- Archive `docs/CUSTOM-MECHANICS.md`, `docs/MDICKIE_QUEUE.md` (Apex stick).
- `docs/DEV_CONVERSATION_2026-12-14.md` — owner verbatim: "None of my games are
  made explicitly for keyboard inputs they are all made for mobile inputs or on
  screen controls"; "It just needs more depth of controls, like my BAN and ON game."
- `top-rope/docs/OWNER_DIRECTION.md` — "Touch controls first, with BANNON-level
  depth"; "WWE 2K26 is the base at its core (controls, camera angles, match
  settings, mechanics)"; needed from 2K: rope physics, ring zoning, middle/top
  rope, turnbuckle climb facing/back (and the control for each), springboards,
  apron, running; "HUD and labeled buttons always stay".
- `docs/OWNER_DIRECTIONS_2026-12-16.md`, `docs/DEV_CONVERSATION_2026-12-18.md` —
  searched; no control bindings (cloth/model and other directions).
- Current build: `assets/data/controls_input_map.json`,
  `docs/evidence/controls-laneK-dec22/REPORT.md` (PR #28),
  `docs/evidence/gamepad-laneQ3-dec23/REPORT.md` (PR #37).
- Scan scope: Bannon-game tree 21,850 files / 691 docs at main `d76e82e`;
  142+ docs content-scanned for control terms plus every doc named for
  controls/owner/dev-conversation; archive docs directory listed and the four
  control/mechanics files read. Books searched in source spec: no control scheme.

## Owner law (verbatim intent)

1. **Full Xbox layout on mobile, mirroring 2K26 exactly.** "Xbox controller
   mapped out in a mobile style, ever button Xbox has is on the screen in a non
   cluttered fashion. A b x y, d pad, directional joystick, camera joystick,
   lb rb RT and LT, pause button… Transparent button UI, and a extra button
   that hides the controller ui and makes it reappear. The controlls will
   closely mirror WWE 2k26. Exactly the same pretty much."
   (archive controls_and_mechanics_spec.md, via source spec C1)
2. **2K26 base + custom layer on top** (2026-11-20): "we going to use mostly
   the 2k26 inputs and stuff but then I have some custom inputs and some custom
   sticks and mechanics in my game that we got a tie in and put on top of it."
3. **Inputs are the constraint; moveset versions swappable, one live at a time**
   (2026-11-20 correction): keep every variant in data (2K26 base, puroresu/
   other gap-fill), player picks live version; same inputs drive live version.
4. **Touch/on-screen first**, labeled buttons/HUD always stay, BANNON depth.
5. **2026-12-22 owner-approved shipped set** (does not repeal 1–4; it is the
   current presentation): ◇ DODGE/REV, □ LIGHT ATK, ✕ HEAVY ATK, ★ FINISHER,
   △ STRIKE+, ○ GRAB, MOVE stick, APEX LIFT stick, RB/RUN/MOD pills.

## Custom mechanics (owner words, source spec §1a C2–C16)

Reversal Y prompt over head; taunts crowd/opponent/wake-up 4 each + 5th on LT;
directional attacks/grapples light+heavy per direction; 5 signature + 5 finisher
slots; momentum/spirit fills from moves, reversals, taunts; signature fills a
finisher stock; sig meter 50% faster; STUN yellow gauge tap-to-shrink then LB
to rise; DAZE purple, longer/groggy; ground fighting from your back (strikes/
grapples grounded); every position/situation (kneeling, sitting, corner,
behind, grounded-in-corner, corner/apron/inside/outside springboards and
planchas, avalanche, top/middle rope dives, opponent on apron/outside);
real-paced health/stamina/momentum with match options; surface-specific damage;
busted-open blood; anatomical hitboxes + Point-of-Attachment lift physics.

## Repo mechanics (source spec §1b R1–R10)

Apex position stick (persistent on-screen; flick = turn front/rear, lift
grounded, avalanche-perch, tree-of-woe; IJKL keyboard); Shot Caller pre-match
+ live (live binding OPEN); Ghoul (binding OPEN); reversal 5 segments (mapping
OPEN); combo scoring; LIFTPHYS struggle mash; exertion model; grappling
tap-vs-hold note (CONFLICTS 2K26 X-vs-A — owner decision owed, do not implement
without his word); God Within roam; 358-slot moveset, 30 combos, 19 paybacks.

## 2K26 base inputs (source spec §2, verified guides; mapping not decoded from game files)

Move L-stick; run LT+L; grab B; light X+dir / heavy A+dir (strike or grapple
inside grab); whip B, strong whip hold B; finisher RT+A, signature RT+X,
submission RT+B, payback RT+Y, super finisher RT+A at 3 stocks. Defense:
reversal Y timed + icon, dodge Y+dir, block hold Y, breakers X/A/B matching
attack class, mid-move reversal Y. Pin R-stick down, kick-out R-stick up/mash A,
rope break B, submission wheel RT/LT rotate + A boost, instant recovery RB,
release LB. Climb RB+dir, exit/enter/top-rope hold RB+dir, apron/middle-rope
tap RB+dir, springboard lean tap LB+dir, reposition/turn R-stick, lift R-up,
drag LB, carry RB+dir (powerbomb/cradle/fireman/shoulder), carry slam A /
environmental X / throw over ropes B. Dives contextual: position + X/A (top
rope, springboard lean, barricade) — no dive button. Taunts D-pad up/left/
right, payback toggle D-pad down; weapon pickup LB, attacks X/A, throw B+dir,
drop LB; ladder/table setup A; tag LB; target View / R-stick click; stance
L-stick click; pause Menu.

## Composition rule

No base input overwritten unless owner design says so. Custom layer fires in
contexts where base has no function (LT+D-pad stationary taunt 5th, LB rise
while stunned, grounded face buttons, Apex on R-stick grapple/corner context).
Proposals (NOT owner law): dodge triple (Y+dir base, double-tap sidestep,
Y+down duck), taunt tap-cycle, any-face-button tap recovery, Shot Caller hold
View, Ghoul RT+A in ghoul slot. Open questions §9 of source spec remain open:
other custom sticks, dodge design, Shot Caller/Ghoul bindings, reversal
segments, taunt selection, recovery buttons, mid-match version swap,
tap-vs-hold grapple, taunts rest-or-cost, gap-fill confirm, every-button vs
consolidated layout, daemon trigger, dodge while stunned.

## Gap vs shipped build (PR #28 / PR #37) — honest

Shipped: 6-button grid + MOVE/APEX LIFT sticks + RB/RUN/MOD pills, always
visible per owner set; positions map 11 contexts incl. all springboard
variants (`controls_input_map.json`); gamepad drives same dispatch, gate 63/63,
no physical pad verified. Zoning edges 15/15, playback 15/15 (PR #35/#36).

NOT yet at spec level:
- Full Xbox glass layout: no distinct A/B/X/Y diamond, D-pad, camera joystick,
  LB/RB/LT/RT as separate on-screen buttons, pause-menu A/B navigation,
  hide/show controller UI button, transparent-UI treatment.
- 2K26 input semantics: grab-then-X/A light/heavy grapple + whip/strong whip,
  RT-chord signature/submission/payback (FINISHER is single button today),
  block hold, breakers X/A/B, pin/kick-out R-stick, submission wheel,
  instant recovery/release, carry positions, drag, weapon throw/drop/setup,
  tag, target/stance clicks.
- Custom layer: reversal prompt verified in-match, taunts 4+1, stun/daze
  gauges + LB rise, ground fighting, momentum-from-reversals + sig-rate tuning,
  Shot Caller, Ghoul, reversal segments, version swap picker, God Within
  prompts, dodge variants.
- Extraction denominators behind inputs: springboard 143/161, top-rope 25/59,
  turnbuckle 9/11, middle 90/98, weapon 158/212, TEX 5/2,456, bakedfile01
  0/42 (Oracle MFA/VM owed). 2K26 button mapping itself is guide-verified,
  not decoded from game files (InputSettings catalogued, mapping undecoded).

Next build order (spec-faithful): (1) full Xbox glass layout behind/alongside
owner set without removing labeled buttons; (2) 2K26 semantics dispatch
(grab state, RT chords via MOD, defense set, pin/submission, carry/drag,
weapon/tag/target); (3) custom layer C2–C11; (4) version swap; (5) open
bindings only on owner word. Each gated, proof screenshot vs layout.

— Muse Cape (lane S)

## Lane W build (2026-12-23) — gap items 1+2+custom dispatch landed

`src/modules/BANNON_CONTROLS_GLASS.js` spliced dist/index/public parity:
transparent Xbox glass layout (`?controls=xbox`, 👁 CONTROLS hide/show always
reachable) — LB/RB/LT/RT, VIEW, PAUSE, D-pad, A/B/X/Y diamond, MOVE +
CAMERA + APEX LIFT sticks; owner 6 labels kept (X=□LIGHT, A=✕HEAVY,
B=○GRAB, Y=◇DODGE/REV, ★FINISHER/△STRIKE+ satellites). Pure semantics
state machine gated 97/97 (`tools/controls/controls_glass_gate.cjs`):
grab-then-X/A + whip/strong-whip, RT chords finisher/super/signature/
submission/payback, block hold/dodge/reversal/breakers X-A-B, pin/kick-out/
rope-break, submission wheel RT/LT+A boost, carry positions + slam/env/
throw-over-ropes, drag, weapon pickup/light/heavy/throw/drop/setup, tag,
target/stance, instant recovery/release, climb/apron/springboard-lean,
taunts 4+1 (LT fifth), stun tap-shrink+LB rise, daze, ground/back fighting,
momentum-from-reversals/taunts + sig 50% faster + sig fills finisher stock,
version swap one-live (2k26_base/puroresu_gapfill).
Open questions remain PROPOSALS in code, not canon: Shot Caller/Ghoul
bindings, dodge triple, tap-vs-hold grapple conflict (owner decision owed).
Honest: semantics dispatch + glass DOM shipped; in-match animation binding
per semantic, physical pad/device run, and extraction denominators above
still owed. Proof diagram `docs/evidence/controls-glass-dec23/proof.png`
(no headless browser on VM — diagram of shipped layout, not a screenshot).

— Muse Cape (lane W)
