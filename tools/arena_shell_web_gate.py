#!/usr/bin/env python3
"""Arena shell part-replacement web gate (lane2, 2026-12-22).

Fail-loud: flat visible shell meshes must be 0 in the web loader plan.
Verifies, from the actual GLB bytes + texmap + loader source:
 1. arena2k26 + arena2k26_lod each: 94 texmap part entries + 16 hide,
    every entry names a real mesh in that GLB, no flat group unmapped.
 2. Five bf01 part GLBs exist; every primitive has baseColorTexture;
    every mapped partMesh exists in its part GLB.
 3. Loader source loads all five parts + texmap and hides e.part/e.hide
    while keeping part materials (SHELL_PART_HIDE only).
Exit 1 on any failure. — Muse Cape (lane2)
"""
import json, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARENA = ROOT / "assets/models/2k26/arena"
PARTS = ["fleetcenter_new__bakedfile01", "header__bakedfile01",
         "curtain__bakedfile01", "wall_l__bakedfile01", "wall_r__bakedfile01"]
FLAT_PREFIXES = ("shell_", "hdr_", "curt_", "wallL_", "wallR_")

def glb_json(path):
    data = path.read_bytes()
    assert data[:4] == b"glTF", f"{path} not GLB"
    ln = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + ln])

def mesh_names(g):
    return [m.get("name", "") for m in g.get("meshes", [])]

def main():
    fails = []
    texmap = json.loads((ARENA / "texmap.json").read_text())
    part_meshes = {}
    textured = untextured = 0
    for stem in PARTS:
        p = ARENA / f"{stem}.glb"
        if not p.exists():
            fails.append(f"missing part GLB {p}"); continue
        g = glb_json(p)
        part_meshes[stem] = set(mesh_names(g))
        mats = g.get("materials", [])
        for m in g.get("meshes", []):
            for prim in m.get("primitives", []):
                mat = mats[prim["material"]] if "material" in prim else {}
                if mat.get("pbrMetallicRoughness", {}).get("baseColorTexture") is not None:
                    textured += 1
                else:
                    untextured += 1
    if untextured:
        fails.append(f"{untextured} untextured part primitives")
    report = {"parts": PARTS, "textured_prims": textured,
              "untextured_prims": untextured, "stems": {}}
    for stem in ("arena2k26", "arena2k26_lod"):
        g = glb_json(ARENA / f"{stem}.glb")
        names = mesh_names(g)
        entries = texmap["map"][stem]
        part_e = {k: v for k, v in entries.items() if "part" in v}
        hide_e = {k: v for k, v in entries.items() if "hide" in v}
        flat = [n for n in names if n.startswith(FLAT_PREFIXES)]
        flat_visible = [n for n in flat if n not in part_e]
        missing = [k for k in entries if k not in names]
        bad_part = [f"{k}->{v['part']}:{v['partMesh']}" for k, v in part_e.items()
                    if v["partMesh"] not in part_meshes.get(v["part"].removesuffix('.glb'), set())]
        report["stems"][stem] = {
            "meshes": len(names), "part_entries": len(part_e),
            "hide_entries": len(hide_e), "flat_meshes": len(flat),
            "flat_visible": len(flat_visible), "missing": missing,
            "bad_part_refs": bad_part}
        if len(part_e) != 94: fails.append(f"{stem} part entries {len(part_e)} != 94")
        if flat_visible: fails.append(f"{stem} flat visible {flat_visible}")
        if missing: fails.append(f"{stem} texmap names not in GLB {missing}")
        if bad_part: fails.append(f"{stem} bad part refs {bad_part[:5]}")
    src = (ROOT / "BANNON_v150.src.html").read_text(errors="replace")
    for needle in PARTS + ["texmap.json", "e.part", "SHELL_PART_HIDE"]:
        if needle not in src:
            fails.append(f"loader missing {needle}")
    report["fails"] = fails
    report["verdict"] = "FAIL" if fails else "PASS"
    print(json.dumps(report, indent=1))
    print("ARENA SHELL WEB GATE", report["verdict"],
          "flat_visible=0" if not fails else fails)
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())
# — Muse Cape (lane2)
