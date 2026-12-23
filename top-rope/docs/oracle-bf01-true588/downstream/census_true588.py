#!/usr/bin/env python3
"""True-bf01 (588 file-known motions) census + dedupe vs anim26_01-56.

Adapted from ~/workspace/top-rope-oracle-clips/bf01-dec20/census.py.
Differences for the true588 extraction:
  * dedupe set includes anim26_56 stems (bf01 staged sentinel bundle),
    not just 01-55: 31,519 (01-25/full) + 19,622 (bf03 26-55)
    + 329 (bf01 staged 56) = 51,470 existing stems.
  * ingest is format-tolerant: release manifests/*.tsv (same schema as
    oracle-bf01-clips-2026-12-20) OR a bare clips-flat/ dir of
    Animation__Acts__...__MotionArea_*.clips assets OR a nested
    Animation/Acts/... tree under incoming/.
  * reports coverage against bf01-588-targets.json (588 motions /
    831 records / 96 source files), not just new-clip counts.

Input layout (downstream/incoming/):
  manifests/*.tsv   optional; columns: index, relpath, bytes, sha256, asset_name
  clips-flat/*.clips  flat release assets (asset_name encoding, '__' = '/')
Outputs (downstream/): true588_entries.json, true588_new_clips.json,
census_report.json. Exit 2 if no .clips found (assets not landed yet).
"""
import json, os, struct, glob, collections, hashlib, sys

BASE = os.path.dirname(os.path.abspath(__file__))
DEC = os.environ.get('DEC', os.path.expanduser('~/workspace/top-rope-oracle-clips/decode-dec19'))
BF01_STAGED = os.environ.get('BF01_STAGED', os.path.expanduser('~/workspace/top-rope-oracle-clips/bf01-dec20'))
INCOMING = os.path.join(BASE, 'incoming')
TARGETS = os.path.join(BASE, 'bf01-588-targets.json')

def discover():
    """Return list of (relpath, local_path, expected_bytes, expected_sha256)."""
    banks, seen = [], set()
    for m in sorted(glob.glob(os.path.join(INCOMING, 'manifests', '*.tsv'))):
        for line in open(m).read().splitlines()[1:]:
            if not line.strip():
                continue
            p = line.split('\t')
            idx, rel, b, sha, asset = p[0], p[1], int(p[2]), p[3], p[4]
            if rel in seen:
                continue
            seen.add(rel)
            banks.append((rel, os.path.join(INCOMING, 'clips-flat', asset), b, sha))
    if banks:
        return banks, 'manifest-tsv'
    for path in sorted(glob.glob(os.path.join(INCOMING, 'clips-flat', '*.clips'))):
        rel = os.path.basename(path).replace('__', '/')
        banks.append((rel, path, None, None))
    if banks:
        return banks, 'clips-flat-bare'
    for path in sorted(glob.glob(os.path.join(INCOMING, '**', '*.clips'), recursive=True)):
        rel = os.path.relpath(path, INCOMING)
        banks.append((rel, path, None, None))
    return banks, 'nested-tree'

