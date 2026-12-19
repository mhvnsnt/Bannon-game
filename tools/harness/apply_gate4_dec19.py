#!/usr/bin/env python3
"""GATE4 (2026-12-19, main 07cd35e): final-writer limbGuard+footIK after
last depop (post-deliver arm unfold 20-24 rows -> guard was depop-capped
twice; foot lock was rotated off by depop/axial after it), elbow
pelvis-plane trigger + pole bias, full layer ledger (grip/sourceik/
attire, wrist+elbow) to trace post-grip arm writer, planted-slide
per-state stats (diagnostic only, thresholds untouched).
Anchors asserted; drift fails loud.
Run: python3 tools/harness/apply_gate4_dec19.py
Then: python3 tools/retarget/inject_animfix.py && python3 tools/retarget/inject_source_ik.py; node scripts/build_web.cjs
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

# ---------- ANIMFIX brick ----------
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    # exports: limbGuard/footIK for final-writer re-run in grip wrapper
    ("""  window.BANNON_AXIAL_PAIR = axialPair;
  window.BANNON_AXIAL_CLAMP = axialClamp;
  window.BANNON_SPINE_CAP = spineCap;
  window.BANNON_DEPOP = depop;""",
     """  window.BANNON_AXIAL_PAIR = axialPair;
  window.BANNON_AXIAL_CLAMP = axialClamp;
  window.BANNON_SPINE_CAP = spineCap;
  window.BANNON_DEPOP = depop;
  window.BANNON_LIMB_GUARD = limbGuard; /* GATE4 final-writer re-run after last depop (grip wrapper) */
  window.BANNON_FOOT_IK = footIK; /* GATE4 foot lock must be final leg writer, not depop/axial after it */"""),
    # solve2 pole bias (elbow unfold direction, limbGuard-set, legs never set it)
    ("""    C._pole = pole.clone();
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));""",
     """    C._pole = pole.clone();
    if (C._poleBias){ /* GATE4 elbow unfold: bias bend plane forward+own-side so a folded elbow rotates out from behind the pelvis instead of only the wrist translating */
      var _bv = new THREE.Vector3(C._poleBias.x, 0, C._poleBias.z);
      _bv.sub(_v3.copy(u).multiplyScalar(_bv.dot(u)));
      if (_bv.lengthSq() > 1e-8){ pole.lerp(_bv.normalize(), C._poleBias.k).normalize(); C._pole = pole.clone(); } }
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));"""),
    # limbGuard elbow pelvis-plane trigger (gate measures pelvis, guard measured chest)
    ("""      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && !latPush &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.02)) return;""",
     """      var fpe = fp(E); /* GATE4 gate elbow-behind is pelvis-plane fp<-0.14; chest-plane fe hid it when hunched */
      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush &&
          !((f.state === 'idle' || f.state === 'block' || f.state === 'guard') && fp(W) < -0.02)) return;"""),
    ("""      var push = Math.min(Math.min(fp(W) < -0.25 ? 0.50 : 0.30, 0.10 + 0.15 * (f._gAge || 0)), Math.max( /* GATE3 deep-behind idle (getup clip inherited, fp -0.43) needs full push; depop bounds wrist step */-0.18 - fw, -0.14 - fe, _cuff ? 0.02 - fw : 0, _cuffP ? -0.02 - fp(W) : 0, _idleLike ? 0.04 - fp(W) : 0, 0)); // GATE3 full push after depop (prev final corrected; capped push left hand-behind sustained vs a writer re-posing each frame)
      if (!(push > 0.005) && !latPush) return;
      C.foot.getWorldQuaternion(_q3); var wq = _q3.clone();
      solve2(C, new THREE.Vector3(W.x + fx * push + lx * latPush, W.y, W.z + fz * push + lz * latPush));""",
     """      var push = Math.min(Math.min(fp(W) < -0.25 ? 0.50 : 0.30, 0.10 + 0.15 * (f._gAge || 0)), Math.max( /* GATE3 deep-behind idle (getup clip inherited, fp -0.43) needs full push; depop bounds wrist step */-0.18 - fw, -0.14 - fe, _cuff ? 0.02 - fw : 0, _cuffP ? -0.02 - fp(W) : 0, _idleLike ? 0.04 - fp(W) : 0, fpe < -0.12 ? -0.08 - fpe : 0, 0)); // GATE3 full push after depop (prev final corrected; capped push left hand-behind sustained vs a writer re-posing each frame); GATE4 elbow pelvis target -0.08 (gate -0.14)
      if (!(push > 0.005) && !latPush && fpe >= -0.12) return;
      C.foot.getWorldQuaternion(_q3); var wq = _q3.clone();
      if (fpe < -0.12 || _cuff || _cuffP) C._poleBias = { x: fx + (pair[0] === 'L' ? lx : -lx) * 0.5, z: fz + (pair[0] === 'L' ? lz : -lz) * 0.5, k: Math.min(0.6, 0.2 + 0.2 * (f._gAge || 0)) }; /* GATE4 unfold elbow forward+own-side, ramped */
      solve2(C, new THREE.Vector3(W.x + fx * push + lx * latPush, W.y, W.z + fz * push + lz * latPush));
      C._poleBias = null;"""),
    # ledger: elbows too (discontinuity is elbow-first)
    ("""    ['J_Wrist_L', 'J_Wrist_R'].forEach(function(n){ var b = window.__boneOf(f.model, n);""",
     """    ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(n){ var b = window.__boneOf(f.model, n); /* GATE4 ledger elbows/shoulders */"""),
])

# ---------- src: grip wrapper final guards + ledger elbows ----------
patch('BANNON_v150.src.html', [
    ("""        var r = o.apply(this, arguments); try{ solveFor(f); }catch(e){ ST.lastErr = String(e&&e.message).slice(0,140); } try{ if (window.BANNON_DEPOP) window.BANNON_DEPOP(f, f._afxDt); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_SPINE_CAP) window.BANNON_SPINE_CAP(f); }catch(e){} /* GATE3 depop BEFORE axial: depop after axial undid twist correction (grab upperarm 108 sustained) */ /* GATE3 grip IK pole-flip elbow/wrist 0.28-0.37 after depop: continuity re-cap after grip; GATE3: grip IK is the outer writer in grab/grabbed and re-twisted arms past axial caps (grab upperarm 81-98deg sustained); re-clamp after grip, wrist position kept by axial rotation about segment axis */""",
     """        var r = o.apply(this, arguments); try{ solveFor(f); }catch(e){ ST.lastErr = String(e&&e.message).slice(0,140); } try{ if (window.BANNON_DEPOP) window.BANNON_DEPOP(f, f._afxDt); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_SPINE_CAP) window.BANNON_SPINE_CAP(f); if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); }catch(e){} /* GATE4 limbGuard+footIK FINAL writers after last depop: guard correction was depop-capped twice (post-deliver idle cross/behind 20-24 rows vs 9-12 sustain bars) and depop/axial rotated planted feet off footIK locks (slide p90 tail); ramp caps in guard bound the step, prev final already corrected */ /* GATE3 depop BEFORE axial: depop after axial undid twist correction (grab upperarm 108 sustained) */ /* GATE3 grip IK pole-flip elbow/wrist 0.28-0.37 after depop: continuity re-cap after grip; GATE3: grip IK is the outer writer in grab/grabbed and re-twisted arms past axial caps (grab upperarm 81-98deg sustained); re-clamp after grip, wrist position kept by axial rotation about segment axis */"""),
    ("""    ['J_Wrist_L', 'J_Wrist_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm);""",
     """    ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm); /* GATE4 ledger elbows/shoulders */"""),
    # SOURCE_IK wrapper ledger (post-grip writer trace)
    ("""      var w = function (f) {
        var r = o.apply(this, arguments);
        try { solveFor(f); }
        catch (e) { ST.lastErr = String(e && e.message).slice(0, 140); }
        return r;
      };""",
     """      var w = function (f) {
        var _lb = null; try { _lb = snapSI(f); } catch (e) {}
        var r = o.apply(this, arguments);
        try { solveFor(f); }
        catch (e) { ST.lastErr = String(e && e.message).slice(0, 140); }
        try { var _la = snapSI(f); if (_lb && _la) (f._layers = f._layers || {}).sourceik = { name: 'sourceik', before: _lb, after: _la }; } catch (e) {} /* GATE4 post-grip writer ledger */
        return r;
      };
      function snapSI(f){ if (!f || !f.model || !window.__boneOf || !window.THREE) return null;
        var out = {}, v = new window.THREE.Vector3();
        ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm);
          if (b){ b.getWorldPosition(v); out[nm] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; } });
        return out; }"""),
    # attire postPose ledger (last known writer; telemetry diff = unknown writer after)
    ("""function postPose(f, dt){
  if (!f || !f.model) return;
  try{ updateSpring(f, dt); }catch(e){}
  try{ updateTwist(f); }catch(e){}
  try{ updateVolume(f); }catch(e){}
}""",
     """function postPose(f, dt){
  if (!f || !f.model) return;
  var _lb = null; try{ _lb = _attSnap(f); }catch(e){}
  try{ updateSpring(f, dt); }catch(e){}
  try{ updateTwist(f); }catch(e){}
  try{ updateVolume(f); }catch(e){}
  try{ var _la = _attSnap(f); if (_lb && _la) (f._layers = f._layers || {}).attire = { name: 'attire-postpose', before: _lb, after: _la }; }catch(e){} /* GATE4 post-grip writer ledger */
}
function _attSnap(f){ if (!f || !f.model || !window.__boneOf || !window.THREE) return null;
  var out = {}, v = new window.THREE.Vector3();
  ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm);
    if (b){ b.getWorldPosition(v); out[nm] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; } });
  return out; }"""),
])

