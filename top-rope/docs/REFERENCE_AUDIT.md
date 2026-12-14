# Reference audit for Top Rope (Dec 14, 2026)

What Top Rope takes from each reference. Mechanics and feel only: no names, characters, art or files from other games or companies go into Top Rope.

Sources read: BANNON-game repo (BANNON_v150 mobile controls, BANNON_ACTIVERAGDOLL v1.0.18, BANNON_EUPHORIA v1.0.0, roster.json), BANNON archive docs/northstars (NECKBREAKER_DEEP_DIVE.md, ULTRAVIOLENCE_DEEP_DIVE.md, NORTHSTAR_SYSTEM_MAP.md), Neckbreaker's Steam page, the DailyDDT Ultra-Violence preview.

## BANNON (Marq's own game)
- **Controls (mobile):** left joystick; double-flick to run; right stick ("crane") repositions a held opponent; six face buttons: Dodge/Reversal, Light, Heavy, Finisher, Strike+, Grab; pills: Zone (exit, climb, whip, pin), Run (to the ropes), Mod (power, change hold); taunt pad. Grapple HUD names the current hold: crane stick = reposition, Mod = change hold, Zone = deliver.
- **Active ragdoll:** bodies are driven by joint motors toward the animation pose; strength drops on a fall and ramps back for the get-up; fall detection is debounced so wrestlers don't flop on every stumble.
- **Euphoria-style behaviours:** catch-fall (hands reach for the mat), writhe (a downed wrestler struggles), stagger (shoved by the blow, balance recovers), head dodge (a flinch when a strike starts in range).
- **Paired moves:** attacker and receiver stay in lockstep through a grapple, with the receiver placed from the attacker's clip phase.
- **Hurt-limb reactions:** the struck part (head, ribs, arms, legs) is clutched.
- **Rope climbing:** rope grab, middle-rope perch, top-rope perch, dives from each.
- **Lift check:** lifting is a strength vs weight vs stamina struggle; failing still costs stamina.

## WWE 2K (structure only)
- Collar-and-elbow tie-up as the grapple hub, with moves chosen by button and direction from each position (front, rear, side, carry).
- Timed reversal prompts, a finisher meter, location damage, submission struggle mini-game, rope breaks.

## Neckbreaker: Visceral Pro Wrestling (Steve Masson, indie, unreleased)
- Active-ragdoll physics in every grapple, slam and strike, so no two impacts land the same.
- Overexertion: push past your limits with extra strength at a stamina cost; gassed wrestlers struggle to lift big opponents.
- Environment as a weapon: turnbuckle smashes, rope tangles, tables, light tubes, ladder and balcony dives, foreign objects.
- Crowd momentum that feeds back into performance, and building momentum to earn the three-count.
- Blood splatter and staining. Height tiers for dives.

## Ultra-Violence Pro Wrestling (Gackdaw, indie, cancelled May 2026)
- Depth poured into the one-on-one brawl rather than many match types.
- Per-side ring setups (one side light tubes, another no ropes) and layered ring damage (mat, boards, underneath).
- Crowd throws weapons into the ring.
- Combo scoring that links moves and taunts.
- Reversal meter with five segments that refill over time and faster when you attack.
- Stamina bar that drains on moves; how long a wrestler stays down depends on stamina and health.
- Shot Caller: both players pick a few planned spots before the match; pulling one off pays a bonus.

## What Spawn can't do (so we get as close as we can)
Spawn's physics has character, static and dynamic bodies only. It lists no ragdolls, joints or motors, so true active ragdoll like BANNON's isn't available. The plan is procedural reactions on animated rigs (impulse-driven stagger, lean, catch-fall poses, variance on throws). Custom player bodies are rigged .glb models.
