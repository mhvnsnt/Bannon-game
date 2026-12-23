// BANNON_ZONING v1.1.0 (2026-12-22, lane H splice) — ring zoning graph +
// transitions, now spliced into the playable HTML via src/modules/manifest.json
// (build_web.cjs) and wired to the existing controls/movement: zone button
// (Fighter.zoneAction ring/apron/floor), push-to-corner climb
// (startClimb -> turnbuckle/middle/top), perch/mid-rope dive and rebound
// springboard vault variants (startDive sb: apron/running/corner/rope-grab/
// inside). The adapter validates + records every transition against the
// 9-zone/23-edge graph, classifies springboards, steps the rope springs on
// rebound, and shows a debug overlay only with ?zoning=1. It does NOT alter
// dive/movement physics: existing DIVE arc + zone clamp still drive motion,
// springboardVelocity is computed/stored as takeoff data (owed: feed arc).
// — Muse Cape (lane H)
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
  // ---- lane H: playable-game adapter (pure helpers + Fighter wraps) ----
  // Game coords: mat zoneY=0, floor zoneY=-1.0668, mat edge 2.98. Zoning
  // coords: matY=1.0, floorY=0. Offset +1.0668 maps floor->0, ring->1.0668,
  // mid-rope airLift 0.95->2.02 (middle_rope), perch 1.85->2.92 (top_rope).
  var GAME_Y_OFFSET = 1.0668;
  function gameZoneOf(f) {
    if (!f) return null;
    var st = f.state || '';
    if (st === 'perch') return 'top_rope';
    if (st === 'midrope') return 'middle_rope';
    if (st === 'ropeperch') return f.ropePerchLevel === 'mid' ? 'middle_rope' : 'top_rope';
    if (st === 'climb' || st === 'ropeclimb') {
      var lift = f.airLift || 0;
      if (lift >= 1.55) return 'top_rope';
      if (lift >= 0.65) return 'middle_rope';
      return 'turnbuckle';
    }
    if (st === 'dive' || st === 'vault') return 'airborne';
    if (st === 'ropelean') return 'rope_lean';
    var ax = Math.abs(f.x || 0), az = Math.abs(f.z || 0);
    if (f.zone === 'APRON') return 'apron';
    if (f.zone === 'FLOOR') return 'floor';
    if (f.zone === 'RING') {
      return (ax > GEO.matHalf - 0.35 && az > GEO.matHalf - 0.35) ? 'corner' : 'ring';
    }
    return zoneAt({ x: f.x || 0, y: (f.zoneY || 0) + (f.airLift || 0) + GAME_Y_OFFSET, z: f.z || 0 });
  }
  function springboardKind(f, sb) {
    if (!sb || !f) return null;
    if (f.zone === 'APRON') return 'apron';
    if (f.state === 'midrope' || f.state === 'ropeperch' || (f.airLift || 0) > 0.45) return 'rope_grab';
    if (Math.abs(f.x || 0) > 2.4 && Math.abs(f.z || 0) > 2.4) return 'corner';
    if (f.running || (f.reboundT || 0) > 0) return 'running';
    return 'inside';
  }
  function validateTransition(from, to) {
    if (!from || !to || from === to) return { from: from, to: to, direct: true, path: from ? [from] : null, ok: true };
    var direct = canTransition(from, to), p = path(from, to);
    return { from: from, to: to, direct: direct, path: p, ok: !!p };
  }
  var transitions = [], lastSpringboard = null;
  var ropes = { north: new Rope('north'), south: new Rope('south'),
                east: new Rope('east'), west: new Rope('west') };
  function recordTransition(f, from, to, kind) {
    if (!from || !to || from === to) return null;
    var v = validateTransition(from, to);
    var rec = { from: from, to: to, kind: kind || null, direct: v.direct,
      path: v.path, ok: v.ok, who: (f && (f.specName || (f.opts && f.opts.name))) || null,
      at: (typeof Date !== 'undefined' ? Date.now() : 0) };
    transitions.push(rec); if (transitions.length > 64) transitions.shift();
    if (f) { f.zoningZone = to; f._zoningLast = rec; }
    return rec;
  }
  function overlayWanted() {
    try { return typeof location !== 'undefined' && /[?&]zoning=1/.test(location.search || ''); }
    catch (e) { return false; }
  }
  var overlayEl = null, lastRopeStep = 0;
  function updateOverlay(f) {
    if (!overlayWanted() || typeof document === 'undefined' || !document.body) return;
    try {
      if (!overlayEl) {
        overlayEl = document.createElement('div');
        overlayEl.id = 'bannon-zoning-overlay';
        overlayEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;' +
          'background:rgba(0,0,0,.78);color:#ffd27a;font:12px monospace;padding:6px 8px;' +
          'border:1px solid #ff7a1a;border-radius:4px;pointer-events:none';
        document.body.appendChild(overlayEl);
      }
      var last = f && f._zoningLast;
      var ropeMax = Math.max(ropes.north.maxDeflection(), ropes.south.maxDeflection(),
        ropes.east.maxDeflection(), ropes.west.maxDeflection());
      overlayEl.textContent = 'ZONING ' + (f ? gameZoneOf(f) : '?') +
        (last ? '  ' + last.from + ' -> ' + last.to + (last.direct ? '' : ' via ' + (last.path || []).join('>')) : '') +
        '  springboard:' + (lastSpringboard ? lastSpringboard.kind : '-') +
        '  rope:' + ropeMax.toFixed(2) + 'm  transitions:' + transitions.length;
    } catch (e) {}
  }
  function stepRopes(dt) {
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (now - lastRopeStep < 8) return; // updateZone runs per fighter; step once/frame-ish
    lastRopeStep = now;
    var h = Math.min(0.05, Math.max(0, dt || 0));
    for (var k in ropes) ropes[k].step(h);
  }
  function ropeImpulseFor(f) {
    var ax = Math.abs(f.x || 0), az = Math.abs(f.z || 0), side, at;
    if (ax >= az) { side = (f.x >= 0 ? 'east' : 'west'); at = ((f.z || 0) / GEO.matHalf + 1) / 2; }
    else { side = (f.z >= 0 ? 'north' : 'south'); at = ((f.x || 0) / GEO.matHalf + 1) / 2; }
    ropes[side].impulse(Math.max(0, Math.min(1, at)), 2.0);
    return side;
  }
  var installed = false;
  function install(FighterCtor) {
    var F = FighterCtor || null;
    if (!F) { try { F = (typeof Fighter !== 'undefined') ? Fighter : null; } catch (e) { F = null; } }
    if (!F || !F.prototype || installed) return installed;
    var P = F.prototype, wrapped = 0;
    function wrap(name, before, after) {
      if (typeof P[name] !== 'function' || P[name].__zoning) return;
      var orig = P[name];
      var fn = function () {
        var ctx = before ? before.apply(this, arguments) : null;
        var r = orig.apply(this, arguments);
        if (after) { try { after.call(this, ctx, r, arguments); } catch (e) {} }
        return r;
      };
      fn.__zoning = true; P[name] = fn; wrapped++;
    }
    wrap('updateZone', function () { return gameZoneOf(this); }, function (from, r, args) {
      stepRopes(args && args[0]);
      var rebound = (this.reboundT || 0) > 0;
      if (rebound && !this._zoningReboundWas) ropeImpulseFor(this);
      this._zoningReboundWas = rebound;
      var to = gameZoneOf(this);
      if (to !== from) recordTransition(this, from, to, 'movement');
      else this.zoningZone = to;
      if (this.isPlayer) updateOverlay(this);
    });
    wrap('zoneAction', function () { return gameZoneOf(this); }, function (from, r) {
      if (r) recordTransition(this, from, gameZoneOf(this), 'zone-button');
    });
    wrap('startClimb', function () { return gameZoneOf(this); }, function (from, r, args) {
      if (r && this.state === 'climb') {
        var target = (args && args[1] === 'mid') ? 'middle_rope' : 'top_rope';
        recordTransition(this, from, target, 'climb');
      }
    });
    wrap('startDive', function (type, sb) {
      return { from: gameZoneOf(this), kind: springboardKind(this, sb), sb: !!sb, type: type };
    }, function (ctx) {
      if (!ctx) return;
      if (ctx.sb && ctx.kind) {
        var dir = { x: this.dir >= 0 ? 1 : -1, z: 0 };
        try { var opp = this.opponent && this.opponent();
          if (opp) { var dx = opp.x - this.x, dz = opp.z - this.z, m = Math.hypot(dx, dz) || 1;
            dir = { x: dx / m, z: dz / m }; } } catch (e) {}
        lastSpringboard = { kind: ctx.kind, from: ctx.from, type: ctx.type,
          takeoff: springboardVelocity(ctx.kind, dir) };
        this._zoningSpringboard = lastSpringboard;
        recordTransition(this, ctx.from, 'airborne', 'springboard:' + ctx.kind);
      } else if (ctx.from === 'top_rope' || ctx.from === 'middle_rope') {
        recordTransition(this, ctx.from, 'airborne', 'dive');
      }
    });
    wrap('exitAerial', function () { return gameZoneOf(this); }, function (from) {
      recordTransition(this, from, gameZoneOf(this), 'climb-down');
    });
    installed = wrapped > 0;
    return installed;
  }
  function selfTest() {
    var fails = [], checks = 0;
    function chk(n, c) { checks++; if (!c) fails.push(n); }
    chk('ring', gameZoneOf({ x: 0, z: 0, zone: 'RING', zoneY: 0 }) === 'ring');
    chk('corner', gameZoneOf({ x: 2.8, z: 2.8, zone: 'RING', zoneY: 0 }) === 'corner');
    chk('apron', gameZoneOf({ x: 3.26, z: 0, zone: 'APRON', zoneY: 0 }) === 'apron');
    chk('floor', gameZoneOf({ x: 3.93, z: 0, zone: 'FLOOR', zoneY: -1.0668 }) === 'floor');
    chk('turnbuckle-climb', gameZoneOf({ x: 2.83, z: 2.83, state: 'climb', airLift: 0.3 }) === 'turnbuckle');
    chk('middle', gameZoneOf({ x: 2.83, z: 2.83, state: 'midrope', airLift: 0.95 }) === 'middle_rope');
    chk('top', gameZoneOf({ x: 2.83, z: 2.83, state: 'perch', airLift: 1.85 }) === 'top_rope');
    chk('airborne-dive', gameZoneOf({ x: 0, z: 0, state: 'dive', airLift: 1.2 }) === 'airborne');
    chk('rope-lean', gameZoneOf({ x: 2.9, z: 0, state: 'ropelean' }) === 'rope_lean');
    chk('sb-apron', springboardKind({ zone: 'APRON', x: 3.26, z: 0 }, true) === 'apron');
    chk('sb-running', springboardKind({ zone: 'RING', x: 2.5, z: 0, reboundT: 0.2 }, true) === 'running');
    chk('sb-corner', springboardKind({ zone: 'RING', x: 2.7, z: 2.7 }, true) === 'corner');
    chk('sb-rope-grab', springboardKind({ zone: 'RING', x: 2.5, z: 0, airLift: 0.8 }, true) === 'rope_grab');
    chk('sb-inside', springboardKind({ zone: 'RING', x: 1, z: 0 }, true) === 'inside');
    chk('sb-none', springboardKind({ zone: 'RING', x: 1, z: 0 }, false) === null);
    chk('direct ring->apron', validateTransition('ring', 'apron').direct);
    chk('no direct floor->top', !validateTransition('floor', 'top_rope').direct);
    chk('path floor->top', validateTransition('floor', 'top_rope').ok);
    chk('path ring->top', (path('ring', 'top_rope') || []).join('>') ===
      'ring>corner>turnbuckle>middle_rope>top_rope');
    return { checks: checks, fails: fails, pass: !fails.length };
  }
  var api = { GEO: GEO, ZONES: ZONES, EDGES: EDGES, zoneAt: zoneAt,
    canTransition: canTransition, path: path, Rope: Rope,
    ballisticStep: ballisticStep, springboardVelocity: springboardVelocity,
    GAME_Y_OFFSET: GAME_Y_OFFSET, gameZoneOf: gameZoneOf,
    springboardKind: springboardKind, validateTransition: validateTransition,
    recordTransition: recordTransition, transitions: transitions, ropes: ropes,
    install: install, selfTest: selfTest,
    get lastSpringboard() { return lastSpringboard; },
    get installed() { return installed; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_ZONING = api;
  try { install(); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
