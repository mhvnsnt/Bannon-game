#!/usr/bin/env python3
"""Top Rope animation clean gate — Muse Fringe, Lane 8 Jan 1 2027.

Per-frame checks: bone reset/teleport, phase restart, blend jump, facing
snap, facing-vs-velocity, foot slide while planted, root jump, bone
stretch, floor penetration, solid-volume penetration (crowd/barricade/
ropes outside pass window).

Input frames JSON: {"frames": [frame, ...]} or a bare list. Frame:
  {"t": 0.0, "root": [x,y,z], "facing_deg": 0, "velocity": [vx,vy,vz],
   "phase": 0.0..1.0, "loop": false, "blend": {"clipA": 0.7, "clipB": 0.3},
   "bones": {"pelvis": [x,y,z], ...},
   "bone_lengths": {"pelvis->chest": 0.42, ...},   # rest lengths, optional
   "bone_pairs": [["pelvis","chest"], ...],        # optional
   "feet": {"L": {"pos": [x,y,z], "planted": true}, "R": {...}},
   "capsule": {"center": [x,y,z], "radius": 0.32},
   "floor_y": 0.0, "rope_pass_window": false}
Volumes JSON (collision_volumes.json shape): AABB volumes with
solid=true are tested against the capsule (XZ+radius, Y overlap).
Usage:
  python3 animation_clean_gate.py --selftest
  python3 animation_clean_gate.py frames.json [--volumes collision_volumes.json]
Exit 0 PASS, 1 FAIL (named defects per frame). Stdlib only.
"""
import json, math, sys

TH = {"bone_teleport_m_per_frame": 0.35, "root_jump_m_per_frame": 0.3,
      "phase_restart_tolerance": 0.02, "blend_weight_jump_per_frame": 0.45,
      "facing_snap_deg_per_frame": 35.0, "facing_vs_velocity_deg_max": 55.0,
      "facing_vs_velocity_min_speed_mps": 0.4,
      "foot_slide_mps_while_planted": 0.25, "bone_stretch_ratio_max": 1.12,
      "floor_penetration_m": 0.02}

def dist(a, b): return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))
def angdiff(a, b):
    d = (a - b) % 360.0
    return d - 360.0 if d > 180.0 else d

def gate(frames, volumes=None, th=None):
    th = {**TH, **(th or {})}
    defects = []
    solids = [v for v in (volumes or {}).get("volumes", [])
              if v.get("solid") is True and v.get("type") == "aabb"]
    for i, f in enumerate(frames):
        cap = f.get("capsule") or {}
        c, r = cap.get("center"), cap.get("radius", 0.32)
        if c:
            for v in solids:
                lo, hi = v["min"], v["max"]
                dx = max(lo[0] - c[0], 0.0, c[0] - hi[0])
                dz = max(lo[2] - c[2], 0.0, c[2] - hi[2])
                if math.hypot(dx, dz) < r and lo[1] < c[1] + 0.9 and hi[1] > c[1] - 0.9:
                    defects.append((i, "volume_penetration", v["id"]))
        fy = f.get("floor_y")
        if fy is not None:
            for side, foot in (f.get("feet") or {}).items():
                if foot["pos"][1] < fy - th["floor_penetration_m"]:
                    defects.append((i, "floor_penetration", side))
        vel = f.get("velocity") or [0, 0, 0]
        speed = math.hypot(vel[0], vel[2])
        if speed > th["facing_vs_velocity_min_speed_mps"] and "facing_deg" in f:
            vdeg = math.degrees(math.atan2(vel[0], vel[2]))
            if abs(angdiff(f["facing_deg"], vdeg)) > th["facing_vs_velocity_deg_max"]:
                defects.append((i, "facing_vs_velocity",
                                f"{abs(angdiff(f['facing_deg'], vdeg)):.0f}deg"))
        for a, b in f.get("bone_pairs") or []:
            bones, rest = f.get("bones") or {}, (f.get("bone_lengths") or {}).get(f"{a}->{b}")
            if rest and a in bones and b in bones:
                ratio = dist(bones[a], bones[b]) / rest
                if ratio > th["bone_stretch_ratio_max"]:
                    defects.append((i, "bone_stretch", f"{a}->{b} {ratio:.2f}x"))
        if i == 0:
            continue
        p = frames[i - 1]
        dt = max(f.get("t", i / 60.0) - p.get("t", (i - 1) / 60.0), 1e-6)
        if "root" in f and "root" in p and dist(f["root"], p["root"]) > th["root_jump_m_per_frame"]:
            defects.append((i, "root_jump", f"{dist(f['root'], p['root']):.2f}m"))
        for name, pos in (f.get("bones") or {}).items():
            pp = (p.get("bones") or {}).get(name)
            if pp and dist(pos, pp) > th["bone_teleport_m_per_frame"]:
                defects.append((i, "bone_reset_teleport", name))
        if "phase" in f and "phase" in p and not f.get("loop"):
            if f["phase"] < p["phase"] - th["phase_restart_tolerance"]:
                defects.append((i, "phase_restart", f"{p['phase']:.2f}->{f['phase']:.2f}"))
        for clip, w in (f.get("blend") or {}).items():
            pw = (p.get("blend") or {}).get(clip, 0.0)
            if abs(w - pw) > th["blend_weight_jump_per_frame"]:
                defects.append((i, "blend_jump", f"{clip} {pw:.2f}->{w:.2f}"))
        if "facing_deg" in f and "facing_deg" in p:
            if abs(angdiff(f["facing_deg"], p["facing_deg"])) > th["facing_snap_deg_per_frame"]:
                defects.append((i, "facing_snap",
                                f"{abs(angdiff(f['facing_deg'], p['facing_deg'])):.0f}deg"))
        for side, foot in (f.get("feet") or {}).items():
            pf = (p.get("feet") or {}).get(side)
            if pf and foot.get("planted") and pf.get("planted"):
                slide = math.hypot(foot["pos"][0] - pf["pos"][0],
                                   foot["pos"][2] - pf["pos"][2]) / dt
                if slide > th["foot_slide_mps_while_planted"]:
                    defects.append((i, "foot_slide", f"{side} {slide:.2f}mps"))
    return defects

