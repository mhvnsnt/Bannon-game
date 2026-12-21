# Bannon — verified Xbox inventory, gaps and routes (2026-12-21)

Scope honoured: tool/metadata only. No copyrighted game assets fetched, no
pirated copies, nothing pushed. Checked against Bannon-game `main`
`17b449dcae85fad07c9476ce89c9e0b9e5becbbc` via `gh api` to avoid duplicates:
`docs/XBOX5_OWNED_ROUTES_2026-12-20.md`,
`docs/xbox5-owned-manifest-2026-12-20.json`, `tools/xbox5/fetch_tools.sh`,
plus `docs/XBOX_STEAM_MODDING_REGISTRY_2026-12-20.md`,
`docs/physical-owned-fetch-manifest-2026-12-20.json`,
`docs/evidence/next-2026-12-20/bf01-shell-route.json`,
`docs/evidence/archive-bound-laneA-2026-12-20/move-bank-bound.json`,
`assets/models/2k26/arena/shell-source-fetch-manifest.json`.
Tree at that commit: 20,009 paths, 6,758 matching `2k26`.

## Owned (owner, Xbox Series X, no PC)

| Title | Edition | Held in repos (honest) |
|---|---|---|
| WWE 2K26 | Monday Night War Edition | Large 2K26 material in Bannon / Bannon-game / WWE-2k-repo / wwe-wrestler-models; bound 7,098/14,999 records (47.3%), 4,426/8,168 motions (54.2%) — file-present bound, **not play proof** |
| Grand Theft Auto VI | Ultimate Edition | Saves/layout/catalogue/schema only (Save Garage slot SARC0014). **0 RAGE code, 0 meshes, 0 animation clips.** Never claim otherwise |
| EA Sports UFC 6 | Ultimate Edition | No UFC retail files verified in repos |
| WWE 2K25 | (per main 17b449d Xbox owned five) | `assets/models/2k25/big_top_tanner/big_top_tanner_default.glb` (+ a 2K25 GLB under 2k26) |
| WWE 2K24 | (per main 17b449d Xbox owned five) | `assets/models/2k24/sky_bridge/sky_bridge_default.glb` |

Central constraint for all five: **owning the Xbox copy is not a readable
install.** The console install is not extractable on this machine and the
owner has no PC/disc route, so every extraction route below needs either
(a) a readable own-copy install/dump supplied to the tool, or (b) material
already held in the repos. Tools can be fetched/pinned now; game files cannot
be conjured from the Xbox entitlement.

## 1. WWE 2K26 Monday Night War — Bannon's main gap

Still needed, in order:

1. **bf01 motion banks** — `bakedfile01.cak` + Oodle + Aurora helper +
   archive key are not held. This is the gate on the unbound remainder:
   7,901/14,999 records and 3,742/8,168 motions unbound (archive-bound lane A
   recompute; note the older `next-2026-12-20/move-bank-bound.json` shows
   5,354 bound on 34 anim26 indexes vs 7,098 on 55 — use 7,098, and keep the
   "file-present, not play proof" definition). Collar-and-elbow lockup and
   every other grapple pairing/facing/contact fix depends on source-exact
   paired clips from these banks.
2. **Arena shell textures** — bf01 shell route is proven on paper:
   132 entries (stadium 75, header 13, curtain 14, wall_l 16, wall_r 14;
   91 DDS, 5 MCD, 5 MTLS; 20,151,954 stored / 89,019,912 expanded bytes;
   catalog 41,298 entries) with exact byte ranges in
   `shell-source-fetch-manifest.json`. Blocked only on supplying
   `bakedfile01.cak` + Oodle + Aurora + key, then mcd2glb/texmap with
   mesh-name proof. Until then shell meshes stay flat/untextured.
3. **Monday Night War pack assets** — WCW Thunder '98 arena, Shawn Michaels
   DX, Macho Man '98, Roddy Piper '98 attires: not verified held. Also
   Attitude Era / King of Kings / Joe Hendry / WrestleMania 42 pack content
   unverified held.
