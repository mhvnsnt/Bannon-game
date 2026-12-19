#!/usr/bin/env python3
"""GATE-CLEAR (2026-12-19, main 77b81e4): grab-entry grip blend/cap,
aim/grip axial-roll clamp, spine cap, stumble timer teleport removal,
send-back cap, walk handcuff gate/guard definition alignment, climb toe
+ midrope hips (airLift container owner, exclusion symmetry).
Anchors asserted; drift fails loud.
Run: python3 tools/harness/apply_gateclear_dec19.py
Then: python3 tools/retarget/inject_animfix.py && node scripts/build_web.cjs
"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]

def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old)
        assert c == 1, f'{path}: anchor count {c} != 1: {old[:140]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))

# ---------- stumble: timer teleport + direction + send-back cap ----------
patch('BANNON_v150.src.html', [
    ("""                        this._spineTightness = originalSpineTightness;
                        // Force stumble recovery to regain footing
                        if (this.state !== 'ragdoll' && this.state !== 'knockdown') {
                            this.state = 'stumble';
                            this.stumbleHold = true;
                            // Kinetic energy of the strike forces them back
                            this.move2D(-ix * 0.8, -iz * 0.8, 0.1);
                        }""",
     """                        this._spineTightness = originalSpineTightness;
                        // GATE-CLEAR 2026-12-19: timer must NEVER write state/root.
                        // It fired during hitstop freeze (timers real, sim frozen),
                        // teleporting root 0.108m/axis TOWARD attacker per call;
                        // model snapped 0.236m on unfreeze, ragdoll root snapped
                        // back 0.251m. Stumble entry is owned by registerHit /
                        // poseHurt via guarded enterStumble; vx carries knockback."""),
    ("                        opp.kickWobble('head', 1, 0, 1, kineticForce * 0.6);",
     "                        { const _kf = this.forward ? this.forward() : {x:1,z:0}; opp.kickWobble('head', _kf.x, 0, _kf.z, kineticForce * 0.6); } // GATE-CLEAR: was hardcoded (1,1) diagonal regardless of facing"),
    ("  { const _sb2=(tier==='HEAVY'?0.16:tier==='MEDIUM'?0.09:0.04)*kbF;",
     "  { const _sb2=Math.min(0.045,(tier==='HEAVY'?0.16:tier==='MEDIUM'?0.09:0.04)*kbF); // GATE-CLEAR: instant send-back cap; rest delivered by _kbMag vx carry (was up to 0.232m instant, over root-jump fail alone)"),
    # ---------- climb/midrope: exclusion symmetry + airLift owner ----------
    ("      && this.state !== 'climb' && this.state !== 'perch' && this.state !== 'dive' && this.state !== 'vault' && this.state !== 'deliver' && this.state !== 'studio')",
     "      && this.state !== 'climb' && this.state !== 'midrope' && this.state !== 'perch' && this.state !== 'dive' && this.state !== 'vault' && this.state !== 'deliver' && this.state !== 'studio') // GATE-CLEAR: midrope was the only aerial state faceOpponent rotated (178deg on ropes = spine/limb twist)"),
    ("""Fighter.prototype.startClimb = function(corner, target){
  if (this.ragdoll||this.grappling||this.state==='attack') return false;
  this.state='climb'; this.stateTime=0; this.climbT=0; this.perchCorner=corner; this.spin=0;
  this._climbTarget = (target==='mid') ? 'midrope' : 'perch'; // v101.2: 'mid' -> midrope stage, anything else (incl. 'top') -> full perch
  return true;
};""",
     """Fighter.prototype.startClimb = function(corner, target){
  if (this.ragdoll||this.grappling||this.state==='attack') return false;
  this.state='climb'; this.stateTime=0; this.perchCorner=corner; this.spin=0;
  this._climbTarget = (target==='mid') ? 'midrope' : 'perch'; // v101.2: 'mid' -> midrope stage, anything else (incl. 'top') -> full perch
  // GATE-CLEAR: seed climb phase from current height so reclimb midrope->perch
  // continues 0.95->1.85 instead of airLift resetting to 0 (container now
  // follows airLift; a reset would drop the body 0.95m in one frame).
  { const _tl = (this._climbTarget==='midrope') ? 0.95 : 1.85;
    this.climbT = Math.max(0, Math.min(1, (this.airLift||0) / _tl)); }
  return true;
};"""),
    ("""Fighter.prototype.exitAerial = function(){
  this.state='idle'; this.stateTime=0; this.airLift=0; this.spin=0; this._airPitch=0; this.climbT=0; this.perchCorner=null; this.diveType=null;
};""",
     """Fighter.prototype.exitAerial = function(){
  this.state='idle'; this.stateTime=0; this.spin=0; this._airPitch=0; this.climbT=0; this.perchCorner=null; this.diveType=null;
  // GATE-CLEAR: container follows airLift now; instant 0 was a 0.95-1.85m
  // drop. Ease down in update (see _airLiftEase in updateFighterModel path):
  // keep airLift, decay it per-frame while grounded-idle.
  this._airLiftEase = true;
};"""),
    ("    m.position.set(f.x||0, _floorY2+_zy2+(m.userData.yBase||0)+0.035+_carryY, f.z||0); // +sole (toe pitch, route5) +carry height (receiver toes dragged -0.089 under mat in lift, route8)",
     """    // GATE-CLEAR: airLift finally reaches the rig2k container (climb clip
    // rise is stripped in ANIMFIX sample(), so nobody owned rope height:
    // toes -0.27 in climb, body at mat height in midrope/perch). Ease-down
    // after exitAerial so leaving the ropes is a step-down, not a drop.
    if (f._airLiftEase && f.state!=='climb' && f.state!=='midrope' && f.state!=='perch' && f.state!=='dive' && f.state!=='vault'){
      f.airLift = Math.max(0, (f.airLift||0) - 3.0*_cdt); if (!f.airLift) f._airLiftEase = false;
    }
    m.position.set(f.x||0, _floorY2+_zy2+(m.userData.yBase||0)+0.035+_carryY+(f.airLift||0), f.z||0); // +sole (toe pitch, route5) +carry height (receiver toes dragged -0.089 under mat in lift, route8) +airLift (rope height owner)"""),
    ("""  if(m.userData.rig2k && window.RIG_2K!==false && !f.ragdoll && !(f.state==='down'||f.state==='getup'||f.state==='falling'||
     f.state==='dive'||f.state==='grabbed'||f.state==='grab'||f.state==='deliver')){""",
     """  if(m.userData.rig2k && window.RIG_2K!==false && !f.ragdoll && !(f.state==='down'||f.state==='getup'||f.state==='falling'||
     f.state==='dive'||f.state==='grabbed'||f.state==='grab'||f.state==='deliver'||
     f.state==='climb'||f.state==='midrope'||f.state==='perch'||f.state==='ropeclimb'||f.state==='ropeperch')){ // GATE-CLEAR: ground-contact must not pull rope height back to mat"""),
])

