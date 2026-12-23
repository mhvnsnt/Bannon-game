# Bannon full-match render + owner features — 2026-12-22

Base main 15cb249. Owner yes: full-match render, gates,
playtest build, land verified. Owner feature verdict same
day: combo-video referee weird/funny — keep it; crowd
member in ring pointing — identify logic/code.

## What the weird referee was, exact

Ambient referee rotation blindly cycled all 106 referee
sentinel clips (`bakedfile03/Animation/animbanks/ingame/
referee/referee.clips`, sentinel motion 65535, names null
in source, never guessed) including kneel/ref-bump/prone/
get-up segments as standing motion. That is why he fell
and flipped in the combo video.

Kept as an intentional bounded mechanic, not blind
rotation:

- Ambient: 29/106 measured ring-safe weird bends only
  (hips drop >= -0.35, hips range <= 0.40, root <= 30deg;
  `main.gd _load_sentinel`, baked `ring_safe` flag).
- Acting referee is primary: ambient ring-safe bends,
  steps to pin side, exact motion-153 kneel/slap count.
  Random funny layer on top: ref-bump exact fall clip
  `16949F86984E9B42` (2.40s, hips -0.02 -> -0.75),
  randomly either straight to exact getup
  `0DC68F39700A9338` (1.90s, hips -0.69 -> -0.01) or via
  prone kicking-air clip `3EFC56B9D9FC64AB` (2.02s, hips
  -0.69 const, J_Leg_R rotation travel 3027deg measured
  from pack tracks) then getup. 0.35s crossfades in, at
  every splice, and out. Random schedule 12-32s first,
  45-75s cooldown, variant coin flip; demo seeded
  20261222 for reproducible proof/gates, play mode
  randomizes per match.
- Bounds (`match.gd _apply_referee`): starts free-state
  only, referee at his corner, both fighters > 2.0m from
  him, random cooldown from start, finishes during the
  following move if needed, blend-out tail if down/pin/
  count/win starts, never during pin/count. Ground clamp
  keeps toes off the mat. Telemetry-flagged
  (`ref_bump_active`/`ref_bump_clip`); sentinel gate
  exempts upright only inside the flagged window and
  asserts frames <= 420, exact clip set, no
  down/pin/count segments.
- Measured this run: see gate JSON `ref_bump` (seeded
  demo schedule/variant, flagged frames, exact clips).
  Referee upright
  outside bump/pin/count: hips_y_min 0.887,
  head-hips 0.214, spine-up 0.502.

## What the in-ring pointing crowd member was, exact

The ring announcer. Body is the audience variant
`M_00_textured.glb` (so he reads as a crowd member),
playing the prematch sentinel bank: 56 body clips from
`ring_announcer.clips` + 90 companion clips from
`prematch.clips` (seed 3, `main.gd
_load_referee_and_crowd`, `_sentinel_advance` rotation
with 0.35s crossfade). The pointing is his introduction
gestures. Exact clips in this run's prematch window
(t=16.72-19.92): body `0C50B01483B6AE34` then
`0C50B21483B6B19A` (ring_announcer.clips), companion
`A022FA349D9E7CCE` (prematch.clips) throughout; trigger
is state == prematch in `match.gd _apply_referee`
(target ring centre) + sentinel rotation seeded 3 in
`main.gd _sentinel_init(announcer, "prematch", 3)`
(body index (3*37)%56, companion (3*17)%90, advancing
sequentially with 0.35s crossfade). Source clip names
are null in the bank (sentinel 65535), never guessed.
Two bugs kept him in-ring whole match: exit
zone test re-targeted the inside corner forever, and a
proximity test then oscillated at the waypoint boundary.
Fixed with monotonic exit stages inside corner -> apron
corner -> ringside, never regressing; segment presets
(combo/throw/pin) now start him ringside, already
introduced and exited.

Bounds: in-ring only entrance/prematch/bell/free-exit,
never contact/pin/count (sentinel gate, telemetry
`announcer_pos`). Measured this run: 350 in-ring frames,
segments entrance0/prematch/bell/free only. Rainbow
crowd palette untouched; crowd 64 behind barricade as
before.

## Full match + gates (6,290 frames, 60Hz)

Route: entrance0 -> entrance1 -> prematch -> bell ->
free/punch/reversal/grapple/throw/down/getup/combo/
grapple_rev/finisher/pin/count/win/rematch/bell.

All PASS on route telemetry: match, movement, orbit,
collision (self 11.8mm, body 6.5mm, handcuff [0,0]),
controls, sentinel 943/943. Gate JSONs/logs in this
folder. Telemetry itself (45MB) not committed; gate
outputs are.

## Proof + playtest

- Full-route telemetry gates above are the full-match
  proof this run (6,290 frames, all PASS). Movie render
  attempts named honestly: 960x540 full render starved
  under shared VM load; 640x360 full render OOM-killed
  (exit 137) at 167MB partial; segment render
  (entrances->grapple) reached only 174 frames in
  10 min at load 11-17 and was stopped. No finished
  full-match mp4 is claimed. Re-render in a quiet
  window with PLAYTEST.md commands; seeded demo makes
  the bump schedule/variant reproducible (this run:
  start t=28.52, kicking-air variant, 380 flagged
  frames, free+punch segments).
- Playtest: `tools/godot-proof/run_match.sh --play`
  verified launching under xvfb (match ready demo=false,
  crowd 64, arena_flat 0/94; stayed running until the
  90s timeout kill). Launch instructions:
  `docs/evidence/full-match-dec22/PLAYTEST.md`.
