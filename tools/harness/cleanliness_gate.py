#!/usr/bin/env python3
"""CLEANLINESS GATE: bind-pose baseline vs every-frame deformation (2026-12-19).

Owner law (Dec 19 22:42): the Godot proof is clean; keep it clean for every
animation/movement, every model, all games. Nothing may break or deform
except the clean WWE 2K26 way. Broken models are the worst thing, Bannon
especially. This gate makes "clean like source" measurable offline, before
any Godot/source-clip proof is shown: it FKs the actual source clip on the
actual fighter GLB exactly as the game samples it and checks every frame
against the model's own bind pose.

Sampling convention (identical to tools/harness/arm_fk_audit.py, the referee
FK calibration): clip q raw [w,x,y,z] applied as (x,-y,-z,w); clip t is a cm
offset applied as (x,-y,-z)*0.01 + restP; TNORM rest-direction fix uses
REF_T imported from arm_fk_audit (referee offset direction at the model's own
segment length). J_Root x/z offsets are zeroed (in-place locomotion), y kept.
Opponent/Dock/anim_origin/Cam tracks are not applied to the fighter body.

Baseline = the GLB bind pose (TNORM-adjusted) + that referee/source FK
calibration. Thresholds are calibrated on the clean source locomotion clips
below (observed values in comments) with headroom, so a PASS means "deforms
no worse than clean 2K26 source", not "looks fine to an agent".

Per-frame checks (60 Hz source frames):
  stretch       major segment lengths vs bind (source: exactly 1.000; only
                hips/root carry t offsets, hierarchy is rigid)
  joint scale   world-matrix column norms vs bind + determinant sign
                (catches non-uniform scale / mirror crush from any writer)
  crush         hips->head distance vs bind (source min 0.949, walk hunch)
  discontinuity joint world-rotation delta deg/frame (source max 28.2,
                walk wrist swing) and joint position jump m/frame (max 0.186)
  handcuff      strict cuff (both wrists behind chest plane, centre/crossed,
                below chest; source 0 frames with TNORM) sustained, and
                both-wrists-behind-pelvis sustained (source max run 6, walk
                arm swing). Single-wrist/elbow-behind/cross runs are reported
                only: one arm swinging behind the pelvis is clean locomotion.
  joint limits  elbow interior angle (source 50..154 locomotion), knee
                (59..172); hyperextension / fold-through fails
  spine twist   shoulder-line vs hip-line yaw (source max 34 deg jog/run)
  below floor   toe Y vs the model's own bind toe Y (source min -0.036 m
                under bind during gait). Absolute bind toe Y is reported and
                WARNed if the bind pose itself sits below floor.
  twist proxy   local swing-twist decomposition: twist component of each
                joint's local rotation (vs bind local) about its segment
                axis. Elbow/knee are pure hinges in source (twist 0.0 deg);
                shoulder/leg roll is legitimately large (max 119 deg walk).
  volume proxy  HONEST METHOD: not true volume. Area-weighted triangle-area
                ratio vs bind on 2000 deterministically sampled (seed 7)
                skinned triangles, CPU-skinned per frame (world @ IBM).
                Area-weighting stops sliver triangles dominating. Source:
                area-weighted fraction ratio<0.25 <= 0.024, ratio>3 <= 0.024,
                median ratio 1.000. A crush/twist that collapses or blows
                out real surface area moves these fractions.

Fighting clips where the source itself folds the body (falls, grapples,
getups) legitimately break crush/handcuff/spine-twist: pass --allow-fold to
exempt ONLY those three; stretch/scale/discontinuity/limits/floor/twist/
volume still gate every frame.

Usage:
  python3 tools/harness/cleanliness_gate.py [--clips idle,walk,jog,run,strafe]
          [--json out.json] [--allow-fold] [fighter.glb ...]
  python3 tools/harness/cleanliness_gate.py --self-test
  Extra clips: --clips name=HASH or name=HASH:lo-hi (window, end exclusive).
Defaults: bannon + viper 2k26rig GLBs, the five locomotion clips below.
Exit 0 PASS, 1 FAIL, 2 usage/IO error. --self-test plants crush/twist/
stretch defects on the clean idle FK and must FAIL each plant while the
unmodified control PASSes; it exits 0 only if the gate catches all three.
"""
import argparse, gzip, json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arm_weight_audit import load_glb, accessor, node_mat  # noqa: E402
from arm_fk_audit import REF_T, fnv  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CLIP_DIR = os.path.join(ROOT, 'assets/moves/2k26/clips-animit')
DEFAULT_GLBS = [os.path.join(ROOT, 'assets/characters/bannon/bannon_2k26rig.glb'),
                os.path.join(ROOT, 'assets/characters/viper/viper_2k26rig.glb')]
