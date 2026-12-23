# Bannon full-match render attempts — 2026-12-23 (quiet lane)

Base origin/main fbae6d2 at lane start (PRs #31-34 merged since
e3b8733; match.gd unchanged by them). Clone
~/workspace/bannon-controls-dec21 (owner controls-clone yes
Dec 22), BANNON_ASSET_ROOT=bannon-integrate-final-dec20.
Disk 58-59% used, 62-64G free throughout.

## Attempts (all OOM-killed exit 137, shared VM, not code errors)

1. Full demo movie 960x540@30 seeded (ref bump seed 20261222):
   18m57s wall, user CPU 2m11s, avi 28M / 189 frames decoded,
   killed in entrance0. Load peaked 23.8, RAM avail ~1.2G.
2. Full demo route-check headless 60Hz telemetry: reached
   free t=38.82 (entrance0 0.0, entrance1 8.85, prematch 16.72,
   bell 19.93, punch/reversal 23.17, grapple 35.92), killed
   11m27s. No telemetry file (written only at demo end), so
   match/movement/orbit/collision/controls/sentinel/invasion
   gates could NOT be re-run this lane. Last full gates:
   15cb249 all PASS, movement-dec22 report (6290 frames).
3. Segment A demo-until=throw:1 960x540@30: 48 frames, killed
   entrance0.
4. Desk segment demo-from=marks_cody 960x540@30: 74 frames,
   killed prematch.
5. Pin segment demo-from=pin 640x360@30: 0 frames, killed
   scene load.

Root cause measured: Godot movie RSS ~1.49G, headless ~0.91G;
VM 8G shared with other lanes (Blender/Node/Godot processes
0.6-1.1G each), RAM available stayed 0.57-1.94G, load 1.8-32.
Swap add attempted, swapon not permitted in this VM. VM also
restarted once mid-lane (07:45 UTC).

## Eye-check (tiles beside this report, own eyes)

- full-tile.png (full demo frames 30/90/150/188): Bannon
  entrance walk aisle->ringside, rainbow crowd exact and
  animated poses, referee in ring, HUD names/HP bars on, left
  stick + right labeled cluster (DODGE/REV, LIGHT ATK, HEAVY
  ATK, FINISHER, STRIKE+, GRAB, RB/RUN/MOD, Rematch/Prematch)
  on, entrance nameplate on.
- desk-tile.png (marks_cody frames 10/40/73): both fighters
  large in ring faceoff, referee in ring, rainbow crowd, HUD/
  stick/buttons on. Marks/Cody/Bob desk figures are small at
  frame edge in these early frames; Cody attire swap, Bob at
  table, guest invasion and ref funny fall-kick NOT reached
  before OOM (74 frames = 2.5s of 15s segment) and are not
  claimed here. Existing marks-cody-proof.mp4 (Dec 23 04:21,
  960x540, 19.1s) remains the desk/invasion proof.

## Still owed (exact next step)

Finished full-match mp4 + fresh full telemetry gates. Route:
render in a genuinely quiet window (RAM avail >2.5G sustained,
load <4) or on the Oracle render machine (standing rule:
heavy renders off this VM; Oracle runner offline per PR #34),
segment-concatenated per match.gd presets if needed:
demo-until=throw:1, demo-from=throw1 (throw->rematch),
demo-from=marks_cody (desk/invasion), 960x540@30, then gates
match/movement/orbit/collision/controls/sentinel/invasion on
the full route-check telemetry. Punch/Chokeslam/collar-elbow
and rainbow crowd untouched this lane; zero deletions.
