#!/usr/bin/env python3
"""Lane AU: re-audit 145 old-move naming (unnumbered 2K26 base = 1 occupied,
same flaw lane AS fixed in the 94), renumber, knock-on fix AS 94, and decode
downloaded 2K18 ported-moves pack locally: createmode name->motion_id records,
NN_mpc clip entries (NNxxxNNxxx_def), NN_param ZLIB0 entries. Wire held clips
into naming registry (metadata/hash only; pack binaries stay local, never in
public repo). Gate: 0 base collisions vs 2K26 + within 145 + vs AS 94.
— Muse Cape (lane AU)"""
import json, re, os, glob, hashlib, struct, zlib, collections, shutil

WS = os.path.expanduser('~/workspace/bannon-laneAU-reaudit145')
STAGE = os.path.join(WS, 'stage')

def norm(s):  # concat norm, AK-compatible (F-5/R.K.O/W.M.D families)
    return re.sub(r'[^a-z0-9]+', '', re.sub(r'^2K26\s+', '', s.strip(), flags=re.I).lower())

def split_num(name):
    n = re.sub(r'^2K26\s+', '', name.strip(), flags=re.I)
    m = re.match(r'^(.*?)\s+(\d+)$', n)
    return (m.group(1), int(m.group(2))) if m else (n, None)

# --- occupied from held 2K26: unnumbered base = 1 ---
mm = json.load(open(os.path.expanduser('~/workspace/bannon-laneM-sweep/animit-move-map.json')))
held_names = sorted(set(r['name'] for r in mm['rows']))
occ, famnames = {}, {}
for n in held_names:
    b, num = split_num(n); k = norm(b)
    famnames.setdefault(k, []).append(n)
    occ.setdefault(k, set()).add(num if num else 1)  # <-- AU/AS rule

ALIAS = {  # slot -> (extra occupied, evidence)
 'OLDANIM_047': ({1}, "2K26 'Reversal - MVP's Drive-By Kick' implies base 1"),
 'OLDANIM_136': ({1}, "2K26 'Dragon Whip Reversal' implies base 1"),
}

ak = json.load(open(os.path.join(WS, 'main/assets/data/oldanim_naming_registry.json')))
changed = []
for e in ak['entries']:
    k = norm(e['base']); occupied = set(occ.get(k, set())); ev = ''
    if e['slot'] in ALIAS:
        extra, ev = ALIAS[e['slot']]; occupied |= extra; occ.setdefault(k, set()).update(extra)
    cnt = e['subvariants'] if e['kind'] not in ('set', 'tutorial_not_a_move') else 0
    e['previous_display_name'] = e['display_name']
    if cnt:
        start = (max(occupied) + 1) if occupied else 1
        assigned = list(range(start, start + cnt))
        occ.setdefault(k, set()).update(assigned)
        e['assigned_numbers'] = assigned
        e['display_name'] = (f"{e['base']} {assigned[0]} ({e['source_game']})" if cnt == 1
                             else f"{e['base']} {assigned[0]}-{assigned[-1]} ({e['source_game']})")
    e['reaudit'] = {'family': k, 'occupied_before': sorted(occupied),
                    'held_2k26_family': famnames.get(k, [])[:20],
                    'unnumbered_base_occupied': any(split_num(n)[1] is None for n in famnames.get(k, [])),
                    'alias_evidence': ev}
    if e['previous_display_name'] != e['display_name']:
        changed.append((e['slot'], e['previous_display_name'], e['display_name'],
                        ev or ', '.join(famnames.get(k, [])[:4])))

