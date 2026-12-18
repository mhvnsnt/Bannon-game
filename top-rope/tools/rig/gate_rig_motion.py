#!/usr/bin/env python3
"""GATE (rig lane, Dec 18): every character file must move like a body, whatever way it faces or how it is scaled.
Universal version of gate_hands_follow_arms.py (that one only knows Maime's frame). Pose test by linear blend
skinning with the file's own skin, all skinned primitives, joints found by name (mixamorig, Bip01, Unreal, 2K26 J_ names, plain).

Checks, per side (fail = exit 1):
  height    head-to-feet 1.40 to 2.40 m (tiny or giant files break every clip's foot contact)
  elbow     bending the elbow 90 deg moves the hand at least half as far as a rigid forearm would
  wrist-leg lifting the thigh 45 deg moves the hands no more than 5 mm (hands riding the legs)
  knee      bending the knee 90 deg moves the foot at least half as far as a rigid shin would
  torso     bending the elbow 90 deg moves the chest and belly no more than 2 cm (95th pct) (arm dragging the body)
  joints    elbow and wrist joints sit within 4.5 cm of their limb's centre, knee and ankle within 6 cm
            (centre = mean of the skin surface around the joint; a joint outside its limb bends the wrong part)
Usage: python3 gate_rig_motion.py model.glb [...] [--json out.json]
"""
import sys, os, re, json, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'local_dec18', 'rig'))
from measure import load, acc, trs

PATS = {
 'Hips': [r'hips?$', r'pelvis$'], 'Spine': [r'spine$', r'spine_?0?1$', r'spine1$'], 'Spine2': [r'spine_?0?2$', r'spine2$', r'chest$', r'upperchest$'],
 'Head': [r'head$'],
 **{s + k: v for s, L in (('Left', 'l'), ('Right', 'r')) for k, v in {
   'Arm': [rf'{s.lower()}_?arm$', rf'{s.lower()}_?upper_?arm$', rf'^{L}_?upper_?arm$', rf'upper_?arm_?{L}$', rf'^{L}_?arm$', rf'^shoulder_{L}$'],
   'ForeArm': [rf'{s.lower()}_?fore_?arm$', rf'{s.lower()}_?lower_?arm$', rf'^{L}_?fore_?arm$', rf'^{L}_?lower_?arm$', rf'lower_?arm_?{L}$', rf'fore_?arm_?{L}$', rf'{s.lower()}_?elbow$', rf'^elbow_{L}$'],
   'Hand': [rf'{s.lower()}_?hand$', rf'^{L}_?hand$', rf'hand_?{L}$', rf'{s.lower()}_?wrist$', rf'^wrist_{L}$'],
   'UpLeg': [rf'{s.lower()}_?up_?leg$', rf'{s.lower()}_?upper_?leg$', rf'{s.lower()}_?thigh$', rf'^{L}_?thigh$', rf'thigh_?{L}$', rf'^{L}_?up_?leg$', rf'^leg_{L}$'],
   'Leg': [rf'{s.lower()}_?leg$', rf'{s.lower()}_?lower_?leg$', rf'{s.lower()}_?(shin|calf|knee)$', rf'^{L}_?(calf|shin|lower_?leg)$', rf'(calf|shin)_?{L}$', rf'^knee_{L}$'],
   'Foot': [rf'{s.lower()}_?foot$', rf'^{L}_?foot$', rf'foot_?{L}$', rf'{s.lower()}_?ankle$'],
 }.items()}}

def clean(n):
    s = n.split(':')[-1].split('|')[-1].lower().replace(' ', '_')
    return re.sub(r'^(mixamorig\d*_?|bip0?1_?|def[-_]|j_|b_|bone_)', '', s)

def canon(names):
    out = {}
    for k, pats in PATS.items():
        for p in pats:
            hit = [i for i, nm in enumerate(names) if re.search(p, clean(nm))]
            if hit: out[k] = hit[0]; break
    return out

