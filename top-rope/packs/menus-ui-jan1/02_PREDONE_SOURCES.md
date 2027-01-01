# 02 — Pre-done sources (pinned Jan 1 2027, HEAD verified via GitHub)

No bulk clones (disk 64%). `fetch_predone.py` re-verifies these HEADs and
pulls small docs only. Retail data is never included by any of these —
every one is own-copy tooling, which matches the owner owning the games.

## WWE 2K26 (base layout + extraction)
| Source | Pin (HEAD) | What it gives menus/UI |
|---|---|---|
| R4veZer0/Gorilla (Gorilla Studio v1.23.0) | `3c201b3338f2b991f6b9d09119c0f14035cc911f` | `.jsfb` patching via `jsfbLib`, deep `.cak` FDIR inspection, stock path index 321,236 paths / 15 CAKs, renders/logos DDS handling, MAIN MENU 3D wrestlers-on-home-screen precedent |
| Carldvaz/TheLab | `bfbcfa3424cafa66330e1847a08fe33e6aff2368` | 2K26 texture route (DDS Batch, RenderLab), arena tools, CakeView hub |
| Aurora Forge (auroraforge.live, free 2-Series) | site, no repo pin | CAK Archive Explorer/Foundry extract+build, Universal JSFB Editor, DDS/PNG converter, GFX/render tools |
| pozzum/WrestleMINUS | `905b2ca9442be42cc1df4da1ef9d121f5d022c8b` | Yukes container/texture processing (2K19-20 era lineage, PAC/SHDC/OODLE) |
| Pro Wrestling Mods wiki | mail.prowrestlingmods.io | CakeTools (2K22-23 baked files), CCT renders/titantrons, ARC tool index |

2K26 home structure (public first-look, Feb 2026): HOME section, big hero
portrait upper area, tile grid — PLAY, MyRISE, SHOWCASE, THE ISLAND,
MyFACTION, UNIVERSE, MyGM (+ Ringside Pass); ONLINE section — LOBBIES,
LEADERBOARDS, LOCKER CODES, ONLINE OPTIONS, COMMUNITY CREATIONS, CONTROLS.
Highlighted tile lights up with accent graphics; logo bottom corner.
That structure is the base; §03 reskins it, it does not copy its art.

## Def Jam: Fight for NY (flair, front-end substance)
| Source | Pin | Gives |
|---|---|---|
| vyanhursky/DefJamFFNY-recomp | `6b91e6df71599353e7f0af774f1fbf61e83ef415` | Full front end working (user IDs, options, Battle/Story menus), HD Widescreen Menus mod, texture-replacement by 64-char texture ID, menu capture route |
| vyanhursky/DefJam-Modding-Tools | `8db409733ad7b4673c21e2f7b0bea54035b20199` | `defjam-tools` archive extraction, searchable texture gallery (~19,000 images corpus), original/HD comparison |
| R-drg/defjam-sw | `5381916d7075c285491e87d30bca1d5e72d2bd82` | Static recomp; whole front end incl. Battle/Story menus |

Def Jam lesson wired in: menus are a place (crib/map/shops), big type,
attitude in transitions, song notification overlay, paused-HUD widescreen
placement. Reskin: Marsnetwork hub dressing, not Def Jam identity.

## Backyard Wrestling (grit layer)
- ResHax-documented extraction: `GAMEDATA.WAD` script extraction; level =
  11 files; `102.DATA` magic `PWF` = texture container; PSound for audio.
- Community recomp/launcher work exists (2026-27 posts); no pinned public
  repo verified this lane — **0 pinned**, named honest.
- Lesson wired in: DIY/grit overlay dressing (tape, marker, chain-link
  texture slots) as an alternate skin over the 2K26 structure, never the
  base layout (its own menus were basic even in 2003 reviews).

## Japanese wrestling (structure + clean cursor discipline)
| Source | Pin | Gives |
|---|---|---|
| chaotix610/VirtualProGrappler (GPL-3.0) | `b0b195d569a35afbea40221a45147400882c7d20` | **Pulled**: data-driven main menu (`data/ui/main-menu.json`, blob `3cc5cea7e2b242ea219defe245db94d4eb2cc756`): pages → menuItems → target + instructions panel per highlighted item; virtual-pad cursor (arrows/W-S move, Enter select, Esc back, Z instructions); button-glyph textures; arena viewer with preview art |
| AKI-Club/VPWStudio | `a6452ff33dff96956719907004770f1ff998217d` | VPW64/VPW2/No Mercy/Revenge/WM2000 hacking; AkiTexture = menu UI graphics format, AkiText string archives (VPW2 Shift-JIS) |
| shadynightinteractive/ultimate-no-mercy | `1395b1f870ecca243295d6d087576158ff348bf1` | No Mercy decomp/recomp in progress, original menus + F2 settings menu, 4x HD UI/sprites option |
| dotGrx/PRJ-AKI | `5f561e3176f6895ec46017b09a98ea9976ca813d` | AKI engine recreation; menus in content pack (~8.5 GB, 60k files) — **not pulled**, disk; pin only |
| kactusken/firepromotion + PWGR (pwgrevenge.com) | `85fed6a53ccd28e2a76f7bc7d734518b8a01ef90` | Fire Pro World booking flow (promotion → show → matches → card → history), modular UI panel framework, green-screen/demo presentation modes |

Fire Pro lesson wired in: minimal in-match UI (timer + pin/KO cues, health
read from animation), edit-mode left list + right profile/preview split,
bottom controller-prompt bar (Confirm / Cancel / Move Cursor / Information).

## Zeros, plain
- Retail menu bytes pulled this lane: **0** (by law + own-copy routes above).
- Backyard pinned repos: **0**. PRJ-AKI content pulled: **0 B** (8.5 GB).
- Paid tools required: **0** (Aurora 2-Series/Gorilla/TheLab free routes).

— Muse Fringe