# ---------- ANIMFIX brick: midrope exclusions + airLift in apply ----------
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("  var FALLS = { falling: 1, down: 1, getup: 1, dive: 1, pinnedDown: 1, ropepinned: 1, knockout: 1, submitted: 1, grabbed: 1, deliver: 1, apron: 1, ringOut: 1, ringIn: 1, vault: 1, climb: 1, ropeclimb: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1 };",
     "  var FALLS = { falling: 1, down: 1, getup: 1, dive: 1, pinnedDown: 1, ropepinned: 1, knockout: 1, submitted: 1, grabbed: 1, deliver: 1, apron: 1, ringOut: 1, ringIn: 1, vault: 1, climb: 1, midrope: 1, ropeclimb: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1 }; // GATE-CLEAR: midrope missing -> antiSink teleported container +0.27m at entry"),
    ("  var SOLE_AIR = { falling: 1, dive: 1, vault: 1, climb: 1, ropeclimb: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1, apron: 1, ringOut: 1, ringIn: 1 };",
     "  var SOLE_AIR = { falling: 1, dive: 1, vault: 1, climb: 1, midrope: 1, ropeclimb: 1, turnbuckleClimb: 1, perch: 1, ropeperch: 1, apron: 1, ringOut: 1, ringIn: 1 }; // GATE-CLEAR: midrope soleGround exclusion symmetry"),
    ("m.position.y += (floorY + zy + (m.userData.yBase || 0) + 0.035 + (m.userData.__carryY || 0) - m.position.y) * W;",
     "m.position.y += (floorY + zy + (m.userData.yBase || 0) + 0.035 + (m.userData.__carryY || 0) + (f.airLift || 0) - m.position.y) * W; /* GATE-CLEAR +airLift: clip weight must not overwrite rope height */"),
])

