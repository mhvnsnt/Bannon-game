#!/usr/bin/env python3
"""Append the NEW show/mode wiring bricks (2026-11-23 lane) byte-identically
to BANNON_v150.html and BANNON_v150.src.html. Run from the repo root, on the
landing branch, AFTER append_bricks.py (patched), append_bricks_modes.py and
append_bricks_creation.py have run — this script is the fourth step, for the
bricks this lane built. Idempotent: skips bricks whose exact marker is
already present. --check dry-runs without writing.

NEW 2026-11-23 (show-mode wiring lane, workspace draft — NOT yet in the
repo). This script exists because the new bricks land as workspace drafts
first; the VM lane copies them into tools/bricks-2k26/ (see RUN_SHEET.md)
and then runs this script. It is deliberately separate from the three
existing append scripts so a bad new brick can never block the A3 append.

Two brick classes, handled differently ON PURPOSE:
  * FRAGMENT bricks — append-ready: the file starts with the
    "<!-- BANNON · ..." comment and contains only a <script> (the repo
    convention). These are appended byte-identically. REQUIRED bricks abort
    the run if missing; CONDITIONAL bricks skip loudly if missing (their
    source PR has not merged yet) — a missing conditional brick is NOT an
    error, it is a "not yet landed" report.
  * STANDALONE-DOC bricks — workspace drafts that start with <!DOCTYPE html>
    and a full <html> wrapper (weapons, cages, MITB, match engines,
    comebacks/multiman, diving finishers, fill-gaps, hidden-props picker).
    Appending one byte-identically would inject a nested <html> document
    into the engine file. This script NEVER appends them: it lists each one
    as SKIP with the conversion step owed (extract the <script> body into an
    append fragment first). Do not hand-edit this list to force them in.

Marker discipline (the lesson of the 2026-11-22 marker bug): every marker
is the brick's EXACT first-line string, verified against the brick file,
and the script ABORTS before touching anything if a marker is not a
substring of its own brick file. The RING_NSIDED marker was TBD in the
2026-11-23 draft (the old placeholder is NOT in the brick file — verified
Batch 3); it is now the brick's verified line-2 title string (see BRICKS).
"""
import hashlib, os, sys

