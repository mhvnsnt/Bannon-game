#!/usr/bin/env python3
"""Bake decoded WWE 2K26 source clips (clips-animit) into one compact JSON
the Godot proof scene samples directly on the 175-joint 2k26rig skeletons.

Convention is the game's own (tools/retarget/bricks/BANNON_ANIMFIX.js,
tools/harness/arm_fk_audit.py): raw q=[w,x,y,z] applied as (x,-y,-z,w);
raw t is cm offset applied as (x,-y,-z)*0.01 on top of TNORM rest position.
J_Root x/z travel is stripped (engine owns position/facing, as in game);
J_Opponent/J_Dock/J_anim_origin/J_Cam tracks are skipped.
Usage: prep_clips.py <repo_root> <out.json>
"""
import gzip, json, os, sys

CLIPS = {
    # name: (hash, window_frames or None, label)
    "idle":   ("FE499E6930958024", (0, 180), "2K26 idle FE499E69"),
    "walk":   ("9DCFBEA9605B0438", (97, 157), "2K26 walk 9DCFBEA9"),
    "jog":    ("5650ECD59002AE53", None, "2K26 jog 5650ECD5"),
    "run":    ("5650EBD59002ACA0", None, "2K26 run 5650EBD5"),
    "strafe": ("AB0BA9D782E66425", (116, 148), "2K26 strafe AB0BA9D7"),
    "stance": ("17926A6CD2694320", (0, 138), "2K26 stance 17926A6C"),
}
SKIP = ("J_Opponent", "J_Dock", "J_anim_origin", "J_Cam")


def fnv(s):
    h = 0xcbf29ce484222325
    for b in s.encode():
        h = ((h ^ b) * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return "%016X" % h


def main(root, out):
    h2j = json.load(open(os.path.join(
        root, "assets/moves/2k26/clip-joint-hashes.json")))["hash_to_joint"]
    result = {}
    for name, (h, win, label) in CLIPS.items():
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
                if jn == "J_Root":
                    off[0] = 0.0
                    off[2] = 0.0
                ts.append([round(v, 5) for v in off])
            tracks[jn] = {"q": qs, "t": ts}
        result[name] = {"hash": h, "label": label, "fps": d["fps"],
                        "frames": hi - lo, "tracks": tracks}
        print(f"{name}: {h} frames {lo}-{hi} tracks {len(tracks)}")
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
    print(f"{out}: {os.path.getsize(out)} bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
