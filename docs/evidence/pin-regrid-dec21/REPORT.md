# Pin-cover regrid proof — 2026-12-21 (orbit lane defect follow-up)

Defect (docs/evidence/orbit-dec21/REPORT.md): collision gate body
penetration 127.5 mm in pin entry blend, attacker shin vs defender
thigh at alpha ~0.64; cover offsets grid-measured for the old
teleport entry side. Reproduced on base cce2d47 (NO_RENDER
`--orbit-light` telemetry, 60 Hz, 5750f): pin body pen 126.7 mm
(shL vs thR, t=89.13, alpha 0.60), count pen 0, down pen 0,
handcuff [0,0], self 2.4 mm.

## Measurement / grid

Translation grid over the recorded pin/count frames (collision-gate
capsules; attacker joints shifted by alpha*d_end + (1-alpha)*d_start):

- Cover end-offset alone only reaches <=5 mm by moving the cover
  ~0.3 m off the defender (wrist contact and pelvis separation
  destroyed). The cover placement is correct in count (pen 0);
  moving it is the wrong fix.
- Entry-start alone reaches the pen floor (-19 mm, set by the
  post-blend cover clip) for entry nodes on the cover side
  (-z of the cover spot). The old down-state walk-clear spot sat
  on the head side (node 1.42,-0.94, finisher-end side), so the
  0.65 s entry blend crossed the defender's thigh.

## Fix (tools/godot-proof/match.gd only; main.gd untouched)

- Down-state walk-clear target is now the pin-entry spot: 0.85 m
  out on the cover side of the exact cover spot, 0.20 m further
  along the cover axis (same pin_node/offset formula as the pin
  placement; demo finisher down: node 0.21,-1.16). Attacker walks
  there facing velocity during down (locomotion, never glide);
  throw downs already end beside this spot.
- At the entry spot he turns on his own axis to the cover yaw
  (-90*pair_sgn). First attempt without this measured 85.0 mm:
  facing the down body side-on swung the idle shin across the
  thigh. Cover-aligned stance drops beside him.
- Cover placement, paired punch/chokeslam/collar-elbow clips and
  placement, rainbow crowd: untouched. No deletions.
- Added `--demo-from=downpin` segment preset (finisher -> down ->
  pin -> count -> win at full-demo hp/momentum/states) for light
  render proof; full/moves render OOM-killed under shared VM load
  (13m25s, exit 137, at combo). Segment telemetry body pen:
  finisher 2.0 mm (same as full demo), down/pin/count/win 0.

## After (60 Hz orbit-light telemetry, 5750f)

- Collision gate: body pen max 2.0 mm overall (finisher segment,
  pre-existing); pin 0 mm, count 0, down 0. Self 2.4 mm,
  handcuff [0,0], twist max 48.5 deg (throw), stretch
  0.9775-1.0018. Only remaining collision-gate FAIL is the
  pre-existing facing!=velocity run [30,9] (identical before;
  down/getup/entrance source paths the orbit gate exempts).
- Orbit gate (match): PASS.
- Match gate: same FAIL list as before minus body penetration
  (crowd/referee checks fail on orbit-light telemetry by design;
  combo contact 0.259, entrance turn, two discontinuities and
  facing runs pre-existing, byte-identical numbers). Contact
  unchanged: punch 0.1895, grapple 0.2141, throw 0.0414,
  finisher 0.1235. Pin count 3, route/states unchanged.

Gate JSONs beside this report: collision-{before,after}.json,
orbit-match-after.json, match-{before,after}.json,
collision-downpin-segment.json.

## Render proof

Segmented full-visual render (`--demo-from=downpin
--demo-until=win:1`, 960x540, rainbow crowd/arena/HUD names+bars+
labeled buttons): pin-regrid-downpin.mp4 + tile in the lane out
dir (~/workspace/bannon-nameplate-dec20-out/pin-regrid/), eye-
checked. Full-match render not re-rendered (OOM under shared VM
load, named above; segment precedent).

## Honest defects remaining

- Collision-gate facing runs [30,9] and match-gate pre-existing
  fails above, unchanged by this lane.
- Player pressing Pin early in down (before the attacker reaches
  the entry spot) blends from wherever he stands, same as before;
  the regrid covers the AI/demo entry and any pin after the
  walk-clear completes (~1.2 m walk, inside the down window).
- Eye-check tile/zooms: attacker shin visibly clear of the
  defender thigh through entry, cover lies across him, referee
  kneels and counts, HUD/crowd intact. Defender cover_b pose
  still sits his hips up (pre-existing source lying pose, not
  changed by this lane).
