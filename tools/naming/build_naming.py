#!/usr/bin/env python3
"""Lane AK: rename 145 old animations so no display name collides with a held
WWE 2K26 move name/number. Rule (owner, 2026-12-23): old move = Base + next
free number (after the highest held 2K26 number in that exact family, then
sequential across old entries) + (source game). Original numbered name is
preserved in the registry; display name never duplicates a 2K26 list entry
(e.g. no second 'Chokeslam 1'). Grouped entries reserve consecutive numbers.
Sets/tutorials get (game) only, flagged, no fake number.
Inputs: animit-move-map.json (held 2K26, 8,321 rows), oldanim_forum_registry.json (145).
— Muse Cape (lane AK)"""
import json, re, sys, collections

def norm(s):
    s = re.sub(r'^2K26\s+', '', s.strip(), flags=re.I)
    return re.sub(r'[^a-z0-9]+', '', s.lower())

def clean_held(s):
    return re.sub(r'^2K26\s+', '', s.strip(), flags=re.I)

# grouped entries: slot -> (base_override, subvariant_count, kind)
GROUP = {
 'OLDANIM_017': (None, 2, 'group'),   # Death Valley Driver 1/3
 'OLDANIM_032': (None, 2, 'group'),   # Player's Boot 1/2
 'OLDANIM_038': (None, 2, 'group'),   # Fisherman Neckbreaker 3/2
 'OLDANIM_072': (None, 2, 'group'),   # Diving Double Axe Handle 2/3
 'OLDANIM_081': ('Twist of Fate', 2, 'group'),  # RKO 2 part duplicates OLDANIM_011
 'OLDANIM_083': ('DDT', 4, 'group'),  # DDT 1/9/3/4
 'OLDANIM_107': ('Poison Mist', 3, 'group_distinct'),
 'OLDANIM_117': (None, 2, 'group'),   # Middle Rope Elbow Drop 3/4
 'OLDANIM_121': (None, 0, 'set'),
 'OLDANIM_125': ('Boxing Punch', 3, 'group_distinct'),
 'OLDANIM_126': ('Suplex', 3, 'group'),
 'OLDANIM_139': (None, 0, 'tutorial_not_a_move'),
 'OLDANIM_144': (None, 0, 'set'),
 'OLDANIM_145': (None, 0, 'set'),
 'OLDANIM_131': ('Atomic Drop/Big Boot Combo', 1, 'single'),
 'OLDANIM_144': ('Tired Finishers/Signatures', 0, 'set'),
}

def base_of(name):
    first = name.split('/')[0].strip()
    first = re.sub(r'\s*\([^)]*\)\s*$', '', first).strip()      # drop trailing (hidden)/(2K15)
    first = re.sub(r'\s+\d+$', '', first).strip()               # drop trailing number
    first = re.sub(r'\s+\d+/\d+$', '', first).strip()
    return first

def game_short(src):
    s = src.strip()
    m = [
      (r"WWE '13.*2K15", "WWE '13/2K15"), (r'since WWE .12', "WWE '12+"),
      (r'last used WWE 2K14', '2K14'), (r'from SVR', 'SVR/2K15'),
      (r'in files since 2K15', '2K15 hidden'), (r'hidden since 2K15', '2K15 hidden'),
      (r'hidden 2K15', '2K15 hidden'), (r'locked by devs', 'locked'),
      (r'motion structure tutorial', 'tutorial'), (r'through 2K22', 'pre-2K23'),
      (r'pre-2K22', 'pre-2K22'), (r'pre-2K18', 'pre-2K18'), (r'pre-2K17', 'pre-2K17'),
      (r'pre-2K16', 'pre-2K16'),
    ]
    for pat, out in m:
        if re.search(pat, s, re.I): return out
    games = re.findall(r'2K\d\d', s)
    if games:
        uniq = []
        for g in games:
            if g not in uniq: uniq.append(g)
        rng = re.search(r'(2K\d\d)-(\d\d)', s)
        if rng: return f"{rng.group(1)}-{rng.group(2)}"
        return '/'.join(uniq[:3]) if len(uniq) > 1 and '/' in s.split('(')[0] else uniq[0]
    return s

