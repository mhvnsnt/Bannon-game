#!/usr/bin/env python3
"""Apron/ring-entry animation gate (owner Dec 25): actual 2K26
getting-onto-apron, step-through-ropes, slide-in/out and corner
animations wired, not walk glides. Apron demo telemetry must show
every variant clip playing and ending in the right zone.
Usage: apron_gate.py <telemetry.json> — Muse Fringe
"""
import json, math, sys

def main(path):
    d = json.load(open(path))
    m = d["meta"]["match"]
    ev = m.get("recovery", {}).get("events", [])
    fails = []
    def check(name, ok):
        print(("PASS " if ok else "FAIL ") + name)
        if not ok:
            fails.append(name)
    clips = [e for e in ev if e.get("event") == "zone_clip"]
    played = {(e["kind"], e["clip"]) for e in clips}
    for kind, clip in [("climb_apron", "apron_climb"),
                       ("ropes", "step_thru"),
                       ("ropes_out", "step_thru"),
                       ("climb_down", "apron_down"),
                       ("slide_in", "slide_in"),
                       ("slide_out", "slide_out"),
                       ("corner_in", "corner_in")]:
        check(f"clip_{kind}_{clip}", (kind, clip) in played)
    starts = [e for e in ev if e.get("event") == "zone_move_start"]
    check("styles_step_slide_corner",
          {e.get("style") for e in starts} >= {"step", "slide", "corner"})
    dones = [e for e in ev if e.get("event") == "zone_move_done"]
    check("zone_moves_done_5", len(dones) >= 5)
    check("final_zone_ring",
          bool(dones) and dones[-1]["zone"] == "ring")
    frames = d.get("frames", [])
    max_spd = 0.0
    for a, b in zip(frames, frames[1:]):
        if b.get("segment") == "zone_move":
            for k in range(2):
                pa = a["fighters"][k]["joints"]["J_Hips"][:3]
                pb = b["fighters"][k]["joints"]["J_Hips"][:3]
                dt = b["t"] - a["t"]
                if dt <= 0: continue
                max_spd = max(max_spd, math.dist(pa, pb) / dt)
    print(f"max pelvis speed zone_move {max_spd:.2f} m/s")
    check("no_float_teleport", max_spd < 5.0)
    print("APRON GATE", "PASS" if not fails
          else "FAIL " + ",".join(fails))
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
