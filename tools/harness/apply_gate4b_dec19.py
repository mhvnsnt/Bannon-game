#!/usr/bin/env python3
"""GATE4b (2026-12-19): continuity caps on final-writer guard/footIK.
Run1 ledger: post-animfix elbow delta 0.316/0.275 (limbGuard pole-bias
k=0.6 snap at long state age), knee 0.307 (footIK final lock snap),
VIPER idle twist after pole bias. Cap pole k by consecutive-correction
age (max 0.25), combined guard correction 0.16/row, footIK ankle
correction 0.10/row. Ledger isolation: grip/sourceik snap AFTER inner
apply so delta names only that layer (attire already isolated, {}).
Run: python3 tools/harness/apply_gate4b_dec19.py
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
    # guard correction-age ramp + combined cap + pole k cap
    ("""      if (!(push > 0.005) && !latPush && fpe >= -0.12) return;
      C.foot.getWorldQuaternion(_q3); var wq = _q3.clone();
      if (fpe < -0.12 || _cuff || _cuffP) C._poleBias = { x: fx + (pair[0] === 'L' ? lx : -lx) * 0.5, z: fz + (pair[0] === 'L' ? lz : -lz) * 0.5, k: Math.min(0.6, 0.2 + 0.2 * (f._gAge || 0)) }; /* GATE4 unfold elbow forward+own-side, ramped */""",
     """      if (!(push > 0.005) && !latPush && fpe >= -0.12){ C._lgAge = 0; return; }
      C._lgAge = (C._lgAge || 0) + 1; /* GATE4b consecutive-correction age: state age is long in idle, pole k snapped elbow 0.316/row */
      var _cm = Math.hypot(push, latPush); if (_cm > 0.16){ push *= 0.16 / _cm; latPush *= 0.16 / _cm; } /* GATE4b combined correction continuity cap */
      C.foot.getWorldQuaternion(_q3); var wq = _q3.clone();
      if (fpe < -0.12 || _cuff || _cuffP) C._poleBias = { x: fx + (pair[0] === 'L' ? lx : -lx) * 0.5, z: fz + (pair[0] === 'L' ? lz : -lz) * 0.5, k: Math.min(0.25, 0.06 + 0.05 * C._lgAge) }; /* GATE4 unfold elbow forward+own-side; GATE4b k capped/ramped by correction age */"""),
    ("""      var T = new THREE.Vector3(F.x + (S.p.x - F.x) * S.w, Math.max(F.y + (S.p.y - F.y) * S.w, rest - 0.01), F.z + (S.p.z - F.z) * S.w);
      solve2(C, T);""",
     """      var T = new THREE.Vector3(F.x + (S.p.x - F.x) * S.w, Math.max(F.y + (S.p.y - F.y) * S.w, rest - 0.01), F.z + (S.p.z - F.z) * S.w);
      var _td = T.distanceTo(F); if (_td > 0.10) T.sub(F).multiplyScalar(0.10 / _td).add(F); /* GATE4b ankle correction cap: final footIK lock snap jumped knee 0.307/row */
      solve2(C, T);"""),
])

# ledger isolation: snap AFTER inner apply
patch('BANNON_v150.src.html', [
    ("""      var w = function(f){ var _lb = null; try { _lb = wristSnapG(f); } catch (e) {}
        var r = o.apply(this, arguments); try{ solveFor(f); }""",
     """      var w = function(f){ var r = o.apply(this, arguments); var _lb = null; try { _lb = wristSnapG(f); } catch (e) {} /* GATE4b ledger isolates grip+final-guards only */
        try{ solveFor(f); }"""),
    ("""        var _lb = null; try { _lb = snapSI(f); } catch (e) {}
        var r = o.apply(this, arguments);
        try { solveFor(f); }""",
     """        var r = o.apply(this, arguments);
        var _lb = null; try { _lb = snapSI(f); } catch (e) {} /* GATE4b ledger isolates sourceik only */
        try { solveFor(f); }"""),
])
patch('tools/retarget/bricks/BANNON_SOURCE_IK.js', [
    ("""        var _lb = null; try { _lb = snapSI(f); } catch (e) {}
        var r = o.apply(this, arguments);
        try { solveFor(f); }""",
     """        var r = o.apply(this, arguments);
        var _lb = null; try { _lb = snapSI(f); } catch (e) {} /* GATE4b ledger isolates sourceik only */
        try { solveFor(f); }"""),
])
print('GATE4b patch done')