# label -> (hash, window or None); windows are the in-game locomotion loops
CLIPS = {'idle':   ('FE499E6930958024', None),
         'walk':   ('9DCFBEA9605B0438', (97, 157)),
         'jog':    ('5650ECD59002AE53', None),
         'run':    ('5650EBD59002ACA0', None),
         'strafe': ('AB0BA9D782E66425', (116, 148))}

SEGMENTS = [('J_Hips', 'J_Spine1'), ('J_Spine1', 'J_Spine2'), ('J_Spine2', 'J_Chest'),
            ('J_Chest', 'J_Neck'), ('J_Neck', 'J_Head'),
            ('J_Clavicle_L', 'J_Shoulder_L'), ('J_Shoulder_L', 'J_Elbow_L'),
            ('J_Elbow_L', 'J_Wrist_L'), ('J_Clavicle_R', 'J_Shoulder_R'),
            ('J_Shoulder_R', 'J_Elbow_R'), ('J_Elbow_R', 'J_Wrist_R'),
            ('J_Hips', 'J_Leg_L'), ('J_Leg_L', 'J_Knee_L'), ('J_Knee_L', 'J_Foot_L'),
            ('J_Foot_L', 'J_Toe_L'), ('J_Hips', 'J_Leg_R'), ('J_Leg_R', 'J_Knee_R'),
            ('J_Knee_R', 'J_Foot_R'), ('J_Foot_R', 'J_Toe_R')]
MAJORS = ['J_Hips', 'J_Spine1', 'J_Chest', 'J_Neck', 'J_Head',
          'J_Shoulder_L', 'J_Elbow_L', 'J_Wrist_L', 'J_Shoulder_R', 'J_Elbow_R',
          'J_Wrist_R', 'J_Leg_L', 'J_Knee_L', 'J_Foot_L', 'J_Leg_R', 'J_Knee_R',
          'J_Foot_R']
# (joint, child, twist limit deg) -- hinge joints are twist-0 in source
TWIST_JOINTS = [('J_Shoulder_L', 'J_Elbow_L', 150), ('J_Elbow_L', 'J_Wrist_L', 30),
                ('J_Shoulder_R', 'J_Elbow_R', 150), ('J_Elbow_R', 'J_Wrist_R', 30),
                ('J_Leg_L', 'J_Knee_L', 150), ('J_Knee_L', 'J_Foot_L', 30),
                ('J_Leg_R', 'J_Knee_R', 150), ('J_Knee_R', 'J_Foot_R', 30)]
REQUIRED = sorted({n for s in SEGMENTS for n in s} | {'J_Hips', 'J_Chest'})

# thresholds: (observed clean-source extreme -> gate limit, headroom noted)
T = dict(stretch_lo=0.97, stretch_hi=1.03,      # obs 1.000
         scale_lo=0.97, scale_hi=1.03,          # obs 1.000
         crush_min=0.82,                        # obs min 0.949
         disc_deg=45.0,                         # obs max 28.2
         jump_m=0.35,                           # obs max 0.186
         cuff_run=6,                            # obs 0 frames
         pair_run=12,                           # obs max run 6
         elbow=(25.0, 178.0),                   # obs 50..154
         knee=(20.0, 178.0),                    # obs 59..172
         spine_twist=55.0,                      # obs max 34
         toe_below_bind=0.075,                  # obs max 0.036
         area_frac=0.06,                        # obs max 0.024
         area_median=(0.90, 1.10))              # obs 1.000


def qmats(q):
    """(...,4) xyzw quaternions -> (...,3,3) rotation matrices."""
    x, y, z, w = (q[..., i] for i in range(4))
    R = np.empty(q.shape[:-1] + (3, 3))
    R[..., 0, 0] = 1 - 2 * (y * y + z * z); R[..., 0, 1] = 2 * (x * y - z * w)
    R[..., 0, 2] = 2 * (x * z + y * w);     R[..., 1, 0] = 2 * (x * y + z * w)
    R[..., 1, 1] = 1 - 2 * (x * x + z * z); R[..., 1, 2] = 2 * (y * z - x * w)
    R[..., 2, 0] = 2 * (x * z - y * w);     R[..., 2, 1] = 2 * (y * z + x * w)
    R[..., 2, 2] = 1 - 2 * (x * x + y * y)
    return R


def maxrun(flags):
    best = cur = 0
    for f in flags:
        cur = cur + 1 if f else 0
        best = max(best, cur)
    return best


