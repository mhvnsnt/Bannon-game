// BANNON_ZONING v1.2.0 (2026-12-22, lane L3) — ring zoning graph +
// transitions, now spliced into the playable HTML via src/modules/manifest.json
// (build_web.cjs) and wired to the existing controls/movement: zone button
// (Fighter.zoneAction ring/apron/floor), push-to-corner climb
// (startClimb -> turnbuckle/middle/top), perch/mid-rope dive and rebound
// springboard vault variants (startDive sb: apron/running/corner/rope-grab/
// inside). The adapter validates + records every transition against the
// 9-zone/23-edge graph, classifies springboards, steps the rope springs on
// rebound, and shows a debug overlay only with ?zoning=1. It does NOT alter
// dive/movement physics: existing DIVE arc + zone clamp still drive motion,
// Lane L3: springboard takeoff velocity now DRIVES the dive — every dive
// (springboard kinds from the takeoff table x rope-coil x sprint, perch/
// mid-rope derived to preserve tuned duration+apex) flies a true ballistic
// parabola integrated in updateAerial, with limited air-steering toward the
// target, apex/landing recorded, airborne->landing transitions gated.
// Rope-grab/lean/climb/perch states join gameZoneOf; apron/corner/inside
// springboards get the missing attack-toward-ropes player input; overlay
// (?zoning=1) shows zone/position/running/takeoff/apex/landing live.
// — Muse Cape (lane L3; lane H splice)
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
    if (st === 'dive' || st === 'vault' || st === 'falling') return 'airborne';
    if (st === 'ropelean' || st === 'ropegrab' || st === 'ropepinned') return 'rope_lean';
    if (st === 'apron') return 'apron';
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
    // lane L3 fix: a held rope-grab launches at airLift 0.20, so the old
    // airLift-only test misclassified every rope-grab springboard 'inside'.
    if (f.state === 'ropegrab' || f.state === 'ropelean' || f.state === 'midrope' ||
        f.state === 'ropeperch' || (f.airLift || 0) > 0.45) return 'rope_grab';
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

  // ---- lane L3: takeoff velocity -> ballistic dive arc ----
  var GRAV = 9.81;
  function ballisticPlan(vy, y0, g) {
    g = g || GRAV;
    var T = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0))) / g;
    return { T: T, apex: y0 + vy * vy / (2 * g), apexT: vy / g, g: g };
  }
  // Rope-grab coil (0..1, held grip) and a genuine sprint feed takeoff:
  // coil scale 0.85..1.15 is the arc scale startRopeSpringboard always
  // intended (it was overwritten by the vault's startDive re-entry).
  function takeoffFor(f, kind, dir) {
    var coil = 0;
    try { coil = Math.max(0, Math.min(1, ((f.ropeGripT || 0) - 0.18) / 0.42)); } catch (e) {}
    var scale = kind === 'rope_grab' ? 0.85 + 0.3 * coil : 1;
    var v = springboardVelocity(kind, dir);
    var vh = Math.hypot(v.vx, v.vz) * scale;
    if (kind === 'running' && (f.runCharge || 0) >= 0.72) vh += 0.4; // sprint springboard
    var m = Math.hypot(dir.x, dir.z) || 1;
    return { vx: dir.x / m * vh, vy: v.vy * scale, vz: dir.z / m * vh, vh: vh, coil: coil };
  }
  // Perch/mid-rope dive: derive (vy,g) so the parabola keeps the tuned
  // airDur and the old parametric apex — same feel, true ballistic shape.
  function derivedTakeoff(f) {
    var y0 = f.aerialFrom.y, T = Math.max(0.2, f.airDur || 0.7), A = f._diveArc || 0.7;
    var apex = 0;
    for (var i = 0; i <= 40; i++) { var u = i / 40;
      apex = Math.max(apex, y0 * (1 - u) + Math.sin(u * Math.PI) * A); }
    var lo = 0, hi = 14;
    for (var k = 0; k < 48; k++) { var vy = (lo + hi) / 2;
      var g = 2 * (y0 + vy * T) / (T * T);
      if (y0 + vy * vy / (2 * g) < apex) lo = vy; else hi = vy; }
    var vy2 = (lo + hi) / 2, g2 = 2 * (y0 + vy2 * T) / (T * T);
    var dx = f.aerialTo.x - f.aerialFrom.x, dz = f.aerialTo.z - f.aerialFrom.z;
    var dist = Math.hypot(dx, dz), vh = dist / T, m = dist || 1;
    return { vx: dx / m * vh, vy: vy2, vz: dz / m * vh, vh: vh, coil: 0, g: g2, T: T, apex: apex };
  }
  var lastLanding = null;
  function armBallistic(f, kind, takeoff) {
    var y0 = Math.max(0, f.aerialFrom.y);
    var plan = takeoff.T ? { T: takeoff.T, apex: takeoff.apex, apexT: takeoff.vy / takeoff.g, g: takeoff.g }
                         : ballisticPlan(takeoff.vy, y0, GRAV);
    f._zoningBallistic = { kind: kind, takeoff: takeoff, y0: y0, t: 0,
      T: plan.T, apex: plan.apex, apexT: plan.apexT, g: plan.g,
      x: f.x, z: f.z, vx: takeoff.vx, vz: takeoff.vz, apexSeen: y0, done: false };
    f.airDur = plan.T;                 // exert/effort + HUD read the real flight time
    f._diveArc = Math.max(0, plan.apex - y0);
    return f._zoningBallistic;
  }
  // One ballistic dive step. Returns true if it owned the frame.
  function stepBallistic(f, dt) {
    var b = f._zoningBallistic;
    if (!b || b.done || f.state !== 'dive') return false;
    var opp = null; try { opp = f.opponent && f.opponent(); } catch (e) {}
    var h = Math.min(0.05, Math.max(0, dt || 0));
    var steps = Math.max(1, Math.ceil(h / (1 / 240))), sh = h / steps;
    for (var i = 0; i < steps; i++) {
      b.t += sh;
      // limited air-steering: rotate horizontal velocity toward the target
      // (exert reachF shortens it — a gassed dive flies short), speed kept.
      if (opp && f.aerialTo && f.aerialFrom) {
        var rf = (f._exertEffort && f._exertEffort.reachF != null) ? f._exertEffort.reachF : 1;
        var tx = f.aerialFrom.x + (opp.x - f.aerialFrom.x) * rf;
        var tz = f.aerialFrom.z + (opp.z - f.aerialFrom.z) * rf;
        var dx = tx - b.x, dz = tz - b.z, dm = Math.hypot(dx, dz);
        var vm = Math.hypot(b.vx, b.vz);
        if (dm > 0.05 && vm > 0.05) {
          var cur = Math.atan2(b.vz, b.vx), want = Math.atan2(dz, dx);
          var diff = want - cur;
          while (diff > Math.PI) diff -= 2 * Math.PI;
          while (diff < -Math.PI) diff += 2 * Math.PI;
          var turn = Math.max(-2.2 * sh, Math.min(2.2 * sh, diff));
          var na = cur + turn;
          b.vx = Math.cos(na) * vm; b.vz = Math.sin(na) * vm;
        }
      }
      b.x += b.vx * sh; b.z += b.vz * sh;
    }
    var y = b.y0 + b.takeoff.vy * b.t - 0.5 * b.g * b.t * b.t; // analytic: apex exact
    b.apexSeen = Math.max(b.apexSeen, y);
    f.x = b.x; f.z = b.z; f.airLift = Math.max(0, y);
    f.airT = Math.min(1, b.t / b.T);
    f.spin = (f.spin || 0) + (f.spinVel || 0) * h;
    var u = b.t / b.T;
    if (u > 0.8 && !(f._exertEffort && f._exertEffort.underRotated)) {
      var kk = Math.min(1, (u - 0.8) / 0.2), TWO = Math.PI * 2;
      f.spin = f.spin + (Math.round(f.spin / TWO) * TWO - f.spin) * kk;
      if (f._airPitch) f._airPitch *= (1 - kk);
    }
    if (Math.abs(b.vx) > 0.01 || Math.abs(b.vz) > 0.01) f.facing = Math.atan2(-b.vz, b.vx);
    var down = opp && opp.isDown && opp.isDown();
    if (opp && u > 0.22 && Math.hypot(opp.x - f.x, opp.z - f.z) < (down ? 1.05 : 0.95)) {
      b.done = true; if (f.diveImpact) f.diveImpact(opp); return true;
    }
    if (y <= 0 || b.t >= b.T) {
      b.done = true; f.airLift = 0;
      if (opp && Math.hypot(opp.x - f.x, opp.z - f.z) < (down ? 1.5 : 1.3)) {
        if (f.diveImpact) f.diveImpact(opp);
      } else if (f.diveCrash) f.diveCrash();
      return true;
    }
    return true;
  }
  function positionOf(f) {
    if (!f) return null;
    var st = f.state || 'idle';
    if (st === 'dive' || st === 'vault') return 'airborne';
    if (st === 'perch' || (st === 'ropeperch' && f.ropePerchLevel === 'top')) return 'top_rope';
    if (st === 'midrope' || st === 'ropeperch') return 'middle_rope';
    if (st === 'climb' || st === 'ropeclimb') return 'climbing';
    if (st === 'ropegrab') return 'rope_grab';
    if (st === 'ropelean' || st === 'ropepinned') return 'rope_lean';
    if (f.grappling) return 'grapple_carry';
    if (st === 'grabbed') return 'grabbed';
    if (st === 'down' || (f.isDown && f.isDown())) return 'down';
    if (f.running) return 'running';
    return gameZoneOf(f);
  }
  // Missing player inputs (2K26 trigger shape): attack while holding TOWARD
  // the ropes/corner/ring from apron, corner, or inside-rope range launches
  // that springboard instead of a plain strike. Pure decision, gated.
  function springboardInput(f, kind, toward) {
    if (!f || !toward || f.ragdoll || f.grappling || f.grabbedBy) return null;
    if (f.state !== 'idle' && f.state !== 'walk') return null;
    if ((f.reboundT || 0) > 0) return null; // rebound path already owns it
    var opp = null; try { opp = f.opponent && f.opponent(); } catch (e) {}
    if (!opp || opp.zone === 'FLOOR') return null;
    var type = kind === 'special' ? 'SPLASH' : kind === 'kick' ? 'DIVING_STOMP'
             : kind === 'jab' ? 'DIVING_ELBOW' : 'CROSSBODY';
    if (f.zone === 'APRON') return { kind: 'apron', type: type };
    if (f.zone !== 'RING') return null;
    if (Math.abs(f.x || 0) > 2.4 && Math.abs(f.z || 0) > 2.4) return { kind: 'corner', type: type };
    var edge = Math.max(Math.abs(f.x || 0), Math.abs(f.z || 0));
    if (edge > GEO.matHalf - 0.55 && !f.running) return { kind: 'inside', type: type };
    return null;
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
      var b = f && f._zoningBallistic;
      overlayEl.textContent = 'ZONING ' + (f ? gameZoneOf(f) : '?') +
        ' pos:' + (f ? positionOf(f) : '?') +
        (f && f.running ? ' RUN rc=' + (f.runCharge || 0).toFixed(2) : '') +
        (f && (f.reboundT || 0) > 0 ? ' REBOUND' : '') +
        (last ? '  ' + last.from + ' -> ' + last.to + (last.direct ? '' : ' via ' + (last.path || []).join('>')) : '') +
        '  sb:' + (lastSpringboard ? lastSpringboard.kind + ' v=' +
          Math.hypot(lastSpringboard.takeoff.vx, lastSpringboard.takeoff.vz).toFixed(1) +
          '/' + lastSpringboard.takeoff.vy.toFixed(1) : '-') +
        (b && !b.done ? '  flight t=' + b.t.toFixed(2) + '/' + b.T.toFixed(2) +
          ' apex=' + b.apex.toFixed(2) + 'm' : '') +
        (lastLanding ? '  landed:' + lastLanding.zone + '/' + lastLanding.result +
          ' apexSeen=' + lastLanding.apexSeen.toFixed(2) : '') +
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
    wrap('zoneAction', function () {
      return { from: gameZoneOf(this),
               opp: (this.grappling && this.grabTarget) ? this.grabTarget : null,
               oppFrom: (this.grappling && this.grabTarget) ? gameZoneOf(this.grabTarget) : null };
    }, function (ctx, r) {
      if (!r || !ctx) return;
      if (ctx.opp && this.deliverFX === 'ringtoss') {
        // whip over the top rope / suplex off the apron: opponent -> floor
        recordTransition(ctx.opp, ctx.oppFrom, 'floor',
          ctx.from === 'apron' ? 'apron-suplex-out' : 'whip-over-top-rope');
      } else recordTransition(this, ctx.from, gameZoneOf(this), 'zone-button');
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
        // vault in-between first; takeoff arms when the dive actually launches
        this._zoningPendingSB = { kind: ctx.kind, from: ctx.from, type: ctx.type,
          coilGripT: this.ropeGripT || 0, runCharge: this.runCharge || 0 };
        var dir0 = { x: this.dir >= 0 ? 1 : -1, z: 0 };
        try { var o0 = this.opponent && this.opponent();
          if (o0) { var dx0 = o0.x - this.x, dz0 = o0.z - this.z, m0 = Math.hypot(dx0, dz0) || 1;
            dir0 = { x: dx0 / m0, z: dz0 / m0 }; } } catch (e) {}
        lastSpringboard = { kind: ctx.kind, from: ctx.from, type: ctx.type,
          takeoff: takeoffFor(this, ctx.kind, dir0) };
        this._zoningSpringboard = lastSpringboard;
        recordTransition(this, ctx.from, 'airborne', 'springboard:' + ctx.kind);
      }
      if (this.state === 'dive' && !ctx.sb &&
          (ctx.from === 'top_rope' || ctx.from === 'middle_rope'))
        recordTransition(this, ctx.from, 'airborne', 'dive');
      if (this.state === 'dive' && this.aerialFrom && this.aerialTo) {
        var pend = this._zoningPendingSB; this._zoningPendingSB = null;
        if (pend) {
          var dir = { x: this.dir >= 0 ? 1 : -1, z: 0 };
          try { var opp = this.opponent && this.opponent();
            if (opp) { var dx = opp.x - this.x, dz = opp.z - this.z, m = Math.hypot(dx, dz) || 1;
              dir = { x: dx / m, z: dz / m }; } } catch (e) {}
          var savedGrip = this.ropeGripT, savedRC = this.runCharge;
          this.ropeGripT = pend.coilGripT; this.runCharge = pend.runCharge;
          var tk = takeoffFor(this, pend.kind, dir);
          this.ropeGripT = savedGrip; this.runCharge = savedRC;
          lastSpringboard = { kind: pend.kind, from: pend.from, type: ctx.type, takeoff: tk };
          this._zoningSpringboard = lastSpringboard;
          armBallistic(this, pend.kind, tk);
        } else {
          armBallistic(this, ctx.from === 'middle_rope' ? 'middle_rope' : 'top_rope',
            derivedTakeoff(this));
        }
      }
    });
    // Ballistic flight owns dive frames; climb/perch/midrope keep orig.
    if (typeof P.updateAerial === 'function' && !P.updateAerial.__zoning) {
      var origUA = P.updateAerial;
      var ua = function (dt) {
        if (this.state === 'dive' && this._zoningBallistic && !this._zoningBallistic.done)
          return stepBallistic(this, dt);
        return origUA.apply(this, arguments);
      };
      ua.__zoning = true; P.updateAerial = ua; wrapped++;
    }
    ['diveImpact', 'diveCrash'].forEach(function (name) {
      wrap(name, function () { return this._zoningBallistic || null; }, function (b) {
        var zone = gameZoneOf(this);
        recordTransition(this, 'airborne', zone, name === 'diveImpact' ? 'dive-impact' : 'dive-crash');
        lastLanding = { zone: zone, result: name === 'diveImpact' ? 'impact' : 'crash',
          kind: b ? b.kind : null, apex: b ? b.apex : null,
          apexSeen: b ? b.apexSeen : (this.airLift || 0),
          flightT: b ? b.t : null, T: b ? b.T : null,
          takeoff: b ? b.takeoff : null };
        this._zoningLastLanding = lastLanding;
        if (this.isPlayer) updateOverlay(this);
      });
    });
    // Rope positions join the graph (defined by the inline rope suite,
    // which runs before this module splices in).
    wrap('startRopeLean', function () { return gameZoneOf(this); }, function (from, r) {
      if (r !== false && this.state === 'ropelean') recordTransition(this, from, 'rope_lean', 'rope-lean');
    });
    wrap('startRopeGrab', function () { return gameZoneOf(this); }, function (from, r) {
      if (r !== false && this.state === 'ropegrab') recordTransition(this, from, 'rope_lean', 'rope-grab');
    });
    wrap('startRopeClimb', function () { return gameZoneOf(this); }, function (from, r, args) {
      if (r) recordTransition(this, from, args && args[0] === 'top' ? 'top_rope' : 'middle_rope', 'rope-climb');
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
    chk('ropegrab zone', gameZoneOf({ x: 2.7, z: 0, state: 'ropegrab', zone: 'RING' }) === 'rope_lean');
    chk('sb rope-grab state', springboardKind({ zone: 'RING', x: 2.7, z: 0, state: 'ropegrab', airLift: 0.2 }, true) === 'rope_grab');
    var plan = ballisticPlan(3.8, 0.85);
    chk('ballistic apex', Math.abs(plan.apex - (0.85 + 3.8 * 3.8 / (2 * GRAV))) < 1e-9);
    chk('ballistic lands y=0', Math.abs(0.85 + 3.8 * plan.T - 0.5 * GRAV * plan.T * plan.T) < 1e-9);
    chk('coil feeds takeoff', takeoffFor({ ropeGripT: 0.6 }, 'rope_grab', { x: 1, z: 0 }).vy >
      takeoffFor({ ropeGripT: 0.2 }, 'rope_grab', { x: 1, z: 0 }).vy);
    chk('sprint feeds takeoff', takeoffFor({ runCharge: 0.9 }, 'running', { x: 1, z: 0 }).vh >
      takeoffFor({ runCharge: 0.2 }, 'running', { x: 1, z: 0 }).vh);
    chk('input apron sb', (springboardInput({ zone: 'APRON', x: 3.26, z: 0, state: 'idle',
      opponent: function () { return { zone: 'RING' }; } }, 'cross', true) || {}).kind === 'apron');
    chk('input none without toward', springboardInput({ zone: 'APRON', x: 3.26, z: 0, state: 'idle',
      opponent: function () { return { zone: 'RING' }; } }, 'cross', false) === null);
    chk('position running', positionOf({ x: 0, z: 0, zone: 'RING', state: 'walk', running: true }) === 'running');
    return { checks: checks, fails: fails, pass: !fails.length };
  }
  var api = { GEO: GEO, ZONES: ZONES, EDGES: EDGES, zoneAt: zoneAt,
    canTransition: canTransition, path: path, Rope: Rope,
    ballisticStep: ballisticStep, springboardVelocity: springboardVelocity,
    GAME_Y_OFFSET: GAME_Y_OFFSET, gameZoneOf: gameZoneOf,
    springboardKind: springboardKind, validateTransition: validateTransition,
    recordTransition: recordTransition, transitions: transitions, ropes: ropes,
    GRAV: GRAV, ballisticPlan: ballisticPlan, takeoffFor: takeoffFor,
    derivedTakeoff: derivedTakeoff, armBallistic: armBallistic,
    stepBallistic: stepBallistic, positionOf: positionOf,
    springboardInput: springboardInput,
    install: install, selfTest: selfTest,
    get lastLanding() { return lastLanding; },
    get lastSpringboard() { return lastSpringboard; },
    get installed() { return installed; } };
  // ?zoning=1 overlay also ticks on its own (menu/preview has no updateZone
  // for the player yet) and the apron/corner/inside springboard input.
  try {
    if (typeof document !== 'undefined' && typeof setInterval !== 'undefined' && overlayWanted()) {
      setInterval(function () {
        var f = null;
        try { f = (typeof fighters !== 'undefined' && fighters) ? fighters[0] : null; } catch (e) {}
        updateOverlay(f);
      }, 250);
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', function (e) {
        try {
          var k = (e.key || '').toLowerCase();
          var kind = k === 'j' ? 'jab' : k === 'k' ? 'cross' : k === 'l' ? 'kick'
                   : k === ' ' ? 'special' : null;
          if (!kind || e.repeat) return;
          if (/input|textarea/i.test((e.target && e.target.tagName) || '')) return;
          var f = (typeof fighters !== 'undefined' && fighters) ? fighters[0] : null;
          if (!f) return;
          // toward = holding a movement key toward ring centre (apron) or
          // toward the nearest rope/corner (inside/corner)
          var kk = (typeof keys !== 'undefined' && keys) ? keys : {};
          var strafe = (kk['d'] || kk['arrowright'] ? 1 : 0) - (kk['a'] || kk['arrowleft'] ? 1 : 0);
          var fwd = (kk['w'] || kk['arrowup'] ? 1 : 0) - (kk['arrowdown'] ? 1 : 0);
          var ca = 0; try { ca = (typeof camAngle !== 'undefined') ? camAngle : 0; } catch (e2) {}
          var mx = strafe * Math.sin(ca) + fwd * -Math.cos(ca);
          var mz = strafe * -Math.cos(ca) + fwd * -Math.sin(ca);
          var toward = false;
          if (f.zone === 'APRON') toward = (mx * -Math.sign(f.x || 1) + mz * -Math.sign(f.z || 1)) > 0.5;
          else toward = (mx * Math.sign(f.x || 1) + mz * Math.sign(f.z || 1)) > 0.5;
          var dec = springboardInput(f, kind, toward);
          if (dec) {
            e.preventDefault(); e.stopImmediatePropagation();
            f.startDive(dec.type, true);
          }
        } catch (err) {}
      }, true);
    }
  } catch (e) {}
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_ZONING = api;
  try { install(); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
