#!/usr/bin/env python3
"""source_guide_ik.py — source-skeleton guide + two-bone IK for Bannon pair playback.

Diagnosis this fixes (measured 2026-12-16, docs/IK_SOURCE_GUIDE_2026-12-16.md):
the pair files carry FK rotations retargeted onto a canonical Mixamo skeleton.
Played rest-relative on the auto bodies (58 joints, arms ~17% shorter than the
2K26 source, thighs ~9% longer, no helper/twist bones) the hands/feet cannot
land on the source contacts — FK rotations alone never place an end effector.
The source clip itself carries no IK targets either: J_FootIK_L/R are identity
zero tracks in the AnimIT clip; retail IK is a runtime layer on top of FK.
This tool is that runtime layer, offline and measurable:

  guide   = FK of the actual source clip (clips-animit, hash tracks resolved
            via clip-joint-hashes.json) on the actual source rest skeleton
            (tools/retarget/skeleton_ref_26.json), k26-direct Mg conventions.
  model   = the GLB body posed by the pair tracks exactly as the deform
            proof posed it (rest-relative delta, hips translation added).
  fix     = hips root aligned to the guide hips; spine/neck/clavicle aimed
            segment-by-segment at guide joints; analytic two-bone IK for
            arms (target = guide wrist, pole = guide elbow) and legs
            (target = guide foot, pole = guide knee); hand/foot/head world
            orientation from the guide through the rest correspondence.
            Targets beyond the model's reach are clamped along the reach
            direction (shorter arms cannot invent length) and counted.

Outputs joint position error (cm) and bone direction error (deg) per bone
group, before/after, both performers, and (with --video) an overlay proof:
guide skeleton drawn over the posed mesh, before left / after right.

Run from repo root:
  python3 tools/ik/source_guide_ik.py --measure
  python3 tools/ik/source_guide_ik.py --video proof/bannon-ik-source-guide-dvd2.mp4
"""
import argparse, bisect, gzip, json, os, struct, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

# ---------------- quaternion / vector math (xyzw, Hamilton) ----------------
def qnorm(q):
    q = np.asarray(q, float); n = np.linalg.norm(q)
    return q / n if n > 1e-12 else np.array([0., 0, 0, 1])
def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2,
                     w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2])
def qinv(q):
    q = qnorm(q); return np.array([-q[0], -q[1], -q[2], q[3]])
def qmat(q):
    x, y, z, w = qnorm(q)
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def qrot(q, v): return qmat(q) @ np.asarray(v, float)
def q_from_unit(u, v):
    u = np.asarray(u, float); u /= max(np.linalg.norm(u), 1e-12)
    v = np.asarray(v, float); v /= max(np.linalg.norm(v), 1e-12)
    d = float(u @ v)
    if d > 0.999999: return np.array([0., 0, 0, 1])
    if d < -0.999999:
        ax = np.cross(u, [1., 0, 0])
        if np.linalg.norm(ax) < 1e-6: ax = np.cross(u, [0., 1, 0])
        ax /= np.linalg.norm(ax); return np.array([ax[0], ax[1], ax[2], 0.])
    ax = np.cross(u, v); return qnorm(np.array([ax[0], ax[1], ax[2], 1. + d]))
def euler_zyx(rx, ry, rz):
    qx = np.array([np.sin(rx/2), 0, 0, np.cos(rx/2)])
    qy = np.array([0, np.sin(ry/2), 0, np.cos(ry/2)])
    qz = np.array([0, 0, np.sin(rz/2), np.cos(rz/2)])
    return qmul(qz, qmul(qy, qx))
def angle_deg(u, v):
    u = np.asarray(u, float); v = np.asarray(v, float)
    nu, nv = np.linalg.norm(u), np.linalg.norm(v)
    if nu < 1e-9 or nv < 1e-9: return 0.0
    return float(np.degrees(np.arccos(np.clip(u @ v / (nu * nv), -1, 1))))

# ---------------- GLB model ----------------
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load_glb(p):
    d = open(p, 'rb').read(); ln = struct.unpack('<I', d[12:16])[0]
    g = json.loads(d[20:20+ln]); off = 20 + ln
    bln = struct.unpack('<I', d[off:off+4])[0]
    return g, d[off+8:off+8+bln]
