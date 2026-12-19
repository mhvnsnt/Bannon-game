# 2026-12-14 · Controller evidence only
Only this note added. No change to movement or clip selection. Attachment SHA256: 8363c08136ea02d126ba6b3699c738139bdcfd16c9e1b5174df433acdb5474af

MotionAreaData.decoded.json: 410 f0 records; 468 f1 remain opaque. Cross-check target-motions.json against exact area ID and half-open range. Last column is presence in action45 (including source table and override), NOT proof of controller selection.

|Motion|Area|Range matches|Nonmove clips|Action file hashes|
|---|---|---|---|---|
|0|1|True|3||
|1|1|True|3||
|2|1|True|3||
|50|5|True|4|0x5650ECD59002AE53, 0x5650F2D59002B885|
|62|5|True|3||
|63|5|True|3||
|68|5|True|2||
|103|5|True|0||
|141|5|True|41||
|177|15|True|18||
|218|15|True|1|0xAB0BA9D782E66425|
|219|15|True|1||
|230|16|True|2||

GameAnimData.structural.json: leave both tables and root values unnamed. Matching a number in BANNON is not evidence of equivalent meaning. GameplayGroup, MotionParameterGroup and StateMachine findings are report-level only in this six-file ZIP. No runtime import. GameplayData.jsfb and MirrorMoves.jsfb pending; require evidence of field semantics and state selection before changing anything. No verified neutral-turn clips, root flags, turn rates, thresholds, timings or transitions. Motion 177 includes 996E43A29AB6DC76, still rope lean, not neutral.

R53 stands: match owns travel yaw and retreat flag; drive43 advances gait phase across speed bands and suppresses gait root yaw. See handoff53 for BANNON provenance. Sample W → D in game: first bout action 0, yaw −1.167 rad. Smoke check, not a 2K comparison.
