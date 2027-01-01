# 04 — HUD layouts pack (106 catalog layouts)

assets/modes/wwe2k26-hud-variants.json (from wwe2k26_ui_catalog.json, 8,073 UI paths) — layout PATHS only, 0 decoded .jsfb pixel positions held

Counts: total 106 = ingame 69 + 2K22-project 37; by category {'player_hud': 59, 'match_rules_overlay': 24, 'pin_submission_minigame': 7, 'prompts': 8, 'other': 5, 'fx': 3}.

Base layout by fighter count: {"2": "2K18_1on1", "3": "2K18_3threat", "4": "2K18_4way", "5": "2K18_5man", "6": "2K18_6man", "7": "2K18_7man", "8": "2K18_8man"}

Live toggles: stamina_meter, ReversalPrompt_Large, FX_Blood, FX_Danger, kick_out_meter, submission_meters, bottom_icon_hud, overhead_stacks

## Element spec (what Savi renders)

| Element | Rule | Source |
|---|---|---|
| health/vitality bar + name | per fighter, limb-color scale green>yellow>orange>red (HUD2K.tsx) | src/components/wwe2k/HUD2K.tsx |
| momentum/signature meter | fills moves/reversals/taunts; full = signature RT+X; landing sig empties it + earns finisher | SmackDown Hotel 2K26 guide + CONTROLS_SPEC C6 |
| finisher meter 3 stocks | bottom bar, 3 segments; RT+A spends 1, 3 = super | SmackDown Hotel 2K26 guide |
| stamina bar | sprint/reversals drain; empty = cannot reverse/run, purple winded state | SmackDown Hotel 2K26 reversal section |
| stun meter (overhead) | fills on hits; full = cannot reverse; owner STUN yellow tap-shrink + LB rise on top | guide stun meter + CONTROLS_SPEC C9 |
| payback icon + toggle | primary payback ready state, D-pad Down toggles | base controls rows |
| reversal prompt icon | over head at reversal timing window | guide + ReversalPrompt_Large layout |
| pin minigame | cursor/target zone sweep, RS Up flick; alt mash A option | guide pinfall section + kick_out_meter layout |
| submission wheel | red attacker/blue defender sliders, RT/LT rotate, A boost | guide submissions + submission_meters layout |
| match overlays | per match_type_overlays map (cage/iron man/rumble/wargames/etc) | hud-variants catalog |

## Match-type overlays

- 3 stages of hell: UI_3SoH_InBetweenMatchReport
- ambulance: ambulance_rules
- casket: casket_rules
- dumpster: Dumpster_Rules
- elimination chamber: 2K18_chamber_count
- gauntlet: Gauntlet_Count, Gauntlet_Name, Gauntlet_Rules
- i quit: Quit_Match_Minigame
- inferno: inferno_meter
- iron man: 2K18_ironman_time
- ladder: Ladder_Minigame
- last man standing: lastmanstanding_minigame
- royal rumble: 2K18_royalrumble_count, 2K18_royalrumble_name, royal_rumble_meter
- steel cage: cage_escape_meter, cage_elimination_meter
- underground: Underground_Rules
- wargames: WarGames_count, WarGames_Generic_Count

## All 106 layouts (name — category — path)

