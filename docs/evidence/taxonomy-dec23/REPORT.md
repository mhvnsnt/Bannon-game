# Lane Y move taxonomy / IK study
From held animit-move-map (8,321 rows): chokeslam 47, powerbomb 106, swanton 7, 450 11, suplex 276, DDT 129, piledriver 24, spear 42, superkick 57, dive 45, reversal 495, submission 229.
`assets/data/move_taxonomy.json`: per-family variants with motion_id/category/clip_status/sole_user; sole-user = unique, others selectable/interchangeable for all.
IK/targeting envelopes for chokeslam/powerbomb/swanton/450/suplex (grip, lift, apex, receiver rotation, target, contact) — derived from family mechanics, labelled NOT measured joint data; per-clip IK measurement owed as clips decode.
`tools/taxonomy/variation_builder.py`: video/mocap JSON -> variation spec validated vs envelope, status DRAFT_SUGGESTION, owner approval required (no invented canon).
`src/modules/BANNON_REPLAY_LOG.js`: replay log record/all/export for every fired move/reversal/variation.
Gate `tools/taxonomy/taxonomy_gate.py` PASS 9/9.
Honest owed: splice replay log into playable HTML + dispatch hooks, measured IK from decoded clips, video pose-extraction front-end.
— Muse Cape (lane Y)
