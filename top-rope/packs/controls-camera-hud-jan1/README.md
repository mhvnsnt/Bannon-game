# Top Rope controls / camera / HUD pack — Lane 3/5, Jan 1 2027

Owner order Jan 1 2027: get it done and working 100%. Locked design: ALL WWE 2K26
controls+everything = base, HIS controls/physics/extras built ON TOP of 2K26's controls.
Audit base Bannon-game main d1e49dd40b (pack built on origin/main 2d2a2f2, one manifest
commit ahead, zero deletions).

## What is in the pack
- `01_2K26_BASE_CONTROLS.md` + `controls_2k26_base.json` — 126 sourced base rows,
  17 systems (movement/strikes/grapples/defense/specials/pin/submission/carry-drag/ropes-climb/
  weapons/tag/tag-AI/manager/referee/match-context/camera/entrance), Xbox + PS5 + keyboard +
  touch (glass Xbox layout) per row, source named per row, conflicts/unknowns flagged in-row.
- `02_OWNER_LAYER_ON_TOP.md` + `owner_layer.json` — 21 owner-layer rows
  (MOD/ZONE/RUN/APEX/6-button/taunt 4+1/finish slots/dynamic pin/misdirection/jog/cage/carry/
  stun-daze/ground/Shot Caller/Ghoul/reversal-5/version swap/dodge variants/momentum/UI toggle),
  sourced vs PROPOSAL labeled. Jog/misdirection/dynamic-pin = 0 repo-doc rows, proposals for owner word.
- `03_CAMERA_MODULE.md` + `camera_module.js` — hard cam / ringside cuts / third-person RS
  camera (RT+RS rule) / cage nearest-fence fade (walls stay) / director, from held measured+
  bannon parameters, labeled per parameter. Camera module in src was 0 before this.
- `04_HUD_LAYOUTS.md` + `hud_layouts_pack.json` — all 106 catalog layouts
  categorized, base-by-fighters, match overlays, live toggles, element spec. Paths only;
  .jsfb pixel positions 0/106 decoded = named unknown.
- `05_SAVI_WIRING_CHECKLIST.md` — dispatch order, shipped-pad remap table (LB/LT/RT/Y/RS
  currently off 2K26), in-match proof gates.
- `tests/gate.cjs` — runnable gate. `MANIFEST.json` — file hashes.

## Held audit (verified Jan 1)
docs/CONTROLS_SPEC.md held; matrix 156 cells / 152 actions / 13 positions held;
BANNON_CONTROLS_GLASS.js + BANNON_INPUT_2K26.js held (dispatch-level, in-match binding
unproven); HUD catalog 106 layout paths held; camera src 0 (crossgame camera_system.js held).
NOT held: decoded InputSettings (0), keyboard table in repo (0 — now guide-sourced in this pack),
2K26-exact shipped gamepad (remaps named), Jog/misdirection/dynamic-pin (0), .jsfb HUD decode (0/106).

## Ranked next
1. Savi: remap shipped pad to base table + wire dispatch order; in-match video proof per semantic.
2. Owner word: Jog / misdirection / dynamic-pin-picker proposals + MOD pad home + Shot Caller/Ghoul bindings.
3. Decode InputSettings + .jsfb HUD layouts from held 2K26 files (exact values replace guide/tuned).
4. Physical pad + touch device verification run.

— Muse Fringe
