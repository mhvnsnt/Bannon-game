#!/usr/bin/env python3
"""Bake clips for the playable Bannon match (match.gd).

Extends prep_clips.py CLIPS (idle / collar-elbow tie-up motion 101 /
Iron Knuckle Punch /
Chokeslam 6, exact paired source, untouched) with locomotion and pin
candidates identified from the held clip bank (animit-clip-map.json):

  walk   5650ECD59002AE53 non-move motion 50, 59f, root travel 2.80 m
  run    5650EBD59002ACA0 non-move motion 50, 38f, root travel 2.77 m
  step   5650EED59002B1B9 non-move motion 50, 35f, root travel 0.48 m
  pin_a  97D8E0AB263F271E Rolling Pin motion 50522, 285f (pair, role TBD
  pin_b  E2AEF4A23309CB8D  by eye in proof; NOT a plain cover, see report)

Locomotion root x/z stripped (engine owns position/facing, same rule as
idle). Paired clips preserve roots verbatim.

Known gaps (no clip baked, never substituted):
  collar-and-elbow lockup: motion 101 pair 9C4A4C3F/FBE28037 from
    prep_clips CLIPS (collar lane; named collar motions have no decoded
    hashes held, so no invented name beyond tie-up/motion 101).
  referee count: Reach - Referee 011BF2B7F00A0CDA is a reach, not a count;
    no referee count clip identified in bank. Count is HUD + bell only.
  getup: Instant Recovery - Supine motion 9150 / Prone 9160 file-known,
    0 clip records. Getup is a blend from the down end pose, named defect.
Usage: prep_match_clips.py <repo_root> <out.json>
"""
import gzip, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prep_clips import CLIPS, SKIP

MATCH_CLIPS = dict(CLIPS)
MATCH_CLIPS.update({
    "walk": ("5650ECD59002AE53", None,
             "2K26 non-move motion 50 walk/jog cycle 5650ECD5", "strip"),
    "run": ("5650EBD59002ACA0", None,
            "2K26 non-move motion 50 run cycle 5650EBD5", "strip"),
    "step": ("5650EED59002B1B9", None,
             "2K26 non-move motion 50 step cycle 5650EED5", "strip"),
    "pin_a": ("97D8E0AB263F271E", None,
              "Rolling Pin 97D8E0AB motion 50522", "preserve"),
    "pin_b": ("E2AEF4A23309CB8D", None,
              "Rolling Pin E2AEF4A2 motion 50522", "preserve"),
})


def main(root, out):
    h2j = json.load(open(os.path.join(
        root, "assets/moves/2k26/clip-joint-hashes.json")))["hash_to_joint"]
    result = {}
    for name, (h, win, label, root_mode) in MATCH_CLIPS.items():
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
