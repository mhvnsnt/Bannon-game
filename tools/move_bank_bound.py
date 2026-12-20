#!/usr/bin/env python3
"""Recompute Bannon move-bank bound from the current git tree.

Bound means file-present only (not play proof): a CAM motion is bound when
any of these held routes names it:
  * the stored Dec 17 bound_file_present flag (K26 baked / pair route),
  * a clip hash mapped to the motion in animit-clip-map.json is present in
    assets/moves/2k26/clips-animit/,
  * a known clip hash in move-bank-index.json is present there, or
  * a pair file named for the motion is present in pairs-animit/, or
  * an anim26 bundle record index (top-rope/assets/bundles/anim26/
    record_index_*.json) names the CAM record / motion.

Archive remainder is the file-known motions/records still unbound.  This is
an extraction census, not a claim that archive banks were extracted.
"""
import argparse
import json
import os
import subprocess
import sys


def git_show(root, path):
    return subprocess.check_output(
        ["git", "-C", root, "show", "HEAD:" + path])


def git_tree(root, path):
    out = subprocess.check_output(
        ["git", "-C", root, "ls-tree", "-r", "--name-only", "HEAD", path],
        text=True)
    return [line for line in out.splitlines() if line]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(
        os.path.dirname(__file__), ".."))
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    root = os.path.abspath(args.root)

    bank = json.loads(git_show(
        root, "assets/moves/2k26/move-bank-index.json"))
    clip_map = json.loads(git_show(
        root, "assets/moves/2k26/animit-clip-map.json"))
    clip_files = git_tree(root, "assets/moves/2k26/clips-animit")
    pair_files = git_tree(root, "assets/moves/2k26/pairs-animit")
    clip_hashes = {
        os.path.basename(p).split(".")[0].upper() for p in clip_files}
    pair_names = {
        os.path.basename(p).removesuffix(".json") for p in pair_files}

    hash_to_motion = {}
    for row in clip_map["rows"]:
        if row.get("motion_id") is not None:
            hash_to_motion[row["clip_id"].upper()] = str(row["motion_id"])
    for motion_id, row in bank["motions"].items():
        for clip_hash in row[3]:
            hash_to_motion[clip_hash.upper()] = motion_id

    by_clip = {hash_to_motion[h] for h in clip_hashes if h in hash_to_motion}
    by_stored = {m for m, row in bank["motions"].items() if row[9]}
    by_pair = {
        m for m, row in bank["motions"].items()
        if {name.removesuffix(".json") for name in row[8]} & pair_names}
    bound = by_clip | by_stored | by_pair
    records = bank["records"]

    anim_records = set()
    anim_motions = set()
    quarantined_rows = 0
    unvalidated_rows = 0
    anim_files = [f for f in git_tree(
        root, "top-rope/assets/bundles/anim26")
        if "/record_index_" in f and f.endswith(".json")]
    for path in anim_files:
        for row in json.loads(git_show(root, path)):
            rig = row.get("rig_validation") or {}
            if rig.get("status") == "quarantined":
                quarantined_rows += 1
                continue  # drifted clips are never bound as exact
            if rig.get("status") != "pass":
                unvalidated_rows += 1
            if row.get("record_index") is not None:
                anim_records.add(int(row["record_index"]))
            if row.get("motion_id") is not None:
                anim_motions.add(str(row["motion_id"]))

    def record_count(motions):
        return sum(str(row[3]) in motions for row in records)

    def bound_record_count(motions, extra_records=()):
        extra = set(extra_records)
        return sum(i in extra or str(row[3]) in motions
                   for i, row in enumerate(records))

    bound_all = bound | anim_motions
    file_known = {
        m for m, row in bank["motions"].items() if row[0] == "file-known"}
    archive_unbound = file_known - bound_all
    result = {
        "schema": "bannon/move-bank-bound-recompute/v1",
        "definition": "file-present bound; not play proof",
        "records_total": len(records),
        "motions_total": len(bank["motions"]),
        "clips_animit_files": len(clip_files),
        "pair_files": len(pair_files),
        "bound_records": bound_record_count(bound_all, anim_records),
        "bound_motions": len(bound_all),
        "bound_clips_animit_records": record_count(bound),
        "bound_clips_animit_motions": len(bound),
        "anim26_index_files": len(anim_files),
        "anim26_records": len(anim_records),
        "anim26_motions": len(anim_motions),
        "anim26_quarantined_rows_excluded": quarantined_rows,
        "anim26_unvalidated_rows": unvalidated_rows,
        "bound_by_current_clip_records": record_count(by_clip),
        "bound_by_current_clip_motions": len(by_clip),
        "bound_by_stored_flag_records": record_count(by_stored),
        "bound_by_stored_flag_motions": len(by_stored),
        "bound_by_pair_file_records": record_count(by_pair),
        "bound_by_pair_file_motions": len(by_pair),
        "archive_file_known_motions": len(file_known),
        "archive_unbound_motions": len(archive_unbound),
        "archive_unbound_records": sum(
            i not in anim_records
            and str(row[3]) in archive_unbound
            for i, row in enumerate(records)),
        "stored_totals": bank["totals"],
    }
    print(json.dumps(result, indent=1))
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
            fh.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
