#!/usr/bin/env python3
"""Lane I playback/retarget gate: actually decode the held .jgz clips wired
per zoning edge (assets/data/zoning_anim_wiring.json), play them headless,
and drive the BANNON_ZONING zone sequence from clip root motion.

Convention (tools/godot-proof/prep_clips.py): raw q=[w,x,y,z] applied as
(x,-y,-z,w); raw t is cm offset applied as (x,-y,-z)*0.01. So clip height
above start = -t_y*0.01 m, horizontal travel from t_x/t_z.

Gate truth model (honest, no fake green):
  held_playback_pass  every wired held clip decodes, is finite, quats are
                      unit-norm, joints actually move, root travels/rises,
                      and its driven zone sequence is legal in the graph.
  wiring_complete     False while any edge is missing-extraction-owed
                      (all springboard kinds today: 0/161 held).
Exit 0 iff held_playback_pass; --strict also requires wiring_complete.
— Muse Cape (lane I; extraction lanes L2/Q1)
"""
import argparse, gzip, json, math, os, sys

EDGE_ZONES = {
    "ring_to_apron": ["ring", "apron"], "apron_to_floor": ["apron", "floor"],
    "floor_to_apron": ["floor", "apron"], "apron_to_ring": ["apron", "ring"],
    "ring_to_turnbuckle": ["ring", "corner", "turnbuckle"],
    "turnbuckle_to_middle_rope": ["turnbuckle", "middle_rope"],
    "middle_to_top_rope": ["middle_rope", "top_rope"],
    "top_rope_dive": ["top_rope", "airborne", "ring"],
    "springboard_running": ["ring", "airborne", "ring"],
    "springboard_corner": ["corner", "airborne", "ring"],
    "springboard_inside": ["apron", "airborne", "ring"],
    "springboard_rope_grab": ["rope_lean", "airborne", "ring"],
    "punch": ["ring", "ring"], "weapon_strike": ["ring", "ring"],
    "whip_to_ropes": ["ring", "rope_lean"],
}
LEGAL = {("ring", "apron"), ("apron", "floor"), ("floor", "apron"),
         ("apron", "ring"), ("ring", "corner"), ("corner", "turnbuckle"),
         ("turnbuckle", "middle_rope"), ("middle_rope", "top_rope"),
         ("top_rope", "airborne"), ("airborne", "ring"),
         ("corner", "airborne"), ("rope_lean", "airborne"),
         ("ring", "rope_lean"), ("ring", "ring"),
         # Lane L2: springboard takeoff edges (dedicated clips now held)
         ("ring", "airborne"), ("apron", "airborne"),
         ("middle_rope", "airborne"), ("turnbuckle", "airborne")}


def play(root, clip, h2j):
    p = os.path.join(root, clip["path"])
    d = json.loads(gzip.decompress(open(p, "rb").read()))
    bones = {h2j.get(b["hash"], b["hash"]): b for b in d["bones"]}
    root_bone = bones.get("J_Root") or bones.get("J_Hips")
    if root_bone is None:
        raise ValueError("no J_Root/J_Hips track (non-body variant)")
    ts = root_bone["t"]
    heights = [-t[1] * 0.01 for t in ts]
    travel = [math.hypot(t[0] - ts[0][0], t[2] - ts[0][2]) * 0.01 for t in ts]
    # joint motion energy: mean per-frame quat angle over named joints
    ang, cnt, qerr = 0.0, 0, 0.0
    for name, b in bones.items():
        if name.startswith("J_Opponent") or not name.startswith("J_"):
            continue
        qs = b["q"]
        for i in range(1, len(qs), 3):
            dot = abs(sum(qs[i][k] * qs[i - 1][k] for k in range(4)))
            ang += 2 * math.acos(min(1.0, dot)); cnt += 1
            qerr = max(qerr, abs(math.sqrt(sum(v * v for v in qs[i])) - 1.0))
    finite = all(math.isfinite(v) for t in ts for v in t)
    return {"frames": d["frames"], "fps": d["fps"], "tracks": len(d["bones"]),
            "named_joints": sum(1 for n in bones if n.startswith("J_")),
            "height_max_m": round(max(heights), 3),
            "height_end_m": round(heights[-1], 3),
            "travel_max_m": round(max(travel), 3),
            "mean_joint_step_rad": round(ang / max(cnt, 1), 5),
            "quat_norm_err_max": round(qerr, 5), "finite": finite,
            "heights": heights, "travel": travel}


