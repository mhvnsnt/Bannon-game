#!/usr/bin/env python3
"""True-bf01 decode->convert->bundle anim26_57+. New clips only vs 01-56.

Adapted from ~/workspace/top-rope-oracle-clips/bf01-dec20/pipeline_bf01.py
(proven: bf03 19,622 clips anim26_26-55, bf01 staged 329 clips anim26_56).
Changes for MotionArea CAM clips / true588:
  * bundle numbering starts at 57 (env START_BUNDLE; re-check origin/main
    for the next free number before running - other lanes move main).
  * record-index move_name is PER-RECORD exact for the 588 target motions
    (bf01-588-targets.json: named -> cam_name verbatim, TBD -> 'TBD',
    empty -> null). The old motion-level names[0] stamp mislabels
    multi-record motions (25/524 named target records differ, e.g.
    motion 18200 Snapmare variants). Non-target motions keep the old
    linkage rule (first real name, else TBD, else null).
  * sentinel 65535: move_name null, record_index null, status
    converted-new, never CAM-bound (unchanged, re-asserted in bundling).
  * every finished zip is asserted < 9,500,000 bytes (Savi attach);
    bundle rollover threshold tightened to MAX_ZIP-600k headroom.
  * pipeline_state.json gains target coverage (588 motions / 831 records
    with a new clip) so the landing/Savi reports quote exact numbers.
Decode: K26Decode --decodebank-hashes (hash-select). Convert:
fast_convert.convert_fast (vectorized k26_to_universal equivalent,
0.5deg/2mm bound, validated Dec 19). Role unknown unless file-proven
(role-map / k26-clip-roles), phase unknown.
"""
import json, os, sys, glob, shutil, subprocess, zipfile, hashlib, csv, io, collections, time

BASE = os.path.dirname(os.path.abspath(__file__))
DEC = os.environ.get('DEC', os.path.expanduser('~/workspace/top-rope-oracle-clips/decode-dec19'))
FLAT = os.path.join(BASE, 'incoming', 'clips-flat')
BIN = [os.path.join(DEC, 'tools/tools/2k26-clips-animit/K26Decode/bin/Release/net8.0/K26Decode')]
OUT = os.path.join(BASE, 'bundles'); STAGE = os.path.join(BASE, 'staging')
MAX_ZIP = 9_500_000
START_BUNDLE = int(os.environ.get('START_BUNDLE', '57'))
sys.path.insert(0, DEC)
from fast_convert import convert_fast

new = json.load(open(os.path.join(BASE, 'true588_new_clips.json')))
link = {int(k): v for k, v in json.load(open(os.path.join(DEC, 'inputs/move-clip-linkage.json'))).items()}
motion_rows = {r['motion_id']: r for r in json.load(open(os.path.join(DEC, 'inputs/animit-motion-map.json')))['rows']}
role_map = json.load(open(os.path.join(DEC, 'inputs/role-map.json')))['clips']
k26_roles = json.load(open(os.path.join(DEC, 'inputs/k26-clip-roles.json')))['clips']
targets = json.load(open(os.path.join(BASE, 'bf01-588-targets.json')))
# per-record exact names for target motions: {(motion, record): name-or-TBD-or-None}
target_record_name = {}
for m in targets['motions']:
    for r in m['records']:
        target_record_name[(m['motion_id'], r['record'])] = (
            r['cam_name'] if r['name_status'] == 'named'
            else 'TBD' if r['name_status'] == 'TBD' else None)

rel2flat = {}
for m in glob.glob(os.path.join(BASE, 'incoming', 'manifests', '*.tsv')):
    for line in open(m).read().splitlines()[1:]:
        if line.strip():
            p = line.split('\t'); rel2flat[p[1]] = p[4]
for path in glob.glob(os.path.join(FLAT, '*.clips')):
    rel2flat.setdefault(os.path.basename(path).replace('__', '/'), os.path.basename(path))

def move_name(motion):
    """Motion-level stamp for clip _retarget / non-target rows."""
    if motion == 65535 or (motion in link and link[motion]['status'] == 'unlinked'):
        return None
    names = (link[motion].get('names') if motion in link
             else motion_rows[motion].get('names') if motion in motion_rows else []) or []
    real = [n for n in names if n and n != 'TBD']
    if real:
        return real[0]
    return 'TBD' if names else None

