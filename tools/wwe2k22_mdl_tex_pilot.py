#!/usr/bin/env python3
"""WWE 2K22 .mdl/.tex conversion pilot tooling (Bannon lane B, 2026-12-21).

Held material only, zero downloads, fail-loud, no invented mapping/names,
no procedural substitutes.

What this does:
  scan      Walk held roots for WWE 2K22 .mdl/.tex/.mtls files and verify
            file magic (MDL! / TEX! / MTLs). MaterialX .mdl and USD .tex
            lookalikes are reported separately, never counted as WWE files.
  manifest  Build the exact fetch manifest for the pilot batch from the
            in-tree assets/data/wwe2k22/inventory.json (5,751 files) and
            materials.json (806 .mtls). Pilot = smallest folder holding
            both .mdl and .tex, plus the two file-given ring props.
  convert   Convert a pilot folder ONLY when its real .mdl/.tex files are
            held AND a CakeTools-class converter is supplied via
            --caketools. Otherwise exit 2 FAIL-LOUD. This script never
            guesses a decode and never fabricates geometry/textures.

Arena texmap: the 2K22 inventory/materials batch excluded Arena by lane
split (docs/WWE2K22_HFF_BATCH_2026-12-15.md), so it yields ZERO arena
texmap candidates. Arena shell dressing stays with the 2K26 bf01 part
route gated by tools/arena_shell_package_gate.py. Nothing is mapped by
name similarity.
"""
import argparse, collections, hashlib, json, os, subprocess, sys

MAGIC = {".mdl": b"MDL!", ".tex": b"TEX!", ".mtls": b"MTLs"}
PILOT_RING_PROPS = ["bf00/Props/6429_Legit_Ring", "bf00/Props/0003_Ringbell"]


def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def scan(roots):
    """Return (wwe_files, lookalikes). WWE = extension + magic both match."""
    wwe, lookalikes = [], []
    for root in roots:
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if d != ".git"]
            for name in filenames:
                ext = os.path.splitext(name)[1].lower()
                if ext not in MAGIC:
                    continue
                p = os.path.join(dirpath, name)
                try:
                    with open(p, "rb") as f:
                        head = f.read(4)
                except OSError as e:
                    lookalikes.append({"path": p, "error": str(e)})
                    continue
                rec = {"path": p, "bytes": os.path.getsize(p),
                       "magic": head.decode("latin1")}
                (wwe if head == MAGIC[ext] else lookalikes).append(rec)
    return wwe, lookalikes


