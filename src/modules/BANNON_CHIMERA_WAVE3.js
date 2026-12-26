/* BANNON_CHIMERA_WAVE3 — Wave 3 (Dec 26): chair / cage / pin rigs + tuning.
   Signed: Muse Fringe.
   Original code + his own material only. No commercial retail assets, code,
   animations, textures, meshes or audio downloaded/copied/added. Systems and
   mechanics behaviour exact, look his: this module drives HIS rig joints
   (Fighter.J), HIS chair weapon item (BANNON_WEAPONS STEEL_CHAIR spawn /
   f._weapon), HIS cage panels (BANNON_CAGE, matchType CAGE) and HIS pin
   count (window.startPin + __pinMods + BANNON_REF). It adds the missing
   state machines on top; it replaces nothing.
   PROTECTED, untouched: Iron Knuckle Punch, Chokeslam, good collar-and-elbow
   segment. Nothing here wraps grapple delivery or strike resolution, and the
   tuning pass explicitly skips grappling/deliver/protected states.
   BROKEN ARCHITECT ARENA: kept exactly as-is, upgrade only (Wave 2 path).
   Cage panels are dented/hidden-by-opacity in place, never replaced. */
(function (root) {
  'use strict';
  if (root.BANNON_CHIMERA_WAVE3) return;

  var PROTECTED_SEGMENTS = Object.freeze([
    'iron-knuckle-punch', 'chokeslam', 'collar-and-elbow-good-segment']);
  var ARENA_UPGRADE_PATH = 'Broken Architect arena kept; upgrade in place only: ' +
    'pad/post meshes, crowd/lighting on existing rainbow crowd, stage/ramp ' +
    'dressing, apron skirt/post art from his own material. No replacement.';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function dist2(a, b) { return Math.hypot((a.x || 0) - (b.x || 0), (a.z || 0) - (b.z || 0)); }
  function fwd(f) { var a = f.facing || 0; return { x: Math.cos(a), z: -Math.sin(a) }; }
  function facingDot(f, o) {
    var dx = (o.x || 0) - (f.x || 0), dz = (o.z || 0) - (f.z || 0), l = Math.hypot(dx, dz) || 1, w = fwd(f);
    return (w.x * dx + w.z * dz) / l;
  }
  function AH() { try { return ARENA_HALF; } catch (e) { return 2.98; } }
  function AHZ() { try { return ARENA_HALF_Z; } catch (e) { return 2.98; } }
  function nameOf(f) { try { return (f.opts && f.opts.name) || (f.who && f.who()) || 'BANNON'; } catch (e) { return 'BANNON'; } }
  function say(a, b) { try { if (typeof announce === 'function') announce(a, b); } catch (e) {} }
  function oppOf(f) { try { return f.opponent && f.opponent(); } catch (e) { return null; } }
  function isDown(f) { return !!f && ((f.isDown && f.isDown()) || f.state === 'down' || f.state === 'pinnedDown'); }
  function hpRatio(f) { return clamp((f.hp != null ? f.hp : 5000) / (f.maxHp || 10000), 0, 1); }
  var events = [];
  function emit(type, data) {
    var e = { type: type }; if (data) for (var k in data) e[k] = data[k];
    events.push(e); if (events.length > 96) events.shift(); return e;
  }

  /* ================= CHAIR SYSTEM =================
     States: ground(folded|open) -> pickup -> carry -> swing(windup/active/
     recover) | block | throw(flight) | setup(open, standing) -> sit |
     conchairto setup (downed head on open chair) -> conchairto swing.
     Grip/contact points are rig-joint targets: both hands on the chair
     frame rails while carrying, seat-back contact while sitting, chair
     face contact plane while blocking/swinging. The logical chair rides
     the existing weapon item when one is held (f._weapon STEEL_CHAIR);
     otherwise it is a logical item at the ringside chair spawn so the
     system works before the heavy GLB demand-loads. */
  var CHAIR = {
    reach: 1.35,            // swing contact range (m, root to root)
    swingDamage: 620,       // hp units on the 10000 scale, before block/dent
    conChairToDamage: 1450,
    throwDamage: 380,
    integrityMax: 120,      // matches BANNON_WEAPONS STEEL_CHAIR integrity
    carrySpeedFactor: 0.82,
    pickupRange: 1.0,
    gripL: { x: 0.34, y: 0.92, z: 0.21 },   // left hand on left frame rail
    gripR: { x: 0.34, y: 0.92, z: -0.21 },  // right hand on right frame rail
    seat: { x: 0, y: 0.46, z: 0 },          // seat pan contact (sit)
    face: { x: 0.52, y: 1.05, z: 0 }        // chair face contact plane (block)
  };
  var chairs = []; // {id,x,z,zone,open,holder,setup,integrity,flight,sitBy,headOn}
  var chairSeq = 0;
  function seedChairs() {
    if (chairs.length) return chairs;
    // Ringside chair spawn mirrors BANNON_WEAPONS SPAWNS STEEL_CHAIR (4.6,0,2.6)
    // plus a second chair so Con-Chair-To (two chairs) is always buildable.
    chairs.push({ id: 'chair' + (++chairSeq), x: 4.6, z: 2.6, zone: 'FLOOR', open: false,
      holder: null, setup: false, integrity: CHAIR.integrityMax, flight: null, sitBy: null, headOn: null });
    chairs.push({ id: 'chair' + (++chairSeq), x: -4.6, z: -2.6, zone: 'FLOOR', open: false,
      holder: null, setup: false, integrity: CHAIR.integrityMax, flight: null, sitBy: null, headOn: null });
    return chairs;
  }
  function w3(f) {
    if (!f._wave3) f._wave3 = { chair: null, chairState: null, swingT: 0, swingHit: false,
      blockChair: false, sitting: false, cage: null, pinRig: null, aiCD: 0, tune: null };
    return f._wave3;
  }
  function nearestChair(f, maxD) {
    seedChairs(); var best = null, bd = maxD || CHAIR.pickupRange;
    chairs.forEach(function (c) {
      if (c.holder || c.flight || c.sitBy) return;
      var d = Math.hypot(c.x - (f.x || 0), c.z - (f.z || 0));
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function chairPickup(f) {
    var s = w3(f); if (s.chair) return { ok: false, reason: 'already holding' };
    var c = nearestChair(f, CHAIR.pickupRange + 0.6);
    // Existing weapon item counts: holding the STEEL_CHAIR GLB item = holding a chair.
    if (!c && f._weapon && f._weapon.key === 'STEEL_CHAIR') {
      seedChairs(); c = chairs.filter(function (x) { return !x.holder; })[0] || null;
      if (c) { c.x = f.x; c.z = f.z; }
    }
    if (!c) return { ok: false, reason: 'no chair in reach' };
    c.holder = f; c.setup = false; c.open = false; c.headOn = null;
    s.chair = c; s.chairState = 'carry'; s.sitting = false;
    emit('chair:pickup', { by: nameOf(f), chair: c.id });
    say('STEEL CHAIR', nameOf(f) + ' has the chair');
    return { ok: true, chair: c.id, state: 'carry' };
  }
  function chairDrop(f) {
    var s = w3(f); if (!s.chair) return { ok: false, reason: 'not holding' };
    var c = s.chair, w = fwd(f);
    c.holder = null; c.x = (f.x || 0) + w.x * 0.55; c.z = (f.z || 0) + w.z * 0.55;
    c.zone = f.zone || 'RING'; c.open = false; c.setup = false;
    s.chair = null; s.chairState = null; s.blockChair = false;
    emit('chair:drop', { by: nameOf(f), chair: c.id });
    return { ok: true, chair: c.id };
  }
  function chairSetup(f) { // open the chair and stand it up in front of you
    var s = w3(f); if (!s.chair) return { ok: false, reason: 'not holding' };
    var c = s.chair, w = fwd(f);
    c.holder = null; c.open = true; c.setup = true;
    c.x = (f.x || 0) + w.x * 0.7; c.z = (f.z || 0) + w.z * 0.7; c.zone = f.zone || 'RING';
    s.chair = null; s.chairState = null;
    emit('chair:setup', { by: nameOf(f), chair: c.id, x: +c.x.toFixed(2), z: +c.z.toFixed(2) });
    say('CHAIR SET UP', nameOf(f));
    return { ok: true, chair: c.id, open: true };
  }
  function chairSit(f) { // sit on a set-up open chair (taunt/rest, stamina back)
    var s = w3(f); seedChairs();
    var c = chairs.filter(function (x) {
      return x.setup && x.open && !x.sitBy && !x.headOn &&
        Math.hypot(x.x - (f.x || 0), x.z - (f.z || 0)) < 0.9;
    })[0];
    if (!c) return { ok: false, reason: 'no set-up chair in reach' };
    c.sitBy = f; s.sitting = true; s.chairState = 'sit';
    f.x = c.x; f.z = c.z;
    emit('chair:sit', { by: nameOf(f), chair: c.id });
    say('TAKING A SEAT', nameOf(f));
    return { ok: true, chair: c.id, seat: CHAIR.seat };
  }
  function chairStand(f) {
    var s = w3(f); seedChairs();
    chairs.forEach(function (c) { if (c.sitBy === f) c.sitBy = null; });
    s.sitting = false; if (s.chairState === 'sit') s.chairState = null;
    return { ok: true };
  }
  // Con-Chair-To setup: a downed opponent's head rests on a set-up open chair.
  function conChairToSetup(f) {
    var o = oppOf(f); seedChairs();
    if (!o || !isDown(o)) return { ok: false, reason: 'opponent not down' };
    var c = chairs.filter(function (x) {
      return x.setup && x.open && !x.sitBy && !x.headOn &&
        Math.hypot(x.x - (o.x || 0), x.z - (o.z || 0)) < 1.3;
    })[0];
    if (!c) return { ok: false, reason: 'no set-up chair by the downed opponent' };
    c.headOn = o; o.x = c.x; o.z = c.z; // head on the seat pan
    emit('chair:conchairto-setup', { by: nameOf(f), victim: nameOf(o), chair: c.id });
    say('CON-CHAIR-TO SET UP', nameOf(o) + ' is in trouble');
    return { ok: true, chair: c.id, victim: nameOf(o) };
  }
  function chairBlock(f, on) {
    var s = w3(f);
    s.blockChair = !!on && !!s.chair;
    if (s.blockChair) s.chairState = 'block';
    else if (s.chairState === 'block') s.chairState = 'carry';
    return { ok: true, blocking: s.blockChair, face: CHAIR.face };
  }
  function applyChairDamage(attacker, victim, base, kind) {
    var vs = victim ? w3(victim) : null;
    var blocked = !!(vs && vs.blockChair && facingDot(victim, attacker) > 0.2);
    var dmg = blocked ? Math.round(base * 0.18) : base;
    if (victim && victim.hp != null) victim.hp = Math.max(0, victim.hp - dmg);
    if (victim && !blocked) { victim.state = hpRatio(victim) < 0.22 ? 'down' : 'stagger'; victim.stateTime = 0; }
    if (blocked && vs.chair) vs.chair.integrity = Math.max(0, vs.chair.integrity - 14);
    emit('chair:hit', { kind: kind, by: nameOf(attacker), victim: victim && nameOf(victim),
      damage: dmg, blocked: blocked });
    return { damage: dmg, blocked: blocked };
  }
  function chairSwing(f) {
    var s = w3(f); if (!s.chair) return { ok: false, reason: 'not holding' };
    if (s.chairState === 'swing') return { ok: false, reason: 'already swinging' };
    s.chairState = 'swing'; s.swingT = 0; s.swingHit = false; s.blockChair = false;
    emit('chair:swing', { by: nameOf(f) });
    return { ok: true, phase: 'windup' };
  }
  // Swing timeline: windup 0-0.22, active 0.22-0.42 (contact window), recover to 0.75.
  function stepChairSwing(f, dt) {
    var s = w3(f); if (s.chairState !== 'swing' || !s.chair) return null;
    s.swingT += dt;
    var o = oppOf(f), result = null;
    if (!s.swingHit && s.swingT >= 0.22 && s.swingT <= 0.42 && o) {
      // Con-Chair-To: victim head on a set-up chair + chair swing = the finish.
      seedChairs();
      var headChair = chairs.filter(function (c) { return c.headOn === o; })[0];
      if (headChair && dist2(f, o) < 1.7) {
        s.swingHit = true;
        result = applyChairDamage(f, o, CHAIR.conChairToDamage, 'con-chair-to');
        result.conChairTo = true;
        headChair.headOn = null; headChair.integrity = Math.max(0, headChair.integrity - 30);
        s.chair.integrity = Math.max(0, s.chair.integrity - 30);
        say('CON-CHAIR-TO!', nameOf(o) + ' is out');
      } else if (!isDown(o) && dist2(f, o) <= CHAIR.reach && facingDot(f, o) > 0.25) {
        s.swingHit = true;
        result = applyChairDamage(f, o, CHAIR.swingDamage, 'swing');
        s.chair.integrity = Math.max(0, s.chair.integrity - (result.blocked ? 18 : 10));
        say(result.blocked ? 'BLOCKED WITH THE CHAIR' : 'CHAIR SHOT!', nameOf(o));
      } else if (isDown(o) && dist2(f, o) <= CHAIR.reach) {
        s.swingHit = true;
        result = applyChairDamage(f, o, Math.round(CHAIR.swingDamage * 0.8), 'downed-swing');
        s.chair.integrity = Math.max(0, s.chair.integrity - 10);
      }
    }
    if (s.swingT >= 0.75) {
      s.chairState = s.chair ? 'carry' : null; s.swingT = 0;
      if (s.chair && s.chair.integrity <= 0) { // bent beyond use: it drops, stays pickupable as wreck
        emit('chair:broken', { chair: s.chair.id });
        chairDrop(f);
      }
    }
    return result;
  }
  function chairThrow(f) {
    var s = w3(f); if (!s.chair) return { ok: false, reason: 'not holding' };
    var c = s.chair, w = fwd(f), o = oppOf(f);
    var tx = o ? o.x : (f.x || 0) + w.x * 3.2, tz = o ? o.z : (f.z || 0) + w.z * 3.2;
    c.holder = null;
    c.flight = { t: 0, dur: 0.55, fromX: f.x || 0, fromZ: f.z || 0, toX: tx, toZ: tz, by: f };
    s.chair = null; s.chairState = null; s.blockChair = false;
    emit('chair:throw', { by: nameOf(f), chair: c.id });
    say('CHAIR THROWN', nameOf(f));
    return { ok: true, chair: c.id, target: { x: tx, z: tz } };
  }
  function stepChairFlights(dt) {
    seedChairs(); var hits = [];
    chairs.forEach(function (c) {
      if (!c.flight) return;
      var fl = c.flight; fl.t += dt;
      var u = clamp(fl.t / fl.dur, 0, 1);
      c.x = fl.fromX + (fl.toX - fl.fromX) * u;
      c.z = fl.fromZ + (fl.toZ - fl.fromZ) * u;
      c.flightY = Math.sin(u * Math.PI) * 1.1 + 0.4; // arc, chest height at contact
      if (u >= 1) {
        var o = fl.by ? oppOf(fl.by) : null;
        var hit = null;
        if (o && !isDown(o) && Math.hypot(c.x - (o.x || 0), c.z - (o.z || 0)) < 0.75) {
          hit = applyChairDamage(fl.by, o, CHAIR.throwDamage, 'throw');
          hits.push(hit);
        }
        c.flight = null; c.flightY = 0; c.open = false; c.setup = false;
        c.integrity = Math.max(0, c.integrity - 8);
        emit('chair:landed', { chair: c.id, hit: !!hit });
      }
    });
    return hits;
  }
  // Pose: hands stay on the frame rails (carry/block/swing), seat contact (sit).
  function poseChair(f) {
    var s = w3(f); if (!f.J) return;
    try {
      if (s.sitting) {
        f.J.pelvis.set(CHAIR.seat.x, CHAIR.seat.y + 0.14, CHAIR.seat.z);
        f.J.chest.set(0.06, 0.98, 0); f.J.head.set(0.08, 1.30, 0);
        f.J.hipL.set(0.30, 0.52, 0.20); f.J.hipR.set(0.30, 0.52, -0.20);
        f.J.knL.set(0.42, 0.30, 0.22); f.J.knR.set(0.42, 0.30, -0.22);
        f.J.ftL.set(0.44, 0.05, 0.24); f.J.ftR.set(0.44, 0.05, -0.24);
        f.J.haL.set(0.10, 0.62, 0.34); f.J.haR.set(0.10, 0.62, -0.34); // hands on seat edges
        return;
      }
      if (!s.chair) return;
      if (s.chairState === 'block') {
        f.J.haL.set(CHAIR.face.x - 0.08, CHAIR.face.y + 0.12, 0.22);
        f.J.haR.set(CHAIR.face.x - 0.08, CHAIR.face.y - 0.28, -0.22);
        f.J.elL.set(0.28, 1.02, 0.30); f.J.elR.set(0.28, 0.86, -0.30);
      } else if (s.chairState === 'swing') {
        var u = clamp(s.swingT / 0.42, 0, 1), arc = Math.sin(u * Math.PI);
        var hx = -0.25 + u * 0.95, hy = 1.55 - arc * 0.55;
        f.J.haL.set(hx, hy + 0.10, 0.20); f.J.haR.set(hx, hy - 0.06, -0.20);
        f.J.elL.set(hx * 0.6, hy - 0.18, 0.30); f.J.elR.set(hx * 0.6, hy - 0.26, -0.30);
        f.J.chest.set(0.10 + arc * 0.16, 1.16, 0);
      } else { // carry: both grips locked on the rails, chair folded at the side-front
        f.J.haL.set(CHAIR.gripL.x, CHAIR.gripL.y, CHAIR.gripL.z);
        f.J.haR.set(CHAIR.gripR.x, CHAIR.gripR.y, CHAIR.gripR.z);
        f.J.elL.set(0.16, 0.96, 0.34); f.J.elR.set(0.16, 0.96, -0.34);
      }
      // keep the held chair item glued to the grip midpoint
      s.chair.x = (f.x || 0) + fwd(f).x * 0.42;
      s.chair.z = (f.z || 0) + fwd(f).z * 0.42;
      s.chair.zone = f.zone || 'RING';
    } catch (e) {}
  }
  function chairPrompt(f) {
    var s = w3(f), o = oppOf(f);
    if (s.sitting) return 'C: STAND UP';
    if (s.chair) {
      seedChairs();
      var headOn = o && chairs.some(function (c) { return c.headOn === o; });
      if (headOn) return 'C: CON-CHAIR-TO!';
      return 'C: CHAIR SWING · X: THROW · hold C: BLOCK · V: SET UP CHAIR';
    }
    if (o && isDown(o)) {
      seedChairs();
      var setupNear = chairs.some(function (c) {
        return c.setup && c.open && Math.hypot(c.x - (o.x || 0), c.z - (o.z || 0)) < 1.3;
      });
      if (setupNear) return 'V: HEAD ON THE CHAIR (CON-CHAIR-TO SETUP)';
    }
    var c = nearestChair(f, CHAIR.pickupRange + 0.6);
    if (c && c.setup) return 'C: PICK UP CHAIR · V: SIT';
    if (c) return 'C: PICK UP STEEL CHAIR';
    return null;
  }
  // AI chair use: fetch when opponent is down/outside, swing in range,
  // block when opponent swings, set up + Con-Chair-To when way ahead.
  function aiChair(f, dt) {
    if (!f || f.isPlayer) return null;
    var s = w3(f), o = oppOf(f); if (!o) return null;
    s.aiCD -= dt; if (s.aiCD > 0) return null;
    if (s.chair) {
      if (w3(o).chairState === 'swing' && dist2(f, o) < 1.8) { chairBlock(f, true); s.aiCD = 0.8; return 'block'; }
      if (s.blockChair) chairBlock(f, false);
      seedChairs();
      if (chairs.some(function (c) { return c.headOn === o; }) && dist2(f, o) < 1.7) {
        chairSwing(f); s.aiCD = 2.5; return 'con-chair-to';
      }
      if (dist2(f, o) <= CHAIR.reach && facingDot(f, o) > 0.2 && Math.random() < 0.75) {
        chairSwing(f); s.aiCD = 2.2; return 'swing';
      }
      if (isDown(o) && hpRatio(o) < 0.35 && Math.random() < 0.3) { chairSetup(f); s.aiCD = 1.5; return 'setup'; }
      s.aiCD = 0.5; return null;
    }
    if ((isDown(o) || o.zone === 'FLOOR') && nearestChair(f, CHAIR.pickupRange + 0.6) && Math.random() < 0.6) {
      chairPickup(f); s.aiCD = 1.5; return 'pickup';
    }
    if (isDown(o) && !s.chair) {
      var r = conChairToSetup(f);
      if (r.ok) { s.aiCD = 1.2; return 'conchairto-setup'; }
    }
    s.aiCD = 0.6; return null;
  }

  /* ================= CAGE COMPLETION =================
     BANNON_CAGE already builds 4 panels (door on +Z) for matchType CAGE.
     Wave 3 adds the match: climb (grab -> climb -> top -> descend in/out),
     door (locked; opens when opponent down/stunned long enough or after
     a referee unlock beat; crawl-out escape), escape win condition (both
     feet on the floor outside = win, via declareWinner when present),
     panel dent/break/hole + re-entry through the hole, top-of-cage dive,
     cage grapples (grind, cage slam, door slam, climb pull-down).
     Panel integrity: dent at <=70, bent at <=40, hole/break at 0. */
  var CAGE = {
    height: 2.75, margin: 0.42, doorSide: 'pz',
    panelIntegrityMax: 100, dentAt: 70, bentAt: 40,
    climbRate: 0.55,        // m/s up the mesh
    doorUnlockDownSec: 4,   // opponent down this long near door -> ref opens it
    escapeFloorY: -1.0668
  };
  var cage = null;
  function cageActive() {
    try {
      if (root.MATCH_SETUP && root.MATCH_SETUP.matchType === 'CAGE') return true;
      if (root.BANNON_CAGE && root.BANNON_CAGE.active && root.BANNON_CAGE.active()) return true;
    } catch (e) {}
    return !!cage && cage.forced;
  }
  function cageState(force) {
    if (!cage) {
      cage = { forced: !!force, door: { side: CAGE.doorSide, open: false, locked: true, openT: 0 },
        panels: {}, winner: null, escapeLog: [] };
      ['pz', 'nz', 'px', 'nx'].forEach(function (side) {
        cage.panels[side] = { side: side, integrity: CAGE.panelIntegrityMax, dent: 0, hole: false };
      });
    }
    if (force) cage.forced = true;
    return cage;
  }
  function cageReset() { cage = null; return cageState(false); }
  function panelFor(f) { // nearest panel side by position
    var dx = AH() + CAGE.margin - Math.abs(f.x || 0), dz = AHZ() + CAGE.margin - Math.abs(f.z || 0);
    if (dx <= dz) return (f.x >= 0 ? 'px' : 'nx');
    return (f.z >= 0 ? 'pz' : 'nz');
  }
  function nearPanel(f, range) {
    var dx = AH() + CAGE.margin - Math.abs(f.x || 0), dz = AHZ() + CAGE.margin - Math.abs(f.z || 0);
    return Math.min(dx, dz) < (range || 0.85);
  }
  function insideCage(f) {
    return Math.abs(f.x || 0) < AH() + CAGE.margin && Math.abs(f.z || 0) < AHZ() + CAGE.margin;
  }
  function dentPanel(side, force, by) {
    var cs = cageState(true), p = cs.panels[side];
    if (!p || p.hole) return { ok: false, reason: 'panel already holed' };
    p.integrity = Math.max(0, p.integrity - force);
    p.dent = +(1 - p.integrity / CAGE.panelIntegrityMax).toFixed(3);
    var stage = p.integrity <= 0 ? 'hole' : p.integrity <= CAGE.bentAt ? 'bent'
      : p.integrity <= CAGE.dentAt ? 'dented' : 'scuffed';
    if (stage === 'hole') { p.hole = true; say('THROUGH THE CAGE!', 'the panel gives way'); }
    else if (stage === 'bent') say('CAGE PANEL BENT', side.toUpperCase() + ' wall is giving');
    else if (stage === 'dented') say('CAGE DENTED', side.toUpperCase() + ' wall');
    emit('cage:panel', { side: side, force: force, integrity: p.integrity, stage: stage, by: by && nameOf(by) });
    applyPanelVisual(side, p);
    return { ok: true, side: side, integrity: p.integrity, dent: p.dent, stage: stage, hole: p.hole };
  }
  function applyPanelVisual(side, p) {
    // In-place visual only: push the nearest panel mesh inward by the dent,
    // hole = panel goes translucent. Guarded; logical state is the truth.
    try {
      if (typeof THREE === 'undefined' || typeof scene === 'undefined') return;
      var grp = null;
      scene.traverse(function (o) { if (o.name === 'BANNON_CAGE') grp = o; });
      if (!grp || !grp.children.length) return;
      var order = ['pz', 'nz', 'px', 'nx'], wall = grp.children[order.indexOf(side)];
      if (!wall) return;
      var inward = { pz: [0, -1], nz: [0, 1], px: [-1, 0], nx: [1, 0] }[side];
      wall.position.x += inward[0] * p.dent * 0.06;
      wall.position.z += inward[1] * p.dent * 0.06;
      if (p.hole) wall.traverse(function (o) {
        if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.3; }
      });
    } catch (e) {}
  }
  function cageClimbStart(f) {
    if (!cageActive() && !(cage && cage.forced)) return { ok: false, reason: 'no cage match' };
    if (!nearPanel(f, 0.95)) return { ok: false, reason: 'not at the cage wall' };
    if (isDown(f) || f.grappling || f.grabbedBy) return { ok: false, reason: 'cannot climb now' };
    var s = w3(f);
    s.cage = { phase: 'climb', side: panelFor(f), y: 0.4, outside: !insideCage(f) };
    f.state = 'cageclimb'; f.stateTime = 0;
    emit('cage:climb-start', { by: nameOf(f), side: s.cage.side });
    say('CLIMBING THE CAGE', nameOf(f));
    return { ok: true, side: s.cage.side, phase: 'climb' };
  }
  function stepCageClimb(f, dt, input) {
    var s = w3(f); if (!s.cage) return null;
    var c = s.cage; input = input || {};
    if (c.phase === 'climb') {
      c.y += (input.down ? -1 : 1) * CAGE.climbRate * dt;
      f.airLift = Math.max(0, c.y);
      if (c.y >= CAGE.height) { c.y = CAGE.height; f.airLift = CAGE.height; c.phase = 'top'; f.state = 'cagetop';
        emit('cage:top', { by: nameOf(f), side: c.side }); say('ON TOP OF THE CAGE', nameOf(f)); }
      if (c.y <= 0.05) { s.cage = null; f.airLift = 0; f.state = 'idle'; return { phase: 'bailed' }; }
    } else if (c.phase === 'top') {
      f.airLift = CAGE.height;
      if (input.descendOut || input.descendIn) {
        c.phase = 'descend'; c.outside = !!input.descendOut;
        emit('cage:descend', { by: nameOf(f), outside: c.outside });
      }
    } else if (c.phase === 'descend') {
      c.y -= CAGE.climbRate * 1.25 * dt;
      f.airLift = Math.max(0, c.y);
      // move root to the correct side of the wall as he comes down
      var hx = AH() + CAGE.margin, hz = AHZ() + CAGE.margin, off = c.outside ? 0.55 : -0.55;
      if (c.side === 'px') f.x = hx + off; if (c.side === 'nx') f.x = -hx - off;
      if (c.side === 'pz') f.z = hz + off; if (c.side === 'nz') f.z = -hz - off;
      if (c.y <= 0.05) {
        var escaped = c.outside;
        s.cage = null; f.airLift = 0; f.state = 'idle';
        f.zone = escaped ? 'FLOOR' : 'RING'; f.zoneY = escaped ? CAGE.escapeFloorY : 0;
        if (escaped) return cageEscape(f, 'climb');
        return { phase: 'back-inside' };
      }
    }
    poseCageClimb(f);
    return { phase: c.phase, y: +c.y.toFixed(3) };
  }
  function poseCageClimb(f) {
    var s = w3(f); if (!f.J || !s.cage) return;
    try {
      var y = s.cage.y;
      f.J.pelvis.set(0.18, y + 0.55, 0); f.J.chest.set(0.26, y + 1.05, 0); f.J.head.set(0.30, y + 1.38, 0);
      f.J.haL.set(0.42, y + 1.45, 0.28); f.J.haR.set(0.42, y + 1.18, -0.28); // hands gripping mesh
      f.J.elL.set(0.34, y + 1.10, 0.34); f.J.elR.set(0.34, y + 0.92, -0.34);
      f.J.ftL.set(0.30, y + 0.10, 0.24); f.J.ftR.set(0.30, y - 0.18, -0.24); // toes in the mesh
      f.J.knL.set(0.34, y + 0.34, 0.28); f.J.knR.set(0.34, y + 0.08, -0.28);
    } catch (e) {}
  }
  function cageDoor(f, action) {
    var cs = cageState(true), o = oppOf(f);
    if (action === 'open') {
      var oppDownLong = o && isDown(o) && (o.downTime || o.stateTime || 0) >= CAGE.doorUnlockDownSec;
      var oppOut = o && hpRatio(o) < 0.15 && isDown(o);
      if (cs.door.open) return { ok: false, reason: 'door already open' };
      if (!oppDownLong && !oppOut && !cs.door.unlockedByRef)
        return { ok: false, reason: 'door locked: opponent must stay down ' + CAGE.doorUnlockDownSec + 's' };
      cs.door.open = true; cs.door.locked = false;
      emit('cage:door-open', { by: nameOf(f) }); say('CAGE DOOR OPEN', nameOf(f) + ' can escape');
      return { ok: true, open: true };
    }
    if (action === 'unlock') { // referee unlock beat (AI/ref logic calls this)
      cs.door.unlockedByRef = true; cs.door.locked = false;
      emit('cage:door-unlocked', {}); return { ok: true, locked: false };
    }
    if (action === 'escape') {
      if (!cs.door.open) return { ok: false, reason: 'door is closed' };
      if (panelFor(f) !== CAGE.doorSide || !nearPanel(f, 1.1))
        return { ok: false, reason: 'not at the door' };
      f.z = AHZ() + CAGE.margin + 0.8; f.zone = 'FLOOR'; f.zoneY = CAGE.escapeFloorY;
      return cageEscape(f, 'door');
    }
    if (action === 'slam') return cageGrapple(f, 'door-slam');
    return { ok: false, reason: 'unknown door action' };
  }
  function cageEscape(f, how) {
    var cs = cageState(true);
    if (cs.winner) return { ok: false, reason: 'match already decided', winner: cs.winner };
    cs.winner = nameOf(f);
    cs.escapeLog.push({ by: cs.winner, how: how });
    emit('cage:escape', { by: cs.winner, how: how });
    say('ESCAPED THE CAGE!', cs.winner + ' wins');
    try { if (typeof declareWinner === 'function') declareWinner(f); } catch (e) {}
    try { if (root.declareWinner && root.declareWinner !== declareWinner) root.declareWinner(f); } catch (e) {}
    return { ok: true, escaped: true, how: how, winner: cs.winner };
  }
  // Hole re-entry/exit: a holed panel is a doorway both ways.
  function cageHolePass(f) {
    var cs = cageState(true), side = panelFor(f);
    if (!cs.panels[side].hole) return { ok: false, reason: 'no hole in the ' + side + ' panel' };
    if (!nearPanel(f, 1.0)) return { ok: false, reason: 'not at the hole' };
    var wasInside = insideCage(f), hx = AH() + CAGE.margin, hz = AHZ() + CAGE.margin;
    var off = wasInside ? 0.8 : -0.8;
    if (side === 'px') f.x = hx + off; if (side === 'nx') f.x = -hx - off;
    if (side === 'pz') f.z = hz + off; if (side === 'nz') f.z = -hz - off;
    f.zone = wasInside ? 'FLOOR' : 'RING'; f.zoneY = wasInside ? CAGE.escapeFloorY : 0;
    emit('cage:hole-pass', { by: nameOf(f), side: side, out: wasInside });
    if (wasInside) return cageEscape(f, 'hole');
    return { ok: true, reentered: true, side: side };
  }
  function cageTopDive(f) {
    var s = w3(f);
    if (!s.cage || s.cage.phase !== 'top') return { ok: false, reason: 'not on top of the cage' };
    var o = oppOf(f);
    s.cage = null; f.state = 'dive'; f.stateTime = 0; f.airLift = CAGE.height;
    // Cage-top dive travels: contact tiers are wider than a rope dive
    // (Wave 2 diveContactCheck reach is for the corner, not 2.75 m up).
    var chk = null;
    if (o) {
      var d = dist2(f, o);
      chk = { tier: d < 1.6 ? 'full' : d < 2.6 ? 'partial' : d < 3.4 ? 'glancing' : 'miss',
        damageScale: d < 1.6 ? 1 : d < 2.6 ? 0.7 : d < 3.4 ? 0.4 : 0, dist: +d.toFixed(3) };
    }
    emit('cage:top-dive', { by: nameOf(f), tier: chk && chk.tier });
    say('OFF THE TOP OF THE CAGE!', nameOf(f));
    if (o && chk && chk.tier !== 'miss') {
      var dmg = Math.round(900 * chk.damageScale);
      if (o.hp != null) o.hp = Math.max(0, o.hp - dmg);
      o.state = 'down'; o.stateTime = 0;
      f.state = 'down'; f.airLift = 0; // both men down: the cage dive costs the diver too
      return { ok: true, tier: chk.tier, damage: dmg, bothDown: true };
    }
    f.state = 'down'; f.airLift = 0;
    if (f.hp != null) f.hp = Math.max(0, f.hp - 500); // missed cage dive crash
    return { ok: true, tier: 'miss', crash: true };
  }
  // Cage grapples: grind / cage slam / door slam / climb pull-down.
  function cageGrapple(f, kind) {
    var o = oppOf(f); if (!o) return { ok: false, reason: 'no opponent' };
    var cs = cageState(true);
    if (kind === 'pull-down') {
      var os = w3(o);
      if (!os.cage || os.cage.phase === 'descend') return { ok: false, reason: 'opponent not climbing' };
      if (dist2(f, o) > 1.6) return { ok: false, reason: 'too far to pull him down' };
      var fallY = os.cage.y; os.cage = null; o.airLift = 0;
      o.state = 'down'; o.stateTime = 0;
      var dmg = Math.round(220 + fallY * 260);
      if (o.hp != null) o.hp = Math.max(0, o.hp - dmg);
      emit('cage:pull-down', { by: nameOf(f), victim: nameOf(o), fromY: +fallY.toFixed(2), damage: dmg });
      say('PULLED OFF THE CAGE!', nameOf(o) + ' crashes down');
      return { ok: true, kind: kind, damage: dmg, fromY: +fallY.toFixed(2) };
    }
    if (dist2(f, o) > 1.5) return { ok: false, reason: 'grapple range' };
    var side = panelFor(o);
    if (!nearPanel(o, 1.2)) return { ok: false, reason: 'opponent not at the cage wall' };
    var table = { 'grind': { dmg: 260, dent: 6, label: 'FACE GRIND ON THE CAGE' },
      'cage-slam': { dmg: 520, dent: 22, label: 'SLAMMED INTO THE CAGE' },
      'door-slam': { dmg: 640, dent: 28, label: 'DOOR SLAM' } };
    var row = table[kind]; if (!row) return { ok: false, reason: 'unknown cage grapple' };
    if (kind === 'door-slam' && side !== CAGE.doorSide) return { ok: false, reason: 'door is on the +Z wall' };
    if (o.hp != null) o.hp = Math.max(0, o.hp - row.dmg);
    o.state = hpRatio(o) < 0.2 ? 'down' : 'stagger'; o.stateTime = 0;
    var dent = dentPanel(side, row.dent, f);
    if (kind === 'door-slam' && cs.door.open) { cs.door.open = false; emit('cage:door-slammed-shut', {}); }
    emit('cage:grapple', { kind: kind, by: nameOf(f), victim: nameOf(o), damage: row.dmg, side: side });
    say(row.label, nameOf(o));
    return { ok: true, kind: kind, damage: row.dmg, side: side, panel: dent };
  }
  // Thrown/whipped into a panel: impact dents it (called from tuning step
  // when a fighter's velocity carries him into a wall, and directly).
  function cagePanelImpact(f, speed) {
    if (!nearPanel(f, 0.55)) return null;
    var force = Math.round(clamp((speed || 0) * 9, 0, 45));
    if (force < 8) return null;
    var r = dentPanel(panelFor(f), force, f);
    if (f.hp != null) f.hp = Math.max(0, f.hp - Math.round(force * 7));
    return r;
  }
  function cagePrompt(f) {
    if (!cageActive() && !(cage && cage.forced)) return null;
    var cs = cageState(false), s = w3(f), o = oppOf(f);
    if (s.cage && s.cage.phase === 'top') return 'C: DIVE OFF THE CAGE · V: CLIMB DOWN OUTSIDE (ESCAPE)';
    if (s.cage) return 'CLIMBING… push up/down · opponent can pull you down';
    if (o && w3(o).cage) return 'C: PULL HIM OFF THE CAGE';
    if (cs.door.open && panelFor(f) === CAGE.doorSide && nearPanel(f, 1.1)) return 'V: ESCAPE THROUGH THE DOOR';
    var side = panelFor(f);
    if (cs.panels[side].hole && nearPanel(f, 1.0)) return 'V: THROUGH THE HOLE IN THE CAGE';
    if (nearPanel(f, 0.95)) return 'V: CLIMB THE CAGE · C: CAGE GRAPPLE';
    return 'STEEL CAGE: escape over the top, through the door, or through a broken panel';
  }
  function aiCage(f, dt) {
    if (!f || f.isPlayer || (!cageActive() && !(cage && cage.forced))) return null;
    var s = w3(f), o = oppOf(f); if (!o) return null;
    if (s.cage) { // keep climbing, then out; dive only when desperate/ahead
      if (s.cage.phase === 'top') {
        if (hpRatio(o) < 0.25 && isDown(o) && Math.random() < 0.35) { cageTopDive(f); return 'top-dive'; }
        stepCageClimb(f, dt, { descendOut: true }); return 'descend-out';
      }
      stepCageClimb(f, dt, {}); return 'climb';
    }
    if (w3(o).cage && dist2(f, o) < 1.6) { var r = cageGrapple(f, 'pull-down'); if (r.ok) return 'pull-down'; }
    if (isDown(o) && (o.downTime || o.stateTime || 0) >= CAGE.doorUnlockDownSec && panelFor(f) === CAGE.doorSide) {
      if (cageDoor(f, 'open').ok) return 'door-open';
      if (cageState(false).door.open) { cageDoor(f, 'escape'); return 'door-escape'; }
    }
    if (isDown(o) && nearPanel(f, 0.95) && Math.random() < 0.5) { cageClimbStart(f); return 'climb-start'; }
    if (nearPanel(o, 1.2) && dist2(f, o) < 1.5 && Math.random() < 0.4) {
      cageGrapple(f, Math.random() < 0.5 ? 'cage-slam' : 'grind'); return 'cage-grapple';
    }
    return null;
  }

  /* ================= PIN RIGS =================
     Replaces Wave 2's single pose-offset (one hand nudge) with rig-targeted
     IK-style cover poses per distinct cover. Each rig is a full joint-target
     set for attacker AND victim (shoulder contact pressed to the mat, leg
     hook hand on the victim knee, chest press, feet placement), blended
     with critically-damped smoothing so alignment error is measured, not
     snapped. Referee count timing + referee contact target and kick-out
     leverage (cover x shoulder-contact quality x hp) feed __pinMods. */
  var PIN_RIGS = {
    lateral_press: { label: 'Lateral Press', kick: 1.0, speed: 1.0,
      atk: { pelvis: [0.05, 0.34, 0.30], chest: [0.28, 0.42, 0.16], head: [0.36, 0.46, 0.10],
        haL: [0.30, 0.14, 0.34], haR: [-0.42, 0.34, -0.10], hipL: [-0.10, 0.30, 0.42], hipR: [-0.14, 0.28, -0.02],
        knL: [-0.28, 0.14, 0.44], knR: [-0.30, 0.12, 0.02], ftL: [-0.40, 0.05, 0.46], ftR: [-0.42, 0.05, 0.04] },
      vic: { shL: [0.52, 0.10, 0.24], shR: [0.52, 0.10, -0.24], pelvis: [0, 0.16, 0],
        knL: [-0.48, 0.42, 0.20], knR: [-0.72, 0.14, -0.20], ftL: [-0.78, 0.08, 0.22], ftR: [-1.02, 0.06, -0.22] },
      hook: { hand: 'haR', target: 'knL' }, chestPress: [0.28, 0.40, 0.05] },
    jackknife: { label: 'Jackknife Pin', kick: 0.8, speed: 0.9,
      atk: { pelvis: [-0.52, 0.40, 0], chest: [-0.30, 0.48, 0], head: [-0.18, 0.52, 0],
        haL: [-0.62, 0.30, 0.24], haR: [-0.62, 0.30, -0.24], hipL: [-0.70, 0.36, 0.18], hipR: [-0.70, 0.36, -0.18],
        knL: [-0.88, 0.16, 0.20], knR: [-0.88, 0.16, -0.20], ftL: [-1.02, 0.06, 0.22], ftR: [-1.02, 0.06, -0.22] },
      vic: { shL: [0.52, 0.09, 0.24], shR: [0.52, 0.09, -0.24], pelvis: [0.02, 0.30, 0],
        knL: [-0.38, 0.58, 0.20], knR: [-0.38, 0.58, -0.20], ftL: [-0.62, 0.72, 0.22], ftR: [-0.62, 0.72, -0.22] },
      hook: { hand: 'haL', target: 'knL' }, chestPress: [-0.30, 0.46, 0] },
    bridge_pin: { label: 'Bridge Pin', kick: 0.85, speed: 0.95,
      atk: { pelvis: [0.30, 0.52, 0], chest: [0.16, 0.62, 0], head: [0.42, 0.30, 0],
        haL: [0.48, 0.12, 0.30], haR: [0.48, 0.12, -0.30], hipL: [0.16, 0.48, 0.18], hipR: [0.16, 0.48, -0.18],
        knL: [-0.06, 0.34, 0.20], knR: [-0.06, 0.34, -0.20], ftL: [-0.22, 0.05, 0.22], ftR: [-0.22, 0.05, -0.22] },
      vic: { shL: [0.52, 0.09, 0.24], shR: [0.52, 0.09, -0.24], pelvis: [0, 0.34, 0],
        knL: [-0.44, 0.50, 0.20], knR: [-0.44, 0.50, -0.20], ftL: [-0.70, 0.10, 0.22], ftR: [-0.70, 0.10, -0.22] },
      hook: { hand: 'haL', target: 'knL' }, chestPress: [0.20, 0.55, 0] },
    victory_roll: { label: 'Victory Roll', kick: 0.92, speed: 0.7, hold: 2.2,
      atk: { pelvis: [-0.30, 0.30, 0], chest: [-0.52, 0.24, 0], head: [-0.68, 0.20, 0],
        haL: [-0.44, 0.36, 0.24], haR: [-0.44, 0.36, -0.24], hipL: [-0.16, 0.34, 0.18], hipR: [-0.16, 0.34, -0.18],
        knL: [0.08, 0.20, 0.20], knR: [0.08, 0.20, -0.20], ftL: [0.30, 0.06, 0.22], ftR: [0.30, 0.06, -0.22] },
      vic: { shL: [0.50, 0.10, 0.24], shR: [0.50, 0.10, -0.24], pelvis: [0.10, 0.38, 0],
        knL: [-0.30, 0.62, 0.20], knR: [-0.30, 0.62, -0.20], ftL: [-0.52, 0.50, 0.22], ftR: [-0.52, 0.50, -0.22] },
      hook: { hand: 'haL', target: 'knL' }, chestPress: [-0.40, 0.30, 0] },
    turn_and_cover: { label: 'Turn & Cover', kick: 1.05, speed: 1.05,
      atk: { pelvis: [0.02, 0.36, 0.34], chest: [0.30, 0.44, 0.18], head: [0.40, 0.48, 0.10],
        haL: [0.44, 0.16, 0.30], haR: [-0.36, 0.30, -0.14], hipL: [-0.12, 0.30, 0.44], hipR: [-0.16, 0.28, 0.02],
        knL: [-0.30, 0.14, 0.46], knR: [-0.32, 0.12, 0.04], ftL: [-0.42, 0.05, 0.48], ftR: [-0.44, 0.05, 0.06] },
      vic: { shL: [0.52, 0.10, 0.24], shR: [0.52, 0.10, -0.24], pelvis: [0, 0.17, 0],
        knL: [-0.50, 0.20, 0.20], knR: [-0.74, 0.14, -0.20], ftL: [-0.82, 0.07, 0.22], ftR: [-1.04, 0.06, -0.22] },
      hook: { hand: 'haR', target: 'knL' }, chestPress: [0.30, 0.42, 0.05] },
    feet_on_ropes: { label: 'Feet on the Ropes', kick: 0.55, speed: 0.95, illegal: true,
      atk: { pelvis: [0.10, 0.38, 0.26], chest: [0.34, 0.46, 0.12], head: [0.44, 0.50, 0.06],
        haL: [0.36, 0.14, 0.30], haR: [-0.30, 0.28, -0.12], hipL: [-0.24, 0.52, 0.34], hipR: [-0.24, 0.52, -0.10],
        knL: [-0.52, 0.78, 0.38], knR: [-0.52, 0.78, -0.14], ftL: [-0.78, 0.92, 0.40], ftR: [-0.78, 0.92, -0.16] },
      vic: { shL: [0.52, 0.09, 0.24], shR: [0.52, 0.09, -0.24], pelvis: [0, 0.15, 0],
        knL: [-0.48, 0.18, 0.20], knR: [-0.72, 0.13, -0.20], ftL: [-0.80, 0.07, 0.22], ftR: [-1.02, 0.06, -0.22] },
      hook: { hand: 'haR', target: 'knL' }, chestPress: [0.34, 0.44, 0.02], ropeFeetY: 0.92 },
    one_foot_cocky: { label: 'One-Foot Cover', kick: 1.45, speed: 1.1, cocky: true,
      atk: { pelvis: [0.30, 0.92, 0.42], chest: [0.34, 1.28, 0.42], head: [0.38, 1.58, 0.42],
        haL: [0.20, 1.05, 0.72], haR: [0.20, 1.05, 0.12], hipL: [0.28, 0.88, 0.52], hipR: [0.28, 0.88, 0.32],
        knL: [0.30, 0.48, 0.54], knR: [0.26, 0.62, 0.30], ftL: [0.32, 0.05, 0.56], ftR: [0.28, 0.34, 0.02] },
      vic: { shL: [0.52, 0.10, 0.24], shR: [0.52, 0.10, -0.24], pelvis: [0, 0.16, 0],
        knL: [-0.50, 0.20, 0.20], knR: [-0.74, 0.14, -0.20], ftL: [-0.82, 0.07, 0.22], ftR: [-1.04, 0.06, -0.22] },
      hook: null, chestPress: [0.28, 0.34, 0.02], footOnChest: 'ftR' },
    schoolboy_rollup: { label: 'Schoolboy Roll-Up', kick: 0.9, speed: 0.55, hold: 2.0,
      atk: { pelvis: [-0.44, 0.26, 0], chest: [-0.62, 0.20, 0], head: [-0.78, 0.16, 0],
        haL: [-0.30, 0.34, 0.26], haR: [-0.30, 0.34, -0.26], hipL: [-0.28, 0.30, 0.18], hipR: [-0.28, 0.30, -0.18],
        knL: [-0.02, 0.18, 0.20], knR: [-0.02, 0.18, -0.20], ftL: [0.22, 0.06, 0.22], ftR: [0.22, 0.06, -0.22] },
      vic: { shL: [0.48, 0.10, 0.24], shR: [0.48, 0.10, -0.24], pelvis: [0.16, 0.44, 0],
        knL: [-0.22, 0.66, 0.20], knR: [-0.22, 0.66, -0.20], ftL: [-0.44, 0.54, 0.22], ftR: [-0.44, 0.54, -0.22] },
      hook: { hand: 'haL', target: 'knL' }, chestPress: [-0.50, 0.26, 0] },
    la_magistral: { label: 'La Magistral', kick: 0.85, speed: 0.6, hold: 2.4,
      atk: { pelvis: [0.42, 0.30, 0.18], chest: [0.24, 0.26, 0.10], head: [0.06, 0.22, 0.04],
        haL: [0.50, 0.40, 0.34], haR: [0.36, 0.16, -0.20], hipL: [0.30, 0.34, 0.30], hipR: [0.30, 0.30, -0.02],
        knL: [0.08, 0.22, 0.36], knR: [0.10, 0.16, -0.06], ftL: [-0.14, 0.08, 0.38], ftR: [-0.12, 0.06, -0.08] },
      vic: { shL: [0.50, 0.10, 0.24], shR: [0.50, 0.10, -0.24], pelvis: [0.08, 0.40, 0],
        knL: [-0.34, 0.60, 0.24], knR: [-0.40, 0.44, -0.20], ftL: [-0.56, 0.48, 0.26], ftR: [-0.64, 0.30, -0.22] },
      hook: { hand: 'haL', target: 'knL' }, chestPress: [0.28, 0.32, 0.05] },
    crucifix_rollup: { label: 'Crucifix Pin', kick: 0.95, speed: 0.65, hold: 2.2,
      atk: { pelvis: [0.18, 0.28, 0.44], chest: [0.36, 0.34, 0.30], head: [0.48, 0.38, 0.22],
        haL: [0.52, 0.18, 0.52], haR: [0.52, 0.18, -0.28], hipL: [0.02, 0.30, 0.52], hipR: [-0.06, 0.26, 0.24],
        knL: [-0.20, 0.16, 0.56], knR: [-0.28, 0.12, 0.26], ftL: [-0.34, 0.06, 0.58], ftR: [-0.42, 0.05, 0.28] },
      vic: { shL: [0.52, 0.09, 0.26], shR: [0.52, 0.09, -0.26], pelvis: [0, 0.20, 0],
        knL: [-0.46, 0.34, 0.22], knR: [-0.70, 0.16, -0.20], ftL: [-0.76, 0.10, 0.24], ftR: [-1.00, 0.07, -0.22] },
      hook: { hand: 'haR', target: 'knL' }, chestPress: [0.36, 0.36, 0.08] }
  };
  function pinRigFor(a, v, opts) {
    opts = opts || {};
    var type = opts.type || null, setup = null;
    if (!type) {
      try {
        if (root.BANNON_CHIMERA_WAVE2 && root.BANNON_CHIMERA_WAVE2.computePinSetup) {
          setup = root.BANNON_CHIMERA_WAVE2.computePinSetup(a, v);
          if (setup) type = setup.type;
        }
      } catch (e) {}
    }
    if (!type || !PIN_RIGS[type]) type = 'lateral_press';
    var rig = PIN_RIGS[type];
    // shoulder contact quality: both victim shoulders at/below 0.15 m = full contact
    var shY = Math.max(rig.vic.shL[1], rig.vic.shR[1]);
    var contact = clamp(1 - Math.max(0, shY - 0.09) / 0.12, 0.35, 1);
    var leverage = clamp((1.2 - rig.kick * 0.28) * contact + (1 - hpRatio(v)) * 0.25, 0.3, 1.45);
    return { type: type, label: rig.label, rig: rig, setup: setup,
      kick: +(rig.kick / leverage).toFixed(3), speed: rig.speed, hold: rig.hold || 0,
      illegal: !!rig.illegal, cocky: !!rig.cocky,
      shoulderContact: +contact.toFixed(3), leverage: +leverage.toFixed(3),
      countBeatSec: +(1.5 * rig.speed).toFixed(3),
      refereeTarget: refereeTargetFor(a, v) };
  }
  function refereeTargetFor(a, v) {
    // Referee slides to the shoulder side, kneels, hand slap at mat level:
    // contact point beside the victim's shoulders, clear of both bodies.
    var side = ((a.z || 0) >= (v.z || 0)) ? 1 : -1;
    return { x: +((v.x || 0) + 0.55).toFixed(3), z: +((v.z || 0) + side * 0.95).toFixed(3),
      kneelY: 0.55, slapY: 0.04, side: side };
  }
  // Apply the rig: critically-damped blend of every joint target, measured error.
  function applyPinRig(a, v, dt) {
    var s = w3(a);
    if (!s.pinRig) s.pinRig = pinRigFor(a, v);
    var pr = s.pinRig, rig = pr.rig;
    s.pinT = (s.pinT || 0) + (dt || 0.016);
    var k = 1 - Math.exp(-(dt || 0.016) * 9); // critically damped settle, no snap
    var err = 0, n = 0;
    function blend(fighter, targets) {
      if (!fighter || !fighter.J) return;
      for (var j in targets) {
        var joint = fighter.J[j]; if (!joint || !joint.set) continue;
        var t = targets[j];
        var cur = joint._w3 || [t[0], t[1] + 0.35, t[2]]; // start above, settle down
        var nx = cur[0] + (t[0] - cur[0]) * k, ny = cur[1] + (t[1] - cur[1]) * k, nz = cur[2] + (t[2] - cur[2]) * k;
        joint._w3 = [nx, ny, nz];
        joint.set(nx, ny, nz);
        err += Math.hypot(t[0] - nx, t[1] - ny, t[2] - nz); n++;
      }
    }
    var atkTargets = rig.atk;
    if (rig.hook) { atkTargets = {}; for (var jk in rig.atk) if (jk !== rig.hook.hand) atkTargets[jk] = rig.atk[jk]; }
    blend(a, atkTargets); blend(v, rig.vic);
    // leg-hook hand lands ON the victim knee target (contact, not near it)
    if (rig.hook && a.J && a.J[rig.hook.hand] && rig.vic[rig.hook.target]) {
      var ht = rig.vic[rig.hook.target];
      a.J[rig.hook.hand].set(ht[0] + 0.04, ht[1], ht[2]);
      a.J[rig.hook.hand]._w3 = [ht[0] + 0.04, ht[1], ht[2]];
    }
    pr.alignmentError = n ? +(err / n).toFixed(4) : 0;
    pr.settled = pr.alignmentError < 0.02;
    // referee count timing: beats land on countBeatSec, slap contact each beat
    var beat = Math.floor(s.pinT / pr.countBeatSec);
    if (beat > (s.pinBeat || 0) && beat <= 3) {
      s.pinBeat = beat;
      emit('pin:count-beat', { beat: beat, type: pr.type, referee: pr.refereeTarget });
    }
    return pr;
  }
  function kickOutLeverage(a, v) {
    var pr = w3(a).pinRig || pinRigFor(a, v);
    return { type: pr.type, leverage: pr.leverage, kick: pr.kick,
      shoulderContact: pr.shoulderContact, countBeatSec: pr.countBeatSec };
  }

  /* ================= TUNING PASS (measured) =================
     Conservative, state-gated corrections + metrics. Skips grappling /
     deliver / protected-move states entirely. Each metric is a number the
     gate asserts on; nothing here is a blanket change. */
  var TUNING = {
    facingTurnRate: 7.5,     // rad/s max facing change (targeting smoothness)
    footSlideMax: 0.045,     // m/frame planted-foot drift before correction
    fistGapMax: 0.06,        // m fist-to-target gap tolerated at contact frame
    reactionStiffness: 11,   // hurt-state spring rate (1/s)
    grappleAlignMax: 0.03,   // m/frame root settle cap in pin/grapple alignment
    refereeContactMax: 1.25  // m referee-to-shoulders distance for a clean count
  };
  var metrics = { facingJitter: [], footSlide: [], fistGap: [], reaction: [],
    alignStep: [], refereeDist: [] };
  function pushMetric(k, v) { metrics[k].push(+v.toFixed(4)); if (metrics[k].length > 240) metrics[k].shift(); }
  function metricAvg(k) {
    var a = metrics[k]; if (!a.length) return 0;
    return +(a.reduce(function (s, x) { return s + x; }, 0) / a.length).toFixed(4);
  }
  function isProtectedState(f) {
    if (f.grappling || f.grabbedBy) return true;
    var st = f.state || '';
    if (st === 'deliver' || st === 'grab' || st === 'carry' || st === 'carried') return true;
    var mv = String(f.currentMove || f.moveName || f.grapplePos || '').toUpperCase();
    return mv.indexOf('IRON_KNUCKLE') >= 0 || mv.indexOf('CHOKESLAM') >= 0 || mv.indexOf('COLLAR') >= 0;
  }
  function tuneStep(f, dt) {
    if (!f || isProtectedState(f)) return null;
    dt = clamp(dt || 0.016, 0.001, 0.05);
    var s = w3(f); if (!s.tune) s.tune = { facing: f.facing || 0, px: f.x || 0, pz: f.z || 0,
      ftL: null, ftR: null, hurtT: 0 };
    var t = s.tune, out = {};
    // 1) targeting/mapping smoothness: clamp facing turn rate toward move dir
    if ((f.state === 'idle' || f.state === 'walk' || f.state === 'run') &&
        (f._lastMoveIx || f._lastMoveIz)) {
      var want = Math.atan2(-(f._lastMoveIz || 0), f._lastMoveIx || 0);
      var d = want - (f.facing || 0);
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      var maxTurn = TUNING.facingTurnRate * dt;
      var turn = clamp(d, -maxTurn, maxTurn);
      f.facing = (f.facing || 0) + turn;
      out.facingJitter = Math.abs(d - turn); pushMetric('facingJitter', out.facingJitter);
    }
    // 2) foot slide: planted foot drifting with the root gets a plant offset
    try {
      if (f.J && f.J.ftL && f.J.ftL._w3) {
        var rootDx = (f.x || 0) - t.px, rootDz = (f.z || 0) - t.pz;
        var slide = Math.hypot(rootDx, rootDz);
        if ((f.state === 'idle' || f.state === 'block') && slide > TUNING.footSlideMax) {
          f.x -= rootDx * 0.5; f.z -= rootDz * 0.5; // halve the drift, no snap
          out.footSlideCorrected = +(slide * 0.5).toFixed(4);
        }
        out.footSlide = +slide.toFixed(4); pushMetric('footSlide', slide);
      }
    } catch (e) {}
    t.px = f.x || 0; t.pz = f.z || 0;
    // 3) fist gaps: measure fist-to-opponent gap in strike states (report;
    //    reach assist capped at fistGapMax, never in protected moves)
    try {
      var o = oppOf(f);
      if (o && (f.state === 'attack' || f.state === 'strike') && f.worldJoint) {
        var fist = f.worldJoint('haR') || f.worldJoint('haL');
        if (fist) {
          var gap = Math.hypot(fist.x - (o.x || 0), fist.z - (o.z || 0)) - 0.42;
          out.fistGap = +gap.toFixed(4); pushMetric('fistGap', Math.max(0, gap));
        }
      }
    } catch (e) {}
    // 4) reaction stiffness: hurt/flinch settles with a spring, not a snap
    if (f.state === 'hurt' || f.state === 'flinch' || f.state === 'stagger') {
      t.hurtT += dt;
      var settle = 1 - Math.exp(-TUNING.reactionStiffness * t.hurtT);
      out.reactionSettle = +settle.toFixed(4); pushMetric('reaction', settle);
      if (f.J && f.J.chest && f.J.chest.set && settle < 0.98) {
        var lean = 0.22 * (1 - settle);
        try { f.J.chest.set(lean, 1.14 - lean * 0.4, 0); } catch (e) {}
      }
    } else t.hurtT = 0;
    // 5) grapple/pin alignment: root settle step cap while covering
    if (f.state === 'pinCover' && f._pinTarget) {
      var v = f._pinTarget;
      var dx = (v.x || 0) - (f.x || 0), dz = (v.z || 0) - (f.z || 0);
      var dd = Math.hypot(dx, dz);
      if (dd > 0.55) {
        var step = Math.min(TUNING.grappleAlignMax, dd - 0.55);
        f.x += dx / dd * step; f.z += dz / dd * step;
        out.alignStep = +step.toFixed(4); pushMetric('alignStep', step);
      }
    }
    // 6) referee contact: distance from referee entity to pinned shoulders
    try {
      if (root.BANNON_REF && root.BANNON_REF.state && f.state === 'pinnedDown') {
        var R = root.BANNON_REF.state;
        var rx = R.x != null ? R.x : (R.pos && R.pos.x), rz = R.z != null ? R.z : (R.pos && R.pos.z);
        if (rx != null && rz != null) {
          var rd = Math.hypot(rx - (f.x || 0), rz - (f.z || 0));
          out.refereeDist = +rd.toFixed(3); pushMetric('refereeDist', rd);
          out.refereeContact = rd <= TUNING.refereeContactMax;
        }
      }
    } catch (e) {}
    // cage panel impact from body velocity into a wall
    if (cageActive() || (cage && cage.forced)) {
      var sp = Math.hypot(f.vx || 0, f.vz || 0);
      if (sp > 1.2 && nearPanel(f, 0.55)) cagePanelImpact(f, sp);
    }
    return out;
  }
  function tuningReport() {
    return { facingJitterAvg: metricAvg('facingJitter'), footSlideAvg: metricAvg('footSlide'),
      fistGapAvg: metricAvg('fistGap'), reactionSettleAvg: metricAvg('reaction'),
      alignStepAvg: metricAvg('alignStep'), refereeDistAvg: metricAvg('refereeDist'),
      samples: { facingJitter: metrics.facingJitter.length, footSlide: metrics.footSlide.length,
        fistGap: metrics.fistGap.length, reaction: metrics.reaction.length,
        alignStep: metrics.alignStep.length, refereeDist: metrics.refereeDist.length },
      thresholds: TUNING };
  }

  /* ================= HUD + INPUT + AI + INSTALL ================= */
  var hudEl = null;
  function hudPrompt(f) {
    if (w3(f).cage) return cagePrompt(f);
    return chairPrompt(f) || cagePrompt(f) ||
      (w3(f).pinRig && f.state === 'pinCover'
        ? 'PIN: ' + w3(f).pinRig.label.toUpperCase() + ' · leverage ' + w3(f).pinRig.leverage : null);
  }
  function updateHud(f) {
    if (typeof document === 'undefined' || !document.body || !f || !f.isPlayer) return;
    try {
      if (!hudEl) {
        hudEl = document.createElement('div'); hudEl.id = 'bannon-wave3-hud';
        hudEl.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:82px;z-index:99991;' +
          'background:rgba(10,12,18,.82);color:#ffd9a8;font:700 11px sans-serif;letter-spacing:1px;' +
          'padding:5px 10px;border:1px solid #ff7a1a66;border-radius:6px;pointer-events:none';
        document.body.appendChild(hudEl);
      }
      var txt = hudPrompt(f) || '';
      hudEl.style.display = txt ? 'block' : 'none';
      if (hudEl.textContent !== txt) hudEl.textContent = txt;
    } catch (e) {}
  }
  function playerFighter() {
    try {
      var fs = (typeof fighters !== 'undefined') ? fighters : [];
      for (var i = 0; i < fs.length; i++) if (fs[i] && fs[i].isPlayer) return fs[i];
      return fs[0] || null;
    } catch (e) { return null; }
  }
  // C = chair context (pickup/swing/stand/pull-down), X = throw,
  // V = set-up/sit/conchairto-setup/climb/door/hole. Hold C with chair = block.
  function chairContext(f) {
    var s = w3(f), o = oppOf(f);
    if (s.sitting) return chairStand(f);
    if (o && w3(o).cage && (cageActive() || (cage && cage.forced))) {
      var pd = cageGrapple(f, 'pull-down'); if (pd.ok) return pd;
    }
    if (s.cage && s.cage.phase === 'top') return cageTopDive(f);
    if (s.chair) return chairSwing(f);
    return chairPickup(f);
  }
  function setupContext(f) {
    var s = w3(f), o = oppOf(f);
    if (s.cage && s.cage.phase === 'top') { stepCageClimb(f, 0.016, { descendOut: true }); return { ok: true, descending: 'out' }; }
    if (cageActive() || (cage && cage.forced)) {
      var cs = cageState(false);
      if (cs.door.open && panelFor(f) === CAGE.doorSide && nearPanel(f, 1.1)) return cageDoor(f, 'escape');
      if (cs.panels[panelFor(f)].hole && nearPanel(f, 1.0)) return cageHolePass(f);
      if (!s.chair && nearPanel(f, 0.95) && !nearestChair(f, 0.9)) return cageClimbStart(f);
    }
    if (s.chair) return chairSetup(f);
    if (o && isDown(o)) { var r = conChairToSetup(f); if (r.ok) return r; }
    var sit = chairSit(f); if (sit.ok) return sit;
    if (cageActive() || (cage && cage.forced)) return cageClimbStart(f);
    return { ok: false, reason: 'nothing to set up here' };
  }
  var installed = false, deferredPin = false;
  function installDeferred() {
    if (!deferredPin && typeof root.startPin === 'function' && !root.startPin.__wave3) {
      var origPin = root.startPin;
      var wrapped = function (a, v) {
        try {
          var pr = pinRigFor(a, v);
          w3(a).pinRig = pr; w3(a).pinT = 0; w3(a).pinBeat = 0;
          a._wave3PinRig = pr;
          // leverage feeds the existing count/kick-out numbers; label/illegal
          // from the rig so the cover the player sees is the cover counted.
          // Leverage lock: Wave 2's startPin wrap (inside ours) rewrites
          // __pinMods.kick with its pose-offset number. The rig leverage
          // number must be the one the count reads, so kick is locked
          // after we set it; label/speed stay writable for Wave 2.
          var mods = { label: pr.label, speed: pr.speed, lift: 1, hold: pr.hold,
            illegal: pr.illegal, cocky: pr.cocky, id: 'WAVE3_' + pr.type.toUpperCase() };
          var lockedKick = pr.kick;
          Object.defineProperty(mods, 'kick', { enumerable: true,
            get: function () { return lockedKick; },
            set: function () { /* rig leverage wins over pose-offset kick */ } });
          root.__pinMods = mods;
          emit('pin:rig', { type: pr.type, leverage: pr.leverage, kick: pr.kick });
        } catch (e) {}
        return origPin.apply(this, arguments);
      };
      wrapped.__wave3 = true; root.startPin = wrapped; deferredPin = true;
    }
    return deferredPin;
  }
  function install(FighterCtor) {
    var F = FighterCtor || null;
    if (!F) { try { F = (typeof Fighter !== 'undefined') ? Fighter : null; } catch (e) {} }
    if (!F || !F.prototype || installed) { installDeferred(); return installed; }
    var P = F.prototype;
    if (typeof P.updateZone === 'function' && !P.updateZone.__wave3) {
      var origUZ = P.updateZone;
      var uz = function (dt) {
        var r = origUZ.apply(this, arguments);
        try {
          dt = dt || 0.016;
          stepChairSwing(this, dt);
          if (this.isPlayer || true) stepChairFlights(dt);
          poseChair(this);
          if (w3(this).cage) stepCageClimb(this, dt, this._wave3ClimbInput || {});
          if (w3(this).sitting && this.stamina != null)
            this.stamina = clamp(this.stamina + dt * 6, 0, 100); // seated rest
          tuneStep(this, dt);
          if (!this.isPlayer) { aiChair(this, dt); aiCage(this, dt); }
          updateHud(this);
        } catch (e) {}
        return r;
      };
      uz.__wave3 = true; P.updateZone = uz;
    }
    if (typeof P.posePinCover === 'function' && !P.posePinCover.__wave3) {
      var origPP = P.posePinCover;
      var pp = function (dt) {
        var r = origPP.apply(this, arguments); // base + Wave 2 settle first
        try { if (this._pinTarget) applyPinRig(this, this._pinTarget, dt || 0.016); } catch (e) {}
        return r;
      };
      pp.__wave3 = true; P.posePinCover = pp;
    }
    P.wave3Chair = function () { return chairContext(this); };
    P.wave3Setup = function () { return setupContext(this); };
    P.wave3ThrowChair = function () { return chairThrow(this); };
    P.wave3ClimbCage = function () { return cageClimbStart(this); };
    installed = true;
    installDeferred();
    if (typeof setInterval !== 'undefined') {
      var tries = 0;
      var iv = setInterval(function () { if (installDeferred() || ++tries > 60) clearInterval(iv); }, 250);
    }
    return installed;
  }
  try {
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('keydown', function (e) {
        try {
          if (!e || e.repeat || e.ctrlKey || e.metaKey) return;
          if (/input|textarea/i.test((e.target && e.target.tagName) || '')) return;
          var f = playerFighter(); if (!f) return;
          var k = (e.key || '').toLowerCase();
          if (k === 'c') { if (w3(f).chair && e.shiftKey) chairBlock(f, true); else chairContext(f); }
          else if (k === 'x') chairThrow(f);
          else if (k === 'v') setupContext(f);
        } catch (err) {}
      });
      root.addEventListener('keyup', function (e) {
        try {
          if ((e.key || '').toLowerCase() === 'c') { var f = playerFighter(); if (f) chairBlock(f, false); }
        } catch (err) {}
      });
    }
  } catch (e) {}

  /* ================= SELF TEST (numeric gate) ================= */
  function fakeFighter(o) {
    var J = {};
    ['pelvis','spineLow','spineMid','chest','head','shL','shR','elL','elR','haL','haR',
     'hipL','hipR','knL','knR','ftL','ftR'].forEach(function (j) {
      J[j] = { v: [0, 0, 0], set: function (x, y, z) { this.v = [x, y, z]; } };
    });
    var f = { x: 0, z: 0, zone: 'RING', zoneY: 0, state: 'idle', stateTime: 0, facing: 0,
      hp: 8000, maxHp: 10000, stamina: 90, momentum: 80, J: J, opts: { name: 'TEST' } };
    for (var k in (o || {})) f[k] = o[k];
    f.opponent = function () { return f._opp; };
    f.isDown = function () { return f.state === 'down'; };
    f.who = function () { return f.opts.name; };
    return f;
  }
  function selfTest() {
    var fails = [], checks = 0, nums = {};
    function chk(n, c) { checks++; if (!c) fails.push(n); }
    chk('protected frozen', PROTECTED_SEGMENTS.length === 3 &&
      PROTECTED_SEGMENTS.indexOf('chokeslam') >= 0);
    // chair lifecycle
    chairs.length = 0; seedChairs();
    var a = fakeFighter({ x: 4.6, z: 2.6, zone: 'FLOOR', opts: { name: 'A' } });
    var b = fakeFighter({ x: 4.6, z: 3.6, zone: 'FLOOR', opts: { name: 'B' } });
    a._opp = b; b._opp = a; a.facing = Math.atan2(-(b.z - a.z), b.x - a.x);
    chk('chair pickup', chairPickup(a).ok && w3(a).chairState === 'carry');
    poseChair(a);
    chk('chair grips on rails', Math.abs(a.J.haL.v[2] - CHAIR.gripL.z) < 1e-9 &&
      Math.abs(a.J.haR.v[2] - CHAIR.gripR.z) < 1e-9);
    chk('chair swing starts', chairSwing(a).ok);
    var hpBefore = b.hp, hit = null;
    for (var i = 0; i < 60 && w3(a).chairState === 'swing'; i++) hit = stepChairSwing(a, 1 / 60) || hit;
    chk('chair swing contact damage', b.hp === hpBefore - CHAIR.swingDamage && hit && !hit.blocked);
    nums.swingDamage = hpBefore - b.hp;
    b.state = 'idle'; b.hp = 8000;
    chairPickup(b); // b grabs second chair? b is 1m from spawn2? force: move b to it
    if (!w3(b).chair) { b.x = -4.6; b.z = -2.6; chairPickup(b); }
    b.x = a.x; b.z = a.z + 1.0; b.facing = Math.atan2(-(a.z - b.z), a.x - b.x);
    chairBlock(b, true);
    chairSwing(a); hit = null;
    for (i = 0; i < 60 && w3(a).chairState === 'swing'; i++) hit = stepChairSwing(a, 1 / 60) || hit;
    chk('chair block cuts damage', hit && hit.blocked && hit.damage === Math.round(CHAIR.swingDamage * 0.18));
    nums.blockedDamage = hit && hit.damage;
    chairBlock(b, false);
    chk('chair throw', chairThrow(a).ok);
    for (i = 0; i < 60; i++) stepChairFlights(1 / 60);
    chk('chair throw landed pickupable', chairs.some(function (c) { return !c.holder && !c.flight; }));
    // setup + sit + con-chair-to
    chairs.length = 0; seedChairs();
    a.x = 0; a.z = 0; a.zone = 'RING'; a.facing = 0; a._wave3 = null;
    b.x = 1.4; b.z = 0; b.zone = 'RING'; b.state = 'idle'; b.hp = 8000; b._wave3 = null;
    chairs[0].x = 0.2; chairs[0].z = 0; chairs[1].x = 0.9; chairs[1].z = 0;
    chk('setup chair A', chairPickup(a).ok && chairSetup(a).ok && chairs[0].setup && chairs[0].open);
    chk('sit on set-up chair', chairSit(a).ok && w3(a).sitting);
    poseChair(a);
    chk('sit seat contact', Math.abs(a.J.pelvis.v[1] - (CHAIR.seat.y + 0.14)) < 1e-9);
    chairStand(a);
    b.state = 'down'; b.x = 1.0; b.z = 0;
    chk('conchairto setup head on chair', conChairToSetup(a).ok);
    a.x = 0.9; a.z = 0.4; // beside second chair
    chk('pickup second chair', chairPickup(a).ok);
    a.x = b.x - 0.8; a.z = b.z; a.facing = 0;
    var hpB = b.hp; chairSwing(a); hit = null;
    for (i = 0; i < 60 && w3(a).chairState === 'swing'; i++) hit = stepChairSwing(a, 1 / 60) || hit;
    chk('con-chair-to damage', hit && hit.conChairTo && b.hp === hpB - CHAIR.conChairToDamage);
    nums.conChairToDamage = hpB - b.hp;
    chk('chair HUD prompt', typeof chairPrompt(a) === 'string');
    // cage lifecycle
    cageReset(); cageState(true);
    var c1 = fakeFighter({ x: 0, z: AHZ() + 0.1, zone: 'RING', opts: { name: 'C1' } });
    var c2 = fakeFighter({ x: 0, z: 0, zone: 'RING', state: 'down', stateTime: 6, downTime: 6, opts: { name: 'C2' } });
    c1._opp = c2; c2._opp = c1;
    chk('cage climb starts at wall', cageClimbStart(c1).ok);
    for (i = 0; i < 600 && w3(c1).cage && w3(c1).cage.phase === 'climb'; i++) stepCageClimb(c1, 1 / 60, {});
    chk('cage climb reaches top', w3(c1).cage && w3(c1).cage.phase === 'top' && c1.airLift === CAGE.height);
    var esc = null;
    stepCageClimb(c1, 1 / 60, { descendOut: true });
    for (i = 0; i < 600 && w3(c1).cage; i++) esc = stepCageClimb(c1, 1 / 60, {}) || esc;
    chk('cage escape win by climb', esc && esc.escaped && cageState(false).winner === 'C1');
    cageReset(); cageState(true);
    chk('door locked while opponent up', (function () {
      c2.state = 'idle'; c2.downTime = 0; c2.stateTime = 0;
      return cageDoor(c1, 'open').ok === false; })());
    c2.state = 'down'; c2.downTime = 6; c2.stateTime = 6;
    c1.x = 0; c1.z = AHZ() + 0.1; c1.zone = 'RING';
    chk('door opens after down beat', cageDoor(c1, 'open').ok);
    chk('door escape win', cageDoor(c1, 'escape').escaped === true);
    cageReset(); cageState(true);
    var d1 = dentPanel('px', 35, c1), d2 = dentPanel('px', 35, c1), d3 = dentPanel('px', 40, c1);
    chk('panel dent->bent->hole', d1.stage === 'dented' && d2.stage === 'bent' && d3.hole === true);
    c1.x = AH() + 0.2; c1.z = 0; c1.zone = 'RING';
    chk('hole escape', cageHolePass(c1).escaped === true);
    chk('hole re-entry', cageHolePass(c1).reentered === true);
    cageReset(); cageState(true);
    c1.x = 0; c1.z = AHZ() + 0.1; c1.state = 'idle'; c1._wave3 = null;
    c2.state = 'down'; c2.x = 0; c2.z = AHZ() - 0.4; c2.hp = 8000;
    cageClimbStart(c1);
    for (i = 0; i < 600 && w3(c1).cage && w3(c1).cage.phase === 'climb'; i++) stepCageClimb(c1, 1 / 60, {});
    var dive = cageTopDive(c1);
    chk('top-of-cage dive contact', dive.ok && dive.tier !== 'miss' && dive.bothDown);
    nums.cageDiveDamage = dive.damage;
    c1._wave3 = null; c1.state = 'idle'; c1.x = 0; c1.z = AHZ() + 0.1;
    c2.state = 'idle'; c2.x = 0.5; c2.z = AHZ() + 0.1; c2.hp = 8000; c2._wave3 = null;
    cageClimbStart(c2);
    for (i = 0; i < 120; i++) stepCageClimb(c2, 1 / 60, {});
    c1.x = c2.x - 0.8; c1.z = c2.z;
    var pd = cageGrapple(c1, 'pull-down');
    chk('climb pull-down', pd.ok && c2.state === 'down' && pd.damage > 220);
    nums.pullDownDamage = pd.damage;
    c2.state = 'idle'; c2.x = AH() + 0.1; c2.z = 0; c2.hp = 8000;
    c1.x = c2.x - 0.9; c1.z = 0;
    var slam = cageGrapple(c1, 'cage-slam');
    chk('cage slam dents panel', slam.ok && slam.panel.integrity === 100 - 22);
    // pin rigs: all 10 distinct, shoulder contact, alignment settles
    var types = Object.keys(PIN_RIGS);
    chk('10 pin rigs', types.length === 10);
    var seen = {};
    types.forEach(function (ty) {
      var atk = fakeFighter({ x: 0, z: 0.6, opts: { name: 'P' } });
      var vic = fakeFighter({ x: 0, z: 0, state: 'down', hp: 3000, opts: { name: 'V' } });
      atk._opp = vic; vic._opp = atk; atk._pinTarget = vic;
      w3(atk).pinRig = pinRigFor(atk, vic, { type: ty });
      var pr = null;
      for (var j = 0; j < 180; j++) pr = applyPinRig(atk, vic, 1 / 60);
      seen[ty] = pr.alignmentError;
      chk('pin rig settles ' + ty, pr.settled && pr.alignmentError < 0.02);
      chk('pin shoulder contact ' + ty, pr.shoulderContact >= 0.85 &&
        Math.max(PIN_RIGS[ty].vic.shL[1], PIN_RIGS[ty].vic.shR[1]) <= 0.12);
      if (PIN_RIGS[ty].hook) {
        var ht = PIN_RIGS[ty].vic[PIN_RIGS[ty].hook.target];
        var hv = atk.J[PIN_RIGS[ty].hook.hand].v;
        chk('pin leg-hook contact ' + ty, Math.hypot(hv[0] - ht[0], hv[1] - ht[1], hv[2] - ht[2]) < 0.05);
      }
    });
    nums.pinAlignMax = Math.max.apply(null, types.map(function (t) { return seen[t]; }));
    var cocky = pinRigFor(fakeFighter({}), fakeFighter({ hp: 900 }), { type: 'one_foot_cocky' });
    var ropes = pinRigFor(fakeFighter({}), fakeFighter({ hp: 900 }), { type: 'feet_on_ropes' });
    chk('cocky easier kick-out than feet-on-ropes', cocky.kick > ropes.kick && ropes.illegal);
    chk('referee target + count beat', ropes.refereeTarget.slapY === 0.04 && ropes.countBeatSec > 0);
    nums.cockyKick = cocky.kick; nums.ropesKick = ropes.kick;
    // tuning measured
    var tf = fakeFighter({ state: 'walk', facing: 0, _lastMoveIx: 0, _lastMoveIz: 1 });
    var before = tf.facing; tuneStep(tf, 1 / 60);
    chk('facing turn-rate clamped', Math.abs(tf.facing - before) <= TUNING.facingTurnRate / 60 + 1e-9);
    var hf = fakeFighter({ state: 'hurt' });
    var r1 = tuneStep(hf, 1 / 60);
    for (i = 0; i < 60; i++) tuneStep(hf, 1 / 60);
    chk('reaction spring settles', r1.reactionSettle > 0 && r1.reactionSettle < 1 &&
      tuningReport().reactionSettleAvg > 0.5);
    var pf = fakeFighter({ state: 'pinCover', x: 2, z: 0 });
    pf._pinTarget = fakeFighter({ x: 0, z: 0, state: 'pinnedDown' });
    var px0 = pf.x; tuneStep(pf, 1 / 60);
    chk('pin alignment step capped', px0 - pf.x <= TUNING.grappleAlignMax + 1e-9);
    var prot = fakeFighter({ state: 'deliver', grappling: true, facing: 0, _lastMoveIx: 0, _lastMoveIz: 1 });
    chk('tuning skips protected/grapple states', tuneStep(prot, 1 / 60) === null && prot.facing === 0);
    chk('AI chair/cage callable', typeof aiChair === 'function' && typeof aiCage === 'function');
    cageReset(); chairs.length = 0; seedChairs();
    return { checks: checks, fails: fails, pass: !fails.length, nums: nums,
      tuning: tuningReport() };
  }

  var api = { PROTECTED_SEGMENTS: PROTECTED_SEGMENTS, ARENA_UPGRADE_PATH: ARENA_UPGRADE_PATH,
    CHAIR: CHAIR, chairs: chairs, seedChairs: seedChairs, chairPickup: chairPickup,
    chairDrop: chairDrop, chairSetup: chairSetup, chairSit: chairSit, chairStand: chairStand,
    conChairToSetup: conChairToSetup, chairBlock: chairBlock, chairSwing: chairSwing,
    stepChairSwing: stepChairSwing, chairThrow: chairThrow, stepChairFlights: stepChairFlights,
    poseChair: poseChair, chairPrompt: chairPrompt, chairContext: chairContext,
    setupContext: setupContext, aiChair: aiChair,
    CAGE: CAGE, cageState: cageState, cageReset: cageReset, cageActive: cageActive,
    cageClimbStart: cageClimbStart, stepCageClimb: stepCageClimb, cageDoor: cageDoor,
    cageEscape: cageEscape, cageHolePass: cageHolePass, cageTopDive: cageTopDive,
    cageGrapple: cageGrapple, dentPanel: dentPanel, cagePanelImpact: cagePanelImpact,
    cagePrompt: cagePrompt, aiCage: aiCage, panelFor: panelFor, nearPanel: nearPanel,
    PIN_RIGS: PIN_RIGS, pinRigFor: pinRigFor, applyPinRig: applyPinRig,
    kickOutLeverage: kickOutLeverage, refereeTargetFor: refereeTargetFor,
    TUNING: TUNING, tuneStep: tuneStep, tuningReport: tuningReport,
    hudPrompt: hudPrompt, events: events, install: install, selfTest: selfTest,
    get installed() { return installed; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_CHIMERA_WAVE3 = api;
  try { seedChairs(); install(); } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
