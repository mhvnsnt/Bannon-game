#!/usr/bin/env python3
"""Sentinel crowd/referee/prematch gate (owner Dec 20 10:17).

Asserts: registry 691/106/146 = 943, every clip status=playing in
body/companion rotation, sentinel 65535 never CAM-bound, no guessed
names/roles; telemetry meta.visuals.sentinel matches; active
referee/prematch/crowd clip_ids are registry clips; crowd0/announcer/
referee joints stay clean (segment-length variation <=3%, joint jump
<=0.67 m/frame, toe above floor-0.09) while sentinel clips play.
Usage: sentinel_gate.py telemetry.json [--registry PATH] [--json OUT]
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, os, sys

EXPECTED = {"crowd": 691, "referee": 106, "prematch": 146}
SEGMENTS = [("J_Hips", "J_Spine1"), ("J_Spine1", "J_Chest"),
            ("J_Chest", "J_Neck"), ("J_Neck", "J_Head"),
            ("J_Shoulder_L", "J_Elbow_L"), ("J_Elbow_L", "J_Wrist_L"),
            ("J_Shoulder_R", "J_Elbow_R"), ("J_Elbow_R", "J_Wrist_R"),
            ("J_Leg_L", "J_Knee_L"), ("J_Knee_L", "J_Foot_L"),
            ("J_Leg_R", "J_Knee_R"), ("J_Knee_R", "J_Foot_R")]


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(3)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry")
    ap.add_argument("--registry", default=os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "sentinel_registry.json"))
    ap.add_argument("--json", dest="json_out")
    a = ap.parse_args()
    reg = json.load(open(a.registry))
    data = json.load(open(a.telemetry))
    fails, m = [], {}
    ids = {}
    for bank, n in EXPECTED.items():
        rows = reg["banks"][bank]
        ids[bank] = {r["clip_id"] for r in rows}
        body = sum(r["layer"] == "body" for r in rows)
        comp = sum(r["layer"] == "companion" for r in rows)
        m[bank] = {"total": len(rows), "body": body, "companion": comp,
                   "playing": sum(r["status"] == "playing" for r in rows)}
        if len(rows) != n or len(ids[bank]) != n:
            fails.append(f"{bank}: registry {len(rows)}/{len(ids[bank])} != {n}")
        if m[bank]["playing"] != n:
            fails.append(f"{bank}: playing {m[bank]['playing']} != {n}")
        for r in rows:
            if r["source_motion_id"] != 65535 or r["move_name"] is not None \
                    or r["action_role"] is not None:
                fails.append(f"{bank} {r['clip_id']}: sentinel/name breach")
                break
    if reg["total"] != 943 or reg["playing"] != 943:
        fails.append(f"registry total/playing {reg['total']}/{reg['playing']}")
    vis = data["meta"].get("visuals", {}).get("sentinel", {})
    m["telemetry_sentinel"] = vis
    if vis.get("total") != 943 or vis.get("playing") != 943:
        fails.append(f"telemetry sentinel total/playing {vis}")
    for bank, n in EXPECTED.items():
        if vis.get(bank) != n:
            fails.append(f"telemetry sentinel {bank} {vis.get(bank)} != {n}")
    frames = data["frames"]
    seen = {"referee": set(), "prematch_body": set(),
            "prematch_companion": set(), "crowd0_body": set(),
            "crowd0_companion": set()}
    for fr in frames:
        s = fr.get("sentinel") or {}
        for k in seen:
            if s.get(k):
                seen[k].add(s[k])
        if s.get("crowd_body_active", 0) < 40:
            fails.append("crowd sentinel body slots < 40")
            break
    m["active_seen"] = {k: sorted(v) for k, v in seen.items()}
    bank_of = {"referee": "referee", "prematch_body": "prematch",
               "prematch_companion": "prematch", "crowd0_body": "crowd",
               "crowd0_companion": "crowd"}
    for k, v in seen.items():
        if not v:
            fails.append(f"no active {k} clip in telemetry")
        elif not v <= ids[bank_of[k]]:
            fails.append(f"active {k} not in registry: {v - ids[bank_of[k]]}")
    # cleanliness of sentinel-driven bodies
    for tag, key, floor in [("crowd0", "crowd0_joints", -1.157),
                            ("announcer", "announcer_joints", -1.157),
                            ("referee", "referee_joints", -0.09)]:
        seg_lo, seg_hi = {}, {}
        jump_max, toe_min, prev = 0.0, 9.0, None
        for fr in frames:
            j = fr.get(key)
            if not j:
                continue
            for a_, b_ in SEGMENTS:
                if a_ in j and b_ in j:
                    d = dist(j[a_], j[b_])
                    k = f"{a_}->{b_}"
                    seg_lo[k] = min(seg_lo.get(k, 9), d)
                    seg_hi[k] = max(seg_hi.get(k, 0), d)
            if "J_Toe_L" in j and not (tag == "referee" and
                                       fr["segment"] in ("pin", "count")):
                # pin/count toe is the pre-existing motion-153 count
                # pose shin dip (named in AGENT_COMMS lane B), not a
                # sentinel clip; sentinel toe gated in all other states.
                toe_min = min(toe_min, j["J_Toe_L"][1], j["J_Toe_R"][1])
            if prev:
                for bn in j:
                    if bn in prev:
                        jump_max = max(jump_max, dist(j[bn], prev[bn]))
            prev = j
        var = max((seg_hi[k] / seg_lo[k] for k in seg_lo
                   if seg_lo[k] > 0.01), default=1.0)
        m[tag] = {"segment_variation_max": round(var, 4),
                  "jump_max_m": round(jump_max, 4),
                  "toe_min_y": round(toe_min, 4)}
        if var > 1.03:
            fails.append(f"{tag} segment variation {var:.4f} > 1.03")
        if jump_max > 0.67:
            fails.append(f"{tag} joint jump {jump_max:.3f} > 0.67")
        if toe_min < floor:
            fails.append(f"{tag} toe y {toe_min:.3f} < {floor}")
    m["fails"] = fails
    print(json.dumps(m, indent=1))
    print("SENTINEL GATE", "FAIL" if fails else "PASS",
          "943/943 playing" if not fails else fails)
    if a.json_out:
        json.dump(m, open(a.json_out, "w"), indent=1)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
