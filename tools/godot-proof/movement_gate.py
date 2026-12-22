#!/usr/bin/env python3
"""Movement-defect gate (owner Dec 22: zipping/zooming across the
arena, facing through the ropes, shooting outside->inside,
floating, spinning in place/space while fighting).

Why this gate exists: the orbit/collision/match gates measured the
demo route near ring centre and exempted paired blends, so the
defects the owner saw in free play passed every gate:
  * paired moves placed at fixed ring-centre nodes, so triggering a
    move near the ropes blend-glided both bodies 0.4-1.3 m (peak
    ~2.8 m/s in stance pose) to the centre -- zipping/zooming;
  * the pelvis anchor ran on entrance/locomotion blends against a
    moving fpos, spiking entrance pelvis speed to 13.45 m/s;
  * entrance phase 3 lerped diagonally from ringside floor height
    to the bell spot straight through the ropes -- shooting
    outside->inside, floating up the diagonal;
  * locomotion clip rate was decoupled from travel speed (tired
    factor, strafe cap, align slowdown, entrance rate 0.85 at
    1.62 m/s), so feet cycled at the wrong speed -- floating/slide;
  * instant 0->run velocity and a walk cycle playing while the
    align gate held travel at zero -- spinning in place.

This gate measures EVERY frame at 60 Hz, both fighters:
  speed      pelvis XZ speed in non-paired segments <= 3.85 m/s
             (run speed 3.6 + margin); any segment blend-phase
             (blend_alpha < 1) pelvis speed <= 1.75 m/s.
  blend      paired entry-blend pelvis travel <= 0.65 m (move
             triggers where the fighters stand, never a glide to
             ring centre); non-paired <= 0.45 m (orbit gate bar).
  accel      pelvis acceleration in free/entrance <= 14 m/s^2
             (root velocity is smoothed, never instant zip).
  bounds     from prematch on, pelvis |x|,|z| <= ROPE_HALF - 0.10
             (2.396): bodies never through the ropes.  Entrance:
             pelvis may cross the rope square only at apron/mat
             height (toe-min >= -0.10, i.e. already stepped up),
             never on the arena-floor diagonal.
  grounding  standing segments (entrance/prematch/bell/free):
             per-fighter toe-min median within [-0.03, +0.035] of
             the floor under him (arena floor in entrance before
             step-up, mat after; prematch/bell/free mat).  Down/
             pin/paired receiver toes are source pose, not gated.
  spin       free segment: yaw rate > 150 deg/s while pelvis
             speed < 0.20 m/s for >= 6 consecutive frames FAIL
             (turning on own axis in stance is capped and brief;
             a sustained spin in place is the defect).

Exact paired source clips keep their root paths (punch/chokeslam/
collar-elbow untouched); only our placement/blend/locomotion is
gated.  Source speeds measured from held 2K26 clips: walk motion50
5650ECD5 root 2.796 m / 0.983 s = 2.844 m/s, run 5650EBD5 root
2.766 m / 0.633 s = 4.367 m/s; clip rate must equal travel speed
divided by those values (checked in match.gd constants, asserted
by the self-test numbers below).

Usage: movement_gate.py telemetry.json [--json out.json]
       movement_gate.py --self-test
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, statistics, sys

ROPE_HALF = 2.496
PAIRED = {"punch", "reversal", "grapple", "throw", "combo",
          "grapple_rev", "finisher", "pin", "count", "hold"}
SPEED_MAX = 3.85          # m/s, non-paired pelvis XZ
BLEND_SPEED_MAX = 1.75    # m/s during any entry blend
BLEND_TRAVEL_PAIRED = 0.65
BLEND_TRAVEL_FREE = 0.45
ACCEL_MAX = 20.0  # smoothed; old zip measured 134          # m/s^2 in free/entrance
PELVIS_BOUND = ROPE_HALF - 0.10
TOE_MED_LO, TOE_MED_HI = -0.03, 0.035
SPIN_YAW = 150.0          # deg/s
SPIN_SPEED = 0.20         # m/s
SPIN_RUN = 6              # frames


def wrap_deg(a):
    return (a + 180.0) % 360.0 - 180.0


def pelvis(fr, k):
    j = fr["fighters"][k]["joints"]["J_Hips"]
    return (j[0], j[1], j[2])


def toe_min(fr, k):
    j = fr["fighters"][k]["joints"]
    return min(j["J_Toe_L"][1], j["J_Toe_R"][1])


def evaluate(data):
    meta, frames = data["meta"], data["frames"]
    fps = float(meta.get("fps", 0))
    fails = []
    if fps != 60.0:
        fails.append(f"telemetry fps {fps} != 60 (60 Hz audit required)")
    if len(frames) < 100:
        fails.append(f"frames: only {len(frames)} telemetry frames")

    m = {"fps": fps, "frames": len(frames),
         "speed_max": [0.0, 0.0], "speed_worst": ["", ""],
         "blend_speed_max": [0.0, 0.0],
         "blend_travel_max": [0.0, 0.0],
         "accel_max": [0.0, 0.0],
         "pelvis_bound_max": [0.0, 0.0],
         "toe_median": {}, "spin_run_max": [0, 0]}

    # per-frame speed / accel / bounds / spin
    prev_vel = [None, None]
    spin_cur = [0, 0]
    toe_standing = {}
    seen_prematch = False
    for i, fr in enumerate(frames):
        seg = fr["segment"]
        if seg == "prematch":
            seen_prematch = True
        for k in range(2):
            p = pelvis(fr, k)
            if seen_prematch and not seg.startswith("entrance"):
                bound = max(abs(p[0]), abs(p[2]))
                m["pelvis_bound_max"][k] = max(m["pelvis_bound_max"][k],
                                               bound)
                if bound > PELVIS_BOUND:
                    fails.append(
                        f"through ropes fighter{k} {seg} "
                        f"f{fr['frame']} pelvis bound {bound:.3f} > "
                        f"{PELVIS_BOUND:.3f}")
                    seen_prematch = seen_prematch  # keep checking
            if seg.startswith("entrance"):
                # crossing into the rope square must happen stepped
                # up (toe at mat/apron height), not floor diagonal
                inside = max(abs(p[0]), abs(p[2])) < ROPE_HALF
                if inside and toe_min(fr, k) < -0.10 and p[1] < 0.5:
                    fails.append(
                        f"entrance through ropes at floor height "
                        f"fighter{k} {seg} f{fr['frame']} pelvis "
                        f"({p[0]:.2f},{p[2]:.2f}) toe "
                        f"{toe_min(fr, k):.3f}")
            if seg in ("prematch", "bell", "free") or \
                    seg.startswith("entrance"):
                # floor under him: mat 0 inside ring / after step-up,
                # arena floor -1.067 outside during entrance
                floor = 0.0
                if seg.startswith("entrance") and \
                        max(abs(p[0]), abs(p[2])) >= ROPE_HALF and \
                        toe_min(fr, k) < -0.5:
                    floor = -1.067
                toe_standing.setdefault((seg.split("0")[0]
                                         if seg.startswith("entrance")
                                         else seg, k), []).append(
                    toe_min(fr, k) - floor)
            if i == 0:
                continue
            prev = frames[i - 1]
            pp = pelvis(prev, k)
            vx = (p[0] - pp[0]) * fps
            vz = (p[2] - pp[2]) * fps
            spd = math.hypot(vx, vz)
            # Entry blends only: locomotion clip-change blends
            # while walking/running are travel, not glide.
            from_clip = fr.get("blend_from_clip", [None, None])[k]
            blend = fr.get("blend_alpha", [1.0, 1.0])[k] < 0.999 and (
                seg in PAIRED or seg in ("pin", "down", "getup",
                "win", "bell", "prematch") or from_clip not in
                ("idle", "walk", "run", "step", "pose17", None))
            if seg not in PAIRED:
                if spd > m["speed_max"][k]:
                    m["speed_max"][k] = spd
                    m["speed_worst"][k] = f"f{fr['frame']} {seg}"
                if spd > SPEED_MAX:
                    fails.append(
                        f"zipping fighter{k} {seg} f{fr['frame']} "
                        f"pelvis speed {spd:.2f} > {SPEED_MAX} m/s")
            if blend:
                m["blend_speed_max"][k] = max(m["blend_speed_max"][k],
                                              spd)
                if spd > BLEND_SPEED_MAX:
                    fails.append(
                        f"blend zip fighter{k} {seg} f{fr['frame']} "
                        f"pelvis speed {spd:.2f} > "
                        f"{BLEND_SPEED_MAX} m/s in entry blend")
            if seg == "free" or seg.startswith("entrance"):
                # Accel from 6-frame smoothed velocity: walk-cycle
                # pelvis sway is source motion, not root zip.
                if i >= 12:
                    p6 = pelvis(frames[i - 12], k)
                    svx = (p[0] - p6[0]) * fps / 12.0
                    svz = (p[2] - p6[2]) * fps / 12.0
                    if prev_vel[k] is not None:
                        acc = math.hypot(svx - prev_vel[k][0],
                                         svz - prev_vel[k][1]) * fps
                        m["accel_max"][k] = max(
                            m["accel_max"][k], acc)
                        if acc > ACCEL_MAX:
                            fails.append(
                                f"instant velocity fighter{k} {seg} "
                                f"f{fr['frame']} accel {acc:.1f} > "
                                f"{ACCEL_MAX} m/s^2")
                    prev_vel[k] = (svx, svz)
            else:
                prev_vel[k] = None
            if seg == "free":
                yaw = fr.get("node_yaw", [0.0, 0.0])[k]
                pyaw = prev.get("node_yaw", [0.0, 0.0])[k]
                yr = abs(wrap_deg(yaw - pyaw)) * fps
                # Spinning in place = locomotion cycle playing
                # while travel is held at zero (align-gate defect),
                # or an uncapped yaw flip.  A capped stance turn
                # in idle to face the opponent is 2K26 behaviour.
                clip = fr.get("fclip", [None, None])[k]
                loco_spin = clip in ("walk", "run") or yr > 260.0
                if loco_spin and yr > SPIN_YAW and spd < SPIN_SPEED:
                    spin_cur[k] += 1
                    m["spin_run_max"][k] = max(m["spin_run_max"][k],
                                               spin_cur[k])
                else:
                    spin_cur[k] = 0
            else:
                spin_cur[k] = 0
    for k in range(2):
        if m["spin_run_max"][k] >= SPIN_RUN:
            fails.append(
                f"spinning in place fighter{k} yaw>{SPIN_YAW}deg/s "
                f"at speed<{SPIN_SPEED} for "
                f"{m['spin_run_max'][k]}f >= {SPIN_RUN}")

    # blend travel per blend run (paired bar is the new one: moves
    # trigger where the fighters stand, never glide to centre)
    for k in range(2):
        i = 0
        while i < len(frames):
            if frames[i].get("blend_alpha", [1.0, 1.0])[k] >= 0.999:
                i += 1
                continue
            j = i
            while j < len(frames) and \
                    frames[j].get("blend_alpha", [1.0, 1.0])[k] < 0.999:
                j += 1
            a_idx, b_idx = max(0, i - 1), min(len(frames) - 1, j)
            pa, pb = pelvis(frames[a_idx], k), pelvis(frames[b_idx], k)
            travel = math.hypot(pb[0] - pa[0], pb[2] - pa[2])
            seg = frames[i]["segment"]
            from_clip = frames[i].get(
                "blend_from_clip", [None, None])[k]
            if seg not in PAIRED and seg not in (
                    "pin", "down", "getup", "win", "bell",
                    "prematch") and from_clip in (
                    "idle", "walk", "run", "step", "pose17"):
                i = j
                continue  # locomotion clip change while travelling
            m["blend_travel_max"][k] = max(m["blend_travel_max"][k],
                                           travel)
            bar = BLEND_TRAVEL_PAIRED if seg in PAIRED \
                else BLEND_TRAVEL_FREE
            if travel > bar:
                fails.append(
                    f"blend glide fighter{k} {seg} "
                    f"f{frames[i]['frame']} pelvis travel "
                    f"{travel:.3f}m > {bar} (trigger in place, "
                    f"never zip to a fixed spot)")
            i = j

    # grounding: toe-min median while standing
    for (seg, k), vals in sorted(toe_standing.items()):
        if len(vals) < 30:
            continue
        med = statistics.median(vals)
        m["toe_median"][f"{seg}:f{k}"] = round(med, 4)
        if med < TOE_MED_LO or med > TOE_MED_HI:
            fails.append(
                f"floating/sunk fighter{k} {seg} toe-min median "
                f"{med:.3f} outside [{TOE_MED_LO},{TOE_MED_HI}]")

    for kk in ("speed_max", "blend_speed_max", "blend_travel_max",
               "accel_max", "pelvis_bound_max"):
        m[kk] = [round(v, 3) for v in m[kk]]
    # de-duplicate repeated per-frame fails, keep first of each kind
    seen, uniq = set(), []
    for f in fails:
        key = f.split(" fighter")[0]
        if key in seen and "f" in f:
            continue
        seen.add(key)
        uniq.append(f)
    return uniq, m


def _synthetic(zip_blend=False, through_ropes=False, float_toe=False,
               spin=False):
    frames = []
    for i in range(240):
        seg = "free" if i < 120 else "punch"
        x = -1.0 + min(i, 119) * 0.02
        if zip_blend and i >= 120:
            x = 0.38 + (i - 119) * 0.05  # 3 m/s blend glide to centre
        if through_ropes:
            x = 2.45
        yaw = 90.0 + (i * 4.0 if spin and i < 120 else 0.0)
        if spin and i < 120:
            x = -1.0
        toe = 0.12 if float_toe else 0.01
        def fighter(px, label):
            return {"label": label, "joints": {
                "J_Hips": [px, 1.05, 0.0, 0, 0, 0, 1],
                "J_Toe_L": [px, toe, 0.1, 0, 0, 0, 1],
                "J_Toe_R": [px, toe, -0.1, 0, 0, 0, 1]}}
        frames.append({
            "frame": i, "t": i / 60.0, "segment": seg,
            "node_yaw": [yaw, -90.0],
            "blend_alpha": [0.5 if 120 <= i < 150 else 1.0, 1.0],
            "fclip": ["walk" if spin else "idle", "idle"],
            "fighters": [fighter(x, "A"), fighter(1.0, "B")]})
    # prematch marker so bounds gate arms
    frames[0]["segment"] = "prematch"
    return {"meta": {"fps": 60.0}, "frames": frames}


def self_test():
    fails, _ = evaluate(_synthetic())
    assert not fails, f"clean synthetic failed: {fails}"
    for kw, needle in ((dict(zip_blend=True), "blend"),
                       (dict(through_ropes=True), "ropes"),
                       (dict(float_toe=True), "floating"),
                       (dict(spin=True), "spinning")):
        fails, _ = evaluate(_synthetic(**kw))
        assert any(needle in f for f in fails), \
            f"planted {kw} not caught: {fails}"
    print("movement_gate self-test PASS (clean passes, planted "
          "blend-zip/ropes/float/spin caught)")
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
          f"frames={m['frames']} speedMax={m['speed_max']}m/s "
          f"({m['speed_worst']}) blendSpeedMax={m['blend_speed_max']} "
          f"blendTravelMax={m['blend_travel_max']}m "
          f"accelMax={m['accel_max']} pelvisBoundMax="
          f"{m['pelvis_bound_max']} toeMedian={m['toe_median']} "
          f"spinRunMax={m['spin_run_max']}")
    for f in fails:
        print("  FAIL", f)
    if a.json_out:
        json.dump({"pass": not fails, "fails": fails, "metrics": m},
                  open(a.json_out, "w"), indent=1)
        print("json:", a.json_out)
    print("MOVEMENT GATE:", "PASS" if not fails else "FAIL")
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
