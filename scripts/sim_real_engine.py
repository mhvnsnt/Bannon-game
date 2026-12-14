#!/usr/bin/env python3
"""Fresh real-engine simulation — Tier 0 / marker-fix lane, 2026-11-23.

Unlike the prior lanes' simulations (fake engines), this one runs the
append scripts against a COPY OF THE REAL LIVE ENGINE downloaded fresh
2026-11-23 00:39 UTC (5,614,597 B, sha256 cb20104b..., Last-Modified
Sun, 22 Nov 2026 16:49:46 GMT). Brick stubs carry the REAL first lines
(live headers for the 6 live bricks; repo first lines from the
show-mode lane's fetch for TIER0 / modes / CREATION; real workspace
copies for wiring / hidden-assets / ring / moveset-creator).

Proves, against the real engine:
  A. ORIGINAL append_bricks.py double-appends the 5 live bricks (control).
  B. PATCHED append_bricks.py (ENTRANCE "v2" corrected 2026-11-23):
     --check says already-has x6 + WOULD append ONLY TIER0; real run
     appends TIER0 x1, every live marker stays x1 (incl. ENTRANCE x1);
     second run appends nothing.
  C. ORIGINAL creation script reports "already has" (skip-forever);
     PATCHED creation script appends CREATION x1, then idempotent.
  D. Modes script appends its 4 bricks x1 each.
  E. Unified FIXED script --check on a fresh live copy: already-has x6,
     WOULD append 9, moveset-creator refused as standalone; real run
     appends 9 x1, live markers stay x1; second run appends nothing.

Usage: python3 sim_real_engine.py   (exit 0 = all green)
"""
import os, shutil, subprocess, sys

WS = os.path.expanduser("~/workspace")
LIVE = os.path.join(WS, ".live-check", "BANNON_v150_live.html")
SMW = os.path.join(WS, "bannon-show-mode-wiring")
FIX = os.path.join(WS, "bannon-append-marker-fix")
SCRATCH = os.path.join(WS, ".live-check", "sim")

# Real first lines. Live headers copied from the fresh live engine;
# repo first lines from the show-mode lane's muse/web-upgrade fetch.
HEADERS = {
    "BANNON_2K26_TIER0.html": "<!-- BANNON_2K26_TIER0 v1.0.0 — 2K26 Tier 0/2-3 decoded tables",
    "BANNON_SDB2K26.html": "<!-- BANNON · 2K26 SDB STRINGS (decoded string tables",
    "BANNON_2K26_ENTRANCE.html": "<!-- BANNON · 2K26 ENTRANCE — WWE 2K26 Create-An-Entrance data + editor (2026-11-20, ...)",
    "BANNON_2K26_CHAMPIONSHIPS.html": "<!-- BANNON · 2K26 CHAMPIONSHIPS — WWE 2K26 belts",
    "BANNON_2K26_MATCHTYPES.html": "<!-- BANNON · 2K26 MATCH TYPES — WWE 2K26 match types",
    "BANNON_2K26_CREATION_EXT.html": "<!-- BANNON · 2K26 CREATION SUITE EXTENDED — everything",
    "BANNON_2K26_MODES.html": "<!-- BANNON · 2K26 MODES — WWE 2K26 Universe / MyGM",
    "BANNON_2K26_RENAMES.html": "<!-- BANNON · 2K26 RENAMES — the single rename table",
    "BANNON_2K26_MODE_SCREENS.html": "<!-- BANNON · 2K26 MODE SCREENS — one real screen",
    "BANNON_2K26_SETTINGS.html": "<!-- BANNON · 2K26 SETTINGS — the full 2K26 Options panel",
    "BANNON_2K26_HUDS.html": "<!-- BANNON · 2K26 HUDS — every 2K26 HUD layout",
    "BANNON_2K26_CREATION.html": "<!-- BANNON · 2K26 CREATION — the complete 2K26 creation system",
}
# (marker, distinguishing object assignment) per brick, for x1 counting.
MARKERS = {
    "BANNON_2K26_TIER0.html": ("<!-- BANNON_2K26_TIER0", "window.BANNON_2K26_TIER0 ="),
    "BANNON_SDB2K26.html": ("<!-- BANNON · 2K26 SDB STRINGS", None),
    "BANNON_2K26_ENTRANCE.html": ("<!-- BANNON · 2K26 ENTRANCE", None),
    "BANNON_2K26_CHAMPIONSHIPS.html": ("<!-- BANNON · 2K26 CHAMPIONSHIPS", None),
    "BANNON_2K26_MATCHTYPES.html": ("<!-- BANNON · 2K26 MATCH TYPES", None),
    "BANNON_2K26_CREATION_EXT.html": ("<!-- BANNON · 2K26 CREATION SUITE EXTENDED", None),
    "BANNON_2K26_MODES.html": ("<!-- BANNON · 2K26 MODES", None),
    "BANNON_2K26_RENAMES.html": ("<!-- BANNON · 2K26 RENAMES", None),
    "BANNON_2K26_MODE_SCREENS.html": ("<!-- BANNON · 2K26 MODE SCREENS", None),
    "BANNON_2K26_SETTINGS.html": ("<!-- BANNON · 2K26 SETTINGS", None),
    "BANNON_2K26_HUDS.html": ("<!-- BANNON · 2K26 HUDS", None),
    "BANNON_2K26_CREATION.html": ("<!-- BANNON · 2K26 CREATION —", "window.BANNON_2K26_CREATION ="),
    "BANNON_SHOW_MODE_WIRING.html": ("<!-- BANNON · SHOW MODE WIRING", None),
    "BANNON_HIDDEN_ASSETS.html": ("<!-- BANNON · HIDDEN ASSETS", None),
    "BANNON_RING_NSIDED.html": ("BANNON_RING_NSIDED — six-sided and eight-sided ring GLBs", None),
}
LIVE6 = ["BANNON_SDB2K26.html", "BANNON_2K26_ENTRANCE.html",
         "BANNON_2K26_CHAMPIONSHIPS.html", "BANNON_2K26_MATCHTYPES.html",
         "BANNON_2K26_CREATION_EXT.html", "BANNON_2K26_MODES.html"]