class Rig:
    def __init__(self, path):
        self.path = path
        g, buf = load_glb(path)
        self.g, self.buf, self.nodes = g, buf, g['nodes']
        self.parent = {}
        for i, n in enumerate(self.nodes):
            for c in n.get('children', []):
                self.parent[c] = i
        self.name2i = {n['name']: i for i, n in enumerate(self.nodes) if n.get('name')}
        self.hash2name = {fnv(n): n for n in self.name2i}
        order, seen = [], set()

        def visit(i):
            if i in seen:
                return
            if i in self.parent:
                visit(self.parent[i])
            seen.add(i)
            order.append(i)
        for i in range(len(self.nodes)):
            visit(i)
        self.order = order
        # rest local matrices with TNORM rest-direction fix (REF_T)
        self.rest = np.array([node_mat(n) for n in self.nodes], float)
        self.restP = np.array([n.get('translation', [0, 0, 0]) for n in self.nodes], float)
        for nm, ref in REF_T.items():
            if nm in self.name2i:
                i = self.name2i[nm]
                L = np.linalg.norm(self.restP[i])
                if L > 1e-6:
                    d = np.array(ref, float)
                    self.restP[i] = d / np.linalg.norm(d) * L
                    self.rest[i, :3, 3] = self.restP[i]
        # TNORM-adjusted bind world matrices = the baseline
        self.bind = np.zeros((len(self.nodes), 4, 4))
        for i in self.order:
            self.bind[i] = self.bind[self.parent[i]] @ self.rest[i] if i in self.parent else self.rest[i]
        self._skin_sample()

    def bind_pos(self, nm):
        return self.bind[self.name2i[nm], :3, 3]

    def _skin_sample(self):
        """Deterministic triangle sample for the volume (area-ratio) proxy."""
        self.skin_err = None
        try:
            skin = self.g['skins'][0]
            self.joints = np.array(skin['joints'], int)
            if 'inverseBindMatrices' not in skin:
                self.skin_err = 'skin has no inverseBindMatrices'
                return
            self.ibm = accessor(self.g, self.buf, skin['inverseBindMatrices']) \
                .reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
            pos_all, j_all, w_all, tri_all, off = [], [], [], [], 0
            for mesh in self.g.get('meshes', []):
                for prim in mesh['primitives']:
                    at = prim['attributes']
                    if 'JOINTS_0' not in at or 'indices' not in prim:
                        continue
                    pos = accessor(self.g, self.buf, at['POSITION']).astype(float)
                    J = accessor(self.g, self.buf, at['JOINTS_0']).astype(int)
                    Wt = accessor(self.g, self.buf, at['WEIGHTS_0']).astype(float)
                    if 'JOINTS_1' in at:
                        J = np.hstack([J, accessor(self.g, self.buf, at['JOINTS_1']).astype(int)])
                        Wt = np.hstack([Wt, accessor(self.g, self.buf, at['WEIGHTS_1']).astype(float)])
                    idx = accessor(self.g, self.buf, prim['indices']).reshape(-1, 3).astype(int)
                    pos_all.append(pos); j_all.append(J); w_all.append(Wt)
                    tri_all.append(idx + off); off += len(pos)
            if not tri_all:
                self.skin_err = 'no skinned indexed primitives'
                return
            pos = np.vstack(pos_all); J = np.vstack(j_all); Wt = np.vstack(w_all)
            tris = np.vstack(tri_all)
            self.weight_sum_err = float(np.abs(Wt.sum(1) - 1).max())
            self.pos_nan = bool(np.isnan(pos).any())
            ba = 0.5 * np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]],
                                               pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1)
            rng = np.random.default_rng(7)
            sel = np.sort(rng.choice(len(tris), size=min(2000, len(tris)), replace=False))
            tris, ba = tris[sel], ba[sel]
            keep = ba > 1e-9
            tris, self.bind_area = tris[keep], ba[keep]
            verts = np.unique(tris)
            remap = np.full(len(pos), -1)
            remap[verts] = np.arange(len(verts))
            self.sample_tris = remap[tris]
            self.sample_pos, self.sample_J, self.sample_W = pos[verts], J[verts], Wt[verts]
        except Exception as e:  # surfaced as a bind failure, never silently skipped
            self.skin_err = f'skin sample failed: {e}'

    def fk(self, cliphash, window):
        """World matrices (F,N,4,4) for the window, game sampling convention."""
        p = os.path.join(CLIP_DIR, cliphash + '.json.jgz')
        with open(p, 'rb') as fh:
            d = json.loads(gzip.decompress(fh.read()))
        lo, hi = window if window else (0, d['frames'])
        hi = min(hi, d['frames'])
        F = hi - lo
        local = np.broadcast_to(self.rest, (F, len(self.nodes), 4, 4)).copy()
        tracked, skipped = [], []
        for b in d['bones']:
            nm = self.hash2name.get(b['hash'])
            if not nm:
                skipped.append(b['hash'])
                continue
            if nm.startswith(('J_Opponent', 'J_Dock', 'J_anim_origin', 'J_Cam')):
                skipped.append(nm)
                continue
            i = self.name2i[nm]
            tracked.append(nm)
            q = np.array(b['q'][lo:hi], float)          # raw [w,x,y,z]
            qc = np.stack([q[:, 1], -q[:, 2], -q[:, 3], q[:, 0]], 1)
            qc /= np.linalg.norm(qc, axis=1, keepdims=True)
            t = np.array(b['t'][lo:hi], float)          # cm offsets
            off = np.stack([t[:, 0], -t[:, 1], -t[:, 2]], 1) * 0.01
            if nm == 'J_Root':
                off[:, 0] = 0
                off[:, 2] = 0
            local[:, i] = np.eye(4)
            local[:, i, :3, :3] = qmats(qc)
            local[:, i, :3, 3] = self.restP[i] + off
        world = np.zeros_like(local)
        for i in self.order:
            world[:, i] = world[:, self.parent[i]] @ local[:, i] if i in self.parent else local[:, i]
        return world, tracked, skipped, (lo, hi)

    def subtree(self, nm):
        root = self.name2i[nm]
        out, stack = [], [root]
        while stack:
            i = stack.pop()
            out.append(i)
            stack.extend(self.nodes[i].get('children', []))
        return out


