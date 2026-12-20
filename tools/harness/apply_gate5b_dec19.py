#!/usr/bin/env python3
"""GATE5b: rendered route FAIL hips 0.191 down/throw: container cap 0.11
+ depop local hips cap 0.14 stack in same row. Tighten lying-state caps:
container 0.08 down/pinned, depop hips local 0.09 down/pinned/falling,
falling root cap 0.12->0.10 (warn at cap). No threshold changed."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("var d = Math.hypot(dx, dy, dz), cap = 0.11;",
     "var d = Math.hypot(dx, dy, dz), cap = /^(down|pinnedDown)$/.test(f.state || '') ? 0.08 : 0.11; /* GATE5b container+local hips stack 0.191 down entry */"),
    ("var _dd = Math.sqrt(_dx*_dx + _dy*_dy + _dz*_dz), _cap = 0.14; // GATE2: 0.28 allowed pinnedDown hips 0.184m/f",
     "var _dd = Math.sqrt(_dx*_dx + _dy*_dy + _dz*_dz), _cap = /^(down|pinnedDown|falling)$/.test(f.state || '') ? 0.09 : 0.14; // GATE2 0.28 pinnedDown 0.184; GATE5b lying stack vs container cap"),
    ("cap = /^(falling|dive|vault)$/.test(f.state || '') ? 0.12 : 0.10; /* 0.12/row=7.2m/s throw travel preserved */",
     "cap = /^(falling|dive|vault)$/.test(f.state || '') ? 0.10 : 0.10; /* GATE5b 0.12 sat at root-jump warn; 0.10/row=6m/s throw preserved */"),
])
print('GATE5b done')
