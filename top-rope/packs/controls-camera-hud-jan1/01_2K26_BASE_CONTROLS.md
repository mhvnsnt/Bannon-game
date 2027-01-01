# 01 — WWE 2K26 base control map (exact, sourced)
Law: ALL WWE 2K26 controls are the base. Owner controls build ON TOP (02).Provenance: Guide-verified public control schemes + repo spec. NOT decoded from game files: decoded InputSettings mapping is NOT held (catalogued only). Every row names its source; conflicts/unknowns flagged in-row, never silently resolved.Touch: Touch = full Xbox layout on screen, transparent glass, every Xbox button present (owner law, docs/CONTROLS_SPEC.md C1) + owner 6-button labeled set kept. Touch binding per row = the Xbox column rendered as on-screen glass control of the same name; sticks = MOVE (left) + CAMERA/APEX (right).

## movement

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Move / control superstar | Left Stick | Left Stick | W A S D | standing, all zones | guide-verified |
| Run | Hold LT + Left Stick | Hold L2 + Left Stick | Hold Left Shift + W A S D | standing | guide-verified |
| Change stance | Click Left Stick (L3) | Click Left Stick (L3) | X (engage/disengage target; stance key unconfirmed) | standing | guide-verified pad; keyboard partial |
| Change target | Click Right Stick (R3) | Click Right Stick (R3) | C | multi-opponent | guide-verified |
| Display target / swap team member | View | Touch Pad | V | tag/multi | guide-verified |
| Pause | Menu | Options | Esc | any | guide-verified |

## strikes

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Light strike | X (+ Left Stick dir) | Square (+ Left Stick dir) | J (+ W A S D) | standing; combo starter | guide-verified |
| Heavy strike | A (+ Left Stick dir) | Cross (+ Left Stick dir) | K (+ W A S D) | standing | guide-verified |
| Combo continue (3-hit chain, 30 combos/superstar) | X / A / B sequence | Square / Cross / Circle sequence | J / K / L sequence | after light strike connects | guide-verified |
| Running light / heavy / grab | LT+dir then X / A / B | L2+dir then Square / Cross / Circle | Left Shift+dir then J / K / L | running | guide-verified keyboard; pad composed |
| Trading blows: start (once/match) / strike / chop/punch/slap/overhand | Hold X, release; dir variants | Hold Square, release; dir variants | Hold J; J+D chop, J+S punch, J+A slap, J+W overhand | standing, once per match | guide-verified keyboard; pad composed from same-button rule, exact pad dir map UNCONFIRMED |

## grapples

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Grab (enter grapple lock-up state) | B | Circle | L | standing/ground/corner/ropes/apron contextual | guide-verified |
| Light grapple (inside grab) | X (+ Left Stick dir) | Square (+ Left Stick dir) | J / W A S D + J (after L) | inside grab | guide-verified |
| Heavy grapple (inside grab) | A (+ Left Stick dir) | Cross (+ Left Stick dir) | K / W A S D + K (after L) | inside grab | guide-verified |
| Irish whip (inside grab) | B (+ Left Stick dir) | Circle (+ Left Stick dir) | W A S D + L (after L) | inside grab | guide-verified |
| Strong Irish whip | Hold B (+ dir) | Hold Circle (+ dir) | Hold W A S D + L (after L) | inside grab | guide-verified |
| Drive opponent (ring only, after grab) | Hold LT + dir | Hold L2 + dir | Hold Left Shift (after L) | inside grab, ring only | keyboard guide-verified; pad composed, UNCONFIRMED |
| Reposition / turn opponent | Right Stick dir | Right Stick dir | Left Ctrl + I/J/L variants (guide conflict, see unknowns) | grounded/stunned opponent | guide-verified pad; keyboard conflict |
| Lift opponent up (grounded) | Right Stick Up | Right Stick Up | Left Ctrl + 1 = re-position (defkey); lift key UNCONFIRMED | grounded opponent | guide-verified pad; keyboard partial |
| Roll-up pin | Right Stick dir variant (contextual) | Right Stick dir variant (contextual) | Left Ctrl + J | standing/grapple contextual | keyboard guide-verified; pad exact flick UNCONFIRMED |

