#!/usr/bin/env python3
"""GATE4i (2026-12-19): depop ref reset keyed on performance.now still
resets per call (real clock, calls microseconds apart in a row).
Row stamp instead: animfix wrapper increments f._rowSeq once per row;
depop resets ref only when seq changes. One budget per row truly.
Run: python3 tools/harness/apply_gate4i_dec19.py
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
    ("""    if (D.t !== now){ var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - D.t) / 1000)); D.dt = dt; D.t = now; D.ref = D.cur.map(function(q){ return q.clone(); }); } /* GATE4g ref = prev FINAL, one budget per row across animfix+grip+final depop calls (per-call reset tripled it: knee 0.301, grabbed stack) */""",
     """    var _seq = f._rowSeq || 0;
    if (D.seq !== _seq){ var dt = dtIn != null ? dtIn : Math.min(0.1, Math.max(0, (now - D.t) / 1000)); D.dt = dt; D.t = now; D.seq = _seq; D.ref = D.cur.map(function(q){ return q.clone(); }); } /* GATE4g/i ref = prev FINAL, one budget per ROW (row stamp; clock reset per call tripled it) */"""),
    ("""      var w = function(f){ try { downLabel(f); } catch (e) {} var _lb = wristSnap(f);""",
     """      var w = function(f){ f._rowSeq = (f._rowSeq || 0) + 1; /* GATE4i depop row stamp */ try { downLabel(f); } catch (e) {} var _lb = wristSnap(f);"""),
])
print('GATE4i patch done')
