#!/usr/bin/env python3
"""Gate for ring_physics_proof telemetry. Thresholds fixed; fail loud.
— Muse Cape (lane G)"""
import json, sys, collections

def main(path):
    d = json.load(open(path)); fr = d["frames"]; ev = d["events"]
    zones = collections.Counter(f["zone"] for f in fr)
    max_defl = max(f["max_deflection"] for f in fr)
    checks = {
        "frames>=780": len(fr) >= 780,
        "rope_deflection>=0.25m": max_defl >= 0.25,
        "rope_recovers<0.05m": fr[-1]["max_deflection"] < 0.05,
        "launch_velocity 2..7.5": 2.0 <= ev.get("launch_velocity", 0) <= 7.5,
        "zones ring/apron/floor/turnbuckle": all(
            zones[z] > 20 for z in ("ring", "apron", "floor", "turnbuckle")),
        "climb_top_level": max(f["climb_level"] for f in fr) == 2,
        "weapon_pickup": "pickup_frame" in ev,
        "swing_impulse>10": ev.get("swing_impulse", 0) > 10,
        "weapon_bounce>=1": ev.get("weapon_bounces", 0) >= 1,
        "support_floor=-1.067": any(abs(f["support"] + 1.067) < 1e-6 for f in fr),
    }
    ok = all(checks.values())
    print(json.dumps({"pass": ok, "checks": checks, "zones": dict(zones),
                      "max_deflection_m": round(max_defl, 4), "events": ev}, indent=1))
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "ring_physics_telemetry.json"))
