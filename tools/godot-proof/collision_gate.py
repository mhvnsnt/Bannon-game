#!/usr/bin/env python3
"""Collision / facing / arm-volume gate (owner Dec 20 09:18-09:21:
no self-collision, arms twisted/folded/handcuffed into torso,
orbiting spin around invisible opponent, arms crushed/noodle -
gate must be EMPTY before proof; Iron Knuckle/Chokeslam good
segments untouched and used as calibration).

Measured every telemetry frame from world joints:
  self-collision  forearm/upperarm segment vs torso capsule axis
                  (hips->chest), wrist vs hips. Thresholds set from
                  the owner-good segments (punch forearm-torso min
                  0.170, upperarm 0.157; throw 0.178/0.161; grapple
                  0.163/0.158; reversal 0.146/0.150) with margin:
                  forearm >= 0.140, upperarm >= 0.145, wrist-hips
                  >= 0.150. Tombstone Lungblower measured 0.090/
                  0.092 and was reselected on this gate.
  body collision  torso axis vs torso axis >= 0.180 and head vs
                  torso >= 0.140, except pin/count/win where the
                  source cover contact is the move (reported, chest
                  on chest axis distance ~0.05-0.12 measured).
                  Grapple-reversal entry crossing measured 0.006
                  before the receiver-side orientation fix.
  cuff/twist/fold strict handcuff run < 4 (same definition as
                  match_gate), spine fold angle <= 55 deg (good
                  punch 42, finisher candidates measured to 51).
  arm volume      upperarm/forearm segment length vs bind within
                  [0.97, 1.03] every frame (crush/stretch proxy;
                  mesh weights/helper audit is in the lane report).
  facing/orbit    player free-play facing dot direction-to-opponent
                  >= 0.5 after the faceoff blend (1.3 s into free;
                  strafing/circling is game locomotion, facing away
                  from the opponent is drift); paired pelvis rel-x
                  sign flip while separation < 0.30 m = orbit fail.
Usage: collision_gate.py telemetry.json [--json out.json]
Exit 0 PASS (empty), 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from route_gate import pos, dist, sub, dot, norm

COVER = ("pin", "count", "win")
PAIRED = ("reversal", "punch", "grapple", "throw", "combo",
          "grapple_rev", "finisher", "pin", "count")


def ptseg(p, a, b):
    ab = sub(b, a)
    t = max(0.0, min(1.0, dot(sub(p, a), ab) / max(1e-9, dot(ab, ab))))
    c = tuple(a[i] + ab[i] * t for i in range(3))
    return dist(p, c)


def segseg(p1, p2, q1, q2):
    best = 9.0
    for i in range(11):
        p = tuple(p1[j] + (p2[j] - p1[j]) * i / 10 for j in range(3))
        best = min(best, ptseg(p, q1, q2))
        q = tuple(q1[j] + (q2[j] - q1[j]) * i / 10 for j in range(3))
        best = min(best, ptseg(q, p1, p2))
    return best


def facing(j):
    lat = sub(pos(j, "J_Shoulder_L"), pos(j, "J_Shoulder_R"))
    lat = (lat[0], 0.0, lat[2])
    ln = norm(lat)
    if ln < 1e-6:
        return (0.0, 0.0, 1.0)
    lat = tuple(v / ln for v in lat)
    fwd = (lat[2], 0.0, -lat[0])
    toe_dir = tuple(
        (pos(j, "J_Toe_L")[i] + pos(j, "J_Toe_R")[i]
         - pos(j, "J_Foot_L")[i] - pos(j, "J_Foot_R")[i]) / 2
        for i in range(3))
    if dot(fwd, toe_dir) < 0:
        fwd = tuple(-v for v in fwd)
    return fwd


def evaluate(data):
    frames = data["frames"]
    bind = data["meta"]["bind_lengths"]
    fails = []
    m = {"forearm_torso_min": 9.0, "upperarm_torso_min": 9.0,
         "wrist_hips_min": 9.0, "torso_torso_min": 9.0,
         "head_torso_min": 9.0, "cover_torso_torso_min": 9.0,
         "spine_fold_max_deg": 0.0, "arm_stretch_min": 9.0,
         "arm_stretch_max": 0.0, "free_facing_dot_min": 9.0,
         "orbit_flips": 0, "cuff_runs": [0, 0]}
    worst = {}
    cuff_cur = [0, 0]
    prev = None
    prev_rel_sign = {}
    seg_run = 0
    prev_seg = None
    for fr in frames:
        seg = fr["segment"]
        seg_run = seg_run + 1 if seg == prev_seg else 0
        prev_seg = seg
        for k, f in enumerate(fr["fighters"]):
            j = f["joints"]
            P = lambda n: pos(j, n)  # noqa: E731
            torso = (P("J_Hips"), P("J_Chest"))
            for side in "LR":
                v = segseg(P(f"J_Elbow_{side}"), P(f"J_Wrist_{side}"), *torso)
                if v < m["forearm_torso_min"]:
                    m["forearm_torso_min"] = v
                    worst["forearm_torso"] = f"f{fr['frame']} {seg} fighter{k} {side}"
                v = segseg(P(f"J_Shoulder_{side}"), P(f"J_Elbow_{side}"), *torso)
                if v < m["upperarm_torso_min"]:
                    m["upperarm_torso_min"] = v
                    worst["upperarm_torso"] = f"f{fr['frame']} {seg} fighter{k} {side}"
                m["wrist_hips_min"] = min(m["wrist_hips_min"],
                                          dist(P(f"J_Wrist_{side}"), P("J_Hips")))
                for a, b in ((f"J_Shoulder_{side}", f"J_Elbow_{side}"),
                             (f"J_Elbow_{side}", f"J_Wrist_{side}")):
                    key = f"{a}->{b}"
                    if key in bind and bind[key] > 0:
                        r = dist(P(a), P(b)) / bind[key]
                        m["arm_stretch_min"] = min(m["arm_stretch_min"], r)
                        m["arm_stretch_max"] = max(m["arm_stretch_max"], r)
            v1 = sub(P("J_Spine1"), P("J_Hips"))
            v2 = sub(P("J_Chest"), P("J_Spine1"))
            ang = math.degrees(math.acos(max(-1.0, min(1.0,
                dot(v1, v2) / max(1e-9, norm(v1) * norm(v2))))))
            m["spine_fold_max_deg"] = max(m["spine_fold_max_deg"], ang)
            # strict handcuff, same definition as match_gate
            ch = P("J_Chest")
            lat = sub(P("J_Shoulder_L"), P("J_Shoulder_R"))
            lat = (lat[0], 0.0, lat[2])
            ln = norm(lat)
            if ln > 1e-6:
                lat = tuple(v / ln for v in lat)
                fwd = facing(j)
                wl, wr = P("J_Wrist_L"), P("J_Wrist_R")
                fc = lambda q: dot(sub(q, ch), fwd)  # noqa: E731
                lc = lambda q: dot(sub(q, ch), lat)  # noqa: E731
                cuff = (fc(wl) < -0.02 and fc(wr) < -0.02
                        and wl[1] < ch[1] - 0.15 and wr[1] < ch[1] - 0.15
                        and (((lc(wl) < 0.02 and lc(wr) > -0.02))
                             or (dist(wl, wr) < 0.25 and abs(lc(wl)) < 0.15
                                 and abs(lc(wr)) < 0.15)))
                cuff_cur[k] = cuff_cur[k] + 1 if cuff else 0
                m["cuff_runs"][k] = max(m["cuff_runs"][k], cuff_cur[k])
            if seg == "free" and k == 0 and seg_run > 39:
                opp = pos(fr["fighters"][1]["joints"], "J_Hips")
                to_opp = sub(opp, P("J_Hips"))
                to_opp = (to_opp[0], 0.0, to_opp[2])
                if norm(to_opp) > 0.3:
                    d = dot(facing(j),
                            tuple(v / norm(to_opp) for v in to_opp))
                    if d < m["free_facing_dot_min"]:
                        m["free_facing_dot_min"] = d
                        worst["free_facing"] = f"f{fr['frame']} fighter{k}"
        a, b = fr["fighters"][0]["joints"], fr["fighters"][1]["joints"]
        tt = segseg(pos(a, "J_Hips"), pos(a, "J_Chest"),
                    pos(b, "J_Hips"), pos(b, "J_Chest"))
        ht = min(ptseg(pos(a, "J_Head"), pos(b, "J_Hips"), pos(b, "J_Chest")),
                 ptseg(pos(b, "J_Head"), pos(a, "J_Hips"), pos(a, "J_Chest")))
        if seg in COVER:
            m["cover_torso_torso_min"] = min(m["cover_torso_torso_min"], tt)
        else:
            if tt < m["torso_torso_min"]:
                m["torso_torso_min"] = tt
                worst["torso_torso"] = f"f{fr['frame']} {seg}"
            if ht < m["head_torso_min"]:
                m["head_torso_min"] = ht
                worst["head_torso"] = f"f{fr['frame']} {seg}"
        if seg in PAIRED:
            rel = pos(a, "J_Hips")[0] - pos(b, "J_Hips")[0]
            sep = dist(pos(a, "J_Hips"), pos(b, "J_Hips"))
            sign = 1 if rel > 0.02 else (-1 if rel < -0.02 else 0)
            key = seg
            if sign and prev_rel_sign.get(key, sign) != sign and sep < 0.30:
                m["orbit_flips"] += 1
                worst.setdefault("orbit", f"f{fr['frame']} {seg} sep={sep:.3f}")
            if sign:
                prev_rel_sign[key] = sign
        prev = fr
    m = {k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()}
    m["worst"] = worst
    if m["forearm_torso_min"] < 0.140:
        fails.append(f"self-collision forearm-torso {m['forearm_torso_min']} < 0.140 at {worst.get('forearm_torso')}")
    if m["upperarm_torso_min"] < 0.145:
        fails.append(f"self-collision upperarm-torso {m['upperarm_torso_min']} < 0.145 at {worst.get('upperarm_torso')}")
    if m["wrist_hips_min"] < 0.150:
        fails.append(f"self-collision wrist-hips {m['wrist_hips_min']} < 0.150")
    if m["torso_torso_min"] < 0.180:
        fails.append(f"body-collision torso-torso {m['torso_torso_min']} < 0.180 at {worst.get('torso_torso')}")
    if m["head_torso_min"] < 0.140:
        fails.append(f"body-collision head-torso {m['head_torso_min']} < 0.140 at {worst.get('head_torso')}")
    if max(m["cuff_runs"]) >= 4:
        fails.append(f"handcuff runs {m['cuff_runs']} >= 4")
    if m["spine_fold_max_deg"] > 55.0:
        fails.append(f"spine fold {m['spine_fold_max_deg']} > 55 deg")
    if m["arm_stretch_min"] < 0.97 or m["arm_stretch_max"] > 1.03:
        fails.append(f"arm volume stretch [{m['arm_stretch_min']},{m['arm_stretch_max']}] outside [0.97,1.03]")
    if m["free_facing_dot_min"] < 0.5:
        fails.append(f"facing: free facing dot to-opponent {m['free_facing_dot_min']} < 0.5 at {worst.get('free_facing')}")
    if m["orbit_flips"] > 0:
        fails.append(f"orbit: {m['orbit_flips']} pelvis side flips at sep<0.30, first {worst.get('orbit')}")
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
    print(f"{args.telemetry}: {'PASS' if result['pass'] else 'FAIL'} "
          f"metrics={result['metrics']}")
    for f in result["fails"]:
        print("  FAIL", f)
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
    print("COLLISION GATE:", "PASS" if result["pass"] else "FAIL")
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
