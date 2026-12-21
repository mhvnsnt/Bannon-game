#!/usr/bin/env python3
"""Gang Beasts held-material census — ready to run, zero downloads.

Bannon lane 1/4 PILOTS, Dec 21 2026. Held state at c5c8640: 0 Gang Beasts
paths in Bannon-game; raw Unity v1.27 (204 files / 1.313 GB) held in
alt-sources per docs/evidence/inventory-dec21/steam/manifest.json,
unextracted. This tool is the extraction step, run against that held copy
(or any readable owned install) when it is mounted:

  python3 tools/pilots/gang_beasts_census.py <dir> \
      --out assets/data/gang-beasts/census.json [--unitypy]

Default mode is stdlib-only inventory: file walk, sizes, sha256 of Unity
data files. --unitypy additionally censuses Unity objects (object types,
MonoScript assemblies/classes with entries-vs-unique kept separate, physics
component counts, and per-object serialized fields for physics components
where the typetree is readable). It never installs or downloads anything;
if UnityPy is absent it says so and still writes the inventory census.

Rules encoded: unknown stays unknown (objects=null in inventory mode, never
0-by-guess); every physics value carries file + path_id + FILE-PROVEN;
ESTIMATE labels in BANNON_MENDO_* are untouched by this tool — relabelling
is a separate, per-value, file-cited edit. Jelly deformation is never a
Bannon model input; this census is parameter reference only.
Output shape: assets/data/gang-beasts/census_schema.json.
"""
import argparse, collections, datetime, hashlib, json, os, re, sys

UNITY_DATA = re.compile(
    r"(^resources\.assets$|^sharedassets\d+\.assets$|^level\d+$|"
    r"^globalgamemanagers(\.assets)?$|\.assets$|\.bundle$|\.unity3d$)")
PHYSICS_TYPES = ("Rigidbody", "BoxCollider", "SphereCollider", "CapsuleCollider",
                 "MeshCollider", "CharacterJoint", "ConfigurableJoint",
                 "HingeJoint", "FixedJoint", "SpringJoint", "Animator",
                 "SkinnedMeshRenderer")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def inventory(root):
    files, total, unity = 0, 0, []
    for dirpath, _dirs, names in os.walk(root):
        for name in names:
            p = os.path.join(dirpath, name)
            try:
                size = os.path.getsize(p)
            except OSError:
                continue
            files += 1
            total += size
            if UNITY_DATA.search(name):
                unity.append({"file": os.path.relpath(p, root),
                              "bytes": size, "sha256": sha256(p)})
    unity.sort(key=lambda u: u["file"])
    return files, total, unity


def unitypy_census(root, unity_files):
    import UnityPy  # already-installed only; caller handles ImportError
    types, physics = collections.Counter(), collections.Counter()
    by_assembly, csharp = collections.Counter(), []
    values, objects = [], 0
    for entry in unity_files:
        path = os.path.join(root, entry["file"])
        try:
            env = UnityPy.load(path)
        except Exception as e:  # unreadable file: named, not hidden
            values.append({"file": entry["file"], "path_id": -1,
                           "type": "UNREADABLE", "fields": {"error": str(e)},
                           "provenance": "FILE-PROVEN"})
            continue
        for obj in env.objects:
            objects += 1
            tname = obj.type.name
            types[tname] += 1
            if tname in PHYSICS_TYPES:
                physics[tname] += 1
                try:
                    tree = obj.read_typetree()
                    fields = {k: v for k, v in tree.items()
                              if isinstance(v, (int, float, bool, str))}
                except Exception:
                    fields = {}
                if fields:
                    values.append({"file": entry["file"],
                                   "path_id": int(obj.path_id),
                                   "type": tname, "fields": fields,
                                   "provenance": "FILE-PROVEN"})
            elif tname == "MonoScript":
                try:
                    data = obj.read()
                    asm = getattr(data, "m_AssemblyName", "") or "UNKNOWN"
                    cls = getattr(data, "m_ClassName", "") or "UNKNOWN"
                except Exception:
                    asm, cls = "UNKNOWN", "UNKNOWN"
                by_assembly[asm] += 1
                if asm == "Assembly-CSharp":
                    csharp.append(cls)
    return {"objects": objects, "object_types": dict(sorted(types.items())),
            "physics_components": dict(sorted(physics.items())),
            "physics_values": values,
            "monoscripts": {
                "total": sum(by_assembly.values()),
                "by_assembly": dict(sorted(by_assembly.items())),
                "assembly_csharp_entries": len(csharp),
                "assembly_csharp_unique_classes": len(set(csharp)),
                "note": "entries vs unique kept separate (WE census audit "
                        "lesson Dec 21: 238 entries = 146 unique)"}}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source_dir", help="held Gang Beasts copy (local path)")
    ap.add_argument("--out", required=True, help="census JSON to write")
    ap.add_argument("--unitypy", action="store_true",
                    help="also census Unity objects if UnityPy is installed")
    args = ap.parse_args(argv)
    if not os.path.isdir(args.source_dir):
        print(f"FAIL: not a directory: {args.source_dir}", file=sys.stderr)
        return 2
    files, total, unity = inventory(args.source_dir)
    census = {"source_dir": args.source_dir,
              "date": datetime.date.today().isoformat(),
              "mode": "inventory", "files": files, "file_bytes": total,
              "unity_data_files": unity, "objects": None,
              "object_types": {}, "physics_components": {},
              "provenance": "stdlib inventory of held copy; objects UNKNOWN "
                            "until --unitypy run (never 0-by-guess)"}
    if args.unitypy:
        try:
            census.update(unitypy_census(args.source_dir, unity))
            census["mode"] = "inventory+unitypy"
            census["provenance"] = ("UnityPy object census of held copy; "
                                    "physics values FILE-PROVEN per object")
        except ImportError:
            print("NOTE: UnityPy not installed; inventory census only. "
                  "Nothing was downloaded.", file=sys.stderr)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w") as f:
        json.dump(census, f, indent=1, sort_keys=True)
    print(f"census: {files} files, {total} bytes, "
          f"{len(unity)} Unity data files, mode={census['mode']}, "
          f"objects={census['objects']} -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
