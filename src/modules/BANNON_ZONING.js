// BANNON_ZONING v1.0.0 (2026-12-22) — ring zoning graph + transitions.
// Geometry calibrated to engine arenaHalf (~2.98m, BANNON_MOVEMENT), NOT
// extracted 2K26 source: Ring_Default.jsfb held in repo is decoded only as
// raw FlatBuffer tables (top-rope/docs/decoded/2k-physics/2k26/), rope
// stiffness is in NO held 2K data file (GAP_LIST_ROPES_VIOLENCE.md).
// Anim refs: assets/data/zoning_anim_refs.json <- animit-move-map.json.
// Physics here is rebuilt (spring rope, ballistic weapon/springboard),
// fed by decoded 2K masses/break settings where held. No 2K source code.
// — Muse Cape (lane D zoning)
(function (root) {
  'use strict';
  var GEO = { matHalf: 2.98, apronHalf: 3.58, matY: 1.0, floorY: 0,
    ropeY: { bottom: 1.45, middle: 1.85, top: 2.25 }, postHalf: 3.05 };
  var ZONES = ['floor','apron','ring','corner','turnbuckle','middle_rope','top_rope','rope_lean','airborne'];
  // edge: [from,to,kind,animRefKey] kind: climb|exit|enter|springboard|dive|whip|fall
  var EDGES = [
    ['ring','apron','exit','ring_to_apron'],['apron','floor','fall','apron_to_floor'],
    ['floor','apron','climb','floor_to_apron'],['apron','ring','enter','apron_to_ring'],
    ['ring','corner','enter','ring_to_turnbuckle'],['corner','turnbuckle','climb','ring_to_turnbuckle'],
    ['turnbuckle','middle_rope','climb','turnbuckle_to_middle_rope'],
    ['middle_rope','top_rope','climb','middle_to_top_rope'],
    ['top_rope','airborne','dive','top_rope_dive'],['middle_rope','airborne','dive','turnbuckle_to_middle_rope'],
    ['ring','rope_lean','whip','whip_to_ropes'],['rope_lean','ring','whip','whip_to_ropes'],
    ['rope_lean','airborne','springboard','springboard_rope_grab'],
    ['apron','airborne','springboard','springboard_inside'],
    ['ring','airborne','springboard','springboard_running'],
    ['corner','airborne','springboard','springboard_corner'],
    ['airborne','ring','fall',null],['airborne','floor','fall',null],['airborne','apron','fall',null],
    ['top_rope','middle_rope','climb','middle_to_top_rope'],['middle_rope','turnbuckle','climb','turnbuckle_to_middle_rope'],
    ['turnbuckle','ring','fall','ring_to_turnbuckle'],['corner','ring','enter',null]
  ];
  function zoneAt(p) { // p:{x,y,z}
    var ax = Math.abs(p.x), az = Math.abs(p.z), r = Math.max(ax, az);
    if (ax > GEO.matHalf - 0.35 && az > GEO.matHalf - 0.35 && r <= GEO.postHalf + 0.2) {
      if (p.y >= GEO.ropeY.top - 0.15) return 'top_rope';
      if (p.y >= GEO.ropeY.middle - 0.15) return 'middle_rope';
      if (p.y > GEO.matY + 0.25) return 'turnbuckle';
      return 'corner';
    }
    if (r <= GEO.matHalf) return p.y > GEO.matY + 0.45 ? 'airborne' : 'ring';
    if (r <= GEO.apronHalf) return p.y >= GEO.matY - 0.2 ? 'apron' : 'floor';
    return p.y > 0.45 ? 'airborne' : 'floor';
  }
  function canTransition(from, to) {
    return EDGES.some(function (e) { return e[0] === from && e[1] === to; });
  }
  function path(from, to) { // BFS over EDGES
    if (from === to) return [from];
    var q = [[from]], seen = {}; seen[from] = 1;
    while (q.length) { var cur = q.shift(), last = cur[cur.length - 1];
      for (var i = 0; i < EDGES.length; i++) if (EDGES[i][0] === last && !seen[EDGES[i][1]]) {
        var nxt = cur.concat(EDGES[i][1]); if (EDGES[i][1] === to) return nxt;
        seen[EDGES[i][1]] = 1; q.push(nxt); } }
    return null;
  }
  // Rebuilt rope: 17-node chain/side (measured kit, GAP_LIST), spring+wave.
  function Rope(side) { this.side = side; this.nodes = [];
    for (var i = 0; i < 17; i++) this.nodes.push({ d: 0, v: 0 }); }
  Rope.prototype.impulse = function (at, amount) { // at 0..1 along rope
    var c = Math.round(at * 16);
    for (var i = 0; i < 17; i++) this.nodes[i].v += amount * Math.max(0, 1 - Math.abs(i - c) / 5); };
  Rope.prototype.step = function (dt) { var k = 90, damp = 2.2, wave = 140; // calibrated, not extracted
    var prev = this.nodes.map(function (n) { return n.d; });
    for (var i = 1; i < 16; i++) { var n = this.nodes[i];
      var a = -k * n.d - damp * n.v + wave * (prev[i-1] - 2*prev[i] + prev[i+1]);
      n.v += a * dt; n.d += n.v * dt; } };
  Rope.prototype.maxDeflection = function () {
    return Math.max.apply(null, this.nodes.map(function (n) { return Math.abs(n.d); })); };
  // Rebuilt ballistic body/weapon: gravity, zone floor heights, bounce by mass class.
  function ballisticStep(s, dt) { s.vy -= 9.81 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += (s.vz || 0) * dt;
    var r = Math.max(Math.abs(s.x), Math.abs(s.z));
    var ground = r <= GEO.apronHalf ? GEO.matY : GEO.floorY;
    if (s.y < ground) { s.y = ground; s.vy = Math.abs(s.vy) > 1.2 ? -s.vy * (s.restitution || 0.25) : 0;
      s.vx *= 0.7; s.landed = zoneAt(s); } return s; }
  function springboardVelocity(kind, dir) { // takeoff velocities, m/s, rebuilt tuning
    var V = { running: [4.2, 3.4], corner: [3.0, 4.0], apron: [3.6, 3.8], rope_grab: [2.6, 3.2], inside: [3.2, 3.6] };
    var v = V[kind] || V.inside; return { vx: dir.x * v[0], vy: v[1], vz: dir.z * v[0] }; }
  var api = { GEO: GEO, ZONES: ZONES, EDGES: EDGES, zoneAt: zoneAt,
    canTransition: canTransition, path: path, Rope: Rope,
    ballisticStep: ballisticStep, springboardVelocity: springboardVelocity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_ZONING = api;
})(typeof window !== 'undefined' ? window : globalThis);