def main():
    banks, mode = discover()
    if not banks:
        print('NO ASSETS: no .clips under', INCOMING, '(release oracle-bf01-true588-2026-12-20 not downloaded yet)')
        return 2
    entries, missing, sha_bad = [], [], []
    for rel, path, exp_bytes, exp_sha in banks:
        if not os.path.exists(path):
            missing.append(rel); continue
        data = open(path, 'rb').read()
        if exp_bytes is not None and len(data) != exp_bytes:
            sha_bad.append((rel, 'bytes', len(data), exp_bytes)); continue
        if exp_sha and hashlib.sha256(data).hexdigest() != exp_sha:
            sha_bad.append((rel, 'sha256')); continue
        count, rep = struct.unpack_from('<II', data, 0x10)
        assert count == rep, rel
        for idx in range(count):
            rec = 0x18 + idx * 16
            h, size, off = struct.unpack_from('<QII', data, rec)
            motion, = struct.unpack_from('<H', data, off + 0x08)
            fps, = struct.unpack_from('<f', data, off + 0x0C)
            tracks, = struct.unpack_from('<I', data, off + 0x20)
            frames, = struct.unpack_from('<I', data, off + 0x44)
            entries.append(dict(hash=f'{h:016X}', motion=motion, frames=frames,
                                tracks=tracks, fps=fps, bank=rel, index=idx, size=size))
    if missing or sha_bad:
        print('MISSING', len(missing), missing[:5]); print('SHA/BYTES BAD', len(sha_bad), sha_bad[:5])
        return 3
    json.dump(entries, open(os.path.join(BASE, 'true588_entries.json'), 'w'))
    uniq = {}
    for e in entries:
        uniq.setdefault(e['hash'], e)
    stems = {s.upper() for s in json.load(open(os.path.join(DEC, 'bundle_stems.json')))['stems']}
    bf03 = set(json.load(open(os.path.join(DEC, 'bf03_new_clips.json'))).keys())
    bf01_56 = set(json.load(open(os.path.join(BF01_STAGED, 'bf01_new_clips.json'))).keys())
    existing = stems | bf03 | bf01_56
    new = {h: e for h, e in uniq.items() if h not in existing}
    json.dump(new, open(os.path.join(BASE, 'true588_new_clips.json'), 'w'))

    targets = json.load(open(TARGETS))
    tgt_motions = {m['motion_id']: m for m in targets['motions']}
    tgt_files = {f['source_clip_file'] for f in targets['source_files']}
    got_files = {rel for rel, *_ in banks}
    link = {int(k): v for k, v in json.load(open(os.path.join(DEC, 'inputs/move-clip-linkage.json'))).items()}
    motions = collections.Counter(e['motion'] for e in new.values())
    sentinel = motions.pop(65535, 0)
    # coverage: target motion present in extracted banks at all, and with a NEW clip
    present_motions = {e['motion'] for e in entries}
    new_motions = {e['motion'] for e in new.values()}
    cov_present = sorted(set(tgt_motions) & present_motions)
    cov_new = sorted(set(tgt_motions) & new_motions)
    recs_new = sorted({r['record'] for mo in cov_new for r in tgt_motions[mo]['records']})
    recs_all_new = set()
    for mo in motions:
        if mo in link and link[mo]['status'] != 'unlinked':
            recs_all_new.update(link[mo]['record_indices'])
    report = dict(
        ingest_mode=mode, banks=len(banks), entries=len(entries), unique=len(uniq),
        existing_stems_01_56=len(existing),
        stems_01_25=len(stems), bf03_26_55=len(bf03), bf01_staged_56=len(bf01_56),
        already_bundled=len(uniq) - len(new), new=len(new),
        sentinel_new=sentinel, cam_new=len(new) - sentinel,
        new_distinct_motions=len(motions),
        target_files_expected=len(tgt_files), target_files_got=len(tgt_files & got_files),
        target_files_missing=sorted(tgt_files - got_files),
        extra_files=sorted(got_files - tgt_files),
        target_motions_present=len(cov_present), target_motions_with_new_clip=len(cov_new),
        target_motions_missing=sorted(set(tgt_motions) - present_motions),
        target_records_with_new_clip=len(recs_new),
        all_records_coverable_by_new=len(recs_all_new),
        banks_with_new=len({e['bank'] for e in new.values()}),
    )
    json.dump(report, open(os.path.join(BASE, 'census_report.json'), 'w'), indent=1)
    print(f"mode={mode} banks={len(banks)} entries={len(entries)} unique={len(uniq)} existing01-56={len(existing)}")
    print(f"new={len(new)} sentinel_new={sentinel} cam_new={len(new)-sentinel} new_motions={len(motions)}")
    print(f"target files {report['target_files_got']}/96 motions present {len(cov_present)}/588 "
          f"with-new-clip {len(cov_new)}/588 records-with-new {len(recs_new)}/831")
    if report['target_files_missing']:
        print('MISSING TARGET FILES', len(report['target_files_missing']), report['target_files_missing'][:5])
    return 0

if __name__ == '__main__':
    sys.exit(main())
