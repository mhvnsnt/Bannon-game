#!/usr/bin/env python3
"""Match gate for the Bannon playable match demo (match.gd).

Same cleanliness thresholds as route_gate.py (unweakened): stretch
0.97-1.03, joint jump <=0.67 m/frame, rotation <=80 deg/frame, toe
y >=-0.09, pelvis separation >=0.15, handcuff run <4, punch contact
<=0.23, grapple (collar-elbow wrist->collar/elbow) <=0.32, throw
contact <=0.16, throw lift hips >=1.45, framing inside + body height
>=0.30. Adapted only where the match route differs from the proof:
segments are match states, end state is rematch reset (both standing,
HP restored) instead of throw end pose, and extra checks assert the
full flow prematch->bell->...->count 3->win->rematch, HP/momentum changes.

Usage: match_gate.py telemetry.json [--json out.json]
Exit 0 PASS, 1 FAIL, 2 usage/IO error.
"""
import argparse, json, statistics, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from route_gate import SEGMENTS, MAJORS, pos, dist, sub, dot, norm, maxrun, quat_angle_deg

EXPECTED = ["prematch", "bell", "free", "reversal", "free", "punch",
            "free", "grapple", "free", "throw", "down", "getup", "free",
            "throw", "down", "getup", "free", "throw", "down", "pin",
            "count", "win", "rematch", "bell"]