def acc(g, b, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    dt = DT[a['componentType']]; n = NC[a['type']]
    arr = np.frombuffer(b, dtype=dt, count=a['count']*n,
                        offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
    if a.get('normalized'): arr = arr.astype(np.float64) / np.iinfo(dt).max
    return arr

class Model:
    def __init__(self, path):
        self.g, self.b = load_glb(path); g = self.g
        pr = g['meshes'][0]['primitives'][0]; at = pr['attributes']
        self.pos = acc(g, self.b, at['POSITION']).astype(np.float64)
        self.nrm = acc(g, self.b, at['NORMAL']).astype(np.float64)
        self.uv = acc(g, self.b, at['TEXCOORD_0']).astype(np.float64)
        self.joints = acc(g, self.b, at['JOINTS_0']).astype(int)
        self.weights = acc(g, self.b, at['WEIGHTS_0']).astype(np.float64)
        self.idx = acc(g, self.b, pr['indices']).ravel().astype(int).reshape(-1, 3)
        skin = g['skins'][0]; self.joint_nodes = skin['joints']
        self.joint_names = [g['nodes'][j].get('name', '?') for j in self.joint_nodes]
        ibm = acc(g, self.b, skin['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4)
        self.ibm = np.transpose(ibm, (0, 2, 1))
        self.parent = {}
        for i, n in enumerate(g['nodes']):
            for c in n.get('children', []): self.parent[c] = i
        self.name2node = {n.get('name'): i for i, n in enumerate(g['nodes'])}
        # texture (first image) for proof render
        self.tex = None
        try:
            from PIL import Image
            import io
            im = g['images'][0]; bv = g['bufferViews'][im['bufferView']]
            raw = self.b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            self.tex = np.array(Image.open(io.BytesIO(raw)).convert('RGB'))
        except Exception:
            self.tex = np.full((4, 4, 3), 180, np.uint8)
    def rest_local(self, name):
        n = self.g['nodes'][self.name2node[name]]
        return (np.array(n.get('rotation', [0, 0, 0, 1]), float),
                np.array(n.get('translation', [0, 0, 0]), float))
    def fk(self, local_q, local_t):
        """local_q/local_t: name -> quat/translation overrides. Returns
        name -> (world_pos, world_quat) for every named node."""
        world = {}
        def compute(i):
            if i in world: return world[i]
            n = self.g['nodes'][i]; name = n.get('name')
            q = local_q.get(name, np.array(n.get('rotation', [0, 0, 0, 1]), float))
            t = local_t.get(name, np.array(n.get('translation', [0, 0, 0]), float))
            if i in self.parent:
                pp, pq = compute(self.parent[i])
                pos = pp + qrot(pq, t); quat = qnorm(qmul(pq, q))
            else:
                pos, quat = np.array(t, float), qnorm(q)
            world[i] = (pos, quat); return world[i]
        out = {}
        for name, i in self.name2node.items():
            if name: out[name] = compute(i)
        return out
    def skin(self, world):
        mats = []
        for k, j in enumerate(self.joint_nodes):
            name = self.g['nodes'][j].get('name')
            p, q = world[name]
            M = np.eye(4); M[:3, :3] = qmat(q); M[:3, 3] = p
            mats.append(M @ self.ibm[k])
        mats = np.stack(mats)
        out = np.zeros_like(self.pos); out_n = np.zeros_like(self.nrm)
        for k in range(4):
            M = mats[self.joints[:, k]]
            w = self.weights[:, k:k+1]
            out += w * (np.einsum('nij,nj->ni', M[:, :3, :3], self.pos) + M[:, :3, 3])
            out_n += w * np.einsum('nij,nj->ni', M[:, :3, :3], self.nrm)
        out_n /= np.maximum(np.linalg.norm(out_n, axis=1, keepdims=True), 1e-9)
        return out, out_n

# ---------------- source guide FK ----------------
SKEL = json.load(open(os.path.join(ROOT, 'tools/retarget/skeleton_ref_26.json')))
H2J = json.load(open(os.path.join(ROOT, 'assets/moves/2k26/clip-joint-hashes.json')))['hash_to_joint']
_clip_cache = {}
_guide_cache = {}
def guide_fk(clip_hash, frame):
    key = (clip_hash, frame)
    if key in _guide_cache: return _guide_cache[key]
    out = _guide_fk_uncached(clip_hash, frame)
    _guide_cache[key] = out
    return out
def _guide_fk_uncached(clip_hash, frame):
    if clip_hash not in _clip_cache:
        p = os.path.join(ROOT, 'assets/moves/2k26/clips-animit', clip_hash + '.json.jgz')
        _clip_cache[clip_hash] = json.loads(gzip.decompress(open(p, 'rb').read()))
    d = _clip_cache[clip_hash]
    frame = max(0, min(frame, d['frames'] - 1))
    tracks = {}
    for b in d['bones']:
        name = H2J.get(b['hash'])
        if name: tracks[name] = (b['q'][frame], b['t'][frame])
    world = {}
    def compute(name):
        if name in world: return world[name]
        info = SKEL[name]; tr = info['transform']
        rest_t = np.array([tr[0], -tr[1], -tr[2]]) * 0.01
        rq = euler_zyx(tr[3], tr[4], tr[5])
        rest_q = np.array([rq[0], -rq[1], -rq[2], rq[3]])
        if name in tracks:
            q, t = tracks[name]  # q [w,x,y,z] absolute local, t offset cm
            lq = np.array([q[1], -q[2], -q[3], q[0]])
            lt = rest_t + np.array([t[0], -t[1], -t[2]]) * 0.01
        else:
            lq, lt = rest_q, rest_t
        p = info['parent']
        if p and p in SKEL and p != 'vector':
            pp, pq = compute(p)
            pos = pp + qrot(pq, lt); quat = qnorm(qmul(pq, lq))
        else:
            pos, quat = lt, qnorm(lq)
        world[name] = (pos, quat); return world[name]
    for n in SKEL:
        if n != 'vector': compute(n)
    return world
def guide_rest():
    world = {}
    def compute(name):
        if name in world: return world[name]
        info = SKEL[name]; tr = info['transform']
        lt = np.array([tr[0], -tr[1], -tr[2]]) * 0.01
        rq = euler_zyx(tr[3], tr[4], tr[5])
        lq = np.array([rq[0], -rq[1], -rq[2], rq[3]])
        p = info['parent']
        if p and p in SKEL and p != 'vector':
            pp, pq = compute(p)
            pos = pp + qrot(pq, lt); quat = qnorm(qmul(pq, lq))
        else:
            pos, quat = lt, qnorm(lq)
        world[name] = (pos, quat); return world[name]
    for n in SKEL:
        if n != 'vector': compute(n)
    return world
GUIDE_REST = guide_rest()

# model bone -> source joint (file-given names only)
MAP = {
 'mixamorig:Hips': 'J_Hips', 'mixamorig:Spine': 'J_Spine1',
 'mixamorig:Spine1': 'J_Spine2', 'mixamorig:Spine2': 'J_Chest',
 'mixamorig:Neck': 'J_Neck', 'mixamorig:Head': 'J_Head',
 'mixamorig:LeftShoulder': 'J_Clavicle_L', 'mixamorig:LeftArm': 'J_Shoulder_L',
 'mixamorig:LeftForeArm': 'J_Elbow_L', 'mixamorig:LeftHand': 'J_Wrist_L',
 'mixamorig:RightShoulder': 'J_Clavicle_R', 'mixamorig:RightArm': 'J_Shoulder_R',
 'mixamorig:RightForeArm': 'J_Elbow_R', 'mixamorig:RightHand': 'J_Wrist_R',
 'mixamorig:LeftUpLeg': 'J_Leg_L', 'mixamorig:LeftLeg': 'J_Knee_L',
 'mixamorig:LeftFoot': 'J_Foot_L', 'mixamorig:LeftToeBase': 'J_Toe_L',
 'mixamorig:RightUpLeg': 'J_Leg_R', 'mixamorig:RightLeg': 'J_Knee_R',
 'mixamorig:RightFoot': 'J_Foot_R', 'mixamorig:RightToeBase': 'J_Toe_R',
}
GROUPS = {
 'spine/head': ['mixamorig:Hips', 'mixamorig:Spine', 'mixamorig:Spine1',
                'mixamorig:Spine2', 'mixamorig:Neck', 'mixamorig:Head'],
 'arms': ['mixamorig:LeftShoulder', 'mixamorig:LeftArm', 'mixamorig:LeftForeArm',
          'mixamorig:RightShoulder', 'mixamorig:RightArm', 'mixamorig:RightForeArm'],
 'hands': ['mixamorig:LeftHand', 'mixamorig:RightHand'],
 'legs': ['mixamorig:LeftUpLeg', 'mixamorig:LeftLeg',
          'mixamorig:RightUpLeg', 'mixamorig:RightLeg'],
 'feet': ['mixamorig:LeftFoot', 'mixamorig:LeftToeBase',
          'mixamorig:RightFoot', 'mixamorig:RightToeBase'],
}
# bone direction = joint -> child joint (guide names paired the same way)
CHILD = {
 'mixamorig:Hips': 'mixamorig:Spine', 'mixamorig:Spine': 'mixamorig:Spine1',
 'mixamorig:Spine1': 'mixamorig:Spine2', 'mixamorig:Spine2': 'mixamorig:Neck',
 'mixamorig:Neck': 'mixamorig:Head',
 'mixamorig:LeftShoulder': 'mixamorig:LeftArm', 'mixamorig:LeftArm': 'mixamorig:LeftForeArm',
 'mixamorig:LeftForeArm': 'mixamorig:LeftHand',
 'mixamorig:RightShoulder': 'mixamorig:RightArm', 'mixamorig:RightArm': 'mixamorig:RightForeArm',
 'mixamorig:RightForeArm': 'mixamorig:RightHand',
 'mixamorig:LeftUpLeg': 'mixamorig:LeftLeg', 'mixamorig:LeftLeg': 'mixamorig:LeftFoot',
 'mixamorig:LeftFoot': 'mixamorig:LeftToeBase',
 'mixamorig:RightUpLeg': 'mixamorig:RightLeg', 'mixamorig:RightLeg': 'mixamorig:RightFoot',
 'mixamorig:RightFoot': 'mixamorig:RightToeBase',
}

def sample_track(frames, t):
    if t <= frames[0]['t']: f = frames[0]; return f.get('q'), f.get('p')
    if t >= frames[-1]['t']: f = frames[-1]; return f.get('q'), f.get('p')
    ts = [f['t'] for f in frames]; i = bisect.bisect_right(ts, t) - 1
    a, b = frames[i], frames[i + 1]; u = (t - a['t']) / max(b['t'] - a['t'], 1e-9)
    q = None
    if 'q' in a and 'q' in b:
        qa, qb = np.array(a['q'], float), np.array(b['q'], float)
        if qa @ qb < 0: qb = -qb
        q = qnorm(qa * (1 - u) + qb * u).tolist()
    p = None
    if 'p' in a and 'p' in b: p = (np.array(a['p']) * (1 - u) + np.array(b['p']) * u).tolist()
    elif 'p' in a: p = a['p']
    return q, p

def initial_pose(model, pair, perf_idx, t):
    """Pair tracks as the deform proof played them: rest-relative delta."""
    tr = pair['performers'][perf_idx]['tracks']
    local_q, local_t = {}, {}
    for bn, fr in tr.items():
        if bn in model.name2node:
            q, p = sample_track(fr, t); q0, _ = sample_track(fr, 0.0)
            if q and q0:
                rq, rt = model.rest_local(bn)
                local_q[bn] = qnorm(qmul(rq, qmul(np.array(q, float), qinv(q0))))
                if bn == 'mixamorig:Hips' and p:
                    local_t[bn] = rt + np.array(p, float)
    return local_q, local_t

class Solver:
    def __init__(self, model, pair, perf_idx, clip_hash, staging_offset):
        self.model, self.pair, self.perf = model, pair, perf_idx
        self.clip = clip_hash
        self.staging = np.array(staging_offset, float)
        # anchor: model hips at t=0 minus guide hips at t=0 (root alignment)
        lq, lt = initial_pose(model, pair, perf_idx, 0.0)
        mw = model.fk(lq, lt)
        gw = guide_fk(clip_hash, 0)
        self.anchor = (mw['mixamorig:Hips'][0] + self.staging) - gw['J_Hips'][0]
        self.clamped = 0; self.solves = 0
    def guide(self, frame):
        gw = guide_fk(self.clip, frame)
        return {k: (v[0] + self.anchor, v[1]) for k, v in gw.items()}
    def _set_world_quat(self, local_q, local_t, name, world_q):
        w = self.model.fk(local_q, local_t)
        node = self.model.name2node[name]
        parent = self.model.parent.get(node)
        if parent is not None:
            pname = self.model.g['nodes'][parent].get('name')
            pq = w[pname][1] if pname in w else np.array([0., 0, 0, 1])
        else:
            pq = np.array([0., 0, 0, 1])
        local_q[name] = qnorm(qmul(qinv(pq), world_q))
    def _aim(self, local_q, local_t, name, child, target_pos):
        w = self.model.fk(local_q, local_t)
        pos, quat = w[name]; cpos = w[child][0]
        cur = cpos - pos; want = np.asarray(target_pos, float) - pos
        if np.linalg.norm(cur) < 1e-9 or np.linalg.norm(want) < 1e-9: return
        delta = q_from_unit(cur, want)
        self._set_world_quat(local_q, local_t, name, qnorm(qmul(delta, quat)))
    def _two_bone(self, local_q, local_t, upper, lower, end, target, pole):
        w = self.model.fk(local_q, local_t)
        a = w[upper][0]; b = w[lower][0]; c = w[end][0]
        L1 = np.linalg.norm(b - a); L2 = np.linalg.norm(c - b)
        target = np.asarray(target, float)
        dvec = target - a; d = np.linalg.norm(dvec)
        maxd = (L1 + L2) * 0.999
        self.solves += 1
        if d > maxd:
            self.clamped += 1
            target = a + dvec / d * maxd; d = maxd
        if d < abs(L1 - L2) * 1.001:
            d = abs(L1 - L2) * 1.001
            target = a + (dvec / max(np.linalg.norm(dvec), 1e-9)) * d
        # elbow/knee position: law of cosines in the pole plane
        cos_a = np.clip((L1*L1 + d*d - L2*L2) / (2 * L1 * d), -1, 1)
        proj = L1 * cos_a; h = np.sqrt(max(L1*L1 - proj*proj, 0.0))
        axis = (target - a) / d
        pole_dir = np.asarray(pole, float) - a
        pole_dir = pole_dir - axis * (pole_dir @ axis)
        n = np.linalg.norm(pole_dir)
        if n < 1e-9:
            pole_dir = np.cross(axis, [0., 1, 0])
            if np.linalg.norm(pole_dir) < 1e-9: pole_dir = np.cross(axis, [1., 0, 0])
            n = np.linalg.norm(pole_dir)
        pole_dir /= n
        mid = a + axis * proj + pole_dir * h
        self._aim(local_q, local_t, upper, lower, mid)
        self._aim(local_q, local_t, lower, end, target)
    def _orient_from_guide(self, local_q, local_t, name, guide_world):
        gj = MAP[name]
        _, gq = guide_world[gj]; _, grq = GUIDE_REST[gj]
        if not hasattr(self.model, '_rest_world'):
            self.model._rest_world = self.model.fk({}, {})
        mw_rest = self.model._rest_world
        _, mrq = mw_rest[name]
        world_q = qnorm(qmul(gq, qmul(qinv(grq), mrq)))
        self._set_world_quat(local_q, local_t, name, world_q)
    def solve(self, t):
        frame = int(round(t * 60))
        gw = self.guide(frame)
        # aim targets in model local space: guide world minus staging offset
        # (attacker staging is zero; receiver targets must not double-count it)
        gt = {k: (v[0] - self.staging, v[1]) for k, v in gw.items()}
        local_q, local_t = initial_pose(self.model, self.pair, self.perf, t)
        # root: hips position follows guide hips exactly (hips parent is the
        # armature at origin, so local t = guide hips in local space)
        local_t['mixamorig:Hips'] = gt['J_Hips'][0]
        # hips orientation from guide, then spine chain aimed at guide joints
        self._orient_from_guide(local_q, local_t, 'mixamorig:Hips', gt)
        for name in ['mixamorig:Spine', 'mixamorig:Spine1', 'mixamorig:Spine2',
                     'mixamorig:Neck']:
            self._aim(local_q, local_t, name, CHILD[name], gt[MAP[CHILD[name]]][0])
        self._orient_from_guide(local_q, local_t, 'mixamorig:Head', gt)
        for side in ['Left', 'Right']:
            self._aim(local_q, local_t, f'mixamorig:{side}Shoulder',
                      f'mixamorig:{side}Arm', gt[f'J_Shoulder_{side[0]}'][0])
            self._two_bone(local_q, local_t, f'mixamorig:{side}Arm',
                           f'mixamorig:{side}ForeArm', f'mixamorig:{side}Hand',
                           gt[f'J_Wrist_{side[0]}'][0], gt[f'J_Elbow_{side[0]}'][0])
            self._orient_from_guide(local_q, local_t, f'mixamorig:{side}Hand', gt)
            self._two_bone(local_q, local_t, f'mixamorig:{side}UpLeg',
                           f'mixamorig:{side}Leg', f'mixamorig:{side}Foot',
                           gt[f'J_Foot_{side[0]}'][0], gt[f'J_Knee_{side[0]}'][0])
            # foot: aim at guide toe (correspondence orientation left the
            # toe direction ~71 deg off measured; aim makes it exact)
            self._aim(local_q, local_t, f'mixamorig:{side}Foot',
                      f'mixamorig:{side}ToeBase', gt[f'J_Toe_{side[0]}'][0])
        return local_q, local_t, gw

def errors(model_world, guide_world, offset):
    """offset: added to model positions (staging). Returns per-joint cm and
    per-bone direction deg."""
    pos_err, dir_err = {}, {}
    for name, gj in MAP.items():
        mp = model_world[name][0] + offset
        pos_err[name] = float(np.linalg.norm(mp - guide_world[gj][0]) * 100)
    for name, child in CHILD.items():
        md = (model_world[child][0] - model_world[name][0])
        gd = (guide_world[MAP[child]][0] - guide_world[MAP[name]][0])
        dir_err[name] = angle_deg(md, gd)
    return pos_err, dir_err

MOVES = [
    ('Death Valley Driver 2', 'animit_death_valley_driver_2',
     'assets/models/BANNON_rigged.glb', 'assets/models/VIPER.glb'),
    ('Chokeslam 6', 'animit_chokeslam_6',
     'assets/models/BANNON_rigged.glb', 'assets/models/VIPER.glb'),
]

def measure(step_frames=6):
    report = {}
    for title, pair_id, atk_glb, vic_glb in MOVES:
        pair = json.load(open(os.path.join(
            ROOT, 'assets/moves/2k26/pairs-animit', pair_id + '.json')))
        models = [Model(os.path.join(ROOT, atk_glb)), Model(os.path.join(ROOT, vic_glb))]
        hashes = [pair['_retarget']['attacker_clip'], pair['_retarget']['receiver_clip']]
        offsets = [np.zeros(3), np.array(pair['_staging']['receiver']['position'], float)]
        dur = pair['duration']
        print(f"\n== {title} (motion {pair['_retarget']['motion_id']}, {dur:.2f}s) ==")
        report[title] = {}
        for perf in range(2):
            model = models[perf]
            solver = Solver(model, pair, perf, hashes[perf], offsets[perf])
            agg = {'before_pos': {}, 'after_pos': {}, 'before_dir': {}, 'after_dir': {}}
            contact_before, contact_after = [], []
            n = 0
            for frame in range(0, int(dur * 60) + 1, step_frames):
                t = frame / 60.0; n += 1
                gw = solver.guide(frame)
                lq, lt = initial_pose(model, pair, perf, t)
                # before: hips translation as pair file carries it
                bw = model.fk(lq, lt)
                bp, bd = errors(bw, gw, offsets[perf])
                lq2, lt2, _ = solver.solve(t)
                aw = model.fk(lq2, lt2)
                ap, ad = errors(aw, gw, offsets[perf])
                for k, src, dst in [('before_pos', bp, agg), ('after_pos', ap, agg),
                                    ('before_dir', bd, agg), ('after_dir', ad, agg)]:
                    for name, v in src.items():
                        dst[k].setdefault(name, []).append(v)
            role = pair['performers'][perf]['role']
            print(f"-- {role} ({os.path.basename([atk_glb, vic_glb][perf])}, "
                  f"{len(model.joint_names)} joints, {n} samples, "
                  f"IK targets clamped {solver.clamped}/{solver.solves})")
            print(f"   {'group':12s} {'pos cm before':>22s} {'pos cm after':>22s} "
                  f"{'dir deg before':>22s} {'dir deg after':>22s}")
            report[title][role] = {'clamped': solver.clamped, 'solves': solver.solves,
                                   'samples': n, 'groups': {}}
            for gname, members in GROUPS.items():
                row = {}
                for k in agg:
                    vals = [v for m in members if m in agg[k] for v in agg[k][m]]
                    row[k] = (float(np.mean(vals)), float(np.percentile(vals, 95)),
                              float(np.max(vals))) if vals else (0, 0, 0)
                report[title][role]['groups'][gname] = {
                    k: [round(x, 2) for x in v] for k, v in row.items()}
                def fmt(r): return f"{r[0]:6.1f}/{r[1]:6.1f}/{r[2]:6.1f}"
                print(f"   {gname:12s} {fmt(row['before_pos']):>22s} {fmt(row['after_pos']):>22s} "
                      f"{fmt(row['before_dir']):>22s} {fmt(row['after_dir']):>22s}")
            print("   (mean/p95/max; pos = joint position error vs guide, "
                  "dir = bone direction error vs guide)")
    return report

# ---------------- overlay video ----------------
GUIDE_BONES = [('J_Hips', 'J_Spine1'), ('J_Spine1', 'J_Spine2'), ('J_Spine2', 'J_Chest'),
               ('J_Chest', 'J_Neck'), ('J_Neck', 'J_Head'),
               ('J_Chest', 'J_Clavicle_L'), ('J_Clavicle_L', 'J_Shoulder_L'),
               ('J_Shoulder_L', 'J_Elbow_L'), ('J_Elbow_L', 'J_Wrist_L'),
               ('J_Chest', 'J_Clavicle_R'), ('J_Clavicle_R', 'J_Shoulder_R'),
               ('J_Shoulder_R', 'J_Elbow_R'), ('J_Elbow_R', 'J_Wrist_R'),
               ('J_Hips', 'J_Leg_L'), ('J_Leg_L', 'J_Knee_L'), ('J_Knee_L', 'J_Foot_L'),
               ('J_Foot_L', 'J_Toe_L'),
               ('J_Hips', 'J_Leg_R'), ('J_Leg_R', 'J_Knee_R'), ('J_Knee_R', 'J_Foot_R'),
               ('J_Foot_R', 'J_Toe_R')]
def render_panel(meshes, guides, W=760, H=620, cam_yaw=0.55, ctr=None):
    """Fast painter renderer: per-triangle flat shading via PIL polygons
    (depth-sorted), guide skeleton overlaid. Proof-grade, not beauty-grade."""
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (W, H), (24, 28, 38)); dr = ImageDraw.Draw(im)
    cy, sy = np.cos(cam_yaw), np.sin(cam_yaw)
    R = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    light = np.array([0.4, 0.8, 0.45]); light /= np.linalg.norm(light)
    if ctr is None:
        allpos = np.concatenate([m[0] for m in meshes])
        ctr = np.array([allpos[:, 0].mean(), 0.0, allpos[:, 2].mean()])
    scale = H / 3.1
    def project(P):
        Q = (P - ctr) @ R.T
        return (Q[:, 0] * scale + W / 2), (H / 2 - (Q[:, 1] + 0.15) * scale), Q[:, 2]
    gx = np.array([[-2.5, -0.94, ctr[2]], [2.5, -0.94, ctr[2]]], float)
    sx, sy2, _ = project(gx); dr.line([sx[0], sy2[0], sx[1], sy2[1]], fill=(90, 100, 120), width=2)
    for pos, nrm, uv, idx, tex in meshes:
        sx, sy2, sz = project(pos)
        N = nrm @ R.T
        th, tw = tex.shape[:2]
        tri_n = N[idx].mean(1); tri_n /= np.maximum(np.linalg.norm(tri_n, axis=1, keepdims=True), 1e-9)
        dif = np.clip(tri_n @ light, 0, 1) * 0.75 + 0.35
        tri_uv = uv[idx].mean(1) % 1.0
        cols = tex[(tri_uv[:, 1] * (th - 1)).astype(int),
                   (tri_uv[:, 0] * (tw - 1)).astype(int)].astype(float)
        cols = np.clip(cols * dif[:, None], 0, 255).astype(np.uint8)
        order = np.argsort(-sz[idx].mean(1))
        xs, ys = sx[idx], sy2[idx]
        for ti in order:
            dr.polygon([(xs[ti, 0], ys[ti, 0]), (xs[ti, 1], ys[ti, 1]),
                        (xs[ti, 2], ys[ti, 2])], fill=tuple(cols[ti]))
    for gw in guides:
        for a, b in GUIDE_BONES:
            P = np.array([gw[a][0], gw[b][0]], float)
            sx, sy2, _ = project(P)
            dr.line([sx[0], sy2[0], sx[1], sy2[1]], fill=(255, 220, 60), width=3)
        for a, b in GUIDE_BONES:
            P = np.array([gw[a][0]], float); sx, sy2, _ = project(P)
            dr.ellipse([sx[0]-4, sy2[0]-4, sx[0]+4, sy2[0]+4], fill=(255, 80, 80))
    return im

def video(out_path, pair_id='animit_death_valley_driver_2', title='Death Valley Driver 2',
          nframes=48):
    from PIL import Image, ImageDraw
    pair = json.load(open(os.path.join(
        ROOT, 'assets/moves/2k26/pairs-animit', pair_id + '.json')))
    models = [Model(os.path.join(ROOT, 'assets/models/BANNON_rigged.glb')),
              Model(os.path.join(ROOT, 'assets/models/VIPER.glb'))]
    hashes = [pair['_retarget']['attacker_clip'], pair['_retarget']['receiver_clip']]
    offsets = [np.zeros(3), np.array(pair['_staging']['receiver']['position'], float)]
    solvers = [Solver(models[i], pair, i, hashes[i], offsets[i]) for i in range(2)]
    dur = pair['duration']
    frame_dir = '/tmp/ik_frames'; os.makedirs(frame_dir, exist_ok=True)
    for fi in range(nframes):
        t = dur * fi / (nframes - 1); frame = int(round(t * 60))
        guides = [solvers[i].guide(frame) for i in range(2)]
        panels = []
        # camera centre follows the guide hips midpoint
        ctr = (guides[0]['J_Hips'][0] + guides[1]['J_Hips'][0]) / 2
        ctr = np.array([ctr[0], 0.0, ctr[2]])
        for mode in ['before', 'after']:
            meshes = []
            for i in range(2):
                if mode == 'before':
                    lq, lt = initial_pose(models[i], pair, i, t)
                else:
                    lq, lt, _ = solvers[i].solve(t)
                w = models[i].fk(lq, lt)
                pos, nrm = models[i].skin(w)
                meshes.append((pos + offsets[i], nrm, models[i].uv, models[i].idx, models[i].tex))
            panels.append(render_panel(meshes, guides, ctr=ctr))
        sheet = Image.new('RGB', (1520, 680), (10, 10, 10))
        sheet.paste(panels[0], (0, 60)); sheet.paste(panels[1], (760, 60))
        dr = ImageDraw.Draw(sheet)
        dr.text((16, 14), f'BEFORE FK-only  {title}  t={t:.2f}s  (yellow/red = source guide skeleton)',
                fill=(255, 120, 120))
        dr.text((776, 14), f'AFTER source-guide IK  {title}  t={t:.2f}s',
                fill=(120, 255, 140))
        dr.text((16, 36), 'BANNON delivers, VIPER receives; guide = source clip FK on source skeleton',
                fill=(200, 200, 200))
        sheet.save(os.path.join(frame_dir, f'f{fi:03d}.jpg'), quality=88)
        print('frame', fi, round(t, 2), flush=True)
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    import subprocess
    subprocess.run(['ffmpeg', '-y', '-framerate', '10', '-i',
                    os.path.join(frame_dir, 'f%03d.jpg'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out_path],
                   check=True, capture_output=True)
    print('video', out_path)

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--measure', action='store_true')
    ap.add_argument('--video', metavar='PATH')
    ap.add_argument('--json', metavar='PATH')
    args = ap.parse_args()
    if args.measure or args.json:
        rep = measure()
        if args.json:
            with open(args.json, 'w') as f: json.dump(rep, f, indent=1)
            print('json', args.json)
    if args.video:
        video(args.video)
