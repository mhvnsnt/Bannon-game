#!/usr/bin/env python3
"""BANNON lane A/D: T7 bone-map playable gate (rest-frame deltas + strike/throw retarget).

Lane D adds the pair-aware root floor-clamp named as lane A's next step:
per frame, lift root Y by max(0, -min joint Y) so no joint goes below the
floor; a throw pair shares ONE lift series (max of both fighters) so their
relative positions and grapple contact are preserved exactly. The clamp is
exact (no smoothing): the penetrating joint stays planted on the floor
instead of hovering, and the lift rate mirrors the clip's own descent.
Clamp magnitude is gated (<= 0.20 m) so it cannot mask a broken retarget.
--no-clamp reproduces the lane A honest FAIL.

Method (repo-proven, not guessed):
- Source: WH T7 bake clips (wh-anim/1, 21 joints, identity rest rotations,
  rest world positions in glTF m, faces +Z, left +X). FK exactly as
  western-heart tools/anim/t7_move_bake.py fk_frames().
- Target: tools/retarget/skeleton_ref_26.json (166 J_ joints). Its
  transform = [pos cm, euler rad] in 2K26 space; local rotation is
  euler ZYX (R = Rz@Ry@Rx) per tools/retarget/verify_k26_direct.py Rig26,
  and 2K26 -> canonical/glTF basis change is MG = diag(1,-1,-1)
  (180 deg about X), same file + retarget-core.js K26_AXIS_Q.
- Retarget: world-delta method of tools/retarget/retarget-core.js
  retargetFrame(): D = WA * WS^-1 (source world delta from rest; WS is
  identity here), TA = D * WT (target world rest), local = parent^-1 * TA.
  The rest-frame delta quaternion per mapped joint is therefore
  delta = WT * WS^-1 = WT, stored in assets/data/tekken7/bone_map_delta.json.
- J_Spine2 has no WH21 source (Spine -> J_Spine1, Chest -> J_Chest); it
  carries the Spine world delta (rigid spine segment), named in the delta
  file. J_Root is identity (engine owns fighter position).
- Root translation: source root_t, Y scaled by target/source hip height;
  X/Z unscaled so throw pair spacing/contact is preserved exactly.

Commercial clip tracks are NOT stored in this (public) repo. Pass the WH
bake files in; the gate emits metrics only.

Usage:
  python3 tools/tekken7/bonemap_playable_gate.py \
    --moves-pack <wh>/game/assets/anim/t7/king/moves.pack.json \
    --throw-attacker <wh>/game/assets/anim/t7/king/throws/rotsm_574.json \
    --throw-receiver <wh>/game/assets/anim/t7/king/throws/rotsm_575.json \
    [--write-delta] [--out metrics.json] [--render proof.png]
Exit 0 = playable gate PASS, 1 = honest FAIL (reasons printed).
--rest-only runs the delta/rest checks that need no clip files.
Signed: — Muse Cape (lane A; floor-clamp lane D)
"""
import argparse, json, math, os, sys
import numpy as np

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IDENT = np.array([0.0, 0.0, 0.0, 1.0])
K26_Q = np.array([1.0, 0.0, 0.0, 0.0])  # retarget-core.js K26_AXIS_Q

# WH21 rest (western-heart game/assets/anim/t7/king/skeleton.json, wh-anim-skel/1;
# identical joint set/parents to aki skeleton used by lane1 bone_map.json)
WH_JOINTS = [
    ("Hips", None, [0.0, 1.15, 0.0]), ("Spine", "Hips", [0.0, 1.15, 0.0]),
    ("Chest", "Spine", [0.0, 1.2865, 0.0]), ("Neck", "Chest", [0.0, 1.5595, 0.0]),
    ("Head", "Neck", [0.0, 1.70944, 0.0]),
    ("LeftShoulder", "Chest", [0.105, 1.5175, 0.0]), ("LeftArm", "LeftShoulder", [0.2373, 1.5175, 0.0]),
    ("LeftForeArm", "LeftArm", [0.557655, 1.5175, -2e-06]), ("LeftHand", "LeftForeArm", [0.798348, 1.517496, -3e-06]),
    ("LeftUpLeg", "Hips", [0.1, 0.99, 0.0]), ("LeftLeg", "LeftUpLeg", [0.1, 0.55, 2.7e-05]),
    ("LeftFoot", "LeftLeg", [0.1, 0.13, 0.0]), ("LeftToeBase", "LeftFoot", [0.1, 0.030193, 0.153041]),
    ("RightShoulder", "Chest", [-0.105, 1.5175, 0.0]), ("RightArm", "RightShoulder", [-0.2373, 1.5175, 0.0]),
    ("RightForeArm", "RightArm", [-0.557655, 1.5175, -2e-06]), ("RightHand", "RightForeArm", [-0.798348, 1.517496, -3e-06]),
    ("RightUpLeg", "Hips", [-0.1, 0.99, 0.0]), ("RightLeg", "RightUpLeg", [-0.1, 0.55, 3.1e-05]),
    ("RightFoot", "RightLeg", [-0.1, 0.13, 0.0]), ("RightToeBase", "RightFoot", [-0.099867, 0.030193, 0.153041]),
]
SRC_REST = {n: np.array(p, float) for n, _, p in WH_JOINTS}
SRC_PAR = {n: p for n, p, _ in WH_JOINTS}
SRC_ORDER = [n for n, _, _ in WH_JOINTS]

