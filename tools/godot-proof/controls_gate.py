#!/usr/bin/env python3
"""Controls gate: restored original layout proof from match telemetry.

Asserts (telemetry meta.match.controls, written by match.gd):
left virtual stick present + actually driven (move frames, full-tilt
run frames, max magnitude), right labeled cluster buttons present,
input events through _player_action->_do_action covering strike,
grapple, combo, throw, finisher, pin with accepted state changes,
and source checks: no dead Shift Run/WASD Move labels, caption text
dump hidden, stick/cluster builders wired. Exit 0 PASS, 1 FAIL.
Usage: controls_gate.py telemetry.json [match.gd]
"""
import json, sys, pathlib

def main():
    if len(sys.argv) < 2:
        print("usage: controls_gate.py telemetry.json [match.gd]"); return 2
    data = json.loads(pathlib.Path(sys.argv[1]).read_text())
    fails = []
    ctl = data.get("meta", {}).get("match", {}).get("controls")
    if not ctl:
        print("CONTROLS GATE FAIL: no meta.match.controls in telemetry"); return 1
    btns = set(ctl.get("cluster_buttons", []))
    # OWNER CONTROLS LAW 2026-12-22 (lane K): exact live-preview set
    need_btns = {"block","strike","combo","finisher","throw","grapple",
                 "zone","run","mod","apex_lift","move_stick",
                 "rematch","prematch"}
    if not need_btns <= btns:
        fails.append(f"cluster buttons missing {sorted(need_btns-btns)}")
    if ctl.get("stick_move_frames", 0) < 60:
        fails.append(f"stick_move_frames {ctl.get('stick_move_frames')} < 60")
    if ctl.get("stick_run_frames", 0) < 10:
        fails.append(f"stick_run_frames {ctl.get('stick_run_frames')} < 10 (full-tilt run never driven)")
    if ctl.get("stick_max_mag", 0) < 0.95:
        fails.append(f"stick_max_mag {ctl.get('stick_max_mag')} < 0.95")
    events = ctl.get("input_events", [])
    accepted = {e["action"] for e in events if e.get("accepted")}
    need_acts = {"strike","grapple","combo","throw","finisher","pin"}
    if not need_acts <= accepted:
        fails.append(f"accepted actions missing {sorted(need_acts-accepted)}; events={events}")
    src_path = sys.argv[2] if len(sys.argv) > 2 else str(
        pathlib.Path(__file__).with_name("match.gd"))
    src = pathlib.Path(src_path).read_text()
    for dead in ['"Shift Run"', '"WASD Move"', '"Chokeslam', '"Combo\\n', '"Grapple\\nK"']:
        if dead in src:
            fails.append(f"dead label still in source: {dead}")
    for needle in ["DODGE/REV", "LIGHT ATK", "HEAVY ATK", "FINISHER",
                   "STRIKE+", "GRAB", "APEX LIFT",
                   "_build_controls", "InputEventScreenTouch",
                   "InputEventScreenDrag", "InputEventMouseButton",
                   "sub_label.visible = false", "_player_action(act)"]:
        if needle not in src:
            fails.append(f"source missing {needle}")
    print(json.dumps({"controls": {k: ctl[k] for k in
        ["cluster_buttons","stick_max_mag","stick_move_frames",
         "stick_run_frames"] if k in ctl},
        "accepted_actions": sorted(accepted),
        "input_events": len(events)}, indent=1))
    if fails:
        print("CONTROLS GATE FAIL:"); [print(" -", f) for f in fails]; return 1
    print("CONTROLS GATE PASS"); return 0

if __name__ == "__main__":
    sys.exit(main())