def sample(glitchy=False):
    frames = []
    for i in range(60):
        z = 8.0 - i * 0.05                      # ramp walk toward ring, facing -Z
        f = {"t": i / 60.0, "root": [0.0, 0.0, z], "facing_deg": 180.0,
             "velocity": [0.0, 0.0, -3.0], "phase": (i % 30) / 30.0,
             "loop": i % 30 == 0 and i > 0,
             "blend": {"walk": 1.0},
             "bones": {"pelvis": [0.0, 1.0, z], "chest": [0.0, 1.42, z]},
             "bone_pairs": [["pelvis", "chest"]],
             "bone_lengths": {"pelvis->chest": 0.42},
             "feet": {"L": {"pos": [-0.15, 0.0, z], "planted": i % 2 == 0},
                      "R": {"pos": [0.15, 0.0, z], "planted": i % 2 == 1}},
             "capsule": {"center": [0.0, 0.0, z], "radius": 0.32},
             "floor_y": 0.0}
        frames.append(f)
    if glitchy:
        frames[20]["bones"]["chest"] = [0.9, 1.42, frames[20]["root"][2]]  # bone reset+stretch
        frames[25]["phase"] = 0.05; frames[25]["loop"] = False             # phase restart
        frames[30]["blend"] = {"walk": 0.2, "taunt": 0.8}                  # blend jump
        frames[35]["facing_deg"] = 90.0                                    # facing snap+vs velocity
        frames[40]["feet"]["L"] = {"pos": [0.6, -0.1, frames[40]["root"][2]],
                                   "planted": True}                        # foot slide+floor pen
        frames[41]["feet"]["L"]["planted"] = True
        frames[45]["root"] = [0.0, 0.0, frames[45]["root"][2] - 1.2]       # root jump
        frames[50]["capsule"] = {"center": [-3.0, 0.0, 6.05], "radius": 0.32}  # into barricade
    return frames

def report(name, defects):
    if not defects:
        print(f"{name}: PASS (0 defects)"); return 0
    print(f"{name}: FAIL ({len(defects)} defects)")
    for i, kind, detail in defects:
        print(f"  frame {i}: {kind} {detail}")
    return 1

def main(argv):
    if "--selftest" in argv:
        import os
        vol = None
        vp = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                          "collision_volumes.json")
        if os.path.exists(vp):
            vol = json.load(open(vp))
        rc = report("sample_clean", gate(sample(False), vol))
        rc |= 0 if report("sample_glitchy", gate(sample(True), vol)) == 1 else 1
        print("selftest:", "PASS" if rc == 0 else "FAIL")
        return rc
    if not argv:
        print(__doc__); return 2
    data = json.load(open(argv[0]))
    frames = data["frames"] if isinstance(data, dict) else data
    vol = None
    if "--volumes" in argv:
        vol = json.load(open(argv[argv.index("--volumes") + 1]))
    return report(argv[0], gate(frames, vol))

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
