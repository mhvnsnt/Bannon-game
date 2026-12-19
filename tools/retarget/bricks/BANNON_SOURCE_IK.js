/* BANNON_SOURCE_IK — source-guide IK layer (2026-12-16).
 *
 * Why: a 2K26 clip is FK rotations only. The AnimIT source carries no IK
 * targets (J_FootIK_L/R are identity zero tracks in the clip files; retail
 * IK is a runtime layer). On the auto bodies (58 joints, arms ~17% shorter
 * than the 2K26 source skeleton, no helper/twist bones) FK rotations alone
 * cannot land hands/feet on the source contacts, and the engine's aim
 * retarget then slerps toward the puppet joints (0.3-0.7/frame), clamps
 * bend, and leashes arms 25% back to rest — so the visible skeleton never
 * actually reaches the guide pose the clip authored. Measured offline
 * (tools/ik/source_guide_ik.py, Death Valley Driver 2 + Chokeslam 6):
 * hand position error vs source guide 61-83 cm mean FK-only, 2-4 cm mean
 * after guide IK; feet 67-96 cm -> ~9 cm.
 *
 * What: after updateFighterModel, while a clip is driving this fighter,
 * aim every mapped bone EXACTLY at its guide joint (the puppet joint the
 * clip pose set: pelvis/chest/head, sh/el/ha, hip/kn/ft — the FK joint
 * positions baked from the source clip), in chain order, no slerp, no
 * clamp, no leash. Upper+fore segments aimed at elbow/knee then hand/foot
 * joints is the analytic two-bone solution when segment lengths match;
 * when the model's limb is shorter than the guide reach the direction
 * stays exact and the shortfall is measured in stats, never hidden.
 * 2K-rig bodies are skipped: their FK is already exact on the source
 * skeleton and the puppet joints are not their guide.
 *
 * CORE FIX lane B (2026-12-17): wired into the html (injection had been
 * blocked; brick_refs was 0 in all three engine files) and extended from
 * clip-only to the states where the guide joints are authored truth:
 * attack (procedural strike pose), grab/grabbed/deliver (grip pose).
 * In a grapple the ARM segments are left to BANNON_GRIPIK, which targets
 * the victim's real GLB bones — this layer solving arms to the puppet
 * joints afterwards would undo that contact. Spine/legs still solve.
 * Segments whose first bone child is not the segment end (wrist->finger,
 * neck->head, ankle->toe) are skipped: aiming by a wrong child twists
 * the bone instead of placing the joint.
 *
 * Kill switch: window.SOURCE_IK = false.
 * Stats: window.BANNON_SOURCE_IK.stats() — frames, hand/foot end error
 * cm before/after (mean/max), clamped (unreachable) count.
 */
