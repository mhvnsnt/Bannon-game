# 02 — Owner control layer ON TOP of the 2K26 base

Owner controls ON TOP of full 2K26 base. No base input overwritten unless owner design says so. PROPOSAL rows are labeled proposal, never passed as source; Jog/misdirection/dynamic-pin-picker have 0 repo-doc rows (verified git grep Jan 1) so their bindings here are proposals for owner word.

| Layer | Binding | Context | Status | Base conflict check |
|---|---|---|---|---|
| MOD pill / modifier | Touch MOD pill; pad View-alt/L3 in shipped map (REMAPPED off 2K26, see wiring checklist); keyboard: proposal Left Alt hold | power/reposition modifier across positions (matrix mod column, 13 cells) | sourced-role; keyboard proposal | Shipped pad MOD on View/L3 overwrites base display-target/stance — must move (checklist) |
| ZONE / RB context pill | Touch RB pill; pad RB tap in zone context | exit/climb/whip/pin/springboard takeoff by zone (matrix zone column) | sourced-role | RB is base climb/carry/instant-recovery — zone fires only in contexts base RB is free, else base wins |
| RUN pill | Touch RUN pill hold+dir; pad LT hold (base run) | run, ropes, rebound | sourced | none — same as base run |
| APEX LIFT stick | Touch right stick above grid; pad Right Stick in grapple/corner context; keyboard I J K L (repo spec R1) | flick: turn front/rear, lift grounded, avalanche perch, tree-of-woe, midair flip/twist | sourced | Right Stick is base pin/reposition/lift + free camera — Apex fires in grapple/corner/air contexts, base flicks keep pin/lift |
| Owner 6-button set | ◇DODGE/REV=Y, □LIGHT=X, ✕HEAVY=A, ○GRAB=B, ★FINISHER satellite, △STRIKE+ satellite | always-visible labeled touch set (owner-approved Dec 22 2025/26) | sourced | ★ single-button finisher must ALSO accept base RT+A chord; △STRIKE+ has no base equivalent (owner extra, keep) |
| Taunt 4+1 | D-pad dir = taunt slot 1 of crowd/opponent/wake-up; LT+D-pad stationary = 5th; cycle 2-4 = PROPOSAL tap-cycle 1s | 4 taunts per direction + 5th | sourced design; cycle proposal | none if stationary-only; LT+dir moving stays base run |
| Finish layer (5 sig + 5 finisher slots) | Base RT+X / RT+A chords select slot by position/state; slot picker UI proposal | 5 signature + 5 finisher slots, 3-stock meter, super at 3, sig fills finisher stock, sig meter 50% faster | sourced design | none — chords are base |
| Dynamic pin picker | PROPOSAL: hold pin input (RS Down hold / touch PIN hold) opens radial of held pin variants (177-178 slots + roll-up/possum), flick dir selects, release confirms; tap = base pin unchanged | choose pin variant dynamically instead of one canned pin | PROPOSAL — 0 rows in repo docs (git grep dynamic pin = 0, Jan 1) | none if tap stays base pin; hold is free in base |
| Misdirection | PROPOSAL: MOD + Left Stick flick opposite facing during grapple/run = feint/misdirection step (fake whip direction, fake dive side), stamina cost | sell one direction, go the other | PROPOSAL — 0 rows in repo docs (git grep misdirection = 0, Jan 1) | MOD chord, no base input overwritten |
| Jog | PROPOSAL: double-tap LT (or RUN pill double-tap) toggles jog pace between walk and run; LT hold stays base run | mid pace for positioning without sprint stamina drain | PROPOSAL — 0 rows in repo docs (git grep jog = 0 in docs/src/data, Jan 1) | double-tap is free in base; hold unchanged |
| Cage layer | Base: RB climb, LB call door, LB escape atop; owner extra PROPOSAL: MOD+RB at cage wall = cage grip/shake, Apex flick = perch turn on cage top | cage climb/door/escape + owner cage interactions | base sourced; extras proposal | none for base rows |
| Carry layer (owner) | Base carry positions RB+dir (powerbomb/cradle/fireman/shoulder) + Apex turn/lift while carrying + MOD = submission-power context (matrix grapple_carry.mod) | walk while holding, interrupt into carry, sig/finisher branches from each carry position | sourced | none |
| Stun / Daze gauges | STUN yellow: tap face buttons shrink, LB rise; DAZE purple longer/groggy | stunned/dazed recovery | sourced design | LB rise only while stunned (base LB free then) |
| Ground fighting from back | Face buttons grounded: X/A strikes, B grapple, Y reversal/getup (matrix downed_opponent row) | fight from your back | sourced design | none — grounded context |
| Shot Caller | Pre-match UI pick 3 spots (sourced); live binding OPEN, proposal hold View | call spots live | open/proposal | hold View free (tap = base target display) |
| Ghoul | Binding OPEN, proposal RT+A in ghoul slot when meter full + position matches | ghoul finisher spots | open/proposal | uses finisher chord in ghoul context only |
| Reversal 5-segment | Timing model OPEN — mapping to Y-tap vs breaker system undocumented | 5-segment reversal | open | do not design without owner word/header |
| Version swap (moveset live pick) | Character-select picker (sourced); mid-match swap NO default, owner call | 2K26 base / puroresu gap-fill, one live, same inputs | sourced design | none |
| Dodge variants | Y+dir base dodge (sourced); double-tap sidestep + Y+Down duck = PROPOSALS | extra evasion | proposal | proposals only, owner word owed |
| Momentum/spirit economy | Fills from moves+reversals+taunts; sig fills finisher stock | meter rules | sourced design | none |
| Hide/show controller UI | 👁 CONTROLS toggle always reachable (shipped glass) | transparent UI hide/show | sourced/shipped | none |

Sources per row in `owner_layer.json`. Composition rule: base wins in its own context; owner layer fires where base has no function (LT stationary, hold-vs-tap, MOD chords, grounded/grapple contexts).

— Muse Fringe
