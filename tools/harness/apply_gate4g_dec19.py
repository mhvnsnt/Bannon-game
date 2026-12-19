#!/usr/bin/env python3
"""GATE4g (2026-12-19): depop reference reset per CALL (dtIn!=null)
tripled the per-row rotation budget (animfix+grip+final depop each
capped vs intermediate pose): knee 0.301 hitstop-exit, grabbed wrist
stack. Reference is now prev FINAL pose, reset only when the clock
advances (new row); all depop calls in a row share one budget.
Run: python3 tools/harness/apply_gate4g_dec19.py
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
    ("""    if (D.t !== now || dtIn != null){ var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - D.t) / 1000)); D.dt = dt; D.t = now; D.ref = D.cur.map(function(q){ return q.clone(); }); }""",
     """    if (D.t !== now){ var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - D.t) / 1000)); D.dt = dt; D.t = now; D.ref = D.cur.map(function(q){ return q.clone(); }); } /* GATE4g ref = prev FINAL, one budget per row across animfix+grip+final depop calls (per-call reset tripled it: knee 0.301, grabbed stack) */"""),
])
print('GATE4g patch done')

# final-pose snapshot: guard/axial/spine corrections persist in ref
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""  window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */""",
     """  window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */
  window.BANNON_DEPOP_FINAL = function(f){ try { var U = f.model.userData, D = U.__dp, list = U.__dpBones;
    if (D && list) D.cur = list.map(function(b){ return b.quaternion.clone(); }); } catch (e) {} }; /* GATE4g corrections persist in depop ref */"""),
])
patch('BANNON_v150.src.html', [
    ("""if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); /* GATE4f final depop non-idle only (grabbed/getup/pin stack bound; idle unfold unlagged), sole residual last */""",
     """if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); if (window.BANNON_DEPOP_FINAL) window.BANNON_DEPOP_FINAL(f); /* GATE4f final depop non-idle only, sole residual last; GATE4g final snapshot */"""),
])
print('GATE4g final snapshot done')