(function () {
  'use strict';
  if (window.BANNON_SOURCE_IK) return;
  var ST = { frames: 0, solves: 0, clamped: 0, lastErr: null,
             handBefore: 0, handAfter: 0, handN: 0, handMaxAfter: 0,
             footBefore: 0, footAfter: 0, footN: 0, footMaxAfter: 0 };
  var ORDER = { pelvis: 0, spineLow: 1, spineMid: 1, chest: 1,
                shL: 2, shR: 2, hipL: 2, hipR: 2,
                elL: 3, elR: 3, knL: 3, knR: 3 };
  var _v1 = null, _v2 = null, _v3 = null, _q1 = null, _q2 = null;
  function tmp() {
    if (!_v1) {
      var T = window.THREE;
      _v1 = new T.Vector3(); _v2 = new T.Vector3(); _v3 = new T.Vector3();
      _q1 = new T.Quaternion(); _q2 = new T.Quaternion();
    }
  }
  function boneWorldPos(bone, out) {
    bone.updateWorldMatrix(true, false);
    return out.setFromMatrixPosition(bone.matrixWorld);
  }
  function childBone(bone) {
    for (var i = 0; i < bone.children.length; i++)
      if (bone.children[i].isBone) return bone.children[i];
    return null;
  }
  /* Aim `bone` so its child joint direction points at world `target`.
     Exact set: world-quat delta from current child dir to target dir,
     converted to local through the parent world quat. Roll is preserved
     (minimal-twist delta), matching the offline solver. */
  function aimBone(bone, target) {
    var child = childBone(bone);
    if (!child) return false;
    tmp();
    var bp = boneWorldPos(bone, _v1).clone();
    var cp = boneWorldPos(child, _v2).clone();
    var cur = cp.sub(bp);
    var want = _v3.set(target.x, target.y, target.z).sub(bp);
    if (cur.lengthSq() < 1e-10 || want.lengthSq() < 1e-10) return false;
    cur.normalize(); want.normalize();
    _q1.setFromUnitVectors(cur, want);            // world delta
    bone.getWorldQuaternion(_q2);
    _q1.multiply(_q2);                            // new world quat
    if (bone.parent) {
      var pq = new window.THREE.Quaternion();
      bone.parent.getWorldQuaternion(pq);
      pq.invert();
      bone.quaternion.copy(pq.multiply(_q1));
    } else {
      bone.quaternion.copy(_q1);
    }
    bone.updateWorldMatrix(false, true);
    return true;
  }
  function endError(f, bone, jointName) {
    var child = childBone(bone);
    if (!child || !f.worldJoint) return null;
    tmp();
    var cp = boneWorldPos(child, _v1);
    var t = f.worldJoint(jointName);
    if (!t) return null;
    return Math.hypot(cp.x - t.x, cp.y - t.y, cp.z - t.z) * 100; // cm
  }
  function solveFor(f) {
    if (window.SOURCE_IK === false) return;
    if (!f || !f.model || f.ragdoll) return;
    var m = f.model;
    if (!m.userData || !m.userData.mapped || m.userData.rig2k) return;
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    var clipDriving = !!(f._clipDriveAt && (now - f._clipDriveAt) < 120);
    var combat = (f.state === 'attack' || f.state === 'grab' ||
                  f.state === 'grabbed' || f.state === 'deliver');
    if (!clipDriving && !combat) return; // guide joints are authored truth only here
    if (!f.worldJoint) return;
    var grappling = !!(f.grappling || (f.grabbedBy && (f.grabbedBy.grappleStage|0) >= 1 &&
                                        (f.grabbedBy.grappleStage|0) <= 3));
    var segs = m.userData.mapped.slice().sort(function (a, b) {
      return (ORDER[a.fromJ] != null ? ORDER[a.fromJ] : 9) -
             (ORDER[b.fromJ] != null ? ORDER[b.fromJ] : 9);
    });
    ST.frames++;
    for (var i = 0; i < segs.length; i++) {
      var mp = segs[i];
      if (!mp.bone || !mp.toJ) continue;
      if (ORDER[mp.fromJ] == null) continue;      // wrist/neck/ankle: wrong-child aim
      if (grappling && (mp.fromJ === 'shL' || mp.fromJ === 'shR' ||
                        mp.fromJ === 'elL' || mp.fromJ === 'elR' ||
                        mp.toJ === 'shL' || mp.toJ === 'shR')) continue; // GRIPIK owns grapple hands
      var isHand = (mp.toJ === 'haL' || mp.toJ === 'haR');
      var isFoot = (mp.toJ === 'ftL' || mp.toJ === 'ftR');
      var before = (isHand || isFoot) ? endError(f, mp.bone, mp.toJ) : null;
      var target = f.worldJoint(mp.toJ);
      if (!target) continue;
      if (aimBone(mp.bone, target)) ST.solves++;
      if (before != null) {
        var after = endError(f, mp.bone, mp.toJ);
        if (after != null) {
          if (after > 2) ST.clamped++;   // guide reach beyond this limb's length
          if (isHand) {
            ST.handBefore += before; ST.handAfter += after; ST.handN++;
            if (after > ST.handMaxAfter) ST.handMaxAfter = after;
          } else {
            ST.footBefore += before; ST.footAfter += after; ST.footN++;
            if (after > ST.footMaxAfter) ST.footMaxAfter = after;
          }
        }
      }
    }
    if (m.updateMatrixWorld) m.updateMatrixWorld(true);
  }
  (function arm(n) {
    n = n || 0;
    if (typeof window.updateFighterModel === 'function' &&
        !window.updateFighterModel.__sourceik) {
      var o = window.updateFighterModel;
      var w = function (f) {
        var r = o.apply(this, arguments);
        var _lb = null; try { _lb = snapSI(f); } catch (e) {} /* GATE4b ledger isolates sourceik only */
        try { solveFor(f); }
        catch (e) { ST.lastErr = String(e && e.message).slice(0, 140); }
        try { var _la = snapSI(f); if (_lb && _la) (f._layers = f._layers || {}).sourceik = { name: 'sourceik', before: _lb, after: _la }; } catch (e) {} /* GATE4 post-grip writer ledger */
        return r;
      };
      function snapSI(f){ if (!f || !f.model || !window.__boneOf || !window.THREE) return null;
        var out = {}, v = new window.THREE.Vector3();
        ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm);
          if (b){ b.getWorldPosition(v); out[nm] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; } });
        return out; }
      for (var k in o) { if (/^__/.test(k)) w[k] = o[k]; }
      w.__sourceik = 1;
      window.updateFighterModel = w;
      try { console.log('%c[BANNON_SOURCE_IK] armed — clip guide joints drive mapped bones exactly (two-bone arms/legs)', 'color:#7CFC00'); } catch (e) {}
      return;
    }
    if (n > 240) return;
    setTimeout(function () { arm(n + 1); }, 250);
  })(0);
  window.BANNON_SOURCE_IK = {
    solveFor: solveFor,
    stats: function () {
      return {
        frames: ST.frames, solves: ST.solves, clamped: ST.clamped,
        lastErr: ST.lastErr,
        handErrCm: ST.handN ? { beforeMean: +(ST.handBefore / ST.handN).toFixed(1),
                                afterMean: +(ST.handAfter / ST.handN).toFixed(1),
                                afterMax: +ST.handMaxAfter.toFixed(1), n: ST.handN } : null,
        footErrCm: ST.footN ? { beforeMean: +(ST.footBefore / ST.footN).toFixed(1),
                                afterMean: +(ST.footAfter / ST.footN).toFixed(1),
                                afterMax: +ST.footMaxAfter.toFixed(1), n: ST.footN } : null
      };
    },
    reset: function () {
      ST.frames = 0; ST.solves = 0; ST.clamped = 0; ST.lastErr = null;
      ST.handBefore = 0; ST.handAfter = 0; ST.handN = 0; ST.handMaxAfter = 0;
      ST.footBefore = 0; ST.footAfter = 0; ST.footN = 0; ST.footMaxAfter = 0;
    }
  };
})();
