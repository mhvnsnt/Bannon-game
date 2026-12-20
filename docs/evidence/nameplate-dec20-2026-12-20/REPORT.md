# Bannon lane 1 — entrance nameplate fix (2026-12-20)

Base: `eebfbbe`. Owner authorization Dec 20 14:42 CST ("run Bannon code
anyway in all three clones"). Coordinator integrates + pushes main;
this lane commits locally only. Deletions: none.

## Bug

Entrance plate (`plate_bg`/`plate_name`/`plate_sub`) and titantron
label (`tron_label`) visibility was toggled only in the
entrance/prematch/bell branches of `_enter_state`, plus the `moves`
segment preset (plate only, tron label missed). Segment presets
(`pin`, `throw1`, `getup1`, `getup2`) enter their states directly, so
the huge entrance nameplate stayed up through segment proofs.

## Fix (one place, +12 lines, `tools/godot-proof/match.gd` only)

In `_enter_state`, before the state `match`: any non-entrance state
hides plate + tron label. The entrance branch turns them back on with
the entrant's name. This covers prematch, bell, free, every move,
pin/count/win/rematch, and every segment preset (they all enter via
`_enter_state`; `moves` reaches it through `_enter_free_faceoff` ->
`_enter_state("free")`, which now also hides the tron label the old
preset code missed).

Behavior preserved: plate + tron show during `entrance0`/`entrance1`
only; hidden from `prematch` onward (prematch already hid them at
base; announcer segment keeps no wrestler plate), at/after bell, and
in every segment preset. HUD names/life bars/momentum/labeled buttons
untouched. Iron Knuckle Punch, Chokeslam, collar-and-elbow tie-up
untouched. Rainbow crowd palette untouched (no crowd code changed).
No procedural ring/arena fallback added.

## Gates (unweakened, re-run at this commit)

- Full route (`run_match.sh --route-check`, BANNON_ASSET_ROOT =
  sibling eebfbbe clone with held assets): telemetry 2,879 frames.
- `match_gate.py`: **PASS** — 30 segments
  (entrance0..rematch..bell), stretch [0.9781, 1.0016],
  jump 0.6446 m, rot 76.87 deg, toeY -0.0652, sepMin 0.4876,
  handcuff runs [0, 0], facing_bad_run [0, 0],
  contact punch 0.1909 / grapple 0.2164 / throw 0.0443,
  throwHipsMax 1.8268, collision max_pen_after 2.4 mm,
  self_collision fail_count 0. Full numbers: `match-gate.json`.
- `arena_shell_gate.py`: **PASS** — visible 94, hidden 11, flat 0/94.
- Known pre-existing metric, NOT from this change:
  `collision.orbit_bad_run = [4, 4]` (owner's orbiting-invisible-pole
  complaint; orbit lane owns the fix). This lane changes no
  placement/yaw/animation code.
- On-screen controls in this Godot build: labeled button row
  (J Strike / K Grapple / I Combo / U Chokeslam / O Finisher /
  L Pin / Shift Run / WASD Move / R Rematch / P Prematch) + names +
  life/momentum bars. No on-screen joystick/control sticks exist in
  `match.gd` at base eebfbbe — named here per owner update Dec 20
  14:44 CST; restoring sticks is not in this lane's diff.

## Proof video

Full-route 960x540 render + eye-check tile: see lane report to
coordinator (video kept outside git, path in report). Plate visible
in entrance frames, absent prematch/bell/throw/getup/pin frames.