## defense

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Standard reversal (timed, icon prompt over head) | Y | Triangle | I (defkey prints '1' — glyph conflict, see unknowns) | strikes/grab attempt/sig/finisher/weapon/dive; NOT combos/grapples | guide-verified pad; keyboard conflict-flagged |
| Block / guard | Hold Y | Hold Triangle | Hold I | standing; blocks strikes/running, not grabs/specials | guide-verified pad; keyboard composed |
| Dodge / roll (dir + timing) | Y + Left Stick dir | Triangle + Left Stick dir | I + W A S D | before hit lands; anim by dir+class | guide-verified pad; keyboard composed |
| Breaker: light combo/grapple | X | Square | J | inside grab / combo, guess attack class | guide-verified |
| Breaker: heavy combo/grapple | A | Cross | K | inside grab / combo | guide-verified |
| Breaker: grapple combo ender | B | Circle | L | combo ender | guide-verified |
| Mid-move (major) reversal | Y when prompted | Triangle when prompted | I when prompted | certain grapples mid-execution | guide-verified pad; keyboard composed |
| Instant recovery (from ground) | RB | R1 | O (defkey prints '0' — glyph conflict) | grounded, momentum cost | guide-verified pad; keyboard conflict-flagged |
| Release hold / pin (as holder) | LB | L1 | U (cancel-check analogue; release key UNCONFIRMED) | holding pin/submission | guide-verified pad; keyboard partial |

## specials

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Signature | RT + X | R2 + Square | Space + J | momentum full; landing earns finisher, empties momentum | guide-verified |
| Finisher | RT + A | R2 + Cross | Space + K | finisher stock >=1; hold for 2nd finisher same position | guide-verified |
| Super Finisher | RT + A at 3 stocks | R2 + Cross at 3 stocks | Space + K at 3 stocks | 3 stored finishers | guide-verified |
| Catch finisher (airborne opponent) | RT + A contextual | R2 + Cross contextual | Space + K contextual | opponent airborne | guide-verified composition |
| Submission (standing/grounded contextual) | RT + B | R2 + Circle | Space + L (also while holding weapon) | position-dependent | guide-verified |
| Payback | RT + Y | R2 + Triangle | Space + I (defkey prints Space+1 — glyph conflict) | payback ready | guide-verified pad; keyboard conflict-flagged |
| Toggle primary payback | D-pad Down | D-pad Down | 4 (change payback) | standing | guide-verified |
| Pull down straps (certain superstars) | Hold RT + D-pad Down | Hold R2 + D-pad Down | Hold Space + 4 | standing, singlet attires only | guide-verified |
| Wake-up taunt | D-pad Up | D-pad Up | 1 | opponent downed | guide-verified |
| Crowd taunt | D-pad Left | D-pad Left | 2 | standing | guide-verified |
| Opponent taunt | D-pad Right | D-pad Right | 3 | standing | guide-verified |
| Favorite crowd / opponent taunt | RT + D-pad Left / Right (composed) | R2 + D-pad Left / Right (composed) | Space + 2 / Space + 3 | standing | keyboard guide-verified; pad composed UNCONFIRMED |

## pin

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Pin opponent | Flick Right Stick Down | Flick Right Stick Down | Left Ctrl + K | downed opponent, in ring (most matches) | guide-verified |
| Kick out (timed minigame) | Flick Right Stick Up in target zone | Flick Right Stick Up in target zone | UNCONFIRMED (no keyboard kick-out row in held guides) | being pinned; harder at low health | guide-verified pad; keyboard UNKNOWN |
| Kick out (alt button-mash option) | Mash A | Mash Cross | UNCONFIRMED | gameplay option enabled | guide-verified pad; keyboard UNKNOWN |
| Resiliency payback kick-out | RT + Y (2+ special bars) | R2 + Triangle (2+ special bars) | Space + I (composed) | being pinned | guide-verified pad; keyboard composed |
| Rope break (grab ropes when prompted) | B | Circle | L (composed) | pinned/submitted near ropes; ref may miss it | guide-verified pad; keyboard composed |

## submission

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Submission wheel rotate clockwise | RT | R2 | UNCONFIRMED | in submission; attacker red, defender blue | guide-verified pad; keyboard UNKNOWN |
| Submission wheel rotate counter-clockwise | LT | L2 | UNCONFIRMED | in submission | guide-verified pad; keyboard UNKNOWN |
| Submission wheel boost slider | A | Cross | UNCONFIRMED | in submission; option can disable | guide-verified pad; keyboard UNKNOWN |
| Alt submission mechanic (rapid displayed buttons) | Displayed button prompts | Displayed button prompts | Displayed key prompts (exact set UNKNOWN) | options-selected | guide-verified system; keys unknown |

