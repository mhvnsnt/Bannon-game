#!/usr/bin/env python3
"""GATE5f: run16 elbow-fold walk 9deg sustained 0.22s. limbGuard only
triggered on behind/cross; folded elbow in loco never unfolded.
Fold trigger (elbow angle <0.50rad) + wrist min-reach 0.36 unfold."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("""      var fpe = fp(E); /* GATE4 gate elbow-behind is pelvis-plane fp<-0.14; chest-plane fe hid it when hunched */
      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush &&""",
     """      var fpe = fp(E); /* GATE4 gate elbow-behind is pelvis-plane fp<-0.14; chest-plane fe hid it when hunched */
      var _sh0 = C.hip.getWorldPosition(new THREE.Vector3());
      var _v1 = _sh0.clone().sub(E).normalize(), _v2 = W.clone().sub(E).normalize();
      var _fold = Math.acos(Math.max(-1, Math.min(1, _v1.dot(_v2)))); /* GATE5f elbow-fold walk 9deg sustained: fold trigger */
      if (!_cuff && !_cuffP && fw >= -0.20 && fe >= -0.16 && fpe >= -0.12 && !latPush && _fold >= 0.50 &&"""),
    ("if (_sd < 0.30 && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(0.30 / _sd).add(_sh); /* GATE4h elbow fold limit (8deg idle): wrist target min reach */",
     "var _mr = _fold < 0.50 ? 0.36 : 0.30; if (_sd < _mr && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(_mr / _sd).add(_sh); /* GATE4h min reach; GATE5f fold unfold reach */"),
    ("if (!(push > 0.005) && !latPush && fpe >= -0.12){ C._lgAge = 0; return; }",
     "if (!(push > 0.005) && !latPush && fpe >= -0.12 && _fold >= 0.50){ C._lgAge = 0; return; } /* GATE5f fold-only correction proceeds */"),
])
print('GATE5f done')
