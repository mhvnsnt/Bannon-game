#!/usr/bin/env python3
"""Convert raw 2K26 AnimIT clips (assets/moves/2k26/clips-animit/<HASH>.json[.jgz])
into Top Rope's k26c/2 universal-rig clips (the same format as anim26_01..19).

Bone maps come from top-rope/docs/rig/k26_universal_bone_maps.json, fitted on the 69
clips that exist in both forms. Checked against those 69: max 0.49 deg / 1.4 mm.

Usage (repo root):
  python3 top-rope/tools/rig/k26_to_universal.py OUT_DIR HASH[:role] [HASH[:role] ...]
"""
import json, gzip, os, sys, numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
H2J = json.load(open(os.path.join(ROOT, 'assets/moves/2k26/clip-joint-hashes.json')))['hash_to_joint']
MAPS = json.load(open(os.path.join(ROOT, 'top-rope/docs/rig/k26_universal_bone_maps.json')))
MS = {k: np.array(v) for k, v in MAPS['bones'].items()}
MROOT = np.array(MAPS['root_map'])
G = np.diag([1., -1., -1.])

def name_map(j):
    s = j[2:]; side = None
    if s.endswith('_L') or s.endswith('_R'):
        side = 'Left' if s[-1] == 'L' else 'Right'; s = s[:-2]
    base = {'Hips': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Chest': 'Spine2', 'Neck': 'Neck', 'Head': 'Head'}
    if s in base and not side: return 'mixamorig:' + base[s]
    limb = {'Clavicle': 'Shoulder', 'Shoulder': 'Arm', 'Elbow': 'ForeArm', 'Wrist': 'Hand', 'Leg': 'UpLeg',
            'Knee': 'Leg', 'Foot': 'Foot', 'Toe': 'ToeBase'}
    if side and s in limb: return 'mixamorig:' + side + limb[s]
    for f in ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']:
        for k in '123':
            if side and s == f + 'F' + k: return f'mixamorig:{side}Hand{f}{k}'
    return j

def qrot(q, v):
    w, x, y, z = q; u = np.array([x, y, z]); return v + 2 * np.cross(u, np.cross(u, v) + w * v)

def slerp(a, b, t):
    d = np.dot(a, b)
    if d < 0: b = -b; d = -d
    if d > 0.9995:
        r = a + t * (b - a); return r / np.linalg.norm(r)
    th = np.arccos(d); return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)

def _err(vals, a, b, kind):
    i = np.arange(a + 1, b); t = ((i - a) / (b - a))[:, None]
    A, B = vals[a], vals[b]
    if kind == 'q':
        d = np.dot(A, B)
        if d < 0: B = -B; d = -d
        if d > 0.9995:
            r = A + t * (B - A); r = r / np.linalg.norm(r, axis=1)[:, None]
        else:
            th = np.arccos(d); r = (np.sin((1 - t) * th) * A + np.sin(t * th) * B) / np.sin(th)
        return np.degrees(2 * np.arccos(np.minimum(1, np.abs((r * vals[a + 1:b]).sum(1)))))
    return np.linalg.norm(A + t * (B - A) - vals[a + 1:b], axis=1)

def keys(vals, err, kind):
    n = len(vals)
    if n < 2: return [0]
    keep = {0, n - 1}; stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2: continue
        e = _err(vals, a, b, kind); k = int(np.argmax(e))
        if e[k] > err: wi = a + 1 + k; keep.add(wi); stack += [(a, wi), (wi, b)]
    return sorted(keep)

def cont(Q):
    Q = Q / np.linalg.norm(Q, axis=1)[:, None]
    for i in range(1, len(Q)):
        if np.dot(Q[i], Q[i - 1]) < 0: Q[i] = -Q[i]
    return Q

def track(Q=None, P=None):
    kt = set()
    if Q is not None: kt |= set(keys(Q, 0.5, 'q'))
    if P is not None: kt |= set(keys(P, 0.002, 'p'))
    kt = sorted(kt); d = {'t': kt}
    if Q is not None: d['q'] = [int(round(v * 1000)) for i in kt for v in Q[i]]
    if P is not None: d['p'] = [int(round(v * 10000)) for i in kt for v in P[i]]
    return d

def load_raw(path):
    b = open(path, 'rb').read()
    try: b = gzip.decompress(b)
    except Exception: pass
    return json.loads(b)

