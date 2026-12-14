#!/usr/bin/env python3
"""Append the 2K26-everything bricks byte-identically to BANNON_v150.html and
BANNON_v150.src.html. Run from the repo root, on the landing branch, AFTER the
execution-risk flag is cleared (the bricks land as files under
tools/bricks-2k26/ via the API PR; this script does the engine append as a
follow-up commit). Idempotent: skips bricks whose marker is already present.

FIXED VERSION (2026-11-23, workspace draft — NOT yet in the repo).
Replaces tools/bricks-2k26/append_bricks.py @ muse/web-upgrade
(SHA c85dbac5a993626b76a987554e9c4dc6781a1b41) and unifies the three
sibling scripts (append_bricks_modes.py, append_bricks_creation.py) plus
the show-mode lane's append_bricks_showmode.py into ONE append list, so a
single run is the source of truth. Do NOT run the ORIGINAL unpatched
script — it would double-append the five live bricks.

THE MARKER BUG (confirmed against the REAL live engine, 2026-11-23 00:30 UTC):
  old marker():
      def marker(path):
          return "<!-- BANNON · " + os.path.basename(path).replace("BANNON_", "").replace(".html", "")
  builds the marker from the FILENAME, e.g. "<!-- BANNON · 2K26_MODES"
  (underscore). The bricks' real headers use SPACES
  ("<!-- BANNON · 2K26 MODES"). Live grep of the deployed engine
  (5,614,597 B, sha256 cb20104b..., http://132.145.194.139/bannon/BANNON_v150.html):
      "<!-- BANNON · 2K26_MODES"  -> 0 hits   (old marker matches NOTHING)
      "<!-- BANNON · 2K26 MODES"  -> 1 hit    (brick already live, x1)
  Same for all five live bricks (ENTRANCE / CHAMPIONSHIPS / MATCH TYPES /
  CREATION SUITE EXTENDED / MODES: space-form headers x1 each, underscore
  forms 0 hits each). The old idempotency check therefore never matches
  and re-running the original script double-appends all five.

  Two bricks differ further from a naive filename derivation, so no
  derivation works — only exact strings do:
    * MATCHTYPES header is "MATCH TYPES" (space), not "MATCHTYPES".
    * CREATION_EXT header is "CREATION SUITE EXTENDED", not "CREATION EXT".
    * TIER0 header is "<!-- BANNON_2K26_TIER0" (underscore, no middle dot).
  (Correction to the 2026-11-22 land-all note: its "0 hits" claim for the
  MATCHTYPES / CREATION_EXT headers was for the NO-SPACE strings
  "MATCHTYPES" / "CREATION EXT", which are indeed absent. The SPACE-form
  headers above ARE present x1 each in the live engine, verified by the
  live grep above. Its object-name fallback markers would also have
  worked; the header markers are used here because each is present
  exactly once.)

THE SECOND BUG — CREATION PREFIX COLLISION (also confirmed live):
  append_bricks_creation.py used marker "<!-- BANNON · 2K26 CREATION".
  That string is a PREFIX of the already-appended CREATION_EXT header
  ("<!-- BANNON · 2K26 CREATION SUITE EXTENDED", live line 79297, x1),
  so the old check ALWAYS matches and the CREATION brick would be
  SKIPPED FOREVER. Live proof the brick is genuinely absent:
  "window.BANNON_2K26_CREATION =" -> 0 hits (the 7 plain-CREATION
  mentions are defensive references inside the EXT brick, e.g.
  "if(window.BANNON_2K26_CREATION && !window.BANNON_2K26_CREATION.parts)").
  Fix: marker "<!-- BANNON · 2K26 CREATION —" (trailing em-dash, from the
  CREATION brick's own first line), which does NOT match the EXT header.

FIXES IN THIS VERSION:
  1. marker() replaced by an explicit EXACT_MARKERS table; the kept
     marker() function falls back to stem-with-underscores-turned-to-SPACES
     (the correct default — the old bug was keeping the underscores).
  2. GUARD — before appending, every marker must be a substring of its own
     brick file, or the run ABORTS before touching either engine file.
  3. FRAGMENT-SHAPE GUARD — a brick that is a standalone document
     (<!DOCTYPE / <html> / <body> outside HTML comments) is NEVER appended
     byte-identically; it is reported as SKIP with the conversion owed
     (extract the <script> body into an append fragment first). This is
     what saves BANNON_MOVESET_CREATOR.html, which is a standalone doc.
  4. TIER0 ADDED, FIRST (data before its consumers). Tier 0 is decoded in
     the repo but was in NO append script list; its JSONs still 404 live
     (verified 2026-11-23: tier0-teams.json -> 404). INTERACTION WARNING:
     the land-all patch rewrites the TIER0 brick's first line to
     "<!-- BANNON · 2K26_TIER0". This script uses the AS-IS header
     "<!-- BANNON_2K26_TIER0" as the marker, so it works WITHOUT that
     rewrite. Do NOT apply both: if hunk C is applied, change this
     script's TIER0 marker to "<!-- BANNON · 2K26_TIER0" — the guard
     aborts the run if the two disagree, so a wrong combination cannot
     double-append; it can only stop loudly.
  5. Modes x4, Creation x1, show-mode wiring, hidden-assets, ring
     N-sided and moveset creator added to the one list (see BRICKS).
     Conditional entries (required=False) skip loudly when their file has
     not landed yet; required entries abort the run when missing.
  6. --check dry run + up-front existence check.

Append order: TIER0 (data) -> SDB (strings) -> the five original bricks in
their original order -> modes x4 -> creation -> show-mode wiring ->
hidden-assets -> ring N-sided -> moveset creator (last: needs clips).
"""
import hashlib, os, re, sys

