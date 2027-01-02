# 01 — Found vs zero, recent-first (2K26>25>24>23>22>21>20, then other)
## WWE 2K26 — FOUND (owner repo, pulled + extracted this lane)
- bf03-jsfb/raw/UI: 1,415 files / 808,862,880 B in repo; pulled subset 204
  files / 52,481,240 B exact-size: HUD 102, Screens 39, main-menu projects
  (2K23_MainMenu 7, 2K22_MAIN_MENU 2, 2K20_MAINMENU 1), pause/exhibition/
  option/start_up/show_logo_transition/loading, BottomHelp/ColorTable/
  OunceInput, Camera 11.
- bf03-jsfb/decoded/UI: 1,273 dumps / 2.14 GB in repo (not bulk-pulled);
  ingame_HUD 34 + 2k22_HUD 36 decoded dumps exist there.
- bf01 catalog (held gz): 41,298 files resolved; UI/Projects 1,607,
  HUD 69+37=106, UI/Screens 69, Camera-named 64, menu 365, MainMenu assets
  247 (TileAssets 186 + TileArt 30), CommonUI 577, fonts 20 .slug + 17
  .fntpck, cursor 2, transition-named 64, AnimStates 183+.
- Tools: held jsfb_dump_fixed.py (in Bannon-game top-rope/tools) + this
  pack tools/extract_jsfb_index.py; Gorilla jsfbLib / Aurora JSFB Editor
  for editing (prior pack pins stand).
## 2K25 / 2K24 — ZERO decomp, menu mods only
- No menu/HUD decomp found. Public: Nexus UI menu packs (2K25 Attitude
  Edition UI pack, PSDs included), PWM interface mods (2K24 CUSTOM UI,
  NJPW UI), Tribute/Discovery/GFXInjector tooling (2K24 anti-modding
  killed ModInjector 2024 per DC37). Texture/tile replacement level only.
- ZERO: 2K25/2K24 screen-tree, focus graph, HUD layout source.
## 2K23 / 2K22 — FOUND inside 2K26 files, labelled legacy
- 2K23_MainMenu (7 layouts, MainMenu.jsfb 780,336 B), 2K23_Pause,
  2K22_MAIN_MENU (2), 2K22_pauseMenu (7), 2k22_HUD (37/37 raw).
  CakeTools = 2K22-23 extract/import route (PWM wiki).
## 2K21 / 2K20 — FOUND inside 2K26 files, labelled legacy
- 2K21_Exhibition/options/pause/common/CHARACTER_SELECT projects in bf03
  tree; 2K20_MAINMENU/mainmenu_custom_matches.jsfb (216,064 B),
  2K20_UNIVERSE/myCareer/match_results. NOTE correction: 2K20 is first
  Visual-Concepts-only year (Yuke's split 2019); Yuke's-era formats are
  2K19 and below (PAC/HSPC/SHDC/YOBJ, WrestleMINUS/ARC/X-Packer routes).
  The .jsfb UI system spans 2K20-2K26 in these files.
## AEW Fight Forever — FOUND route, ZERO pulled
- UE4.27, FModel/UModel pak extraction (modding.wiki AEWFF pages),
  SpritePW/peek6 AewFFCustomUProj (UE4SS UHT headers: classes/DataTables/
  Blueprints = menu/HUD logic route), Nexus UE template, HUD watermark
  path Game/GameData/Resources/UI/Ingame/WaterMark/. Owner owns it;
  own-copy FModel pull is the route. Pulled this lane: 0 B.
## Def Jam FFNY / Backyard / Japanese — see 06. Decomp/recomp exists for
Def Jam + VPW2/No Mercy family; Backyard = ResHax WAD/TEX + new Codeberg
Rescrubbed recomp (Jan 1 2027 posts, no pinned repo verified); KOC2/Fire
Pro menu decomp: ZERO found (VPWStudio AkiTexture + Fire Pro World mod
flow only).
## Zeros plain
- 6/106 HUD raw missing (named in 03). Sound-event table for menus: 0
  (Audio/ 44 catalog files, none UI-menu named). Focus-graph document: 0
  (screen ids + element states held; graph must be built from them).
  Retail textures/fonts pulled: 0 (catalogued, own-copy route).
— Muse Fringe