def rot(axis, deg, p):
    a = np.radians(deg); x, y, z = axis / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    R = np.eye(4); R[:3, :3] = [[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]]
    T = np.eye(4); T[:3, 3] = p; Ti = np.eye(4); Ti[:3, 3] = -p
    return T @ R @ Ti

class Rig:
    def __init__(self, f):
        js, b = load(f); self.js = js; nodes = js['nodes']; par = {}
        for i, n in enumerate(nodes):
            for c in n.get('children', []): par[c] = i
        W = {}
        def w(k):
            if k not in W: W[k] = (w(par[k]) if k in par else np.eye(4)) @ trs(nodes[k])
            return W[k]
        self.Wnode = {k: w(k) for k in range(len(nodes))}; self.W = dict(self.Wnode); self.par = par
        self.kids = {}
        for c, p in par.items(): self.kids.setdefault(p, []).append(c)
        sk = js['skins'][0]; self.J = sk['joints']
        self.names = [nodes[j].get('name', str(j)) for j in self.J]; self.C = canon(self.names)
        P, Jn, Wt, Sid, Tri = [], [], [], [], []
        for si, skin in enumerate(js['skins']):
            IB = acc(js, b, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
            jmap = np.array([self.J.index(j) if j in self.J else -1 for j in skin['joints']])
            sj = set(skin['joints']); root = next(k for k, j in enumerate(skin['joints']) if par.get(j) not in sj)
            Mb = self.Wnode[skin['joints'][root]] @ IB[root]
            for k, j in enumerate(skin['joints']):
                B = Mb @ np.linalg.inv(IB[k])
                self.bind_gap = max(getattr(self, 'bind_gap', 0.0), float(np.abs(B - self.Wnode[j]).max())); self.W[j] = B
            self.Mb = Mb
            for i, n in enumerate(nodes):
                if n.get('skin') != si or 'mesh' not in n: continue
                for pr in js['meshes'][n['mesh']]['primitives']:
                    A = pr['attributes']
                    if 'JOINTS_0' not in A: continue
                    p = acc(js, b, A['POSITION']); jj = acc(js, b, A['JOINTS_0']).astype(int); ww = acc(js, b, A['WEIGHTS_0'])
                    # rest = the BIND pose stored in the inverse bind matrices (brief step 2), not the node rest:
                    # some files (Stick-Up) bind the mesh in one pose and store another in the nodes
                    rest = (np.c_[p, np.ones(len(p))] @ Mb.T)[:, :3]
                    base = sum(len(x) for x in P)
                    I = acc(js, b, pr['indices']).astype(int).reshape(-1, 3) if 'indices' in pr else np.arange(len(p)).reshape(-1, 3)
                    Tri.append(I + base)
                    P.append(rest); Jn.append(jmap[jj]); Wt.append(ww)
                    Sid.append(np.full(len(p), si))
        self.rest = np.vstack(P); self.Jn = np.vstack(Jn); self.Wt = np.vstack(Wt)
        self.Wt = self.Wt / np.maximum(self.Wt.sum(1, keepdims=True), 1e-9)
        self.desc = {}; self.tri = np.vstack(Tri)
        a, b2, c2 = (self.rest[self.tri[:, i]] for i in range(3)); ar = 0.5 * np.linalg.norm(np.cross(b2 - a, c2 - a), axis=1)
        rng = np.random.default_rng(0); n = 200000; k = rng.choice(len(ar), n, p=ar / ar.sum()); u, v = rng.random(n), rng.random(n)
        fl = u + v > 1; u[fl], v[fl] = 1 - u[fl], 1 - v[fl]
        self.surf = a[k] + u[:, None] * (b2[k] - a[k]) + v[:, None] * (c2[k] - a[k])
    def centred(self, k):
        p = self.pos(k); d = np.linalg.norm(self.surf - p, axis=1); rad = max(0.06, 1.8 * d.min()); m = d < rad
        off = float(np.linalg.norm(self.surf[m].mean(0) - p)) if m.sum() > 50 else 9.0
        return off
    def pos(self, k): return self.W[self.J[self.C[k]]][:3, 3]
    def below(self, node):
        if node not in self.desc:
            out, st = set(), [node]
            while st:
                n = st.pop(); out.add(n); st += self.kids.get(n, [])
            self.desc[node] = out
        return self.desc[node]
    def pose(self, joint, axis, deg):
        """Rotate joint (canonical name) about a world axis through it; returns skinned vertex positions.
        Skinning is relative to rest, so each joint's delta is R for the joint's subtree, identity elsewhere."""
        node = self.J[self.C[joint]]; R = rot(np.asarray(axis, float), deg, self.pos(joint)); sub = self.below(node)
        moved = np.array([j in sub for j in self.J] + [False])  # index -1 -> False
        out = np.zeros_like(self.rest); rh = np.c_[self.rest, np.ones(len(self.rest))]; Rr = (rh @ R.T)[:, :3]
        for c in range(4):
            m = moved[self.Jn[:, c]][:, None]; out += self.Wt[:, c:c+1] * np.where(m, Rr, self.rest)
        return out

    def pose_many(self, rots):
        """rots: list of (canonical joint, world axis, degrees), applied parent-first; returns skinned vertices."""
        depth = lambda k: 0 if k not in self.par else 1 + depth(self.par[k])
        rots = sorted(rots, key=lambda x: depth(self.J[self.C[x[0]]])); D = {}
        posed = {self.J[self.C[j]]: (np.asarray(a, float), d) for j, a, d in rots}
        def dm(k):
            if k in D: return D[k]
            M = dm(self.par[k]) if k in self.par else np.eye(4)
            if k in posed:
                a, d = posed[k]; p = (M @ np.r_[self.W[k][:3, 3], 1])[:3]; M = rot(M[:3, :3] @ a, d, p) @ M
            D[k] = M; return M
        Dj = np.array([dm(j) for j in self.J] + [np.eye(4)]); rh = np.c_[self.rest, np.ones(len(self.rest))]; out = np.zeros_like(self.rest)
        for c in range(4): out += self.Wt[:, c:c+1] * np.einsum('nij,nj->ni', Dj[self.Jn[:, c]], rh)[:, :3]
        return out
    def frame(self):
        feet = (self.pos('LeftFoot') + self.pos('RightFoot')) / 2; up = self.pos('Head') - feet; up /= np.linalg.norm(up)
        lat = self.pos('LeftUpLeg') - self.pos('RightUpLeg'); lat -= (lat @ up) * up; lat /= np.linalg.norm(lat)
        return feet, up, lat, np.cross(lat, up)

def segd(X, a, b):
    d = b - a; t = np.clip(((X - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(X - (a + np.outer(t, d)), axis=1)

def hand_verts(r, s):
    """Vertices past the wrist, within 0.6 forearm of it, and nearer the hand line than the thighs or the spine
    (on a low-poly body with arms down, the thigh surface sits within reach of the wrist)."""
    V = r.rest; el, wr = r.pos(s + 'ForeArm'), r.pos(s + 'Hand'); fa = wr - el; L = np.linalg.norm(fa); d = fa / L
    m = (((V - wr) @ d) > 0.01) & (np.linalg.norm(V - wr, axis=1) < 0.6 * L)
    dh = segd(V, el, wr + 0.6 * fa); db = np.min([segd(V, r.pos('Hips'), r.pos('Head'))] + [segd(V, r.pos(x + 'UpLeg'), r.pos(x + 'Leg')) for x in ('Left', 'Right')], axis=0)
    return m & (dh < db)

def stress_poses(r):
    """Fight-range poses used to find skin that tears or bridges: elbows 90 + wrists 40, arms raised 70, each knee up."""
    feet, up, lat, fwd = r.frame(); out = {}
    el = []
    for s in ('Left', 'Right'):
        d = r.pos(s + 'Hand') - r.pos(s + 'ForeArm'); d /= np.linalg.norm(d); ax = np.cross(d, fwd)
        el += [(s + 'ForeArm', ax, 90), (s + 'Hand', ax, 40)]
    out['elbows 90'] = el
    out['arms raised 70'] = [('LeftArm', fwd, 70), ('RightArm', fwd, -70)]
    for s in ('Left', 'Right'): out[s + ' knee up'] = [(s + 'UpLeg', lat, -70), (s + 'Leg', lat, 90), (s + 'Foot', lat, 35)]
    return {k: r.pose_many(v) for k, v in out.items()}

def edges(r):
    E = np.vstack([r.tri[:, [0, 1]], r.tri[:, [1, 2]], r.tri[:, [2, 0]]]); E.sort(1); return np.unique(E, axis=0)

def stretched(r, P, E, sc):
    """Edges that grow past 3x their rest length and by more than 8 cm (scaled): skin torn into a bridge."""
    l0 = np.linalg.norm(r.rest[E[:, 0]] - r.rest[E[:, 1]], axis=1); l1 = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
    return (l1 > 3 * np.maximum(l0, 1e-4)) & (l1 - l0 > 0.08 * sc)

def limb_group(r):
    """Per vertex: 0 body, 1/2 left/right upper arm, 3/4 left/right leg, 5/6 left/right forearm+hand
    (largest summed weight of that part of the skeleton)."""
    G = np.zeros((len(r.rest), 7))
    def sub(k): s_ = r.below(r.J[r.C[k]]); return (r.Wt * np.array([j in s_ for j in r.J] + [False])[r.Jn]).sum(1)
    lo = {5: sub('LeftForeArm'), 6: sub('RightForeArm')}
    G[:, 1] = sub('LeftArm') - lo[5]; G[:, 2] = sub('RightArm') - lo[6]; G[:, 3] = sub('LeftUpLeg'); G[:, 4] = sub('RightUpLeg')
    G[:, 5], G[:, 6] = lo[5], lo[6]; G[:, 0] = 1 - G[:, 1:].sum(1); return G.argmax(1)

# never real skin: an arm joined to the other arm or to a leg, or a forearm/hand joined to the body
# (upper arm to body is the armpit and upper arm to its own forearm is the elbow: both real)
BRIDGE = {(1, 2), (1, 3), (1, 4), (2, 3), (2, 4), (0, 5), (0, 6), (1, 6), (2, 5), (3, 5), (4, 5), (3, 6), (4, 6), (5, 6)}

def bridge_mask(r, E, g, H):
    """Edges that are never real skin (see BRIDGE), plus upper-arm-to-body skin more than 0.12 x height below the
    shoulder joint: the real armpit is above that; below it, inner arm welded to the flank (fans to the waist)."""
    ga, gb = np.minimum(g[E[:, 0]], g[E[:, 1]]), np.maximum(g[E[:, 0]], g[E[:, 1]])
    br = np.array([(a, b) in BRIDGE for a, b in zip(ga, gb)]); up = r.frame()[1]
    for gi, s in ((1, 'Left'), (2, 'Right')):
        drop = (r.pos(s + 'Arm') - r.rest) @ up; low = drop > 0.12 * H
        br |= (ga == 0) & (gb == gi) & low[E[:, 0]] & low[E[:, 1]]
    return br

def off_chain_edges(r, P=None):
    """Per stress pose, vertices of skin that stretches though its limb did not move: leg skin when only the arms move,
    arm skin when only a leg moves (stray weight on the moving limb: a floating spike or a dragged hand)."""
    E = edges(r); g = limb_group(r); P = P or stress_poses(r); out = {}
    l0 = np.linalg.norm(r.rest[E[:, 0]] - r.rest[E[:, 1]], axis=1)
    for k, p in P.items():
        l1 = np.linalg.norm(p[E[:, 0]] - p[E[:, 1]], axis=1); m = (l1 > 2 * np.maximum(l0, 1e-4)) & (l1 - l0 > 0.04)
        off = [3, 4] if k in ('elbows 90', 'arms raised 70') else [1, 2, 5, 6]
        bad = m & np.isin(g[E[:, 0]], off) & np.isin(g[E[:, 1]], off); out[k] = np.unique(E[bad])
    return out

def check(f):
    r = Rig(f); C = r.C; res = {'file': os.path.basename(f), 'checks': {}}
    need = ['Head', 'Hips'] + [s + k for s in ('Left', 'Right') for k in ('Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot')]
    miss = [k for k in need if k not in C]
    if miss:
        res['checks']['bones'] = {'pass': False, 'missing': miss}; res['pass'] = False; return res
    feet = (r.pos('LeftFoot') + r.pos('RightFoot')) / 2; h = float(np.linalg.norm(r.pos('Head') - feet)) + 0.10  # head joint to crown ~10 cm
    lat = r.pos('LeftUpLeg') - r.pos('RightUpLeg'); lat /= np.linalg.norm(lat)
    up = r.pos('Head') - feet; up /= np.linalg.norm(up); fwd = np.cross(lat, up)
    res['checks']['height'] = {'value_m': round(h, 3), 'pass': 1.40 <= h <= 2.40}
    V = r.rest; ok = res['checks']['height']['pass']
    trunk = [C[k] for k in ('Hips', 'Spine', 'Spine2') if k in C]
    for s in ('Left', 'Right'):
        el, wr, sh = r.pos(s + 'ForeArm'), r.pos(s + 'Hand'), r.pos(s + 'Arm')
        fa = wr - el; L = np.linalg.norm(fa); d = fa / L
        hv = hand_verts(r, s)
        ax = np.cross(d, fwd) if abs(d @ fwd) < 0.9 else np.cross(d, up)
        P = r.pose(s + 'ForeArm', ax, 90); mv = np.linalg.norm(P - V, axis=1)
        want = 0.5 * np.sqrt(2) * np.median(np.linalg.norm(V[hv] - el, axis=1)) if hv.any() else np.inf
        a = float(np.median(mv[hv])) if hv.any() else 0.0
        # chest/belly verts: nearest bone point is on the trunk and they sit closer to the spine line than to the arm
        cen = r.pos('Hips'); top = r.pos('Head'); seg = top - cen; t = np.clip(((V - cen) @ seg) / (seg @ seg), 0, 0.75)
        dsp = np.linalg.norm(V - (cen + t[:, None] * seg), axis=1); dar = np.minimum(np.linalg.norm(V - sh, axis=1), np.linalg.norm(V - el, axis=1))
        tv = (dsp < 0.18) & (dar > 0.20) & (t > 0.15)
        tor = float(np.percentile(mv[tv], 95)) if tv.any() else 0.0
        hip, kn, an = r.pos(s + 'UpLeg'), r.pos(s + 'Leg'), r.pos(s + 'Foot')
        th = (kn - hip) / np.linalg.norm(kn - hip)
        P2 = r.pose(s + 'UpLeg', np.cross(th, lat) if abs(th @ lat) < 0.9 else fwd, 45); lg = 0.0
        for s2 in ('Left', 'Right'):   # each hand on its own, 75th percentile: a hand partly glued to a thigh fails
            h2 = hand_verts(r, s2)
            if h2.any(): lg = max(lg, float(np.percentile(np.linalg.norm(P2 - V, axis=1)[h2], 75)))
        sn = an - kn; Ls = np.linalg.norm(sn); sd = sn / Ls
        fv = (np.linalg.norm(V - an, axis=1) < 0.5 * Ls) & (((V - an) @ up) < 0.06)
        P3 = r.pose(s + 'Leg', np.cross(sd, lat) if abs(sd @ lat) < 0.9 else fwd, -90)
        fm = float(np.median(np.linalg.norm(P3 - V, axis=1)[fv])) if fv.any() else 0.0
        fwant = 0.5 * np.sqrt(2) * Ls
        c = {'elbow': {'hand_move_m': round(a, 3), 'need_m': round(float(want), 3), 'pass': a >= want, 'hand_verts': int(hv.sum())},
             'hands_vs_thigh': {'hand_move_m': round(lg, 4), 'need_max_m': 0.005, 'pass': lg <= 0.005},
             'knee': {'foot_move_m': round(fm, 3), 'need_m': round(float(fwant), 3), 'pass': fm >= fwant, 'foot_verts': int(fv.sum())},
             'torso_vs_elbow': {'p95_move_m': round(tor, 4), 'need_max_m': 0.02, 'pass': tor <= 0.02, 'torso_verts': int(tv.sum())}}
        for j, lim in (('ForeArm', 0.045), ('Hand', 0.045), ('Leg', 0.06), ('Foot', 0.06)):
            o = r.centred(s + j); c[j.lower() + '_joint_in_limb'] = {'offset_m': round(o, 3), 'need_max_m': lim, 'pass': o <= lim}
        res['checks'][s] = c; ok &= all(v['pass'] for v in c.values())
    sc = h / 1.75; E = edges(r); g = limb_group(r); ga, gb = np.minimum(g[E[:, 0]], g[E[:, 1]]), np.maximum(g[E[:, 0]], g[E[:, 1]])
    br = bridge_mask(r, E, g, h); legs = (ga == 3) & (gb == 4); st, cl, other = {}, {}, {}
    for k, P in stress_poses(r).items():
        x = stretched(r, P, E, sc); st[k] = int((x & br).sum()); cl[k] = int((x & legs).sum()); other[k] = int((x & ~br & ~legs).sum())
    # fail: skin that joins an arm to the other arm or to a leg tears into a bridge. Reported, not failed: skin joining
    # the two legs (skirts, coats: cloth's job) and stretch inside one limb or at the hip/armpit (worth a look on the stills)
    res['checks']['no_skin_bridges'] = {'arm_bridges': st, 'need_max': 0, 'pass': sum(st.values()) == 0,
                                        'leg_to_leg_cloth_info': cl, 'other_stretch_info': other}
    ok &= res['checks']['no_skin_bridges']['pass']
    oc = {k: int(len(v)) for k, v in off_chain_edges(r).items() if len(v)}
    res['checks']['no_off_chain_stretch'] = {'pass': not oc, 'vertices': oc}
    ok &= res['checks']['no_off_chain_stretch']['pass']
    res["pass"] = bool(ok); return json.loads(json.dumps(res, default=lambda o: bool(o) if isinstance(o, np.bool_) else float(o)))

if __name__ == '__main__':
    args = sys.argv[1:]; out = None
    if '--json' in args: i = args.index('--json'); out = args[i + 1]; del args[i:i + 2]
    allres = []; bad = 0
    for f in args:
        try: R = check(f)
        except Exception as e: R = {'file': os.path.basename(f), 'pass': False, 'error': repr(e)[:200]}
        allres.append(R); bad += not R['pass']
        fails = []
        for k, v in R.get('checks', {}).items():
            if 'pass' in v and not v['pass']: fails.append(k)
            elif isinstance(v, dict): fails += [f'{k} {kk}' for kk, vv in v.items() if isinstance(vv, dict) and not vv.get('pass', True)]
        print(('PASS ' if R['pass'] else 'FAIL ') + R['file'] + ('' if R['pass'] else '  <- ' + (', '.join(fails) or R.get('error', ''))))
    if out: json.dump(allres, open(out, 'w'), indent=1)
    sys.exit(1 if bad else 0)
