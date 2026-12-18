#!/usr/bin/env python3
"""GATE (rig lane, Dec 18): no clip may push a joint past its anatomical limit, or spin a joint faster than
real 2K26 motion ever does, unless the clip is a hit, sell, fall, slam or other forced/injury move.

Limits: top-rope/docs/rig/JOINT_LIMITS_2K26.json (measured from the whole 2K26 library).
Usage (repo root):
  python3 top-rope/tools/rig/gate_clip_anatomy.py CLIP.json|BUNDLE.zip [...] [--report out.json]
Exit 1 if any clip fails without a cause. A cause is a word in the clip's move name or file name
(hit, sell, stun, damage, injury, knock, bump, fall, land, reaction, hurt, limp, recover, ragdoll,
thrown, throw, slam, drop, suplex, bomb, faint, collapse, ko, down) or a "_cause" field in the clip.
"""
import json, re, sys, os, zipfile, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
LIM = json.load(open(os.path.join(ROOT, 'top-rope/docs/rig/JOINT_LIMITS_2K26.json')))
REST = json.load(open(os.path.join(ROOT, 'top-rope/docs/rig/universal_rest.json')))['joints']
CAUSE = re.compile(r'hit|sell|stun|damage|injur|knock|bump|fall|land|reaction|react|hurt|limp|recover|ragdoll|thrown|throw|slam|drop|suplex|bomb|faint|collapse|ko\b|down', re.I)
by = {j['clip_track']: j for j in REST}; kids = {}
for j in REST:
    if j['parent']: kids.setdefault(j['parent'], []).append(j)
def axis(t):
    j = by[t]; ks = [k for k in kids.get(j['name'], []) if k['clip_track'].startswith('mixamorig:') and np.linalg.norm(k['local_t']) > 1e-4]
    if not ks: ks = [k for k in kids.get(j['name'], []) if np.linalg.norm(k['local_t']) > 1e-4]
    if not ks: return np.array([0, 1., 0])
    v = np.array(ks[0]['local_t'], float); return v / np.linalg.norm(v)
AX = {t: axis(t) for t in LIM['joints']}
M = LIM['margins']
def swing_twist(q, a):
    p = (q[:, :3] @ a)[:, None] * a; tw = np.c_[p, q[:, 3]]; n = np.linalg.norm(tw, axis=1); n[n < 1e-9] = 1; tw /= n[:, None]
    twist = (2 * np.degrees(np.arctan2(tw[:, :3] @ a, tw[:, 3])) + 180) % 360 - 180
    swing = 2 * np.degrees(np.arccos(np.clip(np.abs(q[:, 3] * tw[:, 3] + (q[:, :3] * tw[:, :3]).sum(1)), 0, 1)))
    return swing, twist
def check_clip(c, fname=''):
    fps = c.get('fps', 30); bad = []
    for perf in c.get('performers', []):
        for t, tr in perf.get('tracks', {}).items():
            if t not in LIM['joints'] or 'q' not in tr: continue
            L = LIM['joints'][t]; tt = np.array(tr['t'])
            q = np.array(tr['q'], float).reshape(-1, 4) / 1000; q /= np.linalg.norm(q, axis=1)[:, None]; q[q[:, 3] < 0] *= -1
            sw, tw = swing_twist(q, AX[t]); role = perf.get('role', '')
            i = int(sw.argmax())
            if sw[i] > L['swing999'] + M['swing_deg']: bad.append(dict(role=role, joint=t, frame=int(tt[i]), what='bend', value=round(float(sw[i]), 1), limit=L['swing999']))
            if tw.max() > L['twist_hi'] + M['twist_deg']: bad.append(dict(role=role, joint=t, frame=int(tt[tw.argmax()]), what='twist', value=round(float(tw.max()), 1), limit=L['twist_hi']))
            if tw.min() < L['twist_lo'] - M['twist_deg']: bad.append(dict(role=role, joint=t, frame=int(tt[tw.argmin()]), what='twist', value=round(float(tw.min()), 1), limit=L['twist_lo']))
            if len(tt) > 1:
                d = np.abs((q[1:] * q[:-1]).sum(1)); sp = 2 * np.degrees(np.arccos(np.clip(d, 0, 1))) / (np.diff(tt) / fps); k = int(sp.argmax())
                if sp[k] > L['speed999'] * M['speed_factor']: bad.append(dict(role=role, joint=t, frame=int(tt[k]), what='spin deg/s', value=round(float(sp[k])), limit=L['speed999']))
    name = ((c.get('_retarget') or {}).get('move_name') or '') + ' ' + (c.get('move') or '') + ' ' + fname
    cause = c.get('_cause') or (CAUSE.search(name).group(0) if CAUSE.search(name) else None)
    return bad, cause
def clips(paths):
    for p in paths:
        if p.endswith('.zip'):
            z = zipfile.ZipFile(p)
            for n in z.namelist():
                if n.endswith('.json'): yield os.path.basename(p) + ':' + os.path.basename(n), json.loads(z.read(n))
        else: yield os.path.basename(p), json.load(open(p))
if __name__ == '__main__':
    a = sys.argv[1:]; rep = None
    if '--report' in a: i = a.index('--report'); rep = a[i + 1]; del a[i:i + 2]
    out = {'checked': 0, 'pass': 0, 'pass_with_cause': 0, 'fail': 0, 'failed': {}, 'over_limit_with_cause': {}}
    for name, c in clips(a):
        out['checked'] += 1
        try: bad, cause = check_clip(c, name)
        except Exception as e: bad, cause = [dict(what='unreadable', value=repr(e)[:80])], None
        if not bad: out['pass'] += 1
        elif cause: out['pass_with_cause'] += 1; out['over_limit_with_cause'][name] = dict(cause=cause, issues=bad)
        else: out['fail'] += 1; out['failed'][name] = bad
    print(f"checked {out['checked']}: {out['pass']} pass, {out['pass_with_cause']} over a limit with a hit/injury cause (allowed), {out['fail']} FAIL")
    if rep: json.dump(out, open(rep, 'w'), indent=1)
    sys.exit(1 if out['fail'] else 0)
