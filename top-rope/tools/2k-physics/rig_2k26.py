#!/usr/bin/env python3
"""Build top-rope/docs/decoded/2k-physics/2k26/rig_2k26.json.

One file for Top Rope's skeleton, retargeting and bone mapping work:
  skeleton - every 2K26 joint: parent, depth, children, rest pose (cm / radians), jiggle params
  anim map - which joints 2K26 AnimIT clip tracks drive (FNV-1a-64 hash of the joint name)
  limits   - per-joint ragdoll limits. 2K26's own new_rig_proto.hkt is not extracted
             anywhere, so these are 2K22's, mapped by exact bone name and labelled as such.

Inputs (all already on main, nothing raw):
  tools/retarget/skeleton_ref_26.json
  assets/moves/2k26/clip-joint-hashes.json
  top-rope/docs/decoded/2k-physics/2k22/character_ragdoll_new_rig_proto.json
  docs/atlas_175_skeleton.json (optional 5th input: Muse's 175-joint skeleton read from the
                                ATLAS_VANCE_rigged.glb conversion, commit a15c360; adds the face joints)
Usage: python3 -I rig_2k26.py <skeleton_ref_26.json> <clip-joint-hashes.json> <2k22 ragdoll json> <out> [atlas_175_skeleton.json]
"""
import json, sys

