# Lane BA — SHOW GAMEPLAY in-engine

Owner law: IN GAME IN ENGINE only, full arena/crowd/referee, previewer in game,
models clean, actual animation/skeleton. Blender/CPU hand-tooled rejected — discarded.

## Fixed (was broken in engine)
- Previewer module was spliced at end of 10MB playable; parser never reached it
  during load (`BANNON_MOVESET_PREVIEW` undefined, entries 0). Moved early,
  right after GLTFLoader, mounts when body exists (no DOMContentLoaded wait).
- Measured clip quat order was wrong (`[w,x,y,z]` fed to three xyzw).
  Fixed k26-direct absolute: `[x,-y,-z,w]` + J_Hips translation track.
- Data/GLB paths were relative and 404'd standalone; CDN fallback to repo main.
- Preview stage was bare ring. Now full arena: apron, barricades, ramp, tron,
  rainbow crowd tiers (kept exactly), actual 2K26 referee model in corner.

## Proof (in-engine capture, Playwright + swiftshader, potato tier)
- `?moveset=1`: api entries **8,466**, refereeLoaded **true**, 0 pageerrors.
- Apron Chokeslam **MEASURED decoded clip · 72 tracks · 426 frames** playing
  on Bannon/Viper 3D rigs, crowd/arena/referee visible, models clean.
- Match menu in-engine (PLAY/QUICK FIGHT/CREATION/UNIVERSE), controls HUD.
- Video: `in-engine-gameplay.mp4`, proof: `proof.png`.

## Honest owed
- Swiftshader capture is slow (1-13 FPS potato); device playtest owed.
- Ring-parts banner in capture: real ring GLB parts did not load in headless
  asset route (404s named in log) — previewer ring/arena renders, match ring
  asset load owed verification on device/full asset route.
- Receiver sync track in previewer measured playback owed (attacker tracks +
  envelope receiver); old-145 clips extraction owed.
- Quick-fight in-match animation capture owed if click-through stalls headless.

Gate: `tools/gameplay/gameplay_proof_gate.cjs` 11/11.
— Muse Cape (lane BA)