4. Crowd/referee rigged 3D (not cutouts), entrance/prematch/referee/announce
   banks bound and gated — downstream of (1).

Route/tools: CakeTools/CakeHook/CakeView 26 + Tribute 26 (PWMods) are the
community installers, but they are **PC/Steam-only and Patreon-paywalled**
(Operation Sports 2K26 mod guide: mods require PC/Steam; Tribute/CakeView
require Patreon; no known free installer). They do not read an Xbox install.
Free metadata: https://www.patreon.com/cw/PWMods ,
https://www.operationsports.com/how-to-download-mods-in-wwe-2k26/ .
Already pinned, HEAD re-verified 2026-12-21, unchanged:
`detourneme/WWE2k26-Backporter` @ `c1425e8a0f5c67b74142ad460e7897e78c23f2d0`
(no license; release tag `latest`, 2026-10-22) —
https://github.com/detourneme/WWE2k26-Backporter . It rebinds 2K26 character
mods onto a real 2K25 skeleton; it is not an extractor for bf01.

Fetch now: nothing new — pin already in `tools/xbox5/fetch_tools.sh`.
Needs readable own-copy: bf01 banks, MNW pack, shell DDS/MCD.

## 2. GTA VI Ultimate — honest zero on meshes/clips

Held: saves/layout/catalogue/schema only. 0 meshes, 0 clips, 0 RAGE.
Bannon still needs (target list, none held): Leonida map/placements, ped
models/clothes, clip dictionaries (locomotion/idle), timecycle/lighting,
vehicle/prop models. All require readable own-copy RPF9 archives plus the
executable beside them (TOC keys are read from the owner's executable at
runtime; tools ship no keys and no game files).

Tools — already pinned in fetch_tools.sh, HEAD re-verified unchanged:
- `Two-Play/openRAGE` @ `e4515d12bfd9815753b7a20563c633d898069c5c`
  (NOASSERTION; latest release v0.9.0, 2026-12-16) —
  https://github.com/Two-Play/openRAGE , docs https://openrage.dev/gta-vi/
  (read-only RPF9 preview; without the supported executable it falls back to
  a recovery view, names ~1/3 of files on its own).
- `Ahmet-Dedeler/awesome-gta6-reverse-engineering` @
  `cd6ec6023d4505ad923438302b6d52fe2eb73a42` (NOASSERTION) — curated index,
  clean-room, expects own-copy files.

New verifiable pins found this pass, **not yet in fetch_tools.sh** (metadata
only, candidates to add — do not duplicate the two above):
- `holdmysocks/SixNG` @ `cee1b17a89024c4874d4928d74c968c008bb197d`,
  GPL-3.0, release v0.53.2 (2026-12-20) — https://github.com/holdmysocks/SixNG
  (Xbox Series RPF9 extractor: models to glTF, textures, map data).
- `rpatty-dev/PercyStar` @ `27e8eac9857a58a4e27cda4b103b4425a2976bf2`,
  NOASSERTION, release v1.8.0 — https://github.com/rpatty-dev/PercyStar
- `Ahmet-Dedeler/Percy6Stars` @ `50f334c4d0eb587448a0f08b59459d133f834bff`,
  NOASSERTION, no release — https://github.com/Ahmet-Dedeler/Percy6Stars

Fetch now: the three tool pins above (source only). Needs readable own-copy:
every actual GTA VI asset. Save/layout route continues meanwhile.

## 3. UFC 6 Ultimate — Frostbite route still unverified for Xbox

Held: nothing verified. Bannon needs, in order: `skeleton_fighter_male.ebx`
(universal fighter skeleton), fighter MeshSets, striking/grappling/clinch/
takedown animation EBX, octagon/arena, textures — as striking/contact/
ragdoll reference, source-exact first, clean-model gate. None held.

