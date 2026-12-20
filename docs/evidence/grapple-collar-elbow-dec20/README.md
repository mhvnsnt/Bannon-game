# Grapple lockup fix: collar-and-elbow tie-up (2026-12-20)

Owner verdict Dec 20 00:54-00:55 CST: Iron Knuckle Punch + Chokeslam looked
good (untouched); grapple waist-lock segment wrong/glitchy; lockup must be
collar-and-elbow tie-up from WWE 2K26 source + M-Endorphin, pairing/facing/
contact mapped from files. Owner yes: run Bannon code in all three clones.

## Audit: why the old segment was wrong
- Old pair: Waist Lock Grab & Lockup (2k22), motion 100, file clips
  00100b200 = 7050DD59A970ECF0 (locker, behind) / 00100b201 =
  7050DE59A970EEA3 (front). Both fighters same facing (forward dot +0.98),
  pelvis sep 0.86 -> 0.20 m, locker wrists at the front fighter's waist.
  That is a rear waist lock, not a neutral collar-and-elbow tie-up.
- Registry clip_a/clip_d for this pair are swapped vs file side
  (clip_a=7050DE59 front, clip_d=7050DD59 locker); route assignment was
  geometrically right for a waist lock, wrong move for a lockup.
- Named collar motions in the move bank have no decoded clips held:
  Reach - Collar & Elbow (motion 5000, file-known, MotionArea_05000_05640,
  bakedfile01), Chain Wrestling CollarElbow Attack Shove and Dirty Breaker -
  Collar & Elbow - Eye Rake (sentinel 65535, unlinked). No invented name.

## Fix: exact paired source clips
- Motion 101 (CAM name TBD in file; grapple-system family next to motion
  100 waist lock), file clips 00101a002 = 9C4A4C3F766DCF90 (BANNON) /
  00101b002 = FBE280371FDB0ABF (VIPER), 98 frames @60, shared-space root
  tracks preserved, pair yaw -90 (face-to-face, BANNON left / VIPER right).
- Source FK: forward dot -0.94 at f0, pelvis sep 1.03 -> 0.71 m, wrist->
  collar (neck/shoulder) min 0.33 m, wrist->elbow min 0.25 m, both
  directions engaged. Registry: exact-per-frame-root-yaw, gate pass,
  wireable-now, contact_min 0.037, sep0 1.065.
- Full preview: faceoff idle -> tie-up entry/struggle -> reset -> punch ->
  reset -> chokeslam -> hold. Punch (50917a000/b000) and Chokeslam 6
  (50585a000/b000) clips/placement untouched.

## Other segments audited vs source
- idle FE499E6930958024 root-strip, phase-offset: clean, kept.
- resets: 0.35 s blend + lift, no teleport (gate jump bound held): kept.
- punch/throw/hold: exact a/b file sides, owner-approved: untouched.

## Gate (route_gate.py, 3 runs reproducible)
PASS x3, 471 frames, stretch [0.9816,1.0015], handcuff runs [0,0],
contact punch 0.1909 / grapple 0.2164 / throw 0.0414, pelvis sep min
0.5427, toeY -0.0352, screen-out 0, frames sha256
e853433ff0aa8e6be0db1ddf1dea07620dcc9464b6c6f78107f7af66e6419e2a.
See route-gate.json.

## Proof video defect (named)
proof.mp4 is the Godot write-movie render under heavy shared VM load:
AVI decodes 301/471 frames (idle + most of grapple entry dropped by the
movie maker, first decoded frame is grapple end, green bar on frame 1).
Gate telemetry is complete (471 frames x3). Re-render on a quiet machine
for a clean full-length cut; do not judge grapple entry timing from this
video alone. Tiles eye-checked: face-to-face tie-up, clean bodies, real
ring, HUD names/bars present.