TGT_ORDER = ["J_Root", "J_Hips", "J_Spine1", "J_Spine2", "J_Chest", "J_Neck", "J_Head",
             "J_Clavicle_L", "J_Shoulder_L", "J_Elbow_L", "J_Wrist_L",
             "J_Leg_L", "J_Knee_L", "J_Foot_L", "J_Toe_L",
             "J_Clavicle_R", "J_Shoulder_R", "J_Elbow_R", "J_Wrist_R",
             "J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]


def qmul(a, b):
    x, y, z, w = a; X, Y, Z, W = b
    return np.array([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X,
                     w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z])


def qinv(q):
    return np.array([-q[0], -q[1], -q[2], q[3]])


def qnorm(q):
    n = np.linalg.norm(q)
    return q / n if n > 0 else IDENT.copy()


def qrot(q, v):
    t = 2.0 * np.cross(q[:3], v)
    return v + q[3] * t + np.cross(q[:3], t)


def qangle_deg(a, b):
    return math.degrees(2.0 * math.acos(min(1.0, abs(float(np.dot(qnorm(a), qnorm(b)))))))


def q_euler_zyx(rx, ry, rz):
    """R = Rz@Ry@Rx (verify_k26_direct.py euler_zyx) as xyzw quaternion."""
    qx = np.array([math.sin(rx / 2), 0, 0, math.cos(rx / 2)])
    qy = np.array([0, math.sin(ry / 2), 0, math.cos(ry / 2)])
    qz = np.array([0, 0, math.sin(rz / 2), math.cos(rz / 2)])
    return qmul(qmul(qz, qy), qx)


def k26_quat_to_canonical(q):
    return qmul(qmul(K26_Q, qnorm(q)), qinv(K26_Q))


def k26_vec_to_canonical(v):
    return np.array([v[0], -v[1], -v[2]])


class TargetRig:
    """Bannon J_ rig subset (mapped joints) in canonical space (m, Y-up, +Z face, +X left)."""

    def __init__(self, skel, bone_map):
        self.skel = skel
        self.src_of = {v: k for k, v in bone_map["wh21_to_bannon"].items()}
        self.src_of["J_Spine2"] = "Spine"   # intermediate: carries Spine delta
        self.src_of["J_Root"] = None
        self.parent = {n: skel[n]["parent"] for n in TGT_ORDER}
        self.local_rest, self.offset = {}, {}
        for n in TGT_ORDER:
            t = skel[n]["transform"]
            self.local_rest[n] = qnorm(k26_quat_to_canonical(q_euler_zyx(*t[3:6])))
            self.offset[n] = k26_vec_to_canonical(np.array(t[:3], float) / 100.0)
        self.world_rest, self.rest_pos = {}, {}
        for n in TGT_ORDER:
            p = self.parent[n]
            if p is None:
                self.world_rest[n] = self.local_rest[n]
                self.rest_pos[n] = self.offset[n].copy()
            else:
                self.world_rest[n] = qnorm(qmul(self.world_rest[p], self.local_rest[n]))
                self.rest_pos[n] = self.rest_pos[p] + qrot(self.world_rest[p], self.offset[n])
        self.hip_height = float(self.rest_pos["J_Hips"][1])


def delta_document(rig, bone_map):
    joints = {}
    for n in TGT_ORDER:
        if n == "J_Root":
            continue
        src = rig.src_of[n]
        joints[n] = {
            "source": src,
            "source_is_intermediate_carrier": n == "J_Spine2",
            "target_local_rest_xyzw": [round(float(v), 6) for v in rig.local_rest[n]],
            "rest_frame_delta_xyzw": [round(float(v), 6) for v in rig.world_rest[n]],
            "target_rest_pos_m": [round(float(v), 6) for v in rig.rest_pos[n]],
            "target_offset_m": [round(float(v), 6) for v in rig.offset[n]],
            "parent": rig.parent[n],
        }
    return {
        "format": "bannon-t7-bone-map-delta/1",
        "date": "2026-12-22",
        "signed": "— Muse Cape (lane A)",
        "method": "world-delta (retarget-core.js retargetFrame): TA = D * WT, D = WA * WS^-1; "
                  "source rest rotations identity so rest-frame delta = WT (target world rest, canonical space)",
        "canonical_space": "m, Y-up, faces +Z, left +X (retarget-core.js / WH wh-anim)",
        "target_convention": "skeleton_ref_26 transform [cm, euler rad], local R = Rz@Ry@Rx "
                             "(verify_k26_direct.py Rig26), 2K26->canonical MG=diag(1,-1,-1)",
        "source_rest": "WH21 identity rotations, rest positions wh-anim-skel/1 (king skeleton.json)",
        "hip_height_m": {"source": 1.15, "target": round(rig.hip_height, 6)},
        "joints": joints,
        "unmapped": bone_map.get("unmapped", {}),
    }


def source_fk(clip, f):
    G, X = {}, {}
    for n in SRC_ORDER:
        p = SRC_PAR[n]
        q = qnorm(np.array(clip["rot_xyzw"][n][f], float))
        if p is None:
            G[n], X[n] = q, np.array(clip["root_t"][f], float)
        else:
            G[n] = qmul(G[p], q)
            X[n] = X[p] + qrot(G[p], SRC_REST[n] - SRC_REST[p])
    return X, G


def retarget_frame(rig, clip, f, lift_y=0.0):
    """Returns (target positions, target world quats, target local quats, source positions).

    lift_y is the pair-aware root floor-clamp lift for this frame (lane D):
    added to root Y after hip-height scaling, identical for both fighters
    of a throw pair so contact/spacing are unchanged."""
    src_pos, src_world = source_fk(clip, f)
    root = np.array(clip["root_t"][f], float)
    root[1] = root[1] * rig.hip_height / 1.15 + lift_y
    TA, pos, local = {}, {}, {}
    for n in TGT_ORDER:
        p = rig.parent[n]
        src = rig.src_of[n]
        if src is None:
            TA[n] = rig.world_rest[n]
        else:
            D = src_world[src]              # WS identity => D = WA
            TA[n] = qnorm(qmul(D, rig.world_rest[n]))
        if p is None:
            pos[n] = rig.offset[n].copy()
            local[n] = TA[n]
        elif n == "J_Hips":
            pos[n] = root
            local[n] = qnorm(qmul(qinv(TA[p]), TA[n]))
        else:
            pos[n] = pos[p] + qrot(TA[p], rig.offset[n])
            local[n] = qnorm(qmul(qinv(TA[p]), TA[n]))
    return pos, TA, local, src_pos


def angle_between(u, v):
    nu, nv = np.linalg.norm(u), np.linalg.norm(v)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    return math.degrees(math.acos(max(-1.0, min(1.0, float(np.dot(u, v) / (nu * nv))))))


def floor_lift_series(rig, clips):
    """Pair-aware root floor-clamp lifts: one shared series for all clips given.

    lift[f] = max over clips of max(0, -min joint Y unclamped). Solo clip =
    its own clamp; throw pair = shared lift, relative geometry untouched."""
    frames = min(len(c["root_t"]) for c in clips)
    lifts = []
    for f in range(frames):
        lift = 0.0
        for clip in clips:
            pos, _, _, _ = retarget_frame(rig, clip, f)
            lift = max(lift, -min(float(pos[n][1]) for n in TGT_ORDER if n != "J_Root"))
        lifts.append(max(0.0, lift))
    return lifts


def clip_metrics(rig, clip, label, lifts=None):
    frames = len(clip["root_t"])
    m = {"label": label, "frames": frames, "min_joint_y": 1e9, "max_jump_rel_hips_m": 0.0,
         "max_ang_vel_deg_per_frame": 0.0, "max_bone_len_err_m": 0.0,
         "pelvis_axis_err_deg": [], "shoulder_axis_err_deg": [], "up_axis_err_deg": [],
         "quat_norm_dev": 0.0, "finite": True, "unclamped_min_joint_y": 1e9}
    prev_pos = prev_TA = None
    all_pos = []
    for f in range(frames):
        for n in SRC_ORDER:
            q = np.array(clip["rot_xyzw"][n][f], float)
            m["quat_norm_dev"] = max(m["quat_norm_dev"], abs(float(np.linalg.norm(q)) - 1.0))
            if not np.all(np.isfinite(q)):
                m["finite"] = False
        lift = lifts[f] if lifts else 0.0
        pos, TA, local, src = retarget_frame(rig, clip, f, lift_y=lift)
        all_pos.append(pos)
        m["unclamped_min_joint_y"] = min(m["unclamped_min_joint_y"],
                                         min(float(pos[n][1]) for n in TGT_ORDER if n != "J_Root") - lift)
        m["min_joint_y"] = min(m["min_joint_y"], min(float(pos[n][1]) for n in TGT_ORDER if n != "J_Root"))
        for n in TGT_ORDER:
            p = rig.parent[n]
            if p and n != "J_Hips":
                err = abs(float(np.linalg.norm(pos[n] - pos[p])) - float(np.linalg.norm(rig.offset[n])))
                m["max_bone_len_err_m"] = max(m["max_bone_len_err_m"], err)
        if prev_pos is not None:
            for n in TGT_ORDER:
                if n in ("J_Root", "J_Hips"):
                    continue
                d = np.linalg.norm((pos[n] - pos["J_Hips"]) - (prev_pos[n] - prev_pos["J_Hips"]))
                m["max_jump_rel_hips_m"] = max(m["max_jump_rel_hips_m"], float(d))
                m["max_ang_vel_deg_per_frame"] = max(m["max_ang_vel_deg_per_frame"],
                                                     qangle_deg(TA[n], prev_TA[n]))
        m["pelvis_axis_err_deg"].append(angle_between(
            src["LeftUpLeg"] - src["RightUpLeg"], pos["J_Leg_L"] - pos["J_Leg_R"]))
        m["shoulder_axis_err_deg"].append(angle_between(
            src["LeftArm"] - src["RightArm"], pos["J_Shoulder_L"] - pos["J_Shoulder_R"]))
        m["up_axis_err_deg"].append(angle_between(
            src["Head"] - src["Hips"], pos["J_Head"] - pos["J_Hips"]))
        prev_pos, prev_TA = pos, TA
    for k in ("pelvis_axis_err_deg", "shoulder_axis_err_deg", "up_axis_err_deg"):
        v = sorted(m.pop(k))
        m[k + "_median"] = round(v[len(v) // 2], 3)
        m[k + "_max"] = round(v[-1], 3)
    for k in ("min_joint_y", "unclamped_min_joint_y", "max_jump_rel_hips_m",
              "max_ang_vel_deg_per_frame", "max_bone_len_err_m", "quat_norm_dev"):
        m[k] = round(float(m[k]), 6)
    return m, all_pos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--moves-pack")
    ap.add_argument("--strike-clip", default="kgkb_s3_lp00")
    ap.add_argument("--strike-active", type=int, default=10)
    ap.add_argument("--throw-attacker")
    ap.add_argument("--throw-receiver")
    ap.add_argument("--throw-damage-frame", type=int, default=61)
    ap.add_argument("--write-delta", action="store_true")
    ap.add_argument("--rest-only", action="store_true")
    ap.add_argument("--out")
    ap.add_argument("--render")
    ap.add_argument("--no-clamp", action="store_true",
                    help="disable lane D floor-clamp (reproduces lane A honest FAIL)")
    args = ap.parse_args()

    bone_map = json.load(open(f"{R}/assets/data/tekken7/bone_map.json"))
    skel = json.load(open(f"{R}/tools/retarget/skeleton_ref_26.json"))
    rig = TargetRig(skel, bone_map)
    checks, fails = [], []

    def check(name, ok, detail=""):
        checks.append({"name": name, "pass": bool(ok), "detail": detail})
        print(f"{'PASS' if ok else 'FAIL'} {name} {detail}")
        if not ok:
            fails.append(name)

    # --- rest-frame delta checks (no clips needed) ---
    doc = delta_document(rig, bone_map)
    delta_path = f"{R}/assets/data/tekken7/bone_map_delta.json"
    if args.write_delta:
        json.dump(doc, open(delta_path, "w"), indent=1, sort_keys=True)
        print("wrote", delta_path)
    if os.path.exists(delta_path):
        on_disk = json.load(open(delta_path))
        worst = 0.0
        for n, j in doc["joints"].items():
            d = on_disk["joints"].get(n, {}).get("rest_frame_delta_xyzw")
            if d is None:
                worst = 999.0
                break
            worst = max(worst, qangle_deg(np.array(d), np.array(j["rest_frame_delta_xyzw"])))
        check("delta_file_matches_recomputed", worst < 0.01, f"worst {worst:.5f} deg")
    else:
        check("delta_file_matches_recomputed", False, "bone_map_delta.json missing (run --write-delta)")

    # rest reproduction: identity source pose must land exactly on target rest
    rest_clip = {"rot_xyzw": {n: [[0, 0, 0, 1]] for n in SRC_ORDER},
                 "root_t": [[0.0, 1.15, 0.0]]}
    pos, TA, local, _ = retarget_frame(rig, rest_clip, 0)
    worst_q = max(qangle_deg(TA[n], rig.world_rest[n]) for n in TGT_ORDER)
    worst_p = max(float(np.linalg.norm(pos[n] - rig.rest_pos[n])) for n in TGT_ORDER if n != "J_Root")
    check("rest_reproduction", worst_q < 0.01 and worst_p < 1e-6,
          f"world-quat err {worst_q:.6f} deg, pos err {worst_p:.2e} m")
    hips_y, head_y = rig.rest_pos["J_Hips"][1], rig.rest_pos["J_Head"][1]
    toe_z = rig.rest_pos["J_Toe_L"][2] - rig.rest_pos["J_Foot_L"][2]
    check("rest_sane_upright_left_forward",
          0.9 < hips_y < 1.3 and head_y > hips_y + 0.4 and rig.rest_pos["J_Leg_L"][0] > 0
          and rig.rest_pos["J_Leg_R"][0] < 0 and toe_z > 0.05,
          f"hips_y {hips_y:.3f} head_y {head_y:.3f} toe_fwd {toe_z:.3f}")

    metrics = {"checks": checks}
    if args.rest_only:
        print("PLAYABLE:", "FAIL (rest-only run)" if fails else "rest checks PASS, clips not run")
        if args.out:
            json.dump(metrics, open(args.out, "w"), indent=1)
        return 1 if fails else 0

    if not (args.moves_pack and args.throw_attacker and args.throw_receiver):
        print("FAIL clip inputs missing: --moves-pack/--throw-attacker/--throw-receiver required")
        return 1
    pack = json.load(open(args.moves_pack))
    strike = pack["clips"][args.strike_clip]
    atk = json.load(open(args.throw_attacker))
    rcv = json.load(open(args.throw_receiver))

    # lane D pair-aware root floor-clamp: strike solo, throw pair shared lift
    strike_lifts = [] if args.no_clamp else floor_lift_series(rig, [strike])
    pair_lifts = [] if args.no_clamp else floor_lift_series(rig, [atk, rcv])
    sm, spos = clip_metrics(rig, strike, f"strike {args.strike_clip}", strike_lifts)
    am, apos = clip_metrics(rig, atk, "throw attacker", pair_lifts)
    rm, rpos = clip_metrics(rig, rcv, "throw receiver", pair_lifts)
    def clamp_stats(lifts):
        if not lifts:
            return {"max_lift_m": 0.0, "frames_lifted": 0, "max_lift_delta_per_frame_m": 0.0}
        return {"max_lift_m": round(max(lifts), 6),
                "frames_lifted": sum(1 for x in lifts if x > 0),
                "max_lift_delta_per_frame_m": round(
                    max((abs(lifts[i] - lifts[i - 1]) for i in range(1, len(lifts))), default=0.0), 6)}
    metrics["floor_clamp"] = {"enabled": not args.no_clamp,
                              "strike": clamp_stats(strike_lifts),
                              "throw_pair_shared": clamp_stats(pair_lifts)}
    check("floor_clamp_bounded",
          metrics["floor_clamp"]["strike"]["max_lift_m"] <= 0.20
          and metrics["floor_clamp"]["throw_pair_shared"]["max_lift_m"] <= 0.20,
          f"strike max lift {metrics['floor_clamp']['strike']['max_lift_m']:.3f}m "
          f"({metrics['floor_clamp']['strike']['frames_lifted']}f), throw pair shared max lift "
          f"{metrics['floor_clamp']['throw_pair_shared']['max_lift_m']:.3f}m "
          f"({metrics['floor_clamp']['throw_pair_shared']['frames_lifted']}f, "
          f"max delta {metrics['floor_clamp']['throw_pair_shared']['max_lift_delta_per_frame_m']:.3f}m/f); "
          f"unclamped minY atk {am['unclamped_min_joint_y']:.3f} rcv {rm['unclamped_min_joint_y']:.3f}")
    metrics["clips"] = [sm, am, rm]
    for m in (sm, am, rm):
        check(f"{m['label']} cleanliness",
              m["finite"] and m["quat_norm_dev"] < 1e-3 and m["max_bone_len_err_m"] < 1e-6
              and m["max_jump_rel_hips_m"] < 1.5 and m["min_joint_y"] >= -0.08,
              f"jump {m['max_jump_rel_hips_m']:.3f}m angvel {m['max_ang_vel_deg_per_frame']:.1f}d/f "
              f"minY {m['min_joint_y']:.3f} bonelenErr {m['max_bone_len_err_m']:.2e}")
        check(f"{m['label']} facing",
              m["pelvis_axis_err_deg_median"] < 10 and m["shoulder_axis_err_deg_median"] < 10
              and m["up_axis_err_deg_median"] < 10,
              f"pelvis med {m['pelvis_axis_err_deg_median']}d max {m['pelvis_axis_err_deg_max']}d; "
              f"shoulder med {m['shoulder_axis_err_deg_median']}d max {m['shoulder_axis_err_deg_max']}d; "
              f"up med {m['up_axis_err_deg_median']}d max {m['up_axis_err_deg_max']}d")

    # strike contact: left hand extension + speed around the active frame
    act = args.strike_active - 1  # active_frames are 1-based in the pack
    hands = [p["J_Wrist_L"] for p in spos]
    speeds = [0.0] + [float(np.linalg.norm(hands[i] - hands[i - 1])) * 60.0 for i in range(1, len(hands))]
    peak = int(np.argmax(speeds))
    ext = float(hands[act][2] - spos[act]["J_Hips"][2])
    metrics["strike_contact"] = {"active_frame_1based": args.strike_active,
                                 "hand_fwd_ext_m": round(ext, 3),
                                 "hand_speed_at_active_mps": round(speeds[act], 2),
                                 "peak_speed_frame_1based": peak + 1,
                                 "peak_speed_mps": round(speeds[peak], 2)}
    check("strike_contact", ext > 0.35 and speeds[act] > 1.0 and abs(peak - act) <= 4,
          f"ext {ext:.3f}m speed@active {speeds[act]:.2f}m/s peak f{peak + 1} {speeds[peak]:.2f}m/s")

    # throw pair contact / sync / receiver outcome
    check("throw_pair_sync", len(apos) == len(rpos), f"{len(apos)} vs {len(rpos)} frames")
    dists = []
    for i in range(min(len(apos), len(rpos))):
        d = min(float(np.linalg.norm(apos[i][h] - rpos[i][t]))
                for h in ("J_Wrist_L", "J_Wrist_R") for t in ("J_Chest", "J_Hips", "J_Head"))
        dists.append(d)
    dmg = min(args.throw_damage_frame - 1, len(dists) - 1)
    contact_frames = sum(1 for d in dists[:70] if d < 0.45)
    rcv_hips = [float(p["J_Hips"][1]) for p in rpos]
    metrics["throw_contact"] = {"min_hand_to_receiver_m": round(min(dists), 3),
                                "dist_at_damage_frame_m": round(dists[dmg], 3),
                                "contact_frames_first70_lt0.45m": contact_frames,
                                "receiver_hips_y_start": round(rcv_hips[0], 3),
                                "receiver_hips_y_end": round(rcv_hips[-1], 3),
                                "receiver_hips_y_max": round(max(rcv_hips), 3)}
    if pair_lifts:
        raw_dists = []
        for i in range(min(len(apos), len(rpos))):
            pa, _, _, _ = retarget_frame(rig, atk, i)
            pr, _, _, _ = retarget_frame(rig, rcv, i)
            raw_dists.append(min(float(np.linalg.norm(pa[h] - pr[t]))
                                 for h in ("J_Wrist_L", "J_Wrist_R")
                                 for t in ("J_Chest", "J_Hips", "J_Head")))
        worst = max(abs(a - b) for a, b in zip(dists, raw_dists))
        check("throw_clamp_pair_contact_invariant", worst < 1e-9,
              f"shared lift changes contact dist by max {worst:.2e} m over {len(dists)}f")
    check("throw_contact", min(dists) < 0.45 and contact_frames >= 10,
          f"min {min(dists):.3f}m contact {contact_frames}/70f dist@dmg f{args.throw_damage_frame} {dists[dmg]:.3f}m")
    check("throw_receiver_outcome", rcv_hips[-1] < 0.6 and max(rcv_hips) - rcv_hips[-1] > 0.3,
          f"receiver hips y {rcv_hips[0]:.2f} -> max {max(rcv_hips):.2f} -> end {rcv_hips[-1]:.2f}")

    metrics["playable"] = not fails
    print("PLAYABLE:", "PASS" if not fails else f"FAIL {fails}")
    if args.out:
        json.dump(metrics, open(args.out, "w"), indent=1)
    if args.render:
        render_proof(rig, strike, atk, rcv, args.render, strike_lifts, pair_lifts)
        print("render", args.render)
    return 0 if not fails else 1


def render_proof(rig, strike, atk, rcv, path, strike_lifts=None, pair_lifts=None):
    """Skeleton-only proof tile (no mesh/texture): source grey vs retargeted colour."""
    from PIL import Image, ImageDraw
    panels = []
    for label, clip, frames in (("strike", strike, [0, 9, 19, 37]),
                                ("throw", None, [0, 30, 60, 100])):
        for f in frames:
            panels.append((f"{label} f{f + 1}", clip, f))
    W, H, cols = 1600, 900, 4
    img = Image.new("RGB", (W, H), (18, 18, 24))
    dr = ImageDraw.Draw(img)
    pw, ph = W // cols, H // 2
    bones_t = [(rig.parent[n], n) for n in TGT_ORDER if rig.parent[n] and n != "J_Hips"]
    bones_s = [(SRC_PAR[n], n) for n in SRC_ORDER if SRC_PAR[n]]
    inv = {v: k for k, v in rig.src_of.items() if v}
    for i, (label, clip, f) in enumerate(panels):
        ox, oy = (i % cols) * pw, (i // cols) * ph
        dr.rectangle([ox, oy, ox + pw - 1, oy + ph - 1], outline=(70, 70, 90))
        dr.text((ox + 8, oy + 6), label, fill=(230, 230, 230))
        floor_y = oy + ph - 30  # y=0 floor line (lane D clamp evidence)
        dr.line([ox + 4, floor_y, ox + pw - 4, floor_y], fill=(200, 80, 80), width=1)
        scale = ph / 2.6
        side = clip is not None  # strike: side view (Z fwd horizontal) shows extension
        def px(v, cx):
            h = v[2] if side else v[0]
            return (cx + h * scale * 0.8, oy + ph - 30 - v[1] * scale)
        if clip is not None:
            pos, _, _, src = retarget_frame(rig, clip, f,
                                            lift_y=strike_lifts[f] if strike_lifts else 0.0)
            cx = ox + pw / 2 - pos["J_Hips"][2] * scale * 0.8
            for a, b in bones_s:
                dr.line([px(src[a], cx), px(src[b], cx)], fill=(120, 120, 130), width=2)
            for a, b in bones_t:
                dr.line([px(pos[a], cx), px(pos[b], cx)], fill=(255, 190, 60), width=3)
        else:
            lift = pair_lifts[f] if pair_lifts else 0.0
            pa, _, _, _ = retarget_frame(rig, atk, f, lift_y=lift)
            pr, _, _, _ = retarget_frame(rig, rcv, f, lift_y=lift)
            cx = ox + pw / 2 - (pa["J_Hips"][0] + pr["J_Hips"][0]) / 2 * scale * 0.8
            for a, b in bones_t:
                dr.line([px(pa[a], cx), px(pa[b], cx)], fill=(255, 190, 60), width=3)
                dr.line([px(pr[a], cx), px(pr[b], cx)], fill=(90, 200, 255), width=3)
    img.save(path)


if __name__ == "__main__":
    sys.exit(main())
