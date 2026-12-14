#!/usr/bin/env python3
"""Append the 2K26 modes/menus bricks (stream 5) byte-identically to
BANNON_v150.html and BANNON_v150.src.html. Run from the repo root, on the
landing branch, AFTER the execution-risk flag is cleared (the bricks land as
files under tools/bricks-2k26/ via the API PR; this script does the engine
append as a follow-up commit). Idempotent: skips bricks whose marker is
already present.

Named append_bricks_modes.py (not append_bricks.py) on purpose: PR #174's
append_bricks.py covers the first five bricks, and two PRs landing the same
path would force a merge conflict. The append-prove lane runs both scripts
(or merges the two BRICKS lists) at append time.

NOTE (found 2026-11-20): PR #174's append_bricks.py builds its marker from
the FILENAME (e.g. "2K26_MODES" with an underscore), but its bricks' actual
comments use SPACES ("2K26 MODES"). Its idempotency check therefore never
matches, and re-running it would double-append. This script uses the bricks'
ACTUAL marker strings (below) so its check works. The append-prove lane
should fix #174's marker function the same way before it runs.
"""
import hashlib, os

BRICKS = [
    # (brick path, exact marker string at the top of the brick file)
    ("tools/bricks-2k26/BANNON_2K26_RENAMES.html", "<!-- BANNON · 2K26 RENAMES"),
    ("tools/bricks-2k26/BANNON_2K26_MODE_SCREENS.html", "<!-- BANNON · 2K26 MODE SCREENS"),
    ("tools/bricks-2k26/BANNON_2K26_SETTINGS.html", "<!-- BANNON · 2K26 SETTINGS"),
    ("tools/bricks-2k26/BANNON_2K26_HUDS.html", "<!-- BANNON · 2K26 HUDS"),
]
ENGINES = ["BANNON_v150.html", "BANNON_v150.src.html"]

def main():
    for eng in ENGINES:
        if not os.path.exists(eng):
            print(f"SKIP (missing): {eng}")
            continue
        text = open(eng, encoding="utf-8", errors="surrogateescape").read()
        added = []
        for b, marker in BRICKS:
            brick = open(b, encoding="utf-8").read()
            if marker in text:
                print(f"  {eng}: already has {b}")
                continue
            if not text.endswith("\n"):
                text += "\n"
            text += brick
            if not brick.endswith("\n"):
                text += "\n"
            added.append(b)
        if added:
            open(eng, "w", encoding="utf-8", errors="surrogateescape").write(text)
            print(f"  {eng}: appended {len(added)} bricks, sha256={hashlib.sha256(text.encode('utf-8', 'surrogateescape')).hexdigest()[:16]}")
        else:
            print(f"  {eng}: no changes")
    print("done — verify with: git diff --stat + node --check on extracted scripts")

if __name__ == "__main__":
    main()
