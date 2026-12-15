#!/usr/bin/env python3
"""build_paired_move.py - recovered pair builder (2026-12-15, Bannon lane 2).

Original build_paired_move.py is not held in Bannon-game or old Bannon
(code search 2026-12-15, pair-candidates.json). Recovered from its output:
pairs-animit/animit_2k26_suplex_8.json performers are byte-identical to the
two clips-animit-retargeted singles (tracks/_root/_hipsLocal verified equal),
so a pair = merge of the two retargeted singles verbatim (roles relabelled)
+ _staging + _retarget. Staging recovered from the 6 held pairs:
  - J_Opponent present on attacker: receiver.position =
    Fz(root.p + root.q * J_Opponent.p) at t=0, Fz=diag(1,1,-1), y=0.
    Reproduces suplex 8 (0.3639,0,-1.2176), 55256__080/__100, 55257__025
    staging exactly from their attacker tracks.
  - No J_Opponent and attacker _root carries the offset (root p0 != 0,
    receiver root p0 ~ 0): receiver.position = [0,0,0] (40944 pattern);
    root tracks carry placement.
Role rule (file-measured, never guessed): plain named move = longest
frame-matched group starting standing; attacker ends standing
(hips_p.y ~ 0), receiver is lifted (hips_p.y max > 0.4) and ends lying
(hips_p.y ~ -1). Shorter groups starting lying are ground branches.
Usage: build_paired_move.py ATTACKER.retargeted.json RECEIVER.retargeted.json
  --move NAME --motion ID --cam-name "Rock Bottom 1" --out pair.json
"""
import json, math, argparse, sys

def qrot(q, v):
    x, y, z, w = q
    cx = y*v[2]-z*v[1]+w*v[0]; cy = z*v[0]-x*v[2]+w*v[1]; cz = x*v[1]-y*v[0]+w*v[2]
    return [v[0]+2*(y*cz-z*cy), v[1]+2*(z*cx-x*cz), v[2]+2*(x*cy-y*cx)]

def sample(tr, t):
    if t <= tr[0]['t']: return tr[0]
    if t >= tr[-1]['t']: return tr[-1]
    lo, hi = 0, len(tr)-1
    while hi-lo > 1:
        m = (lo+hi)//2
        if tr[m]['t'] <= t: lo = m
        else: hi = m
    a, b = tr[lo], tr[hi]; f = (t-a['t'])/max(1e-9, b['t']-a['t'])
    out = {'t': t}
    if 'p' in a and 'p' in b: out['p'] = [a['p'][i]+f*(b['p'][i]-a['p'][i]) for i in range(3)]
    if 'q' in a and 'q' in b:
        qa, qb = a['q'], b['q']
        if sum(qa[i]*qb[i] for i in range(4)) < 0: qb = [-x for x in qb]
        q = [qa[i]+f*(qb[i]-qa[i]) for i in range(4)]
        n = math.sqrt(sum(x*x for x in q)); out['q'] = [x/n for x in q]
    return out

def hips_stats(perf):
    ys = [k['p'][1] for k in perf['tracks']['mixamorig:Hips'] if 'p' in k]
    return {'start': round(ys[0],4), 'end': round(ys[-1],4),
            'min': round(min(ys),4), 'max': round(max(ys),4)}

def staging(att, rec):
    jo = att['tracks'].get('J_Opponent')
    if jo and 'p' in jo[0]:
        r = att['_root'][0]; rot = qrot(r['q'], jo[0]['p'])
        pos = [round(r['p'][0]+rot[0],4), 0.0, round(-(r['p'][2]+rot[2]),4)]
        return pos, ("M = S o R0^-1 where S = attacker J_Opponent world transform at t=0, "
                     "R0 = receiver root world at t=0 (recovered formula: "
                     "Fz(root.p + root.q*J_Opponent.p), Fz=diag(1,1,-1); reproduces "
                     "suplex 8 / 55256 / 55257 staging exactly)")
    return [0.0,0.0,0.0], ("no J_Opponent track on attacker; attacker _root carries the "
                           "offset (root p0 != 0, receiver root p0 ~ 0), receiver at "
                           "origin - 40944 zero-staging pattern")