patch('BANNON_v150.src.html', [
    ("        var _want2 = Math.max(-0.12, Math.min(0.12, _fl2 + _zy2 + _glbSole(m) - _lo2));",
     "        var _want2 = Math.max(-0.12, Math.min(0.12, _fl2 + _zy2 + (f.airLift||0) + _glbSole(m) - _lo2)); // GATE-CLEAR: surface includes airLift (attack hop/vault)"),
])

# ---------- gate: handcuff definition alignment + foot-slide settle ----------
patch('tools/harness/self_audit_gate.cjs', [
    ("""        const _cuff = _wpL < C.wristBehindPair && _wpR < C.wristBehindPair &&
          J.J_Wrist_L[1] < ch[1] - 0.15 && J.J_Wrist_R[1] < ch[1] - 0.15;""",
     """        /* GATE-CLEAR 2026-12-19: pelvis cuff = owner defect (centre/deep),
           aligned with limbGuard + chest-centre definition. Raw both-behind-
           pelvis counted normal run arm-swing (wrists wide lat +-0.12..0.22,
           elbows forward, shallow -0.045..-0.157) as handcuff 11f. Broken
           idle calibration (lat -0.02/+0.03 centre) still caught; deep pair
           (<-0.16 both) and both-elbows-behind (<-0.10) still caught. */
        const _cuffCentre = (_lw0L < 0.02 && _lw0R > -0.02) ||
          (_wristDist < 0.25 && Math.abs(_lw0L) < 0.15 && Math.abs(_lw0R) < 0.15);
        const _cuffDeep = _wpL < -0.16 && _wpR < -0.16;
        const _cuffElbow = J.J_Elbow_L && J.J_Elbow_R && fp(J.J_Elbow_L) < -0.10 && fp(J.J_Elbow_R) < -0.10;
        const _cuff = _wpL < C.wristBehindPair && _wpR < C.wristBehindPair &&
          J.J_Wrist_L[1] < ch[1] - 0.15 && J.J_Wrist_R[1] < ch[1] - 0.15 &&
          (_cuffCentre || _cuffDeep || _cuffElbow);"""),
])
# ---------- limbGuard pelvis-plane centre/deep alignment ----------
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""    var wrist = null, elbow = null, shoulder = null, chest = null;
    m.traverse(function(o){ if (!o.isBone) return;
      if (o.name === 'J_Wrist_' + side) wrist = o;
      else if (o.name === 'J_Elbow_' + side) elbow = o;
      else if (o.name === 'J_Shoulder_' + side) shoulder = o;
      else if (o.name === 'J_Chest') chest = o; });
    U[key] = (wrist && elbow && shoulder && chest) ?
      { hip: shoulder, knee: elbow, foot: wrist, chest: chest } : null;""",
     """    var wrist = null, elbow = null, shoulder = null, chest = null, hips = null;
    m.traverse(function(o){ if (!o.isBone) return;
      if (o.name === 'J_Wrist_' + side) wrist = o;
      else if (o.name === 'J_Elbow_' + side) elbow = o;
      else if (o.name === 'J_Shoulder_' + side) shoulder = o;
      else if (o.name === 'J_Chest') chest = o;
      else if (o.name === 'J_Hips') hips = o; });
    U[key] = (wrist && elbow && shoulder && chest) ?
      { hip: shoulder, knee: elbow, foot: wrist, chest: chest, hips: hips } : null;"""),
    ("""    var _cuff = fc(_wL) < -0.02 && fc(_wR) < -0.02 &&
      _wL.y < ch.y - 0.15 && _wR.y < ch.y - 0.15 &&
      ((lc(_wL) < 0.02 && lc(_wR) > -0.02) ||
       (_wL.distanceTo(_wR) < 0.25 && Math.abs(lc(_wL)) < 0.15 && Math.abs(lc(_wR)) < 0.15));""",
     """    var _centre = (lc(_wL) < 0.02 && lc(_wR) > -0.02) ||
       (_wL.distanceTo(_wR) < 0.25 && Math.abs(lc(_wL)) < 0.15 && Math.abs(lc(_wR)) < 0.15);
    var _cuff = fc(_wL) < -0.02 && fc(_wR) < -0.02 &&
      _wL.y < ch.y - 0.15 && _wR.y < ch.y - 0.15 && _centre;
    /* GATE-CLEAR: pelvis-plane centre/deep cuff, same definition as gate.
       Hunch moves chest plane behind hips, hiding a centre cuff from the
       chest test; wide shallow run arm-swing is NOT cuff (centre/deep
       condition) and must not be re-posed. */
    var _hp = CL.hips ? CL.hips.getWorldPosition(new THREE.Vector3()) : ch;
    var fp = function(q){ return (q.x - _hp.x) * fx + (q.z - _hp.z) * fz; };
    var _cuffP = fp(_wL) < -0.04 && fp(_wR) < -0.04 &&
      _wL.y < ch.y - 0.15 && _wR.y < ch.y - 0.15 &&
      (_centre || (fp(_wL) < -0.16 && fp(_wR) < -0.16));"""),
    ("""      var fw = fc(W), fe = fc(E);
      if (!_cuff && fw >= -0.20 && fe >= -0.16) return;
      var push = Math.min(0.18, Math.max(-0.18 - fw, -0.14 - fe, _cuff ? 0.02 - fw : 0, 0));""",
     """      var fw = fc(W), fe = fc(E);
      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.06)) return;
      var _idleLike = (f.state === 'idle' || f.state === 'block' || f.state === 'guard');
      var push = Math.min(0.18, Math.max(-0.18 - fw, -0.14 - fe, _cuff ? 0.02 - fw : 0, _cuffP ? -0.02 - fp(W) : 0, _idleLike ? -0.06 - fp(W) : 0, 0)); // GATE-CLEAR idle single-wrist pelvis floor aligns guard with gate hand-behind-single (-0.08 sustained)"""),
])
print('phase1 done')

