#!/usr/bin/env python3
"""Cage destruction gate (owner Dec 24): telemetry must prove the
WWE 2K way system actually ran - cage self-test (light dent /
medium bend / heavy-max detach / hole ejection / panel rests),
press -> fly -> down states, a detach impact, body ejected
through the hole and landed outside the cage half-extent.
Usage: cage_gate.py <telemetry.json>
— Muse Fringe
"""
import json, sys

def main(path):
    d = json.load(open(path))
    m = d["meta"]["match"]
    cage = m.get("cage", {})
    fails = []
    def check(name, ok):
        print(("PASS " if ok else "FAIL ") + name)
        if not ok:
            fails.append(name)
    check("cage_on", cage.get("on") is True)
    check("self_test_pass", cage.get("self_test", {}).get("pass") is True)
    for k, v in cage.get("self_test", {}).get("checks", {}).items():
        check("self_test." + k, v is True)
    states = m.get("states_seen", [])
    for st in ["cage_press", "cage_fly", "cage_down"]:
        check("state_" + st, st in states)
    events = cage.get("events", [])
    check("release_max_charge",
          any(e.get("event") == "release" and e.get("level") == 3
              for e in events))
    check("panel_detach_impact",
          any(e.get("result") == "detach" for e in events))
    summary = cage.get("summary", {})
    check("panels_16", summary.get("panels") == 16)
    check("detached_at_least_1", summary.get("detached", 0) >= 1)
    body = cage.get("body", {})
    check("body_ejected", body.get("ejected") is True)
    land = body.get("land_pos", [0, 0, 0])
    half = summary.get("half", 4.074)
    check("landed_outside_cage", max(abs(land[0]), abs(land[2])) > half)
    check("hp_dropped", m.get("hp_final", [100, 100])[1] < 100)
    print("CAGE GATE", "PASS" if not fails else "FAIL " + ",".join(fails))
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
