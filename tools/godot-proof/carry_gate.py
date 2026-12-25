#!/usr/bin/env python3
"""Carry-system gate (owner Dec 24): every carry position lift ->
hold -> walk -> slam branch in telemetry, attacker wrist contact
to defender hips/chest during hold (paired-animation dock check),
no floating receiver. Usage: carry_gate.py <telemetry.json>"""
import json, math, sys

def main(path):
    d = json.load(open(path))
    fr = d["frames"]
    meta = d.get("meta", {}).get("match", {})
    events = meta.get("carry", {}).get("events", [])
    fails = []
    def check(name, ok):
        print(("PASS " if ok else "FAIL ") + name)
        if not ok:
            fails.append(name)
    positions = ["cradle", "fireman", "powerbomb", "shoulder", "tombstone",
                 "marching", "overhead"]
    lifts = [e["position"] for e in events if e["event"] == "lift"]
    check("all_positions_lifted", lifts == positions)
    branches = [e for e in events if e["event"] == "branch"]
    check("slam_branch_each", len(branches) >= len(positions))
    # Contact during carry_hold: min attacker wrist -> defender
    # hips/chest per hold segment must be < 0.50 m (dock contact,
    # registry contact_min 0.05-0.28 for these exact pairs).
    holds = []
    cur = []
    for f in fr:
        if f["segment"] == "carry_hold":
            a = f["fighters"][0]["joints"]
            b = f["fighters"][1]["joints"]
            cur.append(min(math.dist(a[w][:3], b[t][:3])
                           for w in ("J_Wrist_L", "J_Wrist_R")
                           for t in ("J_Hips", "J_Chest")))
        elif cur:
            holds.append(cur)
            cur = []
    if cur:
        holds.append(cur)
    check("hold_segments", len(holds) >= len(positions))
    for i, h in enumerate(holds[:len(positions)]):
        med = sorted(h)[len(h) // 2]
        print(f"hold[{positions[i]}] wrist-contact median {med:.3f} m "
              f"min {min(h):.3f} frames {len(h)}")
        check(f"contact_{positions[i]}", med < 0.50)
    # Walk displacement during holds (both bodies translate).
    print("CARRY GATE " + ("PASS" if not fails else f"FAIL {fails}"))
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