def build_manifest(inventory, materials):
    folders = inventory["folders"]
    totals = collections.Counter()
    total_files = total_bytes = 0
    for v in folders.values():
        totals.update(v["ext"]); total_files += v["files"]; total_bytes += v["bytes"]
    # Pilot: smallest folder (bytes) holding both .mdl and .tex.
    both = sorted((v["bytes"], k) for k, v in folders.items()
                  if v["ext"].get("mdl") and v["ext"].get("tex"))
    pilot_folders = [both[0][1]] + PILOT_RING_PROPS
    entries = materials["entries"]
    pilot = []
    for folder in pilot_folders:
        info = folders[folder]
        mtls = [{"path": e["path"], "source_blob_sha": e["source_blob_sha"],
                 "source_bytes": e["source_bytes"], "sha256": e["sha256"],
                 "texture_refs_file_given": sorted(
                     {s for s in e["strings"]
                      if s.endswith(("_color", "_nrm")) and len(s) > 5})}
                for e in entries if e["path"].startswith(folder + "/")]
        pilot.append({
            "folder": folder, "files": info["files"], "bytes": info["bytes"],
            "ext": info["ext"], "mtls_in_materials_json": mtls,
            "fetch": {
                "source_repo": "mhvnsnt/Bannon (archive, read-only, issue #718)",
                "source_prefix": "alt-sources/wwe2k22/" + folder + "/",
                "needed_ext": [e for e in ("mdl", "tex", "mtls", "mskinfo")
                               if info["ext"].get(e)],
                "note": "Exact per-file names come from the archive tree at "
                        "fetch time; inventory.json records counts/bytes per "
                        "folder, materials.json records exact .mtls paths. "
                        "No file name is invented here."}})
    arena = [k for k in folders if "/Arena" in k or k.startswith("Arena")]
    return {
        "generated": "2026-12-21 Bannon lane B 2K22 mdl/tex pilot",
        "base": "mhvnsnt/Bannon-game main c5c86405486b7e28a8967bdafd5dd8fe1217ddd2",
        "inventory": {"folders": len(folders), "files": total_files,
                      "bytes": total_bytes, "ext_totals": dict(sorted(totals.items()))},
        "materials": {"count": materials["count"], "by_tree": materials["by_tree"]},
        "pilot_folders": pilot,
        "arena_texmap_candidates_from_2k22": arena,
        "arena_note": "Arena was excluded from the 2026-12-15 2K22 batch by "
                      "lane split; zero arena texmap candidates. Do not map "
                      "2K22 prop/belt textures onto arena2k26 shell meshes.",
        "converter_route": {
            "tool_class": "CakeTools-class (community WWE 2K20/2K22 tool: "
                          "bakedfile .cak extraction, MDL import/export, "
                          "MTLsEditor); repo doc route name: CakeView-class",
            "held_copy_found": False,
            "steps_when_files_held": [
                "1. Fetch pilot folders exact (manifest above) from archive "
                "alt-sources/wwe2k22/, verify MDL!/TEX!/MTLs magic + sha256.",
                "2. CakeTools export .mdl -> OBJ/FBX with skeleton/weights; "
                ".tex -> DDS/PNG per material texture_refs_file_given.",
                "3. Blender headless OBJ/FBX -> GLB, materials bound only by "
                "file-given texture refs; no renamed/invented mapping.",
                "4. Gate: wwe2k22_mdl_tex_gate.py + visual proof before any "
                "in-game wiring. Rainbow crowd, punch/chokeslam/collar, HUD "
                "labels untouched."]},
    }


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("scan"); s.add_argument("roots", nargs="+")
    m = sub.add_parser("manifest")
    m.add_argument("--inventory", required=True)
    m.add_argument("--materials", required=True)
    m.add_argument("--out", required=True)
    c = sub.add_parser("convert")
    c.add_argument("--folder", required=True, help="held pilot folder on disk")
    c.add_argument("--caketools", default=None, help="path to CakeTools-class converter")
    c.add_argument("--out", required=True)
    a = ap.parse_args()

    if a.cmd == "scan":
        wwe, look = scan(a.roots)
        print(json.dumps({"wwe_mdl_tex_mtls_held": wwe,
                          "count": len(wwe),
                          "lookalikes_not_wwe": look}, indent=1))
        if not wwe:
            print("FAIL-LOUD: zero WWE 2K22 .mdl/.tex/.mtls held under "
                  f"{a.roots}; no conversion possible, none faked.",
                  file=sys.stderr)
            return 2
        return 0

    if a.cmd == "manifest":
        inv = json.load(open(a.inventory)); mat = json.load(open(a.materials))
        man = build_manifest(inv, mat)
        with open(a.out, "w") as f:
            json.dump(man, f, indent=1)
        print(json.dumps({"out": a.out, "inventory_files": man["inventory"]["files"],
                          "mdl": man["inventory"]["ext_totals"].get("mdl"),
                          "tex": man["inventory"]["ext_totals"].get("tex"),
                          "pilot": [p["folder"] for p in man["pilot_folders"]],
                          "arena_candidates": man["arena_texmap_candidates_from_2k22"]},
                         indent=1))
        return 0

    if a.cmd == "convert":
        wwe, _ = scan([a.folder])
        mdl = [r for r in wwe if r["path"].lower().endswith(".mdl")]
        tex = [r for r in wwe if r["path"].lower().endswith(".tex")]
        if not mdl:
            print(f"FAIL-LOUD: no held .mdl (MDL! magic) in {a.folder}; "
                  "fetch the pilot folder per fetch_manifest_pilot.json first. "
                  "No procedural substitute generated.", file=sys.stderr)
            return 2
        if not a.caketools or not os.path.exists(a.caketools):
            print(f"FAIL-LOUD: {len(mdl)} .mdl / {len(tex)} .tex held but no "
                  "CakeTools-class converter supplied (--caketools). "
                  "Refusing guessed decode.", file=sys.stderr)
            return 2
        # CakeTools is a Windows GUI and io_wwe_mdl is a Blender addon;
        # neither has a verified CLI of the form [exe, src, dst]. Refuse
        # to guess an interface: a verified converter copy must come with
        # its documented invocation before this branch may run.
        print("FAIL-LOUD: converter path supplied but no verified CLI "
              "invocation is known for CakeTools (GUI) / io_wwe_mdl "
              "(Blender addon). Supply the documented invocation; "
              "refusing guessed decode.", file=sys.stderr)
        return 2
        os.makedirs(a.out, exist_ok=True)
        record = []
        for r in mdl + tex:
            dst = os.path.join(a.out, os.path.basename(r["path"]) + ".converted")
            proc = subprocess.run([a.caketools, r["path"], dst],
                                  capture_output=True, text=True, timeout=600)
            record.append({"src": r["path"], "src_sha256": sha256_file(r["path"]),
                           "dst": dst, "rc": proc.returncode,
                           "stderr_tail": proc.stderr[-500:]})
            if proc.returncode != 0 or not os.path.exists(dst):
                print(json.dumps({"converted": record}, indent=1))
                print("FAIL-LOUD: converter failed; partial output kept for "
                      "inspection, nothing wired in-game.", file=sys.stderr)
                return 1
        print(json.dumps({"converted": record}, indent=1))
        return 0


if __name__ == "__main__":
    sys.exit(main())
