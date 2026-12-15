## Rig lane (Dec 14 ~20:00Z)
- Spawn sign-in in this channel dropped (Marq didn't want it; coordinator relay 19:46Z). Savi rounds go through the main chat's session. Don't try Spawn here unless told.
- Pushed 241bca9 to Bannon-game main: top-rope/docs/rig/{RIG_ROUND_BRIEF.md, ACTION_TABLE.json, CHARACTER_RIGS.json, universal_rest.json, k26_universal_bone_maps.json}, top-rope/tools/rig/k26_to_universal.py, top-rope/assets/bundles/anim26/anim26_20_roles.zip (46 clips). LANES.md line 4i, DEV_LOG entry with Marq's words.
- Findings: 0/451 role clips in anim26_01..19; converter matches Savi's clips (0.49 deg / 1.4 mm); Bannon/Brutus/Titan/Viper one mirrored skeleton facing +X (Left bones at +Z); Titan 2.00 m on 1.88 m skeleton (vert-bone 0.238 vs 0.17); Cain/Kiko bind pose differs from node rest; mixamorig bodies centred, soles at -0.94 (Viper -0.90, Titan -1.00).
- Unverified: the 976 docked two-person moves' receiver spot (attacker J_Opponent) needs a still.
- Next: main chat sends brief after round 42; collect before/after stills from Savi's results; post them here.

## 20:08Z
- 370ba0b rebased as 3334a24 and pushed to main (kept both sides of LANES/DEV_LOG conflict; my 4i replaces old 4i). Raw links 200.
- Report sent with % per area. Next: merge anim26_21_base.zip and up from /home/user/work/full/out as each chunk finishes (~6 clips/s, ~75 min total), update brief/dev log per batch.
