#!/usr/bin/env python3
"""GATE5h: run22 toe down -0.157 sustained (sole lying lift 0.12 +
residual 0.03 + container down cap 0.08 too slow vs deficit).
Sole lying lift 0.12->0.24, residual lying 0.03->0.05, container
down cap 0.08->0.10 (depop local hips 0.09 bounds stack)."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("var lift0 = Math.min(0.12, deficit0 - SOLE.maxIk); /* GATE5c 0.40 lift stacked hips down 0.186; converges rows */",
     "var lift0 = Math.min(0.24, deficit0 - SOLE.maxIk); /* GATE5c/h containerCap bounds step; 0.12 left toe -0.157 sustained */"),
    ("var lift0 = Math.min(SOLE_LYING[f.state] ? 0.03 : 0.08, resid0);",
     "var lift0 = Math.min(SOLE_LYING[f.state] ? 0.05 : 0.08, resid0); /* GATE5h */"),
    ("cap = /^(down|pinnedDown)$/.test(f.state || '') ? 0.08 : 0.11;",
     "cap = /^(down|pinnedDown)$/.test(f.state || '') ? 0.10 : 0.11; /* GATE5h toe convergence vs hips stack */"),
])
print('GATE5h done')