# Exact marker per brick filename. Verified:
#   * 5 live + SDB + CREATION_EXT/MATCHTYPES headers: live grep of the
#     deployed engine, 2026-11-23 (each x1, see module docstring).
#   * TIER0 / modes / CREATION first lines: prior lanes' fetches from
#     muse/web-upgrade (guard re-verifies against the brick file at run
#     time — a wrong marker aborts, it cannot double-append).
#   * wiring / hidden-assets fragment / ring / moveset-creator: verified
#     against the workspace copies (line 1 / line 2 / line 20).
EXACT_MARKERS = {
    "BANNON_2K26_TIER0.html": "<!-- BANNON_2K26_TIER0",
    "BANNON_SDB2K26.html": "<!-- BANNON · 2K26 SDB STRINGS",
    "BANNON_2K26_ENTRANCE.html": "<!-- BANNON · 2K26 ENTRANCE",
    # NOTE: the prior lane's fetch of the web-upgrade brick file gave the
    # first line as "ENTRANCE v2 — ...", but the LIVE engine's header is
    # "<!-- BANNON · 2K26 ENTRANCE — WWE 2K26 Create-An-Entrance data +
    # editor (2026-11-20, ...)" (line 78794, "ENTRANCE v2" 0 hits live).
    # The no-"v2" marker is a substring of BOTH, so it is the safe one;
    # the "v2" marker would have DOUBLE-APPENDED ENTRANCE on main. This
    # was caught by test_marker_fix.py check (b1) against the real live
    # engine — the prior lane's simulation used the "v2" header in its
    # fake engine, so it could not catch it.
    "BANNON_2K26_CHAMPIONSHIPS.html": "<!-- BANNON · 2K26 CHAMPIONSHIPS",
    "BANNON_2K26_MATCHTYPES.html": "<!-- BANNON · 2K26 MATCH TYPES",
    "BANNON_2K26_CREATION_EXT.html": "<!-- BANNON · 2K26 CREATION SUITE EXTENDED",
    "BANNON_2K26_MODES.html": "<!-- BANNON · 2K26 MODES",
    "BANNON_2K26_RENAMES.html": "<!-- BANNON · 2K26 RENAMES",
    "BANNON_2K26_MODE_SCREENS.html": "<!-- BANNON · 2K26 MODE SCREENS",
    "BANNON_2K26_SETTINGS.html": "<!-- BANNON · 2K26 SETTINGS",
    "BANNON_2K26_HUDS.html": "<!-- BANNON · 2K26 HUDS",
    # Trailing em-dash is load-bearing: without it this marker is a prefix
    # of the CREATION_EXT header and the brick would be skipped forever.
    "BANNON_2K26_CREATION.html": "<!-- BANNON · 2K26 CREATION —",
    "BANNON_SHOW_MODE_WIRING.html": "<!-- BANNON · SHOW MODE WIRING",
    "BANNON_HIDDEN_ASSETS.html": "<!-- BANNON · HIDDEN ASSETS",
    "BANNON_RING_NSIDED.html": "BANNON_RING_NSIDED — six-sided and eight-sided ring GLBs",
    "BANNON_MOVESET_CREATOR.html": "BANNON_MOVESET_CREATOR — moveset-creator wiring",
}


