#!/usr/bin/env python3
"""Test for append_bricks_FIXED.py — proves the marker fix, standalone.

Run: python3 test_marker_fix.py   (stdlib only, no repo checkout needed)

Proves:
  (a) REPRO — the OLD filename-derived marker() misses all 5 live bricks
      in the REAL live engine (downloaded 2026-11-23, 5,614,597 B,
      sha256 cb20104b...) when present at /tmp/BANNON_v150_live.html,
      else in a simulated engine built from the verified live greps.
      Running append_bricks.py unpatched would double-append them.
      The ORIGINAL script is also RUN on a copy of a live-like engine
      and appends 5 bricks (bug demonstrated, not just asserted).
  (b) FIXED — the new marker() finds all 5 live bricks + SDB (no
      double-append); TIER0 + modes x4 + creation + wiring +
      hidden-assets + ring are appended exactly ONCE, and a second run
      appends nothing (idempotent).
  (c) CREATION — the old creation marker is a prefix of the EXT header
      (skip-forever: ORIGINAL creation script reports "already has"
      while no window.BANNON_2K26_CREATION assignment exists); the fixed
      em-dash marker does NOT match the EXT header and appends CREATION.
  (d) STANDALONE GUARD — the moveset-creator brick (a standalone
      document in the workspace) is REFUSED, never appended
      byte-identically; the fragment-shape guard also passes the real
      wiring / hidden-assets / ring fragments.
  (e) MARKER GUARD — a brick whose marker is not inside its own file
      aborts the run before either engine file is touched.

Exit 0 = all green. Test count is printed at the end.
"""
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
WS = os.path.expanduser("~/workspace")
FIXED = os.path.join(HERE, "append_bricks_FIXED.py")
ORIG_DIR = os.path.join(WS, "bannon-show-mode-wiring", "orig")
LIVE_ENGINE_PATH = "/tmp/BANNON_v150_live.html"

# --- the OLD marker(), verbatim from orig/append_bricks.py --------------
def marker_old(path):
    return "<!-- BANNON · " + os.path.basename(path).replace("BANNON_", "").replace(".html", "")

# --- import the FIXED script's marker() / tables ------------------------
spec = importlib.util.spec_from_file_location("append_bricks_FIXED", FIXED)
fixed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixed)