# (brick path, exact marker string, required?)
# required=True  -> missing file ABORTS the run.
# required=False -> missing file prints SKIP (not landed yet) and continues.
BRICKS = [
    # --- this lane's wiring brick (fragment, REQUIRED) ---
    ("tools/bricks-2k26/BANNON_SHOW_MODE_WIRING.html",
     "<!-- BANNON · SHOW MODE WIRING", True),
    # --- hidden-assets fragment (REQUIRED once the hidden-assets PR lands;
    #      until then the file is absent and this entry skips) ---
    # Fragment derived from ~/workspace/bannon-wiring-hidden-assets/
    # BANNON_HIDDEN_ASSETS.html (standalone doc -> fragment conversion in
    # this lane's workspace copy). Target dir in repo per lane 7 §6:
    # tools/wwe2k26/bricks/ — the VM lane copies it to tools/bricks-2k26/
    # for the append, or edits this path. Keep the two copies in sync.
    ("tools/bricks-2k26/BANNON_HIDDEN_ASSETS.html",
     "<!-- BANNON · HIDDEN ASSETS", False),
    # --- N-sided ring brick (PR #391, NOT merged at write time) ---
    # MARKER VERIFIED 2026-11-23 (Batch 3) against the workspace brick
    # bannon-rings-6-8/wiring/BANNON_RING_NSIDED.html: the brick's first line
    # is a box-drawing comment, so the marker is its line-2 title string.
    # The old placeholder "<!-- BANNON · RING NSIDED" is NOT in the file
    # (verified) — the guard would have aborted every run. The 7 ring GLBs
    # (~1.2 MB) must ALSO be VM-pushed before #391 merges; the GLB dir
    # assets/reference/modhunt/glb/rings/ is already in BOTH deploy lists.
    ("tools/bricks-2k26/BANNON_RING_NSIDED.html",
     "BANNON_RING_NSIDED — six-sided and eight-sided ring GLBs", False),
    # --- Moveset creator brick (Batch 3 fragment) ---
    # Fragment converted in this batch from the standalone doc
    # bannon-modded-move-packs/BANNON_MOVESET_CREATOR.html (35 moves, 27
    # decoded, 137 clips). The VM lane copies
    # bannon-big-batch/BANNON_MOVESET_CREATOR.html to tools/bricks-2k26/
    # AND copies bannon-modded-move-packs/MOVESET_CREATOR_MOVES.json to
    # assets/moves/2k26/MOVESET_CREATOR_MOVES.json (the fragment fetches
    # that deployed-game path; both deploy lists pick the literal path up,
    # and it is also in EXTRA_FILES). Embedded snapshot stands if the
    # fetch 404s, so a missing JSON is a SKIP-worthy gap, not a run abort.
    ("tools/bricks-2k26/BANNON_MOVESET_CREATOR.html",
     "<!-- BANNON · MOVESET CREATOR", False),
    # --- Big Batch play brick (Batch 3, REQUIRED) ---
    # Wires Universe week / GM season / Career pick-any / God Within+Island
    # to play (bannon-big-batch/BANNON_BIG_BATCH_PLAY.html). The VM lane
    # copies it to tools/bricks-2k26/ before running this script.
    ("tools/bricks-2k26/BANNON_BIG_BATCH_PLAY.html",
     "<!-- BANNON · BIG BATCH PLAY", True),
]
# Standalone-doc workspace drafts: NEVER appended by this script. Listed so
# the run reports them instead of silently forgetting them.
STANDALONE_DOCS = [
    # (workspace draft, conversion owed)
    ("bannon-wiring-weapons-cages-mitb/BANNON_WEAPONS_2K26.html",
     "extract <script> body into an append fragment first"),
    ("bannon-wiring-weapons-cages-mitb/BANNON_CAGES.html",
     "extract <script> body into an append fragment first"),
    ("bannon-wiring-weapons-cages-mitb/BANNON_MITB.html",
     "extract <script> body into an append fragment first"),
    ("bannon-wiring-weapons-cages-mitb/BANNON_MATCH_ENGINES.html",
     "extract <script> body into an append fragment first"),
    ("bannon-comebacks-multiman/BANNON_MATCHTYPES_MODES.html",
     "extract <script> body into an append fragment first"),
    ("bannon-comebacks-multiman/BANNON_GAMEPLAY_SYSTEMS.html",
     "extract <script> body into an append fragment first"),
    ("bannon-comebacks-multiman/BANNON_COMEBACKS_MULTIMAN.html",
     "extract <script> body into an append fragment first"),
    ("bannon-wiring-diving-finishers/BANNON_DIVING_FINISHERS.html",
     "extract <script> body into an append fragment first"),
    ("bannon-fill-gaps/BANNON_FILL_GAPS_WIRING.html",
     "extract <script> body into an append fragment first"),
    ("bannon-registry-wired/BANNON_HIDDEN_PROPS_PICKER.html",
     "extract <script> body into an append fragment first"),
]
ENGINES = ["BANNON_v150.html", "BANNON_v150.src.html"]

def main():
    check_only = "--check" in sys.argv
    bricks = []
    for path, marker, required in BRICKS:
        if not os.path.exists(path):
            if required:
                print(f"ABORT: required brick missing: {path}", file=sys.stderr)
                return 1
            print(f"  SKIP (not landed yet): {path}")
            continue
        text = open(path, encoding="utf-8").read()
        if marker not in text:
            print(f"ABORT: marker {marker!r} NOT FOUND inside its own brick "
                  f"file {path} — the marker table is wrong, fix it, do not run.",
                  file=sys.stderr)
            return 1
        bricks.append((path, marker, text))
    for doc, owed in STANDALONE_DOCS:
        print(f"  SKIP (standalone doc, never appended): {doc} — {owed}")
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