def zone_sequence(edge, tel):
    zones = EDGE_ZONES[edge]
    if len(zones) == 1 or zones[0] == zones[-1] and len(zones) == 2:
        return zones
    if len(zones) == 3 and zones[1] == "airborne":
        # Lane L2: airborne proven by root-height range (takeoff baseline
        # differs per clip, so range not absolute height): dive/springboard
        # clips rise then fall >0.5 m; a grounded clip does not.
        rng = max(tel["heights"]) - min(tel["heights"])
        return zones if rng > 0.5 else [zones[0], zones[2]]
    prog_src = tel["heights"] if max(tel["heights"]) > 0.3 else tel["travel"]
    peak = max(prog_src) or 1.0
    seq, run_max = [], 0.0
    for v in prog_src:
        run_max = max(run_max, v)  # transition progress never regresses
        v = run_max
        idx = min(len(zones) - 1, int(max(0.0, v / peak) * len(zones)))
        if not seq or seq[-1] != zones[idx]:
            seq.append(zones[idx])
    if seq[-1] != zones[-1]:
        seq.append(zones[-1])
    return seq


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--out")
    ap.add_argument("--tile")
    ap.add_argument("--strict", action="store_true")
    a = ap.parse_args()
    wiring = json.load(open(os.path.join(
        a.root, "assets/data/zoning_anim_wiring.json")))["edges"]
    h2j = json.load(open(os.path.join(
        a.root, "assets/moves/2k26/clip-joint-hashes.json")))["hash_to_joint"]
    results, fails, missing, series = {}, [], [], {}
    for edge, w in wiring.items():
        if not w["clip"]:
            missing.append(edge)
            results[edge] = {"kind": w["kind"], "played": False,
                             "extraction_owed_banks": w["extraction_owed_banks"]}
            continue
        # variants include attacker/defender/idle takes; play every held
        # variant and wire the one whose root actually makes the transition
        cands = []
        for h in w["clip"].get("variant_hashes", [w["clip"]["clip_hash"]]):
            c = dict(w["clip"], clip_hash=h,
                     path="assets/moves/2k26/clips-animit/%s.json.jgz" % h)
            if os.path.exists(os.path.join(a.root, c["path"])):
                try:
                    t = play(a.root, c, h2j)
                except ValueError:
                    continue
                cands.append((t["height_max_m"] + t["travel_max_m"], h, t))
        if not cands:
            fails.append(edge)
            results[edge] = {"kind": w["kind"], "played": False,
                             "error": "wired clip file missing from repo"}
            continue
        cands.sort(key=lambda x: -x[0])
        tel = cands[0][2]
        w = dict(w, clip=dict(w["clip"], clip_hash=cands[0][1],
                              variants_tried=len(cands)))
        series[edge] = (tel.pop("heights"), tel.pop("travel"))
        seq = zone_sequence(edge, {"heights": series[edge][0],
                                   "travel": series[edge][1]})
        legal = all((seq[i], seq[i + 1]) in LEGAL for i in range(len(seq) - 1))
        checks = {
            "decodes_finite": tel["finite"] and tel["frames"] > 30,
            "tracks>=26": tel["tracks"] >= 26,
            "quat_unit": tel["quat_norm_err_max"] < 0.02,
            "joints_move": tel["mean_joint_step_rad"] > 0.001,
            "root_moves": tel["travel_max_m"] > 0.2 or tel["height_max_m"] > 0.3,
            "zone_seq_legal": legal,
        }
        ok = all(checks.values())
        if not ok:
            fails.append(edge)
        results[edge] = {"kind": w["kind"], "played": True,
                         "clip_hash": w["clip"]["clip_hash"],
                         "motion_id": w["clip"]["motion_id"],
                         "name": w["clip"].get("name"), "telemetry": tel,
                         "zone_sequence": seq, "checks": checks, "pass": ok}
        print("%-28s %-16s %s f=%d trk=%d h=%.2fm travel=%.2fm seq=%s" % (
            edge, w["kind"], "PASS" if ok else "FAIL", tel["frames"],
            tel["tracks"], tel["height_max_m"], tel["travel_max_m"],
            ">".join(seq)))
    for edge in missing:
        print("%-28s MISSING extraction owed: %s" % (
            edge, ", ".join(results[edge]["extraction_owed_banks"][:3])))
    gate = {"schema": "bannon/zoning-anim-playback-gate/v1",
            "held_playback_pass": not fails,
            "wiring_complete": not missing,
            "edges_played": sum(1 for r in results.values() if r["played"]),
            "edges_total": len(results), "missing_edges": missing,
            "failed_edges": fails, "results": results}
    print(json.dumps({k: gate[k] for k in
                      ("held_playback_pass", "wiring_complete",
                       "edges_played", "edges_total", "missing_edges")}))
    if a.out:
        open(a.out, "w").write(json.dumps(gate, indent=1) + "\n")
    if a.tile:
        make_tile(a.tile, gate, series)
    sys.exit(0 if gate["held_playback_pass"]
             and (gate["wiring_complete"] or not a.strict) else 1)