def evaluate(rig, W, allow_fold=False):
    """All per-frame checks on world matrices W (F,N,4,4). Returns (metrics, failures)."""
    F = len(W)
    P = lambda nm: W[:, rig.name2i[nm], :3, 3]  # noqa: E731
    m, fails = {}, []

    def fail(check, detail):
        fails.append(f'{check}: {detail}')

    # --- segment stretch vs bind
    bind_len = {s: float(np.linalg.norm(rig.bind_pos(s[1]) - rig.bind_pos(s[0])))
                for s in SEGMENTS}
    ratios = np.stack([np.linalg.norm(P(b) - P(a), axis=1) / bind_len[(a, b)]
                       for a, b in SEGMENTS], 1)
    wi = int(np.argmax(np.abs(ratios - 1)))
    wf, ws = divmod(wi, ratios.shape[1])
    m['stretch_min'], m['stretch_max'] = float(ratios.min()), float(ratios.max())
    m['stretch_worst'] = f'{SEGMENTS[ws][0]}->{SEGMENTS[ws][1]} f{wf} ratio {ratios[wf, ws]:.3f}'
    if ratios.min() < T['stretch_lo'] or ratios.max() > T['stretch_hi']:
        fail('stretch', f"segment ratio range [{ratios.min():.3f},{ratios.max():.3f}] "
                        f"outside [{T['stretch_lo']},{T['stretch_hi']}]; worst {m['stretch_worst']}")

    # --- joint world scale / mirror (skin joints)
    cols = np.linalg.norm(W[:, rig.joints, :3, :3], axis=2)          # F x J x 3
    bind_cols = np.linalg.norm(rig.bind[rig.joints, :3, :3], axis=1)  # J x 3
    sratio = cols / np.maximum(bind_cols, 1e-9)
    det = np.linalg.det(W[:, rig.joints, :3, :3])
    m['scale_ratio_min'], m['scale_ratio_max'] = float(sratio.min()), float(sratio.max())
    m['det_min'] = float(det.min())
    if sratio.min() < T['scale_lo'] or sratio.max() > T['scale_hi']:
        fail('joint-scale', f"world scale ratio range [{sratio.min():.3f},{sratio.max():.3f}] "
                            f"outside [{T['scale_lo']},{T['scale_hi']}] (non-uniform crush/stretch)")
    if det.min() <= 0:
        fail('mirror', f'joint world determinant min {det.min():.3f} <= 0 (mirrored joint)')

    # --- crush: hips->head vs bind
    crush = (np.linalg.norm(P('J_Head') - P('J_Hips'), axis=1)
             / np.linalg.norm(rig.bind_pos('J_Head') - rig.bind_pos('J_Hips')))
    m['crush_min'] = float(crush.min())
    m['crush_min_frame'] = int(np.argmin(crush))
    if not allow_fold and crush.min() < T['crush_min']:
        fail('crush', f"hips->head ratio min {crush.min():.3f} at f{np.argmin(crush)} "
                      f"< {T['crush_min']} (body folded/crushed vs bind)")

    # --- discontinuity: rotation delta + position jump, major joints
    disc_max, disc_who, jump_max, jump_who = 0.0, '', 0.0, ''
    for nm in MAJORS:
        R = W[:, rig.name2i[nm], :3, :3]
        if F > 1:
            dR = np.einsum('fij,fkj->fik', R[1:], R[:-1])
            ang = np.degrees(np.arccos(np.clip(
                (np.trace(dR, axis1=1, axis2=2) - 1) / 2, -1, 1)))
            if len(ang) and ang.max() > disc_max:
                disc_max, disc_who = float(ang.max()), f'{nm} f{int(np.argmax(ang)) + 1}'
            jmp = np.linalg.norm(np.diff(P(nm), axis=0), axis=1)
            if len(jmp) and jmp.max() > jump_max:
                jump_max, jump_who = float(jmp.max()), f'{nm} f{int(np.argmax(jmp)) + 1}'
    m['disc_deg_max'], m['disc_worst'] = disc_max, disc_who
    m['jump_m_max'], m['jump_worst'] = jump_max, jump_who
    if disc_max > T['disc_deg']:
        fail('discontinuity', f"joint rotation jump {disc_max:.1f} deg/frame at {disc_who} "
                              f"> {T['disc_deg']} (pop/teleport, not source motion)")
    if jump_max > T['jump_m']:
        fail('discontinuity', f"joint position jump {jump_max:.3f} m/frame at {jump_who} "
                              f"> {T['jump_m']}")

    # --- handcuff / behind-pelvis (port of arm_fk_audit.metrics, vectorized)
    ch, sl, sr = P('J_Chest'), P('J_Shoulder_L'), P('J_Shoulder_R')
    lat = sl - sr
    lat[:, 1] = 0
    lat /= np.linalg.norm(lat, axis=1, keepdims=True)
    fwd = np.stack([lat[:, 2], np.zeros(F), -lat[:, 0]], 1)
    toe_dir = (P('J_Toe_L') + P('J_Toe_R') - P('J_Foot_L') - P('J_Foot_R')) / 2
    flip = np.einsum('fi,fi->f', fwd, toe_dir) < 0
    fwd[flip] *= -1
    hips = P('J_Hips')
    fc = lambda q: np.einsum('fi,fi->f', q - ch, fwd)   # noqa: E731
    lc = lambda q: np.einsum('fi,fi->f', q - ch, lat)   # noqa: E731
    fp = lambda q: np.einsum('fi,fi->f', q - hips, fwd)  # noqa: E731
    wl, wr = P('J_Wrist_L'), P('J_Wrist_R')
    dist = np.linalg.norm(wl - wr, axis=1)
    cuff = ((fc(wl) < -0.02) & (fc(wr) < -0.02)
            & (wl[:, 1] < ch[:, 1] - 0.15) & (wr[:, 1] < ch[:, 1] - 0.15)
            & (((lc(wl) < 0.02) & (lc(wr) > -0.02))
               | ((dist < 0.25) & (np.abs(lc(wl)) < 0.15) & (np.abs(lc(wr)) < 0.15))))
    pair = (fp(wl) < -0.04) & (fp(wr) < -0.04)
    single = (fp(wl) < -0.08) | (fp(wr) < -0.08)
    elbow_b = (fp(P('J_Elbow_L')) < -0.14) | (fp(P('J_Elbow_R')) < -0.14)
    cross = (lc(wl) < -0.05) | (lc(wr) > 0.05)
    m['handcuff_frames'] = int(cuff.sum())
    m['handcuff_run'] = maxrun(cuff)
    m['behind_pelvis_pair_run'] = maxrun(pair)
    m['behind_pelvis_single_run'] = maxrun(single)
    m['elbow_behind_run'] = maxrun(elbow_b)
    m['wrist_cross_run'] = maxrun(cross)
    if not allow_fold:
        if m['handcuff_run'] >= T['cuff_run']:
            fail('handcuff', f"both wrists cuffed behind chest centre for "
                             f"{m['handcuff_run']} consecutive frames (>= {T['cuff_run']})")
        if m['behind_pelvis_pair_run'] >= T['pair_run']:
            fail('behind-pelvis', f"both wrists behind pelvis plane for "
                                  f"{m['behind_pelvis_pair_run']} consecutive frames "
                                  f"(>= {T['pair_run']}; clean arm swing max run 6)")

    # --- elbow / knee interior-angle limits
    def ang3(a, b, c):
        v1, v2 = P(a) - P(b), P(c) - P(b)
        return np.degrees(np.arccos(np.clip(
            np.einsum('fi,fi->f', v1, v2)
            / np.linalg.norm(v1, axis=1) / np.linalg.norm(v2, axis=1), -1, 1)))
    for name, angs, lim in (
            ('elbow', np.stack([ang3('J_Shoulder_L', 'J_Elbow_L', 'J_Wrist_L'),
                                ang3('J_Shoulder_R', 'J_Elbow_R', 'J_Wrist_R')], 1), T['elbow']),
            ('knee', np.stack([ang3('J_Leg_L', 'J_Knee_L', 'J_Foot_L'),
                               ang3('J_Leg_R', 'J_Knee_R', 'J_Foot_R')], 1), T['knee'])):
        m[f'{name}_deg_min'], m[f'{name}_deg_max'] = float(angs.min()), float(angs.max())
        if angs.min() < lim[0] or angs.max() > lim[1]:
            fail(f'{name}-limit', f'interior angle range [{angs.min():.0f},{angs.max():.0f}] deg '
                                  f'outside [{lim[0]:.0f},{lim[1]:.0f}] (fold-through/hyperextension)')

    # --- spine twist: shoulder line vs hip line yaw
    sh = np.stack([sl[:, 0] - sr[:, 0], sl[:, 2] - sr[:, 2]], 1)
    hp = np.stack([P('J_Leg_L')[:, 0] - P('J_Leg_R')[:, 0],
                   P('J_Leg_L')[:, 2] - P('J_Leg_R')[:, 2]], 1)
    spine = np.degrees(np.arccos(np.clip(
        np.einsum('fi,fi->f', sh, hp)
        / np.linalg.norm(sh, axis=1) / np.linalg.norm(hp, axis=1), -1, 1)))
    m['spine_twist_deg_max'] = float(spine.max())
    if not allow_fold and spine.max() > T['spine_twist']:
        fail('spine-twist', f'shoulder-vs-hip yaw max {spine.max():.0f} deg > {T["spine_twist"]:.0f}')

    # --- below-floor toes vs bind toe height
    bind_toe_y = float(min(rig.bind_pos('J_Toe_L')[1], rig.bind_pos('J_Toe_R')[1]))
    toe_y = np.minimum(P('J_Toe_L')[:, 1], P('J_Toe_R')[:, 1])
    m['bind_toe_y'] = bind_toe_y
    m['toe_y_min'] = float(toe_y.min())
    m['toe_below_bind_max'] = float(bind_toe_y - toe_y.min())
    if bind_toe_y - toe_y.min() > T['toe_below_bind']:
        fail('below-floor', f"toe sinks {bind_toe_y - toe_y.min():.3f} m below bind toe height "
                            f"(abs min y {toe_y.min():+.3f}) > {T['toe_below_bind']} m")

    # --- twist proxy: local swing-twist about segment axis vs bind local
    m['twist_deg_max'] = {}
    for joint, child, lim in TWIST_JOINTS:
        i, pi = rig.name2i[joint], rig.parent[rig.name2i[joint]]
        Rl = np.einsum('fji,fjk->fik', W[:, pi, :3, :3], W[:, i, :3, :3])
        Rl0 = rig.bind[pi, :3, :3].T @ rig.bind[i, :3, :3]
        dR = np.einsum('ji,fjk->fik', Rl0, Rl)
        a = rig.bind_pos(child) - rig.bind_pos(joint)
        a_local = rig.bind[i, :3, :3].T @ (a / np.linalg.norm(a))
        tr = np.trace(dR, axis1=1, axis2=2)
        v = np.stack([dR[:, 2, 1] - dR[:, 1, 2], dR[:, 0, 2] - dR[:, 2, 0],
                      dR[:, 1, 0] - dR[:, 0, 1]], 1)          # 2 sin(theta) axis
        w = np.sqrt(np.maximum(0, 1 + tr)) / 2                # |cos(theta/2)|
        s = v / (4 * np.maximum(w, 1e-6))[:, None]            # sin(theta/2) axis
        twist = np.abs(2 * np.degrees(np.arctan2(s @ a_local, w)))
        m['twist_deg_max'][joint] = float(twist.max())
        if twist.max() > lim:
            fail('twist', f'{joint} local twist about segment axis max {twist.max():.0f} deg '
                          f'at f{int(np.argmax(twist))} > {lim} deg '
                          f'({"pure hinge in source" if lim == 30 else "source max 119"})')

    # --- volume proxy: area-weighted sampled triangle-area ratio vs bind
    if rig.skin_err:
        fail('volume-proxy', rig.skin_err)
    else:
        med, flo, fhi = [], [], []
        tr = rig.sample_tris
        for s0 in range(0, F, 8):
            JM = W[s0:s0 + 8][:, rig.joints] @ rig.ibm
            M = np.einsum('vk,fvkij->fvij', rig.sample_W, JM[:, rig.sample_J])
            sp = np.einsum('fvij,vj->fvi', M[:, :, :3, :3], rig.sample_pos) + M[:, :, :3, 3]
            ar = 0.5 * np.linalg.norm(np.cross(sp[:, tr[:, 1]] - sp[:, tr[:, 0]],
                                               sp[:, tr[:, 2]] - sp[:, tr[:, 0]]), axis=2)
            ratio = ar / rig.bind_area
            med.append(np.median(ratio, axis=1))
            flo.append((rig.bind_area * (ratio < 0.25)).sum(1) / rig.bind_area.sum())
            fhi.append((rig.bind_area * (ratio > 3.0)).sum(1) / rig.bind_area.sum())
        med, flo, fhi = np.concatenate(med), np.concatenate(flo), np.concatenate(fhi)
        m['area_ratio_median_range'] = [float(med.min()), float(med.max())]
        m['area_frac_crushed_max'] = float(flo.max())   # area-weighted ratio<0.25
        m['area_frac_blown_max'] = float(fhi.max())     # area-weighted ratio>3
        m['area_sample_tris'] = int(len(tr))
        if flo.max() > T['area_frac']:
            fail('volume-proxy', f'area-weighted fraction of sampled surface crushed to '
                                 f'<0.25x bind area peaks {flo.max():.3f} at f{int(np.argmax(flo))} '
                                 f'> {T["area_frac"]} (source max 0.024)')
        if fhi.max() > T['area_frac']:
            fail('volume-proxy', f'area-weighted fraction of sampled surface blown to '
                                 f'>3x bind area peaks {fhi.max():.3f} at f{int(np.argmax(fhi))} '
                                 f'> {T["area_frac"]} (source max 0.024)')
        if med.min() < T['area_median'][0] or med.max() > T['area_median'][1]:
            fail('volume-proxy', f'median sampled triangle-area ratio range '
                                 f'[{med.min():.3f},{med.max():.3f}] outside {T["area_median"]}')
    return m, fails


