#!/usr/bin/env python3
"""Append the 2K26-everything bricks byte-identically to BANNON_v150.html and
BANNON_v150.src.html. Run from the repo root, on the landing branch, AFTER the
execution-risk flag is cleared (the bricks land as files under
tools/bricks-2k26/ via the API PR; this script does the engine append as a
follow-up commit). Idempotent: skips bricks whose marker is already present.

PATCHED 2026-11-23 (show-mode wiring lane, workspace draft — NOT yet in the
repo). Changes vs tools/bricks-2k26/append_bricks.py @ muse/web-upgrade
(SHA c85dbac5a993626b76a987554e9c4dc6781a1b41):
  1. MARKER BUG FIX — the old marker() built the idempotency marker from the
     FILENAME ("<!-- BANNON · 2K26_MODES", underscore). The bricks' real
     headers use SPACES ("<!-- BANNON · 2K26 MODES"), and two headers differ
     further (MATCHTYPES is "MATCH TYPES", CREATION_EXT is "CREATION SUITE
     EXTENDED", TIER0 is "BANNON_2K26_TIER0" with an underscore and no
     middle dot). The old check therefore matched NOTHING, and re-running
     the script would double-append all five bricks (verified live
     2026-11-22: the five bricks ARE already in the deployed engine, and
     the filename-derived markers match nothing in it). This copy uses an
     explicit (path, exact marker) table, verified against the brick files'
     first lines on muse/web-upgrade, 2026-11-23.
     CORRECTION 2026-11-23 (Tier 0 / marker-fix lane): the ENTRANCE marker
     was "<!-- BANNON · 2K26 ENTRANCE v2" (the repo brick file's first
     line), but the LIVE engine's ENTRANCE header has NO "v2" (verified
     fresh 2026-11-23: "ENTRANCE v2" 0 hits live, "ENTRANCE" x1, line
     78794). The "v2" marker would have missed the live brick and
     DOUBLE-APPENDED ENTRANCE on main. Marker is now the bare prefix
     "<!-- BANNON · 2K26 ENTRANCE", a substring of BOTH the live header
     and the repo brick's first line, so the guard still passes.
  2. GUARD — before appending, the script verifies every marker string is
     actually a substring of its brick file. If a marker is wrong the run
     ABORTS before touching either engine file, instead of silently
     double-appending (the failure mode of the original bug).
  3. TIER0 + SDB ADDED — tools/bricks-2k26/BANNON_2K26_TIER0.html was in NO
     append script list (verified 2026-11-22); it is now first in BRICKS
     (data before its consumers). BANNON_SDB2K26.html is also listed so the
     run is a single source of truth; it is already appended live, so with
     the exact marker it will report "already has" and skip.
  4. --check DRY RUN — prints what would be appended without writing.
  5. UP-FRONT EXISTENCE CHECK — a missing REQUIRED brick file aborts the
     run with a clear error instead of crashing mid-loop.

Append order: TIER0 (data) -> SDB (strings) -> the five original bricks in
their original order. The five are already live, so order only matters for
the new appends. Do NOT run the ORIGINAL unpatched script — it would
double-append the five live bricks.
"""
import hashlib, os, sys

BRICKS = [
    # (brick path, exact marker string at the top of the brick file)
    # TIER0 header is "<!-- BANNON_2K26_TIER0 v1.0.0" — underscore, no "·".
    ("tools/bricks-2k26/BANNON_2K26_TIER0.html", "<!-- BANNON_2K26_TIER0"),
    ("tools/bricks-2k26/BANNON_SDB2K26.html", "<!-- BANNON · 2K26 SDB STRINGS"),
    ("tools/bricks-2k26/BANNON_2K26_ENTRANCE.html", "<!-- BANNON · 2K26 ENTRANCE"),
    ("tools/bricks-2k26/BANNON_2K26_CHAMPIONSHIPS.html", "<!-- BANNON · 2K26 CHAMPIONSHIPS"),
    # MATCHTYPES header is "MATCH TYPES" (space), NOT "MATCHTYPES".
    ("tools/bricks-2k26/BANNON_2K26_MATCHTYPES.html", "<!-- BANNON · 2K26 MATCH TYPES"),
    # CREATION_EXT header is "CREATION SUITE EXTENDED", NOT "CREATION EXT".
    ("tools/bricks-2k26/BANNON_2K26_CREATION_EXT.html", "<!-- BANNON · 2K26 CREATION SUITE EXTENDED"),
    ("tools/bricks-2k26/BANNON_2K26_MODES.html", "<!-- BANNON · 2K26 MODES"),
]
ENGINES = ["BANNON_v150.html", "BANNON_v150.src.html"]

def main():
    check_only = "--check" in sys.argv
    # Up-front: every REQUIRED brick must exist, and every marker must be a
    # substring of its own brick file. Abort before touching anything.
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
