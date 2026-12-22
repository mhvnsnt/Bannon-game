#!/usr/bin/env python3
"""Wire ALL 943 sentinel crowd/referee/prematch clips (motion 65535,
never CAM-bound, provenance = source_file bank only, no guessed
names/roles) into the Godot crowd/referee/prematch systems.

Two layers per bank, both in live rotation (owner Dec 20 10:17:
943/943 playing, fix withheld defects, models stay clean):
  body      full/reduced body-track clips, converted anim26 universal
            (mixamorig, bind-relative) -> Godot J_ pose format by the
            exact inverse of top-rope/tools/rig/k26_to_universal.py
            (q_raw = M^-1 q_out per k26_universal_bone_maps.json,
            Godot q=(x,-y,-z,w), hips/root from _root+_hipsLocal).
  companion dock-only clips (no body tracks in source): their actual
            _raw2k tracks play as the companion layer - named joints
            (J_Eye/J_Jaw/tongue/teeth/vector) on the performer, hash
            prop/camera tracks sampled as a track transform. Hash
            joints are NOT renamed/guessed onto body bones.

Defect fixes at bake (source endpoints preserved):
  arm snap/twist >60deg/frame: intermediate slerp keys inserted so
    per-frame step <=60 (same bar as anim26_rig_validate quarantine).
  hips placement outliers (>2m, arena seat world coords): hips x/z
    centred on first key (delta preserved), y centred on bank median
    first-key height. Scene owns placement (seat/corner/announcer).
  root travel: x/z stripped (engine owns position, idle/walk rule in
    prep_clips.py), root rotation kept relative to first key so
    in-clip turns survive without source facing double-turning.
  hips teleport steps >0.15m/frame (source reposition key, e.g.
    referee 235AAEEB hips step 1.15m): smoothstep redistribution
    over +-6 keys, endpoints preserved.
  clip-switch jumps: runtime 0.35s crossfade (main.gd sentinel player).

Usage:
  prep_sentinel_clips.py --write-registry <index_dir> <bundle_dir>
  prep_sentinel_clips.py <repo_root> <out_pack.json> [--bundle-dir DIR]
Registry: tools/godot-proof/sentinel_registry.json (landed in git).
Pack is generated (like clips.json), not duplicated in git.
"""
import argparse, collections, json, math, os, struct, sys, zipfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REGISTRY = os.path.join(HERE, "sentinel_registry.json")
BANKS = ("crowd", "referee", "prematch")
EXPECTED = {"crowd": 691, "referee": 106, "prematch": 146}
ARM = [f"mixamorig:{s}{j}" for s in ("Left", "Right")
       for j in ("Shoulder", "Arm", "ForeArm", "Hand")]
CORE = (["mixamorig:Hips", "mixamorig:Spine", "mixamorig:Spine1",
         "mixamorig:Spine2", "mixamorig:Neck", "mixamorig:Head"] + ARM +
        [f"mixamorig:{s}{j}" for s in ("Left", "Right")
         for j in ("UpLeg", "Leg", "Foot")])
# Godot majors (same set clips_match.json carries) -> universal name,
# inverse of k26_to_universal.name_map.
MAJORS = ["J_Hips", "J_Spine1", "J_Spine2", "J_Chest", "J_Neck",
          "J_Head", "J_Clavicle_L", "J_Shoulder_L", "J_Elbow_L",
          "J_Wrist_L", "J_Clavicle_R", "J_Shoulder_R", "J_Elbow_R",
          "J_Wrist_R", "J_Leg_L", "J_Knee_L", "J_Foot_L", "J_Toe_L",
          "J_Leg_R", "J_Knee_R", "J_Foot_R", "J_Toe_R"]


def universal_name(j):
    s = j[2:]; side = None
    if s.endswith(("_L", "_R")):
        side = "Left" if s[-1] == "L" else "Right"; s = s[:-2]
    base = {"Hips": "Hips", "Spine1": "Spine", "Spine2": "Spine1",
            "Chest": "Spine2", "Neck": "Neck", "Head": "Head"}
    if s in base and not side:
        return "mixamorig:" + base[s]
    limb = {"Clavicle": "Shoulder", "Shoulder": "Arm", "Elbow": "ForeArm",
            "Wrist": "Hand", "Leg": "UpLeg", "Knee": "Leg",
            "Foot": "Foot", "Toe": "ToeBase"}
    if side and s in limb:
        return "mixamorig:" + side + limb[s]
    return j


