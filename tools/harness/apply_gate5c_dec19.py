#!/usr/bin/env python3
"""GATE5c: run8 hips down 0.186 + knee walk pinWalk 0.291. Grip wrapper
runs sole residual AFTER animfix containerCap with no container cap of
its own (uncapped final container channel); SOLE_LYING lift cap 0.40.
Export containerCap, call it last in grip wrapper; sole lying lift
0.40->0.12, residual lying 0.05->0.03, footIK ankle cap 0.10->0.07
(knee stack clip+lock). No threshold changed."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */",
     "window.BANNON_SOLE_GROUND = soleGround; /* GATE4e residual toe guarantee after final footIK */\n  window.BANNON_CONTAINER_CAP = containerCap; /* GATE5c grip wrapper sole residual was uncapped final container channel */"),
    ("if (SOLE_LYING[f.state] && deficit0 > SOLE.maxIk){ var lift0 = Math.min(0.40, deficit0 - SOLE.maxIk);",
     "if (SOLE_LYING[f.state] && deficit0 > SOLE.maxIk){ var lift0 = Math.min(0.12, deficit0 - SOLE.maxIk); /* GATE5c 0.40 lift stacked hips down 0.186; converges rows */"),
    ("if (resid0 > 0.001 && !SOLE_AIR[f.state]){ var lift0 = Math.min(0.05, resid0);",
     "if (resid0 > 0.001 && !SOLE_AIR[f.state]){ var lift0 = Math.min(SOLE_LYING[f.state] ? 0.03 : 0.05, resid0); /* GATE5c lying residual stack */"),
    ("var _td = T.distanceTo(F), _tcap = (okAtk && !ok) ? 0.05 : 0.10;",
     "var _td = T.distanceTo(F), _tcap = (okAtk && !ok) ? 0.05 : 0.07; /* GATE5c knee walk pinWalk 0.291 clip+lock stack */"),
])
patch('BANNON_v150.src.html', [
    ("if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); if (window.BANNON_DEPOP_FINAL)",
     "if (window.BANNON_SOLE_GROUND) window.BANNON_SOLE_GROUND(f, true); if (window.BANNON_CONTAINER_CAP) window.BANNON_CONTAINER_CAP(f); if (window.BANNON_DEPOP_FINAL) /* GATE5c container cap truly final */"),
])
print('GATE5c done')
