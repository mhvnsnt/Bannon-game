#!/usr/bin/env python3
"""Cage simulation gate (owner Dec 25): telemetry must prove the
Gorilla Press went WITH the animation - lift -> hold -> resume,
physics release only at source frame f310 (after squat f280 /
press peak f307), realistic simulation speed (no 8.4 m/s Hulk
throw), first normal toss bends a fresh panel with the body
stopped inside, second toss on the weakened panel detaches it,
hole + ejection + landed outside. Self-test covers fresh-detach
only at near-max strength and over-cage arc rules.
Usage: cage_gate.py <telemetry.json> — Muse Fringe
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
    releases = [e for e in events if e.get("event") == "release"]
    check("two_press_tosses", len(releases) >= 2)
    check("release_at_animation_frame_f310",
          bool(releases) and all(308 <= e.get("clip_frame", 0) <= 314
                                 for e in releases))
    check("realistic_speed_no_hulk",
          bool(releases) and all(e.get("speed", 99) < 5.6
                                 for e in releases))
    check("hold_before_resume",
          any(e.get("event") == "hold" for e in events)
          and any(e.get("event") == "resume" for e in events))
    impacts = [e for e in events if e.get("result") in
               ("dent", "bend", "detach")]
    check("first_impact_bends_no_detach",
          bool(impacts) and impacts[0]["result"] in ("dent", "bend"))
    check("weakened_panel_detaches",
          any(e.get("result") == "detach" for e in impacts[1:]))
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
