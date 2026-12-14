#!/usr/bin/env python3
"""verify_k26_direct.py — INDEPENDENT Python cross-check of the baked K26 clips.

The Node verifier (verify_k26_direct.cjs) uses k26-direct.js's own FK for
both sides, so a systematic FK bug would cancel out. This script re-derives
the source FK AND the baked FK with an independent numpy implementation
(matrix composition throughout; the baked side builds R = Rx @ Ry @ Rz
directly from the Euler angles, never touching the JS quat code) and
compares world joint positions at every key time. Gate: max error < 1 cm.

FK ground truth: clip_fk.py from the Toxin strike lane (its functions are
inlined here so this script runs from the repo alone; see
~/workspace/bannon-toxin-perfected/strikes/clip_fk.py for the original).

Usage:
  python3 tools/retarget/verify_k26_direct.py --repo-root . \
      [--only K26_4662_ATK_17926A6C] [--report out.json]
"""
import argparse
import json
import math
import os
import sys

import numpy as np

MG = np.diag([1.0, -1.0, -1.0])  # 2K26 -> glTF basis change (180 deg about X)


def quat_mat(q):
    """[w,x,y,z] -> 3x3 rotation matrix."""
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def euler_zyx(a):
    x, y, z = a
    cx, sx, cy, sy, cz, sz = (math.cos(x), math.sin(x), math.cos(y),
                              math.sin(y), math.cos(z), math.sin(z))
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def euler_xyz_mat(rx, ry, rz):
    """three.js XYZ Euler -> rotation matrix (R = Rx @ Ry @ Rz)."""
    cx, sx, cy, sy, cz, sz = (math.cos(rx), math.sin(rx), math.cos(ry),
                              math.sin(ry), math.cos(rz), math.sin(rz))
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz


class Rig26:
    def __init__(self, path):
        self.sk = json.load(open(path))
        self.rest_t = {n: np.array(b['transform'][:3], dtype=float) for n, b in self.sk.items()}
        self.rest_r = {n: euler_zyx(b['transform'][3:]) for n, b in self.sk.items()}
        self.parent = {n: b['parent'] for n, b in self.sk.items()}
        # glTF rest (conjugated by Mg, cm -> m)
        self.rest_t_g = {n: MG @ self.rest_t[n] / 100.0 for n in self.sk}
        self.rest_r_g = {n: MG @ self.rest_r[n] @ MG.T for n in self.sk}


def load_clip(path, hash_to_joint):
    c = json.load(open(path))
    named = {}
    for b in c['bones']:
        n = hash_to_joint.get(b['hash'].upper())
        if n is None:
            continue
        t, last = [], None
        for v in b['t']:
            last = v if v is not None else last
            t.append(last)
        first = next((v for v in t if v is not None), [0.0, 0.0, 0.0])
        t = np.array([v if v is not None else first for v in t], dtype=float)
        q = np.array(b['q'], dtype=float)
        named[n] = (t, q)
    return c['frames'], named, c


def fk_source(rig, named, f):
    """World positions (m, glTF space) at frame f. J_Root translation
    stripped, exactly as the bake does (the engine owns fighter position)."""
    W = {}

    def get(n):
        if n in W:
            return W[n]
        p = rig.parent.get(n)
        pp, pr = get(p) if p else (np.zeros(3), np.eye(3))
        b = named.get(n)
        off = np.zeros(3) if (b is None or n == 'J_Root') else b[0][f]
        lt = rig.rest_t[n] + off
        lr = quat_mat(b[1][f]) if b else rig.rest_r[n]
        W[n] = (pp + pr @ lt, pr @ lr)
        return W[n]

    for n in rig.sk:
        get(n)
    return {n: MG @ W[n][0] / 100.0 for n in W}


def fk_baked(rig, key):
    """World positions (m, glTF space) for one baked key. ABSOLUTE locals:
    the Euler IS the local rotation; t offsets added to the glTF rest."""
    W = {}
    bones = key.get('bones', {})

    def get(n):
        if n in W:
            return W[n]
        p = rig.parent.get(n)
        pp, pr = get(p) if p else (np.zeros(3), np.eye(3))
        e = bones.get(n)
        if e is not None:
            lr = euler_xyz_mat(e.get('rx', 0), e.get('ry', 0), e.get('rz', 0))
            lt = rig.rest_t_g[n] + np.array([e.get('tx', 0), e.get('ty', 0), e.get('tz', 0)])
        else:
            lr = rig.rest_r_g[n]
            lt = rig.rest_t_g[n]
        W[n] = (pp + pr @ lt, pr @ lr)
        return W[n]

    for n in rig.sk:
        get(n)
    return {n: W[n][0] for n in W}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo-root', default='.')
    ap.add_argument('--only', default=None)
    ap.add_argument('--report', default=None)
    ap.add_argument('--gate', type=float, default=0.01)
    args = ap.parse_args()
    root = args.repo_root
    only = set(args.only.split(',')) if args.only else None

    hashes = json.load(open(os.path.join(root, 'assets/moves/2k26/clip-joint-hashes.json')))
    hash_to_joint = hashes.get('hash_to_joint', hashes)
    rig = Rig26(os.path.join(root, 'tools/retarget/skeleton_ref_26.json'))
    manifest = json.load(open(os.path.join(root, 'assets/moves/2k26/k26-baked-manifest.json')))

    results = []
    fails = 0
    for entry in manifest['clips']:
        if only and entry['name'] not in only:
            continue
        baked = json.load(open(os.path.join(root, 'assets/moves/clips', entry['name'] + '.json')))
        frames, named, src = load_clip(
            os.path.join(root, 'assets/moves/2k26/clips-animit', entry['clipHash'] + '.json'),
            hash_to_joint)
        fps = src.get('fps', 60)
        f0 = entry['frameRange'][0]
        joints = list(named.keys())
        key_max, worst, worst_t = 0.0, None, 0.0
        for key in baked['keys']:
            fr = f0 + round(key['t'] * fps)
            a = fk_source(rig, named, fr)
            b = fk_baked(rig, key)
            for j in joints:
                d = float(np.linalg.norm(a[j] - b[j]))
                if d > key_max:
                    key_max, worst, worst_t = d, j, key['t']
        ok = key_max < args.gate
        fails += 0 if ok else 1
        results.append({'name': entry['name'], 'keyMaxCm': round(key_max * 100, 2),
                        'keyWorst': worst, 'keyWorstT': worst_t, 'pass': ok})
        print(f"{'PASS' if ok else 'FAIL'} {entry['name']} keyMax={key_max * 100:.2f}cm ({worst}@{worst_t}s)")
    if args.report:
        json.dump(results, open(args.report, 'w'), indent=1)
    worst = max((r['keyMaxCm'] for r in results), default=0)
    print(f"\n{len(results)} clips cross-checked, {fails} failures, worst key error {worst:.2f} cm")
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
