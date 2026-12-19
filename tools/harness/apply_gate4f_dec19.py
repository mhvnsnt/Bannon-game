#!/usr/bin/env python3
"""GATE4f (2026-12-19): ledger verdict run7/8 — attire {} and sourceik
{} at every discontinuity; writers are animfix clip layer + grip layer
(solve/depop/axial/spine/limbGuard/footIK/sole). Elbow 0.254-0.334
deliver->idle: solve2 pole swing 0.3rad x2 calls/row. Grabbed wrist
0.352: two depop calls + guards stack. Getup grip delta exactly 0.200
all joints: sole residual lift cap teleport. Knee/toe attack: support
lock fights action clip legs.
Fixes: pole swing clamp 0.12rad; final depop in grip wrapper for
non-idle-like states only (idle unfold unlagged); sole residual lift
cap 0.05/row; attack support lock stands down when action clip owns.
Run: python3 tools/harness/apply_gate4f_dec19.py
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
    ("""      if (_pa > 0.3) { var _perp = pole.clone().addScaledVector(C._pole, -_pd);
        if (_perp.lengthSq() > 1e-10) pole.copy(C._pole).multiplyScalar(Math.cos(0.3))
          .addScaledVector(_perp.normalize(), Math.sin(0.3)).normalize();""",
     """      if (_pa > 0.12) { var _perp = pole.clone().addScaledVector(C._pole, -_pd); /* GATE4f pole swing 0.3rad x2 solve2/row = elbow 0.254-0.334 deliver->idle */
        if (_perp.lengthSq() > 1e-10) pole.copy(C._pole).multiplyScalar(Math.cos(0.12))
          .addScaledVector(_perp.normalize(), Math.sin(0.12)).normalize();"""),
    ("""      if (resid0 > 0.001 && !SOLE_AIR[f.state]){ var lift0 = Math.min(0.20, resid0);""",
     """      if (resid0 > 0.001 && !SOLE_AIR[f.state]){ var lift0 = Math.min(0.05, resid0); /* GATE4f residual lift 0.20 teleported container (getup grip delta 0.200 all joints) */"""),
    ("""    var okAtk = (f.state === 'attack'); /* GATE4d support-foot lock in attack: aim writer folded both legs (toes 0.95m, strike-float 21f) when no clip owned legs */""",
     """    var okAtk = (f.state === 'attack' && k !== 'action' && k !== 'native'); /* GATE4d support lock when no clip owns legs; GATE4f action clip owns legs, lock fought it (knee/toe 0.285-0.303) */"""),
])
patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); /* GATE4c axial after limbGuard, footIK last; GATE4e no final depop, sole residual after footIK (toe -0.036 attack) */""",
     """if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_DEPOP && !/^(idle|block|guard|walk|run|running)$/.test(f.state || '')) window.BANNON_DEPOP(f, f._afxDt); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); /* GATE4f final depop non-idle only (grabbed/getup/pin stack bound; idle unfold unlagged), sole residual last */"""),
])
print('GATE4f patch done')

# run9 taunt arm-cross/behind: limbGuard did not run in taunt
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""climb:1, midrope:1, perch:1 }; // GATE3 climb/midrope/perch:""",
     """climb:1, midrope:1, perch:1, taunt:1 }; // GATE4f taunt cross/behind; GATE3 climb/midrope/perch:"""),
])
print('GATE4f taunt addendum done')