## carry_drag

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Drag opponent (inside grab) | LB (+ Left Stick dir) | L1 (+ Left Stick dir) | U after grab L; also Left Ctrl + L listed as Drag | inside grab | guide-verified (two keyboard rows, both kept) |
| Initiate carry (inside grab) | RB (+ Left Stick dir) | R1 (+ Left Stick dir) | O + dir after grab L | inside grab | guide-verified |
| Lift into Powerbomb position | RB + Left Stick Up | R1 + Left Stick Up | O + W (after L) | inside grab | guide-verified |
| Lift into Cradle position | RB + Left Stick Down | R1 + Left Stick Down | O + S (after L) | inside grab | guide-verified |
| Lift into Fireman's Carry | RB + Left Stick Left | R1 + Left Stick Left | O + A (after L) | inside grab | guide-verified |
| Lift into Shoulder Carry | RB + Left Stick Right | R1 + Left Stick Right | O + D (after L) | inside grab | guide-verified |
| Turn qualifying move into carry (interrupt) | RB during move | R1 during move | O during qualifying grapple | mid-grapple | guide-verified |
| Carry/drag opponent around | Left Stick | Left Stick | W A S D | carrying/dragging | guide-verified |
| Change carry position | Right Stick dir | Right Stick dir | Left Ctrl + J / K / L | carrying | guide-verified |
| Slam opponent / complete move (from carry) | A | Cross | K | carrying | guide-verified |
| Environmental attack (from carry/drag) | X | Square | J | carrying/dragging near object/ropes | guide-verified |
| Throw over ropes / off stage (from carry/drag) | B | Circle | L | carrying/dragging | guide-verified |
| Double-team attack while dragging (prompted) | A (prompted) | Cross (prompted) | K (prompted) | dragging, partner present | keyboard guide-verified; pad composed |
| Release carry / drag | LB | L1 | U (release drag) | carrying/dragging | guide-verified |
| Escape carry/drag (defender) | B (repeat) | Circle (repeat) | L (tap repeatedly) | being carried/dragged | guide-verified |

## ropes_climb

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Climb (general) | RB + Left Stick dir | R1 + Left Stick dir | O + dir | corner/cage/ladder contextual | guide-verified pad; keyboard composed |
| Exit/enter ring, climb top rope | Hold RB + dir | Hold R1 + dir | Hold O | at ropes/corner | guide-verified |
| Exit to apron / climb middle rope | Tap RB + dir | Tap R1 + dir | Tap O | at ropes/corner | guide-verified |
| Quick climb top rope from ringside | Hold LT + Left Stick toward corner | Hold L2 + Left Stick toward corner | Hold Left Shift + W A S D toward corner | ringside at corner | guide-verified keyboard; pad composed |
| Lean to ropes for springboard | Tap LB + Left Stick dir | Tap L1 + Left Stick dir | UNCONFIRMED (no keyboard springboard-lean row held) | inside ring at ropes | guide-verified pad; keyboard UNKNOWN |
| Springboard / diving attack | X light / A heavy / B grab (contextual, no dive button) | Square / Cross / Circle (contextual) | J / K / L | springboard lean, top/middle rope, apron, barricade | guide-verified |
| Climb barricade / dive from barricade | RB + dir / X,A,B | R1 + dir / Square,Cross,Circle | O / J,K,L | ringside barricade | keyboard guide-verified; pad composed |
| Leapfrog / drop down after Irish whip | LB (after whip) | L1 (after whip) | U (after Irish whip) | opponent rebounding toward you | keyboard guide-verified; pad composed UNCONFIRMED |
| Rebounding opponent interaction | LB contextual | L1 contextual | U (after Irish whip) | opponent rebounding | keyboard guide-verified; pad composed |

