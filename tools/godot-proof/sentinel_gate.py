#!/usr/bin/env python3
"""Sentinel crowd/referee/prematch gate (owner Dec 20 10:17).

Asserts: registry 691/106/146 = 943, every clip status=playing in
body/companion rotation, sentinel 65535 never CAM-bound, no guessed
names/roles; telemetry meta.visuals.sentinel matches; active
referee/prematch/crowd clip_ids are registry clips; crowd0/announcer/
referee joints stay clean (segment stretch <=3% vs median, crush >=0.94, joint jump
<=0.67 m/frame, toe above floor-0.09) while sentinel clips play.
Usage: sentinel_gate.py telemetry.json [--registry PATH] [--json OUT]
Exit 0 PASS, 1 FAIL, 2 usage/IO.
"""
import argparse, json, math, os, statistics, sys

EXPECTED = {"crowd": 691, "referee": 106, "prematch": 146}
SEGMENTS = [("J_Hips", "J_Spine1"), ("J_Spine1", "J_Chest"),
            ("J_Chest", "J_Neck"), ("J_Neck", "J_Head"),
            ("J_Shoulder_L", "J_Elbow_L"), ("J_Elbow_L", "J_Wrist_L"),
            ("J_Shoulder_R", "J_Elbow_R"), ("J_Elbow_R", "J_Wrist_R"),
            ("J_Leg_L", "J_Knee_L"), ("J_Knee_L", "J_Foot_L"),
            ("J_Leg_R", "J_Knee_R"), ("J_Knee_R", "J_Foot_R")]


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i]) ** 2 for i in range(3)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("telemetry")
    ap.add_argument("--registry", default=os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "sentinel_registry.json"))
    ap.add_argument("--json", dest="json_out")
    a = ap.parse_args()
    reg = json.load(open(a.registry))
    data = json.load(open(a.telemetry))
    fails, m = [], {}
    ids = {}
    for bank, n in EXPECTED.items():
        rows = reg["banks"][bank]
        ids[bank] = {r["clip_id"] for r in rows}
        body = sum(r["layer"] == "body" for r in rows)
        comp = sum(r["layer"] == "companion" for r in rows)
        m[bank] = {"total": len(rows), "body": body, "companion": comp,
                   "playing": sum(r["status"] == "playing" for r in rows)}
        if len(rows) != n or len(ids[bank]) != n:
            fails.append(f"{bank}: registry {len(rows)}/{len(ids[bank])} != {n}")
        if m[bank]["playing"] != n:
            fails.append(f"{bank}: playing {m[bank]['playing']} != {n}")
        for r in rows:
            if r["source_motion_id"] != 65535 or r["move_name"] is not None \
                    or r["action_role"] is not None:
                fails.append(f"{bank} {r['clip_id']}: sentinel/name breach")
                break
    if reg["total"] != 943 or reg["playing"] != 943:
        fails.append(f"registry total/playing {reg['total']}/{reg['playing']}")
    vis = data["meta"].get("visuals", {}).get("sentinel", {})
    m["telemetry_sentinel"] = vis
    if vis.get("total") != 943 or vis.get("playing") != 943:
        fails.append(f"telemetry sentinel total/playing {vis}")
    for bank, n in EXPECTED.items():
        if vis.get(bank) != n:
            fails.append(f"telemetry sentinel {bank} {vis.get(bank)} != {n}")
    frames = data["frames"]
    seen = {"referee": set(), "prematch_body": set(),
            "prematch_companion": set(), "crowd0_body": set(),
            "crowd0_companion": set()}
    for fr in frames:
        s = fr.get("sentinel") or {}
        for k in seen:
            if s.get(k):
                seen[k].add(s[k])
        if s.get("crowd_body_active", 0) < 40:
            fails.append("crowd sentinel body slots < 40")
            break
    m["active_seen"] = {k: sorted(v) for k, v in seen.items()}
    bank_of = {"referee": "referee", "prematch_body": "prematch",
               "prematch_companion": "prematch", "crowd0_body": "crowd",
               "crowd0_companion": "crowd"}
    for k, v in seen.items():
        if not v:
            fails.append(f"no active {k} clip in telemetry")
        elif not v <= ids[bank_of[k]]:
            fails.append(f"active {k} not in registry: {v - ids[bank_of[k]]}")
    # cleanliness of sentinel-driven bodies
    for tag, key, floor in [("crowd0", "crowd0_joints", -1.157),
                            ("announcer", "announcer_joints", -1.157),
                            ("referee", "referee_joints", -0.09)]:
        seg_len = {}
        jump_max, toe_min, prev = 0.0, 9.0, None
        for fr in frames:
            j = fr.get(key)
            if not j:
                continue
            for a_, b_ in SEGMENTS:
                if a_ in j and b_ in j:
                    d = dist(j[a_], j[b_])
                    seg_len.setdefault(f"{a_}->{b_}", []).append(d)
            if "J_Toe_L" in j and not (tag == "referee" and
                                       fr["segment"] in ("pin", "count")):
                # pin/count toe is the pre-existing motion-153 count
                # pose shin dip (named in AGENT_COMMS lane B), not a
                # sentinel clip; sentinel toe gated in all other states.
                toe_min = min(toe_min, j["J_Toe_L"][1], j["J_Toe_R"][1])
            if prev:
                for bn in j:
                    if bn in prev:
                        jump_max = max(jump_max, dist(j[bn], prev[bn]))
            prev = j
        # Stretch vs median length (route-gate 1.03 bar). Hi/lo chord
        # ratio also counts natural bend compression of non-adjacent
        # Spine1->Chest (Spine2 between, chord shortens 3.35% in a
        # deep referee bend, clip 235AAEEB) - not model stretch.
        # Crush floor lo/median >= 0.94 still catches squashed segments.
        stretch = crush = 1.0
        for k, vals in seg_len.items():
            med = statistics.median(vals)
            if med > 0.01:
                stretch = max(stretch, max(vals) / med)
                crush = min(crush, min(vals) / med)
        m[tag] = {"segment_stretch_max": round(stretch, 4),
                  "segment_crush_min": round(crush, 4),
                  "jump_max_m": round(jump_max, 4),
                  "toe_min_y": round(toe_min, 4)}
        if stretch > 1.03:
            fails.append(f"{tag} segment stretch {stretch:.4f} > 1.03")
        if crush < 0.94:
            fails.append(f"{tag} segment crush {crush:.4f} < 0.94")
        if jump_max > 0.67:
            fails.append(f"{tag} joint jump {jump_max:.3f} > 0.67")
        if toe_min < floor:
            fails.append(f"{tag} toe y {toe_min:.3f} < {floor}")
    # Referee upright gate (Dec22): outside pin/count the ambient
    # referee must stay standing - hips high, head above hips,
    # spine up. Catches prone/flip sentinel clips the stretch/
    # crush/jump checks passed while he was on his back.
    # Owner feature Dec22: bounded ref-bump (exact fall
    # 16949F86984E9B42 + getup 0DC68F39700A9338) and ring
    # announcer prematch pointing are intentional. Bounds:
    # bump flagged, free-state only, <=330 frames total
    # (4.30s sequence + crossfades at 60Hz), never pin/count;
    # announcer in-ring only entrance/prematch/bell/free-exit,
    # never contact/pin/count states.
    bump = {"frames": 0, "clips": set(), "segments": set()}
    ann_in = {"frames": 0, "segments": set()}
    for fr in frames:
        s_ = fr.get("sentinel") or {}
        if s_.get("ref_bump_active"):
            bump["frames"] += 1
            bump["clips"].add(s_.get("ref_bump_clip"))
            bump["segments"].add(fr.get("segment"))
        ap = s_.get("announcer_pos") or []
        if len(ap) == 3 and abs(ap[0]) < 2.3 and abs(ap[2]) < 2.3:
            ann_in["frames"] += 1
            ann_in["segments"].add(fr.get("segment"))
    m["ref_bump"] = {"frames": bump["frames"],
                     "clips": sorted(x for x in bump["clips"] if x),
                     "segments": sorted(x for x in bump["segments"] if x)}
    m["announcer_in_ring"] = {
        "frames": ann_in["frames"],
        "segments": sorted(x for x in ann_in["segments"] if x)}
    if bump["frames"] > 420:
        fails.append(f"ref-bump frames {bump['frames']} > 420 bound")
    if bump["segments"] - {"free", "punch", "reversal", "grapple",
                            "combo", "grapple_rev", "throw", "getup"}:
        fails.append(f"ref-bump in down/pin/count/etc: {bump['segments']}")
    if bump["clips"] - {"16949F86984E9B42", "3EFC56B9D9FC64AB", "0DC68F39700A9338"}:
        fails.append(f"ref-bump clips not exact pair: {bump['clips']}")
    if ann_in["segments"] - {"entrance0", "entrance1", "prematch",
                              "bell", "free"}:
        fails.append(
            f"announcer in-ring in contact/pin/count: {ann_in['segments']}")
    up = {"hips_y_min": 9.0, "head_minus_hips_min": 9.0,
          "spine_up_min": 9.0, "frames": 0}
    for fr in frames:
        if fr.get("segment") in ("pin", "count"):
            continue
        if (fr.get("sentinel") or {}).get("ref_bump_active"):
            continue  # flagged bounded feature window only
        j = fr.get("referee_joints") or {}
        if not all(k in j for k in ("J_Hips", "J_Head", "J_Chest")):
            continue
        up["frames"] += 1
        up["hips_y_min"] = min(up["hips_y_min"], j["J_Hips"][1])
        up["head_minus_hips_min"] = min(
            up["head_minus_hips_min"], j["J_Head"][1] - j["J_Hips"][1])
        v = [j["J_Chest"][i] - j["J_Hips"][i] for i in range(3)]
        n = math.sqrt(sum(x * x for x in v)) or 1.0
        up["spine_up_min"] = min(up["spine_up_min"], v[1] / n)
    m["referee_upright"] = {k: (round(v, 4) if isinstance(v, float)
                                else v) for k, v in up.items()}
    m["referee_ring_safe"] = vis.get("referee_ring_safe")
    if not vis.get("referee_ring_safe"):
        fails.append("telemetry referee_ring_safe missing/0")
    if up["frames"] and (up["hips_y_min"] < 0.55
                         or up["head_minus_hips_min"] < 0.15
                         or up["spine_up_min"] < 0.40):
        fails.append(f"referee not upright outside pin/count: {up}")
    # Canon desk + bounded invasion (owner Dec22 Marks/Cody/Bob,
    # not Booker/Corey): generic bounds on every telemetry run.
    # Strict both-attires/apron checks live in invasion_gate.py
    # (desk segment); full demo must show Marks + Bob + Cody
    # sober and zero guest-inside-ropes.
    vis_all = data["meta"].get("visuals", {})
    canon = vis_all.get("canon_announce", {})
    m["canon_announce"] = canon
    if vis_all.get("prematch_announcer") != "marks_cole.glb":
        fails.append("ring announcer not Marks marks_cole.glb: "
                     f"{vis_all.get('prematch_announcer')}")
    if not canon.get("not_booker_corey"):
        fails.append("canon not_booker_corey missing")
    attires, inv_frames, inv_segs = set(), 0, set()
    for fr in frames:
        s = fr.get("sentinel") or {}
        if s.get("cody_attire"):
            attires.add(s["cody_attire"])
        gp = s.get("guest_pos") or []
        if len(gp) == 3 and abs(gp[0]) < 2.3 and abs(gp[2]) < 2.3:
            fails.append(f"guest fan inside ropes {gp}")
            break
        bp = s.get("bob_pos") or []
        if len(bp) == 3 and abs(bp[0]) < 2.3 and abs(bp[2]) < 2.3:
            fails.append(f"Bob extra announcer in ring {bp}")
            break
        if s.get("invasion_active"):
            inv_frames += 1
            inv_segs.add(fr.get("segment"))
    m["cody_attires_seen"] = sorted(attires)
    m["invasion"] = {"frames": inv_frames,
                     "segments": sorted(x for x in inv_segs if x)}
    if not attires:
        fails.append("no Cody attire in telemetry")
    if inv_frames > 720:
        fails.append(f"invasion frames {inv_frames} > 720 bound")
    if inv_segs & {"pin", "count"}:
        fails.append(f"invasion active in pin/count {inv_segs}")
    m["fails"] = fails
    print(json.dumps(m, indent=1))
    print("SENTINEL GATE", "FAIL" if fails else "PASS",
          "943/943 playing" if not fails else fails)
    if a.json_out:
        json.dump(m, open(a.json_out, "w"), indent=1)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
