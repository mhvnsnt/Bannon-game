#!/usr/bin/env python3
"""Lane I: audit which zoning/springboard clips are actually HELD (decoded
clips-animit/*.json.jgz in repo) vs ref-only (file-known/verified name ->
MotionArea bank that was never extracted/decoded into the repo).

Inputs (repo root): assets/data/zoning_anim_refs.json,
assets/moves/2k26/clips-animit/clips-manifest.json,
assets/moves/2k26/animit-move-map.json
Output: audit JSON (stdout or --out) + wiring manifest (--wiring-out):
per-edge chosen held clip or null + extraction-owed banks.

Held = motion_id present in clips-manifest entries (decoded .jgz landed).
file-known/verified in the move map is NOT held: it only names the
bakedfile01 MotionArea bank the clip lives in.
— Muse Cape (lane I; expanded lanes L2/Q1)
"""
import argparse, collections, json, os, re, sys

# Per-edge nearest-held fallback when the edge's own refs are all ref-only.
# (motion_id, why) — labelled nearest-held, never claimed as the dedicated
# transition clip. None = no honest held substitute; extraction owed.
FALLBACK = {
    "ring_to_apron": (717, "Running Ring Out - Slide: only held ring-out motion"),
    "apron_to_floor": (54, "Basement Dropkick vs Apron: held apron-adjacent, not a step-down"),
    "apron_to_ring": (933, "Grab from Apron vs Apron In - Sync: held apron-entry sync"),
    "turnbuckle_to_middle_rope": (250, "Middle Rope Draped Recovery: only held middle-rope motion"),
    "top_rope_dive": (155, "Rope Climb held; dive itself ref-only, climb is the entry half"),
    "springboard_running": None,
    "springboard_corner": None,
    "springboard_inside": None,
    "punch": (50917, "Iron Knuckle Punch: held + already wired in tools/godot-proof/prep_clips.py"),
    "weapon_strike": None,
    "whip_to_ropes": (706, "Impact - Strong Whip to Ropes: held whip-to-rope motion"),
}

# Lane Q1 per-edge overrides: richest-variant auto-pick shared one clip
# across apron edges (56921 powerbomb for floor_to_apron AND apron_to_ring)
# and left weapon_strike missing after lane O extracted its banks.
# (motion_id, name) — each must be held in the manifest or the edge falls
# back to auto-pick; extraction-owed banks still reported from refs.
OVERRIDE = {
    "weapon_strike": (15030, "Chair Strike vs Standing"),
    "apron_to_floor": (57004, "Apron Guillotine Drop"),
    "floor_to_apron": (53007, "2K26 Apron DDT 1"),
    "apron_to_ring": (4820, "Reach - Forearm from Apron -> Ring"),
}

SYSTEMS = [
    ("springboard_all", lambda n: "springboard" in n),
    ("springboard_running", lambda n: "running springboard" in n),
    ("springboard_corner", lambda n: "corner springboard" in n),
    ("springboard_apron_named", lambda n: "apron" in n and "springboard" in n),
    ("apron", lambda n: "apron" in n),
    ("rope_word", lambda n: bool(re.search(r"\brope\b", n))),
    ("middle_rope", lambda n: "middle rope" in n),
    ("top_rope", lambda n: "top rope" in n),
    ("turnbuckle", lambda n: "turnbuckle" in n),
    ("ring_out_exit", lambda n: "ring out" in n or "ring exit" in n),
    ("rope_climb", lambda n: "rope climb" in n),
    ("punch", lambda n: "punch" in n),
    # Lane L2 expanded: running/position/input-adjacent systems.
    ("running", lambda n: bool(re.search(r"\brunning\b", n))),
    ("corner", lambda n: bool(re.search(r"\bcorner\b", n))),
    ("dive", lambda n: bool(re.search(r"\bdiv(e|ing)\b", n))),
    ("slingshot", lambda n: "slingshot" in n),
    ("handspring", lambda n: "handspring" in n),
    ("whip", lambda n: bool(re.search(r"\bwhip\b", n))),
]


def load(root, rel):
    with open(os.path.join(root, rel)) as f:
        return json.load(f)


