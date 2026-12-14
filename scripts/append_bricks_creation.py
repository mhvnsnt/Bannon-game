#!/usr/bin/env python3
"""Append the 2K26 creation brick (stream 5, creation PR) byte-identically
to BANNON_v150.html and BANNON_v150.src.html. Run from the repo root, on
the landing branch, AFTER the execution-risk flag is cleared (the brick
lands as a file under tools/bricks-2k26/ via the API PR; this script does
the engine append as a follow-up commit). Idempotent: skips the brick if
its marker is already present.

Named append_bricks_creation.py (not append_bricks.py) on purpose: PR
#174's append_bricks.py covers the first five bricks and this stream's
append_bricks_modes.py covers the four modes bricks — three PRs landing
the same path would force merge conflicts. The append-prove lane runs
all three scripts (or merges the BRICKS lists) at append time.

Uses the brick's ACTUAL marker string (see append_bricks_modes.py for the
note on PR #174's marker bug: filename-derived markers with underscores
never match the bricks' space-separated comments).

PATCHED 2026-11-23 (show-mode wiring lane, workspace draft — NOT yet in the
repo). Change vs tools/bricks-2k26/append_bricks_creation.py @
muse/web-upgrade:
  * PREFIX-COLLISION FIX — the old marker "<!-- BANNON · 2K26 CREATION"
    is a PREFIX of the already-appended CREATION_EXT brick's header
    ("<!-- BANNON · 2K26 CREATION SUITE EXTENDED"), so the old check
    would ALWAYS match and the CREATION brick would be SKIPPED FOREVER
    (verified: live engine has the CREATION_EXT header ×1 and no
    window.BANNON_2K26_CREATION assignment). The marker is now
    "<!-- BANNON · 2K26 CREATION —" (with the em-dash from the CREATION
    brick's own first line: "<!-- BANNON · 2K26 CREATION — the complete
    2K26 creation system..."), which does NOT match the EXTENDED header.
  * GUARD — aborts before touching anything if the marker is not a
    substring of the brick file itself (same guard as patched
    append_bricks.py).
  * --check dry-run mode + up-front existence check.
"""
import hashlib, os, sys

BRICKS = [
    # (brick path, exact marker string at the top of the brick file)
    # NOTE the trailing " —": without it this marker is a prefix of the
    # CREATION_EXT header ("... CREATION SUITE EXTENDED") and the check
    # would false-positive on the already-appended EXT brick forever.
    ("tools/bricks-2k26/BANNON_2K26_CREATION.html", "<!-- BANNON · 2K26 CREATION —"),
]
ENGINES = ["BANNON_v150.html", "BANNON_v150.src.html"]

def main():
    check_only = "--check" in sys.argv
    bricks = []
    for path, marker in BRICKS:
        if not os.path.exists(path):
            print(f"ABORT: required brick missing: {path}", file=sys.stderr)
            return 1
        text = open(path, encoding="utf-8").read()
        if marker not in text:
            print(f"ABORT: marker {marker!r} NOT FOUND inside its own brick "
                  f"file {path} — the marker table is wrong, fix it, do not run.",
                  file=sys.stderr)
            return 1
        bricks.append((path, marker, text))
    for eng in ENGINES:
        if not os.path.exists(eng):
            print(f"SKIP (missing): {eng}")
            continue
        text = open(eng, encoding="utf-8", errors="surrogateescape").read()
        added = []
        for b, marker, brick in bricks:
            if marker in text:
                print(f"  {eng}: already has {b}")
                continue
            if check_only:
                print(f"  {eng}: WOULD append {b}")
                added.append(b)
                continue
            if not text.endswith("\n"):
                text += "\n"
            text += brick
            if not brick.endswith("\n"):
                text += "\n"
            added.append(b)
        if added and not check_only:
            open(eng, "w", encoding="utf-8", errors="surrogateescape").write(text)
            print(f"  {eng}: appended {len(added)} bricks, sha256={hashlib.sha256(text.encode('utf-8', 'surrogateescape')).hexdigest()[:16]}")
        elif not added:
            print(f"  {eng}: no changes")
    if check_only:
        print("check only — nothing written")
    print("done — verify with: git diff --stat + node --check on extracted scripts")
    return 0

if __name__ == "__main__":
    sys.exit(main())
