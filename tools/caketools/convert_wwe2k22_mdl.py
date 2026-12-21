#!/usr/bin/env python3
"""Convert WWE 2K22 MDL! files to GLB with the CakeTools MDL Blender addon.

Run inside Blender (headless works):
  blender -b --factory-startup -noaudio --python tools/caketools/convert_wwe2k22_mdl.py -- \
      --addon-zip tools/caketools/vendor/io_wwe_mdl_v1.19.5.zip \
      --in-dir <dir with .mdl> --out-dir <dir for .glb>

Proven 2026-12-21 on the 45-file pilot: all 5 MDL! converted
(Belt_122 Default/Cutscene/Ladder, 6429_Legit_Ring, 0003_Ringbell).
Two addon quirks handled here, neither changes geometry:
 1. io_scene_mdl2022 v1.19.5 never registers Object.mdl_properties;
    a PropertyGroup with the six file-given fields is registered.
 2. Import ends with bpy.ops.view3d.view_all(), which has no region
    headless; that exact error is ignored only if meshes exist.
Also: the addon writes ~/.config/blender/<ver>/config\\mdl_skel.cache.ini
(Windows backslash); the config dir must exist first on Linux.
TEX! -> DDS is CakeTools.exe GUI ("Convert TEX! to DDS"); not faked here.
"""
import bpy, sys, os, json, hashlib, zipfile, tempfile, argparse

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--addon-zip", required=True)
ap.add_argument("--in-dir", required=True)
ap.add_argument("--out-dir", required=True)
a = ap.parse_args(argv)

os.makedirs(os.path.expanduser("~/.config/blender/4.0/config"), exist_ok=True)
tmp = tempfile.mkdtemp(prefix="mdl_addon_")
zipfile.ZipFile(a.addon_zip).extractall(tmp)
sys.path.insert(0, tmp)
import io_scene_mdl2022
io_scene_mdl2022.register()

class _MDLProps(bpy.types.PropertyGroup):
    all_scenes: bpy.props.BoolProperty()
    entrance_only: bpy.props.BoolProperty()
    ring_only: bpy.props.BoolProperty()
    appearance_flag: bpy.props.IntProperty()
    sub_flag: bpy.props.IntProperty()
    other_value: bpy.props.IntProperty()
bpy.utils.register_class(_MDLProps)
bpy.types.Object.mdl_properties = bpy.props.PointerProperty(type=_MDLProps)

os.makedirs(a.out_dir, exist_ok=True)
results = []
for name in sorted(os.listdir(a.in_dir)):
    if not name.lower().endswith(".mdl"):
        continue
    src = os.path.join(a.in_dir, name)
    if open(src, "rb").read(4) != b"MDL!":
        results.append({"file": name, "ok": False, "error": "not MDL! magic"})
        continue
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    try:
        try:
            bpy.ops.import_test.some_data(filepath=src)
        except RuntimeError as e:
            if "view3d.view_all" not in str(e):
                raise
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        if not meshes:
            raise RuntimeError("import produced no meshes")
        out = os.path.join(a.out_dir, name[:-4] + ".glb")
        bpy.ops.export_scene.gltf(filepath=out, export_format="GLB")
        results.append({
            "file": name, "ok": True, "meshes": len(meshes),
            "verts": sum(len(o.data.vertices) for o in meshes),
            "polys": sum(len(o.data.polygons) for o in meshes),
            "glb": os.path.basename(out), "glb_bytes": os.path.getsize(out),
            "glb_sha256": hashlib.sha256(open(out, "rb").read()).hexdigest(),
            "names": [o.name for o in bpy.data.objects]})
    except Exception as e:
        results.append({"file": name, "ok": False, "error": str(e)[:500]})
    print(results[-1])
json.dump(results, open(os.path.join(a.out_dir, "convert_results.json"), "w"), indent=2)
sys.exit(0 if results and all(r["ok"] for r in results) else 1)
