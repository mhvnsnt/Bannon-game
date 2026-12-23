#!/usr/bin/env python3
"""After rig validation: repack zip-internal indexes from sidecars, then
build the Savi attach pack.

Order (see README): pipeline_true588.py -> stage bundles into
rigroot/top-rope/assets/bundles/anim26/ -> repo tools/anim26_rig_validate.py
--root rigroot --bundles anim26_57_base ... (rewrites sidecar json/csv with
rig_validation) -> THIS script:
  1. copies validated sidecars back to bundles/, rewrites each zip's
     internal record_index_*.json/csv to match, refreshes bytes/sha256 in
     pipeline_state.json + MANIFEST_*.md, asserts zip < 9.5MB;
  2. builds savi-pack/ (zips + manifests + ATTACH_MESSAGE_SAVI.md with
     exact counts from pipeline_state.json) ready for parent browser send.
Idempotent: rerunning with unchanged sidecars reproduces same pack layout
(zip bytes may differ only if sidecars changed).
"""
import json, os, shutil, zipfile, hashlib, sys

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, 'bundles')
RIGDIR = os.path.join(BASE, 'rigroot', 'top-rope', 'assets', 'bundles', 'anim26')
SAVI = os.path.join(BASE, 'savi-pack')
MAX_ZIP = 9_500_000

state = json.load(open(os.path.join(BASE, 'pipeline_state.json')))
for b in state['bundles']:
    name = b['bundle']
    for ext in ('json', 'csv'):
        src = os.path.join(RIGDIR, f'record_index_{name}.{ext}')
        if os.path.exists(src):
            shutil.copyfile(src, os.path.join(OUT, f'record_index_{name}.{ext}'))
    rows = json.load(open(os.path.join(OUT, f'record_index_{name}.json')))
    quarantined = sum(1 for r in rows if (r.get('rig_validation') or {}).get('status') == 'quarantined')
    b['quarantined_rows'] = quarantined
    b['rig_validated'] = all('rig_validation' in r for r in rows)
    # repack zip with validated internal index
    zpath = os.path.join(OUT, b['file']); tmp = zpath + '.tmp'
    zin = zipfile.ZipFile(zpath)
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
        for item in zin.infolist():
            if item.filename in (f'record_index_{name}.json', f'record_index_{name}.csv'):
                continue
            zout.writestr(item, zin.read(item.filename))
        zout.writestr(f'record_index_{name}.csv',
                      open(os.path.join(OUT, f'record_index_{name}.csv'), 'rb').read())
        zout.writestr(f'record_index_{name}.json',
                      open(os.path.join(OUT, f'record_index_{name}.json'), 'rb').read())
    zin.close(); os.replace(tmp, zpath)
    b['bytes'] = os.path.getsize(zpath)
    b['sha256'] = hashlib.sha256(open(zpath, 'rb').read()).hexdigest()
    assert b['bytes'] < MAX_ZIP, (name, b['bytes'])
    with open(os.path.join(OUT, f'MANIFEST_{name}.md'), 'w') as f:
        f.write(f"# {name}\n\n- file: {name}.zip\n- bytes: {b['bytes']}\n- sha256: {b['sha256']}\n"
                f"- clips: {b['clips']}\n- index_rows: {b['index_rows']}\n"
                f"- rig_validation: {'in index' if b['rig_validated'] else 'NOT RUN'}; "
                f"quarantined rows: {quarantined}\n"
                f"- source: WWE 2K26 bakedfile01 MotionArea .clips, true588 extraction, "
                f"release oracle-bf01-true588-2026-12-20\n"
                f"- format: k26c/2 universal 175-joint, K26Decode + k26_to_universal.py\n"
                f"- new clips only, zero overlap anim26_01-56; exact per-record names/TBD, sentinel never CAM-bound\n")
    print(name, b['bytes'], 'bytes, quarantined', quarantined, 'rig_validated', b['rig_validated'])
json.dump(state, open(os.path.join(BASE, 'pipeline_state.json'), 'w'), indent=1)

shutil.rmtree(SAVI, ignore_errors=True); os.makedirs(SAVI)
for b in state['bundles']:
    for fn in (b['file'], f"MANIFEST_{b['bundle']}.md"):
        shutil.copyfile(os.path.join(OUT, fn), os.path.join(SAVI, fn))
cov = state.get('target_coverage', {})
names = ', '.join(b['bundle'] for b in state['bundles'])
total_clips = sum(b['clips'] for b in state['bundles'])
with open(os.path.join(SAVI, 'ATTACH_MESSAGE_SAVI.md'), 'w') as f:
    f.write(f"""Savi — new anim26 bundles {names} attached ({total_clips} new clips, each zip <9.5MB, record index inside each zip and in Bannon-game top-rope/assets/bundles/anim26/).

These are the true bakedfile01 MotionArea clips for the remaining 588 file-known motions (bf03 + staged bf01 did not contain them). New clips only, zero overlap with anim26_01-56. Coverage: {cov.get('motions_with_new_clip')}/588 target motions, {cov.get('records_with_new_clip')}/831 target records have a new clip in these bundles.

Please attach/wire them the same way as anim26_26-56 and report the actual bound count after ingest (not potential). Exact per-record CAM names or TBD in the record indexes; sentinel 65535 rows are never CAM-bound; rig-quarantined rows are marked in the index and must not bind as exact.
""")
print('savi pack:', SAVI, os.listdir(SAVI))
