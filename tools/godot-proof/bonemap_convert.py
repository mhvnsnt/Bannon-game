#!/usr/bin/env python3
"""Bone-map conversion: VPW2/AKI/NM position clips + Tekken WH bake -> Bannon
godot-proof clip format ({name:{label,fps,frames,root_mode,tracks:{J:{q,t}}}}).

Method (docs/evidence/bone-map-dec21 plan, executed Dec 22):
- Source banks are position-only (VPW2 26 joints, AKI/NM 18 joints, Tekken WH
  FK positions from rot_xyzw + skeleton.json). Conversion solves each target
  bone's world orientation from the source segment direction (primary axis)
  plus a secondary reference (torso left axis for spine/head/foot, hinge axis
  cross(seg1,seg2) for elbow/knee chains, torso forward for clavicle/wrist),
  mapped from the target rig's rest frame (REF_T-adjusted rest positions,
  exactly as tools/godot-proof/main.gd _load_fighter/_apply_blended).
- Bone lengths are the target rig's (source proportions are stylized:
  VPW2 foot ank->to 0.382 m, AKI upper arm 0.351 m); directions are source.
- q replaces rest local rotation, t offsets rest_pos (prep_clips convention).
  Only J_Root carries translation (pelvis placement, root_mode=preserve);
  every other t is zero, helpers/fingers stay at rest (cleanliness reset).
- VPW2/AKI/NM source frame is x-forward / z-left; world directions are
  preserved verbatim. Tekken WH frame is z-forward / x-left; rotated yaw
  (x,y,z)->(z,y,-x) so the pair faces +X like Bannon paired clips.
- Pair placement: VPW2 per-key root added (file root_note). AKI/NM root
  OM-x/z was dropped by their converter, so receiver placement is a measured
  fit (search offset/yaw minimizing capsule penetration + contact distance),
  recorded in the report, never claimed source-exact. Tekken root_t is used
  as hips world position with a measured pair offset search on top if the
  baked roots do not contact (recorded either way).
"""
import gzip, json, math, os, struct, sys
import numpy as np