# ---------- SOURCE_IK brick mirror (inject_source_ik.py) ----------
import os
if os.path.exists(ROOT / 'tools/retarget/inject_source_ik.py'):
    print('source-ik injector present; brick patch attempted separately if anchor matches')
    try:
        patch('tools/retarget/bricks/BANNON_SOURCE_IK.js', [
            ("""      var w = function (f) {
        var r = o.apply(this, arguments);
        try { solveFor(f); }
        catch (e) { ST.lastErr = String(e && e.message).slice(0, 140); }
        return r;
      };""",
             """      var w = function (f) {
        var _lb = null; try { _lb = snapSI(f); } catch (e) {}
        var r = o.apply(this, arguments);
        try { solveFor(f); }
        catch (e) { ST.lastErr = String(e && e.message).slice(0, 140); }
        try { var _la = snapSI(f); if (_lb && _la) (f._layers = f._layers || {}).sourceik = { name: 'sourceik', before: _lb, after: _la }; } catch (e) {} /* GATE4 post-grip writer ledger */
        return r;
      };
      function snapSI(f){ if (!f || !f.model || !window.__boneOf || !window.THREE) return null;
        var out = {}, v = new window.THREE.Vector3();
        ['J_Wrist_L', 'J_Wrist_R', 'J_Elbow_L', 'J_Elbow_R', 'J_Shoulder_L', 'J_Shoulder_R'].forEach(function(nm){ var b = window.__boneOf(f.model, nm);
          if (b){ b.getWorldPosition(v); out[nm] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]; } });
        return out; }"""),
        ])
    except AssertionError as e:
        print('source-ik brick anchor mismatch (src patched; check injector):', e)

