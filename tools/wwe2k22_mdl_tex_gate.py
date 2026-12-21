#!/usr/bin/env python3
"""Fail-loud gate for the WWE 2K22 .mdl/.tex pilot (2026-12-21).

PASS requires ALL of:
  - fetch manifest counts match inventory.json (5,751 files / 707 .mdl /
    2,456 .tex / 806 .mtls) and materials.json count 806;
  - pilot folders are file-given inventory folders, arena candidates == 0
    (Arena excluded from the 2K22 batch; no invented arena mapping);
  - converted GLB/PNG outputs exist for every pilot folder under
    --converted-dir (absent outputs = FAIL, never PASS-by-paperwork).
Exit 1 with named fails otherwise. No procedural substitute counts.
"""
import argparse, json, os, sys

EXPECT = {"files": 5751, "mdl": 707, "tex": 2456, "mtls": 806, "materials": 806}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--converted-dir", required=True)
    a = ap.parse_args()
    fails = []
    man = json.load(open(a.manifest))
    inv = man["inventory"]
    if inv["files"] != EXPECT["files"]:
        fails.append(f"inventory files {inv['files']} != {EXPECT['files']}")
    for ext in ("mdl", "tex", "mtls"):
        if inv["ext_totals"].get(ext) != EXPECT[ext]:
            fails.append(f"ext {ext} {inv['ext_totals'].get(ext)} != {EXPECT[ext]}")
    if man["materials"]["count"] != EXPECT["materials"]:
        fails.append(f"materials count {man['materials']['count']} != 806")
    if man["arena_texmap_candidates_from_2k22"]:
        fails.append("arena candidates non-empty: "
                     f"{man['arena_texmap_candidates_from_2k22']} (mapping invented?)")
    for p in man["pilot_folders"]:
        if not p["mtls_in_materials_json"]:
            fails.append(f"pilot {p['folder']} has no .mtls in materials.json")
        out = os.path.join(a.converted_dir, p["folder"].replace("/", "__"))
        glbs = []
        if os.path.isdir(out):
            glbs = [f for f in os.listdir(out) if f.lower().endswith(".glb")]
        if not glbs:
            fails.append(f"pilot {p['folder']}: no converted .glb in {out} "
                         "(source fetched+magic-verified 2026-12-21, not converted: no verified CakeTools copy held)")
    print(json.dumps({"pass": not fails, "fails": fails,
                      "pilot": [p["folder"] for p in man["pilot_folders"]],
                      "arena_candidates": man["arena_texmap_candidates_from_2k22"]},
                     indent=1))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
