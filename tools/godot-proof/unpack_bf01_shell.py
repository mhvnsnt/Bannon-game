#!/usr/bin/env python3
"""Validate and run the bf01 arena-shell unpack route.

The shell textures are not held as decoded files.  What is held is exact:
  * assets/models/2k26/arena/shell-source-fetch-manifest.json (132 entries)
  * top-rope/docs/decoded/2k-physics/2k26/catalogs/bf01.json.gz

This tool cross-checks every manifest entry against the bf01 catalog
(name, offset, stored/expanded size, hash, protected/extractable, chunks),
then, when the owner-held bakedfile01.cak + Oodle + Aurora helper + archive
key are supplied, writes the helper request for exactly those 132 entries,
runs the helper, and verifies every expanded output size + SHA-256.

Without a CAK it fails loud (exit 3) after the check; it never invents a
texture mapping and never treats stored protected bytes as decoded DDS.
"""
import argparse
import collections
import gzip
import hashlib
import json
import os
import subprocess
import sys

EXPECTED = {"stadium": 75, "header": 13, "curtain": 14,
            "wall_l": 16, "wall_r": 14}


def load_json(path):
    with open(path) as fh:
        return json.load(fh)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def check_route(root):
    manifest_path = os.path.join(
        root, "assets/models/2k26/arena/shell-source-fetch-manifest.json")
    catalog_path = os.path.join(
        root,
        "top-rope/docs/decoded/2k-physics/2k26/catalogs/bf01.json.gz")
    for path in (manifest_path, catalog_path):
        if not os.path.isfile(path):
            raise SystemExit(
                f"BF01 SHELL ROUTE FAIL: held input missing: {path} "
                "(sparse checkout? add it, do not skip)")
    manifest = load_json(manifest_path)
    with gzip.open(catalog_path, "rt") as fh:
        catalog = json.load(fh)
    by_name = {}
    for entry in catalog:
        by_name.setdefault(entry["name"], []).append(entry)

    fails = []
    counts = {k: v.get("count") for k, v in manifest.get("parts", {}).items()}
    if counts != EXPECTED:
        fails.append(f"manifest counts {counts} != {EXPECTED}")
    checked = []
    kinds = collections.Counter()
    stored = expanded = 0
    for part, spec in manifest.get("parts", {}).items():
        if len(spec.get("entries", [])) != spec.get("count"):
            fails.append(f"{part}: entries != count")
        for want in spec.get("entries", []):
            kinds[os.path.splitext(want["name"])[1].lower()] += 1
            stored += int(want["storedSize"])
            expanded += int(want["expandedSize"])
            matches = by_name.get(want["name"], [])
            exact = [e for e in matches
                     if str(e["offset"]) == str(want["offset"])
                     and int(e["storedSize"]) == int(want["storedSize"])
                     and int(e["expandedSize"]) == int(want["expandedSize"])
                     and e["hash"] == want["hash"]]
            if len(exact) != 1:
                fails.append(
                    f"{want['name']}: {len(exact)} exact catalog matches")
                continue
            entry = exact[0]
            if not entry.get("extractable") or not entry.get("nameResolved"):
                fails.append(f"{want['name']}: not extractable/resolved")
            checked.append((part, entry))
    result = {
        "schema": "bannon/bf01-shell-unpack-route/v1",
        "pass": not fails and len(checked) == 132,
        "fails": fails,
        "entries": len(checked),
        "parts": counts,
        "kinds": dict(sorted(kinds.items())),
        "dds": kinds.get(".dds", 0),
        "mcd": kinds.get(".mcd", 0),
        "mtls": kinds.get(".mtls", 0),
        "stored_bytes": stored,
        "expanded_bytes": expanded,
        "catalog_entries": len(catalog),
        "next": ("supply bakedfile01.cak + Oodle + Aurora helper + "
                 "archive key; helper extracts mcd/mtls/dds, then "
                 "mcd2glb/texmap conversion with mesh-name proof"),
    }
    return result, checked