def scan_clip(d):
    p = d["performers"][0]; tracks = p.get("tracks") or {}
    max_norm = max_step = max_elbow = 0.0
    for j, tr in tracks.items():
        t = np.asarray(tr.get("t") or [], float)
        q = np.asarray(tr.get("q") or [], float)
        if len(q) != 4 * len(t) or not len(t):
            continue
        qq = q.reshape(-1, 4) / 1000.0
        norms = np.linalg.norm(qq, axis=1)
        max_norm = max(max_norm, float(np.max(np.abs(norms - 1))))
        if j in ARM and len(t) > 1:
            a, b = qq[:-1], qq[1:]
            na, nb = np.linalg.norm(a, axis=1), np.linalg.norm(b, axis=1)
            ok = (na > 0) & (nb > 0)
            if ok.any():
                dot = np.clip(np.abs(np.sum(a[ok] * b[ok], axis=1) /
                                     (na[ok] * nb[ok])), 0, 1)
                steps = (np.degrees(2 * np.arccos(dot)) /
                         np.maximum(1, np.diff(t)[ok]))
                if len(steps):
                    max_step = max(max_step, float(steps.max()))
        if j.endswith("ForeArm"):
            w = np.clip(np.abs(qq[:, 3] / np.maximum(norms, 1e-9)), 0, 1)
            max_elbow = max(max_elbow,
                            float(np.degrees(2 * np.arccos(w)).max()))
    hp = (np.asarray(p["_hipsLocal"].get("p") or [], float).reshape(-1, 3)
          / 10000 if p["_hipsLocal"].get("p") else np.zeros((1, 3)))
    ht = np.asarray(p["_hipsLocal"].get("t") or [0], float)
    hips_step = 0.0
    if len(hp) > 1 and len(ht) == len(hp):
        hips_step = float((np.linalg.norm(np.diff(hp, axis=0), axis=1) /
                           np.maximum(1, np.diff(ht))).max())
    rp = (np.asarray(p["_root"].get("p") or [], float).reshape(-1, 3)
          / 10000 if p["_root"].get("p") else np.zeros((1, 3)))
    raw = p.get("_raw2k") or {}
    return {
        "missing_core": [j for j in CORE if j not in tracks],
        "max_quat_norm_err": round(max_norm, 6),
        "max_arm_step_deg_per_frame": round(max_step, 2),
        "max_elbow_bend_deg": round(max_elbow, 2),
        "hips_abs_max_m": round(float(np.abs(hp).max()), 3),
        "hips_step_max_m_per_frame": round(hips_step, 4),
        "hips_first_m": [round(float(v), 4) for v in hp[0]],
        "root_xz_max_m": round(float(np.hypot(rp[:, 0], rp[:, 2]).max()), 3),
        "raw_track_count": len(raw),
        "named_raw_tracks": sorted(k for k in raw
                                   if k.startswith("J_") or k == "vector"),
    }


