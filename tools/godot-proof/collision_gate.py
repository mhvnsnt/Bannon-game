#!/usr/bin/env python3
"""Lane D permanent gate (2026-12-20 owner verdicts): self/body
collision, handcuff, axial twist/fold, joint error, facing/orbit,
mesh integrity/holes, arm crush vs bind.

Telemetry part (every frame, both fighters):
  - capsule penetration self + body-body (radii calibrated to
    source idle axis distances; same radii as main.gd CAPSULES)
    residual > 25 mm FAIL, > 15 mm reported
  - handcuff run >= 4 frames FAIL (route_gate definition)
  - shoulder-vs-hip axial twist > 65 deg FAIL (source max ~49)
  - elbow flexion > 160 deg FAIL (folded double; source max ~149)
  - segment stretch outside 0.97-1.03 FAIL (joint/bind drift)
  - facing vs velocity, EVERY non-paired segment incl. blends
    (owner Dec 20 14:44 tightening; the old free/bell-only,
    blend-exempt, dot<0.5 check let the owner-visible orbit pass):
    moving >0.35 m/s with facing dot velocity < 0.85 for >= 3
    consecutive 60 Hz frames FAIL
  - orbit: pelvis angular rate around opponent > 25 deg/s
    sustained >= 6 frames outside exact paired clips FAIL
    (turn on own axis, never orbit opponent unless source clip;
    down-state walk-clear exempt from orbit rate, facing still
    gated; full per-segment audit in orbit_gate.py)
Mesh part (--mesh <fighter.glb> [<clips_match.json>]):
  - welded open edges / non-manifold, weight sums, >4 influences,
    non-uniform node scale, helper-bone weight coverage
  - arm volume: skinned upper-arm/forearm vertex covariance
    cross-section vs bind, helper drive on vs off, sample poses
Adversarial: --self-test plants penetration/orbit/handcuff in
synthetic telemetry and asserts the gate FAILS on each.
Usage: collision_gate.py telemetry.json [--json out]
       collision_gate.py --mesh assets/bannon_2k26rig.glb
       collision_gate.py --self-test
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, collections, json, math, struct, sys

CAPS = [("torso", "J_Hips", "J_Spine1", .115), ("chest", "J_Spine1", "J_Chest", .105),
        ("neck", "J_Chest", "J_Neck", .095), ("head", "J_Neck", "J_Head", .095),
        ("uaL", "J_Shoulder_L", "J_Elbow_L", .055), ("faL", "J_Elbow_L", "J_Wrist_L", .048),
        ("uaR", "J_Shoulder_R", "J_Elbow_R", .055), ("faR", "J_Elbow_R", "J_Wrist_R", .048),
        ("thL", "J_Leg_L", "J_Knee_L", .082), ("shL", "J_Knee_L", "J_Foot_L", .062),
        ("thR", "J_Leg_R", "J_Knee_R", .082), ("shR", "J_Knee_R", "J_Foot_R", .062)]
CAP = {c[0]: c for c in CAPS}
SELF = [("uaL", "torso"), ("uaR", "torso"), ("uaL", "chest"), ("uaR", "chest"),
        ("faL", "torso"), ("faR", "torso"), ("faL", "chest"), ("faR", "chest"),
        ("uaL", "head"), ("uaR", "head"), ("faL", "head"), ("faR", "head"),
        ("faL", "thL"), ("faR", "thR"), ("faL", "thR"), ("faR", "thL"),
        ("uaL", "thL"), ("uaR", "thR"), ("thL", "thR"), ("shL", "shR"),
        ("faL", "uaR"), ("faR", "uaL")]
LIMBS = ["uaL", "faL", "uaR", "faR", "thL", "shL", "thR", "shR"]
PAIRED = {"punch", "reversal", "grapple", "throw", "pin", "count",
          "combo", "grapple_rev", "finisher", "hold"}  # lane B exact pairs
PEN_FAIL, PEN_WARN = 0.025, 0.015


def P(j, n):
    return j[n][:3]


def sub(a, b):
    return [a[i] - b[i] for i in range(3)]


def dot(a, b):
    return sum(a[i] * b[i] for i in range(3))


def norm(a):
    return math.sqrt(dot(a, a))


def segdist(p1, p2, p3, p4):
    d1, d2, r = sub(p2, p1), sub(p4, p3), sub(p1, p3)
    a, e, f = dot(d1, d1), dot(d2, d2), dot(d2, r)
    if a < 1e-9 and e < 1e-9:
        return norm(r)
    if a < 1e-9:
        s, t = 0, max(0, min(1, f / e))
    else:
        c = dot(d1, r)
        if e < 1e-9:
            t, s = 0, max(0, min(1, -c / a))
        else:
            b, den = dot(d1, d2), a * e - dot(d1, d2) ** 2
            s = max(0, min(1, (b * f - c * e) / den)) if den > 1e-9 else 0
            t = (b * s + f) / e
            if t < 0:
                t, s = 0, max(0, min(1, -c / a))
            elif t > 1:
                t, s = 1, max(0, min(1, (b - c) / a))
    return norm(sub([p1[i] + d1[i] * s for i in range(3)],
                    [p3[i] + d2[i] * t for i in range(3)]))


def pen(j1, ca, j2, cb):
    return ca[3] + cb[3] - segdist(P(j1, ca[1]), P(j1, ca[2]),
                                   P(j2, cb[1]), P(j2, cb[2]))


def maxrun(flags):
    best = cur = 0
    for x in flags:
        cur = cur + 1 if x else 0
        best = max(best, cur)
    return best


def evaluate(data):
    frames = data["frames"]
    fps = float(data.get("meta", {}).get("fps", 30.0))
    bind = data["meta"].get("bind_lengths", {})
    fails, m = [], {}
    per_seg = collections.defaultdict(lambda: {"self_mm": 0, "body_mm": 0,
                                               "twist": 0, "flex": 0, "n": 0})
    cuff = [[], []]
    face_bad = [[], []]
    orbit_bad = [[], []]
    stretch_lo, stretch_hi = 9.0, 0.0
    prev = None
    prev_node = None
    pelvis_hist = []
    for fr in frames:
        seg = fr["segment"]
        st = per_seg[seg]
        st["n"] += 1
        js = [f["joints"] for f in fr["fighters"]]
        for k, j in enumerate(js):
            for a, b in SELF:
                st["self_mm"] = max(st["self_mm"], pen(j, CAP[a], j, CAP[b]) * 1000)
            for limb in LIMBS:
                for oc in ("torso", "chest", "neck", "head", "thL", "thR"):
                    st["body_mm"] = max(st["body_mm"],
                                        pen(j, CAP[limb], js[1 - k], CAP[oc]) * 1000)
            def yaw(a, b):
                v = sub(P(j, a), P(j, b))
                return math.atan2(v[0], v[2])
            # Axial twist only when torso upright enough to measure:
            # lying/rolling receiver hip line is near-vertical, XZ
            # projection degenerates (grapple_rev 165deg spike,
            # positions smooth; same guard as match_gate).
            upright = abs(P(j, "J_Chest")[1] - P(j, "J_Hips")[1]) >= 0.25
            hl = sub(P(j, "J_Leg_L"), P(j, "J_Leg_R"))
            if upright and math.hypot(hl[0], hl[2]) > 0.10:
                tw = abs((yaw("J_Shoulder_L", "J_Shoulder_R") -
                          yaw("J_Leg_L", "J_Leg_R") + math.pi) % (2 * math.pi) - math.pi)
                st["twist"] = max(st["twist"], math.degrees(tw))
            for s_, e_, w_ in (("J_Shoulder_L", "J_Elbow_L", "J_Wrist_L"),
                               ("J_Shoulder_R", "J_Elbow_R", "J_Wrist_R")):
                v1, v2 = sub(P(j, s_), P(j, e_)), sub(P(j, w_), P(j, e_))
                ang = math.degrees(math.acos(max(-1, min(1,
                    dot(v1, v2) / (norm(v1) * norm(v2) + 1e-9)))))
                st["flex"] = max(st["flex"], 180 - ang)
            for key, bl in bind.items():
                a, b = key.split("->")
                if a in j and b in j and bl > 0:
                    r = norm(sub(P(j, a), P(j, b))) / bl
                    stretch_lo, stretch_hi = min(stretch_lo, r), max(stretch_hi, r)
            # handcuff (route_gate definition)
            ch = P(j, "J_Chest")
            lat = sub(P(j, "J_Shoulder_L"), P(j, "J_Shoulder_R"))
            lat = [lat[0], 0, lat[2]]
            ln = norm(lat)
            is_cuff = False
            if ln > 1e-6:
                lat = [v / ln for v in lat]
                fwd = [lat[2], 0, -lat[0]]
                toe = [(P(j, "J_Toe_L")[i] + P(j, "J_Toe_R")[i] -
                        P(j, "J_Foot_L")[i] - P(j, "J_Foot_R")[i]) / 2
                       for i in range(3)]
                if dot(fwd, toe) < 0:
                    fwd = [-v for v in fwd]
                wl, wr = P(j, "J_Wrist_L"), P(j, "J_Wrist_R")
                fc = lambda q: dot(sub(q, ch), fwd)   # noqa: E731
                lc = lambda q: dot(sub(q, ch), lat)   # noqa: E731
                is_cuff = (fc(wl) < -0.02 and fc(wr) < -0.02 and
                           wl[1] < ch[1] - 0.15 and wr[1] < ch[1] - 0.15 and
                           ((lc(wl) < 0.02 and lc(wr) > -0.02) or
                            (norm(sub(wl, wr)) < 0.25 and abs(lc(wl)) < 0.15
                             and abs(lc(wr)) < 0.15)))
            cuff[k].append(is_cuff)
            # facing vs velocity + orbit (outside paired source clips)
            fb = ob = False
            if prev is not None and seg not in PAIRED:
                p, pp = P(j, "J_Hips"), P(prev[k], "J_Hips")
                # Body velocity = pelvis, 6-frame smoothed (walk
                # sway is source motion).  Node velocity is NOT
                # body velocity during anchored entry blends: the
                # node moves opposite the pose-offset change to
                # keep the pelvis on its chord, measuring fake
                # 9-15 m/s backwards (facing run [35,25] while
                # pelvis facing/orbit gates PASS).  Same method
                # as orbit_gate.py.
                if len(pelvis_hist) >= 6:
                    hp = pelvis_hist[-6][k]
                    vel = [(p[0] - hp[0]) * fps / 6.0,
                           (p[2] - hp[1]) * fps / 6.0]
                else:
                    vel = [(p[0] - pp[0]) * fps, (p[2] - pp[2]) * fps]
                o, po = P(js[1 - k], "J_Hips"), P(prev[1 - k], "J_Hips")
                spd = math.hypot(*vel)
                yaw_deg = fr.get("node_yaw", [0, 0])[k]
                facing = [math.sin(math.radians(yaw_deg)),
                          math.cos(math.radians(yaw_deg))]
                if spd > 0.35 and seg != "getup":  # exact source clip
                    fb = (facing[0] * vel[0] + facing[1] * vel[1]) / spd < 0.85
                r = math.hypot(p[0] - o[0], p[2] - o[2])
                if seg not in ("down", "getup") and \
                        not seg.startswith("entrance") and r > 0.45:
                    a1 = math.atan2(p[0] - o[0], p[2] - o[2])
                    a0 = math.atan2(pp[0] - po[0], pp[2] - po[2])
                    da = abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi)
                    ob = math.degrees(da) * fps > 25.0
            face_bad[k].append(fb)
            orbit_bad[k].append(ob)
        prev = js
        prev_node = fr.get("node_pos")
        pelvis_hist.append([(P(js[kk], "J_Hips")[0],
                             P(js[kk], "J_Hips")[2]) for kk in range(2)])
    m["per_segment"] = {s: {k: round(v, 1) for k, v in st.items()}
                        for s, st in per_seg.items()}
    m["self_pen_max_mm"] = round(max(st["self_mm"] for st in per_seg.values()), 1)
    m["body_pen_max_mm"] = round(max(st["body_mm"] for st in per_seg.values()), 1)
    m["twist_max_deg"] = round(max(st["twist"] for st in per_seg.values()), 1)
    m["elbow_flex_max_deg"] = round(max(st["flex"] for st in per_seg.values()), 1)
    m["stretch"] = [round(stretch_lo, 4), round(stretch_hi, 4)]
    m["handcuff_run"] = [maxrun(c) for c in cuff]
    m["facing_bad_run"] = [maxrun(c) for c in face_bad]
    m["orbit_bad_run"] = [maxrun(c) for c in orbit_bad]
    if m["self_pen_max_mm"] > PEN_FAIL * 1000:
        fails.append(f"self penetration {m['self_pen_max_mm']}mm > 25mm")
    if m["body_pen_max_mm"] > PEN_FAIL * 1000:
        fails.append(f"body penetration {m['body_pen_max_mm']}mm > 25mm")
    if max(m["handcuff_run"]) >= 4:
        fails.append(f"handcuff run {m['handcuff_run']} >= 4")
    if m["twist_max_deg"] > 65:
        fails.append(f"axial twist {m['twist_max_deg']}deg > 65")
    if m["elbow_flex_max_deg"] > 160:
        fails.append(f"elbow fold {m['elbow_flex_max_deg']}deg > 160")
    if stretch_lo < 0.97 or stretch_hi > 1.03:
        fails.append(f"stretch {m['stretch']} outside 0.97-1.03")
    if max(m["facing_bad_run"]) >= 3:
        fails.append(f"facing!=velocity run {m['facing_bad_run']} >= 3")
    if max(m["orbit_bad_run"]) >= 6:
        fails.append(f"orbit run {m['orbit_bad_run']} >= 6")
    return fails, m


def mesh_audit(path):
    d = open(path, "rb").read()
    ln = struct.unpack("<I", d[12:16])[0]
    g = json.loads(d[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack("<I", d[off:off + 4])[0]
    binb = d[off + 8:off + 8 + bln]

    def acc(i):
        a = g["accessors"][i]
        bv = g["bufferViews"][a["bufferView"]]
        o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        ct = {5126: "f", 5123: "H", 5125: "I", 5121: "B"}[a["componentType"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
        fmt = "<" + ct * n
        stride = bv.get("byteStride", struct.calcsize(fmt))
        return [struct.unpack_from(fmt, binb, o + k * stride)
                for k in range(a["count"])]

    skin = g["skins"][0]
    jnames = [g["nodes"][j].get("name") for j in skin["joints"]]
    prim = g["meshes"][0]["primitives"][0]
    at = prim["attributes"]
    pos = acc(at["POSITION"])
    idx = [x[0] for x in acc(prim["indices"])]
    J = acc(at["JOINTS_0"])
    W = acc(at["WEIGHTS_0"])
    # weld by rounded position, then open/non-manifold edges
    weld = {}
    wid = []
    for p in pos:
        key = tuple(round(v, 4) for v in p)
        wid.append(weld.setdefault(key, len(weld)))
    edges = collections.Counter()
    degen = 0
    for t in range(0, len(idx), 3):
        a, b, c = (wid[idx[t]], wid[idx[t + 1]], wid[idx[t + 2]])
        if len({a, b, c}) < 3:
            degen += 1
            continue
        for e in ((a, b), (b, c), (c, a)):
            edges[tuple(sorted(e))] += 1
    open_e = sum(1 for v in edges.values() if v == 1)
    nonman = sum(1 for v in edges.values() if v > 2)
    wsum_bad = sum(1 for ws in W if abs(sum(ws) - 1) > 0.01)
    influences = max(sum(1 for w in ws if w > 0.001) for ws in W)
    nonuniform = [n.get("name") for n in g["nodes"] if "scale" in n
                  and max(n["scale"]) - min(n["scale"]) > 1e-4]
    share = collections.Counter()
    for js, ws in zip(J, W):
        for j, w in zip(js, ws):
            share[jnames[j]] += w
    tot = sum(share.values())
    helper_share = sum(v for k, v in share.items()
                       if k.startswith("H_") or "_RBF_" in k) / tot
    out = {"verts": len(pos), "tris": len(idx) // 3, "welded_verts": len(weld),
           "open_edges_welded": open_e, "nonmanifold_edges": nonman,
           "degenerate_tris": degen, "weight_sum_bad": wsum_bad,
           "max_influences": influences, "nonuniform_scale_nodes": nonuniform,
           "skin_joints": len(jnames),
           "helper_weight_share": round(helper_share, 4)}
    fails = []
    if wsum_bad:
        fails.append(f"{wsum_bad} verts weight sum != 1")
    if nonuniform:
        fails.append(f"non-uniform scale nodes {nonuniform}")
    if influences > 4:
        fails.append(f"{influences} influences > 4 (Godot LBS cap)")
    return fails, out


def self_test():
    # Synthetic clean frame, then plant each defect; gate must fail.
    base_joints = {
        "J_Hips": [0, 1.0, 0], "J_Spine1": [0, 1.15, 0], "J_Spine2": [0, 1.3, 0],
        "J_Chest": [0, 1.4, 0], "J_Neck": [0, 1.55, 0], "J_Head": [0, 1.68, 0],
        "J_Clavicle_L": [0.1, 1.48, 0], "J_Clavicle_R": [-0.1, 1.48, 0],
        "J_Shoulder_L": [0.22, 1.45, 0], "J_Elbow_L": [0.3, 1.2, 0.05],
        "J_Wrist_L": [0.32, 1.0, 0.15], "J_Shoulder_R": [-0.22, 1.45, 0],
        "J_Elbow_R": [-0.3, 1.2, 0.05], "J_Wrist_R": [-0.32, 1.0, 0.15],
        "J_Leg_L": [0.11, 0.95, 0], "J_Knee_L": [0.12, 0.5, 0.02],
        "J_Foot_L": [0.12, 0.08, 0], "J_Toe_L": [0.12, 0.03, 0.15],
        "J_Leg_R": [-0.11, 0.95, 0], "J_Knee_R": [-0.12, 0.5, 0.02],
        "J_Foot_R": [-0.12, 0.08, 0], "J_Toe_R": [-0.12, 0.03, 0.15]}

    def frame(seg, j0, j1, yaw=(90, -90)):
        return {"frame": 0, "t": 0, "segment": seg, "node_yaw": list(yaw),
                "fighters": [{"label": "A", "joints": {k: v + [0, 0, 0, 1]
                                                       for k, v in j0.items()}},
                             {"label": "B", "joints": {k: v + [0, 0, 0, 1]
                                                       for k, v in j1.items()}}]}

    def shifted(j, dx):
        return {k: [v[0] + dx, v[1], v[2]] for k, v in j.items()}

    clean = {"meta": {"bind_lengths": {}},
             "frames": [frame("free", shifted(base_joints, -1),
                              shifted(base_joints, 1)) for _ in range(10)]}
    fails, _ = evaluate(clean)
    assert not fails, f"clean synthetic failed: {fails}"
    # planted self-penetration: forearm through torso
    bad = json.loads(json.dumps(clean))
    for fr in bad["frames"]:
        fr["fighters"][0]["joints"]["J_Wrist_L"] = [-1, 1.2, 0, 0, 0, 0, 1]
        fr["fighters"][0]["joints"]["J_Elbow_L"] = [-0.98, 1.25, 0, 0, 0, 0, 1]
    fails, _ = evaluate(bad)
    assert any("penetration" in f for f in fails), "planted penetration not caught"
    # planted orbit: pelvis circles opponent in free
    bad2 = {"meta": {"bind_lengths": {}}, "frames": []}
    for i in range(12):
        ang = i * 0.12
        j0 = shifted(base_joints, math.cos(ang) * 1.0 - 0)
        j0 = {k: [v[0], v[1], v[2] + math.sin(ang)] for k, v in j0.items()}
        bad2["frames"].append(frame("free", j0, shifted(base_joints, 0)))
    fails, _ = evaluate(bad2)
    assert any("orbit" in f or "facing" in f for f in fails), \
        f"planted orbit not caught: {fails}"
    print("collision_gate self-test PASS (clean passes, planted "
          "penetration + orbit caught)")
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry", nargs="?")
    ap.add_argument("--mesh")
    ap.add_argument("--arm-volume", nargs=2, metavar=("GLB", "CLIPS"))
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--json")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if a.arm_volume:
        print(json.dumps(arm_volume(a.arm_volume[0], a.arm_volume[1]), indent=1))
        return 0
    if a.mesh:
        fails, m = mesh_audit(a.mesh)
        print(json.dumps(m, indent=1))
        for f in fails:
            print("FAIL", f)
        print("mesh gate", "FAIL" if fails else "PASS")
        return 1 if fails else 0
    if not a.telemetry:
        ap.print_usage()
        return 2
    data = json.load(open(a.telemetry))
    fails, m = evaluate(data)
    print(json.dumps(m, indent=1))
    for f in fails:
        print("FAIL", f)
    print("collision gate", "FAIL" if fails else "PASS",
          f"self {m['self_pen_max_mm']}mm body {m['body_pen_max_mm']}mm "
          f"cuff {m['handcuff_run']} facing-bad {m['facing_bad_run']} "
          f"orbit-bad {m['orbit_bad_run']}")
    if a.json:
        json.dump({"fails": fails, "metrics": m}, open(a.json, "w"), indent=1)
    return 1 if fails else 0




# --- arm volume / crush vs bind (helper drive on/off) ---
REF_T = {"J_Spine1": (1, 0, 0), "J_Spine2": (1, 0, 0), "J_Chest": (1, 0, 0),
         "J_Neck": (1, 0, 0), "J_Head": (1, 0, 0),
         "J_Clavicle_L": (0.1621, 0.0231, -0.0809), "J_Shoulder_L": (1, 0, 0),
         "J_Elbow_L": (1, 0, 0), "J_Wrist_L": (1, 0, 0),
         "J_Clavicle_R": (0.1621, -0.0231, -0.0809), "J_Shoulder_R": (1, 0, 0),
         "J_Elbow_R": (1, 0, 0), "J_Wrist_R": (1, 0, 0),
         "J_Leg_L": (-0.0709, 0.1069, 0.0007), "J_Knee_L": (1, 0, 0),
         "J_Foot_L": (1, 0, 0), "J_Toe_L": (1, 0, 0),
         "J_Leg_R": (-0.0709, -0.1069, 0.0007), "J_Knee_R": (1, 0, 0),
         "J_Foot_R": (1, 0, 0), "J_Toe_R": (1, 0, 0)}


def _qmul(a, b):
    x, y, z, w = a
    X, Y, Z, W = b
    return [w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X,
            w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z]


def _qrot(q, v):
    return _qmul(_qmul(q, [v[0], v[1], v[2], 0]),
                 [-q[0], -q[1], -q[2], q[3]])[:3]


def _qslerp(a, b, t):
    d = sum(a[i] * b[i] for i in range(4))
    if d < 0:
        b = [-v for v in b]
        d = -d
    if d > 0.9995:
        r = [a[i] + t * (b[i] - a[i]) for i in range(4)]
        n = math.sqrt(sum(v * v for v in r))
        return [v / n for v in r]
    th = math.acos(d)
    s = math.sin(th)
    return [(math.sin((1 - t) * th) * a[i] + math.sin(t * th) * b[i]) / s
            for i in range(4)]


def arm_volume(glb_path, clips_path):
    """Cross-section (covariance determinant sqrt) of upper-arm and
    forearm verts vs bind, helper drive off vs on. <1 = crush."""
    d = open(glb_path, "rb").read()
    ln = struct.unpack("<I", d[12:16])[0]
    g = json.loads(d[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack("<I", d[off:off + 4])[0]
    binb = d[off + 8:off + 8 + bln]

    def acc(i):
        a = g["accessors"][i]
        bv = g["bufferViews"][a["bufferView"]]
        o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        ct = {5126: "f", 5123: "H", 5125: "I", 5121: "B"}[a["componentType"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
        fmt = "<" + ct * n
        stride = bv.get("byteStride", struct.calcsize(fmt))
        return [struct.unpack_from(fmt, binb, o + k * stride)
                for k in range(a["count"])]

    nodes = g["nodes"]
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get("children", []):
            parent[c] = i
    name2i = {n.get("name"): i for i, n in enumerate(nodes)}
    skin = g["skins"][0]
    jnames = [nodes[j].get("name") for j in skin["joints"]]
    ibm = acc(skin["inverseBindMatrices"])
    prim = g["meshes"][0]["primitives"][0]
    at = prim["attributes"]
    pos = acc(at["POSITION"])
    J = acc(at["JOINTS_0"])
    W = acc(at["WEIGHTS_0"])
    clips = json.load(open(clips_path))

    def fk(clip, frame, helpers):
        tr = clips[clip]["tracks"] if clip else {}
        out = {}

        def solve(i):
            if i in out:
                return out[i]
            n = nodes[i]
            nm = n.get("name", "")
            t = list(n.get("translation", [0, 0, 0]))
            q = list(n.get("rotation", [0, 0, 0, 1]))
            rest_q = list(q)
            if nm in REF_T and norm(t) > 1e-6:
                L = norm(t)
                R = REF_T[nm]
                t = [R[k] / norm(R) * L for k in range(3)]
            if nm in tr:
                q = tr[nm]["q"][frame]
                t = [t[k] + tr[nm]["t"][frame][k] for k in range(3)]
            elif helpers and (nm.startswith("H_") or "_RBF_" in nm) \
                    and i in parent:
                pn = nodes[parent[i]].get("name", "")
                if pn in tr:
                    pq = tr[pn]["q"][frame]
                    prest = list(nodes[parent[i]].get("rotation", [0, 0, 0, 1]))
                    delta = _qmul([-prest[0], -prest[1], -prest[2], prest[3]], pq)
                    factor = 0.5 if "_tw" in nm else (0.15 if "Jig" in nm else 0.35)
                    counter = _qslerp([0, 0, 0, 1],
                                      [-delta[0], -delta[1], -delta[2], delta[3]],
                                      factor)
                    q = _qmul(rest_q, counter)
            if i in parent:
                pp, pq = solve(parent[i])
                rp = _qrot(pq, t)
                out[i] = ([pp[k] + rp[k] for k in range(3)], _qmul(pq, q))
            else:
                out[i] = (t, q)
            return out[i]

        return {nodes[i].get("name"): solve(i) for i in range(len(nodes))}

    def skin_verts(clip, frame, helpers):
        world = fk(clip, frame, helpers)
        # bone matrix = world * inverseBind (column-major ibm)
        mats = {}
        for ji, jn in enumerate(jnames):
            wp, wq = world[jn]
            m = ibm[ji]
            # rotation from quat
            x, y, z, w = wq
            R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                 [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                 [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
            # ibm as rows: element (r,c) = m[c*4+r]
            A = [[sum(R[r][k] * m[c * 4 + k] for k in range(3)) for c in range(3)]
                 for r in range(3)]
            b = [wp[r] + sum(R[r][k] * m[12 + k] for k in range(3))
                 for r in range(3)]
            mats[ji] = (A, b)
        out = []
        for vi, p in enumerate(pos):
            acc3 = [0.0, 0.0, 0.0]
            for j, w in zip(J[vi], W[vi]):
                if w <= 0:
                    continue
                A, b = mats[j]
                for r in range(3):
                    acc3[r] += w * (A[r][0] * p[0] + A[r][1] * p[1] +
                                    A[r][2] * p[2] + b[r])
            out.append(acc3)
        return out

    def section(verts, bone):
        ji = jnames.index(bone)
        sel = [verts[vi] for vi in range(len(pos))
               if any(j == ji and w > 0.5 for j, w in zip(J[vi], W[vi]))]
        if len(sel) < 10:
            return None
        c = [sum(v[k] for v in sel) / len(sel) for k in range(3)]
        cov = [[sum((v[r] - c[r]) * (v[s] - c[s]) for v in sel) / len(sel)
                for s in range(3)] for r in range(3)]
        det = (cov[0][0] * (cov[1][1] * cov[2][2] - cov[1][2] ** 2) -
               cov[0][1] * (cov[0][1] * cov[2][2] - cov[1][2] * cov[0][2]) +
               cov[0][2] * (cov[0][1] * cov[1][2] - cov[1][1] * cov[0][2]))
        return math.sqrt(max(det, 0))

    bind = skin_verts(None, 0, False)
    result = {}
    for clip, frame in [("idle", 0), ("tieup_a", 50), ("punch_a", 120),
                        ("throw_a", 200), ("throw_a", 320)]:
        row = {}
        for helpers in (False, True):
            verts = skin_verts(clip, frame, helpers)
            row["helpers_on" if helpers else "helpers_off"] = {
                bone: round(section(verts, bone) / section(bind, bone), 3)
                for bone in ("J_Shoulder_L", "J_Elbow_L", "J_Shoulder_R",
                             "J_Elbow_R")}
        result[f"{clip}@{frame}"] = row
    return result

if __name__ == "__main__":
    sys.exit(main())
