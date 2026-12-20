#!/usr/bin/env python3
"""Generate record_index_*.json/csv + MANIFEST for anim26 bundles 01-21.

Clips are already decoded and file-present in the repo zips; they were
never counted by tools/move_bank_bound.py because bundles 01-21 shipped
without record indexes (22-55 have them). Mapping is file-given only:
  * hash entries anim26/<HASH>.json: internal move field
    animit_<motion>_<hash> (hash must equal filename stem), cross-checked
    against animit-clip-map.json and move-bank-index known hashes;
    any disagreement excludes the clip (named in summary).
  * animit_<motion>__NNN.json entries: filename + move field must agree.
  * 2k26_<library>.json entries: library id -> motion via
    move-bank-index library_ids (unique, verified).
Sentinel motion 65535 never bound. Role/phase unknown (no file proof),
matching anim26_22 convention. Zip bytes untouched.
"""
import csv
import hashlib
import io
import json
import os
import re
import zipfile
from collections import defaultdict

import argparse
ap = argparse.ArgumentParser()
ap.add_argument("--root", default=os.path.join(
    os.path.dirname(os.path.abspath(__file__)), ".."))
ap.add_argument("--out", default=None,
                help="output dir (default: <root>/top-rope/assets/bundles/anim26)")
args = ap.parse_args()
ROOT = os.path.abspath(args.root)
OUT = args.out or os.path.join(ROOT, "top-rope/assets/bundles/anim26")
os.makedirs(OUT, exist_ok=True)
MOVES = os.path.join(ROOT, "assets/moves/2k26")
bank = json.load(open(os.path.join(MOVES, "move-bank-index.json")))
clip_map = json.load(open(os.path.join(MOVES, "animit-clip-map.json")))

clipmap_motion = {}
for row in clip_map["rows"]:
    if row.get("motion_id") is not None:
        clipmap_motion[row["clip_id"].upper()] = int(row["motion_id"])
bank_hash_motion = {}
for motion_id, row in bank["motions"].items():
    for h in row[3]:
        bank_hash_motion[h.upper()] = int(motion_id)
lib2motion = {}
for motion_id, row in bank["motions"].items():
    for lib in row[2]:
        assert lib not in lib2motion, f"ambiguous library {lib}"
        lib2motion[lib] = int(motion_id)

records_by_motion = defaultdict(list)
for i, row in enumerate(bank["records"]):
    if row[3] is not None:
        records_by_motion[int(row[3])].append((i, row))

SKIP = {"clips-manifest.json", "moveid-map.json", "ACTION_TABLE.json"}
BUNDLES = [f"anim26_{n:02d}" for n in range(1, 20)] + [
    "anim26_20_roles", "anim26_21_base"]