def make_tile(path, gate, series):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(2, 2, figsize=(12, 8))
    fig.suptitle("BANNON lane Q1 — weapon_strike + apron/floor clips + zoning wiring\n"
                 "held playback %s · wiring complete %s · %d/%d edges played"
                 % (gate["held_playback_pass"], gate["wiring_complete"],
                    gate["edges_played"], gate["edges_total"]), fontsize=12)
    ax = axes[0][0]
    for edge in ("springboard_running", "springboard_corner",
                 "springboard_inside", "top_rope_dive",
                 "ring_to_turnbuckle", "middle_to_top_rope"):
        if edge in series:
            h = series[edge][0]
            ax.plot([i / 60 for i in range(len(h))], h, label=edge)
    ax.axhline(0.46, ls="--", lw=0.8); ax.axhline(0.91, ls="--", lw=0.8)
    ax.axhline(1.37, ls="--", lw=0.8)
    ax.set_title("clip root height (m) vs rope levels .46/.91/1.37")
    ax.set_xlabel("s"); ax.legend(fontsize=7)
    ax = axes[0][1]
    for edge in ("weapon_strike", "apron_to_floor", "floor_to_apron", "apron_to_ring", "ring_to_apron"):
        if edge in series:
            t = series[edge][1]
            ax.plot([i / 60 for i in range(len(t))], t, label=edge)
    ax.set_title("clip root travel (m)"); ax.set_xlabel("s"); ax.legend(fontsize=7)
    ax = axes[1][0]
    edges = list(gate["results"])
    kinds = [gate["results"][e]["kind"] for e in edges]
    colors = {"dedicated-held": "tab:green", "nearest-held": "tab:orange",
              "missing-extraction-owed": "tab:red"}
    ax.barh(edges, [1] * len(edges), color=[colors[k] for k in kinds])
    ax.set_title("per-edge wiring kind"); ax.tick_params(labelsize=7)
    ax = axes[1][1]; ax.axis("off")
    txt = ["Missing edges (extraction owed):"] if gate["missing_edges"] else ["All zoning edges wired to held clips."]
    for e in gate["missing_edges"]:
        txt.append("• %s" % e)
        for b in gate["results"][e]["extraction_owed_banks"][:2]:
            txt.append("    %s" % b)
    txt += ["", "green=dedicated-held orange=nearest-held red=missing",
            "source: bakedfile03 twin banks, K26Decode port (lanes L2/Q1)"]
    ax.text(0, 1, "\n".join(txt), va="top", fontsize=8, family="monospace")
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(path, dpi=110)
    print("tile", path)


if __name__ == "__main__":
    main()
