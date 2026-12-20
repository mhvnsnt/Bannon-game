#!/usr/bin/env python3
"""Integrate gate (lanes A+B final, 2026-12-20): M-Endorphin physics
be1f1f4 + visuals crowd64/referee/lighting 1504690 wired INTO the
Godot playable match with lane B exact getup/pin/referee-count clips
and Viper-attacker variant, collar-elbow/punch/chokeslam untouched.

Runs match_gate.evaluate unweakened (cleanliness/contact/framing/
route/pin), then asserts the integration actually happened in the
same telemetry: crowd >= 40 (64 placed), referee_00_2019 loaded,
single-owner lights exported, crowd in frame, physics self-test
pass, velocity impulse differs by approach, reversal windows
(entry attempt p>0 failed in demo; committed p=0), tired defender
on final chokeslam with fresh attacker pin legal, ground branch
differs across the three chokeslams (Bannon, Viper-attacker, Bannon;
created wrecked branch last with slide/earned yaw applied), surface
slide apron > mat > concrete, kip-up never automatic.

Usage: integrate_gate.py telemetry.json [--json out.json]
Exit 0 PASS, 1 FAIL, 2 usage/IO error.
"""
import argparse, json, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from match_gate import evaluate as match_evaluate


def evaluate(data):
    base = match_evaluate(data)
    fails = list(base["fails"])
    m = {"match": base["metrics"]}
    meta = data["meta"]
    vis = meta.get("visuals", {})
    m["visuals"] = vis
    if vis.get("crowd_count", 0) < 64:
        fails.append(f"crowd_count {vis.get('crowd_count')} < 64")
    if len(vis.get("crowd_variants", [])) < 12:
        fails.append(f"crowd variants {len(vis.get('crowd_variants', []))} < 12")
    if vis.get("barricade_meshes", 0) != 24:
        fails.append(f"barricade meshes {vis.get('barricade_meshes')} != 24")
    seats = vis.get("seats", {})
    if seats.get("count") != vis.get("crowd_count"):
        fails.append(f"seats {seats} != crowd_count")
    ann = vis.get("announcer", {})
    if ann.get("announcer_monitor", 0) < 2 or ann.get("announcer_chair", 0) != 2:
        fails.append(f"announcer dressing {ann}")
    if vis.get("arena_flat", 1) != 0:
        fails.append(f"arena flat {vis.get('arena_flat')} != 0")
    if vis.get("referee") != "referee_00_2019/base.glb":
        fails.append(f"referee {vis.get('referee')!r} != referee_00_2019")
    lights = {l["name"]: l["energy"] for l in vis.get("lights", [])}
    m["lights"] = lights
    if lights != {"ambient": 0.38, "key": 1.65, "fill": 0.42,
                  "rim": 0.95, "tonemap": 1.12}:
        fails.append(f"single-owner lights changed: {lights}")
    crowd_in_max = max((f.get("crowd_in_frame", 0)
                        for f in data["frames"]), default=0)
    m["crowd_in_frame_max"] = crowd_in_max
    if crowd_in_max <= 0:
        fails.append("crowd never in frame")
    if not any("referee_screen" in f for f in data["frames"]):
        fails.append("referee never in telemetry frames")

    match = meta.get("match", {})
    st = match.get("physics_self_test", {})
    m["physics_self_test"] = st
    if not st.get("pass"):
        fails.append(f"physics self-test not pass: {st}")
    events = match.get("physics_events", [])
    moves = [e for e in events if e["type"] == "move"]
    downs = [e for e in events if e["type"] == "down"]
    m["physics_moves"] = [(e["move"], e.get("attacker"),
                           e["velocity"]["label"],
                           e["velocity"]["impulse_scale"],
                           e["reversal"]["window"],
                           e["reversal"]["probability"],
                           e["reversal"]["success"],
                           e["attacker_tired"]["variant"],
                           e["defender_tired"]["variant"]) for e in moves]
    m["physics_downs"] = [(e["down_number"], e.get("defender"),
                           e["branch"]["branch"],
                           e["branch"]["origin"], e["down_dur_s"],
                           e["slide_applied_m"], e["yaw_applied_deg"],
                           e["surface"]) for e in downs]
    if [e["move"] for e in moves] != ["punch", "punch", "grapple",
                                      "throw", "combo", "grapple",
                                      "throw", "finisher"]:
        fails.append(f"physics move events {[e['move'] for e in moves]}")
    if [e.get("attacker") for e in moves] != [0, 0, 0, 0, 0, 0, 1, 0]:
        fails.append("physics attackers "
                     f"{[e.get('attacker') for e in moves]} != [0,0,0,0,0,0,1,0] "
                     "(Viper-attacker chokeslam missing)")
    if len(downs) != 3:
        fails.append(f"physics down events {len(downs)} != 3")
    if [e.get("defender") for e in downs] != [1, 0, 1]:
        fails.append("physics down defenders "
                     f"{[e.get('defender') for e in downs]} != [1,0,1]")
    if moves:
        punch_imp = moves[0]["velocity"]["impulse_scale"]
        throw_imp = moves[3]["velocity"]["impulse_scale"]
        if not punch_imp > throw_imp:
            fails.append(f"velocity variance: punch impulse {punch_imp} "
                         f"<= throw {throw_imp} (run vs walk approach)")
        grapple_rev = moves[2]["reversal"]
        if grapple_rev["window"] != "entry" or grapple_rev["probability"] <= 0 \
                or grapple_rev["success"]:
            fails.append(f"grapple reversal demo must be entry attempt "
                         f"p>0 failed: {grapple_rev}")
        throw3 = moves[-1]
        if throw3["move"] != "finisher" \
                or throw3["reversal"]["window"] != "committed" \
                or throw3["reversal"]["probability"] != 0 \
                or throw3["reversal"]["success"]:
            fails.append(f"finisher reversal must be committed p=0: "
                         f"{throw3['reversal']}")
        if not moves[0]["reversal"]["success"]:
            fails.append("first punch must be reversed by exact pair")
        if not moves[5]["reversal"]["success"]:
            fails.append("second grapple must be reversed by exact "
                         "Kick Reversal - Holding Foot pair (no escape)")
        for i, e in enumerate(moves):
            if i not in (0, 5) and e["reversal"]["success"]:
                fails.append(f"demo reversal must fail except punch#1/"
                             f"grapple#2: {e['move']} {e['reversal']}")
        # Defender tired is post-damage sell state, asserted on
        # down events below; move events carry pre-contact state.
        atk = throw3["attacker_tired"]
        if atk["variant"] != "FRESH" or not atk["pin_available"]:
            fails.append(f"attacker must be FRESH with pin legal: {atk}")
    if len(downs) == 3:
        branches = [e["branch"]["branch"] for e in downs]
        if len(set(branches)) < 2:
            fails.append(f"same chokeslam landed same branch every time: "
                         f"{branches} (no physics variance)")
        if downs[0]["defender_tired"] or downs[1]["defender_tired"] \
                or not downs[2]["defender_tired"]:
            fails.append(f"tired variance: downs tired="
                         f"{[e['defender_tired'] for e in downs]} "
                         f"(want FRESH,FRESH,TIRED)")
        b3 = downs[2]["branch"]
        if b3["origin"] != "CREATED" or downs[2]["slide_applied_m"] <= 0 \
                or downs[2]["yaw_applied_deg"] <= downs[0]["yaw_applied_deg"]:
            fails.append(f"final down must be created branch with "
                         f"slide+earned yaw beyond down1: {b3} "
                         f"slide={downs[2]['slide_applied_m']} "
                         f"yaw={downs[2]['yaw_applied_deg']}")
        if not downs[2]["down_dur_s"] > downs[0]["down_dur_s"]:
            fails.append("wrecked down not longer than fresh down")
        for e in downs:
            if e["branch"]["branch"] == "kip_up":
                fails.append("kip-up leaked into automatic pool")
            cf = e["slide_counterfactual_m"]
            if not cf["apron"] > cf["mat"] > cf["concrete"]:
                fails.append(f"surface slide order wrong: {cf}")
            if e["surface"] != "mat":
                fails.append(f"down surface {e['surface']} != mat")
    return {"pass": not fails, "fails": fails, "metrics": m}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry")
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    try:
        data = json.load(open(args.telemetry))
    except Exception as e:
        print(f"FAIL: cannot read {args.telemetry}: {e}")
        return 2
    result = evaluate(data)
    m = result["metrics"]
    print(f"{args.telemetry}: {'PASS' if result['pass'] else 'FAIL'} "
          f"crowd={m['visuals'].get('crowd_count')} "
          f"crowd_in_frame_max={m['crowd_in_frame_max']} "
          f"referee={m['visuals'].get('referee')} lights={m['lights']}")
    print("physics moves:", m["physics_moves"])
    print("physics downs:", m["physics_downs"])
    print("match gate metrics: frames=", m["match"]["frames"],
          "contact=", m["match"]["contact_min"],
          "stretch=[", m["match"]["stretch_min"], ",",
          m["match"]["stretch_max"], "] jump=", m["match"]["jump_m_max"],
          "cuff=", m["match"]["handcuff_runs"])
    for f in result["fails"]:
        print("  FAIL", f)
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
        print("json:", args.json_out)
    print("INTEGRATE GATE:", "PASS" if result["pass"] else "FAIL")
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