# ---------- gate: planted per-state diagnostic ----------
patch('tools/harness/self_audit_gate.cjs', [
    ("""        if (b[1] < floor + C.plantedY && a[1] < floor + C.plantedY && vy < C.plantedVy)
          S.plantedSlide.push(Math.hypot(b[0] - a[0], b[2] - a[2]) / dt);""",
     """        if (b[1] < floor + C.plantedY && a[1] < floor + C.plantedY && vy < C.plantedVy) {
          const _sp = Math.hypot(b[0] - a[0], b[2] - a[2]) / dt;
          S.plantedSlide.push(_sp);
          (S._plantedByState = S._plantedByState || {})[f.state] = (S._plantedByState[f.state] || []).concat(_sp); // GATE4 diagnostic only
        }"""),
    ("""    S.plantedFrames = S.plantedSlide.length;
    delete S.plantedSlide;""",
     """    S.plantedFrames = S.plantedSlide.length;
    delete S.plantedSlide;
    if (S._plantedByState) { S.plantedByState = {}; for (const k in S._plantedByState) { const arr = S._plantedByState[k];
      S.plantedByState[k] = { n: arr.length, p90: +pct(arr, 0.9).toFixed(3), max: +Math.max(...arr).toFixed(3) }; }
      delete S._plantedByState; } // GATE4 diagnostic only, thresholds untouched"""),
])
print('GATE4 patch done')
