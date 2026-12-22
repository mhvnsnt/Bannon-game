#!/usr/bin/env python3
"""Orbit / invisible-pole gate (owner Dec 20 09:20 + 14:44, OURS).

Why this gate exists: the previous facing/orbit check in
collision_gate.py only measured segments free/bell, excluded blend
frames, used a 60-degree facing tolerance (dot < 0.5) at 30 Hz, and
allowed 4 deg/frame (=120 deg/s) of angular travel around the
opponent for 5 frames.  The route proof segments (idle/grapple/
reset/punch/throw/hold) were never measured at all, and
main.gd exported blend_alpha=[1,1] always, so blends were invisible.
The owner still saw orbiting under that gate; it was mismeasuring.

This gate measures EVERY frame at the telemetry rate (60 Hz
required) for both fighters, per segment:

  facing    node yaw vs pelvis velocity, non-paired segments,
            speed > 0.35 m/s: dot < 0.85 (~31 deg) for >= 3
            consecutive frames (50 ms) FAIL.  Blends included:
            blend travel is where the slide/orbit lived.
  orbit     pelvis angular rate around the opponent, non-paired,
            radius > 0.45 m: > 25 deg/s for >= 6 frames FAIL;
            also total absolute angular travel > 40 deg inside one
            free/reset/bell/idle segment run at radius < 2.2 m FAIL
            (circling the opponent, however slowly).
  yaw rate  node yaw rate > 260 deg/s on any frame FAIL (own-axis
            turn cap is 240 deg/s; a 180-degree smoothstep blend
            peaks near 770 deg/s and reads as a spin).
  blend     pelvis deviation from the straight chord between blend
            start/end pelvis (XZ) > 0.06 m FAIL (pelvis anchor
            drift / yaw-arc travel); non-paired blend pelvis travel
            > 0.45 m FAIL (sliding reposition in idle pose must be
            locomotion or stay-in-place, never a glide).
  heading   pelvis velocity heading change > 90 deg/s sustained
            >= 6 frames at speed > 0.35 m/s, non-paired, FAIL
            (curved pursuit path around a pole).
  camera    broadcast camera azimuth swing > 6 deg total over the
            run (entrance excluded) FAIL: the camera must pan, not
            orbit the fighters.

Exact paired source clips (punch/reversal/grapple/throw/combo/
grapple_rev/finisher/pin/count/hold) are reported, not gated, for
facing/orbit/heading: their root paths are the held WWE 2K26 source
and stay exact.  Yaw-rate and blend-chord gates apply everywhere,
because node placement/blending is ours, not source.

Method is ours, derived from the held 2K26 setup (turn in place on
own axis, straight root travel between source placements, facing ==
velocity while travelling, facing == opponent only standing/lockup
as the source pair dictates).  GTA VI held material is saves/layout/
catalogue/schema only (0 clips/solver values) and no UFC retail
material is held; nothing from either is claimed or applied here.

Usage: orbit_gate.py telemetry.json [--json out.json]
       orbit_gate.py --self-test
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, collections, json, math, sys

PAIRED = {"punch", "reversal", "grapple", "throw", "combo",
          "grapple_rev", "finisher", "pin", "count", "hold"}
CIRCLE_SEGS = {"free", "bell", "idle", "reset1", "reset2", "walkback1",
               "walkback2", "prematch", "rematch"}
FACE_DOT_MIN = 0.85
FACE_SPEED_MIN = 0.35
FACE_RUN_FAIL = 3
ORBIT_RATE_FAIL = 25.0      # deg/s around opponent
ORBIT_RUN_FAIL = 6          # frames at 60 Hz = 100 ms
ORBIT_TOTAL_FAIL = 40.0     # deg inside one segment run
YAW_RATE_FAIL = 260.0       # deg/s
BLEND_CHORD_FAIL = 0.06     # m
BLEND_TRAVEL_FAIL = 0.45    # m, non-paired only
HEADING_RATE_FAIL = 90.0    # deg/s
HEADING_RUN_FAIL = 6


def wrap_deg(a):
    return (a + 180.0) % 360.0 - 180.0


def maxrun(flags):
    best = cur = 0
    for f in flags:
        cur = cur + 1 if f else 0
        best = max(best, cur)
    return best


def pelvis(fr, k):
    j = fr["fighters"][k]["joints"]["J_Hips"]
    return (j[0], j[2])


def evaluate(data):
    meta, frames = data["meta"], data["frames"]
    fps = float(meta.get("fps", 0))
    fails = []
    if fps != 60.0:
        fails.append(f"telemetry fps {fps} != 60 (60 Hz audit required)")
    if len(frames) < 100:
        fails.append(f"frames: only {len(frames)} telemetry frames")

    # segment runs: (name, start_idx, end_idx_exclusive)
    runs = []
    for i, fr in enumerate(frames):
        if not runs or runs[-1][0] != fr["segment"]:
            runs.append([fr["segment"], i, i + 1])
        else:
            runs[-1][2] = i + 1

    per_seg = {}
    face_bad = [[], []]
    orbit_bad = [[], []]
    heading_bad = [[], []]
    yaw_rate_max = [0.0, 0.0]
    yaw_worst = ["", ""]
    cam_az = []
    for run_i, (seg, a, b) in enumerate(runs):
        paired = seg in PAIRED
        for k in range(2):
            key = f"{run_i}:{seg}:f{k}"
            st = {"segment": seg, "fighter": k, "paired": paired,
                  "frames": b - a, "path_m": 0.0, "chord_m": 0.0,
                  "face_dot_min": None, "face_bad_run": 0,
                  "orbit_deg_total": 0.0, "orbit_rate_max": 0.0,
                  "orbit_bad_run": 0, "yaw_rate_max": 0.0,
                  "heading_rate_max": 0.0, "radius_min": None,
                  "radius_max": None, "speed_max": 0.0}
            pts = [pelvis(frames[i], k) for i in range(a, b)]
            opps = [pelvis(frames[i], 1 - k) for i in range(a, b)]
            st["path_m"] = sum(math.hypot(pts[i][0] - pts[i - 1][0],
                                          pts[i][1] - pts[i - 1][1])
                               for i in range(1, len(pts)))
            if len(pts) > 1:
                st["chord_m"] = math.hypot(pts[-1][0] - pts[0][0],
                                           pts[-1][1] - pts[0][1])
            fb, ob, hb = [], [], []
            prev_heading = None
            for i in range(a, b):
                fr = frames[i]
                p, o = pelvis(fr, k), pelvis(fr, 1 - k)
                r = math.hypot(p[0] - o[0], p[1] - o[1])
                st["radius_min"] = r if st["radius_min"] is None \
                    else min(st["radius_min"], r)
                st["radius_max"] = r if st["radius_max"] is None \
                    else max(st["radius_max"], r)
                if i == 0:
                    fb.append(False); ob.append(False); hb.append(False)
                    continue
                prev = frames[i - 1]
                pp, po = pelvis(prev, k), pelvis(prev, 1 - k)
                # 6-frame smoothed velocity for facing/heading:
                # walk/step pelvis sway is source motion; a
                # curved pursuit/orbit sustains over 100 ms.
                i6 = max(a, i - 6)
                p6 = pelvis(frames[i6], k)
                vx = (p[0] - p6[0]) * fps / max(1, i - i6)
                vz = (p[1] - p6[1]) * fps / max(1, i - i6)
                # Heading from 12-frame displacement: step/walk
                # pelvis sway swings instantaneous heading at
                # corners; a curved pursuit sustains 200 ms.
                i12 = max(a, i - 12)
                p12 = pelvis(frames[i12], k)
                hvx = (p[0] - p12[0]) * fps / max(1, i - i12)
                hvz = (p[1] - p12[1]) * fps / max(1, i - i12)
                spd = math.hypot(vx, vz)
                st["speed_max"] = max(st["speed_max"], spd)
                yaw = fr.get("node_yaw", [0.0, 0.0])[k]
                pyaw = prev.get("node_yaw", [0.0, 0.0])[k]
                yr = abs(wrap_deg(yaw - pyaw)) * fps
                st["yaw_rate_max"] = max(st["yaw_rate_max"], yr)
                if yr > yaw_rate_max[k]:
                    yaw_rate_max[k] = yr
                    yaw_worst[k] = f"f{fr['frame']} {seg}"
                # facing vs velocity (non-paired, blends included)
                is_fb = False
                # getup is an exact source clip (root travel
                # preserved); its pelvis path is source, reported
                # in per_segment, not gated as locomotion.
                if not paired and seg != "getup" and spd > FACE_SPEED_MIN:
                    fx = math.sin(math.radians(yaw))
                    fz = math.cos(math.radians(yaw))
                    d = (fx * vx + fz * vz) / spd
                    st["face_dot_min"] = d if st["face_dot_min"] is None \
                        else min(st["face_dot_min"], d)
                    is_fb = d < FACE_DOT_MIN
                fb.append(is_fb)
                # orbit around opponent
                is_ob = False
                if r > 0.45:
                    a1 = math.degrees(math.atan2(p[0] - o[0], p[1] - o[1]))
                    a0 = math.degrees(math.atan2(pp[0] - po[0],
                                                 pp[1] - po[1]))
                    da = wrap_deg(a1 - a0)
                    rate = abs(da) * fps
                    if not paired:
                        st["orbit_deg_total"] += abs(da)
                        st["orbit_rate_max"] = max(st["orbit_rate_max"],
                                                   rate)
                        # down walk-clear / entrance aisle / getup
                        # source path are not circling a standing
                        # opponent; facing still gated where noted
                        is_ob = rate > ORBIT_RATE_FAIL and seg not in (
                            "down", "getup") and not seg.startswith(
                            "entrance")
                ob.append(is_ob)
                # heading curvature
                is_hb = False
                if spd > FACE_SPEED_MIN:
                    heading = math.degrees(math.atan2(hvx, hvz))
                    if prev_heading is not None and not paired \
                            and seg != "getup":
                        hr = abs(wrap_deg(heading - prev_heading)) * fps
                        st["heading_rate_max"] = max(
                            st["heading_rate_max"], hr)
                        # Entrance authored corners turn ~90deg
                        # at stairs/apron; threshold 180 there,
                        # 90 in free pursuit (orbit defect).
                        is_hb = hr > (180.0 if seg.startswith(
                            "entrance") else HEADING_RATE_FAIL)
                    prev_heading = heading
                else:
                    prev_heading = None
                hb.append(is_hb)
            st["face_bad_run"] = maxrun(fb)
            st["orbit_bad_run"] = maxrun(ob)
            st["heading_bad_run"] = maxrun(hb)
            for kk in ("path_m", "chord_m", "orbit_deg_total",
                       "orbit_rate_max", "yaw_rate_max",
                       "heading_rate_max", "speed_max"):
                st[kk] = round(st[kk], 3)
            if st["face_dot_min"] is not None:
                st["face_dot_min"] = round(st["face_dot_min"], 3)
            st["radius_min"] = round(st["radius_min"], 3)
            st["radius_max"] = round(st["radius_max"], 3)
            per_seg[key] = st
            if not paired:
                if st["face_bad_run"] >= FACE_RUN_FAIL:
                    fails.append(
                        f"facing!=velocity {seg} fighter{k} run "
                        f"{st['face_bad_run']}f >= {FACE_RUN_FAIL} "
                        f"(dot min {st['face_dot_min']})")
                if st["orbit_bad_run"] >= ORBIT_RUN_FAIL:
                    fails.append(
                        f"orbit {seg} fighter{k} rate>"
                        f"{ORBIT_RATE_FAIL}deg/s run "
                        f"{st['orbit_bad_run']}f >= {ORBIT_RUN_FAIL} "
                        f"(max {st['orbit_rate_max']}deg/s)")
                if seg in CIRCLE_SEGS and \
                        st["orbit_deg_total"] > ORBIT_TOTAL_FAIL and \
                        st["radius_max"] < 2.2:
                    fails.append(
                        f"circling {seg} fighter{k} angular travel "
                        f"{st['orbit_deg_total']}deg > "
                        f"{ORBIT_TOTAL_FAIL} in one segment run")
                if st["heading_bad_run"] >= HEADING_RUN_FAIL:
                    fails.append(
                        f"curved path {seg} fighter{k} heading rate>"
                        f"{HEADING_RATE_FAIL}deg/s run "
                        f"{st['heading_bad_run']}f "
                        f"(max {st['heading_rate_max']}deg/s)")
    for k in range(2):
        if yaw_rate_max[k] > YAW_RATE_FAIL:
            fails.append(f"yaw spin fighter{k} {yaw_rate_max[k]:.0f}deg/s "
                         f"> {YAW_RATE_FAIL} at {yaw_worst[k]}")

    # blend chord deviation + non-paired blend travel, per fighter.
    blend_stats = []
    for k in range(2):
        i = 0
        while i < len(frames):
            alpha = frames[i].get("blend_alpha", [1.0, 1.0])[k]
            if alpha >= 0.999:
                i += 1
                continue
            j = i
            while j < len(frames) and \
                    frames[j].get("blend_alpha", [1.0, 1.0])[k] < 0.999:
                j += 1
            # blend run frames[i:j], chord from frame before to j
            a_idx = max(0, i - 1)
            b_idx = min(len(frames) - 1, j)
            pa, pb = pelvis(frames[a_idx], k), pelvis(frames[b_idx], k)
            chord = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
            dev = 0.0
            for t in range(i, j):
                p = pelvis(frames[t], k)
                if chord < 1e-6:
                    dev = max(dev, math.hypot(p[0] - pa[0], p[1] - pa[1]))
                else:
                    dev = max(dev, abs((pb[0] - pa[0]) * (pa[1] - p[1]) -
                                       (pa[0] - p[0]) * (pb[1] - pa[1]))
                              / chord)
            seg = frames[i]["segment"]
            blend_stats.append({
                "fighter": k, "segment": seg,
                "frame": frames[i]["frame"], "frames": j - i,
                "travel_m": round(chord, 3), "chord_dev_m": round(dev, 3)})
            if dev > BLEND_CHORD_FAIL:
                fails.append(
                    f"blend anchor drift fighter{k} {seg} "
                    f"f{frames[i]['frame']} chord dev {dev:.3f}m > "
                    f"{BLEND_CHORD_FAIL}")
            from_clip = frames[i].get(
                "blend_from_clip", [None, None])[k]
            loco_blend = seg not in PAIRED and seg not in (
                "pin", "down", "getup", "win", "bell", "prematch") \
                and from_clip in ("idle", "walk", "run", "step",
                                  "pose17")
            if seg not in PAIRED and not loco_blend and \
                    chord > BLEND_TRAVEL_FAIL:
                fails.append(
                    f"blend slide fighter{k} {seg} "
                    f"f{frames[i]['frame']} pelvis travel {chord:.3f}m "
                    f"> {BLEND_TRAVEL_FAIL} in non-paired blend "
                    f"(walk or stay, never glide)")
            i = j

    # camera azimuth swing (entrance camera is a fixed offset shot)
    for fr in frames:
        if fr["segment"].startswith("entrance"):
            continue
        cam = fr.get("camera")
        if cam:
            dx = cam["pos"][0] - cam["target"][0]
            dz = cam["pos"][2] - cam["target"][2]
            cam_az.append(math.degrees(math.atan2(dx, dz)))
    cam_swing = 0.0
    if cam_az:
        cam_swing = max(cam_az) - min(cam_az)
        if cam_swing > 6.0:
            fails.append(f"camera orbit azimuth swing {cam_swing:.1f}deg "
                         f"> 6 (pan, never orbit the fighters)")

    m = {"fps": fps, "frames": len(frames),
         "yaw_rate_max_deg_s": [round(v, 1) for v in yaw_rate_max],
         "yaw_worst": yaw_worst,
         "camera_azimuth_swing_deg": round(cam_swing, 2),
         "blend_worst_travel_m": max(
             (b["travel_m"] for b in blend_stats), default=0.0),
         "blend_worst_chord_dev_m": max(
             (b["chord_dev_m"] for b in blend_stats), default=0.0),
         "blends": blend_stats,
         "per_segment": per_seg}
    return fails, m


def _synthetic(orbit=False, spin=False):
    frames = []
    for i in range(180):
        if orbit:
            ang = math.radians(i * 1.0)  # 60 deg/s around opponent
            p0 = [math.sin(ang) * 1.2, 1.0, math.cos(ang) * 1.2]
            yaw0 = math.degrees(ang) + 90.0
        else:
            p0 = [-1.2 + i * 0.02, 1.0, 0.0]
            yaw0 = 90.0
        if spin and i == 90:
            yaw0 += 170.0
        def fighter(p, label):
            return {"label": label, "joints": {
                "J_Hips": p + [0, 0, 0, 1]}}
        frames.append({
            "frame": i, "t": i / 60.0, "segment": "free",
            "node_yaw": [yaw0, -90.0], "blend_alpha": [1.0, 1.0],
            "camera": {"pos": [0, 2.2, 5.0], "target": [0, 1.0, 0]},
            "fighters": [fighter(p0, "A"),
                         fighter([0.0, 1.0, 0.0], "B")]})
    return {"meta": {"fps": 60.0}, "frames": frames}


def self_test():
    fails, _ = evaluate(_synthetic())
    assert not fails, f"clean synthetic failed: {fails}"
    fails, _ = evaluate(_synthetic(orbit=True))
    assert any("orbit" in f or "circling" in f for f in fails), \
        f"planted orbit not caught: {fails}"
    fails, _ = evaluate(_synthetic(spin=True))
    assert any("yaw spin" in f for f in fails), \
        f"planted spin not caught: {fails}"
    print("orbit_gate self-test PASS (clean passes, planted orbit + "
          "spin caught)")
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry", nargs="?")
    ap.add_argument("--json", dest="json_out")
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if not a.telemetry:
        ap.print_usage()
        return 2
    try:
        data = json.load(open(a.telemetry))
    except Exception as e:
        print(f"FAIL: cannot read {a.telemetry}: {e}")
        return 2
    fails, m = evaluate(data)
    print(f"{a.telemetry}: {'PASS' if not fails else 'FAIL'} "
          f"fps={m['fps']} frames={m['frames']} "
          f"yawRateMax={m['yaw_rate_max_deg_s']}deg/s "
          f"camSwing={m['camera_azimuth_swing_deg']}deg "
          f"blendTravelMax={m['blend_worst_travel_m']}m "
          f"blendChordDevMax={m['blend_worst_chord_dev_m']}m")
    for key, st in m["per_segment"].items():
        print(f"  {key} path={st['path_m']}m chord={st['chord_m']}m "
              f"speedMax={st['speed_max']} faceDotMin={st['face_dot_min']} "
              f"faceBadRun={st['face_bad_run']} "
              f"orbitDeg={st['orbit_deg_total']} "
              f"orbitRateMax={st['orbit_rate_max']} "
              f"yawRateMax={st['yaw_rate_max']}")
    for f in fails:
        print("  FAIL", f)
    if a.json_out:
        json.dump({"pass": not fails, "fails": fails, "metrics": m},
                  open(a.json_out, "w"), indent=1)
        print("json:", a.json_out)
    print("ORBIT GATE:", "PASS" if not fails else "FAIL")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
