#!/usr/bin/env python3
"""Land anim26_57+ true588 bundles on mhvnsnt/Bannon-game main via Git Data API.

Adapted from bf01-dec20/land_bundles.py (landed anim26_56 caf8c0eb,
4 files added, 0 deletions). No local clone. Batches of bundles,
re-read HEAD each batch, non-force ref update, tree only ADDS paths
(zero deletions by construction). Guards added for true588:
  * refuses to land a bundle whose zip already exists on origin/main
    (another lane may have taken the number - renumber, never overwrite);
  * DRY_RUN=1 prints the plan and checks origin collisions, lands nothing.
Run rig validation + repack_indexes.py BEFORE this so landed sidecar
indexes carry rig_validation (see README).
"""
import json, os, subprocess, base64, hashlib, sys, time

BASE = os.path.dirname(os.path.abspath(__file__))
REPO = 'mhvnsnt/Bannon-game'
DEST = 'top-rope/assets/bundles/anim26'
BATCH = int(os.environ.get('BATCH', '3'))
DRY_RUN = os.environ.get('DRY_RUN') == '1'

def gh(method, path, payload=None):
    cmd = ['gh', 'api', '-X', method, f'repos/{REPO}/{path}']
    inp = None
    if payload is not None:
        inp = json.dumps(payload).encode()
        cmd += ['--input', '-']
    last = None
    for attempt in range(6):
        r = subprocess.run(cmd, input=inp, capture_output=True)
        if r.returncode == 0:
            return json.loads(r.stdout or b'{}')
        last = r.stderr.decode()[-500:]
        if '404' in last or 'Not Found' in last:
            raise RuntimeError(f'{method} {path}: {last}')
        print(f'  retry {attempt+1} {method} {path}: {last[:160]}', flush=True)
        time.sleep(10 * (attempt + 1))
    raise RuntimeError(f'{method} {path}: {last}')

def exists_on_main(path):
    r = subprocess.run(['gh', 'api', f'repos/{REPO}/contents/{path}?ref=main', '--jq', '.sha'],
                       capture_output=True, text=True)
    return r.returncode == 0

def git_blob_sha(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()

def create_blob(path):
    data = open(path, 'rb').read()
    want = git_blob_sha(data)
    try:
        gh('GET', f'git/blobs/{want}')
        print('  blob exists', os.path.basename(path), want[:8]); return want
    except RuntimeError:
        pass
    res = gh('POST', 'git/blobs', {'content': base64.b64encode(data).decode(), 'encoding': 'base64'})
    assert res['sha'] == want, (res['sha'], want)
    print('  blob', os.path.basename(path), len(data), want[:8])
    return want

state = json.load(open(os.path.join(BASE, 'pipeline_state.json')))
bundles = state['bundles']
done_path = os.path.join(BASE, 'landed.json')
landed = json.load(open(done_path)) if os.path.exists(done_path) else {'commits': [], 'bundles': []}
todo = [b for b in bundles if b['bundle'] not in landed['bundles']]
print(f"bundles total {len(bundles)} todo {len(todo)} dry_run={DRY_RUN}")
for b in todo:
    assert b['bytes'] < 9_500_000, (b['bundle'], b['bytes'])
    if exists_on_main(f"{DEST}/{b['file']}"):
        sys.exit(f"COLLISION: {DEST}/{b['file']} already on origin/main - renumber bundles, do not overwrite")
print('origin collision check: clean')
if DRY_RUN:
    for b in todo:
        print(' would land', b['bundle'], b['bytes'], 'bytes', b['clips'], 'clips')
    sys.exit(0)

cov = state.get('target_coverage', {})
for i in range(0, len(todo), BATCH):
    batch = todo[i:i + BATCH]
    entries = []
    for b in batch:
        for fn in [b['file'], f"record_index_{b['bundle']}.csv", f"record_index_{b['bundle']}.json",
                   f"MANIFEST_{b['bundle']}.md"]:
            p = os.path.join(BASE, 'bundles', fn)
            sha = create_blob(p)
            entries.append({'path': f'{DEST}/{fn}', 'mode': '100644', 'type': 'blob', 'sha': sha})
    head = gh('GET', 'git/ref/heads/main')['object']['sha']
    head_tree = gh('GET', f'git/commits/{head}')['tree']['sha']
    tree = gh('POST', 'git/trees', {'base_tree': head_tree, 'tree': entries})
    names = ', '.join(b['bundle'] for b in batch)
    clips = sum(b['clips'] for b in batch)
    msg = (f"top-rope: {names} bundles ({clips} new true-bf01 2K26 MotionArea clips) + record indexes + manifests\n\n"
           f"bakedfile01 true 588 file-known motions extraction (release oracle-bf01-true588-2026-12-20), "
           f"K26Decode decode, k26_to_universal.py conversion. New clips only, zero overlap with anim26_01-56. "
           f"Target coverage {cov.get('motions_with_new_clip')}/588 motions, "
           f"{cov.get('records_with_new_clip')}/831 records. "
           f"Exact per-record CAM names or TBD, sentinel 65535 never CAM-bound, role unknown unless file-proven. "
           f"Rig-validated indexes. Zero deletions.")
    commit = gh('POST', 'git/commits', {'message': msg, 'tree': tree['sha'], 'parents': [head]})
    gh('PATCH', 'git/refs/heads/main', {'sha': commit['sha'], 'force': False})
    print('COMMIT', commit['sha'], names, 'parent', head[:8])
    landed['commits'].append({'sha': commit['sha'], 'bundles': [b['bundle'] for b in batch], 'parent': head})
    landed['bundles'].extend(b['bundle'] for b in batch)
    json.dump(landed, open(done_path, 'w'), indent=1)
    time.sleep(2)

print('landed bundles', len(landed['bundles']), 'commits', [c['sha'][:8] for c in landed['commits']])