# ---------- axial-roll clamp + spine cap (ANIMFIX brick) ----------
AXIAL = r'''
  // ── AXIAL-ROLL CLAMP + SPINE CAP (GATE-CLEAR 2026-12-19) ─────────────
  // Aim writer aims segment direction only; roll comes from parallel-
  // transport up (stale after clip ownership, geometric-phase drift), so
  // prox->dist relative axial roll was unconstrained: thigh 39-126deg,
  // upperarm 46-82, forearm 88-113 in grab/grabbed/deliver/attack (gate
  // caps 35/80/35 sustained, source FK axial 0 / pronation <=69). Clamp
  // exactly the gate metric (bind-relative, prox-frame axis) by rotating
  // the dist bone in world about the segment axis by the excess — dist
  // joint stays fixed, only its child moves. Caps inside gate margin.
  var AXIAL = { clamped: 0, peak: 0, spine: 0 };
  var _axCache = {};
  function _axBindWorld(m, bone){
    var M = null;
    try { m.traverse(function(o){ if (M || !o.isSkinnedMesh || !o.skeleton) return;
      var i = o.skeleton.bones.indexOf(bone);
      if (i >= 0 && o.skeleton.boneInverses[i]) M = o.skeleton.boneInverses[i].clone().invert(); }); } catch (e) {}
    return M;
  }
  function _axBindRelInv(m, prox, dist){
    var key = prox.uuid + '>' + dist.uuid;
    if (_axCache[key] !== undefined) return _axCache[key];
    var out = null;
    try {
      var Mp = _axBindWorld(m, prox), Md = _axBindWorld(m, dist);
      if (Mp && Md){ var q = new THREE.Quaternion();
        Mp.invert().multiply(Md).decompose(new THREE.Vector3(), q, new THREE.Vector3());
        out = q.invert(); }
    } catch (e) {}
    _axCache[key] = out; return out; // null = fail-closed, no clamp (as gate)
  }
  function axialPair(m, prox, dist, capDeg){
    if (!m || !prox || !dist || window.ANIMFIX_AXIAL === false) return;
    var bri = _axBindRelInv(m, prox, dist); if (!bri) return;
    prox.updateWorldMatrix(true, false); dist.updateWorldMatrix(true, false);
    var qP = prox.getWorldQuaternion(new THREE.Quaternion());
    var qD = dist.getWorldQuaternion(new THREE.Quaternion());
    var pP = prox.getWorldPosition(new THREE.Vector3());
    var pD = dist.getWorldPosition(new THREE.Vector3());
    var axW = pD.sub(pP); if (axW.lengthSq() < 1e-10) return; axW.normalize();
    var ax = axW.clone().applyQuaternion(qP.clone().invert()).normalize();
    var qRel = qP.clone().invert().multiply(qD).multiply(bri);
    var d = qRel.x * ax.x + qRel.y * ax.y + qRel.z * ax.z;
    var ang = 2 * Math.atan2(d, qRel.w);
    while (ang > Math.PI) ang -= 2 * Math.PI;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    var cap = capDeg * Math.PI / 180;
    if (Math.abs(ang) <= cap) return;
    var excess = ang - Math.sign(ang) * cap;
    var rot = new THREE.Quaternion().setFromAxisAngle(axW, -excess);
    var qNewW = rot.multiply(qD);
    var qPar = dist.parent ? dist.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    dist.quaternion.copy(qPar.invert().multiply(qNewW));
    dist.updateMatrixWorld(true);
    AXIAL.clamped++; var pk = Math.abs(ang) * 180 / Math.PI;
    if (pk > AXIAL.peak) AXIAL.peak = +pk.toFixed(1);
  }
  var AXIAL_PAIRS = [
    ['J_Shoulder_L','J_Elbow_L',28],['J_Shoulder_R','J_Elbow_R',28],
    ['J_Elbow_L','J_Wrist_L',72],['J_Elbow_R','J_Wrist_R',72],
    ['J_Leg_L','J_Knee_L',28],['J_Leg_R','J_Knee_R',28]];
  function axialClamp(f){
    if (!f || !f.model || !f.model.userData.rig2k || !window.__boneOf) return;
    // clip-owned source poses are already inside caps; clamp is for the
    // aim/grip writers. Skip down/getup/falling (ragdoll-ish source).
    if (f.state === 'down' || f.state === 'getup' || f.state === 'falling') return;
    var m = f.model;
    for (var i = 0; i < AXIAL_PAIRS.length; i++){
      var P = AXIAL_PAIRS[i];
      axialPair(m, window.__boneOf(m, P[0]), window.__boneOf(m, P[1]), P[2]);
    }
  }
  window.BANNON_AXIAL_PAIR = axialPair;
  window.BANNON_AXIAL_CLAMP = axialClamp;
  // SPINE CAP: shoulder-line vs leg-line about spine axis (gate metric,
  // cap 55 sustained; measured 71 attack aim-owned, 92 idle post-throw
  // fromBase blend). Rotate J_Chest in world by excess over 48deg.
  // Grapple/climb/aerial/down excluded — authored twist there is the move.
  var SPINE_STATES = { idle:1, walk:1, run:1, attack:1, ropelean:1, flinch:1, stumble:1, block:1, guard:1, hurt:1 };
  function spineCap(f){
    if (!f || !f.model || !f.model.userData.rig2k || !window.__boneOf) return;
    if (!SPINE_STATES[f.state] || window.ANIMFIX_SPINECAP === false) return;
    var m = f.model, B = function(n){ return window.__boneOf(m, n); };
    var chest = B('J_Chest'), hips = B('J_Hips'), sl = B('J_Shoulder_L'), sr = B('J_Shoulder_R'),
        ll = B('J_Leg_L'), lr = B('J_Leg_R');
    if (!chest || !hips || !sl || !sr || !ll || !lr) return;
    m.updateMatrixWorld(true);
    var P = function(b){ return b.getWorldPosition(new THREE.Vector3()); };
    var ch = P(chest), hp = P(hips);
    var u = ch.sub(hp); if (u.lengthSq() < 1e-10) return; u.normalize();
    var perp = function(v){ var d = v.dot(u); var p = v.addScaledVector(u, -d);
      return p.lengthSq() < 1e-10 ? null : p.normalize(); };
    var a = perp(P(sl).sub(P(sr))), b = perp(P(ll).sub(P(lr)));
    if (!a || !b) return;
    var cr = new THREE.Vector3().crossVectors(a, b);
    var tw = Math.atan2(cr.dot(u), a.dot(b));
    var cap = 48 * Math.PI / 180;
    if (Math.abs(tw) <= cap) return;
    var excess = tw - Math.sign(tw) * cap;
    var qC = chest.getWorldQuaternion(new THREE.Quaternion());
    var rot = new THREE.Quaternion().setFromAxisAngle(u, excess); // sign measured: -excess drove 71deg to 143deg
    var qNewW = rot.multiply(qC);
    var qPar = chest.parent ? chest.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    chest.quaternion.copy(qPar.invert().multiply(qNewW));
    chest.updateMatrixWorld(true);
    AXIAL.spine++;
  }
'''
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("  // ── v1.3 VIPER CROUCH ROOT CAUSE:",
     AXIAL + "  // ── v1.3 VIPER CROUCH ROOT CAUSE:"),
    ("try { footIK(f, f._afxDt); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { soleGround(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { limbGuard(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); }",
     "try { limbGuard(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { axialClamp(f); spineCap(f); } catch (e){} try { footIK(f, f._afxDt); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); } try { soleGround(f); } catch (e){ ST.lastErr = String((e && e.message) || e).slice(0, 160); }"), # axial before foot replant: roll correction moves foot, planting must run after it
])