def record_name(motion, record_index):
    if (motion, record_index) in target_record_name:
        return target_record_name[(motion, record_index)]
    return move_name(motion)

def role_of(h):
    if h in k26_roles:
        return k26_roles[h].get('use') or k26_roles[h].get('role')
    if h in role_map:
        return role_map[h].get('role')
    return None

by_bank = collections.defaultdict(list)
for h, e in new.items():
    by_bank[e['bank']].append(h)
def rank(b):
    return 0 if '/Acts/' in b else (1 if 'CaeAdvanced' in b else 2)
banks = sorted(by_bank, key=lambda b: (rank(b), b))
order = [(bank, h) for bank in banks for h in sorted(by_bank[bank])]
os.makedirs(STAGE, exist_ok=True)
errors = []; nonfinite = []; converted = 0; t0 = time.time()
for bank in banks:
    hashes = [h for h in sorted(by_bank[bank]) if not os.path.exists(os.path.join(STAGE, h + '.json'))]
    if not hashes:
        continue
    raw_dir = os.path.join(BASE, 'raw-tmp'); shutil.rmtree(raw_dir, ignore_errors=True); os.makedirs(raw_dir)
    hf = os.path.join(BASE, 'hashes-tmp.txt'); open(hf, 'w').write('\n'.join(hashes))
    r = subprocess.run(BIN + ['--decodebank-hashes', os.path.join(FLAT, rel2flat[bank]), raw_dir, hf],
                       capture_output=True, text=True)
    if r.returncode != 0:
        errors.append(dict(bank=bank, err=r.stderr[-400:])); print('DECODE FAIL', bank, r.stderr[-200:], flush=True); continue
    man = json.load(open(os.path.join(raw_dir, 'manifest.json')))
    nonfinite += [c['clip_hash'] for c in man['clips'] if not c['finite']]
    for h in hashes:
        rp = os.path.join(raw_dir, h + '.json')
        if not os.path.exists(rp):
            errors.append(dict(hash=h, err='raw missing')); continue
        raw = json.load(open(rp)); motion = new[h]['motion']
        raw['source_file'] = 'bakedfile01/' + bank; raw['move_name'] = move_name(motion)
        try:
            conv = convert_fast(raw, role_of(h))
        except Exception as ex:
            errors.append(dict(hash=h, err=f'convert {ex!r}'[:300])); continue
        json.dump(conv, open(os.path.join(STAGE, h + '.json'), 'w'), separators=(',', ':'))
        converted += 1
    shutil.rmtree(raw_dir, ignore_errors=True)
    print(f"{bank}: converted_total={converted} errors={len(errors)} {time.time()-t0:.0f}s", flush=True)

# bundle
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
bundles = []; num = START_BUNDLE; rows = []; clips = 0; motions = set(); records = set(); zf = None; name = None
def open_bundle():
    global zf, rows, clips, motions, name
    name = f'anim26_{num}_base'; rows = []; clips = 0; motions = set()
    zf = zipfile.ZipFile(os.path.join(OUT, name + '.zip'), 'w', zipfile.ZIP_DEFLATED, compresslevel=6)
