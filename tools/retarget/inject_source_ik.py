#!/usr/bin/env python3
"""inject_source_ik.py — inject BANNON_SOURCE_IK brick into all engine files.

Canonical source: tools/retarget/bricks/BANNON_SOURCE_IK.js. Injected after
the BANNON_ANIMFIX:END anchor (present exactly once in each file) so it wraps
updateFighterModel outermost and runs after every other pose writer.
Anchor-count guarded; idempotent (skips files already carrying the brick).
Run from repo root: python3 tools/retarget/inject_source_ik.py [--check]
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FILES = ['BANNON_v150.html', 'BANNON_v150.src.html', 'index.html']
ANCHOR = '<!-- BANNON_ANIMFIX:END -->'

def brick():
    with open(os.path.join(HERE, 'bricks', 'BANNON_SOURCE_IK.js'), encoding='utf-8') as f:
        body = f.read()
    return ('\n<script>\n// BANNON SOURCE-GUIDE IK (2026-12-16) — canonical source:\n'
            '// tools/retarget/bricks/BANNON_SOURCE_IK.js; edit there and re-run\n'
            '// tools/retarget/inject_source_ik.py. Do not hand-edit below.\n'
            + body + '\n</script>\n')

def main():
    check = '--check' in sys.argv
    for rel in FILES:
        p = os.path.join(ROOT, rel)
        with open(p, encoding='utf-8') as f:
            s = f.read()
        n_anchor = s.count(ANCHOR)
        n_brick = s.count('BANNON_SOURCE_IK')
        print(f'{rel}: anchor={n_anchor} brick_refs={n_brick}')
        if n_anchor != 1:
            print(f'ABORT: anchor count {n_anchor} in {rel}'); return 1
        if check:
            continue
        if n_brick:
            print(f'  already injected, skipped'); continue
        s = s.replace(ANCHOR, ANCHOR + brick(), 1)
        with open(p, 'w', encoding='utf-8') as f:
            f.write(s)
        print(f'  injected ({len(s)} bytes)')
    return 0

if __name__ == '__main__':
    sys.exit(main())