def bind_report(rig):
    """Bind-pose baseline facts + bind-level failures/warnings."""
    fails, warns = [], []
    missing = [n for n in REQUIRED if n not in rig.name2i]
    if missing:
        fails.append(f'bind: missing required 2K joints {missing} (not on the 2K skeleton)')
    scaled = [(n.get('name'), n['scale']) for n in rig.nodes
              if 'scale' in n and np.max(np.abs(np.array(n['scale']) - 1)) > 0.03]
    if scaled:
        fails.append(f'bind: non-unit node scales {scaled[:5]}')
    if rig.skin_err:
        fails.append(f'bind: {rig.skin_err}')
    else:
        if rig.weight_sum_err > 1e-3:
            fails.append(f'bind: skin weight sum err {rig.weight_sum_err:.4f} > 1e-3')
        if rig.pos_nan:
            fails.append('bind: NaN vertex positions')
    info = {'nodes': len(rig.nodes),
            'skin_joints': int(len(rig.joints)) if not rig.skin_err else 0}
    if not missing:
        info['bind_hips_y'] = float(rig.bind_pos('J_Hips')[1])
        info['bind_head_y'] = float(rig.bind_pos('J_Head')[1])
        info['bind_toe_y'] = float(min(rig.bind_pos('J_Toe_L')[1],
                                       rig.bind_pos('J_Toe_R')[1]))
        if info['bind_toe_y'] < -0.03:
            warns.append(f"bind toe y {info['bind_toe_y']:+.3f} m: bind pose itself sits "
                         f"below floor (frame gate is vs bind; fix root/hips height or "
                         f"floor offset in game)")
    return info, fails, warns


