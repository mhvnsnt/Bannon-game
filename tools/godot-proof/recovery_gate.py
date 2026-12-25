#!/usr/bin/env python3
"""Recovery/zoning gate (owner Dec 25): knockdown getup timing,
stun/stamina/limb meters + options, apron/ring zoning with no
auto-getup float back into the ring. Cage demo telemetry must
show: down outside cage -> getup in place outside -> zone_move
hole/climb_apron/ropes -> ring; getup meter durations from the
recovery model; no pelvis teleport during getup/zone_move.
Usage: recovery_gate.py <telemetry.json> — Muse Fringe
"""
import json, math, sys

def main(path):
    d = json.load(open(path))
    m = d["meta"]["match"]
    rec = m.get("recovery", {})
    ev = rec.get("events", [])
    fails = []
    def check(name, ok):
        print(("PASS " if ok else "FAIL ") + name)
        if not ok:
            fails.append(name)
    check("self_test_pass", rec.get("self_test", {}).get("pass") is True)
    for k, v in rec.get("self_test", {}).get("checks", {}).items():
        check("self_test." + k, v is True)
    opts = rec.get("options", {})
    check("options_present", "stun_enabled" in opts
          and "stamina_enabled" in opts)
    downs = [e for e in ev if e.get("event") == "knockdown"]
    check("knockdowns_logged", len(downs) >= 1)
    check("down_durations_recovery_model",
          bool(downs) and all(2.0 <= e["down_dur_s"] <= 9.5
                              for e in downs))
    check("hurt_part_logged",
          any(e.get("hurt_part") for e in downs))
    check("damage_limb_stun_logged",
          any(e.get("event") == "damage" and e.get("part")
              for e in ev))
    getups = [e for e in ev if e.get("event") == "getup_start"]
    check("getup_outside_cage_in_place",
          any(e.get("zone") == "outside_cage"
              and max(abs(e["pos"][0]), abs(e["pos"][2])) > 4.074
              for e in getups))
    zm = [e for e in ev if e.get("event") == "zone_move_start"]
    check("zone_move_hole_apron_ropes",
          any(e.get("kinds") == ["walk", "hole", "walk",
                                 "climb_apron", "ropes"]
              for e in zm))
    check("zone_move_done_ring",
          any(e.get("event") == "zone_move_done"
              and e.get("zone") == "ring" for e in ev))
    check("zones_final_ring", rec.get("zones_final") == ["ring", "ring"])
    states = m.get("states_seen", [])
    check("states_getup_zone_free",
          "getup" in states and "zone_move" in states
          and states[-1] == "free")
    # No float/teleport: pelvis speed during getup/zone_move.
    frames = d.get("frames", [])
    max_spd = 0.0
    for a, b in zip(frames, frames[1:]):
        if b.get("segment") in ("getup", "zone_move"):
            for k in range(2):
                pa = a["fighters"][k]["joints"]["J_Hips"][:3]
                pb = b["fighters"][k]["joints"]["J_Hips"][:3]
                dt = max(1e-6, b["t"] - a["t"])
                max_spd = max(max_spd, math.dist(pa, pb) / dt)
    print(f"max pelvis speed getup/zone_move {max_spd:.2f} m/s")
    check("no_float_teleport", max_spd < 5.0)
    print("RECOVERY GATE", "PASS" if not fails
          else "FAIL " + ",".join(fails))
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
