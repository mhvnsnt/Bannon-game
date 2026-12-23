#!/usr/bin/env python3
"""Canon announce desk + bounded guest-fan invasion gate (Dec22).

Owner canon: Marks ring announcer (specific marks_cole model),
Cody Callahan desk attires sober Plaid / coked Maroon both
loadable+swapped, previous M_00 kept as extra announcer Bob at
table, NOT Booker/Corey. Guest fan invasion bounded: apron
corner closest, never inside ropes, never pin/count/contact
critical, seeded desk segment reproducible.

Usage: invasion_gate.py telemetry.json [--json OUT]
Strict desk-segment checks (both attires seen, invasion reached
apron pointing and returned, Marks in-ring prematch, Bob at
table). Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, statistics, sys

SEGMENTS = [("J_Hips", "J_Spine1"), ("J_Spine1", "J_Chest"),
            ("J_Chest", "J_Neck"), ("J_Neck", "J_Head"),
            ("J_Shoulder_L", "J_Elbow_L"), ("J_Elbow_L", "J_Wrist_L"),
            ("J_Shoulder_R", "J_Elbow_R"), ("J_Elbow_R", "J_Wrist_R"),
            ("J_Leg_L", "J_Knee_L"), ("J_Knee_L", "J_Foot_L"),
            ("J_Leg_R", "J_Knee_R"), ("J_Knee_R", "J_Foot_R")]


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(3)))


def clean(frames, key, floor):
    seg_len, jump_max, toe_min, prev = {}, 0.0, 9.0, None
    for fr in frames:
        j = fr.get(key)
        if not j:
            continue
        for a, b in SEGMENTS:
            if a in j and b in j:
                seg_len.setdefault(f"{a}->{b}", []).append(dist(j[a], j[b]))
        if "J_Toe_L" in j:
            toe_min = min(toe_min, j["J_Toe_L"][1], j["J_Toe_R"][1])
        if prev:
            for bn in j:
                if bn in prev:
                    jump_max = max(jump_max, dist(j[bn], prev[bn]))
        prev = j
    stretch = crush = 1.0
    for vals in seg_len.values():
        med = statistics.median(vals)
        if med > 0.01:
            stretch = max(stretch, max(vals) / med)
            crush = min(crush, min(vals) / med)
    return {"segment_stretch_max": round(stretch, 4),
            "segment_crush_min": round(crush, 4),
            "jump_max_m": round(jump_max, 4),
            "toe_min_y": round(toe_min, 4), "floor": floor}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry")
    ap.add_argument("--json", dest="json_out")
    a = ap.parse_args()
    data = json.load(open(a.telemetry))
    frames, fails, m = data["frames"], [], {}
    vis = data["meta"].get("visuals", {})
    canon = vis.get("canon_announce") or data["meta"].get(
        "match", {}).get("canon_announce", {})
    m["canon"] = canon
    if vis.get("prematch_announcer") != "marks_cole.glb":
        fails.append(f"ring announcer not Marks: {vis.get('prematch_announcer')}")
    if not canon.get("not_booker_corey"):
        fails.append("canon not_booker_corey flag missing")
    for k in ("marks", "bob", "cody_sober", "cody_coked", "guest_fan"):
        if k not in canon:
            fails.append(f"canon missing {k}")
    attires, phases, inv_segs = set(), set(), set()
    marks_in, bob_table, guest_min_ring = 0, 0, 9.0
    inv_frames = pointing = 0
    for fr in frames:
        s = fr.get("sentinel") or {}
        if s.get("cody_attire"):
            attires.add(s["cody_attire"])
        ap_ = s.get("announcer_pos") or []
        if (fr.get("segment") == "prematch" and len(ap_) == 3
                and abs(ap_[0]) < 2.3 and abs(ap_[2]) < 2.3):
            marks_in += 1
        bp = s.get("bob_pos") or []
        if len(bp) == 3 and bp[2] < -6.5 and abs(bp[0] + 1.6) < 0.05:
            bob_table += 1
        gp = s.get("guest_pos") or []
        if len(gp) == 3:
            guest_min_ring = min(guest_min_ring,
                                 max(abs(gp[0]), abs(gp[2])))
            if abs(gp[0]) < 2.3 and abs(gp[2]) < 2.3:
                fails.append(f"guest inside ropes at {gp}")
                break
        if s.get("invasion_active"):
            inv_frames += 1
            phases.add(s.get("invasion_phase"))
            inv_segs.add(fr.get("segment"))
            if s.get("invasion_phase") == "pointing_apron":
                pointing += 1
    m.update({"cody_attires_seen": sorted(attires),
              "marks_in_ring_prematch_frames": marks_in,
              "bob_at_table_frames": bob_table,
              "invasion_frames": inv_frames,
              "invasion_phases": sorted(x for x in phases if x),
              "invasion_segments": sorted(x for x in inv_segs if x),
              "pointing_apron_frames": pointing,
              "guest_closest_ring_bound": round(guest_min_ring, 3)})
    if attires != {"sober", "coked"}:
        fails.append(f"Cody attires seen {attires} != sober+coked")
    if marks_in < 60:
        fails.append(f"Marks in-ring prematch frames {marks_in} < 60")
    if bob_table < len(frames) * 0.9:
        fails.append(f"Bob at table frames {bob_table}/{len(frames)}")
    if inv_frames < 240 or inv_frames > 720:
        fails.append(f"invasion frames {inv_frames} outside 240..720 bound")
    if pointing < 60:
        fails.append(f"pointing apron frames {pointing} < 60")
    if inv_segs & {"pin", "count", "punch", "grapple", "combo",
                   "throw", "finisher", "down"}:
        fails.append(f"invasion in contact/pin/count: {inv_segs}")
    if guest_min_ring < 2.6:
        fails.append(f"guest closest ring bound {guest_min_ring} < 2.6")
    for tag, key, floor in [("marks", "announcer_joints", -1.157),
                            ("bob", "bob_joints", -1.157),
                            ("guest", "guest_joints", -1.157),
                            ("cody", "cody_joints", -1.157)]:
        c = clean(frames, key, floor)
        m[tag] = c
        if c["segment_stretch_max"] > 1.03:
            fails.append(f"{tag} stretch {c['segment_stretch_max']} > 1.03")
        if c["segment_crush_min"] < 0.94:
            fails.append(f"{tag} crush {c['segment_crush_min']} < 0.94")
        if c["jump_max_m"] > 0.67:
            fails.append(f"{tag} jump {c['jump_max_m']} > 0.67")
        if c["toe_min_y"] < floor:
            fails.append(f"{tag} toe {c['toe_min_y']} < {floor}")
    m["fails"] = fails
    print(json.dumps(m, indent=1))
    print("INVASION GATE", "FAIL" if fails else "PASS",
          fails if fails else "Marks/Cody/Bob canon + bounded guest fan")
    if a.json_out:
        json.dump(m, open(a.json_out, "w"), indent=1)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
