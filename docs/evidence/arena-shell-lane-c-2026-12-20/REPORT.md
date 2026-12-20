# Arena shell textures — Lane C, 2026-12-20

Owner yes Dec 20 00:54 CST (run Bannon code in all three clones).
Base main 1504690. Local commit only, no push (parent integrates).

## Verdict first

The 94 flat shell meshes (shell_ 64 / hdr_ 20 / curt_ 4 / wallL+R 6)
still have **no held texture mapping**, and this lane proved it again
from source instead of repeating the claim. No mapping was invented,
no procedural texture was substituted. What landed: a fail-loud shell
gate wired into the Godot proof runner, per-group flat telemetry gated
in route_gate.py, and the exact byte-range fetch manifest for the
source parts so the fetch is one extraction step when bakedfile01.cak
is in hand.

## Exact source set (proven, not guessed)

`assets/data/wwe2k26-arena-definitions.json` (197 arenas): the RAW 2024
set matching arena2k26's floor provenance (arenas 556/574/575/587/593/
619/628/645/724/726/734/900/901/959) is:

- Stadium slot 23: `Arena/Stadium/FleetCenter_New/FleetCenter_New.jsfb`
- Header slot 14: `Arena/Commonness/Header/00128_RAW_2024/Header.jsfb`
- Curtain: `Arena/Commonness/Curtain/Curtain_0004/Curtain_4.jsfb`
- Wall_L slot 31 / Wall_R slot 32: `Arena/Commonness/Wall_{L,R}/00128_RAW_2024/`

