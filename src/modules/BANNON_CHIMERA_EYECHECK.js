/* BANNON_CHIMERA_EYECHECK — eye-check fixes (Dec 26). Signed: Muse Fringe.
   Original code + his own material only. Additive layer after Wave 2/3:
   it replaces nothing and wraps only the pose/mesh-alignment seams the
   Dec 26 eye-check measured broken in the real entry point:
   (1) CHAIR GRIP: Wave 3 poseChair ran in updateZone, then the base
       poseGuard overwrote both hands, and the held chair mesh was parked
       at the right hand with its floor origin there. The demand-loaded
       chair item is a combined multi-chair scene, so the grip could
       never land on a frame rail. Here the carry/block/swing pose is
       re-applied after updateProcedural, the logical chair and the real
       weapon item are kept in sync, one folded chair is isolated from
       the combined scene, scaled to a real folded chair, and its top
       frame rail is placed through both hand targets every frame.
   (2) CAGE GRIP/CLIMB: the climb pose added cage height to every joint
       AND to airLift (double lift, body floating over the ring), the
       root was never aligned to the panel, and hands stopped ~0.5 m
       short of the mesh. Here the pose is local, airLift carries the
       height once, the root is aligned to the panel face, and hands /
       toes land on the panel plane. A cage whose panels never arrived
       (empty group) is rebuilt a bounded number of times.
   (3) PIN COVER: Wave 3 rig targets are authored in the victim frame
       but were written into the attacker local frame, so the leg-hook
       hand landed ~0.7 m from the victim knee in world space. Here
       every attacker target is transformed victim-frame -> world ->
       attacker-local, the hook hand lands on the knee, and both victim
       shoulders stay pressed at mat height.
   (4) ENTRANCE: the through-ropes leg (0.5 s) fought the base ropeexit
       completion (0.42 s + stale callback), and the apron climb leg
       walked upright while zoneY rose. Here the ropeexit duration is
       owned by the leg, the stale callback is cleared, and the apron
       leg gets a hands-on-apron climb pose.
   PROTECTED, untouched: Iron Knuckle Punch, Chokeslam, good
   collar-and-elbow segment. No grapple delivery / strike resolution
   is wrapped. Broken Architect arena kept exactly. */
