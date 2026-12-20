#!/usr/bin/env python3
"""Route gate for the Bannon Godot fighting-clean proof.

Reads per-rendered-frame telemetry exported by tools/godot-proof/main.gd
(major-joint world positions/quaternions + screen framing for both
fighters) and gates EVERY frame of the actual route, including segment
crossfades and node placement:

  stretch       major segment lengths vs bind (0.97-1.03)
  discontinuity joint position jump + world-rotation delta per 1/60 frame
  handcuff      strict both-wrists-behind-chest-centre sustained run
  floor         toe world Y (ground offset applied in scene)
  separation    pelvis separation (no pass-through / overlap)
  contact       punch wrist->head/chest/neck, grapple wrist->collar/elbow,
                throw wrist->wrist/head/chest minima inside their segments
  throw         receiver lift + down end state, attacker standing end
  framing       head/hips/feet screen position + body height fraction
  visuals       referee present + head in frame, crowd count/in-frame,
                arena flat-mesh count vs 0 baseline (no procedural
                regression; shell textures not held, counted not hidden),
                single-owner light rig present in telemetry

Usage:
  route_gate.py telemetry.json [--json out.json]
  route_gate.py run1.json run2.json run3.json --compare [--json out.json]
Exit 0 PASS, 1 FAIL, 2 usage/IO error.
"""
import argparse, hashlib, json, math, statistics, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from orbit_gate import evaluate as orbit_evaluate  # 60 Hz orbit audit

SEGMENTS = [("J_Hips", "J_Spine1"), ("J_Spine1", "J_Chest"),
            ("J_Chest", "J_Neck"), ("J_Neck", "J_Head"),
            ("J_Shoulder_L", "J_Elbow_L"), ("J_Elbow_L", "J_Wrist_L"),
            ("J_Shoulder_R", "J_Elbow_R"), ("J_Elbow_R", "J_Wrist_R"),
            ("J_Leg_L", "J_Knee_L"), ("J_Knee_L", "J_Foot_L"),
            ("J_Leg_R", "J_Knee_R"), ("J_Knee_R", "J_Foot_R")]
MAJORS = ["J_Hips", "J_Spine1", "J_Chest", "J_Neck", "J_Head",
          "J_Shoulder_L", "J_Elbow_L", "J_Wrist_L", "J_Shoulder_R",
          "J_Elbow_R", "J_Wrist_R", "J_Leg_L", "J_Knee_L", "J_Foot_L",
          "J_Toe_L", "J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]


def pos(joints, name):
    v = joints[name]
    return (v[0], v[1], v[2])


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(3)))


def sub(a, b):
    return tuple(a[i] - b[i] for i in range(3))


def dot(a, b):
    return sum(a[i] * b[i] for i in range(3))


def norm(a):
    return math.sqrt(dot(a, a))


def maxrun(flags):
    best = cur = 0
    for f in flags:
        cur = cur + 1 if f else 0
        best = max(best, cur)
    return best


def quat_angle_deg(a, b):
    d = abs(sum(a[i] * b[i] for i in range(4)))
    return math.degrees(2 * math.acos(max(-1.0, min(1.0, d))))


