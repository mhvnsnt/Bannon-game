# 02 — Frontend screen tree + navigation/focus
Source: screen_tree.json (39 Screens files, screen ids extracted).
Key files: SmartMenu_Screens.jsfb (40,336 B; ids incl. MainMenu,
2K23_MainMenu_Submenu, 2K23_MainMenu_Submenu_Roster,
2K23_MainMenu_CommunityCreations, CustomMatchSelect, gameplay_controls,
gameplay_options_menu, graphics_options, audio_options_menu,
network_options, music_jukebox, tutorial_archives, title_management,
Delete_Utility, store_main, Credits, CUI_BattlePass, CUI_DLC_Main),
PauseMenu_Screens (54,120 B; 2K22_pause_menu, PostMatchSummary,
HUDObjectiveNotifications, hud_notifications, ShowcasePause),
SmartMenuBG_Screens, Universe_Screens (66,664 B), CAC/CAE/CAM/CAVID
Screens, Orion_*_Screens (2K26 Island/Orion menus, 11 files),
MainMenuAnimsAndPositions (492 B, float positions dumped in 04 route).
Projects tree = per-mode layout projects 2K20_MAINMENU -> 2K23_MainMenu ->
Orion/NS2_2K26_PartyMode (full counts in catalog_summary + 01).
Navigation/focus evidence held: element state names in layouts
(highlight, highlight_outline, common_radio_states, toggle_menu_selection,
Default/highlight flow paths, qlocbutton_cancel, trigger/cancel icons),
BottomHelpData.jsfb (97,956 B, bottom prompt bar data), OunceInputData,
MouseIndicator/TouchIndicator layouts. Focus GRAPH itself: 0 documents —
build order: SmartMenu ids = nodes, submenu ids = edges, highlight states
= focus visuals, BottomHelp = prompt bar. Do not invent edges not in ids.
— Muse Fringe