bf01 catalog (`top-rope/docs/decoded/2k-physics/2k26/catalogs/bf01.json.gz`,
41,298 entries) carries all of them with offsets/sizes/hashes:
stadium 75 entries (FleetCenter_New.mcd stored 7,905,980 B at offset
1,377,353,922; .mtls; 50+ Textures/*.dds), header 13 (Header.mcd
118,565 B), curtain 14 (curtain.mcd 300,500 B; LED_Curtain_01
color/emissive/nrm dds), wall_l 16, wall_r 14 — **132 entries total**,
now in `assets/models/2k26/arena/shell-source-fetch-manifest.json`
(name/offset/storedSize/expandedSize/hash per entry).

## Fetch attempts this lane (exact)

1. Disk: `find ~/workspace -maxdepth 6` for bakedfile*/stadium/header/
   curtain/arwall — no .cak, no .mcd/.mtls/.dds in visuals/deepaudit/
   playable clones; only 2K19 `ar_curtain*.png` textures.
2. Geometry proof: parsed arena2k26.glb (110 meshes) vs all 52 held
   reference arena GLBs (2K19 arenas + 2K26 arena parts incl.
   ca_curtain): NORMAL+TEXCOORD_0 byte-hash exact matches = only the
   known 15 floor/tron + 1 normal-only tron movie. **94 shell meshes
   match nothing held** — no proven cross-mapping exists to wire.
3. GitHub held repos (gh API): WWE-2k-repo (85 GB) `2k26-raw/extracted/
   2k26/` holds only bakedfile02.cak + bakedfile50.cak; INVENTORY.md
   states bakedfile01.cak (4.3 GB, 12.6% sparse) and bakedfile03.cak
   (1.7 GB, 10.6% sparse) were deliberately skipped as incomplete, in
   both WWE-2k-repo and Bannon archive (`muse/2k26-raw`). Code search
   owner mhvnsnt for FleetCenter_New.mcd / curtain.mcd /
   bakedfile01.cak / bakedfile03.cak: 0 hits. Bannon-game/Bannon-play
   trees: no arena textures dir (`assets/models/2k26/arena/textures/`
   absent), texmap maps only the 16 kit duplicates.
4. bf02/bf50 catalogs: 0 arena-source entries. bf03 catalog: 19 hits
   (FleetCenter_New.mcd/.mtls + jsfb set) but bakedfile03.cak itself
   is not held (above).
5. Web: search "WWE 2K26 bakedfile01.cak arena FleetCenter_New" and
   "CAK extract mcd mtls dds" — community arena packs are custom CAKs
   behind Patreon/Drive (CM GRIMY complete arenas pack, OhMadGod
   guide; Cakeview/Tribute/AuroraForge are the extract tools), no
   proven stock FleetCenter_New/Header/Curtain/Wall texture extract
   to pull. Name-only community textures would be invented mapping.

Held route that remains (ranked): (1) unpack the FitGirl bins already
in WWE-2k-repo `2k26-raw/downloads/2k26fg/` (fg-01/02/03, 115 GB in
99 MB pieces) — the installed game inside carries a complete
bakedfile01.cak; extract the 132 manifest entries, convert
mcd+mtls+dds via the ring-kit mcd2glb route or drop dds->png into
`assets/models/2k26/arena/textures/` + texmap entries (drop-in
contract, Dec 19 lane). (2) Oracle VM /data/2k sparse bf01 — check
whether offsets 1.35–1.39 GB are present bytes or holes before
trusting it. (3) Community arena-pack CAKs, verified against mesh
UVs before any mapping.

## What landed (this commit)

- `tools/godot-proof/arena_shell_gate.py` — census + texmap + manifest
  gate, exit 3 fail-loud (census drift, flat > 94, unknown mesh,
  missing texture file, manifest incomplete). Negative-tested:
  injected missing-texture entry -> exit 3 naming mesh+file; clean
  tree -> PASS flat 94/94.
- `tools/godot-proof/run_movie.sh` — runs the shell gate before any
  render/copy, exit 3 on fail.
- `tools/godot-proof/main.gd` — `meta.visuals.arena_flat_groups`
  {shell, hdr, curt, wall} counted per mesh in the scene.
- `tools/godot-proof/route_gate.py` — per-group baselines shell 64 /
  hdr 20 / curt 4 / wall 6, groups must sum to arena_flat.
- `assets/models/2k26/arena/shell-source-fetch-manifest.json` — 132
  exact bf01 entries for the five source parts.
- Evidence: `arena-shell-gate.json`, `route-gate.json`, this report.
  Proof video `~/workspace/bannon/bannon-integrate-c-proof.mp4`
  (parent copies into repo; not committed from sparse clone).

## Gates / proof

- Shell gate: PASS — 110 meshes, census shell 64/hdr 20/curt 4/
  wallL 3/wallR 3/floor 14/tron 2, GLB 1 material `2k26_default`,
  0 images, mapped 0, hidden 16, flat 94 (groups above).
- Route gate (headless telemetry, 471 frames): PASS, sha
  cfd9a939de3eb7c9 (same as Dec 20 visuals — grapple/punch/chokeslam
  segments untouched), arena_flat_groups {shell 64, hdr 20, curt 4,
  wall 6} sum 94, crowd 64, referee in-frame 0.9469.
- Movie: `bannon-integrate-c-proof.mp4` 960x540, 471 frames, 30 fps,
  15.7 s, sha256 5e20c43c23a99179496bc263c3bc0cfc4696a77f42a296db6d3d136d21db205d;
  movie telemetry route gate PASS (referee in-frame 1.0, crowd
  in-frame median 50). Tile eye-checked: faceoff / collar-elbow /
  punch / chokeslam grip / down / hold, bodies large and clean,
  referee striped in frame, HUD names/bars stay, flat dark/blue
  shell visible behind crowd (defect 1).

## Defects named (eye-check)

1. Arena shell still flat category dressing on 94 meshes — the
   defect this lane was ordered to fix; source genuinely not held
   (attempts above), gate now makes any regression/noise fail loud
   and the fetch is a manifest, not a hunt.
2. Everything else unchanged from Dec 20 visuals report (crowd tint
   uniform, announcer table near-black, referee corner idle).
