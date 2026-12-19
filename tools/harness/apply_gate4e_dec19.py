#!/usr/bin/env python3
"""GATE4e (2026-12-19): run4 FAIL1 knee attack (support lock pull-back
+ clip motion stack), run5 arm unfold regressed (final depop lag:
cross 14f, hand-behind). Remove final depop (tightened axial/spine
ramps + guard ramp bound the stack), attack lock drift release 0.12
and ankle cap 0.05 in attack.
Run: python3 tools/harness/apply_gate4e_dec19.py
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

patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_DEPOP) window.BANNON_DEPOP(f, f._afxDt); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard; GATE4d final depop continuity vs prev final bounds stacked corrections (elbow 0.299), footIK last (ankle cap bounds knee) */""",
     """if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard, footIK last; GATE4e NO final depop (lag regressed unfold cross14/hand-behind run5; ramps bound stack) */"""),
])
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""      if (!S.out && ((!okAtk && F.y > rest + FIK.release) || Math.hypot(F.x - S.p.x, F.z - S.p.z) > FIK.maxDrift)) S.out = true; /* GATE4d no y-release in attack: aim lift is the defect, lock holds support foot */""",
     """      if (!S.out && ((!okAtk && F.y > rest + FIK.release) || Math.hypot(F.x - S.p.x, F.z - S.p.z) > (okAtk && !ok ? 0.12 : FIK.maxDrift))) S.out = true; /* GATE4d no y-release in attack; GATE4e attack drift release 0.12 (lock pull-back + clip motion knee 0.291) */"""),
    ("""      var _td = T.distanceTo(F); if (_td > 0.10) T.sub(F).multiplyScalar(0.10 / _td).add(F); /* GATE4b ankle correction cap: final footIK lock snap jumped knee 0.307/row */""",
     """      var _td = T.distanceTo(F), _tcap = (okAtk && !ok) ? 0.05 : 0.10; if (_td > _tcap) T.sub(F).multiplyScalar(_tcap / _td).add(F); /* GATE4b ankle cap; GATE4e attack cap 0.05 */"""),
])
print('GATE4e patch done')

# run6: spine-twist taunt 115 (taunt not in SPINE_STATES), toe below-floor
# attack (final footIK pitches toe under after sole residual)
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""deliver:1, getup:1 }; // GATE3 getup:""",
     """deliver:1, getup:1, taunt:1 }; // GATE4e taunt spine 115 sustained; GATE3 getup:"""),
    ("""  window.BANNON_FOOT_IK = footIK; /* GATE4 foot lock must be final leg writer, not depop/axial after it */""",
     """  window.BANNON_FOOT_IK = footIK; /* GATE4 foot lock must be final leg writer, not depop/axial after it */
  window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */"""),
])
patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard, footIK last; GATE4e NO final depop (lag regressed unfold cross14/hand-behind run5; ramps bound stack) */""",
     """if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); /* GATE4c axial after limbGuard, footIK last; GATE4e no final depop, sole residual after footIK (toe -0.036 attack) */"""),
])
print('GATE4e run6 addenda done')
