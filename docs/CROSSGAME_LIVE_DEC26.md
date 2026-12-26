# Cross-game LIVE integration — Dec 26 2026
Sign: Muse Fringe. Owner: get all cross-game used 100%, repo side Bannon.
Deepens catalog registry f61dc342 (BANNON_CROSSGAME_ALL, 1,188 entries) into
per-file gameplay integration: src/modules/BANNON_CROSSGAME_LIVE.js, loaded by
index.html right after the catalog module. Additive only, nothing removed.

## Live wiring
- Sound 343/343: 342 audio in 10 match cue pools (strike 68, grapple 67,
  throw 64, impact 54, crowd 31, pin 24, weapon 17, menu 11, bell 5,
  entrance 1), round-robin rotation reaches every file; auto-hooked to
  applyDamage, crowdReaction, startFight, strike/grapple/pin keys, menu clicks.
  1 sound JSON loaded as data.
- Props 293/341 play+data: 177 spawnable models (direct GLB + zip-contained
  via vendored fflate, glTF buffers/images inlined from pack), 135 textures
  applied to spawned props/arena, rack rows ringside + registerProp seam.
- Creation 104/104: 88 wearable GLB (attached to head/neck bone), 10 cnpc/cnct
  creation data, 6 JSON.
- Modes 21/22: mode JSON starts playable mode state (best-of-three/tower
  target), BANNON_MODES module; 1 txt codex.
- Systems 234/299 play+data: 70 anim26/system bundles indexed into live move
  pool, JSON/CSV parsed live, JS modules loaded; 57 md + manifests codex.
- Physics 70/79: guides/data applied to BANNON_CROSSGAME_PHYSICS knobs,
  physics GLB spawnable, BVH mocap data, modules loaded.
- In-game CROSS-GAME panel: every one of 1,188 entries listed by category /
  search with its live action button. Codex entries readable in-game.

## Counts (gate tools/crossgame/crossgame_live_gate.cjs)
- play tier 742, data tier 323 = 1,065/1,188 live gameplay/data (89.6%)
- codex 94 (md/txt/SHA256SUMS, readable in-game), companion 5 (bin/dds bound
  to their glTF models), raw 13, tool 11.
- Exact remaining, honest: 13 WWE-native .mcd/.mdl raw models have no browser
  decoder (converted GLB equivalents already spawnable in rack); 11 py/sh/cjs
  build tools have no browser runtime (repo-side gates, not gameplay files).
  Catalog/codex/companion are used in-game but are not per-file gameplay.
