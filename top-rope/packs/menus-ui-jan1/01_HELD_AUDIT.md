# 01 — Held menu/UI material audit (counted Jan 1 2027)

## Held, verified on disk / in repo records
| Item | Count / state | Where |
|---|---|---|
| 2K26 HUD layout catalog | **106 layouts** (69 ingame + 37 2K22-project; player_hud 59, match_rules_overlay 24, pin/submission 7, prompts 8, other 5, fx 3) — **paths only** | `assets/modes/wwe2k26-hud-variants.json` (lane-3 audit copy; landed spec in controls-camera-hud pack) |
| Decoded `.jsfb` pixel positions | **0 / 106** | not held anywhere found |
| 2K26 UI catalog | **8,073 UI paths** recorded (`wwe2k26_ui_catalog.json`, incl. `MM_Tile_Extras_Controls`, `InputSettings`, `ControllerAssignment_Screens.jsfb`) — **file itself not on this disk** (swept; path `~/workspace/bannon-2k26-ui/research/` absent Jan 1) | CONTROLS_SPEC citation only |
| bf02 catalog (`bakedfile02.cak`) | **197 files / 46 folders**, 27,436,104 B expanded, names resolved 197/197. UI-relevant: `UI/Screens/CAS/CAS_Screens.jsfb` (1), CreateShow menu-asset tables (6: Commentary/EtcDesign/Matchup/Music/Replay/ShowLoad), `Arena/ArenaData.jsfb` (82,312 B expanded), `Arena/ArenaList_DefaultDisplayedArenas.jsfb`, `Logo/ArenaLogos.jsfb` | `top-rope-lane1-jan1/bf02_catalog.json` = visuals-dec20 copy, identical size 41,315 B |
| bf02 font / overlay / cursor / HUD entries | **0 / 0 / 0 / 0** in bf02 | counted by name pattern |
| Held HUD renderer | `HUD2K.tsx`, 311 lines, 10-element 2K HUD, `2k25` + `2k26` two-meter layouts | lane-3 audit `src/components/wwe2k/` |
| Menu art / textures / fonts / overlays / cursor states (retail-derived) | **0 held** in any audited lane dir | searched menu/font/overlay/cursor/ui-catalog names across lane1/lane3/visuals dirs |
| Bannon/Marsnetwork menu branding art | **0 menu-ready pieces counted** in this audit (renders/logos exist elsewhere in project; none wired as menu art) | — |

## Plain reading
We hold the **map** (106 HUD paths + 8,073 UI paths on record + bf02 table
names) and one HUD renderer. We hold **zero** decoded menu layouts, zero
menu textures, zero fonts, zero cursor/overlay art. That is exactly why the
v1082 menus read as terminal-script: there was no source substance wired in.
This pack wires the structure + states now and names every art slot so
extracted source material drops in without redesign.

## Exact missing, with route (no homework for owner)
1. Decoded `.jsfb` UI layouts (positions/anchors/fonts per screen) — route:
   Aurora Forge Universal JSFB Editor / Gorilla `jsfbLib` on the owner's own
   2K26 copy (he owns WWE 2K26), export JSON; or CakeTools-lineage CAK tools.
2. Menu tile/render/logo textures (DDS) — route: CAK Archive Explorer
   (Aurora Forge) / TheLab DDS tools on own copy; DDS→PNG, drop into slots.
3. 2K26 font files — route: same CAK extraction (`UI/` font tables); until
   then module uses a condensed system stack, named as interim in spec.
4. Def Jam menu/HUD textures — route: DefJam-Modding-Tools
   `defjam-tools assets inventory` on own Xbox dump; texture IDs + PNGs.
5. Backyard Wrestling menu textures — route: `GAMEDATA.WAD` extraction
   script + PWF texture containers (ResHax-documented), own copy.
6. Japanese (AKI/Fire Pro) menu structure/art — route: VPWStudio AkiTexture
   (menu UI graphics) on own ROM; PWGR/FirePromotion for Fire Pro World UI
   flow. Structure already pulled: VirtualProGrappler data-driven menu JSON.

— Muse Fringe
