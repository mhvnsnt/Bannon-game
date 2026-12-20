#!/usr/bin/env python3
"""Arena shell Savi package gate (2026-12-20): 94/94 flat arena2k26 meshes
mapped to textured bf01 part GLBs, every part primitive baseColor-textured,
texmap entries on both stems, Savi zips <10MB, fleetcenter chunk reassembly
sha256 == source. Fail-loud, exit 1 on any defect."""
import json, struct, os, hashlib, zipfile, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "assets/models/2k26/arena")
OUT = os.path.join(ROOT, "top-rope/assets/bundles/arena-shell")
fails = []
def load(p):
    b = open(p, 'rb').read(); ln = struct.unpack('<I', b[12:16])[0]
    return b, json.loads(b[20:20+ln])
def sha(b): return hashlib.sha256(b).hexdigest()
_, arena = load(f"{D}/arena2k26.glb")
flat = [m['name'] for m in arena['meshes']
        if m['name'].startswith(('shell_', 'hdr_', 'curt_', 'wallL_', 'wallR_'))]
if len(flat) != 94: fails.append(f"flat groups {len(flat)} != 94")
pm = json.load(open(f"{D}/shell-part-map.json"))["map"]
if sorted(pm) != sorted(flat): fails.append("shell-part-map keys != 94 flat meshes")
tm = json.load(open(f"{D}/texmap.json"))
for stem in ("arena2k26", "arena2k26_lod"):
    for n in flat:
        e = tm["map"][stem].get(n)
        if not e or e.get("part") != pm[n]["part"] or e.get("partMesh") != pm[n]["partMesh"]:
            fails.append(f"texmap {stem} {n} missing/mismatch")
parts = {}
for e in pm.values():
    if e["part"] not in parts: parts[e["part"]] = load(f"{D}/{e['part']}")
for f, (b, g) in parts.items():
    for m in g['meshes']:
        for pr in m['primitives']:
            mat = g['materials'][pr['material']]
            if mat.get('pbrMetallicRoughness', {}).get('baseColorTexture') is None:
                fails.append(f"{f} {m['name']} prim untextured")
man = json.load(open(f"{OUT}/manifest.json"))
for name, info in man["batches"].items():
    p = f"{OUT}/{name}"; data = open(p, 'rb').read()
    if len(data) >= 10_000_000: fails.append(f"{name} >=10MB")
    if sha(data) != info["sha256"]: fails.append(f"{name} sha mismatch")
fleet = b""
for i in range(2, 6):
    with zipfile.ZipFile(f"{OUT}/arena_shell_{i:02d}.zip") as z:
        fleet += z.read(f"fleetcenter_new__bakedfile01.glb.part{i-1:02d}")
src = man["parts"]["fleetcenter_new__bakedfile01.glb"]
if sha(fleet) != src["sha256"] or len(fleet) != src["bytes"]:
    fails.append("fleetcenter reassembly sha/size mismatch")
with zipfile.ZipFile(f"{OUT}/arena_shell_01.zip") as z:
  names = z.namelist()
  for f in ("header__bakedfile01.glb", "curtain__bakedfile01.glb",
          "wall_l__bakedfile01.glb", "wall_r__bakedfile01.glb",
          "texmap.json", "shell-part-map.json"):
    if f not in names: fails.append(f"batch01 missing {f}")
    elif f.endswith(".glb") and sha(z.read(f)) != man["parts"][f]["sha256"]:
        fails.append(f"batch01 {f} sha mismatch")
print(json.dumps({"pass": not fails, "fails": fails, "flat_mapped": len(pm),
                  "parts": sorted(parts),
                  "batches": {k: v["bytes"] for k, v in man["batches"].items()}},
                 indent=1))
sys.exit(1 if fails else 0)
