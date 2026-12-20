#!/usr/bin/env python3
"""Arena shell texture gate (Lane C, 2026-12-20) — fail loud, no invented mapping.

Censuses arena2k26 GLB meshes by group, validates texmap.json against the
real mesh names and the texture files on disk, and FAILS (exit 3) if:
  - mesh census drifts from 110 (shell 64 / hdr 20 / curt 4 / wallL 3 /
    wallR 3 / floor 14 / tron 2),
  - flat (untextured, not hidden) count rises above the 94 baseline
    (shell 64 + hdr 20 + curt 4 + wall 6),
  - a texmap entry names a mesh that does not exist in the GLB,
  - a texmap map/normalMap/emissiveMap file is missing from texDir,
  - the shell source fetch manifest is missing/incomplete (132 bf01
    entries: stadium 75 / header 13 / curtain 14 / wall_l 16 / wall_r 14).
Flat going DOWN is progress (real textures landed); the baseline in
route_gate.py must then be lowered in the same commit.
"""
import argparse, json, os, struct, sys

GROUPS = ("shell_", "hdr_", "curt_", "wallL_", "wallR_", "floor_", "tron_")
BASELINE = {"shell_": 64, "hdr_": 20, "curt_": 4, "wallL_": 3, "wallR_": 3,
            "floor_": 14, "tron_": 2}
FLAT_BASELINE = 94
MANIFEST_COUNTS = {"stadium": 75, "header": 13, "curtain": 14,
                   "wall_l": 16, "wall_r": 14}


def glb_mesh_names(path):
    with open(path, "rb") as f:
        head = f.read(20)
        if head[:4] != b"glTF":
            raise ValueError(f"{path}: not a GLB")
        ln = struct.unpack("<I", head[12:16])[0]
        doc = json.loads(f.read(ln))
    return [m.get("name", "") for m in doc.get("meshes", [])], doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(os.path.dirname(__file__), "..", ".."))
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    root = os.path.abspath(args.root)
    arena_dir = os.path.join(root, "assets/models/2k26/arena")
    fails = []

    for req in ("arena2k26_lod.glb", "texmap.json"):
        if not os.path.isfile(os.path.join(arena_dir, req)):
            print(f"ARENA SHELL GATE FAIL (fail-loud): {req} missing under "
                  f"{arena_dir} (sparse checkout? add it, do not skip gate)",
                  file=sys.stderr)
            return 3
    names, doc = glb_mesh_names(os.path.join(arena_dir, "arena2k26_lod.glb"))
    census = {g: sum(1 for n in names if n.startswith(g)) for g in GROUPS}
    census["other"] = len(names) - sum(census.values())
    if len(names) != 110 or census != {**BASELINE, "other": 0}:
        fails.append(f"census drift: {len(names)} meshes {census} != 110 {BASELINE}")
    images = len(doc.get("images", []))
    materials = [m.get("name") for m in doc.get("materials", [])]

    texmap = json.load(open(os.path.join(arena_dir, "texmap.json")))
    tex_dir = os.path.join(root, texmap.get("texDir", ""))
    mapped, hidden, flat = {}, {}, {}
    for stem in ("arena2k26", "arena2k26_lod"):
        entries = texmap.get("map", {}).get(stem, {})
        for mesh, entry in entries.items():
            if not isinstance(entry, dict):
                fails.append(f"texmap[{stem}][{mesh}] entry is not an object: {entry!r}")
                continue
            if mesh not in names:
                fails.append(f"texmap[{stem}] names unknown mesh {mesh}")
            for key in ("map", "normalMap", "emissiveMap"):
                if key in entry and not os.path.isfile(os.path.join(tex_dir, entry[key])):
                    fails.append(f"texmap[{stem}][{mesh}].{key} missing file "
                                 f"{texmap.get('texDir')}{entry[key]}")
        mapped[stem] = sorted(m for m, e in entries.items() if "map" in e)
        hidden[stem] = sorted(m for m, e in entries.items() if "hide" in e)
        flat[stem] = sorted(n for n in names
                            if n not in mapped[stem] and n not in hidden[stem])
    flat_groups = {g: sum(1 for n in flat["arena2k26_lod"] if n.startswith(g))
                   for g in GROUPS}
    if len(flat["arena2k26_lod"]) > FLAT_BASELINE:
        fails.append(f"flat {len(flat['arena2k26_lod'])} > {FLAT_BASELINE} baseline")
    if len(hidden["arena2k26_lod"]) != 16:
        fails.append(f"hidden kit duplicates {len(hidden['arena2k26_lod'])} != 16")

    manifest_path = os.path.join(arena_dir, "shell-source-fetch-manifest.json")
    if not os.path.isfile(manifest_path):
        fails.append("shell-source-fetch-manifest.json missing")
        manifest_counts = {}
    else:
        manifest = json.load(open(manifest_path))
        manifest_counts = {k: v.get("count") for k, v in manifest.get("parts", {}).items()}
        if manifest_counts != MANIFEST_COUNTS:
            fails.append(f"fetch manifest counts {manifest_counts} != {MANIFEST_COUNTS}")

    result = {"pass": not fails, "fails": fails, "meshes": len(names),
              "census": census, "glb_images": images, "glb_materials": materials,
              "mapped": {k: len(v) for k, v in mapped.items()},
              "hidden": {k: len(v) for k, v in hidden.items()},
              "flat": {k: len(v) for k, v in flat.items()},
              "flat_groups": flat_groups, "flat_baseline": FLAT_BASELINE,
              "fetch_manifest_counts": manifest_counts}
    print(json.dumps(result, indent=1))
    if args.json_out:
        with open(args.json_out, "w") as f:
            json.dump(result, f, indent=1)
    if fails:
        print("ARENA SHELL GATE FAIL (fail-loud): " + "; ".join(fails), file=sys.stderr)
        return 3
    print(f"ARENA SHELL GATE PASS: flat {len(flat['arena2k26_lod'])}/{FLAT_BASELINE} "
          f"{flat_groups}, hidden 16, mapped {len(mapped['arena2k26_lod'])}, "
          f"fetch manifest 132 bf01 entries")
    return 0


if __name__ == "__main__":
    sys.exit(main())