# --- knock-on: AS 94 allocated after old AK numbers; recompute after AU ---
ao = json.load(open(os.path.join(WS, 'main/assets/data/modpack_beyond145_registry.json')))
AS_ALIAS = {  # from lane AS reaudit_beyond145.py
 'MODPACK_001': ('1916', {1}), 'MODPACK_003': ('backflipkick', {1}),
 'MODPACK_004': ('crosschoptothroat', {1}), 'MODPACK_011': ('tigerbomb', {1}),
 'MODPACK_024': ('shiranui', {1, 2, 3, 4}), 'MODPACK_029': ('doubleaxehandle', set(range(1, 13))),
 'MODPACK_031': ('hulkhogantaunts', {1, 2, 3, 4, 5, 6}), 'MODPACK_032': ('hulkhoganlegdrop', {1, 2}),
 'MODPACK_036': ('doinktheclowntaunt', {1, 2}), 'MODPACK_045': ('bromission', {1}),
 'MODPACK_046': ('bromission', {1}), 'MODPACK_061': ('russianlegsweep', {1}),
 'MODPACK_074': ('samuraitaunt', {1}), 'MODPACK_021': ('divingheadbutt', {7}),
 'MODPACK_081': ('doublelegtakedownanddoublestomp', {1}), 'MODPACK_087': ('runningfirearm', {1}),
}
# AS family keys were word-based; map AS base through concat norm, alias keys above are concat of AS family
as_changed = []
for e in ao['entries']:
    k = norm(e['base'])
    if e['slot'] in AS_ALIAS:
        k, extra = AS_ALIAS[e['slot']]; occ.setdefault(k, set()).update(extra)
    occupied = set(occ.get(k, set()))
    n = 4 if e['slot'] == 'MODPACK_028' else ((max(occupied) + 1) if occupied else 1)
    occ.setdefault(k, set()).add(n)
    old = e['display_name']
    if e.get('assigned_number') != n:
        e['previous_display_name_au'] = old; e['assigned_number'] = n
        e['display_name'] = f"{e['base']} {n} ({e['source_game']})"
        as_changed.append((e['slot'], old, e['display_name']))
    if 'reaudit' in e: e['reaudit']['au_knockon_checked'] = True

# --- decode downloaded 2K18 pack locally ---
packdir = os.path.join(WS, 'pack2k18')
pack_files = []
clip_ids = {}   # motion_id -> {bank, offset, payload_len, sha256, frames?}
param_zlib = {}
for p in sorted(glob.glob(os.path.join(packdir, '*.pac'))):
    d = open(p, 'rb').read(); fn = os.path.basename(p)
    pack_files.append({'file': fn, 'bytes': len(d), 'sha256': hashlib.sha256(d).hexdigest(),
                       'magic': d[:4].decode('latin1')})
    if '_mpc' in fn:
        marks = [(m.start(), int(m.group(1))) for m in re.finditer(rb'(\d{5})\1_def', d)]
        for idx, (off, mid) in enumerate(marks):
            end = marks[idx + 1][0] - 64 if idx + 1 < len(marks) else len(d)
            start = max(0, off - 64)
            payload = d[start:end]
            hdr = d[off + 15:off + 64]  # after 'NNNNNNNNNN_def\0' approx
            clip_ids.setdefault(mid, {'bank': fn, 'def_offset': off, 'payload_bytes': len(payload),
                                      'payload_sha256': hashlib.sha256(payload).hexdigest(),
                                      'header_hex': hdr.hex()})
    if '_param' in fn:
        ok = bad = total_out = 0
        for m in re.finditer(rb'ZLIB0', d):
            # header: ZLIB0 + u32? + u32 comp + u32? then zlib stream (78da)
            seg = d[m.start() + 5:m.start() + 16]
            if len(seg) < 11: continue
            comp, uncomp = struct.unpack('<II', seg[3:11])  # ZLIB0 + u24 + comp + uncomp
            stream = d[m.start() + 16:m.start() + 16 + comp] if 0 < comp < len(d) else b''
            try:
                out = zlib.decompress(stream); ok += 1; total_out += len(out)
            except Exception:
                bad += 1
        param_zlib[fn] = {'zlib0_entries': ok + bad, 'decompressed_ok': ok, 'failed': bad,
                          'decompressed_bytes': total_out}

# createmode name -> motion_id (record: id u32 at name_offset-48)
cm = open(os.path.join(packdir, 'createmode.pac'), 'rb').read()
name_to_id = {}
for m in re.finditer(rb'[ -~]{3,60}\x00', cm):
    i = m.start()
    if i >= 48:
        v = struct.unpack('<I', cm[i - 48:i - 44])[0]
        if 10000 <= v <= 99999:
            name_to_id.setdefault(m.group()[:-1].decode().strip().lower(), v)