def parse_clips(spec):
    out = []
    for item in spec.split(','):
        item = item.strip()
        if not item:
            continue
        if '=' in item:
            label, rest = item.split('=', 1)
            if ':' in rest:
                h, win = rest.split(':', 1)
                lo, hi = win.split('-')
                out.append((label, h, (int(lo), int(hi))))
            else:
                out.append((label, rest, None))
        elif item in CLIPS:
            out.append((item, CLIPS[item][0], CLIPS[item][1]))
        else:
            raise ValueError(f'unknown clip {item!r} (known: {sorted(CLIPS)}; '
                             f'or use name=HASH[:lo-hi])')
    return out


def run(glbs, clips, allow_fold=False):
    report = {'pass': True, 'allow_fold': allow_fold, 'models': []}
    for path in glbs:
        rig = Rig(path)
        info, bfails, bwarns = bind_report(rig)
        model = {'path': os.path.relpath(path, ROOT), 'bind': info,
                 'bind_failures': bfails, 'bind_warnings': bwarns, 'clips': []}
        print(f"\n== {model['path']}  nodes={info['nodes']} skin_joints={info['skin_joints']} "
              f"bind hipsY={info.get('bind_hips_y', float('nan')):.3f} "
              f"headY={info.get('bind_head_y', float('nan')):.3f} "
              f"toeY={info.get('bind_toe_y', float('nan')):+.3f}")
        for w_ in bwarns:
            print(f'   WARN {w_}')
        for f_ in bfails:
            print(f'   FAIL {f_}')
            report['pass'] = False
        for label, h, win in clips:
            W, tracked, skipped, (lo, hi) = rig.fk(h, win)
            m, fails = evaluate(rig, W, allow_fold)
            ok = not fails
            report['pass'] = report['pass'] and ok
            model['clips'].append({'label': label, 'hash': h, 'window': [lo, hi],
                                   'frames': hi - lo, 'tracked_tracks': len(tracked),
                                   'skipped_tracks': skipped, 'metrics': m,
                                   'failures': fails, 'pass': ok})
            tw = m['twist_deg_max']
            print(f" {'PASS' if ok else 'FAIL'} {label:6s} {h} f{lo}-{hi} ({hi - lo}f) "
                  f"stretch[{m['stretch_min']:.3f},{m['stretch_max']:.3f}] "
                  f"crushMin={m['crush_min']:.3f} disc={m['disc_deg_max']:.1f}d "
                  f"jump={m['jump_m_max']:.3f}m cuff={m['handcuff_frames']}f/run{m['handcuff_run']} "
                  f"pairRun={m['behind_pelvis_pair_run']} singleRun={m['behind_pelvis_single_run']} "
                  f"elbow[{m['elbow_deg_min']:.0f},{m['elbow_deg_max']:.0f}] "
                  f"knee[{m['knee_deg_min']:.0f},{m['knee_deg_max']:.0f}] "
                  f"spineTw={m['spine_twist_deg_max']:.0f}d "
                  f"toeBelowBind={m['toe_below_bind_max']:.3f}m toeYmin={m['toe_y_min']:+.3f} "
                  f"twistElbowMax={max(tw['J_Elbow_L'], tw['J_Elbow_R']):.0f}d "
                  f"twistKneeMax={max(tw['J_Knee_L'], tw['J_Knee_R']):.0f}d "
                  f"areaCrushFrac={m.get('area_frac_crushed_max', float('nan')):.3f} "
                  f"areaBlownFrac={m.get('area_frac_blown_max', float('nan')):.3f}")
            for f_ in fails:
                print(f'   FAIL {f_}')
        report['models'].append(model)
    print(f"\nCLEANLINESS GATE: {'PASS' if report['pass'] else 'FAIL'}")
    return report