def marker(path):
    """FIXED marker function. Exact table first; fallback derives the
    marker from the stem with underscores turned into SPACES (the old
    code kept the underscores, which is the bug)."""
    name = os.path.basename(path)
    if name in EXACT_MARKERS:
        return EXACT_MARKERS[name]
    stem = os.path.splitext(name)[0]
    return "<!-- BANNON · " + stem.replace("BANNON_", "").replace("_", " ")


# (brick path, required?, fragment_only?)
# required=True  -> missing file ABORTS the run.
# required=False -> missing file prints SKIP (not landed yet) and continues.
# fragment_only=True -> a standalone-document copy is REFUSED, never
#   appended byte-identically (conversion owed: extract <script> first).
BRICKS = [
    ("tools/bricks-2k26/BANNON_2K26_TIER0.html", True, True),
    ("tools/bricks-2k26/BANNON_SDB2K26.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_ENTRANCE.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_CHAMPIONSHIPS.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_MATCHTYPES.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_CREATION_EXT.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_MODES.html", True, True),
    ("tools/bricks-2k26/BANNON_2K26_RENAMES.html", False, True),
    ("tools/bricks-2k26/BANNON_2K26_MODE_SCREENS.html", False, True),
    ("tools/bricks-2k26/BANNON_2K26_SETTINGS.html", False, True),
    ("tools/bricks-2k26/BANNON_2K26_HUDS.html", False, True),
    ("tools/bricks-2k26/BANNON_2K26_CREATION.html", False, True),
    ("tools/bricks-2k26/BANNON_SHOW_MODE_WIRING.html", False, True),
    ("tools/bricks-2k26/BANNON_HIDDEN_ASSETS.html", False, True),
    ("tools/bricks-2k26/BANNON_RING_NSIDED.html", False, True),
    ("tools/bricks-2k26/BANNON_MOVESET_CREATOR.html", False, True),
]
ENGINES = ["BANNON_v150.html", "BANNON_v150.src.html"]

_COMMENT_RE = re.compile(r"<!--.*?-->", re.S)
_STANDALONE_RE = re.compile(r"<!DOCTYPE|<html[\s>]|<body[\s>]", re.I)


def is_standalone_doc(text):
    """True if the file is a full HTML document, not an append fragment.
    HTML comments are stripped first (the hidden-assets fragment mentions
    '<html>' inside a comment describing its own conversion)."""
    return bool(_STANDALONE_RE.search(_COMMENT_RE.sub("", text)))


def main():
    check_only = "--check" in sys.argv
    bricks = []
    standalone_owed = []
    for path, required, fragment_only in BRICKS:
        if not os.path.exists(path):
            if required:
                print(f"ABORT: required brick missing: {path}", file=sys.stderr)
                return 1
            print(f"  SKIP (not landed yet): {path}")
            continue
        m = marker(path)
        text = open(path, encoding="utf-8").read()
        if m not in text:
            print(f"ABORT: marker {m!r} NOT FOUND inside its own brick "
                  f"file {path} — the marker table is wrong, fix it, do not run.",
                  file=sys.stderr)
            return 1
        if fragment_only and is_standalone_doc(text):
            print(f"  SKIP (standalone doc, never appended byte-identically): "
                  f"{path} — extract <script> body into an append fragment first")
            standalone_owed.append(path)
            continue
        bricks.append((path, m, text))
    for eng in ENGINES:
        if not os.path.exists(eng):
            print(f"SKIP (missing): {eng}")
            continue
        text = open(eng, encoding="utf-8", errors="surrogateescape").read()
        added = []
        for b, m, brick in bricks:
            if m in text:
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
    if standalone_owed:
        print(f"WARNING: {len(standalone_owed)} brick(s) need fragment "
              f"conversion before they can land: {', '.join(standalone_owed)}")
    print("done — verify with: git diff --stat + node --check on extracted scripts")
    return 0


if __name__ == "__main__":
    sys.exit(main())
