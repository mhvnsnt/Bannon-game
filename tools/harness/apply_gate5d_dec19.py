#!/usr/bin/env python3
"""GATE5d: run10 hips idle pinWalk 0.511 (container idle-exempt on entry
from pin/lying), toe pinCover -0.183 (container cap vs sole lift).
containerCap: cap idle/walk/run entry rows when prev state was not
loco/idle (sustained loco stays exempt, gate3 slide finding).
pinCover -> SOLE_IK ankle raise instead of container lift fight."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
def patch(path, pairs):
    p = ROOT / path; s = p.read_text()
    for old, new in pairs:
        c = s.count(old); assert c == 1, f'{path}: {c} != 1: {old[:120]!r}'
        s = s.replace(old, new)
    p.write_text(s); print('patched', path, len(pairs))
patch('tools/retarget/bricks/BANNON_ANIMFIX.js', [
    ("var SOLE_IK = { grabbed: 1, deliver: 1 };",
     "var SOLE_IK = { grabbed: 1, deliver: 1, pinCover: 1 }; /* GATE5d pinCover toe -0.183: ankle raise, container lift fought containerCap */"),
    ("""    var _airExit = f && f._contAir && !CONT_AIR[f.state]; if (f) f._contAir = !!CONT_AIR[f.state];
    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || (!_airExit && /^(idle|walk|run|ropelean|block|guard)$/.test(f.state || '')))""",
     """    var _airExit = f && f._contAir && !CONT_AIR[f.state]; if (f) f._contAir = !!CONT_AIR[f.state];
    if (f && f._contState && f._contState !== f.state && !/^(idle|walk|run|running|ropelean|block|guard)$/.test(f._contState)) f._contEntry = 8; if (f) f._contState = f.state;\n    var _entry = f && (f._contEntry || 0) > 0; if (_entry) f._contEntry--; /* GATE5d cap 8 entry rows */\n    var _entryOld = f && f._contState && f._contState !== f.state && !/^(idle|walk|run|running|ropelean|block|guard)$/.test(f._contState); if (f) f._contState = f.state; /* GATE5d hips idle pinWalk 0.511: idle-exempt container teleported on entry from pin/lying; sustained loco exempt */
    if (!f || !f.model || f.ragdoll || CONT_AIR[f.state] || (!_airExit && !_entry && /^(idle|walk|run|ropelean|block|guard)$/.test(f.state || '')))"""),
])
print('GATE5d done')