def evaluate(data):
    meta, frames = data["meta"], data["frames"]
    bind = meta["bind_lengths"]
    fails, m = [], {}
    if len(frames) < 100:
        fails.append(f"frames: only {len(frames)} telemetry frames")
    route_names = [s["name"] for s in meta["route"]]
    seen = []
    for fr in frames:
        if not seen or seen[-1] != fr["segment"]:
            seen.append(fr["segment"])
    m["segments_seen"] = seen
    if seen != route_names:
        fails.append(f"segments: saw {seen}, route is {route_names}")
    m["frames"] = len(frames)
    m["duration"] = meta["duration"]

    stretch_lo, stretch_hi = 9.0, 0.0
    jump_max, jump_who = 0.0, ""
    rot_max, rot_who = 0.0, ""
    toe_min = 9.0
    sep_min, sep_who = 9.0, ""
    cuff_runs = []
    contact = {"punch": 9.0, "grapple": 9.0, "throw": 9.0}
    throw_hips_max = 0.0
    screen_out = 0
    heights = {name: [] for name in route_names}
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
                        jump_max, jump_who = jmp, f"{f['label']} {bn} f{fr['frame']}"
                    rot = quat_angle_deg(j[bn][3:7], pj[bn][3:7])
                    if rot > rot_max:
                        rot_max, rot_who = rot, f"{f['label']} {bn} f{fr['frame']}"
            # strict handcuff: both wrists behind chest plane, centred,
            # below chest (same definition family as cleanliness gate)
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
            # framing: head/hips/feet inside frame, body height fraction
            scr = f["screen"]
            for bn in ("J_Head", "J_Hips", "J_Foot_L", "J_Foot_R"):
                x, y = scr[bn]
                if not (-0.05 <= x <= 1.05 and -0.05 <= y <= 1.05):
                    screen_out += 1
            foot_y = max(scr["J_Foot_L"][1], scr["J_Foot_R"][1])
            heights[fr["segment"]].append(abs(foot_y - scr["J_Head"][1]))
        a, d = fighters[0]["joints"], fighters[1]["joints"]
        sep = dist(pos(a, "J_Hips"), pos(d, "J_Hips"))
        if sep < sep_min:
            sep_min, sep_who = sep, f"f{fr['frame']} {fr['segment']}"
        seg = fr["segment"]
        if seg == "punch":
            for w in ("J_Wrist_L", "J_Wrist_R"):
                for t in ("J_Head", "J_Chest", "J_Neck"):
                    contact["punch"] = min(contact["punch"],
                                           dist(pos(a, w), pos(d, t)))
        elif seg == "grapple":
            # Collar-and-elbow tie-up (motion 101 pair): gate measured
            # wrist->collar (neck/shoulder) and wrist->elbow engagement
            # in BOTH directions; source FK minima 0.33/0.25 m.
            for src, dst in ((a, d), (d, a)):
                for w in ("J_Wrist_L", "J_Wrist_R"):
                    for t in ("J_Neck", "J_Shoulder_L", "J_Shoulder_R",
                              "J_Elbow_L", "J_Elbow_R"):
                        contact["grapple"] = min(contact["grapple"],
                                                 dist(pos(src, w), pos(dst, t)))
        elif seg == "throw":
            for w in ("J_Wrist_L", "J_Wrist_R"):
                for t in ("J_Wrist_L", "J_Wrist_R", "J_Head", "J_Chest"):
                    contact["throw"] = min(contact["throw"],
                                           dist(pos(a, w), pos(d, t)))
            throw_hips_max = max(throw_hips_max, d["J_Hips"][1])
        prev = fr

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
            for k, v in heights.items()},
    })
    if stretch_lo < 0.97 or stretch_hi > 1.03:
        fails.append(f"stretch: [{stretch_lo:.3f},{stretch_hi:.3f}] outside [0.97,1.03]")
    if jump_max > 0.67:
        fails.append(f"discontinuity: joint jump {jump_max:.3f} m/frame at {jump_who} > 0.67 (20 m/s source-slam bound)")
    if rot_max > 80.0:
        fails.append(f"discontinuity: joint rotation {rot_max:.1f} deg/frame at {rot_who} > 80")
    if toe_min < -0.09:
        fails.append(f"floor: toe y min {toe_min:.3f} < -0.09")
    if sep_min < 0.15:
        fails.append(f"separation: pelvis sep min {sep_min:.3f} at {sep_who} < 0.15 (pass-through)")
    for k, run in enumerate(m["handcuff_runs"]):
        if run >= 4:
            fails.append(f"handcuff: fighter {k} strict cuff run {run} rendered frames >= 4")
    if contact["punch"] > 0.23:
        fails.append(f"punch-contact: wrist->head/chest/neck min {contact['punch']:.3f} > 0.23 (whiff)")
    if contact["grapple"] > 0.32:
        fails.append(f"grapple-contact: wrist->collar/elbow min {contact['grapple']:.3f} > 0.32 (source FK min 0.25)")
    if contact["throw"] > 0.16:
        fails.append(f"throw-contact: wrist->wrist/head/chest min {contact['throw']:.3f} > 0.16")
    if throw_hips_max < 1.45:
        fails.append(f"throw-lift: receiver hips y max {throw_hips_max:.3f} < 1.45")
    if m["end_hips_y"][0] < 0.75 or m["end_hips_y"][1] > 0.40:
        fails.append(f"throw-end: end hips y {m['end_hips_y']} (attacker up / receiver down required)")
    if screen_out > 0:
        fails.append(f"framing: {screen_out} head/hips/feet points outside frame")
    for seg in ("idle", "grapple", "punch", "throw"):
        h = m["body_height_frac_median"].get(seg)
        if h is None or h < 0.30:
            fails.append(f"framing: {seg} median body height fraction {h} < 0.30 (bodies not large)")
    # visuals lane Dec 20: crowd/referee/arena/lighting, fail loud
    vis = meta.get("visuals")
    if not vis:
        fails.append("visuals: meta.visuals missing (crowd/referee not wired)")
        m["visuals"] = None
    else:
        ref_in = [1 if (0 <= fr.get("referee_screen", [-1, -1])[0] <= 1
                        and 0 <= fr.get("referee_screen", [-1, -1])[1] <= 1)
                  else 0 for fr in frames]
        crowd_in = [fr.get("crowd_in_frame", 0) for fr in frames]
        m["visuals"] = {
            "referee": vis.get("referee"),
            "referee_in_frame_frac": round(sum(ref_in) / len(ref_in), 4),
            "crowd_count": vis.get("crowd_count"),
            "crowd_variants": len(vis.get("crowd_variants", [])),
            "crowd_in_frame_median": statistics.median(crowd_in),
            "crowd_in_frame_min": min(crowd_in),
            "arena_meshes": vis.get("arena_meshes"),
            "arena_flat": vis.get("arena_flat"),
            "arena_hidden_dup": vis.get("arena_hidden"),
            "lights": vis.get("lights"),
        }
        if not vis.get("referee"):
            fails.append("visuals: referee missing")
        if m["visuals"]["referee_in_frame_frac"] < 0.90:
            fails.append(f"visuals: referee in-frame frac {m['visuals']['referee_in_frame_frac']} < 0.90")
        if (vis.get("crowd_count") or 0) < 40:
            fails.append(f"visuals: crowd count {vis.get('crowd_count')} < 40")
        if m["visuals"]["crowd_in_frame_median"] < 10:
            fails.append(f"visuals: crowd in-frame median {m['visuals']['crowd_in_frame_median']} < 10")
        if (vis.get("arena_flat") or 0) != 0:
            fails.append(f"visuals: arena flat meshes {vis.get('arena_flat')} != 0 (textured bf01 shell regression)")
        if (vis.get("arena_meshes") or 0) != 94:
            fails.append(f"visuals: arena visible meshes {vis.get('arena_meshes')} != 94")
        if len(vis.get("crowd_variants", [])) < 12:
            fails.append("visuals: crowd variants < 12")
        if vis.get("barricade_meshes") != 24:
            fails.append(f"visuals: barricade meshes {vis.get('barricade_meshes')} != 24")
        if (vis.get("seats") or {}).get("count") != vis.get("crowd_count"):
            fails.append(f"visuals: seats {vis.get('seats')} != crowd")
        if len(vis.get("lights", [])) != 5:
            fails.append("visuals: single-owner light rig not exported (5 entries required)")
    # Orbit / invisible-pole audit, every frame at 60 Hz
    # (owner Dec 20 14:44): facing/orbit/yaw-spin/blend-slide/
    # camera-orbit, empty or FAIL.  See orbit_gate.py.
    ofails, om = orbit_evaluate(data)
    m["orbit"] = {k: om[k] for k in (
        "fps", "yaw_rate_max_deg_s", "camera_azimuth_swing_deg",
        "blend_worst_travel_m", "blend_worst_chord_dev_m")}
    fails.extend("orbit: " + f for f in ofails)
    return {"pass": not fails, "fails": fails, "metrics": m}