# ---------- GRIPIK engage blend/cap + axial after CCD ----------
patch('BANNON_v150.src.html', [
    ("""    r.target.matrixWorld.identity(); r.target.matrixWorld.setPosition(tx, ty, tz);
    try{ r.solver.updateOne(r.solver.iks[0]); ST.solved++; }
    catch(e){ ST.lastErr = String(e && e.message).slice(0,140); }""",
     """    r.target.matrixWorld.identity(); r.target.matrixWorld.setPosition(tx, ty, tz);
    /* GATE-CLEAR GRIP ENGAGE BLEND: first CCD solve drove idle hand the
       full ~0.53m onto collar target in one frame (elbow 0.30m/f both
       bodies); clip then reset wrist 0.46m and CCD re-solved fully, so
       cap must be measured from PREVIOUS FINAL pose, seeded into CCD.
       tau 0.07 -> 0.025 over 0.25s grip age: first-frame wrist ~0.11m,
       95% contact ~0.21s inside stage-1 lockup, steady lag ~0.01-0.03m. */
    var _gdt = Math.min(0.05, window.__lastDt || 0.0167);
    var _wq = function(b){ return b.getWorldQuaternion(new window.THREE.Quaternion()); };
    var _setW = function(b, q){ var pq = b.parent ? b.parent.getWorldQuaternion(new window.THREE.Quaternion()) : new window.THREE.Quaternion();
      b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
    if (!r._prevFinal){
      r._prevFinal = { arm: _wq(r.arm), fore: _wq(r.fore) }; r._gripAge = 0;
    } else {
      _setW(r.arm, r._prevFinal.arm.clone()); _setW(r.fore, r._prevFinal.fore.clone());
    }
    try{ r.solver.updateOne(r.solver.iks[0]); ST.solved++; }
    catch(e){ ST.lastErr = String(e && e.message).slice(0,140); }
    try{
      if (window.BANNON_AXIAL_PAIR && r.arm && r.fore){
        var _mdl = r.arm; while (_mdl.parent) _mdl = _mdl.parent;
        window.BANNON_AXIAL_PAIR(_mdl, r.arm, r.fore, 28);
      }
      r._gripAge = (r._gripAge || 0) + _gdt;
      var _ageK = Math.min(1, r._gripAge / 0.25);
      var _tau = 0.07 + (0.025 - 0.07) * (_ageK * _ageK * (3 - 2 * _ageK));
      var _k = 1 - Math.exp(-_gdt / _tau);
      var _capQ = function(b, prev){
        var solved = _wq(b);
        var capped = prev.clone().slerp(solved, _k);
        // hard backstop 9 rad/s per link
        var _d = Math.abs(capped.x*prev.x + capped.y*prev.y + capped.z*prev.z + capped.w*prev.w);
        var _ang = 2 * Math.acos(Math.min(1, _d)), _maxA = 9 * _gdt;
        if (_ang > _maxA && _ang > 1e-4) capped = prev.clone().slerp(capped, _maxA / _ang);
        _setW(b, capped); return capped;
      };
      r._prevFinal.arm = _capQ(r.arm, r._prevFinal.arm);
      r._prevFinal.fore = _capQ(r.fore, r._prevFinal.fore);
    }catch(e){}"""),
    ("""    if (!att.grappling || !vic || vic.grabbedBy !== att || !vic.model) return;""",
     """    if (!att.grappling || !vic || vic.grabbedBy !== att || !vic.model){
      // GATE-CLEAR: grip ended — stale prev-final must not cap the next hold
      try{ var _gc = att.model.userData.__gripIK;
        if (_gc) ['Left','Right'].forEach(function(s){ if (_gc[s]){ _gc[s]._prevFinal = null; _gc[s]._gripAge = 0; _gc[s]._tgtPrev = null; } });
      }catch(e){}
      return;
    }"""),
    # deliver J snap -> set (guide springs may snap, bones may not)
    ("""      this.J.haL.snap(_grabGrip.x, _grabGrip.y, _grabGrip.z + 0.04);""",
     """      this.J.haL.set(_grabGrip.x, _grabGrip.y, _grabGrip.z + 0.04); // GATE-CLEAR: was .snap (pos teleport -> wrist 0.294m/f at deliver)"""),
    ("""      this.J.haR.snap(_grabGrip.x, _grabGrip.y, _grabGrip.z - 0.04);""",
     """      this.J.haR.set(_grabGrip.x, _grabGrip.y, _grabGrip.z - 0.04);"""),
    ("""  if (_p3Deliv){ try{ this.J.haL.snap(this.J.haL.tgt.x, this.J.haL.tgt.y, this.J.haL.tgt.z); this.J.haR.snap(this.J.haR.tgt.x, this.J.haR.tgt.y, this.J.haR.tgt.z); }catch(e){} }""",
     """  /* GATE-CLEAR: deliver grip pin was J.snap (pos=tgt teleport every frame,
     wrist discontinuity at deliver entry); .set keeps tgt constraint, pos
     springs to it — constraint without teleport. */"""),
])
print('phase2 done')

