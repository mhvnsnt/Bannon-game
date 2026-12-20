#!/usr/bin/env python3
"""Mesh integrity + volume gate for Bannon entrance/crowd models.

Owner Dec 20 09:21: mesh holes/tears, arm crush / squashed noodles
not clean. This gate checks the actual GLB meshes that enter the
Godot scene (fighters, referee, textured audience variants):
  - no NaN/inf positions, indices in range
  - degenerate triangle fraction below threshold (holes/tears proxy)
  - signed volume magnitude sane vs bounding box (crush/squash proxy:
    a crushed mesh collapses volume toward 0)
  - skin weights: every vertex weighted, weight sum ~1 (unweighted
    verts tear away from the rig)
Clean baseline = the held source GLBs as converted by
transcode_glb_webp.py (mesh/skin untouched). Thresholds calibrated
Dec 20 on those baselines; gate must be empty.

Usage: mesh_integrity_gate.py <assets_dir> [--json out.json]
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, os, struct, sys

MODELS = ["bannon_2k26rig.glb", "viper_2k26rig.glb",
          "referee_00_2019.glb",
          "M_00_textured.glb", "M_01_textured.glb", "M_02_textured.glb",
          "M_03_textured.glb", "M_04_textured.glb", "M_05_textured.glb",
          "M_06_textured.glb", "F_00_textured.glb", "F_01_textured.glb",
          "F_02_textured.glb", "F_03_textured.glb",
          "M_00_h2_textured.glb", "M_02_h1_textured.glb",
          "F_00_h1_textured.glb", "F_02_h1_textured.glb"]
COMP = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2),
        5125: ("I", 4), 5126: ("f", 4)}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read_glb(path):
    d = open(path, "rb").read()
    if d[:4] != b"glTF":
        raise ValueError("not glb")
    ln = struct.unpack("<I", d[12:16])[0]
    gltf = json.loads(d[20:20 + ln])
    off = 20 + ln
    blen = struct.unpack("<I", d[off:off + 4])[0]
    return gltf, d[off + 8:off + 8 + blen]


def accessor(gltf, buf, idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    fmt, size = COMP[acc["componentType"]]
    n = NCOMP[acc["type"]]
    stride = bv.get("byteStride", size * n)
    base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    out = []
    for i in range(acc["count"]):
        vals = struct.unpack_from("<" + fmt * n, buf, base + i * stride)
        if acc.get("normalized"):
            mx = float(2 ** (size * 8 - 1) - 1) if fmt in "bh" else float(2 ** (size * 8) - 1)
            vals = tuple(max(v / mx, -1.0) if fmt in "bh" else v / mx
                         for v in vals)
        out.append(vals if n > 1 else vals[0])
    return out


def check_model(path):
    gltf, buf = read_glb(path)
    m = {"file": os.path.basename(path), "meshes": 0, "tris": 0,
         "degenerate": 0, "nan": 0, "bad_index": 0,
         "unweighted": 0, "weight_sum_bad": 0, "verts": 0}
    vol_total = 0.0
    lo = [9e9] * 3
    hi = [-9e9] * 3
    for mesh in gltf.get("meshes", []):
        for prim in mesh["primitives"]:
            if prim.get("mode", 4) != 4:
                continue
            m["meshes"] += 1
            pos = accessor(gltf, buf, prim["attributes"]["POSITION"])
            m["verts"] += len(pos)
            for p in pos:
                if any(math.isnan(c) or math.isinf(c) for c in p):
                    m["nan"] += 1
                for a in range(3):
                    lo[a] = min(lo[a], p[a])
                    hi[a] = max(hi[a], p[a])
            if "WEIGHTS_0" in prim["attributes"]:
                wts = accessor(gltf, buf, prim["attributes"]["WEIGHTS_0"])
                for w in wts:
                    s = sum(w)
                    if s < 0.01:
                        m["unweighted"] += 1
                    elif abs(s - 1.0) > 0.05:
                        m["weight_sum_bad"] += 1
            if "indices" in prim:
                idx = accessor(gltf, buf, prim["indices"])
            else:
                idx = list(range(len(pos)))
            for t in range(0, len(idx) - 2, 3):
                a, b, c = idx[t], idx[t + 1], idx[t + 2]
                if max(a, b, c) >= len(pos):
                    m["bad_index"] += 1
                    continue
                m["tris"] += 1
                pa, pb, pc = pos[a], pos[b], pos[c]
                ux, uy, uz = (pb[i] - pa[i] for i in range(3))
                vx, vy, vz = (pc[i] - pa[i] for i in range(3))
                cx, cy, cz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
                area2 = math.sqrt(cx * cx + cy * cy + cz * cz)
                if area2 < 1e-10:
                    m["degenerate"] += 1
                vol_total += (pa[0] * (pb[1] * pc[2] - pc[1] * pb[2])
                              - pa[1] * (pb[0] * pc[2] - pc[0] * pb[2])
                              + pa[2] * (pb[0] * pc[1] - pc[0] * pb[1])) / 6.0
    bbox_vol = 1.0
    for a in range(3):
        bbox_vol *= max(0.0, hi[a] - lo[a])
    m["bbox"] = [round(hi[a] - lo[a], 3) for a in range(3)]
    m["signed_volume"] = round(vol_total, 5)
    m["volume_ratio"] = round(abs(vol_total) / bbox_vol, 5) if bbox_vol else 0.0
    m["degenerate_frac"] = round(m["degenerate"] / max(1, m["tris"]), 6)
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("assets_dir")
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    results, fails = [], []
    for name in MODELS:
        path = os.path.join(args.assets_dir, name)
        if not os.path.exists(path):
            fails.append(f"{name}: missing")
            continue
        m = check_model(path)
        results.append(m)
        if m["nan"]:
            fails.append(f"{name}: {m['nan']} NaN/inf verts")
        if m["bad_index"]:
            fails.append(f"{name}: {m['bad_index']} bad indices")
        if m["degenerate_frac"] > 0.01:
            fails.append(f"{name}: degenerate frac {m['degenerate_frac']} > 0.01")
        if m["unweighted"]:
            fails.append(f"{name}: {m['unweighted']} unweighted verts (tear risk)")
        if m["weight_sum_bad"] > max(10, m["verts"] * 0.01):
            fails.append(f"{name}: {m['weight_sum_bad']} weight-sum bad verts")
        if m["volume_ratio"] < 0.01:
            fails.append(f"{name}: volume ratio {m['volume_ratio']} < 0.01 (crush/squash)")
        print(f"{name}: meshes={m['meshes']} tris={m['tris']} "
              f"degen={m['degenerate']} ({m['degenerate_frac']}) "
              f"vol={m['signed_volume']} ratio={m['volume_ratio']} "
              f"bbox={m['bbox']} unweighted={m['unweighted']}")
    for f in fails:
        print("  FAIL", f)
    print("MESH INTEGRITY GATE:", "PASS" if not fails else "FAIL")
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump({"pass": not fails, "fails": fails,
                       "models": results}, fh, indent=1)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