REF_T = {
    "J_Spine1": (1, 0, 0), "J_Spine2": (1, 0, 0), "J_Chest": (1, 0, 0),
    "J_Neck": (1, 0, 0), "J_Head": (1, 0, 0),
    "J_Clavicle_L": (0.1621, 0.0231, -0.0809), "J_Shoulder_L": (1, 0, 0),
    "J_Elbow_L": (1, 0, 0), "J_Wrist_L": (1, 0, 0),
    "J_Clavicle_R": (0.1621, -0.0231, -0.0809), "J_Shoulder_R": (1, 0, 0),
    "J_Elbow_R": (1, 0, 0), "J_Wrist_R": (1, 0, 0),
    "J_Leg_L": (-0.0709, 0.1069, 0.0007), "J_Knee_L": (1, 0, 0),
    "J_Foot_L": (1, 0, 0), "J_Toe_L": (1, 0, 0),
    "J_Leg_R": (-0.0709, -0.1069, 0.0007), "J_Knee_R": (1, 0, 0),
    "J_Foot_R": (1, 0, 0), "J_Toe_R": (1, 0, 0),
}
MAJORS = ["J_Hips", "J_Spine1", "J_Spine2", "J_Chest", "J_Neck", "J_Head",
          "J_Clavicle_L", "J_Shoulder_L", "J_Elbow_L", "J_Wrist_L",
          "J_Clavicle_R", "J_Shoulder_R", "J_Elbow_R", "J_Wrist_R",
          "J_Leg_L", "J_Knee_L", "J_Foot_L", "J_Toe_L",
          "J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]


def qmat(q):
    x, y, z, w = q
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def matq(R):
    t = np.trace(R)
    if t > 0:
        s = math.sqrt(t + 1) * 2
        q = np.array([(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s,
                      (R[1, 0] - R[0, 1]) / s, s / 4])
    elif R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]:
        s = math.sqrt(1 + R[0, 0] - R[1, 1] - R[2, 2]) * 2
        q = np.array([s / 4, (R[0, 1] + R[1, 0]) / s,
                      (R[0, 2] + R[2, 0]) / s, (R[2, 1] - R[1, 2]) / s])
    elif R[1, 1] > R[2, 2]:
        s = math.sqrt(1 + R[1, 1] - R[0, 0] - R[2, 2]) * 2
        q = np.array([(R[0, 1] + R[1, 0]) / s, s / 4,
                      (R[1, 2] + R[2, 1]) / s, (R[0, 2] - R[2, 0]) / s])
    else:
        s = math.sqrt(1 + R[2, 2] - R[0, 0] - R[1, 1]) * 2
        q = np.array([(R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s,
                      s / 4, (R[1, 0] - R[0, 1]) / s])
    return q / np.linalg.norm(q)


def norm(v):
    v = np.asarray(v, float)
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else None


class Rig:
    """Target 175-joint rig rest (majors), REF_T-adjusted like main.gd."""

    def __init__(self, glb_path):
        d = open(glb_path, "rb").read()
        ln = struct.unpack("<I", d[12:16])[0]
        g = json.loads(d[20:20 + ln])
        parent = {}
        for i, n in enumerate(g["nodes"]):
            for c in n.get("children", []):
                parent[c] = i
        self.parent, self.rest_pos, self.rest_q = {}, {}, {}
        for i, n in enumerate(g["nodes"]):
            name = n.get("name")
            if name not in MAJORS and name != "J_Root":
                continue
            pn = g["nodes"][parent[i]].get("name") if i in parent else ""
            self.parent[name] = pn if pn in MAJORS or pn == "J_Root" else ""
            t = np.array(n.get("translation", [0, 0, 0]), float)
            if name in REF_T and np.linalg.norm(t) > 1e-6:
                t = norm(REF_T[name]) * np.linalg.norm(t)
            self.rest_pos[name] = t
            self.rest_q[name] = np.array(n.get("rotation", [0, 0, 0, 1]), float)
        # rest global orientation/position (root identity at origin)
        self.G0, self.P0 = {}, {}
        for name in ["J_Root"] + MAJORS:
            p = self.parent[name]
            R = qmat(self.rest_q[name])
            if p:
                self.G0[name] = self.G0[p] @ R
                self.P0[name] = self.P0[p] + self.G0[p] @ self.rest_pos[name]
            else:
                self.G0[name] = R
                self.P0[name] = self.rest_pos[name].copy()
        self.left0 = norm(self.P0["J_Shoulder_L"] - self.P0["J_Shoulder_R"])
        self.bind_lengths = {}
        for name in MAJORS:
            p = self.parent[name]
            if p:
                self.bind_lengths[f"{p}->{name}"] = float(
                    np.linalg.norm(self.P0[name] - self.P0[p]))


def frame_rot(a0, b0, a, b):
    """World rotation Q mapping orthonormal frame(a0,b0) to frame(a,b)."""
    def frame(x, y):
        x = norm(x)
        y = norm(y - x * np.dot(x, y)) if x is not None else None
        if x is None or y is None:
            return None
        return np.column_stack([x, y, np.cross(x, y)])
    F0, F1 = frame(a0, b0), frame(a, b)
    if F0 is None or F1 is None:
        return None
    return F1 @ F0.T


def solve_frame(rig, S):
    """S: source points dict (numpy). Returns desired global R per major."""
    S = dict(S)
    # Floor IK correction: NM v1 pelvis ride drops the body while leg
    # rotations stay standing, putting ankles under the mat. When the
    # shifted ankle is below floor, re-solve knee by two-bone IK to the
    # ankle clamped at floor height (pole = source knee), target lengths.
    for side in "LR":
        hip, kn, ank = S[f"hip{side}"], S[f"kn{side}"], S[f"ank{side}"]
        if ank[1] < 0.0:
            target = ank.copy()
            target[1] = 0.04
            L1, L2 = 0.474, 0.486
            d = np.linalg.norm(target - hip)
            d = min(max(d, abs(L1 - L2) + 0.01), L1 + L2 - 0.01)
            axis = norm(target - hip)
            a = (L1 * L1 - L2 * L2 + d * d) / (2 * d)
            h = math.sqrt(max(0.0, L1 * L1 - a * a))
            pole = kn - (hip + axis * a)
            pole = norm(pole - axis * np.dot(axis, pole))
            if pole is None:
                pole = np.array([1.0, 0, 0])
            S[f"kn{side}"] = hip + axis * a + pole * h
            S[f"ank{side}"] = hip + axis * d
            if S.get(f"toe{side}") is not None:
                S[f"toe{side}"] = S[f"ank{side}"] + np.array([0.19, -0.02, 0])
    left = norm(S["shL"] - S["shR"]) if "shL" in S else rig.left0
    hip_left = norm(S["hipL"] - S["hipR"])
    up_t = norm(S["neck"] - S["chest"])
    fwd = norm(np.cross(up_t, left)) if up_t is not None else None
    if fwd is None:
        fwd = np.array([1.0, 0, 0])
    G = {}

    def set_bone(name, a_child, a_from, a_to, b_desired, b0=None):
        a0 = rig.P0[a_child] - rig.P0[name] if a_child else None
        if a_child is None:  # head: reference axis is neck->head rest dir
            a0 = rig.P0["J_Head"] - rig.P0["J_Neck"]
        a = S[a_to] - S[a_from]
        Q = frame_rot(a0, b0 if b0 is not None else rig.left0, a, b_desired)
        if Q is None:
            G[name] = rig.G0[name]
        else:
            G[name] = Q @ rig.G0[name]

    set_bone("J_Hips", "J_Spine1", "pelvis", "spineLow", hip_left,
             rig.P0["J_Leg_L"] - rig.P0["J_Leg_R"])
    set_bone("J_Spine1", "J_Spine2", "spineLow", "spineMid", left)
    set_bone("J_Spine2", "J_Chest", "spineMid", "chest", left)
    set_bone("J_Chest", "J_Neck", "chest", "neck", left)
    set_bone("J_Neck", "J_Head", "neck", "head", left)
    set_bone("J_Head", None, "neck", "head", left)
    for side in "LR":
        clav, sh, el = f"clav{side}", f"sh{side}", f"el{side}"
        wr, ha = f"wr{side}", f"ha{side}"
        hip, kn, ank, toe = f"hip{side}", f"kn{side}", f"ank{side}", f"toe{side}"
        if clav in S:
            set_bone(f"J_Clavicle_{side}", f"J_Shoulder_{side}",
                     clav, sh, fwd, np.array([0.0, 0, 1]))
        else:
            G[f"J_Clavicle_{side}"] = G["J_Chest"] @ (
                rig.G0["J_Chest"].T @ rig.G0[f"J_Clavicle_{side}"])
        hinge_arm = norm(np.cross(S[el] - S[sh], S[wr] - S[el]))
        if hinge_arm is None or np.dot(hinge_arm, left) < 0:
            hinge_arm = left if hinge_arm is None else -hinge_arm
        set_bone(f"J_Shoulder_{side}", f"J_Elbow_{side}", sh, el, hinge_arm)
        set_bone(f"J_Elbow_{side}", f"J_Wrist_{side}", el, wr, hinge_arm)
        if ha in S and np.linalg.norm(S[ha] - S[wr]) > 1e-6:
            a0 = rig.P0[f"J_Wrist_{side}"] - rig.P0[f"J_Elbow_{side}"]
            Q = frame_rot(a0, rig.left0, S[ha] - S[wr], hinge_arm)
            G[f"J_Wrist_{side}"] = (Q @ rig.G0[f"J_Wrist_{side}"]
                                    if Q is not None else rig.G0[f"J_Wrist_{side}"])
        else:
            G[f"J_Wrist_{side}"] = G[f"J_Elbow_{side}"] @ (
                rig.G0[f"J_Elbow_{side}"].T @ rig.G0[f"J_Wrist_{side}"])
        hinge_leg = norm(np.cross(S[kn] - S[hip], S[ank] - S[kn]))
        if hinge_leg is None or np.dot(hinge_leg, left) < 0:
            hinge_leg = left if hinge_leg is None else -hinge_leg
        set_bone(f"J_Leg_{side}", f"J_Knee_{side}", hip, kn, hinge_leg)
        set_bone(f"J_Knee_{side}", f"J_Foot_{side}", kn, ank, hinge_leg)
        if toe in S and S[toe] is not None:
            set_bone(f"J_Foot_{side}", f"J_Toe_{side}", ank, toe, hip_left)
        else:
            # AKI/NM: ft is the foot end; toe continues forward-horizontal
            # when planted, else along shin direction.
            shin = norm(S[ank] - S[kn])
            toe_dir = fwd.copy()
            toe_dir[1] = -0.15
            if S[ank][1] > 0.35 and shin is not None:
                toe_dir = shin
            a0 = rig.P0[f"J_Toe_{side}"] - rig.P0[f"J_Foot_{side}"]
            Q = frame_rot(a0, rig.left0, toe_dir, hip_left)
            G[f"J_Foot_{side}"] = (Q @ rig.G0[f"J_Foot_{side}"]
                                   if Q is not None else rig.G0[f"J_Foot_{side}"])
        G[f"J_Toe_{side}"] = G[f"J_Foot_{side}"] @ (
            rig.G0[f"J_Foot_{side}"].T @ rig.G0[f"J_Toe_{side}"])
    return G


def convert_frames(rig, frames):
    """frames: list of (pelvis_world, S points). Returns clip tracks + FK."""
    tracks = {bn: {"q": [], "t": []} for bn in ["J_Root"] + MAJORS}
    fk = []
    prev_q = {}
    for pelvis, S in frames:
        G = solve_frame(rig, S)
        local = {}
        for bn in MAJORS:
            p = rig.parent[bn]
            Gp = G[p] if p in G else np.eye(3)
            local[bn] = matq(Gp.T @ G[bn])
            if bn in prev_q and np.dot(local[bn], prev_q[bn]) < 0:
                local[bn] = -local[bn]
            prev_q[bn] = local[bn]
        root_t = pelvis - rig.rest_pos["J_Hips"]
        tracks["J_Root"]["q"].append([0, 0, 0, 1])
        tracks["J_Root"]["t"].append([round(float(v), 5) for v in root_t])
        for bn in MAJORS:
            tracks[bn]["q"].append([round(float(v), 6) for v in local[bn]])
            tracks[bn]["t"].append([0, 0, 0])
        fk.append(fk_pose(rig, G, pelvis))
    return tracks, fk


def fk_pose(rig, G, pelvis):
    """World joint positions + global quats from desired global rotations."""
    P, Q = {}, {}
    P["J_Root"] = pelvis - rig.rest_pos["J_Hips"]
    Q["J_Root"] = np.array([0, 0, 0, 1.0])
    for bn in MAJORS:
        p = rig.parent[bn]
        Gp = G[p] if p in G else np.eye(3)
        P[bn] = P[p] + Gp @ rig.rest_pos[bn]
        Q[bn] = matq(G[bn])
    return {"pos": P, "quat": Q}


# ---- source loaders -------------------------------------------------------

def aki_points(pose):
    S = {k: np.array(v, float) for k, v in pose.items()}
    for side in "LR":
        S[f"wr{side}"] = S[f"ha{side}"]  # hand end = wrist point (18-joint)
        S[f"ank{side}"] = S[f"ft{side}"]
        S[f"toe{side}"] = None
        S.pop(f"ha{side}", None)
    return S


def vpw2_points(pose):
    S = {k: np.array(v, float) for k, v in pose.items()}
    for side in "LR":
        S[f"ha{side}"] = S[f"fi{side}"]  # hand direction wr->fi
        S[f"toe{side}"] = S[f"to{side}"]
    return S


def load_position_clip(path):
    raw = open(path, "rb").read()
    if path.endswith(".jgz"):
        raw = gzip.decompress(raw)
    return json.loads(raw)


def position_frames(clip, bank, offset=np.zeros(3), yaw_deg=0.0):
    """Return [(pelvis_world, S)] with placement offset/yaw applied."""
    th = math.radians(yaw_deg)
    Ry = np.array([[math.cos(th), 0, math.sin(th)], [0, 1, 0],
                   [-math.sin(th), 0, math.cos(th)]])
    # root-height scale by leg-length ratio (target thigh+shin 0.960 m);
    # AKI/NM legs are shorter, unscaled pelvis puts toes under the mat.
    legs = []
    for k in clip["keys"]:
        p = k["pose"]
        ank = p.get("ankL", p.get("ftL"))
        legs.append(np.linalg.norm(np.array(p["knL"]) - np.array(p["hipL"]))
                    + np.linalg.norm(np.array(ank) - np.array(p["knL"])))
    y_scale = 0.960 / float(np.median(legs)) if legs else 1.0
    out = []
    for k in clip["keys"]:
        S = vpw2_points(k["pose"]) if bank == "vpw2" else aki_points(k["pose"])
        root = k.get("root", [0, 0])
        pelvis = np.array([root[0], k["pose"]["pelvis"][1] * y_scale,
                           root[1]], float)
        # points are pelvis-relative in x/z for VPW2 (pelvis x/z=0); AKI/NM
        # pose is already pelvis-centred x/z=0. Shift all points by root.
        # NM v1 converter: pose FK does not ride pelvis (hip y fixed
        # 0.885, pelvis OM-y separate); shift body by pelvis drop from
        # standing pelvis height 0.9223. AKI v2 already rides.
        ride = (k["pose"]["pelvis"][1] - 0.9223) if bank == "nm" else \
            k["pose"]["pelvis"][1] * (y_scale - 1.0)
        shift = np.array([root[0], ride, root[1]], float)
        S2 = {}
        for key, v in S.items():
            if v is None:
                S2[key] = None
            else:
                S2[key] = Ry @ (v + shift - pelvis) + pelvis
        out.append((Ry @ (pelvis - pelvis) + pelvis + offset,
                    {k2: (v2 + offset if v2 is not None else None)
                     for k2, v2 in S2.items()}))
    return out


def tekken_frames(skel, clip):
    rest = {j["name"]: np.array(j["rest"], float) for j in skel["joints"]}
    parent = {j["name"]: j["parent"] for j in skel["joints"]}
    order = [j["name"] for j in skel["joints"]]
    out = []
    for fi in range(len(clip["root_t"])):
        G, P = {}, {}
        for b in order:
            R = qmat(clip["rot_xyzw"][b][fi])
            if parent[b] is None:
                G[b] = R
                P[b] = np.zeros(3)  # relative; pelvis added below
            else:
                G[b] = G[parent[b]] @ R
                P[b] = P[parent[b]] + G[parent[b]] @ (rest[b] - rest[parent[b]])

        # WH pairs.json: root_t x = pair forward axis, receiver at origin
        # facing thrower. Pelvis world = root_t verbatim in pair frame
        # (x forward, y up, z lateral); joint offsets rotate skeleton
        # z-forward/x-left -> x-forward.
        pelvis = np.array(clip["root_t"][fi], float)
        pelvis[1] *= 0.960 / 0.860  # Tekken leg 0.44+0.42 vs target 0.960
        def rot(v):
            return np.array([v[2], v[1], -v[0]], float) + pelvis
        # WH Spine rest == Hips rest (same point): hips->spine direction is
        # degenerate. Divide Hips->Chest into thirds for the three target
        # spine segments (direction exact, curve unheld in source).
        S = {
            "pelvis": rot(P["Hips"]),
            "spineLow": rot(P["Hips"] + (P["Chest"] - P["Hips"]) / 3),
            "spineMid": rot(P["Hips"] + (P["Chest"] - P["Hips"]) * 2 / 3),
            "chest": rot(P["Chest"]), "neck": rot(P["Neck"]),
            "head": rot(P["Head"]),
        }
        for side, pre in (("L", "Left"), ("R", "Right")):
            S[f"clav{side}"] = rot(P[f"{pre}Shoulder"])
            S[f"sh{side}"] = rot(P[f"{pre}Arm"])
            S[f"el{side}"] = rot(P[f"{pre}ForeArm"])
            S[f"wr{side}"] = rot(P[f"{pre}Hand"])
            S[f"hip{side}"] = rot(P[f"{pre}UpLeg"])
            S[f"kn{side}"] = rot(P[f"{pre}Leg"])
            S[f"ank{side}"] = rot(P[f"{pre}Foot"])
            S[f"toe{side}"] = rot(P[f"{pre}ToeBase"])
        out.append((S["pelvis"].copy(), S))
    return out


def shift_frames(frames, offset, yaw_deg=0.0, pivot=None):
    th = math.radians(yaw_deg)
    Ry = np.array([[math.cos(th), 0, math.sin(th)], [0, 1, 0],
                   [-math.sin(th), 0, math.cos(th)]])
    if pivot is None:
        pivot = frames[0][0]
    out = []
    for pelvis, S in frames:
        p2 = Ry @ (pelvis - pivot) + pivot + offset
        S2 = {k: (Ry @ (v - pivot) + pivot + offset if v is not None else None)
              for k, v in S.items()}
        out.append((p2, S2))
    return out
