#!/usr/bin/env python3
"""Consumer + gate for the Dec 25 flagged-clone residuals registry.

Wiring: assets/data/flagged_residuals_2026_12_25_registry.json points at
release flagged-residuals-2026-12-25 assets; the full per-file manifest
is docs/FLAGGED_RESIDUALS_2026-12-25_MANIFEST.json. Active entries are
unique residuals only. Superseded old versions (97 entries / 54 distinct
assets) and the two local-only commit bundles are labeled UNUSED and
never merged over main paths. Signed: Muse Fringe.

Usage:
  python3 tools/flagged_residuals_registry.py --check
  python3 tools/flagged_residuals_registry.py --list-active
  python3 tools/flagged_residuals_registry.py --asset-for <source_dir> <path>
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRY = os.path.join(ROOT, "assets/data/flagged_residuals_2026_12_25_registry.json")
MANIFEST = os.path.join(ROOT, "docs/FLAGGED_RESIDUALS_2026-12-25_MANIFEST.json")
SHA256 = re.compile(r"^[0-9a-f]{64}$")


def load():
    with open(REGISTRY) as f:
        reg = json.load(f)
    with open(MANIFEST) as f:
        man = json.load(f)
    return reg, man


def check(reg, man):
    errors = []
    if reg["release_tag"] != man["release_tag"]:
        errors.append("release_tag mismatch registry vs manifest")
    if man["residual_files"] != 1169 or len(man["entries"]) != 1169:
        errors.append("manifest entries != 1169")
    if man["distinct_residual_assets"] != 536 or man["bundle_assets"] != 2:
        errors.append("distinct/bundle asset counts wrong")
    if man["total_release_assets"] != 538 or len(man["assets"]) != 538:
        errors.append("total release assets != 538")
    if sum(a["bytes"] for a in man["assets"]) != man["total_release_bytes"]:
        errors.append("total_release_bytes mismatch")
    names = [a["asset"] for a in man["assets"]]
    if len(set(names)) != len(names):
        errors.append("duplicate asset names")
    for a in man["assets"]:
        if not SHA256.match(a["sha256"]) or a["bytes"] <= 0:
            errors.append(f"bad sha256/bytes: {a['asset']}")
        if a["class"] == "superseded_unused" and not a["asset"].startswith("UNUSED__"):
            errors.append(f"superseded asset not UNUSED-labeled: {a['asset']}")
    sup = [e for e in man["entries"] if e["class"] == "superseded_unused"]
    if len(sup) != 97 or any(e["label"] != "UNUSED" or not e["never_merge"] for e in sup):
        errors.append("superseded entries must be 97, UNUSED, never_merge")
    active = reg["active_entries"]
    unused = reg["unused_entries"]
    if len(active) != 1072:
        errors.append("active entries != 1072 unique residuals")
    if len(unused) != 99:  # 97 superseded + 2 bundles
        errors.append("unused entries != 99")
    if any(e.get("label") != "UNUSED" or not e.get("never_merge") for e in unused):
        errors.append("unused registry entry missing UNUSED/never_merge")
    active_assets = {e["asset"] for e in active}
    if any(a.startswith("UNUSED__") for a in active_assets):
        errors.append("UNUSED asset wired active")
    bundles = [a for a in man["assets"] if a["class"] == "local_commit_bundle"]
    if {b["commit"] for b in bundles} != {
        "7d75b531646b7638f682d8bb31b1204cb086375f",
        "ca740bdfa83f106605117e082b7f55934d5574fd",
    }:
        errors.append("local-only commit bundles missing/wrong")
    return errors


def main(argv):
    reg, man = load()
    if "--check" in argv:
        errors = check(reg, man)
        if errors:
            for e in errors:
                print("FAIL", e)
            return 1
        print(
            "PASS flagged_residuals_registry: 1169 entries, 538 release assets, "
            "1072 active unique, 97 superseded UNUSED never-merge, 2 bundles UNUSED"
        )
        return 0
    if "--list-active" in argv:
        for e in reg["active_entries"]:
            print(e["asset"], e["source_dir"] + "/" + e["path"])
        return 0
    if "--asset-for" in argv:
        i = argv.index("--asset-for")
        source_dir, path = argv[i + 1], argv[i + 2]
        for e in man["entries"]:
            if e["source_dir"] == source_dir and e["path"] == path:
                print(e["alias_of"] or e["asset"])
                return 0
        print("not found", file=sys.stderr)
        return 1
    print(__doc__)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
