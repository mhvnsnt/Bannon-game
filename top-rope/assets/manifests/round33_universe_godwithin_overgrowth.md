# Round 33 sources: universe mode base, God Within, Overgrowth open code

All links are raw files Savi can open directly. Section 1 and 2 are the owner's own BANNON work; section 3 is 2K26 universe menu layouts decoded from the owner's files; section 4 is the owner's God Within mode; section 5 is Overgrowth's open-source code (Apache-2.0, credit kept in the game's licenses file).

## 0. Ropes first: BANNON's measured 2K rope physics (12 ropes x 17 nodes, sag 0.056 m, bow 0.173 m, rebound), turnbuckles, tangle
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/evidence/ropes-2k-2026-11-20/HANDOFF.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/evidence/ropes-2k-2026-11-20/rope_2k_truth.log
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/evidence/ropefix_2026-11-19/README.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/STEP_P1-7_BARRICADE_ROPES.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-ringkit-turnbuckle-fix.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/handoff/web-upgrade-ropes.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/handoff/web-upgrade-ropes-fix.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/handoff/web-upgrade-ropefix.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/raw/UI/Projects/ingame_HUD/2K18_ropebreak.jsfb
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/native/include/bannon_grapple.h
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/native/include/bannon_rope.h
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/native/include/bannon_turnbuckle.h

## 0b. Full 2K controls on touch
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/CONTROLS_SPEC.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/controls_and_mechanics_spec.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/UE_INPUT_MAPPING_2K.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-playability-fix-lane3-touch.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-playability-fix-lane1-grapple.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/UE_GRAPPLE_CONTEXTUAL_ANIMATION.md

## 0c. Missing screens: menus and match types as BANNON has them
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-weapons-cages-matchtypes-menus-part-menus.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-weapons-cages-matchtypes-menus-part-matchtypes.md

## 1. BANNON universe mode as it runs today (base for Top Rope's universe)
- whole source build: https://raw.githubusercontent.com/mhvnsnt/Bannon/main/BANNON_v150.src.html
  - universe core: lines 46930 to 49500 (window.BANNON_UNIVERSE, newUniverse, rollWeeklyEvent, weeklyTick, ensureUniverse, generateWeeklyNews)
  - show card: around line 52867 (showCard); weekly beat around 60849
  - weekly finances, weekly match and result, news: lines 80900 to 81200
  - titles into universe, show card preview, universe actions and log: lines 83280 to 85230
  - openUniverse and BANNON_SEASON: around line 22300; universe roam: around 15767
- 2K26 main menu module: https://raw.githubusercontent.com/mhvnsnt/Bannon/main/src/modules/BANNON_MENU_2K26.js

## 2. BANNON universe, GM, season and show docs and engines
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-universe-sim.js
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-gm-season-engine.js
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-universe-gm-rosters-shows.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-2k26-show-universe-island.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-career-gm-universe-100.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-audit-lane-c-animations-audio-ui-island-story-mygm-universe.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/app/src/main/cpp/universe/GMModeBookingMath.cpp
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/app/src/main/cpp/universe/GMModeBookingMath.h
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/modes/wwe2k26-universe-data.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/2k26-decoded-tables/pull-tiers/GMMode_stars.jsfb.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/2k26-decoded-tables/pull-tiers/GMMode_DCGs_StarPhrases.jsfb.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/2k26-decoded-tables/pull-tiers/Universe_DataTables_UniverseData.jsfb.json

## 3. 2K26 universe menu layouts (decoded UI projects: screen order, panels, options)
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/2K24_Pause_RivalryOutcomes.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/SelfPromo_HUD_objective_notifications.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_ChampMatchType.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_DraftBoard.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_DraftSelection.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_Extended_Warning_Overlay.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_MITBCashInTypeSelect.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_MutliChoice_01a.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_PostDraft.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_RivalryStory.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_RivalryStory_OverlayGrid.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_ShowControl.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_WatchMode_PostMatch.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_edit_superstar_attributes.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_edit_superstar_hit_point_ratio.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/Universe_edit_superstar_payback.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_edit_superstar_allies_enemies.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_edit_superstar_personality.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_edit_superstars_main_manager.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_pop_up_variable_length.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_rival_action_select_category.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_rival_actions.jsfb.dump.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/reference/wwe2k26/bf03-jsfb/decoded/UI/Projects/2K23_Universe/universe_toggle_mystery_opponents.jsfb.dump.json

## 4. God Within mode (owner's own canon and data)
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/app/src/main/cpp/universe/GodWithinConsequenceAI.cpp
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/app/src/main/cpp/universe/GodWithinConsequenceAI.h
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/devilwithin.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island-files.txt
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/characters.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/dialogue-dcs.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/locations.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/public-guide.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/quests-dcs.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/registries.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/island/rewards-matches.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/roam-combat.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/storylines.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/we-v180-moves.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/assets/data/godwithin/we-v180.json
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/canon/godwithin/GOD_WITHIN_mode.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/canon/godwithin/noncanon_roster.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/canon/godwithin/numbered_roster.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/canon/godwithin/ontology_skill_tree.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/GODWITHIN-ISLAND-CONTENT.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/GOD_WITHIN_ROSTER_SELECT.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/GOD_WITHIN_SAVE_FORMAT.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/GOD_WITHIN_WE_DEVILWITHIN.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/GOD_WITHIN_mode.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/bannon-godwithin-island.js
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/ENCODING_NOTE.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/INVENTORY.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/PROVENANCE.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/WORKLOG.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/sources/bethesda/xedit/.github/ISSUE_TEMPLATE/bug_report.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/sources/bethesda/xedit/README.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/sources/bethesda/xedit/modgroups.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/sources/bethesda/xedit/whatsnew.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/INVENTORY.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/PROVENANCE.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/WORKLOG.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/IngoHHacks_SWEAR/README.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_devilwithin-coop/DevilWithin.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_devilwithin-coop/README.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_devilwithin-coop/coop.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_devilwithin-coop/tools/dw_dev_texts_readme.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_tekken5-recomp/README.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_tekken5-recomp/bugs.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/MrPrinceYL_tekken5-recomp/plan.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/devilwithin/DEVIL_WITHIN_CONTENT.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/we-decompile/RECOVERY-2026-12-05.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/docs/godwithin-sources/we-devilwithin/sources/we-decompile/v1.8.0-changelog.md
- https://raw.githubusercontent.com/mhvnsnt/Bannon/main/Off%20The%20Top%20Rope%20Book%207_%20The%20God%20Within%20%28Act%203.5%20%26%20New%20Game%20Plus%29.txt

## 5. Overgrowth open-source code (physics, movement, combat, AI). Code only, Apache-2.0; no Overgrowth art or levels
- license: https://raw.githubusercontent.com/WolfireGames/overgrowth/main/LICENSE
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Data/Scripts/aschar.as
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Data/Scripts/aschar_aux.as
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Data/Scripts/playercontrol.as
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Data/Scripts/enemycontrol.as
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Data/Scripts/situationawareness.as
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Source/Objects/movementobject.cpp
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Source/Physics/bulletworld.cpp
- https://raw.githubusercontent.com/WolfireGames/overgrowth/main/Source/Graphics/skeleton.cpp
