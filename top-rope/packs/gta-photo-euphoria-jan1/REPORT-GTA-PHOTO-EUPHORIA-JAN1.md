# GTA photo/Euphoria/FiveM donors wired into WWE 2K26 Top Rope — Jan 1 2027 — Muse Fringe

## Correction applied
These GTA additions are for wrestling Top Rope quality: photo-mode camera,
Euphoria falls/reactions, FiveM systems wired into Top Rope. Not standalone GTA.

## Pulled pre-done (verbatim, licences kept)
- FiveM DH-Freecam (rpworksmods/DH-Freecam, GPL-3.0, 20 KB repo, pushed
  2024-09-12): `upstream/DH-Freecam-FiveM/{config,client,fxmanifest}.lua`.
  Exact: CameraRange 100.0 m, /freecam, DEFAULT_SCRIPTED_CAMERA, spawn +1.0 m Z,
  roll 1.0 deg/frame arrow keys, FOV scroll/PageUp-Down, DisplayHud(false)+NUI
  hide, filters DeathFailMPDark/MP_Bull_tost/DrugsMichaelAliensFight/
  HeistCelebPass/FocusOut, timecycle yell_tunnel_nodirect.
- GTA V Euphoria Behaviours Parser (alexguirre, MIT): EuphoriaParser.cs +
  NMBehaviour.cs. Parses behaviours.xml (common.rpf/data/naturalmotion, OpenIV
  extract from owner's GTA V) into typed classes: param name/type/initial/min/
  max/description, types float/int/bool/vector3.
- Euphoria registry extracted this run from ScriptHookVDotNet
  EuphoriaHelpers.cs (805,141 B fetched): **83 NaturalMotion behaviours,
  1,077 unique parameter names** in `wire/euphoria_behaviours_registry.json`
  (configureBalance 64p, staggerFall 42p, smartFall 56p, highFall 37p,
  catchFall 9p, braceForImpact 47p, bodyWrithe 28p, yanked 40p, grab 40p,
  stayUpright 28p, teeter 10p, armsWindmill 29p, setFallingReaction 21p...).

## Wire packs (Top Rope)
- `wire/top_rope_photo_camera.json`: broadcast (2K26 SpectatorActionCamera
  held laneC) / photo_free (DH-Freecam values) / photo_orbit (RDR2 DOF:
  lens/f-stop/focus, 38 native filters schema) / replay_spline. Touch-first
  glass camera stick, hide-UI eye button, clean capture no burned labels,
  metadata sidecar. GTA V cameras.ymt metadata type names labelled schema-only.
- `wire/top_rope_euphoria_falls.json`: wrestling context -> behaviour map
  (stagger, top-rope/ladder/cage fall, bump brace/roll, mat selling/writhe,
  yank/whip, damage stiffness, flinch) on top of 2K26 paired clips + Havok
  ragdoll, release-point only, zero penetration gate.

## Euphoria tuning labelled (not redistributed)
E.R.O. 1.9.4: behaviours.xml -> update.rpf/common/data/naturalmotion,
physicstasks.ymt -> update.rpf/x64/data/tune; stiffness absolute minimum;
1.8 moved params to behaviours.xml; 1.9.2 friction via physicstask param.
Rockstar-derived data files are NOT in this pack; extract from owner's GTA V
with OpenIV, parse with upstream parser, then values are source-exact.

## GTA VI labelled source-exact held vs zero
- HELD (prior, Dec 26 inventory): saves/layout/catalogue/schema only,
  leonida.npz/lines.json in public So Real v49 bundle.
- ZERO: readable GTA6 meshes, RAGE/Euphoria solver values, photo-mode camera
  params, behaviours/physicstasks values. No GTA6 values are claimed here.
- Mod projects (search-verified Jan 1, not pulled whole): leonidaforge/
  leonida-forge (GPL-3.0, 365,959 KB, pushed 2026-12-20, format/script-decompiler
  toolkit, docs/formats + animation/skinning notes); Leonida recomp lineage
  largely DMCA'd Nov 24-Dec 22 2026 per tracker reports, survivors research-only
  requiring own readable Xbox copy; ReSo72/leonida-map (PS5 map/menu).
  None gives Top Rope usable photo/Euphoria values today; GTA V/RDR2/FiveM
  donors above are the quality upgrade path.
- Other decomps upgrading quality: scrDbg (RAGE script decompiler GTA IV/V/
  RDR2), GTA V decompiled scripts camera names (DEFAULT_SCRIPTED_FLY_CAMERA,
  DEFAULT_SPLINE_CAMERA), FOVModpackBuilder cameras.ymt registry. Schema/
  tooling only, labelled.

## Landing
Add-only to mhvnsnt/Bannon-game main under
`top-rope/packs/gta-photo-euphoria-jan1/`, zero deletions, anti-clobber head
re-check. Attach-ready zip: workspace/top-rope-hardsearch-jan1/gta-photo-euphoria.zip
Sign: Muse Fringe
