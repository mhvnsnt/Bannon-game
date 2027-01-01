# 03 — Camera module spec + code

Code: `camera_module.js` (pure math, no renderer dependency; Savi wires eye/look/fov).
Held before this lane: camera module in src = 0. Held material used: measured 2K26 arena
dimensions + Bannon updateCamera values via `crossgame-packs/breakbones-dec26/02-arena-camera/camera_system.js`,
each parameter labeled [measured]/[bannon]/[guide]/[tuned] in code.

## Shots
- **Broadcast hard cam** (`hardCam`): +Z side looking -Z, titantron behind ring; frames ALL
  fighters (2-8) via bounding sphere + exact fit distance (portrait aspect auto-widens);
  FOV 50, punch-in -9 on big moments; separation distance clamp 6.0-10.5 [bannon].
- **Ringside cut cam** (`ringsideCam`): nearest side, outside apron+clearance, low angle;
  director holds cuts >= 1.6s [tuned] unless zone changes.
- **Third-person free camera** (`thirdPersonCam`) [guide]: Right Stick orbits in gameplay +
  entrances; while ON, pin/lift/reposition need RT+RS flick (`rsActionNeedsModifier`).
- **Cage** (`cageFade`): all four walls stay standing; only fence nearest camera eases to
  0.72 fade, camera may move inside. Never remove cage for visibility.
- **Director/spectate** (`directorShot`): zone picks hard/ringside/third-person. Exact 2K26
  spectate button table is image-only in held guide = UNKNOWN; shot logic is [tuned].

## Unknowns exact
- 2K26 camera numeric values (FOV/heights/distances from game files): NOT held/decoded.
  [bannon] values are held Bannon-game values, [tuned] are director choices to tune to owner eye.
- Keyboard/mouse third-person camera keys: not held.
- Entrance camera cuts exact list: not held.

— Muse Fringe
