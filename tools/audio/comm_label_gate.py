#!/usr/bin/env python3
"""Gate: comm-labels.json <-> BANNON_AUDIO_2K26 pools. Title lines title-only."""
import json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
labels = json.load(open(root/'assets/audio/2k26/comm-labels.json'))
js = open(root/'src/modules/BANNON_ARENA_2K26.js').read()
def pool(name):
    m = re.search(name + r'\s*=\s*\[([0-9,]+)\]', js); assert m, name
    return [int(x) for x in m.group(1).split(',')]
generic, title = pool('COMM_GENERIC'), pool('COMM_TITLE')
by = {c['clip']: c for c in labels['clips']}
fails = []
for i in generic:
    if by[f'comm_{i}']['pool'] != 'generic': fails.append(f'comm_{i} in generic pool but labeled {by[f"comm_{i}"]["pool"]}')
for i in title:
    if by[f'comm_{i}']['pool'] != 'title': fails.append(f'comm_{i} in title pool but labeled {by[f"comm_{i}"]["pool"]}')
for c in labels['clips']:
    if c['pool'] == 'title' and int(c['clip'].split('_')[1]) not in title: fails.append(f"{c['clip']} title-labeled but not in COMM_TITLE")
    if c['pool'] == 'specific' and int(c['clip'].split('_')[1]) in generic+title: fails.append(f"{c['clip']} specific but in a random pool")
    if not c['transcript']: fails.append(f"{c['clip']} no transcript")
if 'isTitleMatch' not in js or 'COMM_GENERIC.concat(COMM_TITLE)' not in js: fails.append('title gating code missing')
print('generic', generic); print('title-only', title)
print('specific quarantined', sum(1 for c in labels['clips'] if c['pool']=='specific'))
print('FAIL', fails) if fails else print('COMM LABEL GATE PASS: title lines cannot play outside title matches')
sys.exit(1 if fails else 0)
