# Commentary specific contexts — 2026-12-23

Owner yes: run Bannon code anyway in comm-context clone on `91e141b`.

## Wired
- Generic 12 lines: any match (unchanged).
- Title 5 lines (comm_19, 21-24): title matches only (unchanged).
- Specific 29 lines: only when proven context is detected in `MATCH_SETUP`
  (`matchType`/`matchType2k26`/`matchTypeName`/`mode`/`structure`, participant
  and team names) or supplied via `window.BANNON_COMM_CONTEXT`,
  `BANNON_AUDIO_2K26.setCommContext({...})`, or the event call
  `BANNON_AUDIO_2K26.playCommContext(name)`.
  - Match type: mixed_tag comm_4, eight_superstar comm_5,
    mixed_match_challenge comm_6, steel_cage comm_7,
    no_disqualification comm_8, trios comm_18, swap_places comm_20,
    triple_threat comm_32, elimination_chamber comm_34, iron_man comm_35.
  - Team/superstar named in setup: fraxiom 25, fatal_influence 26,
    alpha_academy 27, asuka_kyrie 28, otis_dom 37, brock_lesnar 39,
    rey_mysterio_eddie_guerrero 40, hart_foundation 41, kevin_nash 42,
    nwo 43, los_garza 44, afa_sika 45, islanders 48.
  - Team match only: team_momentum comm_36.
  - Event only: rollins_skywalker comm_11 (Rollins + Skywalker move/flag),
    tag_made comm_16, legends_clash comm_38, hostile_takeover comm_46,
    invasion comm_47.
- Quarantined: comm_10 + comm_12, unclear transcript, no proven context.
  They are in no pool and can never play until re-transcribed/labeled.

## Files
- `src/modules/BANNON_ARENA_2K26.js` (audio module copy that runs live),
  identical block in `BANNON_v150.html`, `index.html`, `public/index.html`
  (module verified verbatim in all three shipped copies).
- `assets/audio/2k26/comm-labels.json`: per-clip `context` /
  `quarantine_reason`, updated pool rule.
- `tools/audio/comm_label_gate.py`: extended gate, extracts the pure
  context block and live-runs it in node (normal/title/cage/chamber/iron
  man/triple/mixed/no-DQ/eight/named teams/pairs/event/rollins cases,
  quarantined lines absent from every pool).

## Gate
See `gate.log`: COMM LABEL GATE PASS, node context tests PASS.
Block syntax check PASS. Baseline note: `scripts/build_web.cjs --check`
already fails on `91e141b` (21 modules on disk absent from manifest),
pre-existing, not caused by this lane; shipped copies patched identically
and verified module-verbatim instead. Zero file deletions.