def canonical_hash(data):
    blob = json.dumps(data["frames"], sort_keys=True,
                      separators=(",", ":")).encode()
    return hashlib.sha256(blob).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry", nargs="+")
    ap.add_argument("--compare", action="store_true",
                    help="require identical frame telemetry across runs")
    ap.add_argument("--json", dest="json_out")
    args = ap.parse_args()
    runs = []
    for path in args.telemetry:
        try:
            data = json.load(open(path))
        except Exception as e:
            print(f"FAIL: cannot read {path}: {e}")
            return 2
        result = evaluate(data)
        result["telemetry"] = path
        result["frames_sha256"] = canonical_hash(data)
        runs.append(result)
        m = result["metrics"]
        print(f"{path}: {'PASS' if result['pass'] else 'FAIL'} "
              f"frames={m['frames']} stretch=[{m['stretch_min']},{m['stretch_max']}] "
              f"jump={m['jump_m_max']}m rot={m['rot_deg_max']}d "
              f"toeY={m['toe_y_min']} sepMin={m['pelvis_sep_min']} "
              f"cuffRuns={m['handcuff_runs']} contact={m['contact_min']} "
              f"throwHipsMax={m['throw_receiver_hips_y_max']} endHips={m['end_hips_y']} "
              f"heightFrac={m['body_height_frac_median']} visuals={m.get('visuals')} sha={result['frames_sha256'][:16]}")
        for f in result["fails"]:
            print("  FAIL", f)
    ok = all(r["pass"] for r in runs)
    reproducible = None
    if args.compare:
        hashes = {r["frames_sha256"] for r in runs}
        reproducible = len(hashes) == 1 and len(runs) >= 3
        print(f"reproducible: {len(runs)} runs, {len(hashes)} distinct frame hashes "
              f"-> {'PASS' if reproducible else 'FAIL'}")
        ok = ok and reproducible
    report = {"pass": ok, "reproducible": reproducible, "runs": runs}
    if args.json_out:
        with open(args.json_out, "w") as f:
            json.dump(report, f, indent=1)
        print("json:", args.json_out)
    print("ROUTE GATE:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