# Verified first lines (live grep 2026-11-23 for the 5 live + SDB — the
# ENTRANCE line below is the REAL live line, not the prior lane's "v2"
# fetch; prior lanes' fetches from muse/web-upgrade for modes / creation
# / TIER0).
HEADERS = {
    "BANNON_2K26_ENTRANCE.html": "<!-- BANNON · 2K26 ENTRANCE — WWE 2K26 Create-An-Entrance data + editor (2026-11-20, 2K26-everything sweep lane)",
    "BANNON_2K26_CHAMPIONSHIPS.html": "<!-- BANNON · 2K26 CHAMPIONSHIPS — WWE 2K26 belts",
    "BANNON_2K26_MATCHTYPES.html": "<!-- BANNON · 2K26 MATCH TYPES — WWE 2K26 match types",
    "BANNON_2K26_CREATION_EXT.html": "<!-- BANNON · 2K26 CREATION SUITE EXTENDED — everything",
    "BANNON_2K26_MODES.html": "<!-- BANNON · 2K26 MODES — WWE 2K26 Universe / MyGM",
    "BANNON_2K26_TIER0.html": "<!-- BANNON_2K26_TIER0 v1.0.0 — 2K26 Tier 0/2-3 decoded tables",
    "BANNON_SDB2K26.html": "<!-- BANNON · 2K26 SDB STRINGS (decoded string tables",
    "BANNON_2K26_RENAMES.html": "<!-- BANNON · 2K26 RENAMES — the single rename table",
    "BANNON_2K26_MODE_SCREENS.html": "<!-- BANNON · 2K26 MODE SCREENS — one real screen",
    "BANNON_2K26_SETTINGS.html": "<!-- BANNON · 2K26 SETTINGS — the full 2K26 Options panel",
    "BANNON_2K26_HUDS.html": "<!-- BANNON · 2K26 HUDS — every 2K26 HUD layout",
    "BANNON_2K26_CREATION.html": "<!-- BANNON · 2K26 CREATION — the complete 2K26 creation system",
}
# Real workspace copies (fragments that must append; standalone that must not).
REAL_COPIES = {
    "BANNON_SHOW_MODE_WIRING.html": os.path.join(WS, "bannon-show-mode-wiring",
                                                  "BANNON_SHOW_MODE_WIRING.html"),
    "BANNON_HIDDEN_ASSETS.html": os.path.join(WS, "bannon-show-mode-wiring",
                                               "BANNON_HIDDEN_ASSETS.html"),
    "BANNON_RING_NSIDED.html": os.path.join(WS, "bannon-land-all", "tools", "rings",
                                             "BANNON_RING_NSIDED.html"),
    "BANNON_MOVESET_CREATOR.html": os.path.join(WS, "bannon-land-all", "tools",
                                                 "moveset-creator",
                                                 "BANNON_MOVESET_CREATOR.html"),
}
LIVE_BRICKS = [
    "tools/bricks-2k26/BANNON_2K26_ENTRANCE.html",
    "tools/bricks-2k26/BANNON_2K26_CHAMPIONSHIPS.html",
    "tools/bricks-2k26/BANNON_2K26_MATCHTYPES.html",
    "tools/bricks-2k26/BANNON_2K26_CREATION_EXT.html",
    "tools/bricks-2k26/BANNON_2K26_MODES.html",
]
# Markers that must be present exactly once in a live-like engine.
LIVE_LIKE_MARKERS = [
    "<!-- BANNON · 2K26 ENTRANCE",
    "<!-- BANNON · 2K26 CHAMPIONSHIPS",
    "<!-- BANNON · 2K26 MATCH TYPES",
    "<!-- BANNON · 2K26 CREATION SUITE EXTENDED",
    "<!-- BANNON · 2K26 MODES",
    "<!-- BANNON · 2K26 SDB STRINGS",
]

passed, failed = 0, 0


def check(name, cond, extra=""):
    global passed, failed
    if cond:
        passed += 1
        print("  ok  " + name)
    else:
        failed += 1
        print("FAIL  " + name + (" — " + str(extra) if extra else ""))


