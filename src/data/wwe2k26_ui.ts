// wwe2k26_ui.ts — WWE 2K26's UI organization, as actually found in the
// 2K26 files, mapped onto Bannon.
//
// 2K26 UI pull (workstream 4 of the FULL 2K26 PULL), 2026-11-20.
//
// SOURCES (all in-repo, see tools/frontend/data/):
//   - The main-menu tile names come from the bakedfile catalogs
//     (UI/Assets/MainMenu/TileAssets/MM_Tile_* + TileArt/Extras_Tile_*):
//     the tile names ARE 2K26's menu structure — HOME / CREATE / EXTRAS /
//     ONLINE. 48 tiles, 8,073 unique UI paths total.
//   - The screen map comes from UI/Screens/*_Screens.jsfb (83 files).
//   - The HUD layouts come from UI/Projects/ingame_HUD (69 files, one per
//     match type) + UI/Projects/2k22_HUD.
//   - The settings schema follows 2K26's Options > Gameplay / Presentation /
//     Balancing / Controls / Audio structure (public 2K26 options guides;
//     the Options hub tiles are STORE / ROSTER / EXTRAS / JUKEBOX / CONTROLS /
//     GAMEPLAY / PERFORMANCE CENTER / AUDIO VOLUME).
//   - The one UI file actually extracted and parsed: bakedfile02's
//     UI/Screens/CAS/CAS_Screens.jsfb (159,872 B, 199 screens, 332 strings —
//     create_button_list, create_body_height_weight, create_paybacks,
//     superstar_statistics, ...). The create_moveset UI files
//     (UI/Projects/2K21_CREATE/create_moveset/*.jsfb, the authoritative
//     slot→situation map, SPEC §5 G2) are CATALOGUED but NOT extracted — the
//     Oracle VM sits at 2.2 GB free and no new CAK extraction is possible.
//
// Every entry carries its Bannon status honestly. 'wired' = the target
// exists and the tile/row reaches it. 'bannon-analogue' = Bannon has its own
// version of the thing under a different name. 'planned' = 2K26 has it,
// Bannon does not yet — the UI shows it disabled with that label, never as
// a working button. Nothing here fakes a destination.

export type K26Status = 'wired' | 'bannon-analogue' | 'planned' | 'not-in-bannon';

/** One 2K26 main-menu tile. `tile` is the literal MM_Tile_* name from the catalog. */
export interface K26MenuTile {
  /** Tile name as it appears in 2K26 (from the MM_Tile_* asset name). */
  tile: string;
  /** Short label shown on the tile. */
  label: string;
  /** Where the tile goes in Bannon: a GameClient screen, a route, an engine
   *  mode (pm* button id), or null when Bannon has no such destination. */
  bannonTarget:
    | { kind: 'screen'; screen: 'character_select' | 'play' | 'options' }
    | { kind: 'route'; route: string }
    | { kind: 'engine-mode'; mode: 'EXHIBITION' | 'CAREER' | 'UNIVERSE' | 'GOD_WITHIN' | 'FREE_ROAM' | 'TRAINING' }
    | null;
  status: K26Status;
  /** Why the status is what it is, in one line. Shown as the tile's sublabel. */
  note: string;
}

export interface K26MenuGroup {
  /** 2K26's group name (HOME / CREATE / EXTRAS / ONLINE). */
  group: string;
  tiles: K26MenuTile[];
}

/**
 * 2K26's main menu, tile for tile, from UI/Assets/MainMenu/TileAssets.
 * HOME is the mode row; CREATE is the 11 creators; EXTRAS is options +
 * jukebox + roster; ONLINE is lobbies/leaderboards/community creations.
 */