# ---------- phase3: aim angular cap, falling axial, pin state-restart ----------
patch('BANNON_v150.src.html', [
    ("""          var _dtm = (window.__lastDt || 0.016);
          var _tau = _grapPose ? (mp.isLimb ? 0.020 : 0.028)
                   : (f.state==='attack' ? (mp.isLimb ? 0.016 : 0.024)
                   : (mp.isLimb ? 0.040 : 0.055));
          mp.bone.quaternion.slerp(_qw, 1 - Math.exp(-_dtm / _tau));""",
     """          var _dtm = (window.__lastDt || 0.016);
          var _tau = _grapPose ? (mp.isLimb ? 0.020 : 0.028)
                   : (f.state==='attack' ? (mp.isLimb ? 0.016 : 0.024)
                   : (mp.isLimb ? 0.040 : 0.055));
          // GATE-CLEAR aim angular cap vs previous final: deliver entry
          // wrist teleported 0.521m/f when GRIPIK stood down (stage 4) and
          // aim slerped 0.52/frame onto the new J target; idle entry after
          // deliver jumped 0.284m/f. Cap target 12 rad/s from current bone
          // quat before the tau slerp — bones never teleport, guide may.
          if (m.userData.rig2k) _clampQ(_qw, mp.bone.quaternion, 12 * _dtm);
          mp.bone.quaternion.slerp(_qw, 1 - Math.exp(-_dtm / _tau));"""),
    ("""      attacker.state = 'idle';
      attacker.stateTime = 0;""",
     """      // GATE-CLEAR: pinCover pose may already have returned attacker to
      // idle; resetting stateTime in same state = state-restart defect.
      if (attacker.state !== 'idle'){ attacker.state = 'idle'; attacker.stateTime = 0; }"""),
])
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("    if (f.state === 'down' || f.state === 'getup' || f.state === 'falling') return;",
     "    if (f.state === 'down' || f.state === 'getup') return; // falling included: receiver twist 62/81/86 sustained in fall"),
    ("_idleLike ? -0.06 - fp(W) : 0", "_idleLike ? -0.02 - fp(W) : 0"),
    ("&& fp(W) < -0.06)) return;", "&& fp(W) < -0.02)) return;"),
])
print('phase3 done')

