# Xbox owned five — fetch/extraction routes wired (2026-12-20)

Xbox inventory (owner account, reported 2026-12-20): **EA Sports UFC 6
Ultimate Edition, Grand Theft Auto VI Ultimate Edition, WWE 2K26 Monday
Night War Edition, WWE 2K25, WWE 2K24.** All five wired below with held
state, extraction route, pulled modding-tool pins, and exact gap. No title,
file, or result invented; unknown stays unknown.

## 1. EA Sports UFC 6 — Ultimate Edition (Xbox)
- Held: no UFC retail files verified in repos yet. Frostbite engine;
  Real-Time Contact ragdoll/contact windows (EA feature page).
- Community route found: ResHax id-daemon "UFC 6 [PS5] dump/model tools" —
  `toc_ufc6.exe` dump tool (.toc -> assets), `Fb_ufc6_mesh.exe` model tool
  (.MeshSet + `skeleton_fighter_male.ebx` universal fighter skeleton),
  `Batch_Itexture_Converter_UFC6.exe` texture tool with PS5 unswizzler.
  Source: https://reshax.com/profile/8-id-daemon/content/?type=downloads_file
- Pulled pins: NicknineTheEagle/Frostbite-Scripts @
  a07ee6d38ecc62598dfc9fdf990be067d9f21929 (28 files, cloned+verified);
  FMTDev/FMT.Releases @ c88320fd49887c0dd70481321be596ce4a79bbb9
  (3 files, cloned+verified; FMT supported-games table does not list UFC —
  unverified for UFC until tested). CadeEvs/FrostyToolsuite @
  4390a9befccd8a64cd76ca985472478e38a6b80c (GPL-3.0, pin only).
- Gap: Xbox install is not a readable dump on this machine; extraction
  needs a PS5/Xbox dump of the owned copy fed to toc_ufc6/Fb_ufc6_mesh, or
  FMT/Frosty tested against an owned install. Target pulls in order:
  skeleton_fighter_male, fighter MeshSets, striking/grappling animation
  EBX, octagon/arena, textures. Bannon use: striking/contact/ragdoll
  reference, source-exact first, clean-model gate.

## 2. Grand Theft Auto VI — Ultimate Edition (Xbox Series X)
- Held: saves/layout/catalogue/schema only (Save Garage slot SARC0014,
  chimera-save-garage). 0 RAGE code/meshes/animation clips held; never
  claim otherwise.
- Community route: RPF9 archive explorers. Pulled pin:
  Ahmet-Dedeler/awesome-gta6-reverse-engineering @
  cd6ec6023d4505ad923438302b6d52fe2eb73a42 (14 files, cloned+verified) —
  index of RPF9 explorers, TTPF texture, ADAT/AWC audio decoders.
  Two-Play/openRAGE @ e4515d12bfd9815753b7a20563c633d898069c5c (pin only,
  139 MB repo): GTA VI RPF9 browse/extract, map 3D, models/textures/
  animations preview, keys from own copy at runtime, no keys bundled.
  Also indexed: PercyStar/Percy6Stars, SixNG (glTF export), OpenRPF9.
- Gap: needs readable own-copy RPF9 archives + executable for TOC; Xbox
  install on console is not readable here. Save/layout route continues
  meanwhile. Target pulls: Leonida map/placements, ped models/clothes,
  clip dictionaries, timecycle/lighting.

## 3. WWE 2K26 — Monday Night War Edition (Xbox)
- Edition content (2K): Monday Night War Pack (Shawn Michaels DX, Macho
  Man Randy Savage '98, Rowdy Roddy Piper '98, WCW Thunder '98 arena,
  DDP Bang emote), Attitude Era + King of Kings packs, Joe Hendry Pack,
  Ringside Pass Premium Seasons 1-6, WrestleMania 42 Pack, VC boosts.
- Held: material in mhvnsnt/Bannon (archive), Bannon-game (working,
  6,758 paths matching 2k26), WWE-2k-repo, wwe-wrestler-models. Bound
  7,098/14,999 records, 4,426/8,168 motions.
- Route: CakeTools/CakeHook/CakeView 26 + Tribute 26 (PWMods, Patreon
  installers), Pro Wrestling Mods free mods, .cak/.pac in mods folder.
  Pulled pin: detourneme/WWE2k26-Backporter @
  c1425e8a0f5c67b74142ad460e7897e78c23f2d0 (16 files, cloned+verified).
- Gap: bf01 motion banks (bakedfile01.cak + Oodle + Aurora + key not
  held); Monday Night War pack assets (WCW Thunder '98 arena, '98
  attires) not verified held — fetch queue head.

## 4. WWE 2K25 (Xbox)
- Held in Bannon-game: assets/models/2k25/big_top_tanner/
  big_top_tanner_default.glb (+ nexus_prime_nanao_2k25.glb under 2k26).
- Route: CakeHook/CakeView + mods folder .cak files (PWMods), Tribute
  series installer, Pro Wrestling Mods free mods. Backporter pin above
  rebinds 2K26 character mods onto real 2K25 skeleton (baseModel.mcd,
  hair-bone graft, materials) — reverse direction documents the 2K25
  skeleton/material format for pulling 2K25 models into Bannon.
- Gap: no 2K25 pac/cak bank held; roster/arena/animation pulls queued
  behind 2K26 bf01. Monday Night War bundle also included WWE 2K25
  digital per retail listing.

## 5. WWE 2K24 (Xbox)
- Held in Bannon-game: assets/models/2k24/sky_bridge/
  sky_bridge_default.glb.
- Route: TRIBUTE free tool for WWE 2K24 (automates modded character
  install, new slots, mapping/renders/profile; alpha v1.010, Smacktalks/
  PWMods), CakeTools 24, Pro Wrestling Mods file-type wiki (PAC/EPK8/
  SHDC/DDS/PCK formats).
- Gap: no 2K24 pac/cak bank held; pulls queued after 2K25.

## Pulled this session (verified clones, pins in manifest)
Backporter, Frostbite-Scripts, FMT.Releases, awesome-gta6 index cloned
shallow and HEAD-verified against pins. Re-pull any time:
`tools/xbox5/fetch_tools.sh` (clones/checks out exact pins, verifies
rev-parse, fails loud on mismatch). No game files, keys, or passwords in
repo; tool source not vendored where license is none/NOASSERTION.

## Fetch queue in order
1. 2K26 bf01 motion banks + Monday Night War pack assets.
2. UFC 6 dump route: toc_ufc6/Fb_ufc6_mesh against owned-copy dump;
   skeleton_fighter_male first.
3. GTA VI RPF9 via OpenRAGE once readable own-copy archives exist;
   save/layout route meanwhile.
4. 2K25 then 2K24 pac/cak roster/arena/animation banks via Cake/Tribute.

## Laws
Source-exact first, physics on top; models clean every frame, gate FAIL
never progress; rainbow crowd kept; file-given names only; land main same
session verified read-back; big raw packs own storage repos.
Machine-readable: docs/xbox5-owned-manifest-2026-12-20.json.
Prior: docs/XBOX_STEAM_MODDING_REGISTRY_2026-12-20.md,
docs/PHYSICAL_OWNED_FETCH_ROUTES_2026-12-20.md.