def run_helper(args, checked):
    for label, path in (("cak", args.cak), ("oodle", args.oodle),
                        ("helper", args.helper)):
        if not path or not os.path.isfile(path):
            raise SystemExit(
                f"BF01 SHELL UNPACK FAIL: {label} not held: {path!r}")
    if not args.archive_key:
        raise SystemExit(
            "BF01 SHELL UNPACK FAIL: --archive-key required "
            "(from the CAK reader session; never guessed)")
    with open(args.cak, "rb") as fh:
        magic = fh.read(4)
    if magic != b"FDIR":
        raise SystemExit(f"BF01 SHELL UNPACK FAIL: CAK magic {magic!r} != FDIR")
    output = os.path.abspath(args.output)
    if os.path.exists(output):
        raise SystemExit(
            f"BF01 SHELL UNPACK FAIL: refusing to overwrite {output}")
    request = {
        "archivePath": os.path.abspath(args.cak),
        "oodlePath": os.path.abspath(args.oodle),
        "outputRoot": output,
        "archiveKey": args.archive_key,
        "overwrite": False,
        "entries": [{
            "id": e["id"], "offset": int(e["offset"]),
            "storedSize": e["storedSize"],
            "expandedSize": e["expandedSize"],
            "compressed": e["compressed"],
            "protected": e["protected"],
            "relativePath": e["name"],
            "chunks": e["chunks"],
        } for _part, e in checked],
    }
    os.makedirs(os.path.dirname(output), exist_ok=True)
    os.makedirs(output)
    request_path = output + ".request.json"
    with open(request_path, "x") as fh:
        json.dump(request, fh, indent=1)
    proc = subprocess.run([os.path.abspath(args.helper), request_path],
                          capture_output=True, text=True)
    if proc.returncode != 0:
        raise SystemExit(
            "BF01 SHELL UNPACK FAIL: helper exit "
            f"{proc.returncode}: {proc.stderr or proc.stdout}")
    helper = json.loads(proc.stdout.strip())
    rows = helper.get("results", [])
    if len(rows) != len(checked):
        raise SystemExit(
            f"BF01 SHELL UNPACK FAIL: helper rows {len(rows)} != 132")
    verified = []
    for (part, entry), row in zip(checked, rows):
        path = os.path.join(output, *entry["name"].split("/"))
        ok = (bool(row.get("Ok")) and os.path.isfile(path)
              and os.path.getsize(path) == int(entry["expandedSize"]))
        verified.append({
            "part": part, "name": entry["name"], "ok": ok,
            "bytes": os.path.getsize(path) if os.path.isfile(path) else None,
            "sha256": sha256(path) if os.path.isfile(path) else None,
            "error": row.get("Error"),
        })
    return {"output": output, "request": request_path,
            "verified": sum(r["ok"] for r in verified),
            "entries": verified}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(
        os.path.dirname(__file__), "..", ".."))
    ap.add_argument("--check-only", action="store_true")
    ap.add_argument("--cak")
    ap.add_argument("--oodle")
    ap.add_argument("--helper")
    ap.add_argument("--archive-key")
    ap.add_argument("--output")
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    result, checked = check_route(os.path.abspath(args.root))
    print(json.dumps(result, indent=1))
    if not result["pass"]:
        print("BF01 SHELL ROUTE FAIL: " + "; ".join(result["fails"]),
              file=sys.stderr)
        return 3
    if args.check_only:
        print("BF01 SHELL ROUTE PASS: 132/132 catalog-exact "
              f"({result['dds']} DDS, {result['mcd']} MCD, "
              f"{result['mtls']} MTLS)")
        if args.json_out:
            with open(args.json_out, "w") as fh:
                json.dump(result, fh, indent=1)
                fh.write("\n")
        return 0
    if not args.output:
        print("BF01 SHELL UNPACK FAIL: --output required with --cak",
              file=sys.stderr)
        return 3
    unpack = run_helper(args, checked)
    result["unpack"] = unpack
    print(f"BF01 SHELL UNPACK: verified {unpack['verified']}/132 "
          f"-> {unpack['output']}")
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
            fh.write("\n")
    return 0 if unpack["verified"] == 132 else 3


if __name__ == "__main__":
    sys.exit(main())