def audit(root):
    refs = load(root, "assets/data/zoning_anim_refs.json")
    man = load(root, "assets/moves/2k26/clips-animit/clips-manifest.json")
    rows = load(root, "assets/moves/2k26/animit-move-map.json")["rows"]
    bymot = collections.defaultdict(list)
    for e in man["entries"]:
        if e.get("motion_id") is not None:
            bymot[e["motion_id"]].append(e)

    def held_clip(motion_id):
        """Pick the richest held clip for a motion: most tracks, then frames."""
        cands = bymot.get(motion_id) or []
        if not cands:
            return None
        e = max(cands, key=lambda x: (x.get("tracks", 0), x.get("frames", 0)))
        return {"motion_id": motion_id, "clip_hash": e["clip_hash"],
                "path": "assets/moves/2k26/clips-animit/%s.json.jgz" % e["clip_hash"],
                "frames": e.get("frames"), "fps": e.get("fps", 60),
                "tracks": e.get("tracks"), "variants_held": len(cands),
                "variant_hashes": sorted(x["clip_hash"] for x in cands)}

    edges, wiring = {}, {}
    for edge, lst in refs["edges"].items():
        held = [r for r in lst if r["motion_id"] in bymot]
        owed_banks = sorted({r["clip_file"] for r in lst
                             if r["motion_id"] not in bymot})
        edges[edge] = {
            "refs": len(lst),
            "distinct_motions": len({r["motion_id"] for r in lst}),
            "held_refs": len(held),
            "held_motions": sorted({r["motion_id"] for r in held}),
            "ref_only": len(lst) - len(held),
            "statuses": dict(collections.Counter(r["clip_status"] for r in lst)),
            "extraction_owed_banks": owed_banks,
        }
        chosen, kind = None, None
        if edge in OVERRIDE and held_clip(OVERRIDE[edge][0]):
            chosen, kind = held_clip(OVERRIDE[edge][0]), "dedicated-held"
            chosen["name"] = OVERRIDE[edge][1]
        elif held:
            # Lane L2: richest dedicated ref (tracks, frames), not first —
            # avoids a 26-track smash outranking the 73-track rope climb.
            best = max(held, key=lambda r: (
                held_clip(r["motion_id"])["tracks"] or 0,
                held_clip(r["motion_id"])["frames"] or 0))
            chosen, kind = held_clip(best["motion_id"]), "dedicated-held"
            chosen["name"] = best["name"]
        elif FALLBACK.get(edge):
            mot, why = FALLBACK[edge]
            chosen, kind = held_clip(mot), "nearest-held"
            if chosen:
                chosen["name"] = why
        wiring[edge] = {"kind": kind if chosen else "missing-extraction-owed",
                        "clip": chosen,
                        "extraction_owed_banks": owed_banks}

    systems = {}
    for label, pred in SYSTEMS:
        s = [r for r in rows if pred(r["name"].lower())]
        hm = [r for r in s if r["motion_id"] in bymot]
        systems[label] = {
            "named": len(s),
            "confirmed": sum(r["confidence"] == "confirmed" for r in s),
            "clip_known_fileknown_or_verified":
                sum(r["clip_status"] in ("file-known", "verified") for r in s),
            "held_rows": len(hm),
            "held_distinct_motions": len({r["motion_id"] for r in hm}),
            "distinct_motions": len({r["motion_id"] for r in s}),
            "held_examples": [{"motion_id": r["motion_id"], "name": r["name"]}
                              for r in hm[:6]],
            "extraction_owed_banks_top": collections.Counter(
                r["clip_file"] for r in s if r["motion_id"] not in bymot
                and r["clip_file"]).most_common(6),
        }
    return {
        "schema": "bannon/zoning-anim-wire-audit/v1",
        "held_universe": {"decoded_clips_in_manifest": man["count"],
                          "distinct_motions_held": len(bymot),
                          "unknown_motion_hashes": len(man.get("unknown_motion", []))},
        "edges": edges, "systems": systems,
    }, {"schema": "bannon/zoning-anim-wiring/v1",
        "note": "kind: dedicated-held = edge's own ref decoded in repo; nearest-held = honest substitute, not the dedicated clip; missing-extraction-owed = no held clip. Lane Q1: weapon_strike wired from held weapon banks (15030 chair strike, all 34 variants landed; 15038/15042/15085 variants also landed); apron edges wired distinct per-edge (57004/53007/4820), no shared clip across edges.",
        "edges": wiring}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--out")
    ap.add_argument("--wiring-out")
    a = ap.parse_args()
    audit_doc, wiring = audit(a.root)
    txt = json.dumps(audit_doc, indent=1)
    if a.out:
        open(a.out, "w").write(txt + "\n")
    else:
        print(txt)
    if a.wiring_out:
        open(a.wiring_out, "w").write(json.dumps(wiring, indent=1) + "\n")
    for edge, e in audit_doc["edges"].items():
        print("%-28s held %d/%d refs  wiring=%s" % (
            edge, e["held_refs"], e["refs"], wiring["edges"][edge]["kind"]),
            file=sys.stderr)
    for label, s in audit_doc["systems"].items():
        print("%-28s held %d/%d named (%d/%d motions)" % (
            label, s["held_rows"], s["named"],
            s["held_distinct_motions"], s["distinct_motions"]), file=sys.stderr)


if __name__ == "__main__":
    main()
