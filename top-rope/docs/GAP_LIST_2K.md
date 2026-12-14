# Top Rope gap list against the 2K26 base and BANNON

Updated 2026-12-14 after Savi's round 30 and the round 31 send. "Done" means Savi reported it tested in Top Rope on Spawn. Everything else is open.

## Animations
- Done: all 6,005 distinct clips sent (4,315 solo, 1,688 two-body pairs, 2 indexes). 6,003 passed Savi's packed-data check.
- Done: attacker and receiver on one clock (paired lift tested).
- Partial: 1,442 move records matched by motion id and 11 by name; the rest are picked in the studio.
- Partial: poses blend with Top Rope's physics on 22 bones; not full rig playback yet.
- Open: locomotion (walk, jog, run), dives, sells, get-ups and taunts still on older motion. Round 29 points Savi to the 2K26 motion areas (Acts/Basic 0 to 20) and the StateMachine and Gameplay files.

## 2K26 controls on touch
| Action | 2K26 (Xbox) | Top Rope status |
|---|---|---|
| Run | hold LT + direction | open: confirm hold-to-run |
| Climb turnbuckle facing in | RB + direction | done (zone) |
| Climb with back to the ring | context by direction | done (mod + zone) |
| Top rope / middle rope | hold RB / tap RB | done (zone again reaches the top) |
| Exit to apron | tap RB + direction | open |
| Springboards: running, standing, corner, apron | LT run then attack; LB then attack | apron done (mod + heavy); others open |
| Grapple / light / heavy | B / X / A | done |
| Irish whip in grab | B | open: confirm |
| Reversal / block | Y / hold Y | open: confirm |
| Pin / kick out | right stick down / up | open |
| Rope break in pin | B | done (rope-break setting) |
| Submission, signature, finisher, payback | RT+B, RT+X, RT+A, RT+Y | open |
| Pick up, drag, carry types, release | LB, RB + stick | open |
| Throw over ropes or off stage | B | open |
| Weapons, ladders, tables | X/A, RB, LB+RB, RT+A | open |
| Taunts | D-pad | open |
| Free camera | right stick | open |

## Ring and ropes (BANNON evidence, rope_2k_truth.log, all PASS)
- Open: port BANNON rope constants: 12 ropes x 17 nodes, sag 0.056 m, thrown-body bow 0.173 m, rebound (K2.K and RP.K values in docs/evidence/ropes-2k-2026-11-20).
- Partial: rope load during struggles and evade-to-shorten-tangle (tension.js, round 30). Open: rope tangle and turnbuckle smashes (native/include/bannon_turnbuckle.h, bannon_grapple.h), sent in round 29.
- Done: moves that clear the ropes throw bodies out to the real floor (round 26 to 27 zoning).

## Cameras and lighting (sent in round 29)
- Done: seven original cameras plus 11 adapted tripod views (eye.js, round 30); entrance lights use a neutral key, red wash fixed.
- Partial: lighting presets per arena (sun.yml preset in production.js).
- Open: exact 2K26 camera and light sequences (dumps have unreadable fields).

## Creation suites, exactly like 2K (sent in round 29)
- Partial: create-an-arena kit (kitHall, kitBowl, kitFloor, kitCloth, kitLed, kitRail, sleeves, exhibit) with six arena saves, round 30. Open: Savi's built-in arenas as templates, full part list, retail-quality pass.
- Open: create-a-moveset with every slot category and a two-body preview.
- Open: move editor.
- Open: create-a-superstar with per-part colors and logo layers.
- Open: entrance builder.
- Open: match setup, stipulations, rules, match rating and minigame screens (round 31).
- Partial: belt studio: strap, metal and plate shape choices beside the original gold belt (round 30). Open: full belt designer.
- Partial: create a show and universe (season.js): five editable shows beside the original seven, weekly three-match cards, title history. Open: freeform show names and logos, rivalry storylines over several weeks (round 31).

## BANNON extras 2K doesn't have
- Open: Shot Caller, combo and rhythm, high spots, create-a-weapon, light-tube ropes, deeper active ragdoll, overexertion.
- Built in BANNON, still to wire in Top Rope: BANNON_IMPACT, BANNON_LIFT_CHECK, BANNON_BUCKLES (exposeTurnbuckle, trapInCorner, climbTurnbuckle).

## Roster and characters
- Done: roster lockers (separate gear and moves per entry on shared rigs); 267 names in.
- Open: the models already reskinned into the owner's own characters.
- Open: attire dye spilling onto skin (round 31 fix).
- Archived per Marq 18:18Z: Savi's first four vinyl wrestlers and first move feel, kept as files, not selectable.
- Open: Savi's question on the roster id to approved name table; canon/pulled_in_roster.md and book_identity_assignments.md are the sources.

## Parallel with BANNON
- Done: Savi reads files straight from the public repo (raw.githubusercontent links), so batches no longer need uploads.
- Open: Savi exports the full Top Rope source each round, and it is merged into top-rope/ on main.
