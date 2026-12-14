#!/usr/bin/env python3
"""Inject tools/retarget/bricks/BANNON_ANIMFIX.js into BOTH live HTML files (identical bytes in each).
Idempotent: the block between the BANNON_ANIMFIX markers is replaced; otherwise it is appended at the end.
The two HTML files are never rebuilt from each other — each gets the same additive block."""
import pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
BRICK = (ROOT / 'tools/retarget/bricks/BANNON_ANIMFIX.js').read_text()
BEGIN = '<!-- BANNON_ANIMFIX:BEGIN (canonical: tools/retarget/bricks/BANNON_ANIMFIX.js; inject: tools/retarget/inject_animfix.py) -->'
END = '<!-- BANNON_ANIMFIX:END -->'
block = BEGIN + '\n<script>\n' + BRICK.rstrip('\n') + '\n</script>\n' + END + '\n'
for name in ('BANNON_v150.html', 'BANNON_v150.src.html'):
    p = ROOT / name; s = p.read_text()
    if BEGIN in s and END in s:
        a = s.index(BEGIN); b = s.index(END) + len(END) + 1
        s = s[:a] + block + s[b:]
    else:
        s = s.rstrip('\n') + '\n\n' + block
    p.write_text(s); print('injected', name, len(block), 'bytes')