passed, failed = 0, 0
def check(name, cond, extra=""):
    global passed, failed
    if cond:
        passed += 1; print("  ok  " + name)
    else:
        failed += 1; print("FAIL  " + name + (" — " + extra if extra else ""))

def run(script, cwd, args=None):
    r = subprocess.run([sys.executable, script] + (args or []),
                       cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr

def count(path, needle):
    return open(path, encoding="utf-8", errors="surrogateescape").read().count(needle)

def stage_tree(dst):
    """Fresh tree: real live engine x2 + stub/real bricks."""
    shutil.rmtree(dst, ignore_errors=True)
    bricks = os.path.join(dst, "tools", "bricks-2k26")
    os.makedirs(bricks)
    live = open(LIVE, encoding="utf-8", errors="surrogateescape").read()
    for eng in ["BANNON_v150.html", "BANNON_v150.src.html"]:
        open(os.path.join(dst, eng), "w", encoding="utf-8",
             errors="surrogateescape").write(live)
    for name, header in HEADERS.items():
        obj = MARKERS[name][1]
        body = header + " -->\n"
        if obj:
            body += obj + " {};\n"
        else:
            body += "window.BANNON_STUB_" + name[:8] + " = {};\n"
        open(os.path.join(bricks, name), "w").write(body)
    # Real workspace copies for the new bricks.
    shutil.copy(os.path.join(SMW, "BANNON_SHOW_MODE_WIRING.html"),
                os.path.join(bricks, "BANNON_SHOW_MODE_WIRING.html"))
    shutil.copy(os.path.join(SMW, "BANNON_HIDDEN_ASSETS.html"),
                os.path.join(bricks, "BANNON_HIDDEN_ASSETS.html"))
    shutil.copy(os.path.join(WS, "bannon-land-all", "tools", "rings",
                             "BANNON_RING_NSIDED.html"),
                os.path.join(bricks, "BANNON_RING_NSIDED.html"))
    shutil.copy(os.path.join(WS, "bannon-land-all", "tools", "moveset-creator",
                             "BANNON_MOVESET_CREATOR.html"),
                os.path.join(bricks, "BANNON_MOVESET_CREATOR.html"))
    return os.path.join(dst, "BANNON_v150.html")

def main():
    live_size = os.path.getsize(LIVE)
    print(f"live engine: {live_size} B (expect 5614597)")
    check("live engine is the fresh 5,614,597 B download", live_size == 5614597)

    # A. ORIGINAL control — double-append on a real-engine copy.
    t = os.path.join(SCRATCH, "orig-control")
    eng = stage_tree(t)
    before = os.path.getsize(eng)
    rc, out = run(os.path.join(SMW, "orig", "append_bricks.py"), t)
    after = os.path.getsize(eng)
    check("A1 ORIGINAL exits 0", rc == 0, out[-200:])
    check("A2 ORIGINAL appended 5 bricks (double-append, control)",
          "appended 5 bricks" in out, out)
    check("A3 ORIGINAL grew the real engine", after > before,
          f"before={before} after={after}")
    check("A4 ORIGINAL left MODES marker x2",
          count(eng, "<!-- BANNON · 2K26 MODES") == 2)
    check("A5 ORIGINAL left ENTRANCE marker x2 (incl. v2-less header)",
          count(eng, "<!-- BANNON · 2K26 ENTRANCE") == 2)

    # B. PATCHED append_bricks.py (ENTRANCE v2 corrected).
    t = os.path.join(SCRATCH, "patched")
    eng = stage_tree(t)
    rc, out = run(os.path.join(SMW, "append_bricks.py"), t, ["--check"])
    check("B1 patched --check exits 0", rc == 0, out[-200:])
    check("B2 patched --check: already has x6 per engine (5 live + SDB)",
          out.count("already has") == 12, out)
    check("B3 patched --check: WOULD append ONLY TIER0 (x2 engines)",
          out.count("WOULD append") == 2 and
          "BANNON_2K26_TIER0.html" in out, out)
    check("B4 patched --check wrote nothing",
          os.path.getsize(eng) == live_size)
    rc, out = run(os.path.join(SMW, "append_bricks.py"), t)
    check("B5 patched real run exits 0", rc == 0, out[-200:])
    check("B6 patched real run appended 1 brick per engine",
          out.count("appended 1 bricks") == 2, out)
    check("B7 TIER0 marker exactly x1", count(eng, "<!-- BANNON_2K26_TIER0") == 1)
    check("B8 ENTRANCE marker still exactly x1 (v2 fix works on real engine)",
          count(eng, "<!-- BANNON · 2K26 ENTRANCE") == 1)
    for n in LIVE6:
        m = MARKERS[n][0]
        check(f"B9 live marker still x1: {n}", count(eng, m) == 1)
    check("B10 old underscore marker still 0",
          count(eng, "<!-- BANNON · 2K26_MODES") == 0)
    rc, out = run(os.path.join(SMW, "append_bricks.py"), t)
    check("B11 second patched run appends nothing (idempotent)",
          "no changes" in out, out)

    # C. CREATION prefix collision.
    t = os.path.join(SCRATCH, "creation")
    eng = stage_tree(t)
    rc, out = run(os.path.join(SMW, "orig", "append_bricks_creation.py"), t)
    check("C1 ORIGINAL creation reports already has (skip-forever)",
          "already has" in out and "appended" not in out, out)
    check("C2 ORIGINAL creation left CREATION object absent",
          count(eng, "window.BANNON_2K26_CREATION =") == 0)
    rc, out = run(os.path.join(SMW, "append_bricks_creation.py"), t, ["--check"])
    check("C3 patched creation --check WOULD append despite EXT header",
          "WOULD append tools/bricks-2k26/BANNON_2K26_CREATION.html" in out, out)
    rc, out = run(os.path.join(SMW, "append_bricks_creation.py"), t)
    check("C4 patched creation real run appends 1 per engine",
          out.count("appended 1 bricks") == 2, out)
    check("C5 CREATION em-dash marker exactly x1",
          count(eng, "<!-- BANNON · 2K26 CREATION —") == 1)
    check("C6 CREATION object exactly x1",
          count(eng, "window.BANNON_2K26_CREATION =") == 1)
    rc, out = run(os.path.join(SMW, "append_bricks_creation.py"), t)
    check("C7 second creation run appends nothing", "no changes" in out, out)

    # D. Modes script (already correct) — real run.
    t = os.path.join(SCRATCH, "modes")
    eng = stage_tree(t)
    rc, out = run(os.path.join(SMW, "append_bricks_modes.py"), t)
    check("D1 modes real run appends 4 per engine",
          out.count("appended 4 bricks") == 2, out)
    for n in ["BANNON_2K26_RENAMES.html", "BANNON_2K26_MODE_SCREENS.html",
              "BANNON_2K26_SETTINGS.html", "BANNON_2K26_HUDS.html"]:
        check(f"D2 modes marker x1: {n}", count(eng, MARKERS[n][0]) == 1)

    # E. Unified FIXED script on a fresh live copy.
    t = os.path.join(SCRATCH, "fixed16")
    eng = stage_tree(t)
    rc, out = run(os.path.join(FIX, "append_bricks_FIXED.py"), t, ["--check"])
    check("E1 FIXED --check exits 0", rc == 0, out[-200:])
    check("E2 FIXED --check: already has x6 per engine",
          out.count("already has") == 12, out)
    check("E3 FIXED --check: WOULD append 9 per engine",
          out.count("WOULD append") == 18, out)
    check("E4 FIXED --check refuses moveset creator as standalone",
          "standalone doc, never appended" in out, out)
    check("E5 FIXED --check wrote nothing", os.path.getsize(eng) == live_size)
    rc, out = run(os.path.join(FIX, "append_bricks_FIXED.py"), t)
    check("E6 FIXED real run exits 0", rc == 0, out[-200:])
    check("E7 FIXED real run appended 9 per engine",
          out.count("appended 9 bricks") == 2, out)
    for n, (m, _o) in MARKERS.items():
        if n == "BANNON_MOVESET_CREATOR.html":
            continue
        check(f"E8 marker x1 after FIXED run: {n}", count(eng, m) == 1,
              f"got {count(eng, m)}")
    check("E9 moveset-creator marker x0 (never appended)",
          count(eng, "BANNON_MOVESET_CREATOR — moveset-creator wiring") == 0)
    rc, out = run(os.path.join(FIX, "append_bricks_FIXED.py"), t)
    check("E10 second FIXED run appends nothing", "no changes" in out, out)

    print(f"\n{passed} passed, {failed} failed")
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
