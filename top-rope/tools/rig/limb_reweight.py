#!/usr/bin/env python3
"""Universal arm fix (rig lane, Dec 18): Maime's fix (maime_reweight.py) made to work on any character file,
whatever way it faces, its size or its bone naming. For each arm:
  1. Label the arm's vertices by geodesic distance over the welded mesh: a vertex is arm if it is closer, along the
     skin, to the upper arm than to the spine or the thighs. Hands that rest on a thigh stay with the arm.
  2. Put the elbow and wrist joints at the centre of the arm's own cross-section (ring of skin at the same
     geodesic distance from the shoulder as the old joint), so the joint sits inside the limb.
  3. Give arm vertices to UpperArm / ForeArm / Hand with smooth blends (elbow +-3.5 cm, wrist +-2.5 cm, scaled to
     the body) and a ramp at the armpit; take forearm and hand weight off every vertex outside the arm.
     Finger bones keep their weights inside the hand.
Joint rotations are kept; inverse bind matrices are rebuilt so the rest pose does not move.
Usage: python3 limb_reweight.py in.glb out.glb [--sides Left,Right]
"""
import sys, os, json, struct, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gate_rig_motion import Rig, load, acc, trs

def ss(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

def main(inp, out, sides=('Left', 'Right')):
    r = Rig(inp); js = r.js; _, b = load(inp); nodes = js['nodes']; C = r.C; J = r.J; names = r.names
    P = r.rest; H = float(np.linalg.norm(r.pos('Head') - (r.pos('LeftFoot') + r.pos('RightFoot')) / 2)) + 0.10
    sc = H / 1.88                                       # Maime's numbers were tuned on a 1.88 m body
    # welded surface graph
    key = np.round(P / (0.0005 * sc)).astype(np.int64); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    U = np.zeros((len(u), 3)); np.add.at(U, inv, P); U /= np.bincount(inv)[:, None]
    I = r.tri; E = inv[np.r_[I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]]; E = E[E[:, 0] != E[:, 1]]
    G = coo_matrix((np.linalg.norm(U[E[:, 0]] - U[E[:, 1]], axis=1), (E[:, 0], E[:, 1])), shape=(len(U), len(U))).tocsr(); G = G.maximum(G.T)
    jidx = {n: i for i, n in enumerate(names)}
    def under(k):   # joint indices in the subtree of canonical joint k
        sub = r.below(J[C[k]]); return {i for i, j in enumerate(J) if j in sub}
    Jn2, Wt2 = r.Jn.copy(), r.Wt.copy(); newpos = {}; report = {'height_m': round(H, 3)}
    up = r.pos('Head') - (r.pos('LeftFoot') + r.pos('RightFoot')) / 2; up /= np.linalg.norm(up)
    for s in sides:
        S, E0, W0 = r.pos(s + 'Arm'), r.pos(s + 'ForeArm'), r.pos(s + 'Hand')
        def near(pt, rad):
            d = np.linalg.norm(U - pt, axis=1); m = d < rad
            return np.where(m)[0] if m.sum() >= 3 else np.argsort(d)[:10]
        armseed = near(S + 0.35 * (E0 - S), 0.05 * sc)
        body = [near(r.pos('Hips') + t * (r.pos('Head') - r.pos('Hips')), 0.06 * sc) for t in (0.15, 0.35, 0.55)]
        for side2 in ('Left', 'Right'):
            h, k = r.pos(side2 + 'UpLeg'), r.pos(side2 + 'Leg')
            body += [near(h + t * (k - h), 0.06 * sc) for t in (0.3, 0.6, 0.9)]
        bodyseed = np.unique(np.concatenate(body)); bodyseed = np.setdiff1d(bodyseed, armseed)
        def segd(X, a, b_):
            d = b_ - a; t = np.clip(((X - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(X - (a + np.outer(t, d)), axis=1)
        X = U[bodyseed]
        dhand = np.min([segd(X, r.pos(x + 'ForeArm'), r.pos(x + 'Hand') + 0.6 * (r.pos(x + 'Hand') - r.pos(x + 'ForeArm'))) for x in ('Left', 'Right')], axis=0)
        dbody = np.min([segd(X, r.pos('Hips'), r.pos('Head'))] + [segd(X, r.pos(x + 'UpLeg'), r.pos(x + 'Leg')) for x in ('Left', 'Right')], axis=0)
        bodyseed = bodyseed[dbody < dhand]   # a hand resting on a thigh is not a thigh seed
        da = dijkstra(G, indices=armseed, min_only=True); db = dijkstra(G, indices=bodyseed, min_only=True)
        armU = da < db
        # parts the arm can't reach over the skin (a hand modelled as its own piece, or welded to the thigh instead
        # of the forearm): each such vertex goes to the arm if it is nearer the forearm/hand line than the spine,
        # the thighs or the other arm
        # a vertex past the wrist that sits at least twice as close to the hand line as to anything else is hand,
        # even if the skin joins it to the thigh (generated low-poly bodies weld the hand to the leg)
        X_ = U; dh_ = np.minimum(segd(X_, E0, W0), segd(X_, W0, W0 + (W0 - E0) * 0.6))
        db_ = np.min([segd(X_, r.pos('Hips'), r.pos('Head'))] + [segd(X_, r.pos(x + 'UpLeg'), r.pos(x + 'Leg')) for x in ('Left', 'Right')], axis=0)
        welded = ~armU & (((U - W0) @ ((W0 - E0) / np.linalg.norm(W0 - E0))) > 0) & (dh_ < 0.5 * db_)
        armU |= welded; report.setdefault('hand_verts_welded_to_body', {})[s] = int(welded.sum())
        lone = np.isinf(da)
        if lone.any():
            X = U[lone]
            dh = np.minimum(segd(X, E0, W0), segd(X, W0, W0 + (W0 - E0) * 0.6))
            dbb = np.min([segd(X, r.pos('Hips'), r.pos('Head'))] + [segd(X, r.pos(x + 'UpLeg'), r.pos(x + 'Leg')) for x in ('Left', 'Right')] +
                         [segd(X, r.pos(x + 'ForeArm'), r.pos(x + 'Hand') + 0.6 * (r.pos(x + 'Hand') - r.pos(x + 'ForeArm'))) for x in ('Left', 'Right') if x != s], axis=0)
            armU[np.where(lone)[0][dh < dbb]] = True
        report.setdefault('loose_verts_to_arm', {})[s] = int((armU & np.isinf(da)).sum())
        arm = armU[inv]
        # geodesic distance from the shoulder, and rings at the old joints' distances
        g0 = dijkstra(G, indices=near(S, 0.04 * sc), min_only=True)
        def ring_at(pt):
            cand = np.where(armU & np.isfinite(g0))[0]; v = cand[np.argmin(np.linalg.norm(U[cand] - pt, axis=1))]; gv = g0[v]
            m = armU & (np.abs(g0 - gv) < 0.012 * sc)
            return U[m].mean(0) if m.sum() >= 6 else pt
        fin = armU & np.isfinite(g0); tipv = np.where(fin)[0][np.argmax(g0[fin])]; gt = g0[tipv]
        dd = (W0 - E0) / np.linalg.norm(W0 - E0); av = np.where(armU)[0]; tip = U[av[np.argmax((U[av] - W0) @ dd)]]   # fingertip end
        def ring_g(gv):
            m = fin & (np.abs(g0 - gv) < 0.012 * sc); return U[m].mean(0)
        # a joint already inside its limb keeps its place along the arm (centred); one outside the limb goes to the
        # standard proportions (upper arm 0.186, forearm 0.146, hand 0.108 of height; Drillis & Contini)
        e_ok, w_ok = r.centred(s + 'ForeArm') <= 0.045, r.centred(s + 'Hand') <= 0.045
        # a joint already inside its limb stays exactly where it is
        el = E0 if e_ok else ring_g(gt * 0.186 / 0.44)
        ge = g0[np.where(fin)[0][np.argmin(np.linalg.norm(U[fin] - el, axis=1))]]
        wr = W0 if w_ok else ring_g(ge + (gt - ge) * 0.146 / 0.254)
        newpos[s + 'ForeArm'], newpos[s + 'Hand'] = el, wr
        pts = [S, el, wr, tip]; seg = [np.linalg.norm(pts[i + 1] - pts[i]) for i in range(3)]; cum = np.r_[0, np.cumsum(seg)]
        best = np.full(len(P), np.inf); tpar = np.zeros(len(P))
        for i in range(3):
            a, bb = pts[i], pts[i + 1]; d = bb - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); dist = np.linalg.norm(P - (a + np.outer(t, d)), axis=1)
            m = dist < best; best[m] = dist[m]; tpar[m] = cum[i] + t[m] * seg[i]
        ramp = ss((tpar - 0.027 * H) / (0.032 * H))
        wF = ss((tpar - (cum[1] - 0.035 * sc)) / (0.07 * sc)); wH = ss((tpar - (cum[2] - 0.025 * sc)) / (0.05 * sc))
        ia, iff, ih = C[s + 'Arm'], C[s + 'ForeArm'], C[s + 'Hand']
        fingers = under(s + 'Hand') - {ih}; chain = under(s + 'ForeArm')
        cand = arm & (tpar > 0.027 * H)
        for v in np.where(cand)[0]:
            old = {}
            for j, w in zip(r.Jn[v], r.Wt[v]):
                if w > 0 and j >= 0: old[int(j)] = old.get(int(j), 0) + float(w)
            fw = sum(w for j, w in old.items() if j in fingers)
            new = {ia: 1 - wF[v], iff: wF[v] * (1 - wH[v]), ih: wF[v] * wH[v]}
            if fw > 0 and wH[v] > 0.5:   # keep finger weights inside the hand
                new[ih] *= (1 - fw)
                for j, w in old.items():
                    if j in fingers: new[j] = new.get(j, 0) + w * wH[v]
            rr = ramp[v]; mix = {}
            for j, w in old.items(): mix[j] = mix.get(j, 0) + w * (1 - rr)
            for j, w in new.items(): mix[j] = mix.get(j, 0) + w * rr
            it = sorted(mix.items(), key=lambda x: -x[1])[:4]; tot = sum(w for _, w in it)
            Jn2[v] = [j for j, _ in it] + [0] * (4 - len(it)); Wt2[v] = [w / tot for _, w in it] + [0] * (4 - len(it))
        stray = 0
        for v in np.where(~arm)[0]:
            ws = [(int(j), float(w)) for j, w in zip(Jn2[v], Wt2[v]) if w > 0]
            if any(j in chain for j, _ in ws):
                keep = [(j, w) for j, w in ws if j not in chain]
                if not keep: continue
                stray += 1; tot = sum(w for _, w in keep)
                Jn2[v] = [j for j, _ in keep] + [0] * (4 - len(keep)); Wt2[v] = [w / tot for _, w in keep] + [0] * (4 - len(keep))
        report[s] = dict(arm_verts=int(arm.sum()), reweighted=int(cand.sum()), stray_cleaned=stray,
                         elbow_moved_cm=round(100 * float(np.linalg.norm(el - E0)), 1), wrist_moved_cm=round(100 * float(np.linalg.norm(wr - W0)), 1),
                         old_joints_in_limb=[bool(e_ok), bool(w_ok)], upper_arm_m=round(seg[0], 3), forearm_m=round(seg[1], 3), hand_m=round(seg[2], 3))
    # ---- move joints (translation only; children keep their world offset from their moved parent)
    par = r.par
    from scipy.spatial.transform import Rotation
    def set_node(n, M):
        n.pop('matrix', None); s_ = np.linalg.norm(M[:3, :3], axis=0); R = M[:3, :3] / s_
        if np.linalg.det(R) < 0: s_[0] *= -1; R[:, 0] *= -1
        n['translation'] = M[:3, 3].tolist(); n['rotation'] = Rotation.from_matrix(R).as_quat().tolist(); n['scale'] = s_.tolist()
    report['bind_baked_into_nodes'] = bool(r.bind_gap > 1e-4)
    if r.bind_gap > 1e-4:   # node rest differs from the bind: make the nodes hold the bind (brief step 2), parents first
        def dep(k): return 0 if k not in par else 1 + dep(par[k])
        for k in sorted(J, key=dep):
            PW = r.W[par[k]] if k in par else np.eye(4); set_node(nodes[k], np.linalg.inv(PW) @ r.W[k])
    Wold = {k: r.W[k].copy() for k in range(len(nodes))}
    target = {}
    def depth(k): return 0 if k not in par else 1 + depth(par[k])
    for k in sorted(range(len(nodes)), key=depth):
        nm = next((c for c, i in C.items() if J[i] == k), None)
        if nm in newpos: target[k] = newpos[nm]
        elif k in par and par[k] in target: target[k] = target[par[k]] + (Wold[k][:3, 3] - Wold[par[k]][:3, 3])
    Wnew = {}
    def wn(k):
        if k not in Wnew: Wnew[k] = (wn(par[k]) if k in par else np.eye(4)) @ trs(nodes[k])
        return Wnew[k]
    for k in sorted(target, key=depth):
        n = nodes[k]
        if 'matrix' in n: set_node(n, np.array(n['matrix']).reshape(4, 4).T)   # split a matrix into TRS so the translation can move
        PW = wn(par[k]) if k in par else np.eye(4)
        n['translation'] = [float(x) for x in (np.linalg.inv(PW) @ np.r_[target[k], 1])[:3]]; Wnew.clear()
    # ---- write weights per primitive and inverse binds that keep the rest pose: IBM_new = inv(W_new) @ W_old @ IBM_old
    bb = bytearray(b)
    def put(ai, arr):
        a = js['accessors'][ai]; bv = js['bufferViews'][a['bufferView']]; rs = arr.itemsize * arr.shape[1]; st = bv.get('byteStride') or rs
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); arr = np.ascontiguousarray(arr)
        for k in range(arr.shape[0]): bb[o + k * st:o + k * st + rs] = arr[k].tobytes()
    off = 0; jlist = J
    for si, skin in enumerate(js['skins']):
        IB = acc(js, b, skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        put(skin['inverseBindMatrices'], np.array([(np.linalg.inv(wn(j)) @ Wold[j] @ IB[k]).T.reshape(-1) for k, j in enumerate(skin['joints'])], dtype=np.float32))
        loc = {gi: li for li, gi in enumerate(skin['joints'])}
        for i, n in enumerate(nodes):
            if n.get('skin') != si or 'mesh' not in n: continue
            for pr in js['meshes'][n['mesh']]['primitives']:
                A = pr['attributes']
                if 'JOINTS_0' not in A: continue
                cnt = js['accessors'][A['POSITION']]['count']; jj = Jn2[off:off + cnt]; ww = Wt2[off:off + cnt]; off += cnt
                jl = np.vectorize(lambda g: loc.get(jlist[g], 0) if g >= 0 else 0)(jj)
                ct = js['accessors'][A['JOINTS_0']]['componentType']; put(A['JOINTS_0'], jl.astype({5123: np.uint16, 5121: np.uint8}[ct]))
                wct = js['accessors'][A['WEIGHTS_0']]['componentType']
                if wct == 5126: put(A['WEIGHTS_0'], ww.astype(np.float32))
                else:
                    mx = {5121: 255, 5123: 65535}[wct]; q = np.round(ww * mx); q[:, 0] += mx - q.sum(1); put(A['WEIGHTS_0'], q.astype({5121: np.uint8, 5123: np.uint16}[wct]))
    J1 = json.dumps(js, separators=(',', ':')).encode(); J1 += b' ' * ((4 - len(J1) % 4) % 4); B1 = bytes(bb); B1 += b'\0' * ((4 - len(B1) % 4) % 4)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(J1) + 8 + len(B1)) + struct.pack('<I4s', len(J1), b'JSON') + J1 + struct.pack('<I4s', len(B1), b'BIN\x00') + B1)
    return report

if __name__ == '__main__':
    a = sys.argv[1:]; sides = ('Left', 'Right')
    if '--sides' in a: i = a.index('--sides'); sides = tuple(a[i + 1].split(',')); del a[i:i + 2]
    print(json.dumps(main(a[0], a[1], sides), indent=1))