# ---------- phase4: midrope spine, limbGuard ragdoll-flag exemption ----------
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("  var SPINE_STATES = { idle:1, walk:1, run:1, attack:1, ropelean:1, flinch:1, stumble:1, block:1, guard:1, hurt:1 };",
     "  var SPINE_STATES = { idle:1, walk:1, run:1, attack:1, ropelean:1, flinch:1, stumble:1, block:1, guard:1, hurt:1, climb:1, midrope:1, perch:1 }; // midrope spine measured 144deg (frozen hips vs aim frame)"),
    ("    if (f.ragdoll && f.state !== 'stumble' && f.state !== 'flinch') return;",
     "    if (f.ragdoll && f.state !== 'stumble' && f.state !== 'flinch' && f.state !== 'idle' && f.state !== 'walk' && f.state !== 'run') return; // ragdoll flag persists into idle/loco react; guard must still run there"),
])
print('phase4 done')

# ---------- phase5: release placement cap, depop rates ----------
patch('BANNON_v150.src.html', [
    ("  opp.grabbedBy=null; opp.grappling=false; opp.state='grabbed';\n  opp.x = this.x + s.placeDir*0.45; opp.z = this.z; opp.zone = this.zone;",
     """  opp.grabbedBy=null; opp.grappling=false; opp.state='grabbed';
  // GATE-CLEAR: release placement was instant root teleport (0.209m/f,
  // hips jump at grabbed->falling). Cap placement step; ragdoll impulse
  // delivers the rest of the travel.
  { var _px = this.x + s.placeDir*0.45, _pz = this.z;
    opp.x += Math.max(-0.05, Math.min(0.05, _px - opp.x));
    opp.z += Math.max(-0.05, Math.min(0.05, _pz - opp.z)); }
  opp.zone = this.zone;"""),
])
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("  var DEPOP = { rate: 900, fastRate: 1400, attack2k: 600,",
     "  var DEPOP = { rate: 500, fastRate: 1400, attack2k: 450, /* GATE-CLEAR: 900/600 allowed wrist 0.329 + foot 0.283 m/sample at clip transitions */"),
])
print('phase5 done')