def close_bundle():
    global num
    buf = io.StringIO(); w = csv.writer(buf)
    w.writerow(['record_index', 'motion_id', 'move_name', 'clip_id', 'clip_file', 'role', 'phase', 'status', 'bundle'])
    for r in rows:
        w.writerow([r['record_index'], r['motion_id'], r['move_name'], r['clip_id'], r['clip_file'],
                    r['role'], r['phase'], r['status'], r['bundle']])
    zf.writestr(f'record_index_{name}.csv', buf.getvalue())
    zf.writestr(f'record_index_{name}.json', json.dumps(rows))
    zf.writestr('anim26/README_k26c.md',
                f"# {name}\n\nk26c/2 universal-rig clips converted from WWE 2K26 bakedfile01 MotionArea banks "
                f"(true 588 file-known motions extraction, release oracle-bf01-true588-2026-12-20, "
                f"K26Decode + k26_to_universal.py). New clips only: zero overlap with anim26_01-56 stems. "
                f"Exact per-record CAM names or TBD; sentinel 65535 never CAM-bound; role unknown unless "
                f"file-proven. Record index inside this zip and beside it in the repo.\n")
    zf.close(); path = os.path.join(OUT, name + '.zip')
    meta = dict(bundle=name, file=name + '.zip', bytes=os.path.getsize(path),
                sha256=hashlib.sha256(open(path, 'rb').read()).hexdigest(),
                clips=clips, index_rows=len(rows), motions=len(motions))
    assert meta['bytes'] < MAX_ZIP, f"{name} zip {meta['bytes']} >= {MAX_ZIP} - split before landing/Savi"
    open(os.path.join(OUT, f'record_index_{name}.csv'), 'w').write(buf.getvalue())
    json.dump(rows, open(os.path.join(OUT, f'record_index_{name}.json'), 'w'))
    with open(os.path.join(OUT, f'MANIFEST_{name}.md'), 'w') as f:
        f.write(f"# {name}\n\n- file: {name}.zip\n- bytes: {meta['bytes']}\n- sha256: {meta['sha256']}\n"
                f"- clips: {clips}\n- index_rows: {len(rows)}\n"
                f"- source: WWE 2K26 bakedfile01 MotionArea .clips, true588 extraction, "
                f"release oracle-bf01-true588-2026-12-20\n"
                f"- format: k26c/2 universal 175-joint, K26Decode + k26_to_universal.py\n"
                f"- new clips only, zero overlap anim26_01-56; exact per-record names/TBD, sentinel never CAM-bound\n")
    bundles.append(meta); print('BUNDLE', meta, flush=True); num += 1

open_bundle()
for bank, h in order:
    p = os.path.join(STAGE, h + '.json')
    if not os.path.exists(p):
        continue
    payload = open(p, 'rb').read(); motion = new[h]['motion']
    if motion == 65535:
        doc = json.loads(payload); doc['_retarget']['move_name'] = None
        payload = json.dumps(doc, separators=(',', ':')).encode()
    info = zipfile.ZipInfo(f'anim26/{h}.json'); info.compress_type = zipfile.ZIP_DEFLATED
    zf.writestr(info, payload); clips += 1; motions.add(motion)
    role = role_of(h)
    recs = link[motion]['record_indices'] if motion in link and link[motion]['status'] != 'unlinked' else []
    if motion == 65535:
        recs = []
    status = link[motion]['status'] if motion in link else 'converted-new'
    if recs:
        for ri in recs:
            records.add(ri)
            rows.append(dict(record_index=ri, motion_id=motion, move_name=record_name(motion, ri),
                             clip_id=h, clip_file=f'anim26/{h}.json', role=role or 'unknown',
                             phase='unknown', status=status, bundle=name))
    else:
        rows.append(dict(record_index=None, motion_id=motion, move_name=move_name(motion), clip_id=h,
                         clip_file=f'anim26/{h}.json', role=role or 'unknown', phase='unknown',
                         status='converted-new', bundle=name))
    if zf.fp.tell() > MAX_ZIP - 600_000:
        close_bundle(); open_bundle()
if clips:
    close_bundle()

tgt_motions = {m['motion_id'] for m in targets['motions']}
new_motions = {e['motion'] for e in new.values()}
cov_motions = sorted(tgt_motions & new_motions)
cov_records = sorted({r['record'] for m in targets['motions'] if m['motion_id'] in new_motions
                      for r in m['records']})
state = dict(converted=converted, bundles=bundles, errors=errors, nonfinite=nonfinite,
             records_covered=sorted(records), index_rows=sum(b['index_rows'] for b in bundles),
             next_bundle=num,
             target_coverage=dict(motions_with_new_clip=len(cov_motions), motions_total=588,
                                  records_with_new_clip=len(cov_records), records_total=831,
                                  motion_ids=cov_motions, record_ids=cov_records))
json.dump(state, open(os.path.join(BASE, 'pipeline_state.json'), 'w'), indent=1)
print(json.dumps({k: state[k] for k in ('converted', 'index_rows', 'next_bundle')}, indent=1))
print('bundles', len(bundles), 'zip bytes', sum(b['bytes'] for b in bundles),
      'errors', len(errors), 'nonfinite', len(nonfinite), 'records', len(records),
      'target motions', len(cov_motions), '/588 target records', len(cov_records), '/831')