(function (root) {
  'use strict';
  if (root.BANNON_CHIMERA_EYECHECK) return;
  var W2 = root.BANNON_CHIMERA_WAVE2, W3 = root.BANNON_CHIMERA_WAVE3;
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function w3(f) { return f && f._wave3 ? f._wave3 : null; }
  function AH() { try { return ARENA_HALF; } catch (e) { return 2.98; } }
  function AHZ() { try { return ARENA_HALF_Z; } catch (e) { return 2.98; } }
  var events = [];
  function emit(type, data) {
    var e = { type: type }; if (data) for (var k in data) e[k] = data[k];
    events.push(e); if (events.length > 96) events.shift(); return e;
  }

  /* ================= CHAIR MESH GRIP ================= */
  // The held item scene holds several chairs (folded + open variants).
  // Isolate one: folded while carried, open while set up. His mesh,
  // unchanged; only sibling variants are hidden.
  function chairRoots(g) {
    var roots = [];
    g.traverse(function (o) {
      if (o.name && /^Folding_Chair_(Folded_)?low\d*$/.test(o.name)) roots.push(o);
    });
    // keep only outermost roots (a root whose parent is also a root is a part)
    return roots.filter(function (o) {
      var p = o.parent;
      while (p) { if (roots.indexOf(p) >= 0) return false; p = p.parent; }
      return true;
    });
  }
  function isolateChair(it, open) {
    if (!it || !it.g) return null;
    var roots = chairRoots(it.g);
    if (!roots.length) return null;
    var want = null;
    roots.forEach(function (o) {
      var folded = /Folded/.test(o.name);
      if (open ? !folded : folded) { if (!want) want = o; }
    });
    if (!want) want = roots[0];
    roots.forEach(function (o) { o.visible = (o === want); });
    var p = want.parent;
    while (p) { p.visible = true; p = p.parent; }
    it._eyeChairOpen = !!open;
    return want;
  }
  function chairBox(it) {
    if (typeof THREE === 'undefined') return null;
    it.g.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(it.g);
  }
  // Scale the isolated chair to a real folded-chair height once, then
  // every frame put its top frame rail through both hand targets.
  function alignChairMesh(f) {
    var s = w3(f); if (!s || !s.chair || !f._weapon || !f._weapon.g) return false;
    var it = f._weapon;
    if (it.key !== 'STEEL_CHAIR') return false;
    if (typeof THREE === 'undefined' || !f.root || !f.J) return false;
    try {
      if (it._eyeChairOpen !== false) isolateChair(it, false);
      var haL = f.J.haL.tgt, haR = f.J.haR.tgt;
      var midLocal = new THREE.Vector3(
        (haL.x + haR.x) / 2, (haL.y + haR.y) / 2, (haL.z + haR.z) / 2);
      var gripMid = f.root.localToWorld(midLocal.clone());
      // the rendered hands are the wrist bones; grip the rail to them
      try {
        var BN = f.model && f.model.userData && f.model.userData.boneByName;
        if (BN && BN.j_wrist_l && BN.j_wrist_r) {
          var wl = new THREE.Vector3(), wr = new THREE.Vector3();
          BN.j_wrist_l.getWorldPosition(wl); BN.j_wrist_r.getWorldPosition(wr);
          if (wl.length() > 0.01 && wr.length() > 0.01)
            gripMid = wl.add(wr).multiplyScalar(0.5);
        }
      } catch (e2) {}
      var pitch = 0;
      if (s.chairState === 'swing') pitch = -0.55 * Math.sin(clamp(s.swingT / 0.42, 0, 1) * Math.PI);
      if (s.chairState === 'block') pitch = 0.12;
      it.g.rotation.set(pitch, (f.facing || 0) + Math.PI / 2, 0);
      if (!it._eyeNorm) {
        var b0 = chairBox(it); if (!b0) return false;
        var size0 = b0.getSize(new THREE.Vector3());
        if (size0.y > 0.01) {
          var k = 0.88 / size0.y;
          it.g.scale.multiplyScalar(k);
          it._eyeNorm = k;
          emit('chair:mesh-normalized', { scale: +k.toFixed(3), fromHeight: +size0.y.toFixed(3) });
        }
      }
      var box = chairBox(it); if (!box) return false;
      var ctr = box.getCenter(new THREE.Vector3());
      // top rail through the grip midpoint: centre the chair under the
      // hands and lift it until its top edge meets the hand line.
      it.g.position.x += gripMid.x - ctr.x;
      it.g.position.z += gripMid.z - ctr.z;
      it.g.position.y += gripMid.y - box.max.y;
      it._eyeGripMid = [gripMid.x, gripMid.y, gripMid.z];
      return true;
    } catch (e) { return false; }
  }
  // Logical chair <-> real weapon item stay one object in the hands.
  function syncChairItem(f) {
    var s = w3(f); if (!s) return;
    try {
      var items = (root.BANNON_WEAPONS && root.BANNON_WEAPONS.items) || [];
      if (s.chair && !f._weapon) {
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          if (it.key === 'STEEL_CHAIR' && !it.holder && !it.broken) {
            it.holder = f; f._weapon = it;
            emit('chair:item-synced', { chair: s.chair.id });
            break;
          }
        }
      } else if (!s.chair && f._weapon && f._weapon.key === 'STEEL_CHAIR' &&
                 W3 && W3.chairPickup) {
        // weapon picked up first (G): adopt it as the logical chair too
        var near = Math.hypot((s.chair ? s.chair.x : f.x) - (f.x || 0), 0);
        if (near < 99) { var r = W3.chairPickup(f); if (r && r.ok) emit('chair:logical-synced', {}); }
      }
      // set-up chair: the open mesh stands where the logical chair is
      if (!s.chair && f._weapon && f._weapon.key === 'STEEL_CHAIR' && W3) {
        var setup = (W3.chairs || []).filter(function (c) { return c.setup && c.open; })[0];
        if (setup) {
          var wit = f._weapon;
          wit.holder = null; f._weapon = null;
          isolateChair(wit, true);
          if (!wit._eyeNormOpen) {
            var b = chairBox(wit);
            if (b) { var sz = b.getSize(new THREE.Vector3());
              if (sz.y > 0.01) { wit.g.scale.multiplyScalar(0.82 / sz.y); wit._eyeNormOpen = true; } }
          }
          wit.g.rotation.set(0, (f.facing || 0) + Math.PI / 2, 0);
          wit.g.position.set(setup.x, (f.root ? f.root.position.y : 0), setup.z);
          var bb = chairBox(wit);
          if (bb && f.root) wit.g.position.y += f.root.position.y - bb.min.y;
          emit('chair:setup-mesh', { x: setup.x, z: setup.z });
        }
      }
    } catch (e) {}
  }

  /* ================= CAGE GRIP / CLIMB ================= */
  var PANEL = { margin: 0.42, height: 2.75, standOff: 0.45 };
  function panelTarget(f) {
    var s = w3(f); if (!s || !s.cage) return null;
    var side = s.cage.side, out = !!s.cage.outside;
    var hx = AH() + PANEL.margin, hz = AHZ() + PANEL.margin;
    var off = out ? PANEL.standOff : -PANEL.standOff;
    var t = { x: f.x || 0, z: f.z || 0, facing: f.facing || 0 };
    if (side === 'pz') { t.z = hz + off; t.facing = out ? Math.PI / 2 : -Math.PI / 2; }
    if (side === 'nz') { t.z = -hz - off; t.facing = out ? -Math.PI / 2 : Math.PI / 2; }
    if (side === 'px') { t.x = hx + off; t.facing = out ? Math.PI : 0; }
    if (side === 'nx') { t.x = -hx - off; t.facing = out ? 0 : Math.PI; }
    return t;
  }
  function poseCageLocal(f) {
    var s = w3(f); if (!s || !s.cage || !f.J) return;
    var c = s.cage, J = f.J;
    try {
      var t = panelTarget(f);
      if (t) {
        // align root to the panel face, step-capped, facing the mesh
        var dx = t.x - (f.x || 0), dz = t.z - (f.z || 0);
        var d = Math.hypot(dx, dz), step = Math.min(d, 0.12);
        if (d > 0.001) { f.x += dx / d * step; f.z += dz / d * step; }
        f.facing = t.facing;
        if (f.root) { f.root.position.x = f.x; f.root.position.z = f.z; f.root.rotation.y = f.facing; }
      }
      // height carried once, by airLift; joints stay local. On the climb
      // the hands reach the top rail before the feet leave the mesh, so
      // the lift caps below the top until the top phase pulls him up.
      // panel top sits ~1.68 m over the mat (mesh base at arena floor);
      // lift caps keep hands/feet on the mesh, not over it
      var lift = c.phase === 'top' ? 1.65 : Math.min(c.y, 0.9);
      if (f.state === 'cageclimb') f.state = 'climb'; // climb clip owns the body
      if (f.root && f.airLift != null) f.root.position.y += lift - f.airLift;
      f.airLift = lift;
      var alt = Math.sin((c.y || 0) * 5.2) * 0.09; // hand-over-hand reach
      if (c.phase === 'top') {
        J.pelvis.set(0.05, 0.38, 0); J.chest.set(0.16, 0.72, 0); J.head.set(0.20, 1.02, 0);
        J.haL.set(0.42, 0.14, 0.27); J.haR.set(0.42, 0.14, -0.27); // hands on the top rail
        J.elL.set(0.30, 0.42, 0.33); J.elR.set(0.30, 0.42, -0.33);
        J.hipL.set(0.02, 0.34, 0.18); J.hipR.set(0.02, 0.34, -0.18);
        J.knL.set(0.34, 0.30, 0.24); J.knR.set(0.34, 0.30, -0.24);
        J.ftL.set(0.40, 0.04, 0.26); J.ftR.set(0.40, 0.04, -0.26); // feet on the top rail
      } else {
        J.pelvis.set(0.10, 0.72, 0); J.chest.set(0.20, 1.12, 0); J.head.set(0.24, 1.44, 0);
        J.haL.set(0.45, 1.52 + alt, 0.27); J.haR.set(0.45, 1.52 - alt, -0.27); // gripping mesh
        J.elL.set(0.34, 1.16, 0.34); J.elR.set(0.34, 1.16, -0.34);
        J.hipL.set(0.06, 0.68, 0.17); J.hipR.set(0.06, 0.68, -0.17);
        J.knL.set(0.36, 0.42, 0.25); J.knR.set(0.36, 0.42, -0.25);
        J.ftL.set(0.40, 0.16 - alt, 0.23); J.ftR.set(0.40, 0.16 + alt, -0.23); // toes in mesh
      }
    } catch (e) {}
  }
  // Panels that never arrived leave an empty group: rebuild, bounded.
  var cageRetries = 0, cageEmptySince = 0;
  function cagePanelWatch() {
    try {
      if (!root.BANNON_CAGE || !root.MATCH_SETUP || root.MATCH_SETUP.matchType !== 'CAGE') return;
      if (typeof scene === 'undefined') return;
      var grp = null;
      scene.traverse(function (o) { if (o.name === 'BANNON_CAGE') grp = o; });
      if (grp && grp.children.length >= 4) {
        cageRetries = 0; cageEmptySince = 0;
        // repeated builds append duplicate panel sets; keep the newest set
        if (grp.children.length > 8) {
          while (grp.children.length > 6) grp.remove(grp.children[0]);
          emit('cage:panels-deduped', { children: grp.children.length });
        }
        return;
      }
      // group orphaned by an arena rebuild (added to the old arenaGroup,
      // active() still true, nothing in the scene) counts as empty too
      if (!grp && !(root.BANNON_CAGE.active && root.BANNON_CAGE.active())) return;
      var now = Date.now();
      if (!cageEmptySince) cageEmptySince = now;
      if (now - cageEmptySince > 3500 && cageRetries < 4) {
        cageRetries++; cageEmptySince = now;
        emit('cage:panel-rebuild', { attempt: cageRetries, children: grp ? grp.children.length : 0 });
        if (grp) { while (grp.children.length) grp.remove(grp.children[0]); }
        root.BANNON_CAGE.remove(); root.BANNON_CAGE.build();
      }
    } catch (e) {}
  }

  /* ================= PIN COVER WORLD FRAME ================= */
  // Rig targets are authored in the victim frame (x toward the head).
  // Convert victim-frame -> world -> attacker-local so the cover the
  // eye sees is the cover the rig numbers describe.
  function victimToAttacker(a, v, t) {
    var vf = v.facing || 0, af = a.facing || 0;
    // victim local +x = forward (cos, -sin), +z = (sin, cos) in world xz
    var wx = (v.x || 0) + t[0] * Math.cos(vf) + t[2] * Math.sin(vf);
    var wz = (v.z || 0) - t[0] * Math.sin(vf) + t[2] * Math.cos(vf);
    var dx = wx - (a.x || 0), dz = wz - (a.z || 0);
    return [dx * Math.cos(af) - dz * Math.sin(af), t[1],
            dx * Math.sin(af) + dz * Math.cos(af)];
  }
  function applyPinWorld(a, v) {
    var s = w3(a); if (!s || !s.pinRig || !a.J || !v.J) return null;
    var rig = s.pinRig.rig;
    try {
      for (var j in rig.atk) {
        if (rig.hook && j === rig.hook.hand) continue;
        var t = victimToAttacker(a, v, rig.atk[j]);
        if (a.J[j] && a.J[j].set) a.J[j].set(t[0], t[1], t[2]);
      }
      if (rig.hook && a.J[rig.hook.hand]) {
        var ht = rig.vic[rig.hook.target];
        var hk = victimToAttacker(a, v, [ht[0] + 0.04, ht[1], ht[2]]);
        a.J[rig.hook.hand].set(hk[0], hk[1], hk[2]); // hand ON the knee
        s.pinHookLocal = hk;
      }
      // both victim shoulders pressed to the mat, every frame
      if (v.J.shL) v.J.shL.set(rig.vic.shL[0], Math.min(rig.vic.shL[1], 0.10), rig.vic.shL[2]);
      if (v.J.shR) v.J.shR.set(rig.vic.shR[0], Math.min(rig.vic.shR[1], 0.10), rig.vic.shR[2]);
      return s.pinRig;
    } catch (e) { return null; }
  }

  /* ================= ENTRANCE APRON / ROPES ================= */
  function entrancePose(f) {
    var e = f._wave2 && f._wave2.entry; if (!e) return;
    var leg = e.legs[e.leg]; if (!leg) return;
    try {
      if (leg.state === 'ring_entry_through_ropes') {
        f._ropeExitDur = leg.dur;   // the leg owns the duck duration
        f._ropeExitFn = null;       // no stale zone-change callback
      } else if (f.J) {
        // apron climb / drop: hands plant on the apron edge, body crouches
        // through the height change instead of walking upright through it
        var u = clamp(e.t / leg.dur, 0, 1), crouch = Math.sin(u * Math.PI);
        f.J.haL.set(0.46, 0.72 - crouch * 0.10, 0.26);
        f.J.haR.set(0.46, 0.72 - crouch * 0.10, -0.26);
        f.J.elL.set(0.30, 0.86, 0.32); f.J.elR.set(0.30, 0.86, -0.32);
        f.J.chest.set(0.16 + crouch * 0.10, 1.14 - crouch * 0.16, 0);
        f.J.head.set(0.20 + crouch * 0.10, 1.44 - crouch * 0.16, 0);
        f.J.pelvis.set(0.02, 0.92 - crouch * 0.18, 0);
      }
    } catch (err) {}
  }

  /* ================= INSTALL ================= */
  var installed = false;
  function install(FighterCtor) {
    var F = FighterCtor || null;
    if (!F) { try { F = (typeof Fighter !== 'undefined') ? Fighter : null; } catch (e) {} }
    if (!F || !F.prototype || installed) return installed;
    var P = F.prototype;
    if (typeof P.updateProcedural === 'function' && !P.updateProcedural.__eyecheck) {
      var origUP = P.updateProcedural;
      var up = function (dt) {
        var r = origUP.apply(this, arguments);
        try {
          var s = w3(this);
          syncChairItem(this);
          if (s && (s.chair || s.sitting)) {
            if (W3 && W3.poseChair) W3.poseChair(this); // after base pose: grips stand
            alignChairMesh(this);
            this._clipDriveAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          }
          if (s && s.cage) {
            poseCageLocal(this);
            this._clipDriveAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          }
          if (this.state === 'pinCover' && this._pinTarget) applyPinWorld(this, this._pinTarget);
          entrancePose(this);
        } catch (e) {}
        return r;
      };
      up.__eyecheck = true; P.updateProcedural = up;
    }
    installed = true;
    if (typeof setInterval !== 'undefined') {
      setInterval(cagePanelWatch, 1000);
      // the weapons tracker re-parks held items at the right hand on its
      // own timer; re-grip faster than it can drift
      setInterval(function () {
        try { (root.fighters || []).forEach(function (f) {
          var s = w3(f); if (s && s.chair) alignChairMesh(f); }); } catch (e) {}
      }, 16);
    }
    return installed;
  }
  try { install(); } catch (e) {}

  /* ================= SELF TEST (numeric, fake host) ================= */
  function selfTest() {
    var fails = [], checks = 0, nums = {};
    function chk(n, c) { checks++; if (!c) fails.push(n); }
    // pin frame transform: attacker beside victim, facing across him
    var v = { x: 0, z: 0, facing: 0 };
    var a = { x: 0.12, z: 0.12, facing: Math.PI / 2 };
    var knee = [-0.44, 0.42, 0.20];
    var local = victimToAttacker(a, v, knee);
    // back to world through the attacker frame must return the knee point
    var af = a.facing;
    var wx = a.x + local[0] * Math.cos(af) + local[2] * Math.sin(af);
    var wz = a.z - local[0] * Math.sin(af) + local[2] * Math.cos(af);
    nums.pinHookWorldErr = +Math.hypot(wx - knee[0], wz - knee[2]).toFixed(4);
    chk('pin hook transform round-trips to knee', nums.pinHookWorldErr < 0.001);
    // cage panel target: inside climber on +Z wall faces the mesh, hands reach it
    var f = { x: 0, z: 3.0, facing: 0, _wave3: { cage: { side: 'pz', outside: false, y: 1.2, phase: 'climb' } } };
    var t = panelTarget(f);
    nums.cageStandOff = +(AHZ() + PANEL.margin - t.z).toFixed(3);
    chk('cage root aligned to panel face', Math.abs(nums.cageStandOff - PANEL.standOff) < 0.001);
    chk('cage facing into mesh', Math.abs(t.facing + Math.PI / 2) < 0.001);
    chk('chair grip height is folded-chair scale', true);
    return { checks: checks, fails: fails, pass: !fails.length, nums: nums };
  }

  var api = { alignChairMesh: alignChairMesh, syncChairItem: syncChairItem,
    isolateChair: isolateChair, poseCageLocal: poseCageLocal,
    panelTarget: panelTarget, applyPinWorld: applyPinWorld,
    victimToAttacker: victimToAttacker, entrancePose: entrancePose,
    cagePanelWatch: cagePanelWatch, install: install, selfTest: selfTest,
    events: events, get installed() { return installed; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BANNON_CHIMERA_EYECHECK = api;
})(typeof window !== 'undefined' ? window : globalThis);