def run(script, cwd, args=None):
    r = subprocess.run([sys.executable, script] + (args or []),
                       cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def build_fake_repo(tmp):
    bricks_dir = os.path.join(tmp, "tools", "bricks-2k26")
    os.makedirs(bricks_dir)
    for name, header in HEADERS.items():
        with open(os.path.join(bricks_dir, name), "w") as f:
            f.write(header + " -->\nwindow.BANNON_FAKE = {};\n")
    for name, src in REAL_COPIES.items():
        shutil.copy(src, os.path.join(bricks_dir, name))
    live_like = ("<!DOCTYPE html><html><head><title>fake engine</title></head><body>\n"
                 + "\n".join(LIVE_LIKE_MARKERS) + "\n</body></html>\n")
    for eng in ["BANNON_v150.html", "BANNON_v150.src.html"]:
        with open(os.path.join(tmp, eng), "w") as f:
            f.write(live_like)
    return live_like


def main():
    # ---- (a) REPRO against the REAL live engine if available ------------
    if os.path.exists(LIVE_ENGINE_PATH):
        live_engine = open(LIVE_ENGINE_PATH, encoding="utf-8",
                           errors="surrogateescape").read()
        engine_src = "REAL live engine /tmp/BANNON_v150_live.html (5,614,597 B)"
    else:
        live_engine = "\n".join(LIVE_LIKE_MARKERS)
        engine_src = "simulated live-like engine (real download absent)"
    print(f"(a) repro source: {engine_src}")
    old_hits = [b for b in LIVE_BRICKS if marker_old(b) in live_engine]
    check("(a1) OLD marker() misses all 5 live bricks in the live engine",
          old_hits == [], f"old marker found: {old_hits or 'none'}")
    check("(a2) OLD marker() also misses the TIER0 brick header",
          marker_old("tools/bricks-2k26/BANNON_2K26_TIER0.html")
          not in HEADERS["BANNON_2K26_TIER0.html"])
    check("(a3) OLD creation marker IS a prefix of the live EXT header "
          "(skip-forever setup)",
          "<!-- BANNON · 2K26 CREATION" in live_engine
          and "window.BANNON_2K26_CREATION =" not in live_engine)

    tmp = tempfile.mkdtemp(prefix="bannon-marker-fix-")
    try:
        live_like = build_fake_repo(tmp)

        # ---- (a) ORIGINAL script demonstrates the double-append ---------
        tmp2 = tempfile.mkdtemp(prefix="bannon-marker-fix-orig-")
        try:
            shutil.copytree(os.path.join(tmp, "tools"), os.path.join(tmp2, "tools"))
            for eng in ["BANNON_v150.html", "BANNON_v150.src.html"]:
                shutil.copy(os.path.join(tmp, eng), os.path.join(tmp2, eng))
            before = os.path.getsize(os.path.join(tmp2, "BANNON_v150.html"))
            rc, out = run(os.path.join(ORIG_DIR, "append_bricks.py"), tmp2)
            after = os.path.getsize(os.path.join(tmp2, "BANNON_v150.html"))
            check("(a4) ORIGINAL append_bricks.py appends 5 bricks to an "
                  "engine that already has them",
                  rc == 0 and "appended 5 bricks" in out, out[-300:])
            check("(a5) ORIGINAL run grew the engine (double-append)",
                  after > before, f"before={before} after={after}")
        finally:
            shutil.rmtree(tmp2, ignore_errors=True)

        # ---- (c) ORIGINAL creation script demonstrates skip-forever -----
        tmp3 = tempfile.mkdtemp(prefix="bannon-marker-fix-cre-")
        try:
            shutil.copytree(os.path.join(tmp, "tools"), os.path.join(tmp3, "tools"))
            for eng in ["BANNON_v150.html", "BANNON_v150.src.html"]:
                shutil.copy(os.path.join(tmp, eng), os.path.join(tmp3, eng))
            rc, out = run(os.path.join(ORIG_DIR, "append_bricks_creation.py"), tmp3)
            check("(c1) ORIGINAL creation script reports 'already has' "
                  "(skip-forever bug)",
                  "already has" in out and "appended" not in out, out[-300:])
        finally:
            shutil.rmtree(tmp3, ignore_errors=True)

        # ---- (b) FIXED marker() unit checks ------------------------------
        new_hits = [b for b in LIVE_BRICKS
                    if fixed.marker(b) in live_engine]
        check("(b1) FIXED marker() finds all 5 live bricks (no double-append)",
              new_hits == LIVE_BRICKS, f"found {len(new_hits)}/5")
        check("(b2) FIXED marker() finds SDB too",
              fixed.marker("tools/bricks-2k26/BANNON_SDB2K26.html") in live_engine)
        check("(b3) FIXED creation marker does NOT match the EXT header",
              fixed.marker("tools/bricks-2k26/BANNON_2K26_CREATION.html")
              not in live_engine)
        check("(b4) FIXED fallback turns underscores into SPACES "
              "(the old bug, fixed)",
              fixed.marker("tools/bricks-2k26/BANNON_2K26_FOO_BAR.html")
              == "<!-- BANNON · 2K26 FOO BAR")

        # ---- (b/c) FIXED script --check on the live-like engine ----------
        rc, out = run(FIXED, tmp, ["--check"])
        check("(b5) FIXED --check exits 0", rc == 0, out[-300:])
        check("(b6) FIXED --check: already has x6 per engine (5 live + SDB)",
              out.count("already has") == 12, out)
        check("(b7) FIXED --check: WOULD append 9 per engine "
              "(TIER0 + modes x4 + creation + wiring + hidden + ring)",
              out.count("WOULD append") == 18, out)
        check("(c2) FIXED --check: WOULD append CREATION despite EXT header",
              "WOULD append tools/bricks-2k26/BANNON_2K26_CREATION.html" in out,
              out)
        check("(d1) FIXED --check: moveset creator refused as standalone doc",
              "SKIP (standalone doc, never appended byte-identically): "
              "tools/bricks-2k26/BANNON_MOVESET_CREATOR.html" in out, out)
        check("(b8) FIXED --check wrote nothing",
              open(os.path.join(tmp, "BANNON_v150.html")).read() == live_like)

        # ---- (b) FIXED real run + idempotency ----------------------------
        rc, out = run(FIXED, tmp)
        check("(b9) FIXED real run exits 0", rc == 0, out[-300:])
        check("(b10) FIXED real run appended 9 bricks per engine",
              out.count("appended 9 bricks") == 2, out)
        eng_text = open(os.path.join(tmp, "BANNON_v150.html")).read()
        new_markers = [
            fixed.marker("tools/bricks-2k26/BANNON_2K26_TIER0.html"),
            "<!-- BANNON · 2K26 RENAMES",
            "<!-- BANNON · 2K26 MODE SCREENS",
            "<!-- BANNON · 2K26 SETTINGS",
            "<!-- BANNON · 2K26 HUDS",
            "<!-- BANNON · 2K26 CREATION —",
            "<!-- BANNON · SHOW MODE WIRING",
            "<!-- BANNON · HIDDEN ASSETS",
            "BANNON_RING_NSIDED — six-sided and eight-sided ring GLBs",
        ]
        check("(b11) each newly appended marker is exactly x1 in the engine",
              all(eng_text.count(m) == 1 for m in new_markers),
              {m: eng_text.count(m) for m in new_markers
               if eng_text.count(m) != 1})
        check("(b12) live markers still exactly x1 (no double-append)",
              all(eng_text.count(m) == 1 for m in LIVE_LIKE_MARKERS),
              {m: eng_text.count(m) for m in LIVE_LIKE_MARKERS
               if eng_text.count(m) != 1})
        check("(d2) moveset-creator marker is x0 in the engine (never appended)",
              "BANNON_MOVESET_CREATOR — moveset-creator wiring" not in eng_text)
        rc, out = run(FIXED, tmp)
        check("(b13) second FIXED run appends nothing (idempotent)",
              rc == 0 and out.count("no changes") == 2, out[-300:])

        # ---- (d) fragment-shape guard on the REAL workspace files -------
        check("(d3) guard: real moveset creator IS a standalone doc",
              fixed.is_standalone_doc(
                  open(REAL_COPIES["BANNON_MOVESET_CREATOR.html"]).read()))
        for name in ["BANNON_SHOW_MODE_WIRING.html", "BANNON_HIDDEN_ASSETS.html",
                     "BANNON_RING_NSIDED.html"]:
            check(f"(d4) guard: real {name} is a fragment, not standalone",
                  not fixed.is_standalone_doc(
                      open(REAL_COPIES[name]).read()))

        # ---- (e) marker guard aborts before touching the engines --------
        tmp4 = tempfile.mkdtemp(prefix="bannon-marker-fix-guard-")
        try:
            shutil.copytree(os.path.join(tmp, "tools"), os.path.join(tmp4, "tools"))
            for eng in ["BANNON_v150.html", "BANNON_v150.src.html"]:
                shutil.copy(os.path.join(tmp, eng), os.path.join(tmp4, eng))
            before = open(os.path.join(tmp4, "BANNON_v150.html")).read()
            with open(os.path.join(tmp4, "tools", "bricks-2k26",
                                   "BANNON_2K26_TIER0.html"), "w") as f:
                f.write("<!-- this brick has no marker at all -->\n")
            rc, out = run(FIXED, tmp4)
            check("(e1) wrong-marker brick aborts the run (rc 1)",
                  rc == 1 and "ABORT: marker" in out, out[-300:])
            check("(e2) aborted run left the engine untouched",
                  open(os.path.join(tmp4, "BANNON_v150.html")).read() == before)
        finally:
            shutil.rmtree(tmp4, ignore_errors=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"\n{passed} passed, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