summary = []
union_records, union_motions = set(), set()
for bundle in BUNDLES:
    zpath = os.path.join(ROOT, "top-rope/assets/bundles/anim26", bundle + ".zip")
    data = open(zpath, "rb").read()
    sha = hashlib.sha256(data).hexdigest()
    zf = zipfile.ZipFile(io.BytesIO(data))
    bad = zf.testzip()
    names = zf.namelist()
    rows = []
    stats = defaultdict(int)
    disagreements = []
    for name in sorted(names):
        base = os.path.basename(name)
        if not base.endswith(".json") or base in SKIP:
            stats["non_clip_entries"] += 1
            continue
        stats["clip_entries"] += 1
        try:
            clip = json.loads(zf.read(name))
        except Exception:
            stats["parse_errors"] += 1
            continue
        move = str(clip.get("move", ""))
        stem = base[:-5]
        candidates = {}
        clip_id = stem
        m = re.fullmatch(r"([0-9A-Fa-f]{16})", stem)
        if m:
            clip_id = stem.upper()
            mm = re.fullmatch(r"animit_(\d+)_([0-9a-fA-F]{16})", move)
            if mm and mm.group(2).upper() == clip_id:
                candidates["move_field"] = int(mm.group(1))
            elif mm:
                stats["move_field_hash_mismatch"] += 1
            if clip_id in clipmap_motion:
                candidates["clip_map"] = clipmap_motion[clip_id]
            if clip_id in bank_hash_motion:
                candidates["bank_known_hash"] = bank_hash_motion[clip_id]
        elif re.fullmatch(r"animit_(\d+)(__.*)?", stem):
            candidates["filename"] = int(re.match(r"animit_(\d+)", stem).group(1))
            mm = re.fullmatch(r"animit_(\d+)", move)
            if mm:
                candidates["move_field"] = int(mm.group(1))
        elif stem.startswith("2k26_"):
            if move in lib2motion:
                candidates["library_id"] = lib2motion[move]
            elif stem in lib2motion:
                candidates["library_id"] = lib2motion[stem]
        else:
            stats["unrecognised_entry"] += 1
            continue
        if not candidates:
            stats["unmapped_clips"] += 1
            continue
        if len(set(candidates.values())) > 1:
            stats["disagreement_excluded"] += 1
            disagreements.append({"clip": name, "candidates": candidates})
            continue
        motion = next(iter(candidates.values()))
        if motion == 65535:
            stats["sentinel_excluded"] += 1
            continue
        recs = records_by_motion.get(motion, [])
        if not recs:
            stats["motion_no_cam_record"] += 1
            continue
        stats["mapped_clips"] += 1
        status = bank["motions"].get(str(motion), ["unknown"])[0]
        for idx, rec in recs:
            rows.append({
                "record_index": idx,
                "motion_id": motion,
                "move_name": rec[2] or f"motion {motion}",
                "clip_id": clip_id,
                "clip_file": name,
                "role": "unknown",
                "phase": "unknown",
                "status": status,
                "bundle": bundle,
            })
            union_records.add(idx)
            union_motions.add(str(motion))
    rows.sort(key=lambda r: (r["record_index"], r["clip_id"]))
    with open(os.path.join(OUT, f"record_index_{bundle}.json"), "w") as fh:
        json.dump(rows, fh, indent=1)
        fh.write("\n")
    with open(os.path.join(OUT, f"record_index_{bundle}.csv"), "w",
              newline="") as fh:
        w = csv.writer(fh)
        cols = ["record_index", "motion_id", "move_name", "clip_id",
                "clip_file", "role", "phase", "status", "bundle"]
        w.writerow(cols)
        for r in rows:
            w.writerow([r[k] for k in cols])
    motions = {r["motion_id"] for r in rows}
    recs = {r["record_index"] for r in rows}
    manifest = f"""# {bundle}.zip manifest (record index added 2026-12-20, lane A)
- File: {bundle}.zip, {len(data)} bytes, sha256 {sha}
- Entries: {len(names)} ({stats['clip_entries']} clip entries), zip integrity test {'OK' if bad is None else 'FAIL ' + str(bad)}
- Record index: record_index_{bundle}.json/csv, {len(rows)} rows, {len(recs)} CAM records, {len(motions)} motions, {stats['mapped_clips']} clips mapped file-given (internal move field / animit filename / 2k26 library id, cross-checked vs animit-clip-map.json + move-bank-index.json; disagreements excluded: {stats['disagreement_excluded']}, unmapped: {stats['unmapped_clips']}, motion with no CAM record: {stats['motion_no_cam_record']}, sentinel 65535 excluded: {stats['sentinel_excluded']})
- Names/roles: exact CAM names where files give them, "motion <id>" where CAM name is null; role unknown, phase unknown (no role-map/k26-clip-roles proof for these clips)
- Note: bundle shipped without a record index, so tools/move_bank_bound.py never counted these already-decoded, file-present clips. Index only; zip bytes untouched.
"""
    with open(os.path.join(OUT, f"MANIFEST_{bundle}.md"), "w") as fh:
        fh.write(manifest)
    entry = {"bundle": bundle, "zip_bytes": len(data), "zip_sha256": sha,
             "entries": len(names), "rows": len(rows),
             "records": len(recs), "motions": len(motions),
             "zip_test": "OK" if bad is None else bad,
             "stats": dict(stats), "disagreements": disagreements}
    summary.append(entry)
    print(bundle, "clips", stats["clip_entries"], "mapped",
          stats["mapped_clips"], "rows", len(rows), "records", len(recs),
          "motions", len(motions), "unmapped", stats["unmapped_clips"],
          "disagree", stats["disagreement_excluded"],
          "noCAM", stats["motion_no_cam_record"])

with open(os.path.join(OUT, "summary.json"), "w") as fh:
    json.dump({"bundles": summary, "union_records": len(union_records),
               "union_motions": len(union_motions)}, fh, indent=1)
print("UNION records", len(union_records), "motions", len(union_motions))