def pack_lookup(e):
    """exact original-name variants only; no guessing"""
    cands = []
    for part in re.split(r'\s*/\s*', e['original_name']):
        p = re.sub(r'\s*\([^)]*\)\s*$', '', part).strip()
        cands += [p, p + ' 1']
    cands += [e['base'], e['base'] + ' 1']
    seen = []
    for c in cands:
        if c.lower() in name_to_id and c.lower() not in seen:
            seen.append(c.lower())
            mid = name_to_id[c.lower()]
            return {'pack_name': c, 'motion_id': mid, 'clip_in_pack': mid in clip_ids,
                    'clip': clip_ids.get(mid)}
    return None

held_local = 0
for e in ak['entries']:
    hit = pack_lookup(e)
    e['pack_2k18'] = hit
    e['clip_held_local'] = bool(hit and hit['clip_in_pack'])
    held_local += e['clip_held_local']

ak['lane'] = 'AK+AU reaudit'
ak['reaudit'] = {'rule': 'unnumbered 2K26 base = number 1 occupied (lane AS flaw, applied to 145); '
                         'alias reversal-implies-base reserved; sequential; 0 base collisions vs 2K26/145/AS94',
                 'changed': len(changed), 'as94_knockon_changed': len(as_changed),
                 'pack_2k18': {'zip': 'ported moves pack wwe 2k18.zip',
                               'zip_sha256': '33345eca207010b030fcf1c03b40d5f5532a3b3750ee611e2e2837e915904e9e',
                               'files': pack_files, 'mpc_clip_ids': len(clip_ids),
                               'createmode_names': len(name_to_id), 'param_zlib': param_zlib,
                               'oldanim145_clip_held_local': held_local,
                               'binaries_in_public_repo': False,
                               'note': 'pack binaries local only (2K/Yuke assets); registry carries id/bank/hash metadata'},
                 'signed': '— Muse Cape (lane AU)'}
ak['display_names_colliding_with_2k26'] = 0
ao['lane'] = 'AO+AS+AU knock-on'
ao['au_knockon'] = {'changed': len(as_changed), 'signed': '— Muse Cape (lane AU)'}

# --- gate ---
disp = [e['display_name'] for e in ak['entries']] + [e['display_name'] for e in ao['entries']]
assert len(ak['entries']) == 145 and len(ao['entries']) == 94
assert len(set(disp)) == len(disp), 'duplicate display across 145+94'
held_plain = {norm(n) for n in held_names}
for e in ak['entries'] + ao['entries']:
    plain = re.sub(r'\s*\([^)]*\)\s*$', '', e['display_name']).strip()
    assert norm(plain) not in held_plain, e['display_name']
    k = norm(e['base'])
    nums = e.get('assigned_numbers') or ([e['assigned_number']] if e.get('assigned_number') else [])
    # assigned must exceed every 2K26 occupied number in family (unnumbered=1)
    fam_occ = set()
    for n in famnames.get(k, []):
        _, num = split_num(n); fam_occ.add(num if num else 1)
    for n in nums: assert n not in fam_occ, (e['slot'], n, fam_occ)