## weapons

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Pick up object/weapon | LB | L1 | U | near object | guide-verified |
| Grab weapon from under ring | LB | L1 | U | at apron side centre | guide-verified |
| Primary weapon attack | X | Square | J | holding weapon | guide-verified |
| Secondary weapon attack / place object | A | Cross | K | holding weapon/object | guide-verified |
| Throw weapon | B + Left Stick dir | Circle + Left Stick dir | L | holding weapon | guide-verified |
| Drop object | LB | L1 | U | holding object | guide-verified |
| Throw object into/out of ring | LB + Left Stick dir | L1 + Left Stick dir | W A S D + U (toward ropes) | holding object at ropes | guide-verified |
| Lean/wedge object in corner | A + Left Stick dir | Cross + Left Stick dir | K contextual (place object) | holding object at corner | guide-verified pad; keyboard composed |
| Set up ladder/table | A | Cross | U (setup ladders/table row) | holding ladder/table | guide-verified (keyboard row differs, kept) |
| Table stacking (holding table) | A contextual | Cross contextual | K (while holding a table) | holding table near table | keyboard guide-verified; pad composed |
| Lift opponent onto table | Right Stick Up | Right Stick Up | UNCONFIRMED | opponent grounded near table | guide-verified pad; keyboard UNKNOWN |
| Ignite table (Extreme Rules) | RT + A | R2 + Cross | Space + K (composed) | table set up, extreme rules | guide-verified pad; keyboard composed |
| Climb ladder/cage/cell | RB | R1 | O (climb ladder) | at ladder/cage/cell | guide-verified |
| Push ladder down (defender on ground) | Rapidly press B | Rapidly press Circle | Rapidly press L (composed) | opponent on ladder | guide-verified pad; keyboard composed |
| Rotate standing ladder | Hold LB + Right Stick dir | Hold L1 + Right Stick dir | Hold U + A / U + D | at standing ladder | guide-verified |
| Set up ladder bridge (near apron) | LB + RB | L1 + R1 | UNCONFIRMED | ladder near apron | guide-verified pad; keyboard UNKNOWN |
| Reach for belt (top of ladder) | LB contextual | L1 contextual | U (near top of ladder) | ladder match, atop ladder | keyboard guide-verified; pad composed |
| Taunt while holding weapon | D-pad dir | D-pad dir | 1 / 2 / 3 | holding weapon | guide-verified pad; keyboard composed |

## tag

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Tag in/out partner | LB | L1 | U | at partner corner | guide-verified |

## tag_ai

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| AI partner: remove turnbuckle pad | LB + D-pad Up | L1 + D-pad Up | Left Ctrl + 1 + U | illegal AI partner command | guide-verified |
| AI partner: retrieve + set up table | LB + D-pad Left | L1 + D-pad Left | Left Ctrl + 2 + U (setup table at ringside) | illegal AI partner command | guide-verified |
| AI partner: retrieve weapon, slide into ring | LB + D-pad Down | L1 + D-pad Down | Left Ctrl + 4 + U | illegal AI partner command | guide-verified |
| AI partner: attack opposing illegal man | LB + D-pad Right | L1 + D-pad Right | Left Ctrl + 3 + U | illegal AI partner command | guide-verified |

## manager

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Manager: move / lean on apron | Left Stick | Left Stick | W A S D (composed) | playable manager at ringside | guide-verified pad; keyboard composed |
| Manager: pick up object | LB | L1 | U (composed) | ringside | guide-verified pad; keyboard composed |
| Manager: climb apron / enter ring | RB tap / Hold RB | R1 tap / Hold R1 | O tap/hold (composed) | ringside | guide-verified pad; keyboard composed |
| Manager: throw object into ring | B | Circle | L (composed) | holding object ringside | guide-verified pad; keyboard composed |
| Manager: grapple when near | B | Circle | L (composed) | near opponent | guide-verified pad; keyboard composed |
| Manager: display target / change target | View / Click Right Stick | Touch Pad / Click Right Stick | V / C (composed) | ringside | guide-verified pad; keyboard composed |
| Manager: distract target | D-pad Up | D-pad Up | 1 (composed) | ringside | guide-verified pad; keyboard composed |
| Manager: cheer | D-pad Left / Right | D-pad Left / Right | 2 / 3 (composed) | ringside | guide-verified pad; keyboard composed |