def self_test():
    """Adversarial: clean idle control must PASS; planted crush/twist/stretch must FAIL."""
    rig = Rig(DEFAULT_GLBS[0])
    W, _, _, _ = rig.fk(CLIPS['idle'][0], (0, 90))
    cases = [('clean-control', W, True)]

    crush = W.copy()  # world Y scale 0.55 about floor: S @ M
    crush[:, :, 1, :] *= 0.55
    cases.append(('planted-crush Yx0.55', crush, False))

    twist = W.copy()  # rotate elbow_L subtree 160 deg about forearm axis
    ei, wi = rig.name2i['J_Elbow_L'], rig.name2i['J_Wrist_L']
    for f in range(len(W)):
        axis = W[f, wi, :3, 3] - W[f, ei, :3, 3]
        axis = axis / np.linalg.norm(axis)
        th = np.radians(160.0)
        K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]],
                      [-axis[1], axis[0], 0]])
        R = np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * (K @ K)
        A = np.eye(4)
        A[:3, :3] = R
        A[:3, 3] = W[f, ei, :3, 3] - R @ W[f, ei, :3, 3]
        for i in rig.subtree('J_Elbow_L'):
            twist[f, i] = A @ W[f, i]
    cases.append(('planted-twist elbow_L 160deg', twist, False))

    stretch = W.copy()  # wrist_L subtree pushed 0.6x forearm length outward
    for f in range(len(W)):
        d = W[f, wi, :3, 3] - W[f, ei, :3, 3]
        for i in rig.subtree('J_Wrist_L'):
            stretch[f, i, :3, 3] = W[f, i, :3, 3] + 0.6 * d
    cases.append(('planted-stretch forearm x1.6', stretch, False))

    ok_all = True
    for name, Wc, expect_pass in cases:
        m, fails = evaluate(rig, Wc)
        got_pass = not fails
        ok = got_pass == expect_pass
        ok_all = ok_all and ok
        print(f"{'OK ' if ok else 'BAD'} self-test {name}: gate "
              f"{'PASS' if got_pass else 'FAIL'} (expected {'PASS' if expect_pass else 'FAIL'})")
        for f_ in fails[:4]:
            print(f'     caught: {f_}')
    print(f"SELF-TEST: {'PASS (gate catches crush/twist/stretch, clean passes)' if ok_all else 'FAIL'}")
    return 0 if ok_all else 1


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('glbs', nargs='*', help='fighter GLB(s); default bannon+viper 2k26rig')
    ap.add_argument('--clips', default='idle,walk,jog,run,strafe',
                    help='comma list; known names or name=HASH[:lo-hi]')
    ap.add_argument('--json', dest='json_out', help='write full report JSON here')
    ap.add_argument('--allow-fold', action='store_true',
                    help='exempt crush/handcuff/spine-twist (source folds: falls/grapples)')
    ap.add_argument('--self-test', action='store_true',
                    help='plant crush/twist/stretch on clean idle; gate must FAIL each')
    a = ap.parse_args(argv)
    try:
        if a.self_test:
            return self_test()
        clips = parse_clips(a.clips)
        report = run(a.glbs or DEFAULT_GLBS, clips, a.allow_fold)
    except (OSError, ValueError, KeyError) as e:
        print(f'cleanliness_gate: {e}', file=sys.stderr)
        return 2
    if a.json_out:
        with open(a.json_out, 'w') as fh:
            json.dump(report, fh, indent=1)
        print(f'json: {a.json_out}')
    return 0 if report['pass'] else 1


if __name__ == '__main__':
    sys.exit(main())
