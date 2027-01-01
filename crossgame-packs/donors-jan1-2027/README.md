# Top Rope cross-game donors — Jan 1 2027 (Lane 2/5)
Sign: Muse Fringe. Owner Jan 1 2027: "You need to get all that shit done bro and working 100%" (Top Rope audit Bannon-game main d1e49dd40b).
Laws: pre-done first, no scratch-first, all WWE 2K26 base, owner controls/physics/extras on top, donors under base, reskin under owner universe, zero deletions.

## What this pack is
Attach-ready donor registry + pinned pull script. Verbatim third-party code is NOT copied into this public repo (execution-risk/licence gate, Dec 26 Jolt precedent): every tool is pinned by repo + HEAD SHA + release and pulled by `fetch_donors.py` (download + HEAD verify only, never builds/runs donor code). Retail game data is named ZERO with its own-copy route; nothing zero is claimed held. Machine-readable detail: `registry.json`.

## Tools verified + pinned Jan 1 2027 (GitHub API, live)
| Repo | Licence | Pinned HEAD | Latest release | Repo size |
|---|---|---|---|---|
| kagenocookie/REE-Content-Editor | MIT | master@9e2e0bb3a3 | v0.8.2 | 33014 KB |
| gildor2/UEViewer | MIT | master@a0bfb468d4 | ue4.27 | 143077 KB |
| ermaccer/mkoasm | None | master@0d9425b16b | - | 1387 KB |
| Kiloutre/TekkenMovesetExtractor | GPL-3.0 | master@ddd676a502 | archiving | 4262 KB |
| FrostyToolsuite/FrostyToolsuite | GPL-3.0 | master@ee2a587af3 | - | 13395 KB |
| lightyuwu/human-toolkit | LGPL-2.1 | main@dafcfcbbe2 | - | 24 KB |
| lightyuwu/HumanoidAPI | LGPL-2.1 | main@53db50a2ce | - | 26 KB |
| 4sval/FModel | GPL-3.0 | dev@323ca4ed01 | nov-2026 | 36893 KB |
| FabianFG/CUE4Parse | Apache-2.0 | master@ac8482f23c | 1.2.2.202701 | 25064 KB |
| icsharpcode/ILSpy | MIT | master@450002b1bf | v11.3 | 61745 KB |
| AssetRipper/AssetRipper | GPL-3.0 | master@08f61fe79e | 2.1.0 | 451946 KB |
| nothanley/AEW-FF-Mod-Bypass | None | master@53a8ae5320 | v1.2 | 345 KB |
| detourneme/aew-ff-caw-save-manager | NOASSERTION | main@ad2c1ee0fc | v1.0.0 | 269 KB |
| deadman36g/fire-pro-wrestling-world-manager | MIT | main@47952728a1 | - | 272484 KB |

New this session vs Dec 26 zeros: REE Content Editor (SF6 motlist/chain/fsm editor, MIT, v0.8.2, pushed Dec 31), UEViewer/UModel (MIT), TekkenMovesetExtractor, FrostyToolsuite (UFC/Frostbite), ILSpy v11.3 + AssetRipper 2.1.0 (Fire Pro/Wrestling Empire/GB/HFF Unity route), HFF human-toolkit/HumanoidAPI, AEW mod-bypass + CAW save manager, Fire Pro manager. FModel/CUE4Parse re-pinned at current HEAD (CUE4Parse pushed Dec 31).

## Already held in owner repos (not in Bannon-game attach form)
mhvnsnt/game-reverse-engineering (private), subtree counts verified via API Jan 1 2027:
| Subset | Files | Bytes | Tree |
|---|---:|---:|---|
| decomp-recomp/urban-reign-recomp | 862 | 23811642 | a168e8b6f6 |
| decomp-recomp/tkmovesets | 479 | 17424464 | 0386839cad |
| decomp-recomp/mkoasm | 42 | 10702085 | b1f2aa18dd |
| decomp-recomp/defjam-modding-tools | 528 | 4966044 | fa4e8369c5 |
| decomp-recomp/def-jam-vendetta-recomp | 782 | 90764304 | c33b55568c |
| decomp-recomp/defjam-ffny-recomp | 1678 | 56547229 | b5ac7d7592 |
| decomp-recomp/fmodel | 360 | 4542096 | 6d9e7eb564 |
| decomp-recomp/cue4parse | 2457 | 51945516 | ab8d4b3d2e |
| decomp-recomp/gtav-recomp | 249 | 5130587 | 94cc9551a8 |
| decomp-recomp/gta-reversed | 2382 | 17022538 | 55db155857 |
So tkdata/tkmovesets, mkoasm, Urban Reign recomp, Def Jam FFNY/Vendetta recomp + modding tools, FModel, CUE4Parse are HELD — the gap was attach form, closed by the sparse pull in fetch_donors.py. No scratch decomp needed or done.

