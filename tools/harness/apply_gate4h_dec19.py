#!/usr/bin/env python3
"""GATE4h (2026-12-19): short routes FAIL 2 discontinuity only
(knee attack 0.301-0.344, elbow idle 0.322-0.346; gate lim ~0.28/row).
Depop budget 550deg/s x chainK2.0 legitimately allows it. Tighten
attack2k 480, chainK 1.5. Elbow folded 8deg idle: limbGuard wrist
target clamp >=0.30m from shoulder.
Run: python3 tools/harness/apply_gate4h_dec19.py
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
    ("""attack2k: 550,""", """attack2k: 480, /* GATE4h depop budget vs gate discontinuity lim ~0.28/row */"""),
    ("""chainK: 2.0,""", """chainK: 1.5, /* GATE4h chain budget tightened (knee/elbow 0.30-0.35 within old budget) */"""),
    ("""      solve2(C, new THREE.Vector3(W.x + fx * push + lx * latPush, W.y, W.z + fz * push + lz * latPush));
      C._poleBias = null;""",
     """      var _tgt = new THREE.Vector3(W.x + fx * push + lx * latPush, W.y, W.z + fz * push + lz * latPush);
      var _sh = C.hip.getWorldPosition(new THREE.Vector3()), _sd = _tgt.distanceTo(_sh);
      if (_sd < 0.30 && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(0.30 / _sd).add(_sh); /* GATE4h elbow fold limit (8deg idle): wrist target min reach */
      solve2(C, _tgt);
      C._poleBias = null;"""),
])
print('GATE4h patch done')
