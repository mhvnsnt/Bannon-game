#!/usr/bin/env python3
"""DEEP-AUDIT FIX (2026-12-19): idle behind-pelvis (degenerate forward sign
in limbGuard), ropelean neck snaps (procedural writer vs rope_lean clip,
world normal root-local, re-entry cycle), lift-entry teleport (uncapped
tether wrapper + settle-window expiry), candy-twist (gate metric wrong
frame/not bind-relative; referee himself failed it), below-floor toes
(soleGround attack capped, receiver states excluded), spine projection,
volume-helper swing-follow driver. Anchors asserted; drift fails loud.
Run: python3 tools/harness/apply_deepaudit_dec19.py
Then: python3 tools/retarget/inject_animfix.py && node scripts/build_web.cjs
"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]

def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old)
        assert c == 1, f'{path}: anchor count {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))

# ---- ANIMFIX brick: limbGuard sign + soleGround ----
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    # forward sign: engine forward=(cos,-sin); (sin,cos) is the right vector,
    # dot was degenerate -> measured backwards in square idle, guard blind
    # to true centre cuff and would push -forward if it triggered.
    ("if (fx * Math.sin(f.facing || 0) + fz * Math.cos(f.facing || 0) < 0){ fx = -fx; fz = -fz; }",
     "if (fx * Math.cos(f.facing || 0) - fz * Math.sin(f.facing || 0) < 0){ fx = -fx; fz = -fz; } /* engine forward=(cos,-sin); (sin,cos)=right vector made this test degenerate/backwards (2026-12-19) */"),
    ("var SOLE = { maxLift: 0.25, maxIk: 0.10, lifted: 0, ikRaised: 0, peak: 0 };",
     "var SOLE = { maxLift: 0.25, maxIk: 0.12, lifted: 0, ikRaised: 0, peak: 0 }; /* maxIk 0.12 covers measured receiver toe -0.107 */"),
    ("var SOLE_LYING = { down: 1, pinnedDown: 1, knockout: 1, submitted: 1, ropepinned: 1 };",
     "var SOLE_LYING = { down: 1, pinnedDown: 1, knockout: 1, submitted: 1, ropepinned: 1 };\n  var SOLE_IK = { grabbed: 1, deliver: 1 }; /* carried receiver: ankle-IK raise owns toe contact; container lift would break grip alignment */"),
    ("if (f.ragdoll && !SOLE_LYING[f.state] && f.state !== 'getup'",
     "if (f.ragdoll && !SOLE_LYING[f.state] && !SOLE_IK[f.state] && f.state !== 'getup'"),
    ("if (SOLE_LYING[f.state]){\n      A.soleOff = 0;",
     "if (SOLE_LYING[f.state] || SOLE_IK[f.state]){\n      A.soleOff = 0;"),
    ("if (deficit0 > SOLE.maxIk){ var lift0 = Math.min(0.40, deficit0 - SOLE.maxIk);",
     "if (SOLE_LYING[f.state] && deficit0 > SOLE.maxIk){ var lift0 = Math.min(0.40, deficit0 - SOLE.maxIk);"),
    ("""    // fast attack (penetration removed this frame), eased release at 0.9 m/s
    cur = want >= cur ? Math.min(want, cur + 0.9 * dt) : Math.max(want, cur - 0.9 * dt);""",
     """    // INSTANT attack: lift only removes penetration that appeared this
    // frame (toe ends surf+0.002, no float). Capping attack at 0.9m/s
    // left toes -0.08..-0.107 for ~7 frames (gate fails at 2). Release
    // stays eased at 0.9 m/s so the body never drops/pop-floats.
    cur = want >= cur ? want : Math.max(want, cur - 0.9 * dt);"""),
])

# ---- engine src: ropelean, lift caps, ATTIRE volume helpers ----
patch('BANNON_v150.src.html', [
    # ropelean: latch + single writer + axis-fixed fallback
    ("""  Fighter.prototype.startRopeLean = function(edge){
    if (this.ragdoll||this.grappling||this.state==='attack'||this.state==='climb'||this.state==='dive') return false;""",
     """  Fighter.prototype.startRopeLean = function(edge){
    if (this._ropeLeanLatch) return false; // no re-entry while input held (cycle reset lean+clip fade = neck snaps)
    if (this.ragdoll||this.grappling||this.state==='attack'||this.state==='climb'||this.state==='dive') return false;"""),
    ("""  Fighter.prototype.poseRopeLean = function(dt){
    const e=this.ropeEdge; if(!e){ this.state='idle'; this.stateTime=0; return; }
    if (this.stateTime > 0.7){ this.state='idle'; this.stateTime=0; this.ropeEdge=null; return; }   // v70: lean springs back on its own — never a frozen dead-end
    const t=Math.min(this.stateTime/0.22, 1);
    const lean = 0.30*t, sway=Math.sin(this.stateTime*2.2)*0.02;
    this.J.pelvis.set(-e.nx*0.06, 0.92, -e.nz*0.06+sway);
    this.J.chest.set(-e.nx*lean, 1.20, -e.nz*lean+sway);
    this.J.head.set(-e.nx*lean*1.3, 1.48, -e.nz*lean*1.3+sway);
    this.J.shL.set(-e.nx*lean*0.9, 1.22, 0.22); this.J.shR.set(-e.nx*lean*0.9, 1.22, -0.22);
    this.J.haL.set(e.nx*0.08, 1.02, 0.20); this.J.haR.set(e.nx*0.08, 1.02, -0.20);
    this.J.elL.set(-e.nx*0.05, 1.12, 0.24); this.J.elR.set(-e.nx*0.05, 1.12, -0.24);
    this.J.hipL.set(e.nx*0.04, 0.78, 0.13); this.J.hipR.set(e.nx*0.04, 0.78, -0.13);
    this.J.knL.set(0.10, 0.42, 0.15); this.J.knR.set(0.10, 0.42, -0.15);
    this.J.ftL.set(0.06, 0.05, 0.16); this.J.ftR.set(0.06, 0.05, -0.16);
    this._ropeLean = Math.max(this._ropeLean||0, 0.45);
    if (window.ropeHit) window.ropeHit(this.x, this.z, 0.18);
  };""",
     """  Fighter.prototype.poseRopeLean = function(dt){
    const e=this.ropeEdge; if(!e){ this.state='idle'; this.stateTime=0; return; }
    if (this.stateTime > 0.7){ this.state='idle'; this.stateTime=0; this.ropeEdge=null; this._ropeLeanLatch=true; return; }
    this._ropeLean = Math.max(this._ropeLean||0, 0.45);
    if (window.ropeHit) window.ropeHit(this.x, this.z, 0.18);
    // SINGLE WRITER (2026-12-19): ANIMFIX rope_lean clip owns rig2k bodies.
    // The procedural writer fighting the clip crossfade + world normal
    // written root-local sheared head off shoulder line (neck 0.17-0.20m/f).
    const _cur = this._afx && this._afx.cur;
    if (window.ANIMFIX !== false && window.ANIMFIX_REACT !== false &&
        this.model && this.model.userData && this.model.userData.rig2k &&
        _cur && _cur.kind === 'react:rope_lean' && !_cur.out) return;
    // Fallback (no clip resident / non-rig2k): world normal -> root-local
    // (+x = forward() = (cos facing, -sin facing), z lateral).
    const t=Math.min(this.stateTime/0.22, 1);
    const lean = 0.30*t, sway=Math.sin(this.stateTime*2.2)*0.02;
    const c=Math.cos(this.facing), s=Math.sin(this.facing);
    const lx=e.nx*c - e.nz*s, lz=e.nx*s + e.nz*c;
    this.J.pelvis.set(-lx*0.06, 0.92, -lz*0.06+sway);
    this.J.chest.set(-lx*lean, 1.20, -lz*lean+sway);
    if (this.J.neck) this.J.neck.set(-lx*lean*1.15, 1.34, -lz*lean*1.15+sway);
    this.J.head.set(-lx*lean*1.3, 1.48, -lz*lean*1.3+sway);
    this.J.shL.set(-lx*lean*0.9, 1.22,  0.22-lz*lean*0.9);
    this.J.shR.set(-lx*lean*0.9, 1.22, -0.22-lz*lean*0.9);
    this.J.haL.set(lx*0.08, 1.02,  0.20+lz*0.08); this.J.haR.set(lx*0.08, 1.02, -0.20+lz*0.08);
    this.J.elL.set(-lx*0.05, 1.12,  0.24-lz*0.05); this.J.elR.set(-lx*0.05, 1.12, -0.24-lz*0.05);
    this.J.hipL.set(lx*0.04, 0.78,  0.13+lz*0.04); this.J.hipR.set(lx*0.04, 0.78, -0.13+lz*0.04);
    this.J.knL.set(0.10, 0.42, 0.15); this.J.knR.set(0.10, 0.42, -0.15);
    this.J.ftL.set(0.06, 0.05, 0.16); this.J.ftR.set(0.06, 0.05, -0.16);
  };"""),
    # latch clear when input released / away from rope
    ("if (mag>0.06 && (mx*edge.nx+mz*edge.nz)/mag > 0.55){ p.startRopeLean(edge); return; }",
     "if (!(mag>0.06 && (mx*edge.nx+mz*edge.nz)/mag > 0.55)) p._ropeLeanLatch = false;\n            if (mag>0.06 && (mx*edge.nx+mz*edge.nz)/mag > 0.55){ p.startRopeLean(edge); return; }"),
    # lift settle: distance-aware cap, no time-window expiry teleport
    ("""    if (st===2 && (this._liftT||0) < 0.35){ var _p3d=Math.hypot(tx-this.x,tz-this.z); var _p3K = Math.min(1, dt*8); if(_p3d>1e-6) _p3K=Math.min(_p3K,(0.45*Math.min(dt,1/30))/_p3d); this.x = lerp(this.x, tx, _p3K); this.z = lerp(this.z, tz, _p3K); }
    else { this.x = tx; this.z = tz; }""",
     """    { var _rd=Math.hypot(tx-this.x,tz-this.z);
      var _cap=(st===3?1.95:0.90)*Math.min(dt,1/30); /* anchor travel + convergence; flat 0.45 detaches in carry, expiry teleported residual (f892 0.947m) */
      if(_rd>_cap){ this.x+=(tx-this.x)/_rd*_cap; this.z+=(tz-this.z)/_rd*_cap; }
      else { this.x = tx; this.z = tz; } }"""),
    # tether wrapper: capped convergence instead of instant clamp
    ("""      if(dist>max&&dist>0.001){
        this.root.position.x=anchor.x+(dx/dist)*max;
        this.root.position.z=anchor.z+(dz/dist)*max;
        this.x=this.root.position.x; this.z=this.root.position.z;
      }""",
     """      if(dist>max&&dist>0.001){
        const _vmax = (by.grappleStage>=3 ? 1.95 : 0.90); // anchor travel + convergence, never instant clamp (lift teleport)
        const nd = dist - Math.min(dist-max, _vmax*Math.min(dt,1/30));
        this.root.position.x=anchor.x+(dx/dist)*nd;
        this.root.position.z=anchor.z+(dz/dist)*nd;
        this.x=this.root.position.x; this.z=this.root.position.z;
      }"""),
    # ATTIRE volume-helper swing-follow driver
    ("""/* ============================================================== per-frame */
function postPose(f, dt){
  if (!f || !f.model) return;
  try{ updateSpring(f, dt); }catch(e){}
  try{ updateTwist(f); }catch(e){}
}""",
     """/* ============================================ (4) VOLUME-HELPER RBF FOLLOW
 * 49 of 54 weighted H_* helpers sat at rest (zero clip tracks; retail
 * drives them in its RBF/secondary pass). Under DQS axial drive
 * double-rotates (parent already carries twist) and scale drive is
 * origin-space in this shader, so: bind-relative SWING-follow only,
 * twist about segment axis stripped, capped 25deg, rotation only.
 * window.HELPER_RBF=false disables. */
var VOL_RULES = [
  [/^H_(Bicep|Ebw_Out)_[LR]/, 'J_Shoulder_', 0.25],
  [/^H_Delt_[LR]/, 'J_Shoulder_', 0.35],
  [/^H_(Pec|Lat)_[LR]_\\d/, 'J_Shoulder_', 0.20],
  [/^H_(Trap|Neck)_[LR]/, 'J_Head', 0.25],
  [/^H_(Hip_[LR]_OS|Kn_[LR]_OS|Knee_Upper|Leg_Vol)/, 'J_Leg_', 0.25],
  [/^H_Knee_Lower_[LR]/, 'J_Knee_', 0.25]
];
function scanVolume(f){
  if (!f || !f.model || typeof THREE === 'undefined') return null;
  var bones = _boneMap(f), targets = [];
  Object.keys(bones).forEach(function(nm){
    if (/_tw\\d*$/.test(nm) || /_Jig_/.test(nm)) return;
    for (var r = 0; r < VOL_RULES.length; r++){
      if (!VOL_RULES[r][0].test(nm)) continue;
      var side = /_L(_|\\d|$)/.test(nm) ? 'L' : 'R';
      var driver = bones[VOL_RULES[r][1] === 'J_Head' ? 'J_Head' : VOL_RULES[r][1] + side];
      var bone = bones[nm];
      if (!driver || !bone || !bone.parent) return;
      var Mb = _twBindWorld(f.model, bone), Md = _twBindWorld(f.model, driver);
      if (!Mb || !Md) return;
      var bq = new THREE.Quaternion(), dq = new THREE.Quaternion();
      Mb.decompose(new THREE.Vector3(), bq, new THREE.Vector3());
      Md.decompose(new THREE.Vector3(), dq, new THREE.Vector3());
      targets.push({ bone: bone, driver: driver, frac: VOL_RULES[r][2],
        bindWorldQ: bq, driverBindInv: dq.invert(), name: nm });
      return;
    }
  });
  f._vol = targets; return targets;
}
function updateVolume(f){
  if (window.HELPER_RBF === false || !f || !f.model) return;
  if (!f._vol) scanVolume(f);
  if (!f._vol || !f._vol.length || !_tmps()) return;
  var maxDeg = 0;
  for (var i = 0; i < f._vol.length; i++){
    var t = f._vol[i];
    try{
      t.driver.getWorldQuaternion(_tmpQ1);
      var dq = new THREE.Quaternion().copy(_tmpQ1).multiply(t.driverBindInv);
      var ax = new THREE.Vector3(1,0,0).applyQuaternion(_tmpQ1);
      var dot = ax.x*dq.x + ax.y*dq.y + ax.z*dq.z;
      var tw = new THREE.Quaternion(ax.x*dot, ax.y*dot, ax.z*dot, dq.w).normalize();
      var swing = dq.multiply(tw.invert());
      var ang = 2*Math.acos(Math.min(1, Math.abs(swing.w)));
      var k = Math.min(t.frac, ang > 1e-4 ? (25*Math.PI/180)/ang : t.frac);
      var follow = new THREE.Quaternion().slerp(swing, k);
      if (ang*k*180/Math.PI > maxDeg) maxDeg = ang*k*180/Math.PI;
      t.bone.parent.getWorldQuaternion(_tmpQ3);
      t.bone.quaternion.copy(_tmpQ3.invert().multiply(follow).multiply(t.bindWorldQ));
    }catch(e){}
  }
  f._volMaxDeg = +maxDeg.toFixed(1);
}

/* ============================================================== per-frame */
function postPose(f, dt){
  if (!f || !f.model) return;
  try{ updateSpring(f, dt); }catch(e){}
  try{ updateTwist(f); }catch(e){}
  try{ updateVolume(f); }catch(e){}
}"""),
])

# ---- gate: bind-relative prox-frame twist, spine projection, thresholds ----
patch('tools/harness/self_audit_gate.cjs', [
    ("twistUpperArm: 75, twistForearm: 95, twistThigh: 70, // deg, sustained",
     "twistUpperArm: 35, twistForearm: 80, twistThigh: 35, // deg sustained, BIND-RELATIVE prox-frame: source FK upperarm/thigh axial=0 (pure hinge), forearm pronation max 69 (walk); old absolute wrong-frame metric failed referee idle (123>95)"),
    ("""// quaternion [x,y,z,w] swing-twist angle of dist vs prox around world axis
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
function twistDeg(qProx, qDist, axis) {
  const q = qmul([-qProx[0], -qProx[1], -qProx[2], qProx[3]], qDist);""",
     """// quaternion [x,y,z,w] swing-twist angle of dist vs prox around segment
// axis, BIND-RELATIVE. qRel lives in prox-local space, so the world axis
// is rotated into prox space first (old code projected onto world axis:
// measured twist changed with facing, hinge flexion read as candy).
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot = (q, v) => { const [x,y,z,w] = q;
  const ix = w*v[0]+y*v[2]-z*v[1], iy = w*v[1]+z*v[0]-x*v[2],
        iz = w*v[2]+x*v[1]-y*v[0], iw = -x*v[0]-y*v[1]-z*v[2];
  return [ix*w+iw*-x+iy*-z-iz*-y, iy*w+iw*-y+iz*-x-ix*-z, iz*w+iw*-z+ix*-y-iy*-x]; };
function twistDeg(qProx, qDist, axis, bindRelInv) {
  let q = qmul([-qProx[0], -qProx[1], -qProx[2], qProx[3]], qDist);
  if (bindRelInv) q = qmul(q, bindRelInv);
  axis = qrot([-qProx[0], -qProx[1], -qProx[2], qProx[3]], axis);"""),
])

# twistCheck bindRelInv + missing-bind fail-closed (anchors from live file)
s = (ROOT / 'tools/harness/self_audit_gate.cjs').read_text()
old = "const t = twistDeg(Q[prox], Q[dist], ax.map(x => x / al));"
assert s.count(old) == 1
s = s.replace(old, """const bri = f.bindRelInv && f.bindRelInv[kind];
          if (!bri) { S.missingBindFrames = (S.missingBindFrames || 0) + 1; return; }
          const t = twistDeg(Q[prox], Q[dist], ax.map(x => x / al), bri);""")
(ROOT / 'tools/harness/self_audit_gate.cjs').write_text(s)
print('gate twistCheck patched')

patch('tools/harness/self_audit_gate.cjs', [
    # spine twist about spine axis, not XZ projection (lean inflates)
    ("""          const shx = sl[0]-sr[0], shz = sl[2]-sr[2], hpx = J.J_Leg_L[0]-J.J_Leg_R[0], hpz = J.J_Leg_L[2]-J.J_Leg_R[2];
          const dnm = (Math.hypot(shx, shz) || 1) * (Math.hypot(hpx, hpz) || 1);
          const spineTw = Math.acos(Math.max(-1, Math.min(1, (shx*hpx + shz*hpz) / dnm))) * 180 / Math.PI;""",
     """          const sp = [ch[0]-hips[0], ch[1]-hips[1], ch[2]-hips[2]];
          const spl = Math.hypot(...sp) || 1; const u = sp.map(x => x / spl);
          const perp = v => { const d = v[0]*u[0]+v[1]*u[1]+v[2]*u[2];
            const p = [v[0]-d*u[0], v[1]-d*u[1], v[2]-d*u[2]];
            const l = Math.hypot(...p) || 1; return p.map(x => x / l); };
          const _sa = perp([sl[0]-sr[0], sl[1]-sr[1], sl[2]-sr[2]]);
          const _sb = perp([J.J_Leg_L[0]-J.J_Leg_R[0], J.J_Leg_L[1]-J.J_Leg_R[1], J.J_Leg_L[2]-J.J_Leg_R[2]]);
          const _cr = [_sa[1]*_sb[2]-_sa[2]*_sb[1], _sa[2]*_sb[0]-_sa[0]*_sb[2], _sa[0]*_sb[1]-_sa[1]*_sb[0]];
          const spineTw = Math.abs(Math.atan2(_cr[0]*u[0]+_cr[1]*u[1]+_cr[2]*u[2],
            _sa[0]*_sb[0]+_sa[1]*_sb[1]+_sa[2]*_sb[2])) * 180 / Math.PI;
          S.spineTwistMaxDeg = Math.max(S.spineTwistMaxDeg || 0, +spineTw.toFixed(0));"""),
    ("fail('below-floor', r.frame, who, `${j} y=${pos[1].toFixed(3)} floor=${floor.toFixed(3)} sustained ${belowRun[j]}f`);",
     "fail('below-floor', r.frame, who, `${j} y=${pos[1].toFixed(3)} floor=${floor.toFixed(3)} state=${f.state} sustained ${belowRun[j]}f`);"),
    ("""    if (S.missingQuatFrames > rows.length * 0.01)
      fail('telemetry-missing-quats', -1, who,
        `${S.missingQuatFrames}/${rows.length}f missing jointQuats — twist gate blind, fail-closed`);""",
     """    if (S.missingQuatFrames > rows.length * 0.01)
      fail('telemetry-missing-quats', -1, who,
        `${S.missingQuatFrames}/${rows.length}f missing jointQuats — twist gate blind, fail-closed`);
    if ((S.missingBindFrames || 0) > rows.length * 0.01)
      fail('telemetry-missing-bind', -1, who,
        `${S.missingBindFrames}/${rows.length}f missing bindRelInv — twist gate blind, fail-closed`);"""),
    # synth: identity bindRelInv so self-test exercises bind-relative path
    ("model: [x, 0, 0], modelYaw: 0, joints, jointQuats,",
     """model: [x, 0, 0], modelYaw: 0, joints, jointQuats,
        bindRelInv: Object.fromEntries(['candy-twist-upperarm-l','candy-twist-upperarm-r',
          'candy-twist-forearm-l','candy-twist-forearm-r','candy-twist-thigh-l','candy-twist-thigh-r']
          .map(k => [k, [0, 0, 0, 1]])),"""),
])

# ---- proof harness: sample bindRelInv per fighter ----
patch('tools/harness/selfaudit_proof.cjs', [
    ("""        const joints = {}, jointQuats = {}, v = new THREE.Vector3(), q = new THREE.Quaternion();""",
     """        if (!f.__auditBind) { f.__auditBind = {};
          const SEG = [['candy-twist-upperarm-l','J_Shoulder_L','J_Elbow_L'],
            ['candy-twist-upperarm-r','J_Shoulder_R','J_Elbow_R'],
            ['candy-twist-forearm-l','J_Elbow_L','J_Wrist_L'],
            ['candy-twist-forearm-r','J_Elbow_R','J_Wrist_R'],
            ['candy-twist-thigh-l','J_Leg_L','J_Knee_L'],
            ['candy-twist-thigh-r','J_Leg_R','J_Knee_R']];
          const bindQ = bone => { let M = null;
            if (f.model) f.model.traverse(o => { if (M || !o.isSkinnedMesh || !o.skeleton) return;
              const i = o.skeleton.bones.indexOf(bone);
              if (i >= 0 && o.skeleton.boneInverses[i]) M = o.skeleton.boneInverses[i].clone().invert(); });
            if (!M) return null;
            const qq = new THREE.Quaternion();
            M.decompose(new THREE.Vector3(), qq, new THREE.Vector3()); return qq; };
          for (const [kind, a, b] of SEG) {
            const qa = f.__auditBones[a] && bindQ(f.__auditBones[a]);
            const qb = f.__auditBones[b] && bindQ(f.__auditBones[b]);
            if (qa && qb) { const rel = qa.invert().multiply(qb).invert();
              f.__auditBind[kind] = [+rel.x.toFixed(4), +rel.y.toFixed(4), +rel.z.toFixed(4), +rel.w.toFixed(4)]; } } }
        const joints = {}, jointQuats = {}, v = new THREE.Vector3(), q = new THREE.Quaternion();"""),
    ("clip: slot(f._afx && f._afx.cur), prevClip: slot(f._afx && (f._afx.prev || (f._afx.olds && f._afx.olds[f._afx.olds.length-1]))), joints, jointQuats,",
     "clip: slot(f._afx && f._afx.cur), prevClip: slot(f._afx && (f._afx.prev || (f._afx.olds && f._afx.olds[f._afx.olds.length-1]))), joints, jointQuats, bindRelInv: f.__auditBind, volMaxDeg: f._volMaxDeg || 0,"),
])
print('OK')
