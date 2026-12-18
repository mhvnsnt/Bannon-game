#!/usr/bin/env python3
"""Joint-limit and fight-motion gate for Top Rope (universal 175-joint rig, k26c/2 clips).

Why: Marq, Dec 18: no legs floating like a broken action figure, no arms windmilling or spinning like a broken
marionette, no joint twisting past anatomical limits unless force, injury or trauma causes it.

Two sources of limits, both 2K's own:
  1. ANIMATION ENVELOPE: how far every body joint actually turns across all 2K26 clips in
     top-rope/assets/bundles/anim26/*.zip (33k clips). Per joint: twist about the bone, swing of the bone in 24
     directions (a polygon cone), and angular speed. A pose or a motion 2K never makes is a glitch.
  2. RAGDOLL LIMITS: 2K's Havok ragdoll constraints (cone/twist/hinge), decoded in
     top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json -> 'limits'. These bound physics-driven bodies
     (ragdoll, injury sells), i.e. what a force or trauma may push a joint to.

Usage (repo root):
  python3 top-rope/tools/rig/joint_gate.py build            -> top-rope/docs/rig/JOINT_LIMITS_2K26_SECTORS.json
  python3 top-rope/tools/rig/joint_gate.py check FILE|ZIP.. -> report; exit 1 if any clip breaks a limit
Clip track q values are rotations relative to the universal rest pose, in each bone's own local frame
(local = rest_local * q). The bone axis is the direction to its child in rest.
"""
import json, sys, os, glob, zipfile, numpy as np
from multiprocessing import Pool

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
REST = json.load(open(os.path.join(ROOT, 'top-rope/docs/rig/universal_rest.json')))['joints']
OUT = os.path.join(ROOT, 'top-rope/docs/rig/JOINT_LIMITS_2K26_SECTORS.json')
BODY = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [s + b for s in ['Left', 'Right'] for b in
        ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase']]
CHILD = {'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'Head': None,
         'Shoulder': 'Arm', 'Arm': 'ForeArm', 'ForeArm': 'Hand', 'Hand': 'HandMiddle1', 'UpLeg': 'Leg', 'Leg': 'Foot',
         'Foot': 'ToeBase', 'ToeBase': None}
RAGDOLL = {'Spine1': 'J_Spine1', 'Spine2': 'J_Spine2', 'Neck': 'J_Neck', 'Head': 'J_Head', 'LeftShoulder': 'J_Clavicle_L',
           'RightShoulder': 'J_Clavicle_R', 'LeftArm': 'J_Shoulder_L', 'RightArm': 'J_Shoulder_R', 'LeftForeArm': 'J_Elbow_L',
           'RightForeArm': 'J_Elbow_R', 'LeftHand': 'J_Wrist_L', 'RightHand': 'J_Wrist_R', 'LeftUpLeg': 'J_Leg_L',
           'RightUpLeg': 'J_Leg_R', 'LeftLeg': 'J_Knee_L', 'RightLeg': 'J_Knee_R', 'LeftFoot': 'J_Foot_L',
           'RightFoot': 'J_Foot_R', 'LeftToeBase': 'J_Toe_L', 'RightToeBase': 'J_Toe_R'}
NSEC = 24
byname = {j['clip_track'].replace('mixamorig:', ''): j for j in REST}

def bone_axis(b):
    side = 'Left' if b.startswith('Left') else 'Right' if b.startswith('Right') else ''
    base = b[len(side):]
    c = CHILD[base]
    if c and (side + c) in byname:
        t = np.array(byname[side + c]['local_t'], float)
    else:  # end bones: keep the parent's bone direction expressed in this bone's frame (head, toe): use +Y
        t = np.array([0., 1., 0.])
    n = np.linalg.norm(t)
    return t / n if n > 1e-9 else np.array([0., 1., 0.])

AX = {b: bone_axis(b) for b in BODY}
def basis(a):
    h = np.array([1., 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 1., 0])
    e1 = np.cross(a, h); e1 /= np.linalg.norm(e1); e2 = np.cross(a, e1); return e1, e2
BAS = {b: basis(AX[b]) for b in BODY}

def decompose(Q, b):
    """Q: (n,4) xyzw. returns twist deg (signed), swing deg, swing sector index."""
    a = AX[b]; e1, e2 = BAS[b]
    Q = Q / np.linalg.norm(Q, axis=1, keepdims=True)
    Q = np.where(Q[:, 3:4] < 0, -Q, Q)
    v = Q[:, :3]; w = Q[:, 3]
    p = v @ a
    tw = 2 * np.degrees(np.arctan2(p, w))
    tw = (tw + 180) % 360 - 180
    # swing = q * conj(twist)
    T = np.c_[np.outer(p, a), w]; T /= np.linalg.norm(T, axis=1, keepdims=True)
    tx, ty, tz, tw_ = -T[:, 0], -T[:, 1], -T[:, 2], T[:, 3]
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    S = np.c_[w * tx + x * tw_ + y * tz - z * ty, w * ty - x * tz + y * tw_ + z * tx,
              w * tz + x * ty - y * tx + z * tw_, w * tw_ - x * tx - y * ty - z * tz]
    sw = 2 * np.degrees(np.arccos(np.clip(np.abs(S[:, 3]), 0, 1)))
    ax = S[:, :3]
    ang = np.arctan2(ax @ e2, ax @ e1)
    sec = ((ang + np.pi) / (2 * np.pi) * NSEC).astype(int) % NSEC
    return tw, sw, sec

def tracks_of(d):
    for perf in d.get('performers', []):
        fps = float(d.get('fps', 60))
        for k, tr in perf['tracks'].items():
            b = k.replace('mixamorig:', '')
            if b in AX and 'q' in tr and len(tr['q']) >= 4:
                q = np.array(tr['q'], float).reshape(-1, 4) / 1000.0
                t = np.array(tr['t'], float) / fps
                yield b, t, q

def clip_stats(d):
    out = {}
    for b, t, q in tracks_of(d):
        tw, sw, sec = decompose(q, b)
        qn = q / np.linalg.norm(q, axis=1, keepdims=True)
        dots = np.sum(qn[1:] * qn[:-1], 1)
        ang = 2 * np.degrees(np.arccos(np.clip(np.abs(dots), 0, 1)))
        dt = np.maximum(np.diff(t), 1e-6)
        spd = ang / dt
        out.setdefault(b, []).append((tw, sw, sec, spd, int((dots < 0).sum())))
    return out

def _scan_zip(z):
    H = {b: {'tw': np.zeros(361), 'sw': np.zeros((NSEC, 181)), 'spd': np.zeros(4001), 'flips': 0, 'keys': 0} for b in BODY}
    n = 0
    Z = zipfile.ZipFile(z)
    for name in Z.namelist():
        if not name.endswith('.json') or '/moves/' in name and False: continue
        try: d = json.loads(Z.read(name))
        except Exception: continue
        if 'performers' not in d: continue
        n += 1
        for b, lst in clip_stats(d).items():
            h = H[b]
            for tw, sw, sec, spd, fl in lst:
                np.add.at(h['tw'], np.clip(np.round(tw).astype(int) + 180, 0, 360), 1)
                np.add.at(h['sw'], (sec, np.clip(np.round(sw).astype(int), 0, 180)), 1)
                np.add.at(h['spd'], np.clip((spd / 10).astype(int), 0, 4000), 1)
                h['flips'] += fl; h['keys'] += len(tw)
    return z, n, H

def pct(hist, p, offset=0, scale=1):
    c = np.cumsum(hist); tot = c[-1]
    if tot == 0: return None
    return float((np.searchsorted(c, p * tot)) * scale + offset)

def build():
    zips = sorted(glob.glob(os.path.join(ROOT, 'top-rope/assets/bundles/anim26/*.zip')))
    with Pool(min(8, os.cpu_count() or 2)) as pool:
        res = pool.map(_scan_zip, zips)
    tot = {b: {'tw': np.zeros(361), 'sw': np.zeros((NSEC, 181)), 'spd': np.zeros(4001), 'flips': 0, 'keys': 0} for b in BODY}
    nclips = 0
    for z, n, H in res:
        nclips += n
        for b in BODY:
            for k in ('tw', 'sw', 'spd'): tot[b][k] += H[b][k]
            tot[b]['flips'] += H[b]['flips']; tot[b]['keys'] += H[b]['keys']
    rag = json.load(open(os.path.join(ROOT, 'top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json')))['limits']
    J = {}
    for b in BODY:
        h = tot[b]
        nz = np.nonzero(h['tw'])[0]
        J[b] = {
            'bone_axis_local': [round(x, 4) for x in AX[b]],
            'swing_basis_e1_e2': [[round(x, 4) for x in BAS[b][0]], [round(x, 4) for x in BAS[b][1]]],
            'keys_seen': int(h['keys']),
            'twist_deg': {'min': float(nz[0] - 180) if len(nz) else None, 'max': float(nz[-1] - 180) if len(nz) else None,
                          'p0.1': pct(h['tw'], 0.001, -180), 'p99.9': pct(h['tw'], 0.999, -180),
                          'p0.01': pct(h['tw'], 0.0001, -180), 'p99.99': pct(h['tw'], 0.9999, -180)},
            'swing_deg_by_sector': {
                'sectors': NSEC, 'sector_angle_from_e1_deg': [round(-180 + (i + 0.5) * 360 / NSEC, 1) for i in range(NSEC)],
                'max': [float(np.nonzero(h['sw'][i])[0][-1]) if h['sw'][i].sum() else 0.0 for i in range(NSEC)],
                'p99.9': [pct(h['sw'][i], 0.999) or 0.0 for i in range(NSEC)],
                'p99.99': [pct(h['sw'][i], 0.9999) or 0.0 for i in range(NSEC)]},
            'speed_deg_per_s': {'p99': pct(h['spd'], 0.99, 0, 10), 'p99.9': pct(h['spd'], 0.999, 0, 10),
                                'p99.99': pct(h['spd'], 0.9999, 0, 10), 'max': float(np.nonzero(h['spd'])[0][-1] * 10) if h['spd'].sum() else None},
            'hemisphere_flips_between_keys': int(h['flips']),
        }
        sm = J[b]['swing_deg_by_sector']
        J[b]['gate'] = {'swing_max_deg_by_sector': [round(max(3.0, min(m + 1.0, q + 5.0)), 1) for m, q in zip(sm['max'], sm['p99.99'])],
                        'twist_min_deg': round(max(J[b]['twist_deg']['min'], J[b]['twist_deg']['p0.01'] - 5.0), 1),
                        'twist_max_deg': round(min(J[b]['twist_deg']['max'], J[b]['twist_deg']['p99.99'] + 5.0), 1),
                        'speed_max_deg_per_s': round(max(1.25 * (J[b]['speed_deg_per_s']['p99.99'] or 0), 720.0))}
        if b in RAGDOLL and RAGDOLL[b] in rag: J[b]['ragdoll_2k'] = {k: v for k, v in rag[RAGDOLL[b]].items() if k not in ('bone_and_parent_exist_in_2k26',)}
    out = {'_about': 'Top Rope joint limits from 2K itself. animation envelope = how far each joint turns across every 2K26 clip '
                     '(twist about the bone, bone swing in 24 directions, angular speed); ragdoll_2k = 2K ragdoll constraints '
                     '(physics, force, injury). Built by top-rope/tools/rig/joint_gate.py build.',
           'clips_scanned': nclips, 'zips': [os.path.basename(z) for z in zips],
           'gate': {'rule': 'per joint: swing per sector <= max(3, min(2K max + 1, 2K p99.99 + 5)) deg; twist inside [p0.01 - 5, p99.99 + 5] clipped to 2K min/max; speed <= max(1.25 x 2K p99.99, 720) deg/s',
                    'override': 'a frame tagged force/injury/trauma may go past the animation envelope up to the ragdoll_2k limits'},
           'joints': J}
    json.dump(out, open(OUT, 'w'), indent=1)
    print('wrote', OUT, 'clips', nclips)
    for b in BODY:
        j = J[b]; print(f"{b:14s} twist {j['twist_deg']['p0.1']:>6}..{j['twist_deg']['p99.9']:<6} swing max {max(j['swing_deg_by_sector']['max']):5.0f} p99.9 {max(j['swing_deg_by_sector']['p99.9']):5.0f}  speed p99.99 {j['speed_deg_per_s']['p99.99']} flips {j['hemisphere_flips_between_keys']}")

def load_limits():
    return json.load(open(OUT))

def check_clip(d, L, name):
    bad = []
    for b, t, q in tracks_of(d):
        lim = L['joints'][b]
        tw, sw, sec, = decompose(q, b)
        g = lim['gate']
        smax = np.array(g['swing_max_deg_by_sector'])[sec]
        lo, hi = g['twist_min_deg'], g['twist_max_deg']
        over = (sw > smax) | (tw < lo) | (tw > hi)
        qn = q / np.linalg.norm(q, axis=1, keepdims=True)
        ang = 2 * np.degrees(np.arccos(np.clip(np.abs(np.sum(qn[1:] * qn[:-1], 1)), 0, 1)))
        spd = ang / np.maximum(np.diff(t), 1e-6)
        vlim = g['speed_max_deg_per_s']
        fast = spd > vlim
        flips = int((np.sum(qn[1:] * qn[:-1], 1) < 0).sum())
        if flips: bad.append({'clip': name, 'joint': b, 'kind': 'key_sign_flip', 'keys': flips, 'fix': 'negate the key so it stays on the previous key\'s hemisphere (same rotation, no long-way spin)'})
        if over.any(): bad.append({'clip': name, 'joint': b, 'kind': 'past_limit', 'keys': int(over.sum()),
                                   'worst_swing_over_deg': round(float((sw - smax).max()), 1), 'twist_range': [round(float(tw.min()), 1), round(float(tw.max()), 1)]})
        if fast.any(): bad.append({'clip': name, 'joint': b, 'kind': 'spin_or_windmill', 'keys': int(fast.sum()),
                                   'peak_deg_per_s': round(float(spd.max())), 'limit': round(vlim)})
    return bad

def check(paths):
    L = load_limits(); bad = []; n = 0
    for p in paths:
        if p.endswith('.zip'):
            Z = zipfile.ZipFile(p)
            for nm in Z.namelist():
                if nm.endswith('.json'):
                    d = json.loads(Z.read(nm))
                    if 'performers' in d: n += 1; bad += check_clip(d, L, os.path.basename(p) + ':' + nm)
        else:
            d = json.load(open(p))
            if 'performers' in d: n += 1; bad += check_clip(d, L, p)
    clips_bad = len({b['clip'] for b in bad})
    print(json.dumps({'clips': n, 'clips_failing': clips_bad, 'issues': len(bad), 'first': bad[:20]}, indent=1))
    return 1 if bad else 0

if __name__ == '__main__':
    if sys.argv[1] == 'build': build()
    elif sys.argv[1] == 'check': sys.exit(check(sys.argv[2:]))