Exact route found (already in XBOX5 doc, re-verified this pass):
ResHax id-daemon "UFC 6 [PS5] dump/model tools" v1.0.0, published
2026-10-18 — https://reshax.com/files/file/2804-ufc-6-ps5-dumpmodel-tools/
(`toc_ufc6.exe` .toc dump, `Fb_ufc6_mesh.exe` .MeshSet + skeleton,
`Batch_Itexture_Converter_UFC6.exe` with PS5 unswizzler). **It is a PS5-dump
tool**: it needs a dump of the game fed to it; it does not read the owner's
Xbox install, and Xbox-format compatibility is unverified.

Generic Frostbite tools — already pinned, HEAD re-verified unchanged:
- `NicknineTheEagle/Frostbite-Scripts` @
  `a07ee6d38ecc62598dfc9fdf990be067d9f21929` (NOASSERTION, no releases)
- `FMTDev/FMT.Releases` @ `c88320fd49887c0dd70481321be596ce4a79bbb9`
  (no license; release FMT-26.10.9654.14105). Its supported-games table
  (checked this pass) lists Battlefield/FC/FIFA/Madden/NHL/NFS etc. —
  **no UFC title, no UFC profile**. FMT for UFC 6 is unverified until tested
  against an owned readable install; do not present it as a working route.
- `CadeEvs/FrostyToolsuite` @ `4390a9befccd8a64cd76ca985472478e38a6b80c`
  (GPL-3.0; latest release v1.0.6.3, 2023-09-29 — old).

Fetch now: nothing new (all pinned). Needs readable own-copy dump/install:
everything UFC. First test when a dump exists: skeleton_fighter_male, then
one fighter MeshSet + texture unswizzle, gate before any batch.

## 4. WWE 2K25 / 2K24

Held: one GLB each (above). No pac/cak bank held for either. Bannon needs
from them only as backfill: roster/arena/animation banks not in 2K26,
2K25 skeleton/material format reference (documented in reverse by the
Backporter pin). Route: CakeHook/CakeView + Tribute (2K24 TRIBUTE free tool
per XBOX5 doc) — same PC-only/paywall constraint as 2K26; Xbox copies are
not readable installs. Queue behind 2K26 bf01, then 2K25, then 2K24.
Fetch now: nothing. Needs readable own-copy: all banks.

## Fetch-now vs needs-readable-own-copy (summary)

Fetchable now (free tool source/metadata only, no game files):
- Already pinned and re-verified at exact HEAD, no duplicates to add:
  Backporter, Frostbite-Scripts, FMT.Releases, awesome-gta6 index,
  openRAGE, FrostyToolsuite (all six in `tools/xbox5/fetch_tools.sh`).
- New pins worth adding to that script: SixNG, PercyStar, Percy6Stars
  (SHAs above). Not fetched in this pass — metadata only, per task.

Needs a readable own-copy install/dump (cannot be fetched from Xbox
entitlement, owner has no PC):
- 2K26: `bakedfile01.cak` + Oodle + Aurora + key (motions + shell textures),
  Monday Night War pack assets.
- GTA VI: RPF9 archives + executable (all meshes/clips/map/lighting).
- UFC 6: PS5/Xbox dump for toc_ufc6/Fb_ufc6_mesh, or an install FMT can be
  tested against (UFC profile does not exist yet).
- 2K25/2K24: pac/cak banks.

## Ranked next steps

1. Add SixNG/PercyStar/Percy6Stars pins to `tools/xbox5/fetch_tools.sh`
   (one batched commit) so the GTA route is complete before any RPF9 exists.
2. 2K26 bf01 remains the single highest-value gap: it unblocks 7,901 records
   / 3,742 motions, collar-elbow pairing, and shell textures in one supply.
3. Keep GTA VI and UFC 6 labelled exactly as held (0 meshes/clips; route
   unverified) in every report until a readable own-copy dump is in hand;
   first UFC test = skeleton + one MeshSet, first GTA test = one RPF9 TOC
   read with executable present.
4. 2K25/2K24 stay queued behind bf01; no spend on Cake/Tribute Patreon
   without the owner's money word, and they still would not read Xbox copies.
