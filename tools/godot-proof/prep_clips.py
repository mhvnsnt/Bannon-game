#!/usr/bin/env python3
"""Bake decoded WWE 2K26 source clips (clips-animit) into one compact JSON
the Godot proof scene samples directly on the 175-joint 2k26rig skeletons.

Convention is the game's own (tools/retarget/bricks/BANNON_ANIMFIX.js,
tools/harness/arm_fk_audit.py): raw q=[w,x,y,z] applied as (x,-y,-z,w);
raw t is cm offset applied as (x,-y,-z)*0.01 on top of TNORM rest position.
J_Opponent/J_Dock/J_anim_origin/J_Cam tracks are skipped for posing.

Root handling is per clip and recorded in the output:
  strip    J_Root x/z travel removed (idle; engine owns position/facing)
  preserve J_Root x/y/z kept verbatim (exact paired fighting clips; the
           root track carries the shared-space placement/lift, stripping
           it would overlap the bodies and destroy contact)

Route clips (2026-12-19 fighting-clean proof):
  idle        FE499E6930958024 window 0-180
  tieup_a     9C4A4C3F766DCF90 motion 101 file clip 00101a002 (CAM name TBD)
  tieup_b     FBE280371FDB0ABF motion 101 file clip 00101b002 (CAM name TBD)
  Collar-and-elbow tie-up entry: face-to-face front grapple (fwd dot -0.94
  at f0, pelvis sep 1.03 -> 0.71), NOT the rear Waist Lock Grab & Lockup
  motion 100 pair (7050DD59 behind / 7050DE59 front, same facing, pelvis
  sep 0.86 -> 0.20) it replaces. Named collar motions in the move bank
  (Reach - Collar & Elbow motion 5000, Chain Wrestling CollarElbow Attack
  Shove, Dirty Breaker - Collar & Elbow) have no decoded clip hashes held
  (file-known/unlinked), so no invented name is claimed for motion 101.
  punch_a     272E6877F847351A Iron Knuckle Punch clip_a
  punch_d     C6C1DC717910F8A9 Iron Knuckle Punch clip_d
  throw_a     DB3E4EA4F1A07CC1 Chokeslam 6 clip_a
  throw_d     91AE3AADE5EA9AF2 Chokeslam 6 clip_d
Usage: prep_clips.py <repo_root> <out.json>
"""
import gzip, json, os, sys

CLIPS = {
    # name: (hash, window_frames or None, label, root_mode)
    "idle": ("FE499E6930958024", (0, 180), "2K26 idle FE499E69", "strip"),
    "tieup_a": ("9C4A4C3F766DCF90", None,
                "Collar-elbow tie-up motion101 00101a002 9C4A4C3F", "preserve"),
    "tieup_b": ("FBE280371FDB0ABF", None,
                "Collar-elbow tie-up motion101 00101b002 FBE28037", "preserve"),
    "punch_a": ("272E6877F847351A", None,
                "Iron Knuckle Punch attacker 272E6877", "preserve"),
    "punch_d": ("C6C1DC717910F8A9", None,
                "Iron Knuckle Punch defender C6C1DC71", "preserve"),
    "throw_a": ("DB3E4EA4F1A07CC1", None,
                "Chokeslam 6 attacker DB3E4EA4", "preserve"),
    "throw_d": ("91AE3AADE5EA9AF2", None,
                "Chokeslam 6 defender 91AE3AAD", "preserve"),
}
SKIP = ("J_Opponent", "J_Dock", "J_anim_origin", "J_Cam")


def main(root, out):
    h2j = json.load(open(os.path.join(
        root, "assets/moves/2k26/clip-joint-hashes.json")))["hash_to_joint"]
    result = {}
    for name, (h, win, label, root_mode) in CLIPS.items():
        p = os.path.join(root, "assets/moves/2k26/clips-animit", h + ".json.jgz")
        d = json.loads(gzip.decompress(open(p, "rb").read()))
        lo, hi = win if win else (0, d["frames"])
        tracks = {}
        for b in d["bones"]:
            jn = h2j.get(b["hash"])
            if not jn or jn.startswith(SKIP):
                continue
            qs, ts = [], []
            for fr in range(lo, hi):
                q = b["q"][fr]
                qs.append([round(q[1], 6), round(-q[2], 6),
                           round(-q[3], 6), round(q[0], 6)])
                t = b["t"][fr]
                off = [t[0] * 0.01, -t[1] * 0.01, -t[2] * 0.01]
                if jn == "J_Root" and root_mode == "strip":
                    off[0] = 0.0
                    off[2] = 0.0
                ts.append([round(v, 5) for v in off])
            tracks[jn] = {"q": qs, "t": ts}
        result[name] = {"hash": h, "label": label, "fps": d["fps"],
                        "frames": hi - lo, "window": [lo, hi],
                        "root_mode": root_mode, "tracks": tracks}
        print(f"{name}: {h} frames {lo}-{hi} tracks {len(tracks)} root={root_mode}")
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
    print(f"{out}: {os.path.getsize(out)} bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