def write_registry(index_dir, bundle_dir):
    zips = {}
    banks = {}
    for bank in BANKS:
        idx = json.load(open(os.path.join(
            index_dir, f"{bank}_clips_index.json")))["clips"]
        assert len(idx) == EXPECTED[bank], (bank, len(idx))
        rows = []
        for c in idx:
            assert c["source_motion_id"] == 65535
            assert c["move_name"] is None and c["action_role"] is None
            if c["bundle"] not in zips:
                zips[c["bundle"]] = zipfile.ZipFile(
                    os.path.join(bundle_dir, c["bundle"]))
            d = json.loads(zips[c["bundle"]].read(c["clip_file"]))
            rt = d["_retarget"]
            assert rt["source_motion_id"] == 65535
            assert rt["source_file"] == c["source_file"]
            m = scan_clip(d)
            layer = "companion" if c["tracks"] == 1 else "body"
            fixes = []
            if layer == "companion":
                fixes.append("companion_layer_raw_tracks")
            if m["max_arm_step_deg_per_frame"] > 60:
                fixes.append("arm_snap_clamped_60deg_per_frame")
            if m["hips_abs_max_m"] > 2:
                fixes.append("hips_placement_normalized")
            if m["hips_step_max_m_per_frame"] > 0.15:
                fixes.append("hips_teleport_step_smoothed")
            if m["root_xz_max_m"] > 0.5:
                fixes.append("root_travel_stripped_scene_placement")
            rows.append({
                "bank": bank, "clip_id": c["clip_id"],
                "clip_file": c["clip_file"], "bundle": c["bundle"],
                "source_file": c["source_file"],
                "source_motion_id": 65535, "move_name": None,
                "action_role": None, "duration_s": c["duration_s"],
                "fps": c["fps"], "frames": c["frames"],
                "tracks": c["tracks"], "layer": layer,
                "status": "playing", "fixes": fixes, "rig": m,
            })
        banks[bank] = rows
        print(bank, len(rows),
              collections.Counter(r["layer"] for r in rows),
              collections.Counter(f for r in rows for f in r["fixes"]))
    # bank median first-key hips height (placement normalization target)
    medians = {}
    for bank, rows in banks.items():
        ys = sorted(r["rig"]["hips_first_m"][1] for r in rows
                    if r["layer"] == "body" and r["rig"]["hips_abs_max_m"] <= 2)
        medians[bank] = ys[len(ys) // 2] if ys else 0.0
    reg = {
        "schema": "bannon/sentinel-crowd-referee-prematch/v1",
        "provenance": ("exact _retarget.source_file bank only; sentinel "
                       "motion 65535, never CAM-bound; move_name/"
                       "action_role null in source, never guessed"),
        "counts": {b: len(r) for b, r in banks.items()},
        "total": sum(len(r) for r in banks.values()),
        "playing": sum(len(r) for r in banks.values()),
        "hips_median_first_y_m": medians,
        "banks": banks,
    }
    with open(REGISTRY, "w") as fh:
        json.dump(reg, fh, indent=1); fh.write("\n")
    print("registry", REGISTRY, os.path.getsize(REGISTRY), "bytes",
          "medians", medians)


def slerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0:
        b = -b; d = -d
    if d > 0.9995:
        r = a + t * (b - a); return r / np.linalg.norm(r)
    th = math.acos(min(1.0, d))
    return (math.sin((1 - t) * th) * a +
            math.sin(t * th) * b) / math.sin(th)


def clamp_arm_keys(t, Q, max_deg=60.0):
    """Insert intermediate keys so per-frame step <= max_deg."""
    out_t, out_q = [t[0]], [Q[0]]
    fixed = 0
    for i in range(1, len(t)):
        dt = max(1, t[i] - t[i - 1])
        dot = min(1.0, abs(float(np.dot(Q[i - 1], Q[i]))))
        ang = math.degrees(2 * math.acos(dot))
        n = int(math.ceil(ang / (max_deg * dt))) if ang > max_deg * dt else 1
        if n > 1:
            fixed += 1
            for k in range(1, n):
                out_t.append(t[i - 1] + dt * k / n)
                out_q.append(slerp(Q[i - 1], Q[i], k / n))
        out_t.append(t[i]); out_q.append(Q[i])
    return out_t, out_q, fixed


def bake(root, out_path, bundle_dir):
    reg = json.load(open(REGISTRY))
    maps = json.load(open(os.path.join(
        root, "top-rope/docs/rig/k26_universal_bone_maps.json")))
    inv = {k: np.linalg.inv(np.array(v, float))
           for k, v in maps["bones"].items()}
    if not bundle_dir:
        bundle_dir = os.path.join(
            root, "top-rope/assets/bundles/anim26")
    zips = {}
    pack = {"schema": "bannon/sentinel-pack/v2", "banks": {}}
    blob = []  # float32 data, offsets in float units (manifest+bin:
    # JSON Variant arrays for 943 clips OOM Godot under shared load)
    def put(vals):
        off = len(blob); blob.extend(float(v) for v in vals)
        return [off, len(vals)]
    stats = {}
    for bank in BANKS:
        rows = reg["banks"][bank]
        assert len(rows) == EXPECTED[bank]
        clips = []
        arm_fixed = hips_fixed = hips_step_fixed = 0
        max_step_after = 0.0
        for r in rows:
            if r["bundle"] not in zips:
                path = os.path.join(bundle_dir, r["bundle"])
                if not os.path.exists(path):
                    sys.exit(f"FAIL: sentinel bundle missing: {path} "
                             "(checkout top-rope/assets/bundles/anim26/"
                             "anim26_{42,43,54,55}_base.zip)")
                zips[r["bundle"]] = zipfile.ZipFile(path)
            d = json.loads(zips[r["bundle"]].read(r["clip_file"]))
            p = d["performers"][0]
            clip = {"id": r["clip_id"], "layer": r["layer"],
                    "dur": r["duration_s"], "frames": r["frames"],
                    "fps": r["fps"], "tracks": []}
            if r["layer"] == "body":
                tracks = p["tracks"]
                for jn in MAJORS:
                    un = universal_name(jn)
                    tr = tracks.get(un)
                    if tr is None:
                        continue
                    t = [float(v) for v in tr["t"]]
                    Q = np.asarray(tr["q"], float).reshape(-1, 4) / 1000.0
                    # inverse bone map: q_raw_xyzw = M^-1 q_out
                    Qraw = Q @ inv[un].T
                    Qraw /= np.linalg.norm(Qraw, axis=1)[:, None]
                    # Godot q = (x,-y,-z,w)
                    Qg = Qraw * np.array([1, -1, -1, 1])
                    if un in ARM:
                        t, qlist, fx = clamp_arm_keys(t, list(Qg))
                        arm_fixed += fx
                        Qg = np.array(qlist)
                        for i in range(1, len(t)):
                            dot = min(1.0, abs(float(np.dot(
                                Qg[i - 1], Qg[i]))))
                            step = (math.degrees(2 * math.acos(dot)) /
                                    max(1.0, t[i] - t[i - 1]))
                            max_step_after = max(max_step_after, step)
                    clip["tracks"].append(
                        [jn, put([round(v, 2) for v in t]),
                         put([round(float(v), 4) for v in Qg.ravel()])])
                # root rotation relative to first key, travel stripped
                rq = np.asarray(p["_root"]["q"], float).reshape(-1, 4) / 1000.0
                # root_map diag(1,1,-1,1): raw=(x,y,-z,w); Godot=(x,-y,z,w)
                Rg = rq * np.array([1, -1, 1, 1])
                Rg /= np.linalg.norm(Rg, axis=1)[:, None]
                q0 = Rg[0]
                q0inv = np.array([-q0[0], -q0[1], -q0[2], q0[3]])
                rel = []
                for q in Rg:
                    # q_rel = q0^-1 * q (xyzw Hamilton)
                    x1, y1, z1, w1 = q0inv; x2, y2, z2, w2 = q
                    rel.append([
                        w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
                        w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
                        w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
                        w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2])
                clip["root"] = [put([float(v) for v in p["_root"]["t"]]),
                                put([round(float(v), 4)
                                     for v in np.array(rel).ravel()])]
                # hips pose offset (Godot): x/z delta from first key,
                # y preserved unless placement outlier
                hp = (np.asarray(p["_hipsLocal"]["p"], float)
                      .reshape(-1, 3) / 10000)
                outlier = r["rig"]["hips_abs_max_m"] > 2
                if outlier:
                    hips_fixed += 1
                y0 = (reg["hips_median_first_y_m"][bank] if outlier
                      else hp[0][1])
                hips = np.column_stack([
                    hp[:, 0] - hp[0][0],
                    -(hp[:, 1] - hp[0][1] + y0),
                    -(hp[:, 2] - hp[0][2])])
                # Hips teleport step smoothing (endpoints preserved).
                ht = np.asarray(p["_hipsLocal"]["t"], float)
                for _pass in range(8):
                    if len(hips) < 3:
                        break
                    steps = (np.linalg.norm(np.diff(hips, axis=0), axis=1) /
                             np.maximum(1, np.diff(ht)))
                    bad = np.nonzero(steps > 0.15)[0]
                    if not len(bad):
                        break
                    hips_step_fixed += 1
                    i = int(bad[0])
                    lo = max(0, i - 6); hi = min(len(hips) - 1, i + 7)
                    for k in range(lo, hi + 1):
                        a = (k - lo) / max(1, hi - lo)
                        a = a * a * (3 - 2 * a)
                        hips[k] = hips[lo] * (1 - a) + hips[hi] * a
                clip["hips"] = [put([float(v) for v in p["_hipsLocal"]["t"]]),
                                put([round(float(v), 4) for v in hips.ravel()])]
                # Referee ring-safe (Dec22): ambient in-ring rotation
                # only clips whose hips never drop toward prone/kneel
                # (standing hips y~-0.02, prone ~-0.96 in pack space).
                # All 106 stay packed/playing; fall/kneel clips are
                # reserved for source context (pin/count override).
                if bank == "referee":
                    relq = np.array(rel)
                    root_ang = float(np.degrees(2 * np.arccos(
                        np.clip(np.abs(relq @ relq[0]), 0, 1))).max())
                    clip["ring_safe"] = bool(
                        float(hips[:, 1].min()) >= -0.35
                        and float(hips[:, 1].max()
                                  - hips[:, 1].min()) <= 0.40
                        and root_ang <= 30.0)
            else:
                raw = p.get("_raw2k") or {}
                for name in r["rig"]["named_raw_tracks"]:
                    tr = raw[name]
                    Q = np.asarray(tr["q"], float).reshape(-1, 4) / 1000.0
                    Qg = Q * np.array([1, -1, -1, 1])
                    Qg /= np.linalg.norm(Qg, axis=1)[:, None]
                    clip["tracks"].append(
                        [name, put([float(v) for v in tr["t"]]),
                         put([round(float(v), 4) for v in Qg.ravel()])])
                # hash prop/camera track: most-keyed track with p,
                # played as track transform (never renamed)
                cand = [(len(v.get("t") or []), k, v) for k, v in raw.items()
                        if not (k.startswith("J_") or k == "vector")
                        and v.get("p")]
                if cand:
                    cand.sort(reverse=True)
                    _, hname, tr = cand[0]
                    Q = np.asarray(tr["q"], float).reshape(-1, 4) / 1000.0
                    Qg = Q * np.array([1, -1, -1, 1])
                    Qg /= np.linalg.norm(Qg, axis=1)[:, None]
                    P = (np.asarray(tr["p"], float).reshape(-1, 3) / 10000)
                    Pg = np.column_stack([P[:, 0] - P[0][0],
                                          -(P[:, 1] - P[0][1]),
                                          -(P[:, 2] - P[0][2])])
                    clip["prop"] = {"hash": hname,
                                    "t": put([float(v) for v in tr["t"]]),
                                    "q": put([round(float(v), 4)
                                              for v in Qg.ravel()]),
                                    "p": put([round(float(v), 4)
                                              for v in Pg.ravel()])}
                clip["raw_track_count"] = r["rig"]["raw_track_count"]
            clips.append(clip)
        pack["banks"][bank] = clips
        stats[bank] = {"clips": len(clips),
                       "body": sum(c["layer"] == "body" for c in clips),
                       "companion": sum(c["layer"] == "companion"
                                        for c in clips),
                       "arm_segments_clamped": arm_fixed,
                       "hips_normalized": hips_fixed,
                       "hips_steps_smoothed": hips_step_fixed,
                       "max_arm_step_after": round(max_step_after, 2),
                       "ring_safe": sum(1 for c in clips
                                        if c.get("ring_safe"))}
        print(bank, stats[bank])
    pack["stats"] = stats
    pack["total"] = sum(s["clips"] for s in stats.values())
    assert pack["total"] == 943
    bin_path = out_path.rsplit(".", 1)[0] + ".bin"
    with open(bin_path, "wb") as fh:
        fh.write(struct.pack("<%df" % len(blob), *blob))
    pack["data_floats"] = len(blob)
    with open(out_path, "w") as fh:
        json.dump(pack, fh, separators=(",", ":"))
    print(out_path, os.path.getsize(out_path), "bytes", bin_path,
          os.path.getsize(bin_path), "bytes total", pack["total"])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write-registry", nargs=2,
                    metavar=("INDEX_DIR", "BUNDLE_DIR"))
    ap.add_argument("--bundle-dir")
    ap.add_argument("args", nargs="*")
    a = ap.parse_args()
    if a.write_registry:
        write_registry(*a.write_registry)
    else:
        bake(a.args[0], a.args[1], a.bundle_dir)


if __name__ == "__main__":
    main()
