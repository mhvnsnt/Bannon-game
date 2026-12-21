# Orbit rerun proof — 2026-12-21 (owner yes: run Bannon code, orbit lane)

Gate: `tools/godot-proof/orbit_gate.py`, 60 Hz every frame, blends
included. Telemetry NO_RENDER via new `--orbit-light` (skips
arena/crowd/referee load+pose under shared VM load; fighter, blend,
collision, camera, HUD math identical; meta records
`orbit_light:true`). Proof video renders full (rainbow crowd exact,
real 2K26 ring/arena, HUD names/bars/labeled buttons).

## Before (current main e015e19 code, 60 Hz)

Route proof (main.gd, 942f): FAIL, 23 fails.
yaw spin 770.4 deg/s, camera swing 17.98 deg, blend chord dev
0.524 m, reset glide 1.203 m, orbit 313.5 deg/s, circling 44.5 deg,
facing dot min -1.0.

Match demo (match.gd, 5732f): FAIL, 92 fails.
camera swing 11.81 deg, blend travel max 1.788 m, chord dev
0.586 m, free orbit up to 123.6 deg/s, circling up to 42.6 deg,
facing dot min -1.0, blend slides 0.5-1.76 m at every faceoff /
down / win / bell teleport.

Root causes (file evidence): node yaw 180 deg smoothstep over
0.35 s blend (route, uncapped); pelvis anchor to current nominal
curved with paired root arc; faceoff/down/win/getup/bell fpos
teleports blend-glided in idle pose; entrance yaw lerp against
travel heading + 5.14 m in 1.0 s phase-3 glide; camera azimuth
-9..+9 deg; locomotion speed scaled on fyaw target, not actual
capped node yaw; AI/player locomotion during entry blends chained
blend travel.

## Fixes (generic, source setup; paired clips untouched)

Iron Knuckle Punch, Chokeslam, collar-and-elbow tie-up clips,
placement and pair yaw unchanged. Rainbow crowd unchanged.

- Node yaw cap 240 deg/s everywhere (route gains match.gd
  _cap_yaw standard); blend durations >= turn time (route 0.8 s,
  match paired 0.9 s).
- Pelvis anchor start -> FIXED blend-end nominal (straight line
  by construction). Match paired clip time is frozen during entry
  blend, so end nominal is clip pose at fclip_t; route clip
  advances, end nominal at t=BLEND.
- Faceoff / reset / down / win / rematch-bell in place at actual
  pelvis, facing opponent. Repositioning is locomotion facing
  velocity, never idle glide. Down attacker walk-clears facing
  velocity. Getup nominal placed ON actual down pelvis, measured.
- Entrance facing == velocity heading each phase, turn in place
  during pose17 tail, phase-3 walk at walk speed (ENTRANCE_DUR
  5.1 -> 7.4 s).
- Camera azimuth swing 18 -> 5 deg route, match 11.8 -> ~3.1 deg
  (pan, never orbit).
- Locomotion travel only once actual node facing aligns with
  velocity (dot > 0.85); AI straight approach, no circling;
  locomotion held during entry blends; demo pending-action retry
  when in-place faceoff distance varies.
- Blend capture only at state entry; locomotion clip changes do
  not chain blend_alpha.

## After (60 Hz)

Route proof (973f): ORBIT GATE PASS. yawRateMax [240, 50.4]
deg/s, camSwing 5.0 deg, blendChordDevMax 0.028 m, reset orbit
rate max 1.24 deg/s, facing bad runs 0.

Match demo (5750f, full entrance->bell->moves->pin->count->win->
rematch->bell): ORBIT GATE PASS. yawRateMax [240, 240] deg/s,
camSwing 3.11 deg, blendChordDevMax 0.026 m.

Gate JSONs beside this report: orbit-{route,match}-{before,after}.json.

## Honest defects remaining

- Collision gate (match after): body penetration 127.5 mm in pin
  entry blend (attacker shin vs defender thigh, alpha ~0.64);
  before was 2.0 mm from the old teleport stand-clear spot. Pin
  cover placement offsets were grid-measured for that entry side.
  Next fix: re-grid cover offset / entry side for in-place down
  attacker. Self pen 2.4 mm, handcuff [0,0], twist 48.5 deg,
  stretch 0.978-1.002.
- Collision-gate facing runs [30,9] (it gates down/getup/entrance
  segments orbit_gate exempts as source paths); before [57,37].
  Orbit-bad runs [1,1], before [29,29].
- Match gate crowd checks fail on orbit-light telemetry by
  design (no crowd loaded); combo contact 0.259 > 0.23
  pre-existing measured.
- Proof video is route proof full render; match full render not
  re-rendered this lane (segment precedent, VM load).

## Files changed

tools/godot-proof/main.gd, tools/godot-proof/match.gd,
docs/evidence/orbit-dec21/{REPORT.md,orbit-*.json}