def fnv1a64(s):
    h = 0xcbf29ce484222325
    for b in s.encode('utf-8'):
        h ^= b
        h = (h * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return '%016X' % h

def kind(n):
    for pre, k in (('J_Cam', 'camera'), ('J_FootIK', 'ik_target'), ('J_HandIK', 'ik_target'),
                   ('J_Opponent', 'opponent_anchor'), ('J_Dock', 'dock'), ('J_anim', 'anim_origin'),
                   ('H_', 'helper'), ('J_', 'joint')):
        if n.startswith(pre):
            return k
    return 'other'

def main(skel_p, hash_p, rag_p, out_p, atlas_p=None):
    skel = json.load(open(skel_p))
    hashes = json.load(open(hash_p))['hash_to_joint']
    rag = json.load(open(rag_p))

    joints = {k: v for k, v in skel.items() if k != 'vector'}
    children = {k: [] for k in joints}
    for k, v in joints.items():
        if v.get('parent') in children:
            children[v['parent']].append(k)

    def depth(k):
        d, p = 0, joints[k].get('parent')
        while p in joints:
            d, p = d + 1, joints[p].get('parent')
        return d

    name_to_hash = {v: k for k, v in hashes.items()}
    hash_ok = sum(1 for n in joints if name_to_hash.get(n) == fnv1a64(n))
    anim_driven = [n for n in joints if n in name_to_hash]
    hash_names_not_in_skel = sorted(n for n in name_to_hash if n not in joints)
    skel_not_in_hash = sorted(n for n in joints if n not in name_to_hash)

    out_joints = {}
    for n, v in joints.items():
        t = v['transform']
        out_joints[n] = {
            'parent': v.get('parent'), 'depth': depth(n), 'children': children[n], 'kind': kind(n),
            'rest_translate_cm': [round(x, 4) for x in t[:3]],
            'rest_rotate_rad_xyz': [round(x, 6) for x in t[3:6]],
            'jiggle': v.get('jig_params'), 'anim_hash': name_to_hash.get(n),
        }

    # Face joints from Muse's atlas skeleton (converted GLB). Bone lengths of the 165 shared joints
    # match skeleton_ref_26 exactly, so its face joints are taken as the same rig. Its rotations are
    # in the GLB's own frame and do NOT match skeleton_ref_26's Eulers (median 10 deg apart), so the
    # face joints carry the GLB quaternion under its own key rather than a mixed-up Euler.
    atlas_check = None
    if atlas_p:
        atlas = {j['name']: j for j in json.load(open(atlas_p))}
        shared = [n for n in joints if n in atlas]
        len_diff = [abs(sum(x * x for x in atlas[n]['translation']) ** .5 * 100 -
                        sum(x * x for x in out_joints[n]['rest_translate_cm']) ** .5) for n in shared]
        added = []
        for n, j in atlas.items():
            if n in out_joints or n == 'vector' or j.get('parent') not in out_joints:
                continue
            out_joints[n] = {
                'parent': j['parent'], 'depth': out_joints[j['parent']]['depth'] + 1, 'children': [],
                'kind': kind(n), 'rest_translate_cm': [round(x * 100, 4) for x in j['translation']],
                'rest_rotate_rad_xyz': None,
                'rest_rotate_quat_xyzw_glb_frame': [round(x, 8) for x in j['rotation']],
                'jiggle': None, 'anim_hash': name_to_hash.get(n),
                'from': 'docs/atlas_175_skeleton.json (ATLAS_VANCE_rigged.glb), not skeleton_ref_26',
            }
            out_joints[j['parent']]['children'].append(n)
            added.append(n)
        for n in added:  # children of added joints (tongue chain, lower teeth)
            out_joints[n]['children'] = [c for c in added if out_joints[c]['parent'] == n]
            out_joints[n]['depth'] = out_joints[out_joints[n]['parent']]['depth'] + 1
        atlas_check = {
            'file': 'docs/' + atlas_p.replace('\\', '/').split('/')[-1], 'joints_in_file': len(atlas), 'shared_with_skeleton_ref_26': len(shared),
            'shared_bone_length_max_diff_cm': round(max(len_diff), 4),
            'parent_mismatches': sorted(n for n in shared if atlas[n]['parent'] != joints[n].get('parent')
                                        and atlas[n]['parent'] != 'Scene'),
            'face_joints_added': added,
            'rotations': 'not merged for shared joints: the GLB quaternions sit a median ~10 deg from skeleton_ref_26 Eulers read as XYZ or ZYX, so they are a different frame/convention; skeleton_ref_26 stays the rotation source',
            'is_from_bakedfile01': False,
            'covers': 'standard male skeleton only (one converted wrestler GLB); no wide-build, female or new_rig_proto data',
        }

    bodies = {b['index']: b for b in rag['bodies']}
    limits, matched = {}, 0
    for c in rag['constraints']:
        child = c['bodyA_name'].replace('ragdoll_', '', 1)
        parent = c['bodyB_name'].replace('ragdoll_', '', 1)
        in26 = child in joints and parent in joints
        matched += in26
        rec = {'parent_body': parent, 'bone_and_parent_exist_in_2k26': in26,
               'body_mass_kg': bodies[c['bodyA']].get('mass_kg')}
        # keep every decoded field (ragdoll cone/twist/planes, or hinge min/max)
        rec.update({k: v for k, v in c.items() if k not in ('bodyA', 'bodyB', 'bodyA_name', 'bodyB_name')})
        limits[child] = rec
    limits_meta = {
        'source': 'WWE 2K22 Havok/CharHavokNS/new_rig_proto.hkt (decoded, on main)',
        'why_2k22': '2K26 new_rig_proto.hkt is inside bakedfile01.cak, which is in no repo. 2K22 is used only because 2K26 lacks it here.',
        'bodies': rag['bodyCount'], 'total_mass_kg': rag['totalMass_kg'],
        'root_body': rag['bodies'][0]['name'].replace('ragdoll_', '', 1),
        'constraints': len(rag['constraints']),
        'constraints_whose_bones_exist_in_2k26': matched,
        'ragdoll_bodies_named_as_2k26_joints': sum(1 for b in rag['bodies'] if b['name'].replace('ragdoll_', '', 1) in joints),
        'position_motor': rag.get('positionMotor'),
        'units': 'fields as decoded: *_deg in degrees; planes and coneMin are raw Havok fields, kept as stored. Knees, toes and elbows are limited hinges (hingeMin/Max_deg); the rest are ragdoll cone-twist joints.',
    }
    out = {
        'source': {
            'skeleton': 'tools/retarget/skeleton_ref_26.json (WWE 2K26 rig, decoded earlier)',
            'anim_map': 'assets/moves/2k26/clip-joint-hashes.json (AnimIT FNV-1a-64 joint hashes)',
            'limits': 'top-rope/docs/decoded/2k-physics/2k22/character_ragdoll_new_rig_proto.json',
            'built_by': 'top-rope/tools/2k-physics/rig_2k26.py',
            'note': 'Values from a FitGirl repack: reference only.',
        },
        'summary': {
            'joints': len(out_joints),
            'joints_from_skeleton_ref_26': len(joints),
            'roots': [n for n, v in joints.items() if v.get('parent') not in joints],
            'max_depth': max(o['depth'] for o in out_joints.values()),
            'by_kind': {k: sum(1 for o in out_joints.values() if o['kind'] == k) for k in sorted({o['kind'] for o in out_joints.values()})},
            'with_jiggle_params': sum(1 for o in out_joints.values() if o['jiggle']),
            'anim_hash_table_names': len(hashes),
            'skeleton_joints_with_anim_hash': sum(1 for o in out_joints.values() if o['anim_hash']),
            'skeleton_joints_without_anim_hash': skel_not_in_hash,
            'hash_names_not_in_this_skeleton': sorted(n for n in hash_names_not_in_skel if n not in out_joints),
            'fnv1a64_recomputed_matches': hash_ok,
            'rest_pose_units': 'translate in cm, rotate in radians (XYZ as stored in skeleton_ref_26)',
            'missing_2k26_files': {'bakedfile01.cak': [
                'Havok/CharHavokNS/new_rig_proto.hkt (2K26 ragdoll bodies and joint limits)',
                'AnimSystem/wwe/characters/assets/skeletons/skel_male_std.jsfb',
                'AnimSystem/wwe/characters/assets/skeletons/skel_male_wide.jsfb',
                'AnimSystem/wwe/characters/assets/skeletons/skel_fem_std.jsfb',
                'AnimSystem/wwe/characters/assets/skeletons/skel_fem_lyra_valkyria.jsfb']},
        },
        'atlas_merge': atlas_check,
        'skeleton': out_joints,
        'limits_meta': limits_meta,
        'limits': limits,
    }
    with open(out_p, 'w') as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out['summary'], indent=1))
    print(json.dumps(atlas_check, indent=1))
    print(json.dumps({k: v for k, v in limits_meta.items() if k != 'position_motor'}, indent=1))

if __name__ == '__main__':
    main(*sys.argv[1:6])
