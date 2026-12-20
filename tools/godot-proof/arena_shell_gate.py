#!/usr/bin/env python3
"""Arena shell texture gate — textured bf01 parts, flat 0, fail loud.

Dec 20 correction: the shell textures were held all along as five
textured part GLBs on Bannon main (extracted from bakedfile01 Nov
2026).  This gate censuses those GLBs in
assets/models/2k26/arena/ and FAILS (exit 3) if:
  - any part GLB is missing or its sha256/size drifts,
  - meshes/prims/materials/images drift from the verified census,
  - any visible mesh has no textured surface material (flat > 0;
    GI blockers / caa scroll / Curtain_Back are the 11 hidden),
  - the bf01 fetch manifest is missing/incomplete (132 entries).
No texmap guess, no category dressing: source materials or fail.
"""
import argparse
import hashlib
import json
import os
import struct
import sys

PARTS = {
    "fleetcenter_new__bakedfile01.glb": {
        "bytes": 31351344,
        "sha256": "8b0e5c1f8afe02acc37c6907892ff169dbdc7b543015b36b4d0e67a2f9bf6b57",
        "meshes": 71, "prims": 281, "materials": 28, "images": 54},
    "header__bakedfile01.glb": {
        "bytes": 1595452,
        "sha256": "5641df924c3b8358ac5139db78b637338bc43a1455131b3d8f1868c6b8109081",
        "meshes": 21, "prims": 27, "materials": 5, "images": 9},
    "curtain__bakedfile01.glb": {
        "bytes": 3340160,
        "sha256": "15825c6f6675d4dcae8cb033ba15510d00e9c1d2c64e76daf8465f5a694bdb9d",
        "meshes": 5, "prims": 7, "materials": 5, "images": 10},
    "wall_l__bakedfile01.glb": {
        "bytes": 2332172,
        "sha256": "698e3826f07f6b315841ccd4c9080672dcb0b5f6e4d0f3c2924cc00d4ed1f209",
        "meshes": 4, "prims": 5, "materials": 5, "images": 9},
    "wall_r__bakedfile01.glb": {
        "bytes": 2332152,
        "sha256": "e94d21b7dee0b60de33e1ec0056c1190f7b8604351bb31b9b9f10af4b69b8421",
        "meshes": 4, "prims": 5, "materials": 5, "images": 9},
}
HIDDEN_NEEDLES = ("gi_blocker", "_caa_scroll")
HIDDEN_EXACT = {"curtain_back"}
MANIFEST_COUNTS = {"stadium": 75, "header": 13, "curtain": 14,
                   "wall_l": 16, "wall_r": 14}


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def glb_doc(path):
    with open(path, "rb") as fh:
        head = fh.read(20)
        if head[:4] != b"glTF":
            raise ValueError(f"{path}: not a GLB")
        ln = struct.unpack("<I", head[12:16])[0]
        return json.loads(fh.read(ln))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(
        os.path.dirname(__file__), "..", ".."))
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    root = os.path.abspath(args.root)
    arena_dir = os.path.join(root, "assets/models/2k26/arena")
    fails = []
    census = {}
    visible = hidden = flat = 0
    flat_names = []
    for fname, want in PARTS.items():
        path = os.path.join(arena_dir, fname)
        if not os.path.isfile(path):
            print(f"ARENA SHELL GATE FAIL (fail-loud): {fname} missing "
                  f"under {arena_dir} (fetch from Bannon main, "
                  "do not skip gate)", file=sys.stderr)
            return 3
        if os.path.getsize(path) != want["bytes"]:
            fails.append(f"{fname}: bytes {os.path.getsize(path)} "
                         f"!= {want['bytes']}")
        if sha256(path) != want["sha256"]:
            fails.append(f"{fname}: sha256 drift")
        doc = glb_doc(path)
        meshes = doc.get("meshes", [])
        prims = sum(len(m.get("primitives", [])) for m in meshes)
        got = {"meshes": len(meshes), "prims": prims,
               "materials": len(doc.get("materials", [])),
               "images": len(doc.get("images", []))}
        census[fname] = got
        for key in ("meshes", "prims", "materials", "images"):
            if got[key] != want[key]:
                fails.append(f"{fname}: {key} {got[key]} != {want[key]}")
        materials = doc.get("materials", [])
        for mesh in meshes:
            name = mesh.get("name", "")
            lname = name.lower()
            if (any(n in lname for n in HIDDEN_NEEDLES)
                    or lname in HIDDEN_EXACT):
                hidden += 1
                continue
            visible += 1
            textured = False
            for prim in mesh.get("primitives", []):
                mi = prim.get("material")
                if mi is None or mi >= len(materials):
                    continue
                pbr = materials[mi].get("pbrMetallicRoughness", {})
                if "baseColorTexture" in pbr:
                    textured = True
            if not textured:
                flat += 1
                flat_names.append(name)
    if visible != 94:
        fails.append(f"visible shell meshes {visible} != 94")
    if hidden != 11:
        fails.append(f"hidden GI/scroll/back meshes {hidden} != 11")
    if flat != 0:
        fails.append(f"flat visible meshes {flat} != 0: {flat_names[:8]}")

    manifest_path = os.path.join(
        arena_dir, "shell-source-fetch-manifest.json")
    if not os.path.isfile(manifest_path):
        fails.append("shell-source-fetch-manifest.json missing")
        manifest_counts = {}
    else:
        manifest = json.load(open(manifest_path))
        manifest_counts = {k: v.get("count")
                           for k, v in manifest.get("parts", {}).items()}
        if manifest_counts != MANIFEST_COUNTS:
            fails.append(
                f"fetch manifest counts {manifest_counts} "
                f"!= {MANIFEST_COUNTS}")

    result = {"pass": not fails, "fails": fails, "parts": census,
              "visible_meshes": visible, "hidden_meshes": hidden,
              "flat": flat, "flat_baseline": 0,
              "fetch_manifest_counts": manifest_counts}
    print(json.dumps(result, indent=1))
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
            fh.write("\n")
    if fails:
        print("ARENA SHELL GATE FAIL (fail-loud): "
              + "; ".join(fails), file=sys.stderr)
        return 3
    print(f"ARENA SHELL GATE PASS: textured bf01 parts visible "
          f"{visible}, hidden {hidden}, flat 0, fetch manifest 132")
    return 0


if __name__ == "__main__":
    sys.exit(main())