- `2K18_1on1` — player_hud — `UI/Projects/ingame_HUD/2K18_1on1.jsfb`
- `2K18_1on1_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_1on1_managers.jsfb`
- `2K18_1on2` — player_hud — `UI/Projects/ingame_HUD/2K18_1on2.jsfb`
- `2K18_1on2_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_1on2_managers.jsfb`
- `2K18_1on3` — player_hud — `UI/Projects/ingame_HUD/2K18_1on3.jsfb`
- `2K18_1on3_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_1on3_managers.jsfb`
- `2K18_1on4` — player_hud — `UI/Projects/ingame_HUD/2K18_1on4.jsfb`
- `2K18_1on4_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_1on4_managers.jsfb`
- `2K18_2on1` — player_hud — `UI/Projects/ingame_HUD/2K18_2on1.jsfb`
- `2K18_2on1_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_2on1_managers.jsfb`
- `2K18_2on2` — player_hud — `UI/Projects/ingame_HUD/2K18_2on2.jsfb`
- `2K18_2on2_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_2on2_managers.jsfb`
- `2K18_2on3` — player_hud — `UI/Projects/ingame_HUD/2K18_2on3.jsfb`
- `2K18_2on3_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_2on3_managers.jsfb`
- `2K18_2on4` — player_hud — `UI/Projects/ingame_HUD/2K18_2on4.jsfb`
- `2K18_2on4_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_2on4_managers.jsfb`
- `2K18_3on1` — player_hud — `UI/Projects/ingame_HUD/2K18_3on1.jsfb`
- `2K18_3on1_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_3on1_managers.jsfb`
- `2K18_3on2` — player_hud — `UI/Projects/ingame_HUD/2K18_3on2.jsfb`
- `2K18_3on2_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_3on2_managers.jsfb`
- `2K18_3on3` — player_hud — `UI/Projects/ingame_HUD/2K18_3on3.jsfb`
- `2K18_3on3_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_3on3_managers.jsfb`
- `2K18_3threat` — player_hud — `UI/Projects/ingame_HUD/2K18_3threat.jsfb`
- `2K18_3threat_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_3threat_managers.jsfb`
- `2K18_4on1` — player_hud — `UI/Projects/ingame_HUD/2K18_4on1.jsfb`
- `2K18_4on1_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_4on1_managers.jsfb`
- `2K18_4on2` — player_hud — `UI/Projects/ingame_HUD/2K18_4on2.jsfb`
- `2K18_4on2_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_4on2_managers.jsfb`
- `2K18_4way` — player_hud — `UI/Projects/ingame_HUD/2K18_4way.jsfb`
- `2K18_4way_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_4way_managers.jsfb`
- `2K18_5man` — player_hud — `UI/Projects/ingame_HUD/2K18_5man.jsfb`
- `2K18_5man_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_5man_managers.jsfb`
- `2K18_6man` — player_hud — `UI/Projects/ingame_HUD/2K18_6man.jsfb`
- `2K18_6man_managers` — player_hud — `UI/Projects/ingame_HUD/2K18_6man_managers.jsfb`
- `2K18_7man` — player_hud — `UI/Projects/ingame_HUD/2K18_7man.jsfb`
- `2K18_8man` — player_hud — `UI/Projects/ingame_HUD/2K18_8man.jsfb`
- `2K18_8man_1slot` — player_hud — `UI/Projects/ingame_HUD/2K18_8man_1slot.jsfb`
- `2K18_WWE_LIVE` — player_hud — `UI/Projects/ingame_HUD/2K18_WWE_LIVE.jsfb`
- `2K18_WWE_LIVE_block` — player_hud — `UI/Projects/ingame_HUD/2K18_WWE_LIVE_block.jsfb`
- `2K18_WWE_LIVE_scratch` — player_hud — `UI/Projects/ingame_HUD/2K18_WWE_LIVE_scratch.jsfb`
- `2K18_WWE_LIVE_show` — player_hud — `UI/Projects/ingame_HUD/2K18_WWE_LIVE_show.jsfb`
- `2K18_benchmark_hud` — player_hud — `UI/Projects/ingame_HUD/2K18_benchmark_hud.jsfb`
- `2K18_break_out` — player_hud — `UI/Projects/ingame_HUD/2K18_break_out.jsfb`
- `2K18_chamber_count` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_chamber_count.jsfb`
- `2K18_count` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_count.jsfb`
- `2K18_ironman_time` — player_hud — `UI/Projects/ingame_HUD/2K18_ironman_time.jsfb`
- `2K18_radial_menu` — player_hud — `UI/Projects/ingame_HUD/2K18_radial_menu.jsfb`
- `2K18_ropebreak` — pin_submission_minigame — `UI/Projects/ingame_HUD/2K18_ropebreak.jsfb`
- `2K18_royalrumble_PIP` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_royalrumble_PIP.jsfb`
- `2K18_royalrumble_count` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_royalrumble_count.jsfb`
- `2K18_royalrumble_name` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_royalrumble_name.jsfb`
- `2K18_rumble_select` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_rumble_select.jsfb`
- `2K18_rumble_select_8man` — match_rules_overlay — `UI/Projects/ingame_HUD/2K18_rumble_select_8man.jsfb`
- `2K18_run_in` — player_hud — `UI/Projects/ingame_HUD/2K18_run_in.jsfb`
- `2K18_run_in_weapon_select` — player_hud — `UI/Projects/ingame_HUD/2K18_run_in_weapon_select.jsfb`
- `2K18_show_tag` — player_hud — `UI/Projects/ingame_HUD/2K18_show_tag.jsfb`
- `DpadActionSelect_Test` — prompts — `UI/Projects/ingame_HUD/DpadActionSelect_Test.jsfb`
- `Entrance_Dpad_Controls` — prompts — `UI/Projects/ingame_HUD/Entrance_Dpad_Controls.jsfb`
- `Entrance_Dpad_Warmup` — prompts — `UI/Projects/ingame_HUD/Entrance_Dpad_Warmup.jsfb`
- `Gameplay_SpectatorHelp` — prompts — `UI/Projects/ingame_HUD/Gameplay_SpectatorHelp.jsfb`
- `Gauntlet_Count` — match_rules_overlay — `UI/Projects/ingame_HUD/Gauntlet_Count.jsfb`
- `Gauntlet_Name` — match_rules_overlay — `UI/Projects/ingame_HUD/Gauntlet_Name.jsfb`
- `MITB_CashIn_Notification_Layout` — player_hud — `UI/Projects/ingame_HUD/MITB_CashIn_Notification_Layout.jsfb`
- `Quit_Match_Minigame` — match_rules_overlay — `UI/Projects/ingame_HUD/Quit_Match_Minigame.jsfb`
- `Super_Finisher_Prompt` — prompts — `UI/Projects/ingame_HUD/Super_Finisher_Prompt.jsfb`
- `WarGames_Generic_Count` — match_rules_overlay — `UI/Projects/ingame_HUD/WarGames_Generic_Count.jsfb`
- `WarGames_count` — match_rules_overlay — `UI/Projects/ingame_HUD/WarGames_count.jsfb`
- `inferno_meter` — match_rules_overlay — `UI/Projects/ingame_HUD/inferno_meter.jsfb`
- `referee_meter` — match_rules_overlay — `UI/Projects/ingame_HUD/referee_meter.jsfb`
- `2K22_match_score` — other — `UI/Projects/2k22_HUD/2K22_match_score.jsfb`
- `2k22_PlayerHUD_Test` — other — `UI/Projects/2k22_HUD/2k22_PlayerHUD_Test.jsfb`
- `CageEscapeMinigameTest` — other — `UI/Projects/2k22_HUD/CageEscapeMinigameTest.jsfb`
- `ComebackMinigame` — player_hud — `UI/Projects/2k22_HUD/ComebackMinigame.jsfb`
- `Dumpster_Rules` — match_rules_overlay — `UI/Projects/2k22_HUD/Dumpster_Rules.jsfb`
- `FX_Blood` — fx — `UI/Projects/2k22_HUD/FX_Blood.jsfb`
- `FX_Danger` — fx — `UI/Projects/2k22_HUD/FX_Danger.jsfb`
- `FX_DangerPersistent` — fx — `UI/Projects/2k22_HUD/FX_DangerPersistent.jsfb`
- `Gauntlet_Rules` — match_rules_overlay — `UI/Projects/2k22_HUD/Gauntlet_Rules.jsfb`
- `Hotspot_Minigame_ActionEarn` — player_hud — `UI/Projects/2k22_HUD/Hotspot_Minigame_ActionEarn.jsfb`
- `Hotspot_Minigame_ActionSelect` — player_hud — `UI/Projects/2k22_HUD/Hotspot_Minigame_ActionSelect.jsfb`
- `Ladder_Minigame` — player_hud — `UI/Projects/2k22_HUD/Ladder_Minigame.jsfb`
- `MatchRating_Test` — player_hud — `UI/Projects/2k22_HUD/MatchRating_Test.jsfb`
- `Pin_MiniGame_Prompt` — pin_submission_minigame — `UI/Projects/2k22_HUD/Pin_MiniGame_Prompt.jsfb`
- `PinfallMinigame_Test` — pin_submission_minigame — `UI/Projects/2k22_HUD/PinfallMinigame_Test.jsfb`
- `PlayerPrompts_Test` — prompts — `UI/Projects/2k22_HUD/PlayerPrompts_Test.jsfb`
- `ReversalPrompt_Large` — prompts — `UI/Projects/2k22_HUD/ReversalPrompt_Large.jsfb`
- `ReversalPrompt_Test` — prompts — `UI/Projects/2k22_HUD/ReversalPrompt_Test.jsfb`
- `RoyalRumbleMinigameTest` — match_rules_overlay — `UI/Projects/2k22_HUD/RoyalRumbleMinigameTest.jsfb`
- `SubmissionMinigameTest` — pin_submission_minigame — `UI/Projects/2k22_HUD/SubmissionMinigameTest.jsfb`
- `TradingBlows_Test` — player_hud — `UI/Projects/2k22_HUD/TradingBlows_Test.jsfb`
- `UI_3SoH_InBetweenMatchReport` — other — `UI/Projects/2k22_HUD/UI_3SoH_InBetweenMatchReport.jsfb`
- `Underground_Rules` — match_rules_overlay — `UI/Projects/2k22_HUD/Underground_Rules.jsfb`
- `ambulance_rules` — match_rules_overlay — `UI/Projects/2k22_HUD/ambulance_rules.jsfb`
- `bottom_icon_hud` — player_hud — `UI/Projects/2k22_HUD/bottom_icon_hud.jsfb`
- `cage_elimination_meter` — match_rules_overlay — `UI/Projects/2k22_HUD/cage_elimination_meter.jsfb`
- `cage_escape_meter` — match_rules_overlay — `UI/Projects/2k22_HUD/cage_escape_meter.jsfb`
- `casket_rules` — match_rules_overlay — `UI/Projects/2k22_HUD/casket_rules.jsfb`
- `encroachment_submission_meters` — pin_submission_minigame — `UI/Projects/2k22_HUD/encroachment_submission_meters.jsfb`
- `infraction_icons` — player_hud — `UI/Projects/2k22_HUD/infraction_icons.jsfb`
- `kick_out_meter` — pin_submission_minigame — `UI/Projects/2k22_HUD/kick_out_meter.jsfb`
- `lastmanstanding_minigame` — other — `UI/Projects/2k22_HUD/lastmanstanding_minigame.jsfb`
- `overhead_stacks` — player_hud — `UI/Projects/2k22_HUD/overhead_stacks.jsfb`
- `royal_rumble_meter` — match_rules_overlay — `UI/Projects/2k22_HUD/royal_rumble_meter.jsfb`
- `stamina_meter` — match_rules_overlay — `UI/Projects/2k22_HUD/stamina_meter.jsfb`
- `submission_meters` — pin_submission_minigame — `UI/Projects/2k22_HUD/submission_meters.jsfb`
- `tradingblows` — player_hud — `UI/Projects/2k22_HUD/tradingblows.jsfb`

## Unknowns exact
- Per-layout pixel positions/anchors/fonts: .jsfb decode not held (0/106 decoded).
- 2K26-exact HUD art/textures: not in this pack; HUD2K.tsx is the held renderer, catalog is paths.

Held renderer: `src/components/wwe2k/HUD2K.tsx` (two-meter layout). This pack is the layout/element spec on top of it.

— Muse Fringe