def contact_metrics(att, rec, pos, dur):
    # hips_p xz = root xz (verified on held pairs); staged receiver hips = hips_p + pos
    dmin, dmin_t, lift, lift_t = 9e9, 0, -9e9, 0
    for i in range(int(dur*60)+1):
        t = i/60
        a = sample(att['tracks']['mixamorig:Hips'], t)['p']
        r = sample(rec['tracks']['mixamorig:Hips'], t)['p']
        d = math.hypot(a[0]-(r[0]+pos[0]), a[2]-(r[2]+pos[2]))
        if d < dmin: dmin, dmin_t = d, t
        if r[1] > lift: lift, lift_t = r[1], t
    return {'hips_xz_min_m': round(dmin,3), 'hips_xz_min_t': round(dmin_t,2),
            'receiver_hips_lift_max_m': round(lift,3), 'lift_t': round(lift_t,2)}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('attacker'); ap.add_argument('receiver')
    ap.add_argument('--move', required=True); ap.add_argument('--motion', type=int, required=True)
    ap.add_argument('--cam-name', required=True); ap.add_argument('--out', required=True)
    a = ap.parse_args()
    aj, rj = json.load(open(a.attacker)), json.load(open(a.receiver))
    att, rec = aj['performers'][0], rj['performers'][0]
    assert aj['duration'] == rj['duration'], 'duration mismatch - not a frame-matched pair'
    hs_a, hs_r = hips_stats(att), hips_stats(rec)
    # role gate: attacker ends standing, receiver lifted + ends lying
    assert hs_a['end'] > -0.35, f"attacker ends down {hs_a} - role/branch wrong"
    assert hs_r['end'] < -0.8 and hs_r['max'] > 0.35, f"receiver not lifted/lying {hs_r}"
    pos, method = staging(att, rec)
    att = dict(att); rec = dict(rec); att['role'] = 'attacker'; rec['role'] = 'receiver'
    pair = {'move': a.move, 'fps': aj['fps'], 'duration': aj['duration'], 'loop': False,
            'performers': [att, rec],
            '_staging': {
                'receiver': {'position': pos, 'yaw_deg': 0.0},
                'space': ("move space (2K26 rig scale, metres, glTF frame: +X left, +Y up, "
                          "+Z forward). Attacker at origin; place the receiver's armature at "
                          "this offset before playing its clip. Scale the offset by the body "
                          "scale factor when the body is rescaled (practice-play Bannon is ~1.23x)."),
                'method': method,
                'contact_check': contact_metrics(att, rec, pos, aj['duration']),
                'ring': {'zone': 'CENTER', 'pad': None, 'origin': [0.0,0.0,0.0],
                         'yaw_deg': 0, 'ground_y': 0.0, 'feet_on_pad': True,
                         'anchor': 'ring centre, grapple_front plain named move'},
                'note': 'Built 2026-12-15 lane 2; see docs/PAIR_BUILDER_2026-12-15.md.'},
            '_retarget': {
                'motion_id': a.motion, 'cam_name': a.cam_name,
                'attacker_clip': aj['_retarget']['source_clip'],
                'receiver_clip': rj['_retarget']['source_clip'],
                'source_file': aj['_retarget']['source_file'],
                'rig': aj['_retarget']['rig'],
                'quat_bind': aj['_retarget'].get('quat_bind'),
                'hips_p': aj['_retarget'].get('hips_p'),
                'keyframe_reduction': aj['_retarget'].get('keyframe_reduction'),
                'attacker_hips_y': hs_a, 'receiver_hips_y': hs_r,
                'built_by': 'build_paired_move.py (recovered 2026-12-15)'}}
    json.dump(pair, open(a.out, 'w'), separators=(',', ':'))
    print(a.out, 'staging', pos, 'contact', pair['_staging']['contact_check'],
          'atk hips', hs_a, 'rec hips', hs_r)

if __name__ == '__main__':
    main()