export const K26_MAIN_MENU: K26MenuGroup[] = [
  {
    group: 'Home',
    tiles: [
      { tile: 'MM_Tile_Home_Play', label: 'Play', bannonTarget: { kind: 'screen', screen: 'character_select' }, status: 'wired', note: 'Exhibition — pick fighters & go' },
      { tile: 'MM_Tile_Home_MyRise', label: 'MyRise', bannonTarget: { kind: 'engine-mode', mode: 'CAREER' }, status: 'bannon-analogue', note: 'Bannon Career — rise as one wrestler' },
      { tile: 'MM_Tile_Home_MyGM', label: 'MyGM', bannonTarget: { kind: 'engine-mode', mode: 'UNIVERSE' }, status: 'bannon-analogue', note: 'Bannon Promoter — book & run a promotion' },
      { tile: 'MM_Tile_Home_TheIsland', label: 'The Island', bannonTarget: { kind: 'engine-mode', mode: 'GOD_WITHIN' }, status: 'bannon-analogue', note: 'God Within — roam the world, confront the daemon' },
      { tile: 'MM_Tile_Home_Showcase', label: 'Showcase', bannonTarget: null, status: 'not-in-bannon', note: 'No Showcase mode in Bannon' },
      { tile: 'MM_Tile_Home_MyFaction', label: 'MyFaction', bannonTarget: null, status: 'not-in-bannon', note: 'No card mode in Bannon' },
      { tile: 'MM_Tile_Home_RingsidePass', label: 'Ringside Pass', bannonTarget: null, status: 'not-in-bannon', note: 'No battle pass in Bannon' },
    ],
  },
  {
    group: 'Create',
    tiles: [
      { tile: 'MM_Tile_Create_Superstar', label: 'Superstar', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — superstar editor' },
      { tile: 'MM_Tile_Create_Moveset', label: 'Moveset', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — moveset editor (358-slot spec)' },
      { tile: 'MM_Tile_Create_Entrance', label: 'Entrance', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — entrance editor' },
      { tile: 'MM_Tile_Create_Arena', label: 'Arena', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — arena customizer' },
      { tile: 'MM_Tile_Create_Championship', label: 'Championship', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — championship creator' },
      { tile: 'MM_Tile_Create_Show', label: 'Show', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — show creator' },
      { tile: 'MM_Tile_Create_MITB', label: 'MITB', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — MITB creator' },
      { tile: 'MM_Tile_Create_Victory', label: 'Victory', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — victory creator' },
      { tile: 'MM_Tile_Create_Video', label: 'Video', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — video creator' },
      { tile: 'MM_Tile_Create_Image', label: 'Image', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — image creator' },
      { tile: 'MM_Tile_Create_Sign', label: 'Sign', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'wired', note: 'Creation Suite — signs creator' },
    ],
  },
  {
    group: 'Extras',
    tiles: [
      { tile: 'MM_Tile_Extras_Gameplay', label: 'Gameplay', bannonTarget: { kind: 'screen', screen: 'options' }, status: 'wired', note: 'Options — gameplay settings' },
      { tile: 'MM_Tile_Extras_Controls', label: 'Controls', bannonTarget: { kind: 'screen', screen: 'options' }, status: 'wired', note: 'Options — controls & presentation' },
      { tile: 'MM_Tile_Extras_Audio', label: 'Audio', bannonTarget: { kind: 'screen', screen: 'options' }, status: 'wired', note: 'Options — music & match music' },
      { tile: 'MM_Tile_Extras_Roster', label: 'Roster', bannonTarget: { kind: 'screen', screen: 'character_select' }, status: 'wired', note: 'The full roster, pick a fighter' },
      { tile: 'MM_Tile_Extras_Jukebox', label: 'Jukebox', bannonTarget: { kind: 'screen', screen: 'play' }, status: 'bannon-analogue', note: 'In-engine jukebox — main menu music bar' },
      { tile: 'MM_Tile_Extras_PC', label: 'Performance Center', bannonTarget: { kind: 'engine-mode', mode: 'TRAINING' }, status: 'bannon-analogue', note: 'Bannon Training — build stats between shows' },
      { tile: 'Extras_Tile_GraphicSettings', label: 'Graphics', bannonTarget: { kind: 'screen', screen: 'options' }, status: 'planned', note: 'Graphics quality is stored, not applied yet' },
      { tile: 'Extras_Tile_InputSettings', label: 'Input', bannonTarget: { kind: 'screen', screen: 'options' }, status: 'planned', note: 'Key rebinding is not in Bannon yet' },
      { tile: 'MM_Tile_Extras_LockerCodes', label: 'Locker Codes', bannonTarget: null, status: 'not-in-bannon', note: 'No locker codes in Bannon' },
    ],
  },
  {
    group: 'Online',
    tiles: [
      { tile: 'MM_Tile_Online_Lobbies', label: 'Lobbies', bannonTarget: null, status: 'not-in-bannon', note: 'No online play in Bannon' },
      { tile: 'MM_Tile_Online_Leaderboards', label: 'Leaderboards', bannonTarget: null, status: 'not-in-bannon', note: 'No leaderboards in Bannon' },
      { tile: 'MM_Tile_Online_CC', label: 'Community Creations', bannonTarget: { kind: 'route', route: '/creation-suite' }, status: 'bannon-analogue', note: 'Creation Suite — local creations, no online sharing' },
      { tile: 'MM_Tile_Online_OnlineOptions', label: 'Online Options', bannonTarget: null, status: 'not-in-bannon', note: 'No online play in Bannon' },
    ],
  },
];

/** 2K26's screen groups (UI/Screens/*), as catalogued. */
export const K26_SCREEN_GROUPS: { group: string; screens: string[] }[] = [
  { group: 'MainMenu', screens: ['MainMenuAnimsAndPositions', 'MainMenuBackgroundSplashes', 'SmartMenu_Screens', 'TitleScreens', 'BootScreens'] },
  { group: 'Exhibition', screens: ['ExhibitionSlotSelectionOrder', 'MatchSelectMenu_Screens', 'MatchCreator_Screens', 'CustomMatch_Screens'] },
  { group: 'Game', screens: ['PauseMenu_Screens', 'HighlightReel_Screens', 'ControllerAssignment_Screens', 'EndOfRound'] },
  { group: 'Creations', screens: ['CAS_Screens', 'CAA_Screens', 'CAC_Screens', 'CAEScreens', 'CAM_Screens', 'CAMITB_Screens', 'CAVID_Screens', 'CAVictoryScreens', 'CreateShow_Screens', 'ScreenList'] },
  { group: 'Career', screens: ['CareerHUBScreens', 'CareerInGameScreens', 'MyRise'] },
  { group: 'Modes', screens: ['MyGM_Screens', 'Universe_Screens', 'Showcase_Screens', 'TournamentFlow_Screens', 'MyFactionFlow_Screens'] },
  { group: 'Orion (The Island)', screens: ['Orion_Screens', 'OrionSuperstarMenu_Screens', 'OrionPauseMenu_Screens', 'OrionStoreMenu_Screens', 'OrionTowers_Screens', 'OrionEventsMenu_Screens', 'OrionCompetitiveMenu_Screens', 'OrionWhosOnlineMenu_Screens', 'OrionChampionships_screen', 'OrionTaunts_screen', 'OrionCharacterBuilder_Screens'] },
  { group: 'Online', screens: ['OnlineMenu_Screens', 'OnlineLobbiesMenu_Screens', 'OfflineLobbiesMenu_Screens', 'CommunityCreations_Screens'] },
  { group: 'Other', screens: ['FTUE_Screens', 'PerformanceCenterScreens', 'LockerCodeMenu_Screens', 'Purchasables_Screens', 'Talk_Screens', 'Overlay_Screens', 'TaskSuite_Screens', 'DeletionUtilScreenList', 'EulaMenu_Screens', 'HUDTest_screens'] },
];

/**
 * 2K26's in-game HUD layouts (UI/Projects/ingame_HUD) — one file per match
 * type, each with a _managers variant. Bannon's HUD2K covers the 1v1 shape;
 * the rest are the map for multi-man HUD work.
 */
export const K26_HUD_LAYOUTS: { layout: string; matchType: string; managers: boolean }[] = [
  { layout: '2K18_1on1', matchType: '1 vs 1', managers: true },
  { layout: '2K18_1on2', matchType: '1 vs 2 handicap', managers: true },
  { layout: '2K18_1on3', matchType: '1 vs 3 handicap', managers: true },
  { layout: '2K18_1on4', matchType: '1 vs 4 handicap', managers: true },
  { layout: '2K18_2on1', matchType: '2 vs 1 handicap', managers: true },
  { layout: '2K18_2on2', matchType: 'Tag team', managers: true },
  { layout: '2K18_2on3', matchType: '2 vs 3 handicap', managers: true },
  { layout: '2K18_2on4', matchType: '2 vs 4 handicap', managers: true },
  { layout: '2K18_3on1', matchType: '3 vs 1 handicap', managers: true },
  { layout: '2K18_3on2', matchType: '3 vs 2 handicap', managers: true },
  { layout: '2K18_3on3', matchType: '6-man tag', managers: true },
  { layout: '2K18_3threat', matchType: 'Triple threat', managers: true },
  { layout: '2K18_4on1', matchType: '4 vs 1 handicap', managers: true },
  { layout: '2K18_4on2', matchType: '4 vs 2 handicap', managers: true },
  { layout: '2K18_4way', matchType: 'Fatal 4-way', managers: true },
  { layout: '2K18_5man', matchType: '5-man', managers: true },
  { layout: '2K18_6man', matchType: '6-man', managers: true },
  { layout: '2K18_7man', matchType: '7-man', managers: false },
  { layout: '2K18_8man', matchType: '8-man', managers: false },
  { layout: '2K18_royalrumble_count', matchType: 'Royal Rumble', managers: false },
  { layout: '2K18_royalrumble_PIP', matchType: 'Royal Rumble (picture-in-picture)', managers: false },
  { layout: '2K18_chamber_count', matchType: 'Elimination Chamber', managers: false },
  { layout: '2K18_ironman_time', matchType: 'Iron Man', managers: false },
  { layout: 'WarGames_count', matchType: 'WarGames', managers: false },
  { layout: 'Gauntlet_Count', matchType: 'Gauntlet', managers: false },
  { layout: 'Super_Finisher_Prompt', matchType: 'Super finisher prompt', managers: false },
  { layout: 'referee_meter', matchType: 'Special guest referee', managers: false },
  { layout: 'inferno_meter', matchType: 'Inferno', managers: false },
  { layout: 'Quit_Match_Minigame', matchType: 'I Quit minigame', managers: false },
  { layout: 'MITB_CashIn_Notification_Layout', matchType: 'MITB cash-in', managers: false },
];

/** What a settings row binds to in Bannon. */
export type K26SettingBinding =
  | { kind: 'engine'; apply: string } // applied live in the engine brick
  | { kind: 'react'; apply: string } // applied in GameClient
  | { kind: 'stored-only'; apply: string } // persisted, no engine consumer yet
  | { kind: 'none'; apply: string }; // 2K26-only, no Bannon equivalent

export interface K26Setting {
  /** 2K26's option name, as it appears in Options. */
  id: string;
  label: string;
  /** 2K26 tab: Gameplay / Presentation / Balancing / Controls / Audio. */
  tab: 'Gameplay' | 'Presentation' | 'Balancing' | 'Controls' | 'Audio';
  type: 'cycle' | 'toggle' | 'slider';
  /** Cycle options, in order. */
  options?: string[];
  /** Slider min/max. */
  min?: number;
  max?: number;
  /** Bannon's default. */
  default: string | boolean | number;
  binding: K26SettingBinding;
  status: K26Status;
}

/**
 * 2K26's Options, mapped onto Bannon's real settings. The wired rows are
 * the ones the BANNON_2K26_UI engine brick + GameClient actually apply;
 * the rest are 2K26-faithful entries the Options screen shows disabled with
 * an honest label — the map for later lanes, not fake controls.
 */
export const K26_SETTINGS_SCHEMA: K26Setting[] = [
  // ── Gameplay — wired ──────────────────────────────────────────────────────
  { id: 'difficulty', label: 'Difficulty', tab: 'Gameplay', type: 'cycle', options: ['ROOKIE', 'VETERAN', 'LEGEND'], default: 'VETERAN', binding: { kind: 'engine', apply: 'engine difficulty (0/1/2) — damage, AI block chance, AI aggression' }, status: 'wired' },
  // ── Gameplay — 2K26-only (no Bannon equivalent yet) ───────────────────────
  { id: 'weightDetection', label: 'Weight Detection', tab: 'Gameplay', type: 'cycle', options: ['Simulation', 'Arcade', 'Off'], default: 'Simulation', binding: { kind: 'none', apply: 'no weight-class lift gating in Bannon' }, status: 'not-in-bannon' },
  { id: 'staminaMode', label: 'Stamina Mode', tab: 'Gameplay', type: 'cycle', options: ['Normal', 'Off'], default: 'Normal', binding: { kind: 'none', apply: 'Bannon stamina is always on' }, status: 'not-in-bannon' },
  { id: 'pinMinigame', label: 'Pin Mini-Game', tab: 'Gameplay', type: 'cycle', options: ['Timed', 'Rapid', 'Off'], default: 'Timed', binding: { kind: 'none', apply: 'no pin minigame in Bannon' }, status: 'not-in-bannon' },
  { id: 'submissionMinigame', label: 'Submission Mini-Game', tab: 'Gameplay', type: 'cycle', options: ['Slider', 'Button Mash', 'Off'], default: 'Slider', binding: { kind: 'none', apply: 'no submission minigame in Bannon' }, status: 'not-in-bannon' },
  { id: 'tradingBlows', label: 'Trading Blows', tab: 'Gameplay', type: 'toggle', default: true, binding: { kind: 'none', apply: 'no trading-blows minigame in Bannon' }, status: 'not-in-bannon' },
  { id: 'chainWrestling', label: 'Chain Wrestling', tab: 'Gameplay', type: 'toggle', default: true, binding: { kind: 'none', apply: 'no chain-wrestling lockups in Bannon' }, status: 'not-in-bannon' },
  { id: 'ropeBreak', label: 'Rope Break (Automatic)', tab: 'Gameplay', type: 'toggle', default: true, binding: { kind: 'none', apply: 'no rope-break rule in Bannon' }, status: 'not-in-bannon' },
  { id: 'blood', label: 'Blood', tab: 'Gameplay', type: 'toggle', default: true, binding: { kind: 'stored-only', apply: 'stored in BANNON_SETTINGS — no engine system reads it yet' }, status: 'planned' },
  { id: 'hardcore', label: 'Hardcore Rules', tab: 'Gameplay', type: 'toggle', default: false, binding: { kind: 'stored-only', apply: 'stored in BANNON_SETTINGS — no engine system reads it yet' }, status: 'planned' },
  // ── Presentation — wired ──────────────────────────────────────────────────
  { id: 'lowerThird', label: 'Finisher / Signature Lower-Third', tab: 'Presentation', type: 'toggle', default: true, binding: { kind: 'engine', apply: 'BANNON_PRESENT.set(lowerThird) — the one small lower-third' }, status: 'wired' },
  { id: 'subtitles', label: 'Commentary Subtitles', tab: 'Presentation', type: 'toggle', default: false, binding: { kind: 'engine', apply: 'BANNON_PRESENT.set(subtitles)' }, status: 'wired' },
  { id: 'hudVisible', label: 'Superstar HUD (HUD2K)', tab: 'Presentation', type: 'toggle', default: true, binding: { kind: 'react', apply: 'GameClient renders HUD2K only when on' }, status: 'wired' },
  { id: 'cameraShake', label: 'Camera Shake', tab: 'Presentation', type: 'toggle', default: true, binding: { kind: 'stored-only', apply: 'stored in BANNON_SETTINGS — no engine system reads it yet' }, status: 'planned' },
  { id: 'cameraCuts', label: 'Camera Cuts', tab: 'Presentation', type: 'toggle', default: true, binding: { kind: 'none', apply: 'no broadcast camera-cut system in Bannon' }, status: 'not-in-bannon' },
  // ── Balancing — 2K26-only ─────────────────────────────────────────────────
  { id: 'aiReversalRate', label: 'A.I. Reversal Rate', tab: 'Balancing', type: 'slider', min: 0, max: 100, default: 60, binding: { kind: 'none', apply: 'Bannon AI reversal is tied to difficulty' }, status: 'not-in-bannon' },
  { id: 'finisherStrength', label: 'Finisher Strength', tab: 'Balancing', type: 'slider', min: 0, max: 100, default: 70, binding: { kind: 'none', apply: 'no finisher damage slider in Bannon' }, status: 'not-in-bannon' },
  { id: 'staminaRecovery', label: 'Stamina Recovery', tab: 'Balancing', type: 'slider', min: 0, max: 100, default: 45, binding: { kind: 'none', apply: 'no stamina tuning in Bannon' }, status: 'not-in-bannon' },
  { id: 'pinEscapeDifficulty', label: 'Pin Escape Difficulty', tab: 'Balancing', type: 'slider', min: 0, max: 100, default: 60, binding: { kind: 'none', apply: 'no pin escape tuning in Bannon' }, status: 'not-in-bannon' },
  // ── Controls ──────────────────────────────────────────────────────────────
  { id: 'targeting', label: 'Targeting', tab: 'Controls', type: 'cycle', options: ['Manual', 'Auto'], default: 'Manual', binding: { kind: 'none', apply: 'no target switching in Bannon' }, status: 'not-in-bannon' },
  { id: 'vibration', label: 'Controller Vibration', tab: 'Controls', type: 'toggle', default: true, binding: { kind: 'none', apply: 'no gamepad vibration in Bannon' }, status: 'not-in-bannon' },
  // ── Audio — wired ─────────────────────────────────────────────────────────
  { id: 'musicVolume', label: 'Music Volume', tab: 'Audio', type: 'slider', min: 0, max: 100, default: 80, binding: { kind: 'engine', apply: 'BANNON_JUKEBOX.setVolume (0–1)' }, status: 'wired' },
  { id: 'matchMusic', label: 'Match Music', tab: 'Audio', type: 'toggle', default: false, binding: { kind: 'engine', apply: 'BANNON_JUKEBOX.setMatchMusic' }, status: 'wired' },
  // ── Graphics (Extras tile) ────────────────────────────────────────────────
  { id: 'graphicsQuality', label: 'Graphics Quality', tab: 'Presentation', type: 'cycle', options: ['Low', 'Medium', 'High'], default: 'High', binding: { kind: 'stored-only', apply: 'stored in BANNON_SETTINGS — no engine system reads it yet' }, status: 'planned' },
];

/** The settings the engine brick + GameClient actually apply. */
export const K26_WIRED_SETTINGS = K26_SETTINGS_SCHEMA.filter((s) => s.status === 'wired');

/** Inventory counts, from tools/frontend/data/wwe2k26_ui_catalog.json. */
export const K26_UI_INVENTORY = {
  totalUiPaths: 8073,
  screens: 83,
  projectGroups: 96,
  stateMachineFlows: 29,
  ingameHudLayouts: 69,
  mainMenuTiles: 48,
  extractedUiFiles: 1, // bakedfile02/UI/Screens/CAS/CAS_Screens.jsfb
} as const;
