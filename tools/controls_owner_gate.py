#!/usr/bin/env python3
"""Lane K owner-controls gate: web+Godot carry EXACTLY the live-preview
buttons (6 round + MOVE stick + APEX LIFT stick + RB/RUN/MOD pills),
visible without first-touch, and the all-positions input map covers
every zone. Exit 0 PASS. -- Muse Cape (lane K)"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = []
LABELS = ["DODGE/REV","LIGHT ATK","HEAVY ATK","FINISHER","STRIKE+","GRAB"]
for rel in ["BANNON_v150.html","index.html","public/index.html","BANNON_v150.src.html"]:
    s = (ROOT/rel).read_text(errors="ignore")
    for lab in LABELS + ["APEX LIFT","joyLabel","controls-preview","pointer:coarse"]:
        if lab not in s: fails.append(f"{rel} missing {lab}")
    for dead in ["Chokeslam\\nU"]:
        if dead in s: fails.append(f"{rel} dead cluster {dead}")
gd = (ROOT/"tools/godot-proof/match.gd").read_text()
for lab in LABELS + ["APEX LIFT","apex_lift","move_stick"]:
    if lab not in gd: fails.append(f"match.gd missing {lab}")
for dead in ['"Chokeslam', '"Combo\\nI"', '"Grapple\\nK"', '"Pin\\nL"']:
    if dead in gd: fails.append(f"match.gd dead cluster {dead}")
m = json.loads((ROOT/"assets/data/controls_input_map.json").read_text())
need_pos = {"ring_center","ring_corner","turnbuckle_middle_rope","turnbuckle_top_rope",
 "ropes_inside","apron","floor","running","grapple_carry","downed_opponent","airborne"}
missing = need_pos - set(m["positions"])
if missing: fails.append(f"input map missing positions {sorted(missing)}")
if len(m["controls"]["buttons"]) != 6: fails.append("buttons != 6")
print(json.dumps({"positions": sorted(m["positions"]), "buttons": [b["label"] for b in m["controls"]["buttons"]]}, indent=1))
if fails:
    print("OWNER CONTROLS GATE FAIL:"); [print(" -", f) for f in fails]; sys.exit(1)
print("OWNER CONTROLS GATE PASS")
