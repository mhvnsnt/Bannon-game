#!/usr/bin/env python3
"""GATE4c (2026-12-19): run2 FAIL 9. Ledger isolated: grip layer elbow
0.279 at idle entry (guard first correction vs loco clip), twist 82-86
sustained (limbGuard solve2 re-twists after axial), hips 0.186 down
entry (containerCap prev nulled during falling, entry row uncapped).
Fixes: axial re-clamp after limbGuard (before footIK), guard combined
cap ramped by correction age, container/root prev tracked through
exempt states so entry row is capped.
Run: python3 tools/harness/apply_gate4c_dec19.py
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
    ("""      var _cm = Math.hypot(push, latPush); if (_cm > 0.16){ push *= 0.16 / _cm; latPush *= 0.16 / _cm; } /* GATE4b combined correction continuity cap */""",
     """      var _cm = Math.hypot(push, latPush), _ccap = Math.min(0.16, 0.05 + 0.03 * C._lgAge); if (_cm > _ccap){ push *= _ccap / _cm; latPush *= _ccap / _cm; } /* GATE4b combined cap; GATE4c ramped by correction age (first-row 0.279 elbow vs loco clip) */"""),
    ("""    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || /^(idle|walk|run|attack|ropelean|block|guard)$/.test(f.state || '')) { if (f && f.model) f._contPrev = null; return; } /* GATE3 loco/idle placement is locomotion+staging convergence; capping it made planted feet slide at cap speed (p90 1.81) */""",
     """    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || /^(idle|walk|run|attack|ropelean|block|guard)$/.test(f.state || '')) { if (f && f.model) f._contPrev = { x: f.model.position.x, y: f.model.position.y, z: f.model.position.z }; return; } /* GATE3 loco/idle placement exempt (cap made feet slide p90 1.81); GATE4c prev tracked through exempt states so down/grab entry row is capped vs last pos (hips 0.186 snap) */"""),
    ("""    if (!/^(down|pinnedDown|getup|knockout|submitted|stagger|stumble)$/.test(f.state || '')){ f._rootPrev = null; return; }""",
     """    if (!/^(down|pinnedDown|getup|knockout|submitted|stagger|stumble)$/.test(f.state || '')){ f._rootPrev = { x: f.x, z: f.z }; return; } /* GATE4c prev through exempt states */"""),
])
patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0);""",
     """if (window.BANNON_LIMB_GUARD) window.BANNON_LIMB_GUARD(f); if (window.BANNON_AXIAL_CLAMP) window.BANNON_AXIAL_CLAMP(f); if (window.BANNON_FOOT_IK) window.BANNON_FOOT_IK(f, 0); /* GATE4c axial after limbGuard: solve2 re-twisted upperarm 82-86 sustained; axial keeps elbow/wrist, footIK last for legs */"""),
])
print('GATE4c patch done')
