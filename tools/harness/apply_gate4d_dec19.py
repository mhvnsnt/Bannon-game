#!/usr/bin/env python3
"""GATE4d (2026-12-19): run3 FAIL 3. Elbow 0.299 deliver->idle first row
(spine+axial+guard corrections stack same row, ramps 0.35rad first row);
strike-feet-float 21f (aim writer folds both legs during procedural
LEO CROSS, no clip owns legs, footIK locks cleared in attack).
Fixes: final depop continuity in grip wrapper before footIK, axial/spine
ramp 0.18+0.18age, attack support-foot lock (lower foot only, no
y-release in attack, drift release kept).
Run: python3 tools/harness/apply_gate4d_dec19.py
Then: python3 tools/retarget/inject_animfix.py && node scripts/build_web.cjs --force && cp BANNON_v150.html index.html && cp BANNON_v150.html public/index.html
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

patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""    var _axCap = Math.min(1.2, 0.35 + 0.35 * ((window.__gAgeF && window.__gAgeF._gAge) || 0)); excess = Math.max(-_axCap, Math.min(_axCap, excess)); // GATE3 full excess (ramped on state entry), guard after depop: capped correction + depop-after-guards reached equilibrium ABOVE cap vs writers re-posing each frame (perch spine 70-137deg, grab twist sustained); prev final was capped, so continuity is the writer's own motion""",
     """    var _axCap = Math.min(1.2, 0.18 + 0.18 * ((window.__gAgeF && window.__gAgeF._gAge) || 0)); excess = Math.max(-_axCap, Math.min(_axCap, excess)); // GATE3 full excess ramped; GATE4d first-row 0.35rad stacked with spine+guard = elbow 0.299 deliver->idle"""),
    ("""    var _spCap = Math.min(1.6, 0.35 + 0.35 * (f._gAge || 0)); excess = Math.max(-_spCap, Math.min(_spCap, excess)); // GATE3 full excess after depop (ramped on state entry) (see axial): 0.5rad cap + depop-after left perch twist 70-137deg sustained vs aim writer re-posing each frame""",
     """    var _spCap = Math.min(1.6, 0.18 + 0.18 * (f._gAge || 0)); excess = Math.max(-_spCap, Math.min(_spCap, excess)); // GATE3 full excess ramped; GATE4d first-row stack (see axial)"""),
    # attack support-foot lock
    ("""    var k = A && A.cur && !A.cur.out && A.cur.w > 0.5 ? A.cur.kind : null, ok = (k === 'idle' || k === 'stance' || k === 'loco');""",
     """    var k = A && A.cur && !A.cur.out && A.cur.w > 0.5 ? A.cur.kind : null, ok = (k === 'idle' || k === 'stance' || k === 'loco');
    var okAtk = (f.state === 'attack'); /* GATE4d support-foot lock in attack: aim writer folded both legs (toes 0.95m, strike-float 21f) when no clip owned legs */"""),
    ("""    m.updateMatrixWorld(true);
    ['L', 'R'].forEach(function(side){
      var C = legChain(m, side); if (!C) return; var S = L[side];
      var F = C.foot.getWorldPosition(new THREE.Vector3());
      if (!ok){ L[side] = null; return; }
      if (!S){ if (F.y < rest + FIK.lockUp){ L[side] = { p: F.clone(), w: 1, out: false }; FIK.locks++; } return; }
      if (!S.out && (F.y > rest + FIK.release || Math.hypot(F.x - S.p.x, F.z - S.p.z) > FIK.maxDrift)) S.out = true;""",
     """    m.updateMatrixWorld(true);
    var _fy = {}, _sup = null;
    if (okAtk && !ok){ ['L', 'R'].forEach(function(sd){ var C0 = legChain(m, sd); _fy[sd] = C0 ? C0.foot.getWorldPosition(new THREE.Vector3()).y : 9; });
      _sup = L.L ? 'L' : L.R ? 'R' : (_fy.L <= _fy.R ? 'L' : 'R'); }
    ['L', 'R'].forEach(function(side){
      var C = legChain(m, side); if (!C) return; var S = L[side];
      var F = C.foot.getWorldPosition(new THREE.Vector3());
      if (!ok && !(okAtk && side === _sup)){ if (!okAtk) L[side] = null; return; }
      if (!S){ if (F.y < rest + FIK.lockUp){ L[side] = { p: F.clone(), w: 1, out: false }; FIK.locks++; } return; }
      if (!S.out && ((!okAtk && F.y > rest + FIK.release) || Math.hypot(F.x - S.p.x, F.z - S.p.z) > FIK.maxDrift)) S.out = true; /* GATE4d no y-release in attack: aim lift is the defect, lock holds support foot */"""),
])
patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard: solve2 re-twisted upperarm 82-86 sustained; axial keeps elbow/wrist, footIK last for legs */""",
     """if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_DEPOP) window.BANNON_DEPOP(f, f._afxDt); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard; GATE4d final depop continuity vs prev final bounds stacked corrections (elbow 0.299), footIK last (ankle cap bounds knee) */"""),
])
print('GATE4d patch done')