def main(move_map_path, old_path, out_path):
    rows = json.load(open(move_map_path))['rows']
    old = json.load(open(old_path))['entries']
    held_names = [clean_held(r['name']) for r in rows]
    held_norm = {norm(n) for n in held_names}
    # family -> set of held numbers (exact base, optional trailing number)
    fam = collections.defaultdict(set); fam_exact = collections.defaultdict(list)
    for n in held_names:
        m = re.match(r'^(.*?)(?:\s+(\d+))?$', n)
        b, num = m.group(1), m.group(2)
        if num: fam[norm(b)].add(int(num)); fam_exact[norm(b)].append(n)
        else: fam_exact[norm(b)].append(n)
    next_free = {}
    entries, collisions_before = [], 0
    for e in old:
        slot = e['slot']
        base_override, count, kind = GROUP.get(slot, (None, 1, 'single'))
        base = base_override or base_of(e['name'])
        bn = norm(base)
        held_nums = sorted(fam.get(bn, set()))
        held_family = sorted(set(fam_exact.get(bn, [])), key=lambda x: (len(x), x))
        first_seg = e['name'].split('/')[0].strip()
        first_seg_clean = re.sub(r'\s*\([^)]*\)\s*$', '', first_seg).strip()
        collided = norm(first_seg_clean) in held_norm
        collisions_before += bool(collided)
        game = game_short(e['port_source_game'])
        if kind in ('set', 'tutorial_not_a_move'):
            assigned, display = [], f"{base} ({game})"
        else:
            start = next_free.get(bn, (max(held_nums) + 1) if held_nums else 1)
            assigned = list(range(start, start + count))
            next_free[bn] = start + count
            display = (f"{base} {assigned[0]} ({game})" if count == 1
                       else f"{base} {assigned[0]}-{assigned[-1]} ({game})")
        entries.append({
            'slot': slot, 'original_name': e['name'], 'base': base,
            'display_name': display, 'assigned_numbers': assigned,
            'source_game': game, 'port_source_game': e['port_source_game'],
            'removed': e.get('removed'), 'kind': kind, 'subvariants': count,
            'held_2k26_family': held_family, 'held_numbers': held_nums,
            'original_name_collided_with_2k26': collided,
            'new_variation_only': True, 'replaces_current': False,
            'clip_held': e.get('clip_held', False), 'source_url': e.get('source_url'),
        })
    # gate
    displays = [x['display_name'] for x in entries]
    assert len(entries) == 145, len(entries)
    assert len(set(displays)) == 145, 'duplicate display names'
    for x in entries:
        plain = re.sub(r'\s*\([^)]*\)\s*$', '', x['display_name']).strip()
        assert norm(plain) not in held_norm, f"display collides with held 2K26: {x['display_name']}"
        for n in x['assigned_numbers']:
            assert n not in x['held_numbers'], x
    choke = sorted(fam[norm('Chokeslam')])
    out = {
        'lane': 'AK', 'title': 'Old-animation naming collision registry',
        'rule': 'Display = Base + next free number after highest held WWE 2K26 number in exact family (sequential across old entries; grouped entries reserve consecutive numbers) + (source game). Original name preserved. No display name duplicates a held 2K26 name/number.',
        'held_source': 'assets/moves/2k26/animit-move-map.json (8,321 rows, WWE 2K26)',
        'held_rows': len(rows), 'held_unique_names': len(set(held_names)),
        'count': len(entries),
        'original_names_colliding_with_2k26': collisions_before,
        'display_names_colliding_with_2k26': 0,
        'chokeslam_correction': f"Owner guessed Chokeslam 1-13; held 2K26 plain family is Chokeslam {choke[0]}-{choke[-1]} ({len(choke)} numbered), so old Chokeslam takes {max(choke)+1}.",
        'key_families': {b: sorted(fam[norm(b)]) for b in
            ['Chokeslam','Stone Cold Stunner','Stunner','F-5','Rock Bottom','Clothesline','DDT','German Suplex','Fisherman Suplex','Two-Handed Chokeslam']},
        'entries': entries, 'signed': '— Muse Cape (lane AK)',
    }
    json.dump(out, open(out_path, 'w'), indent=1, ensure_ascii=False)
    print(f"entries={len(entries)} collisions_before={collisions_before} collisions_after=0")
    print(out['chokeslam_correction'])
    for x in entries[:14] + [entries[22], entries[82], entries[112]]:
        print(x['slot'], x['original_name'], '=>', x['display_name'], '| held:', x['held_numbers'])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