def convert(r, action_role=None):
    bones = {H2J.get(b['hash'], b['hash']): b for b in r['bones']}
    tracks = {}
    for j, b in bones.items():
        m = name_map(j)
        if m not in MS or m == 'mixamorig:Hips': continue
        Q = cont(np.array(b['q'], float)[:, [1, 2, 3, 0]] @ MS[m].T)
        P = None
        if j in ('J_anim_origin', 'J_Opponent'):
            P = np.array(b['t'], float) * 0.01
            if np.abs(P).max() < 1e-6: P = None
        tracks[m] = track(Q, P)
    n = max(len(b['q']) for b in r['bones'])
    ident = {'q': [[1, 0, 0, 0]] * n, 't': [[0, 0, 0]] * n}
    partial = [k for k in ('J_Root', 'J_Hips') if k not in bones]
    R, H = bones.get('J_Root', ident), bones.get('J_Hips')
    if H is not None:
        hq = cont(np.array(H['q'], float)[:, [1, 2, 3, 0]] @ MS['mixamorig:Hips'].T)
        hp = np.array([G @ (np.array(R['t'][f]) + qrot(R['q'][f], np.array(H['t'][f]))) * 0.01 for f in range(n)])
        tracks['mixamorig:Hips'] = track(hq, hp)
    tracks['J_Dock'] = {'t': [0, n - 1], 'q': [0, 0, 0, 1000, 0, 0, 0, 1000]}
    rq = cont(np.array(R['q'], float)[:, [1, 2, 3, 0]] @ MROOT.T)
    rp = np.array(R['t'], float) @ np.diag([.01, -.01, -.01])
    hl = np.array(H['t'], float) * 0.01 if H is not None else np.zeros((n, 3))
    # tracks whose joint hash is not in the 2K26 rig (props, cameras, vectors): kept raw so nothing is dropped
    extra = {}
    for j, b in bones.items():
        if name_map(j) in MS or j in ('J_Root',): continue
        q = np.array(b['q'], float)[:, [1, 2, 3, 0]]
        t = np.array(b['t'], float) * 0.01 if b.get('t') else None
        extra[str(j)] = track(cont(q), t)
    return {
        'move': 'animit_%s_%s' % (r.get('motion_id', 0), r['clip_hash'].lower()), 'fps': r['fps'],
        'duration': round(r['duration_s'], 4), 'loop': False,
        'performers': [{'role': 'attacker', 'tracks': tracks, '_root': track(rq, rp), '_hipsLocal': track(None, hl), **({'_raw2k': extra} if extra else {})}],
        '_retarget': {
            'source_clip': r['clip_hash'], 'source_motion_id': r.get('motion_id'), 'source_file': r.get('source_file'),
            'move_name': r.get('move_name'), 'action_role': action_role,
            'retargeter': 'top-rope/tools/rig/k26_to_universal.py (per-bone maps fitted to retarget_animit.py output; 0.49 deg / 1.4 mm max vs anim26_01..19)',
            'rig': 'universal 175-joint rig (PR #217), rest from bannon_2k26_flipped.glb',
            'source_rig': '2K26 165-joint rig (top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json)',
            'frame_map': 'G = diag(1,-1,-1) + cm->m; quats bind-relative XYZW',
            'hips_p': 'WORLD offset from bind (creator path); engine exact path uses _root + _hipsLocal instead, never both',
            'keyframe_reduction': 'error-bounded slerp/lerp: 0.5 deg / 2 mm max error', 'tracks': len(tracks), 'frames': n, 'partial_missing': partial or None,
            'raw_tracks_note': '_raw2k: tracks with joint hashes outside the 2K26 body rig (props, cameras, vectors), raw 2K frame, metres' if extra else None},
        '_packed': 'k26c/2: t=frame index at fps; q=quat xyzw x1000 ints flat; p=metres x10000 ints flat'}

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    src = os.path.join(ROOT, 'assets/moves/2k26/clips-animit')
    for arg in sys.argv[2:]:
        h, _, role = arg.partition(':')
        cand = [p for p in (os.path.join(src, h + e) for e in ('.json.jgz', '.json', '.jgz')) if os.path.exists(p)]
        if not cand: print('missing', h); continue
        c = convert(load_raw(cand[0]), role or None)
        json.dump(c, open(os.path.join(out, h.upper() + '.json'), 'w'), separators=(',', ':'))
        print(h, role, c['_retarget']['frames'], 'frames', c['_retarget']['tracks'], 'tracks')
