// BANNON lane AT: cross-game/pack moves organized into WWE 2K26 positions.
// Registry: assets/data/crossgame_2k26_positions.json (3246 entries).
// Create-a-moveset + moveset previewer filter by position/source; actual 3D rigs only.
// — Muse Cape (lane AT)
(function (root) {
  "use strict";
  var POSITIONS = ["strike_light_front","strike_heavy_front","strike_back","strike_running",
    "strike_corner","strike_apron","strike_grounded","grapple_front","grapple_back",
    "grapple_corner","grapple_apron","grapple_running","grapple_grounded_head",
    "grapple_grounded_side","grapple_grounded_legs","submission_standing","submission_grounded",
    "dive_top_rope","dive_springboard","dive_apron_floor","corner_top_rope","rope","running",
    "carry","weapon","tag_double_team","pin","reversal_counter","taunt_entrance",
    "movement_reaction","special_system","moveset_set"];
  function entries(reg) { return (reg && reg.entries) || []; }
  function byPosition(reg, position) {
    return entries(reg).filter(function (e) { return e.position_2k26 === position; });
  }
  function bySource(reg, sourceGame) {
    return entries(reg).filter(function (e) { return e.source_game === sourceGame; });
  }
  function menu(reg) { // create-a-moveset/previewer menu tree, empty positions kept visible
    return POSITIONS.map(function (p) {
      var list = byPosition(reg, p);
      return { position: p, count: list.length,
        clipHeld: list.filter(function (e) { return e.clip_held; }).length, entries: list };
    });
  }
  function resolve(reg, slot) {
    var hit = entries(reg).filter(function (e) { return e.slot === slot; })[0];
    return hit || null;
  }
  var api = { POSITIONS: POSITIONS, byPosition: byPosition, bySource: bySource,
    menu: menu, resolve: resolve, REGISTRY: "assets/data/crossgame_2k26_positions.json" };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BANNON_2K26_POSITIONS = api;
})(typeof window !== "undefined" ? window : globalThis);