## Per-title state: held / zero / route
| Title | In Bannon-game now | Zero (exact) | Route |
|---|---|---|---|
| AEW Fight Forever | 0 game material (2 inventory packs only) | Custom UProject, blueprint/data, meshes, clips: 0 held. No public Custom UProject found in GitHub search Jan 1 2027. | Owner owns AEW Fight Forever: own-copy Unreal PAK extraction with pinned FModel/CUE4Parse, generate Custom UProject from extracted blueprint classes (UE4SS-class dump), reskin under Top Rope. Needs PC copy files; Xbox copy cannot be extracted. |
| Street Fighter 6 | 1 pack (461790 B): frame data + anim-name lists; decoded meshes/clips 0 | motlist/chain/fsm decoded data: 0 held. REE Content Editor is the pre-done editor (motlist/fsm/chain editing for RE Engine). | Own PC copy RE Engine PAK extraction (RETool-class unpack) then REE Content Editor v0.8.2 pinned 9e2e0bb3 for motlist/chain/fsm. Ownership of SF6 PC copy not in record: verify before extraction lane. |
| Tekken 8 | 2 packs (1345593 B): frame data/clip-maps/registries; meshes/clips/audio 0 | Meshes/clips: 0 held (Dec 26 zero stands). tkdata loader IS held in owner repo, not yet attach-packed into Bannon-game. | Own PC copy PAK extraction with CUE4Parse/FModel/UModel; movesets via held tkmovesets. Owner owns Tekken 8 + S1/S2 DLC (Xbox record); PC copy needed for meshes. |
| Mortal Kombat 1 | 1 pack (8663 B with MK11 pack): assets 0 | Meshes/clips/systems: 0 held. mkoasm tool held in owner repo. | Own PC copy extraction: CUE4Parse (MK1 support) for assets, mkoasm for .MKO script data. MK1 ownership not in record. |
| GTA V Euphoria | behaviours/physicstasks: 0 files; Euphoria module + inject tool held (src/modules/BANNON_EUPHORIA.js) | behaviours.xml / physicstasks.ymt balance-stagger-fall params: 0 held. Retail config, no free legitimate standalone pull; not copied from third-party dumps. | Owner owns GTA V: extract behaviours.xml/physicstasks.ymt from own PC copy (OpenIV/CodeWalker-class RPF route), parse params into BANNON_EUPHORIA. Xbox copy cannot be extracted; PC/Game Pass PC files needed. |
| Def Jam / Urban Reign | Def Jam waza index + converted parts catalogs; Urban Reign named-moves json; recomp code 0 in Bannon-game | In Bannon-game attach form: 0. In owner repos: recomp/teardown HELD (counts above). Full FFNY anims/audio decoded: still gap. | Attach via fetch_donors.py sparse pull of held owner-repo subsets (no re-download, no scratch decomp). Anim/audio gap: own PS2 disc dump + held AKI/defjam tools. |
| Fire Pro Wrestling World | Themes/audio + 77 non-audio files (images/registry); grapple/AI code 0 | PWGR grapple/AI code: 0 held. No public PWGR code repo found Jan 1 2027; Carlzilla ModPack is closed distribution, not pulled. | Own Steam copy: AssetRipper 2.1.0 + ILSpy v11.3 (both pinned) on own Unity assemblies for grapple/AI logic; manager repo for ModPack settings handling. |
| Wrestling Empire + God Within | Wrestling Empire: 1448 paths (audio/props/env) + logic_pilot/main_census json; full systems code 0. God Within: 63 files held (owner mode) | Wrestling Empire mode/systems code: 0 held (no public MDickie source found). God Within mode code: partial, integration not built. | Own MDickie copy + ILSpy/AssetRipper on own files for systems code; God Within: build integration on held campaign data (owner material, no donor needed). |
| UFC | Docs only (UFC_LAYER/UFC inventory); assets/systems 0 | UFC meshes/clips/systems: 0 held. | Frostbite extraction via pinned FrostyToolsuite needs PC copy; owner owns UFC 6 on Xbox (no extraction). Systems layer from held UFC_LAYER design doc meanwhile. |
| Gang Beasts / Human Fall Flat / Toribash | GB: census only (4 files). HFF: catalogue only (3 files). Toribash: 119 paths incl 34 non-audio (props/models), joint params partial | GB/HFF extracted physics params (joint drives/grab/masses): 0 usable held. Toribash exact joint/motor params: partial only. | Own Unity copies + AssetRipper/ILSpy to read prefab physics values; HFF toolkit/API pinned for in-game param probing. Toribash: lua script route + held census. |
| Lyra / Street League (Dec 26 zeros) | Inventory packs only | Street League assets/systems: 0 (not owned). GASP: 0. | Lyra: attach from owner repo, UE-Only licence respected (no public copy). Street League: purchase decision is owner money word; GASP: free Fab route needs owner Epic account. |

## Ranked next
1. Run fetch_donors.py on the build machine; wire tkmovesets + Urban Reign/Def Jam recomp data under the 2K26 base (held material, biggest donor win, no new extraction).
2. SF6: verify PC ownership, then REE Content Editor motlist/chain/fsm pull from own copy.
3. AEW: PC-copy PAK extraction (FModel/CUE4Parse) -> Custom UProject generation; blueprint/data zero until then.
4. GTA V Euphoria params from own PC copy behaviours.xml/physicstasks.ymt into BANNON_EUPHORIA.
5. Unity lane (Fire Pro grapple/AI, Wrestling Empire systems, GB/HFF physics params) via AssetRipper+ILSpy on own copies.
6. Tekken 8/MK1/UFC meshes+clips: PC-copy extraction only; Xbox saves/copies cannot give meshes (named, not a fetch failure).

— Muse Fringe
