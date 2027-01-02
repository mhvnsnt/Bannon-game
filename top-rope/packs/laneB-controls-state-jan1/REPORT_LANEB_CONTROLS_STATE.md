# Lane B controls/state hard search — Jan 1 2027 — Muse Fringe
Owner: 2K26 stuff definitely in files/mod/decomp, look hard; expansion 19:54 decomps 2K26,25,24 down to 2K20 recent-first, CONTROLS everything matters most, physics some older, AEW Fight Forever other. Older Yuke's-era labelled donor version.

## Verdict plain
Owner is right: the control/state/CPU/reversal/sell tables ARE named in held 2K26 CAK catalogs (bf01 41,298 entries, bf03 7,800 entries, held locally). Most payloads are NOT extracted locally yet — exact id/offset/stored/expanded for every target is in core_extraction_targets.csv (49 core rows) + catalog_targets.csv/json (all category hits). Held payloads decoded structurally: 8 files (held_payloads_manifest.json). No invented labels: jsfb files store no field names, so float semantics stay unproven until Aurora field-schema / extraction + cross-reference.

## Exact found vs zero, per target
| Target | Catalogued in bf01/bf03 | Payload held locally | Decoded semantics |
|---|---|---|---|
| Full control map / InputSettings | NO file literally named InputSettings.jsfb in bf01/bf03 (0). Closest: UI/OunceInputData.jsfb bf01+bf03 (bf03 id6187 off1866934221 stored359 exp532), UI/Projects/option/2K20_input_options.jsfb, 2K22_pause_controller_layout.jsfb, MSC/Global/GamePad/{LightBar,TriggerEffect,Vibration}Data.jsfb, MSC/Global/DefaultOptions.jsfb, Extras_Tile_*_InputSettings.dds (tile art only) | 0 payloads | Guide-sourced 35-action gamepad + 42 keyboard already in Bannon-game top-rope/docs/lane1-jan1/controls_2k26_exact.json; file-decoded InputSettings = 0, plain |
| State eligibility / priorities / timing | MoveData/AttackData.jsfb bf01 id30311 off2888250206 stored245906 exp473392; Roster/MoveSetComboLinkersTable.jsfb id35831 stored2714 exp5304; Roster/InvalidMovesetMoves.jsfb id35828 56B; AI/Tuning/MiniGames/* 8 groups; SharedGameplay/MatchRuleDisplayPriority.jsfb | 0 | 0 — AttackData is the eligibility/priority/timing prime suspect, extract first |
| Combo/grapple breakers | Breaker = input rule (press same type Square/X/O), no breaker table named in catalog (0 named). Combo linkers table above; reversals.clips bank below | 0 | Rule proven by guides 2K22-26 (see VERSION_DONORS) |
| Action-state graph | StateMachine/ 70 bf01 + 20 bf03, all UI/flow/career/create by name; 0 character/locomotion machine named. CharAI behavior tree is the in-match state/decision graph candidate | 0 | Graph = 0 until CharAI_TopNode extracted |
| MirrorMoves | Gameplay/MotionParameter/MirrorMoves.jsfb bf01 id24139 off2756718378 stored460 exp1356. bf03: 0 | 0 | 0 |
| Targeting | 9 bf01 hits, all HUD/camera/prop (target_locator, Target_Indicator prop, StateIDCameraTargets); 0 targeting-logic table named. Manual target = R3, stance L3 (guides) | 0 | Logic likely inside CharAI/GameplayData/AttackData, unproven |
| CPU decision/combo tables | AI/BehaviorTree/CharAI/CharAI_TopNode.jsfb bf01 id1 off3756390 stored1,706,765 exp7,656,016; bf03 id2055 stored1,785,918 exp7,788,856. AI/AIGOSGameObject.jsfb exp64,504. AI/Tuning/MiniGames: AIMiniGameGroup, Ambulance, Casket, ChainWrestling (174/268), Inferno, LadderPrize, Submission, TradingBlows (116/116) | 0 | 0 — biggest single extraction prize for CPU |
| Paired role/offset/hit volumes | Gameplay/CharacterPositioner/{Data,Presets}.jsfb; Animation/Jase/JaseSolution.jsfb; AnimSystem/wwe/wwe.adefs bf01 id616 13,871,381B stored=expanded (uncompressed), bf03 14,016,056B; 77 CaeAdvanced/*.adefs; MoveData/Havok/ConstraintContinue.jsfb | CharacterPositioner bf03 + Jase bf01/bf03 held; wwe.adefs payload 0 locally (adefs-catalog.json held in Bannon clone: CaeAdvanced arguments incl. joint names J_Wrist_L/R etc.) | Structural only, no field names |
| Skin contact/grip markers | 0 native grip-IK/attachment table named in catalog (grip hits are UI controller-grip animations). JaseSolution + CharacterPositioner + adefs joint arguments are adjacent evidence only | Jase/Positioner held | 0 native grip table, plain |
| Reversal windows | Gameplay/Reversal/MajorReversalList.jsfb bf01 id24141 off2756719417 stored285 exp792; MajorReversalLv.jsfb id24142 100/100; Animation/animbanks/ingame/general_purpose/reversals.clips id432 stored53,515,664 exp62,299,576; chain_wrestling.clips, trading_blows.clips | 0 | Windows not decoded; Major/Minor system proven in 2K20 donor (below) |
| Sell/reaction branch tables | MSC/Game/StrikeReaction/BranchMotionGroup.jsfb bf01 id30663 stored9800 exp46728; StrikeReactionsGroup.jsfb id30664 stored10860 exp54056; MoveData/DamageLevelPresets.jsfb 208/208; HPDamagePresets.jsfb stored284 exp876; MSC/Game/cgame/GameGroup.jsfb stored9438 exp74824 | 0 | 0 — BranchMotionGroup is literally the sell branch table by name |
| GameplayData | bf01 id24136 stored80989 exp533856; bf03 id5854 stored80830 exp535628 | BOTH HELD, hash-verified, strings extracted (363/366 long strings: payback/grapple-carry/reversal-limit/damage-level condition text) | Structural: root fields 0,2,3,6; no field names |
| MotionArea/GameAnim | Animation/Data/MotionAreaData.jsfb id599; GameAnimData.jsfb id598 | BOTH HELD; MotionArea 410 area records decoded Dec14; GameAnim angle/blend-like tables, semantics unproven | Partial |

## Held payloads (8, hashes in held_payloads_manifest.json)
GameplayData bf01+bf03, CharacterPositionerData+Presets bf03, JaseSolution bf01+bf03, MotionAreaData, GameAnimData. Strings files included. Bannon-game main tree (24,374 entries, not truncated, checked Jan1 via GitHub API): NO target jsfb payloads on main; only assets/data/input_2k26_matrix.json, src/modules/BANNON_INPUT_2K26.js, controls packs. mhvnsnt/WWE-2k-repo is private (404 unauthenticated) — extracted subsets there could not be re-verified this lane; prior Dec14 reports say bf01 raw/Gameplay held only GameplayData, MirrorMoves not found in searched branches.

## Pre-done tools/projects pulled/verified (web+GitHub, Jan1)
- Aurora Forge (free Stable, Linux x64): CAK Foundry/Explorer, CLIPS Editor, ADEFS, Universal JSFB Editor, field-schema editor (9,062 decoded JSFB table shapes, evidence-backed field names per changelog 4.0.4/4.1.16 — this is the route to name GameplayData/AttackData/CharAI fields). auroraforge.live/changelog.html ; owner already approved running Aurora Jan1, bf02/bf50 catalogued, compressed payload extraction blocked on Windows AuroraCakHelper+oo2core route / Oracle streaming (top-rope-aurora-jan1 report).
- Gorilla Studio github.com/R4veZer0/Gorilla v1.23.0: jsfbLib patching, .cak FDIR inspection, stock path index 321,236 paths / 15 caks, build 27225470. Windows.
- TheLab github.com/Carldvaz/TheLab: textures/arenas/characters, Windows+Steam only, not controls/state.
- PortIT github.com/isMrSUL/PortIT: reads 2K19-2K26 wrestlers (.mcd/.mdl/pac), moveset/body port to SvR2011.
- Pro Wrestling Mods wiki: ARC Tool (all PAC, Oodle/Zlib), CakeTools (2K22-23), Data Editor (POFO/MOVESET/TEAM_INFO), WrestleMINUS (2K19-20 PAC/SHDC/BIN), X-Packer commercial. prowrestlingmods.io/wiki/link/9
- Tribute Move Pack (PWM): custom moves with Move IDs, must update after every game update, packs cannot simply stack — proves moveset/ADEFS editing route exists in community. prowrestlingmods.io/file/20261019021822822
- No public decompilation of 2K20-2K26 executable found in search (0 sources): modding is data-table (jsfb/adefs/clips) + behavior-tree extraction, not source decomp. Plain.

## Extraction order (small first, controls/state)
1. MajorReversalLv 100B, MajorReversalList 285/792, MirrorMoves 460/1356, OunceInputData 359/532, InvalidMovesetMoves 56B, DamageLevelPresets 208B, HPDamagePresets 284/876, AIChainWrestlingGroup 174/268, AITradingBlowsGroup 116B.
2. MoveSetComboLinkersTable 2714/5304, BranchMotionGroup 9800/46728, StrikeReactionsGroup 10860/54056, GameGroup 9438/74824, AIGOSGameObject 6696/64504.
3. AttackData 245906/473392, GameplayData already held, wwe.adefs 13.87MB uncompressed.
4. CharAI_TopNode 1.71MB/7.66MB — CPU graph, decode with Aurora field-schema.
Route: Oracle /data/2k fg-01.bin streaming (bf01/bf03 sparse locally, fg bins 115GB > local free) or Windows AuroraCakHelper+oo2core; Linux Aurora reader cannot decode protected compressed entries (proven Jan1 bf02).

## Zero sources, plain
Decoded InputSettings 0. Character state-machine graph 0. Targeting logic table 0 named. Native grip-IK table 0. Reversal window numbers 0. CPU decision table decoded 0. Public 2K exe decomp 0 found. All exist as catalogued files above except InputSettings/targeting/grip naming — those three may live inside GameplayData/AttackData/CharAI/wwe.adefs under other names, unproven until extraction.

Sign: Muse Fringe