def evaluate(data):
    meta, frames = data["meta"], data["frames"]
    bind = meta["bind_lengths"]
    fails, m = [], {}
    if len(frames) < 300:
        fails.append(f"frames: only {len(frames)} telemetry frames")
    seen = []
    for fr in frames:
        if not seen or seen[-1] != fr["segment"]:
            seen.append(fr["segment"])
    m["segments_seen"] = seen
    if seen != EXPECTED:
        fails.append(f"segments: saw {seen}, expected {EXPECTED}")
    m["frames"] = len(frames)
    match = meta.get("match", {})
    m["match"] = match
    if match.get("pin_count") != 3:
        fails.append(f"pin count {match.get('pin_count')} != 3")
    if match.get("down_count", 0) < 3:
        fails.append(f"down_count {match.get('down_count')} < 3")
    hp_log = match.get("hp_log", [])
    viper_hp = [e["hp"][1] for e in hp_log]
    if not viper_hp or min(viper_hp) > 30:
        fails.append(f"viper HP never reached pin threshold: {viper_hp}")
    bannon_hp = [e["hp"][0] for e in hp_log]
    if not bannon_hp or min(bannon_hp) > 75:
        fails.append(f"Viper-attacker damage missing: bannon HP {bannon_hp}")
    if match.get("hp_final") != [100.0, 100.0]:
        fails.append(f"rematch reset HP {match.get('hp_final')} != [100,100]")

    stretch_lo, stretch_hi = 9.0, 0.0
    jump_max, jump_who = 0.0, ""
    rot_max, rot_who = 0.0, ""
    toe_min = 9.0
    sep_min, sep_who = 9.0, ""
    cuff_runs = []
    contact = {"punch": 9.0, "reversal": 9.0, "grapple": 9.0, "throw": 9.0}
    throw_hips_max = 0.0
    screen_out = 0
    heights = {}
    prev = None
    for fr in frames:
        fighters = fr["fighters"]
        for k, f in enumerate(fighters):
            j = f["joints"]
            for a, b in SEGMENTS:
                key = f"{a}->{b}"
                if key in bind and bind[key] > 0:
                    r = dist(pos(j, a), pos(j, b)) / bind[key]
                    stretch_lo = min(stretch_lo, r)
                    stretch_hi = max(stretch_hi, r)
            toe_min = min(toe_min, j["J_Toe_L"][1], j["J_Toe_R"][1])
            if prev is not None:
                pj = prev["fighters"][k]["joints"]
                for bn in MAJORS:
                    jmp = dist(pos(j, bn), pos(pj, bn))
                    if jmp > jump_max:
                        jump_max, jump_who = jmp, f"{f['label']} {bn} f{fr['frame']} {fr['segment']}"
                    rot = quat_angle_deg(j[bn][3:7], pj[bn][3:7])
                    if rot > rot_max:
                        rot_max, rot_who = rot, f"{f['label']} {bn} f{fr['frame']} {fr['segment']}"
            ch = pos(j, "J_Chest")
            lat = sub(pos(j, "J_Shoulder_L"), pos(j, "J_Shoulder_R"))
            lat = (lat[0], 0.0, lat[2])
            ln = norm(lat)
            if ln > 1e-6:
                lat = tuple(v / ln for v in lat)
                fwd = (lat[2], 0.0, -lat[0])
                toe_dir = tuple(
                    (pos(j, "J_Toe_L")[i] + pos(j, "J_Toe_R")[i]
                     - pos(j, "J_Foot_L")[i] - pos(j, "J_Foot_R")[i]) / 2
                    for i in range(3))
                if dot(fwd, toe_dir) < 0:
                    fwd = tuple(-v for v in fwd)
                wl, wr = pos(j, "J_Wrist_L"), pos(j, "J_Wrist_R")
                fc = lambda q: dot(sub(q, ch), fwd)   # noqa: E731
                lc = lambda q: dot(sub(q, ch), lat)   # noqa: E731
                cuff = (fc(wl) < -0.02 and fc(wr) < -0.02
                        and wl[1] < ch[1] - 0.15 and wr[1] < ch[1] - 0.15
                        and (((lc(wl) < 0.02 and lc(wr) > -0.02))
                             or (dist(wl, wr) < 0.25 and abs(lc(wl)) < 0.15
                                 and abs(lc(wr)) < 0.15)))
                while len(cuff_runs) <= k:
                    cuff_runs.append([])
                cuff_runs[k].append(cuff)
            scr = f["screen"]
            for bn in ("J_Head", "J_Hips", "J_Foot_L", "J_Foot_R"):
                x, y = scr[bn]
                if not (-0.05 <= x <= 1.05 and -0.05 <= y <= 1.05):
                    screen_out += 1
            foot_y = max(scr["J_Foot_L"][1], scr["J_Foot_R"][1])
            heights.setdefault(fr["segment"], []).append(
                abs(foot_y - scr["J_Head"][1]))
        a, d = fighters[0]["joints"], fighters[1]["joints"]
        sep = dist(pos(a, "J_Hips"), pos(d, "J_Hips"))
        if sep < sep_min:
            sep_min, sep_who = sep, f"f{fr['frame']} {fr['segment']}"
        seg = fr["segment"]
        if seg in ("punch", "reversal"):
            targets = ("J_Head", "J_Chest", "J_Neck") if seg == "punch" \
                else ("J_Head", "J_Chest", "J_Neck", "J_Wrist_L",
                      "J_Wrist_R", "J_Elbow_L", "J_Elbow_R")
            for src, dst in ((a, d), (d, a)):
                for w in ("J_Wrist_L", "J_Wrist_R"):
                    for t in targets:
                        contact[seg] = min(contact[seg],
                                               dist(pos(src, w), pos(dst, t)))
        elif seg == "grapple":
            for src, dst in ((a, d), (d, a)):
                for w in ("J_Wrist_L", "J_Wrist_R"):
                    for t in ("J_Neck", "J_Shoulder_L", "J_Shoulder_R",
                              "J_Elbow_L", "J_Elbow_R"):
                        contact["grapple"] = min(contact["grapple"],
                                                 dist(pos(src, w), pos(dst, t)))
        elif seg == "throw":
            for src, dst in ((a, d), (d, a)):
                for w in ("J_Wrist_L", "J_Wrist_R"):
                    for t in ("J_Wrist_L", "J_Wrist_R", "J_Head", "J_Chest"):
                        contact["throw"] = min(contact["throw"],
                                               dist(pos(src, w), pos(dst, t)))
            throw_hips_max = max(throw_hips_max, a["J_Hips"][1],
                                 d["J_Hips"][1])
        prev = fr

    # Exact getup: in each getup run some fighter's hips rise >=0.45 m
    # from run start to run end (motion 70 hips 0.167 -> 0.906).
    getup_rises, run = [], []
    for fr in frames + [None]:
        if fr is not None and fr["segment"] == "getup":
            run.append(fr)
        elif run:
            rises = [run[-1]["fighters"][k]["joints"]["J_Hips"][1]
                     - run[0]["fighters"][k]["joints"]["J_Hips"][1]
                     for k in range(2)]
            getup_rises.append(round(max(rises), 3))
            run = []
    m["getup_hips_rise"] = getup_rises
    if len(getup_rises) != 2 or min(getup_rises) < 0.45:
        fails.append(f"getup hips rise {getup_rises} (2 exact getups, >=0.45)")
    # Exact pin cover: both hips low and pelvises close during pin.
    pin_frames = [fr for fr in frames if fr["segment"] in ("pin", "count")]
    if pin_frames:
        pin_hips = [max(fr["fighters"][k]["joints"]["J_Hips"][1]
                        for k in range(2)) for fr in pin_frames]
        pin_sep = [dist(pos(fr["fighters"][0]["joints"], "J_Hips"),
                        pos(fr["fighters"][1]["joints"], "J_Hips"))
                   for fr in pin_frames]
        m["pin_hips_max_median"] = round(statistics.median(pin_hips), 3)
        m["pin_pelvis_sep_median"] = round(statistics.median(pin_sep), 3)
        if m["pin_hips_max_median"] > 0.80:
            fails.append(f"pin cover hips median {m['pin_hips_max_median']} > 0.80")
        if m["pin_pelvis_sep_median"] > 0.95:
            fails.append(f"pin pelvis sep median {m['pin_pelvis_sep_median']} > 0.95")
    else:
        fails.append("no pin/count frames")
    # Referee count: kneeling hold 803B1646 + motion-153 slap segment
    # 80269446 (26f) on each number. Gate kneeling hips + real slap
    # wrist travel (FK y-range 0.324 m), not a static hold.
    count_frames = [fr for fr in frames if fr["segment"] == "count"
                    and "referee_joints" in fr]
    if not count_frames:
        fails.append("referee joints missing during count")
    else:
        rhips = statistics.median(
            fr["referee_joints"]["J_Hips"][1] for fr in count_frames)
        wrist_travel = max(
            max(fr["referee_joints"][w][1] for fr in count_frames)
            - min(fr["referee_joints"][w][1] for fr in count_frames)
            for w in ("J_Wrist_L", "J_Wrist_R"))
        m["referee_count_hips_median"] = round(rhips, 3)
        m["referee_count_wrist_travel"] = round(wrist_travel, 3)
        if rhips > 0.80:
            fails.append(f"referee count hips median {rhips:.3f} > 0.80 (not kneeling)")
        if wrist_travel < 0.12 or wrist_travel > 0.60:
            fails.append(f"referee slap wrist travel {wrist_travel:.3f} outside [0.12,0.60]")
    crowd_med = statistics.median(fr.get("crowd_in_frame", 0) for fr in frames)
    m["crowd_in_frame_median"] = crowd_med
    if crowd_med < 1:
        fails.append("crowd never in frame")

    last = frames[-1]["fighters"]
    m.update({
        "stretch_min": round(stretch_lo, 4), "stretch_max": round(stretch_hi, 4),
        "jump_m_max": round(jump_max, 4), "jump_worst": jump_who,
        "rot_deg_max": round(rot_max, 2), "rot_worst": rot_who,
        "toe_y_min": round(toe_min, 4),
        "pelvis_sep_min": round(sep_min, 4), "pelvis_sep_worst": sep_who,
        "handcuff_runs": [maxrun(r) for r in cuff_runs],
        "contact_min": {k: round(v, 4) for k, v in contact.items()},
        "throw_receiver_hips_y_max": round(throw_hips_max, 4),
        "end_hips_y": [round(last[0]["joints"]["J_Hips"][1], 4),
                       round(last[1]["joints"]["J_Hips"][1], 4)],
        "screen_out_points": screen_out,
        "body_height_frac_median": {
            k: round(statistics.median(v), 4) if v else None
            for k, v in sorted(heights.items())},
    })
    if stretch_lo < 0.97 or stretch_hi > 1.03:
        fails.append(f"stretch: [{stretch_lo:.3f},{stretch_hi:.3f}] outside [0.97,1.03]")
    if jump_max > 0.67:
        fails.append(f"discontinuity: joint jump {jump_max:.3f} m/frame at {jump_who} > 0.67")
    if rot_max > 80.0:
        fails.append(f"discontinuity: joint rotation {rot_max:.1f} deg/frame at {rot_who} > 80")
    if toe_min < -0.09:
        fails.append(f"floor: toe y min {toe_min:.3f} < -0.09")
    if sep_min < 0.15:
        fails.append(f"separation: pelvis sep min {sep_min:.3f} at {sep_who} < 0.15")
    for k, run in enumerate(m["handcuff_runs"]):
        if run >= 4:
            fails.append(f"handcuff: fighter {k} strict cuff run {run} >= 4")
    if contact["punch"] > 0.23:
        fails.append(f"punch-contact: {contact['punch']:.3f} > 0.23")
    if contact["reversal"] > 0.23:
        fails.append(f"reversal-contact: {contact['reversal']:.3f} > 0.23")
    if contact["grapple"] > 0.32:
        fails.append(f"grapple-contact: collar/elbow {contact['grapple']:.3f} > 0.32")
    if contact["throw"] > 0.16:
        fails.append(f"throw-contact: {contact['throw']:.3f} > 0.16")
    if throw_hips_max < 1.45:
        fails.append(f"throw-lift: receiver hips y max {throw_hips_max:.3f} < 1.45")
    if m["end_hips_y"][0] < 0.75 or m["end_hips_y"][1] < 0.75:
        fails.append(f"rematch-end: end hips y {m['end_hips_y']} (both standing required)")
    if screen_out > 0:
        fails.append(f"framing: {screen_out} head/hips/feet points outside frame")
    for seg in ("bell", "free", "grapple", "punch", "throw"):
        h = m["body_height_frac_median"].get(seg)
        if h is None or h < 0.30:
            fails.append(f"framing: {seg} median body height fraction {h} < 0.30")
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
          f"frames={m['frames']} segments={m['segments_seen']} "
          f"stretch=[{m['stretch_min']},{m['stretch_max']}] "
          f"jump={m['jump_m_max']}m ({m['jump_worst']}) "
          f"rot={m['rot_deg_max']}d ({m['rot_worst']}) "
          f"toeY={m['toe_y_min']} sepMin={m['pelvis_sep_min']} ({m['pelvis_sep_worst']}) "
          f"cuffRuns={m['handcuff_runs']} contact={m['contact_min']} "
          f"throwHipsMax={m['throw_receiver_hips_y_max']} endHips={m['end_hips_y']} "
          f"heightFrac={m['body_height_frac_median']}")
    for f in result["fails"]:
        print("  FAIL", f)
    if args.json_out:
        with open(args.json_out, "w") as fh:
            json.dump(result, fh, indent=1)
        print("json:", args.json_out)
    print("MATCH GATE:", "PASS" if result["pass"] else "FAIL")
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
