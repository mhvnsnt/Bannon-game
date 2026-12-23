# Lane X gameplay = WWE 2K26 base + owner custom layer (2026-12-23)

## 2K26 base (extract-sourced)
- animit-move-map: 8,321 moves; 530 reversal/counter named; 1,489 sole-user
  unique; 970 signature rows; 769 shared base (>=50 wrestlers); 2,511 in
  no moveset.
- roster_movesets: 689 characters x 439 slots, 450,209 assignments.
  Individual movesets KEPT — dispatch picks the character's own slot clip
  (editor localStorage edits win, per roster file note).

## Wired
- `src/modules/BANNON_GAMEPLAY_2K26.js` spliced dist/index/public parity
  (md5 identical x3), manifest entry after BANNON_CONTROLS_GLASS.
- dispatch(position,input,character): lane-T 2K26 action -> moveset slot
  (13 positions x 6 inputs = 78 cells) -> character clip -> playback via
  window.playClip/playMove (guarded), else lane-T dispatch. Recorded.
- Registry `assets/data/gameplay_2k26_registry.json`: stats, slot map,
  custom layer, reversal pool top-per-category, reversal slots.

## CUSTOM layer explicit (owner controls/inputs WWE doesn't have)
apex_lift_stick, strike_plus, dodge_rev_combined, finisher_satellite,
zone_context, run_mod_pills, camera_stick, taunts_4plus1, stun_daze,
ground_back_fighting, version_swap, selectable_reversals,
create_reversal, momentum_rules, glass_ui — each labelled vs WWE in registry.

## Reversals
8 selectable slots/character (strike/grapple/corner/ground/dive/running/
weapon/springboard), interchangeable from 530-move pool, persisted
localStorage. Create-more: compose entry+escape+counter+followup from
existing anims -> new selectable reversal -> fire -> playback.

## Gate
`tools/gameplay/gameplay_2k26_gate.cjs` **100/100 PASS**: denominators,
custom layer, 78 cells, individual clips differ per character
(AARON_REINER Hurricane Kick vs AGENT_CANUCK FaceGouge), playback fired,
reversal select/create/fire, refusals.

## Honest limits
- Proof is labelled diagram of shipped data/layout, not in-match screenshot.
- In-match animation binding per semantic + device run still owed; clip
  playback forwards to existing handlers when present.
- Held<named extraction gaps unchanged (Oracle/TEX/artifacts).

— Muse Cape (lane X)