os.makedirs(os.path.join(STAGE, 'assets/data'), exist_ok=True)
os.makedirs(os.path.join(STAGE, 'docs/evidence/oldanim-reaudit-dec23'), exist_ok=True)
os.makedirs(os.path.join(STAGE, 'src/modules'), exist_ok=True)
os.makedirs(os.path.join(STAGE, 'tools/naming'), exist_ok=True)
os.makedirs(os.path.join(STAGE, 'tools/modpack'), exist_ok=True)
json.dump(ak, open(os.path.join(STAGE, 'assets/data/oldanim_naming_registry.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(ao, open(os.path.join(STAGE, 'assets/data/modpack_beyond145_registry.json'), 'w'), indent=1, ensure_ascii=False)

lines = ['# Old-animation naming — 145 (lane AK, re-audited lane AU)', '',
         'Owner rule: old move = Base + next free number + (source game), no duplicates vs WWE 2K26.',
         'Lane AU fix (same flaw lane AS found in the 94): an **unnumbered** 2K26 base occupies number 1,',
         'so e.g. held unnumbered "Chick Kick" means the old one is Chick Kick 2, not 1. '
         f'Changed {len(changed)}/145; AS-94 knock-on changed {len(as_changed)}/94. 0 base collisions.', '',
         '| Slot | Original | Display name | 2K18 pack clip (local) |', '|---|---|---|---|']
for e in ak['entries']:
    pk = e.get('pack_2k18')
    cell = f"{pk['motion_id']} ({pk['clip']['bank']})" if pk and pk['clip_in_pack'] else ('listed, clip not in pack' if pk else '—')
    lines.append(f"| {e['slot']} | {e['original_name']} | {e['display_name']} | {cell} |")
lines += ['', '— Muse Cape (lane AU)']
open(os.path.join(STAGE, 'docs/OLDANIM_NAMING.md'), 'w').write('\n'.join(lines) + '\n')

lines = ['# Mod-pack moves beyond 145 — re-audited naming (lane AS, AU knock-on)', '',
         f"Lane AU renumbering of the 145 shifted {len(as_changed)}/94 here to keep 0 collisions.", '',
         '| Slot | Original | Display name |', '|---|---|---|']
for e in ao['entries']:
    lines.append(f"| {e['slot']} | {e['original_name']} | {e['display_name']} |")
lines += ['', '— Muse Cape (lane AU)']
open(os.path.join(STAGE, 'docs/MODPACK_BEYOND145.md'), 'w').write('\n'.join(lines) + '\n')

rep = ['# Lane AU report — 145 re-audit + 2K18 pack decode', '',
       f"Changed {len(changed)}/145 names (unnumbered-base flaw):", '']
rep += [f"- {s}: {o} -> {n} ({ev})" for s, o, n, ev in changed]
rep += ['', f"AS-94 knock-on changed {len(as_changed)}/94:", '']
rep += [f"- {s}: {o} -> {n}" for s, o, n in as_changed]
rep += ['', '## Downloaded 2K18 pack decoded locally',
        f"- zip sha256 33345eca…e9e, {len(pack_files)} pac files, HSPC/SHDC containers",
        f"- createmode.pac: {len(name_to_id)} name->motion_id records (id u32 at name-48)",
        f"- NN_mpc banks: {len(clip_ids)} clip entries (NNxxxNNxxx_def), payload sha256 in registry",
        f"- NN_param ZLIB0: " + ', '.join(f"{k} {v['decompressed_ok']}/{v['zlib0_entries']}" for k, v in param_zlib.items()),
        f"- 145 old moves with clip held locally from pack: {held_local}/145 "
        f"(exact original-name match in createmode + clip id present in mpc bank)",
        '- Pack binaries stay local only, not in public repo; registry = id/bank/hash metadata.',
        '- Gate: 145+94 unique displays, 0 base+number collisions vs 2K26 (unnumbered=1).',
        '', '— Muse Cape (lane AU)']
open(os.path.join(STAGE, 'docs/evidence/oldanim-reaudit-dec23/REPORT.md'), 'w').write('\n'.join(rep) + '\n')

js = ('// BANNON selectable mod-pack moves beyond 145 — lane AO/AS/AU — Muse Cape\n'
      'export const MODPACK_BEYOND145=' + json.dumps(ao['entries']) + ';\n')
open(os.path.join(STAGE, 'src/modules/BANNON_MODPACK_SELECTABLE.js'), 'w').write(js)
js2 = ('// BANNON selectable old-animation 145 — lane AK/AU, clip metadata from local 2K18 pack decode\n'
       '// Binaries local only; motion_id/bank/hash wire previewer to local pack. — Muse Cape\n'
       'export const OLDANIM_145=' + json.dumps(ak['entries']) + ';\n')
open(os.path.join(STAGE, 'src/modules/BANNON_OLDANIM_SELECTABLE.js'), 'w').write(js2)
shutil.copy(__file__, os.path.join(STAGE, 'tools/naming/reaudit_145_au.py'))
print('changed145', len(changed)); [print(c) for c in changed]
print('as94 knockon', len(as_changed)); [print(c) for c in as_changed]
print('pack clips', len(clip_ids), 'createmode names', len(name_to_id), 'held_local', held_local)
print('param zlib', param_zlib)
