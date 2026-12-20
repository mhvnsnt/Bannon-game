#!/usr/bin/env python3
"""GATE5g: run19 wrist idle throw 0.312: fold min-reach target jumped
wrist uncapped (solve2 to target). Cap guard target step vs current
wrist 0.16/row after min-reach."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("var _mr = _fold < 0.50 ? 0.36 : 0.30; if (_sd < _mr && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(_mr / _sd).add(_sh); /* GATE4h min reach; GATE5f fold unfold reach */",
     """var _mr = _fold < 0.50 ? 0.36 : 0.30; if (_sd < _mr && _sd > 1e-6) _tgt.sub(_sh).multiplyScalar(_mr / _sd).add(_sh); /* GATE4h min reach; GATE5f fold unfold reach */
      var _td2 = _tgt.distanceTo(W); if (_td2 > 0.16) _tgt.sub(W).multiplyScalar(0.16 / _td2).add(W); /* GATE5g wrist idle 0.312 target jump */"""),
])
print('GATE5g done')