## referee

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Referee: toggle referee/wrestler mode | View | Touch Pad | V | special guest referee | guide-verified |
| Referee: drop to pin position / check pin-submission | Right Stick Down | Right Stick Down | Left Ctrl + K | special guest referee | guide-verified |
| Referee: count | A | Cross | K | counting pin | guide-verified |
| Referee: call rope break | B | Circle | L | pin/submission at ropes | guide-verified |
| Referee: cancel pin/submission check | LB | L1 | U | checking | guide-verified |
| Referee: argue with target | D-pad Up | D-pad Up | J or 1 (defkey both rows kept) | special guest referee | guide-verified; keyboard dual-row |
| Referee: warn target | X | Square | J | special guest referee | guide-verified |
| Referee: call DQ / eject target | Hold X | Hold Square | Hold K (defkey) — CONFLICT vs pad warn-button, kept flagged | special guest referee | CONFLICT flagged, do not silently pick |
| Referee: grab/take weapon from target | B | Circle | L | target holding weapon | guide-verified |
| Referee: drop weapon from ring | LB + Left Stick dir | L1 + Left Stick dir | W A S D + U | holding weapon in ring | guide-verified |
| Referee: fix removed turnbuckle | LB | L1 | U (composed) | at exposed turnbuckle | guide-verified pad; keyboard composed |
| Referee: screwjob (during submission) | Hold A | Hold Cross | Hold K (composed) | submission check | guide-verified pad; keyboard composed |

## match_context

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Cage: call for door | LB | L1 | U | steel cage, at door | guide-verified |
| Cage: escape while sitting on cage | LB contextual | L1 contextual | U (while sitting on cage) | atop cage | keyboard guide-verified; pad composed |
| Casket/ambulance/dumpster: open-close door | LB contextual | L1 contextual | U | at container | keyboard guide-verified; pad composed |
| WarGames: find weapon before entering cage | LB contextual | L1 contextual | U | before cage entry | keyboard guide-verified; pad composed |
| Royal Rumble/Inferno elimination attempt (target on ropes) | B contextual | Circle contextual | L (target leaning on ropes) | target leaning on ropes | keyboard guide-verified; pad composed |
| Rumble finisher (target on ropes) | RT + A contextual | R2 + Cross contextual | Space + K | target leaning on ropes | keyboard guide-verified; pad composed |

## camera

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Third-person free camera (gameplay + entrances) | Right Stick dir | Right Stick dir | UNCONFIRMED (mouse/keyboard camera row not held) | third-person camera option ON | guide-verified pad; keyboard UNKNOWN |
| Right-stick actions while free camera ON (pin/lift/reposition) | Hold RT + Right Stick dir | Hold R2 + Right Stick dir | n/a pad rule | third-person camera option ON | guide-verified |

## entrance

| Action | Xbox | PS5 | Keyboard | Context | Confidence |
|---|---|---|---|---|---|
| Entrance / pre-match approach choices (draw energy/approach/rush/staredown/chain/trading/handshake) | D-pad + face-button combos (exact pad rows UNCONFIRMED) | D-pad + face-button combos (exact pad rows UNCONFIRMED) | 1 draw energy, 2 approach, 3 rush, 2+1 staredown, 2+2 chain, 2+3 trading blows, 2+4 handshake | match start / entrance | keyboard guide-verified; pad UNKNOWN |

## Sources per row
Machine file `controls_2k26_base.json` carries the named source on every one of the 126 rows. Guide set: SmackDown Hotel 2K26 controls scheme (PS5/Xbox, pub 2026-02-28 upd 2026-03-02), defkey 2K26 keyboard (121 shortcuts), magicgameworld 2K26 keyboard, realsport101 2K26 manager table, spottis 2K26 controls, repo docs/CONTROLS_SPEC.md + bsys CONTROLS_SPEC.md (guide-verified, not decoded).

## Unknowns exact (never invented as source)
- Decoded InputSettings button mapping from 2K26 files: NOT held (0 decoded rows).
- Keyboard kick-out, submission-wheel rotate/boost, springboard-lean, ladder-bridge, lift-onto-table, third-person camera keys: no row in held guides.
- Keyboard glyph conflicts in defkey: reversal '1' vs I (magicgameworld/cheatbook), payback Space+1 vs Space+I, instant-recovery/climb '0' vs letter O. Primary reading I/O used, conflict kept in-row.
- Referee DQ/eject: pad Hold X/Square (SmackDown Hotel) vs keyboard Hold K (defkey) — different button class, unresolved.
- Pad rows composed from keyboard/system rule (trading-blows dirs, drive, leapfrog, manager keyboard, cage/container/WarGames pad, favorite-taunt pad): labeled composed/UNCONFIRMED in-row, not source.
- Spectate-match exact button table: guide page carries it as image only, text rows not held.
- Entrance/pre-match pad combos: keyboard rows held, pad rows not held.

— Muse Fringe
