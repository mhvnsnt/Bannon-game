#!/usr/bin/env python3
"""GATE5e: run13 elbow idle pinWalk 0.321 (guard wrist cap 0.16, elbow
mid-joint exceeds via pole), toe pinCover/getup -0.073/-0.063 sustained
(residual cap 0.05 < deficit). Guard combined cap max 0.16->0.12, pole
bias k max 0.25->0.18, sole residual non-lying cap 0.05->0.08
(containerCap bounds total container step after). No threshold changed."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("var _cm = Math.hypot(push, latPush), _ccap = Math.min(0.16, 0.05 + 0.03 * C._lgAge);",
     "var _cm = Math.hypot(push, latPush), _ccap = Math.min(0.12, 0.04 + 0.02 * C._lgAge); /* GATE5e elbow idle 0.321 mid-joint exceeds wrist cap */"),
    ("k: Math.min(0.25, 0.06 + 0.05 * C._lgAge)",
     "k: Math.min(0.18, 0.05 + 0.03 * C._lgAge) /* GATE5e pole bias elbow stack */"),
    ("var lift0 = Math.min(SOLE_LYING[f.state] ? 0.03 : 0.05, resid0);",
     "var lift0 = Math.min(SOLE_LYING[f.state] ? 0.03 : 0.08, resid0); /* GATE5e toe pinCover/getup deficit 0.073 > cap 0.05 */"),
])
print('GATE5e done')
