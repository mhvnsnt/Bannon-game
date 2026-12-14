#!/usr/bin/env python3
"""Build assets/moves/2k26/role-map.json — which converted clip plays which engine reaction role.

Inputs:
  1. a pose probe of the 2K26 non-move clips (tools/harness/anim_qa/probe_roles.cjs), playing each clip on a live 2K body
     (Sting) and reading model-space joints at 12 evenly spaced frames;
  2. the names of the converted koc2 / vpw2 banks (arcade/moveset/data/converted/*) and the retargeted 2K26 manifest.
Only the 2K26 J_ clips (assets/moves/2k26/clips-animit/<HASH>.json) can drive a 2K body directly, so only those get
'bind' entries; koc2/vpw2 clips are joint-position clips for the procedural rig and are listed by name as 'named'.
Usage: build_role_map.py PROBE_JSON REPO_FILE_LIST OUT_JSON
"""
import json, sys, math, re, collections
probe = json.load(open(sys.argv[1])); files = [l.strip() for l in open(sys.argv[2]) if l.strip()]
def sub(a, b): return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
def hyp(v): return math.hypot(v[0], v[2])
def feats(c):
    S = c['S']; n = len(S); dur = c['frames'] / float(c.get('fps') or 60)
    g = lambda k, i: S[i].get(k)
    hips = [s['hips'][1] for s in S]; head = [s['head'][1] for s in S]
    fy = [min(s['fL'][1], s['fR'][1]) for s in S if s.get('fL') and s.get('fR')]
    fmax = [max(s['fL'][1], s['fR'][1]) for s in S if s.get('fL') and s.get('fR')]
    # facing at frame 0: toes ahead of ankles; fall back to hips->head lean-free +z
    f0 = S[0]; fwd = None
    if f0.get('tL') and f0.get('tR') and f0.get('fL') and f0.get('fR'):
        v = [(f0['tL'][0]+f0['tR'][0]-f0['fL'][0]-f0['fR'][0])/2, 0, (f0['tL'][2]+f0['tR'][2]-f0['fL'][2]-f0['fR'][2])/2]
        L = hyp(v)
        if L > 0.03: fwd = [v[0]/L, 0, v[2]/L]
    if not fwd: fwd = [0, 0, 1]
    side = [fwd[2], 0, -fwd[0]]
    tr = sub(S[-1]['hips'], S[0]['hips']); path = sum(hyp(sub(S[i]['hips'], S[i-1]['hips'])) for i in range(1, n))
    tf = tr[0]*fwd[0] + tr[2]*fwd[2]; ts = tr[0]*side[0] + tr[2]*side[2]
    lean = [ (s['head'][0]-s['hips'][0])*fwd[0] + (s['head'][2]-s['hips'][2])*fwd[2] for s in S ]
    handF = []; handH = []
    for s in S:
        if s.get('hL') and s.get('hR') and s.get('chest'):
            for h in (s['hL'], s['hR']):
                d = sub(h, s['chest']); handF.append(d[0]*fwd[0] + d[2]*fwd[2]); handH.append(h[1])
    return dict(dur=round(dur, 2), hips0=hips[0], hipsEnd=hips[-1], hipsMin=min(hips), hipsMax=max(hips), headMin=min(head), headMax=max(head),
                footMax=max(fmax) if fmax else 0, travel=round(hyp(tr), 3), path=round(path, 3), tf=round(tf, 3), ts=round(ts, 3),
                leanMin=round(min(lean), 3), leanMax=round(max(lean), 3), lean0=round(lean[0], 3),
                handFwdMed=round(sorted(handF)[len(handF)//2], 3) if handF else None, handHMed=round(sorted(handH)[len(handH)//2], 3) if handH else None)
def classify(F):
    stand = 0.80   # measured 2K standing hips (Sting idle ~0.89)
    if F['hipsMin'] > 0.6 and (F['travel'] > 2.5 or F['path'] / max(F['dur'], 0.1) > 2.6): return 'locomotion', 'standing travel > 2.5 m or > 2.6 m/s (walk/jog/run/dash)'
    if F['hipsMax'] > 1.22 and F['footMax'] > 0.30 and F['travel'] < 1.0 and F['dur'] > 0.8: return 'turnbuckle_climb', 'hips rise above 1.22 m, a foot above 0.30 m, < 1 m of travel'
    if F['hips0'] < 0.45 and F['hipsEnd'] > 0.75: return 'getup', 'hips low -> standing'
    if F['hips0'] > 0.70 and F['hipsEnd'] < 0.45: return 'knocked_down', 'standing -> hips on the mat'
    if F['hipsMax'] < 0.50:
        if F['headMax'] - F['headMin'] > 0.25 and F['dur'] < 2.5: return 'pin_kickout', 'lying, head/shoulders lift > 0.25 m in a short clip'
        return 'lying_idle', 'hips stay under 0.50 m'
    if 0.25 < F['hipsMin'] < 0.70 and F['hipsMax'] < 0.85 and F['travel'] < 0.4 and F['handHMed'] is not None and F['handHMed'] < 0.55: return 'pin_cover', 'kneeling over the mat, hands at mat height'
    if F['hipsMin'] > 0.60:
        if F['dur'] >= 1.0 and F['handFwdMed'] is not None and F['handFwdMed'] > 0.30 and F['handHMed'] and 1.0 < F['handHMed'] < 1.65 and F['travel'] < 0.5: return 'tie_up', 'hands held > 0.30 m in front of the chest at shoulder height for >= 1 s, little travel'
        if F['path'] > 2.0 * max(F['travel'], 0.2) and F['path'] / max(F['dur'], 0.1) > 1.2: return 'rope_rebound', 'fast travel that reverses (path >> net)'
        if F['leanMin'] < -0.15 and F['travel'] < 0.35: return 'rope_lean', 'torso leans back > 0.15 m with little travel'
        if 0.60 < F['travel'] <= 2.5 and F['dur'] <= 3.5: return 'stumble', 'standing, 0.6-2.5 m of travel in <= 3.5 s'
        if F['dur'] <= 1.6 and F['travel'] >= 0.08:
            if abs(F['tf']) >= abs(F['ts']): return ('hurt_front' if F['tf'] < 0 else 'hurt_back'), 'pushed %s %.2f m' % ('back' if F['tf'] < 0 else 'forward', abs(F['tf']))
            return ('hurt_right' if F['ts'] > 0 else 'hurt_left'), 'pushed to its %s %.2f m (hit from the %s)' % ('left' if F['ts'] > 0 else 'right', abs(F['ts']), 'right' if F['ts'] > 0 else 'left')
        if F['dur'] <= 1.6 and (F['leanMax'] - F['leanMin']) > 0.12:
            return ('hurt_front' if F['leanMin'] < F['lean0'] - 0.06 else 'hurt_back'), 'head snaps %s on the spot' % ('back' if F['leanMin'] < F['lean0'] - 0.06 else 'forward')
        if F['dur'] > 1.5 and F['travel'] < 0.30 and F['headMin'] < 1.35: return 'groggy_idle', 'standing hunched (head < 1.35 m), little travel, > 1.5 s'
        if F['travel'] < 0.30: return 'standing_other', 'standing, unclassified'
    return 'other', 'no rule matched'
out = {'format': 'bannon-role-map/1', 'generated': '2026-11-27', 'method': __doc__.strip().split('\n')[0],
       'skeleton_note': 'bind entries are native 2K26 J_ clips (play on rig2k bodies through BANNON_K26 / ANIMFIX); named entries are koc2/vpw2 joint-position clips for the procedural rig',
       'roles': {}, 'clips': {}, 'named': {},
       'conventions': 'hurt_<dir> = HIT FROM <dir> (hurt_front: pushed back; hurt_back: pushed forward; hurt_left: pushed to its right). Body frame from the clip frame-0 toes; +x of that frame is the body LEFT (Y-up right-handed).'}
roles = collections.defaultdict(list)
for h, c in probe['clips'].items():
    if c.get('err') or not c.get('S'): continue
    F = feats(c); r, why = classify(F)
    out['clips'][h] = dict(mid=c.get('mid'), role=r, why=why, **{k: (round(v, 3) if isinstance(v, float) else v) for k, v in F.items()})
    roles[r].append(h)
# rank inside each role: prefer clips whose features are most typical (median distance on a few keys)
for r, hs in roles.items():
    def score(h):
        F = out['clips'][h]
        if r.startswith('hurt'): return -abs(F['tf'] if r in ('hurt_front', 'hurt_back') else F['ts']) + 0.2 * F['dur']
        if r == 'lying_idle': return F['hipsMax'] * 4 + (F['hipsMax'] - F['hipsMin']) - 0.1 * F['dur'] + F['travel']
        if r == 'groggy_idle': return -(F['dur']) + F['travel']
        if r == 'stumble': return abs(F['travel'] - 1.0) + 0.2 * abs(F['dur'] - 1.5)
        return F['dur']
    out['roles'][r] = sorted(hs, key=score)
# named clips from the converted koc2 / vpw2 banks (procedural-rig joint clips), by role keyword
KW = [('tie_up', r'tie_up|lockup|collar'), ('pin_cover', r'(^|_)cover(_|$)|leaning_cover|_pin(_|$)'), ('rope_rebound', r'pull_rope|rope_jog|rebound'),
      ('rope_escape', r'escape_to_ropes'), ('turnbuckle_climb', r'top_rope|2nd_rope|climb'), ('taunt', r'taunt|stance')]
stems = sorted(set(re.sub(r'__(P[12])$', '', f.rsplit('/', 1)[-1][:-5]) for f in files if f.startswith('arcade/moveset/data/converted/') and f.endswith('.json')))
for role, rx in KW:
    hit = [s for s in stems if re.search(rx, s)]
    out['named'][role] = {'count': len(hit), 'examples': hit[:40], 'bank': 'arcade/moveset/data/converted (koc2 / koc2-phases / koc2-chained / vpw2)',
                          'note': 'P1 = attacker / P2 = receiver; phase1 / phase2_hold / phase3_release splits live in koc2-phases'}
out['counts'] = {r: len(v) for r, v in sorted(out['roles'].items())}
json.dump(out, open(sys.argv[3], 'w'), indent=1)
print(json.dumps(out['counts']))
