#!/usr/bin/env python3
"""Gate: comm-labels.json <-> BANNON_AUDIO_2K26 pools/contexts.

Generic any match; title ONLY title matches; specific ONLY proven
match-type/team/superstar/event context; unclear comm_10/12 quarantined.
Extracts the pure context block from the shipped module and runs it in node.
"""
import json, re, subprocess, sys, pathlib, tempfile
root = pathlib.Path(__file__).resolve().parents[2]
labels = json.load(open(root/'assets/audio/2k26/comm-labels.json'))
js = open(root/'src/modules/BANNON_ARENA_2K26.js').read()
fails = []
def pool(name):
    m = re.search(name + r'\s*=\s*\[([0-9,]+)\]', js); assert m, name
    return [int(x) for x in m.group(1).split(',')]
generic, title, quarantined = pool('COMM_GENERIC'), pool('COMM_TITLE'), pool('COMM_QUARANTINED')
m = re.search(r'var COMM_SPECIFIC = \{(.*?)\n  \};', js, re.S); assert m, 'COMM_SPECIFIC'
specific = {k: [int(x) for x in v.split(',')] for k, v in re.findall(r'(\w+):\[([0-9,]+)\]', m.group(1))}
by = {c['clip']: c for c in labels['clips']}
for i in generic:
    if by[f'comm_{i}']['pool'] != 'generic': fails.append(f'comm_{i} generic pool, labeled {by[f"comm_{i}"]["pool"]}')
for i in title:
    if by[f'comm_{i}']['pool'] != 'title': fails.append(f'comm_{i} title pool, labeled {by[f"comm_{i}"]["pool"]}')
seen = {}
for ctx, idxs in specific.items():
    for i in idxs:
        c = by[f'comm_{i}']
        if c['pool'] != 'specific': fails.append(f'comm_{i} in {ctx} but labeled {c["pool"]}')
        if c.get('context') != ctx: fails.append(f'comm_{i} context label {c.get("context")} != {ctx}')
        if i in seen: fails.append(f'comm_{i} in two contexts {seen[i]} + {ctx}')
        seen[i] = ctx
for c in labels['clips']:
    i = int(c['clip'].split('_')[1])
    if c['pool'] == 'title' and i not in title: fails.append(f"{c['clip']} title-labeled not in COMM_TITLE")
    if c['pool'] == 'specific' and i in generic + title: fails.append(f"{c['clip']} specific in random pool")
    if c['pool'] == 'specific' and i not in seen and i not in quarantined:
        fails.append(f"{c['clip']} specific neither context-wired nor quarantined")
    if not c['transcript']: fails.append(f"{c['clip']} no transcript")
for i in quarantined:
    if by[f'comm_{i}'].get('quarantine_reason') is None: fails.append(f'comm_{i} quarantined without reason')
    if i in seen or i in generic or i in title: fails.append(f'comm_{i} quarantined but in a pool')
if 'isTitleMatch' not in js or 'activeCommIndices(commContextNow(), isTitleMatch())' not in js:
    fails.append('title/context gating code missing')
# shipped copies carry the identical module block
mod_start = js.index('  // COMM_CONTEXT_PURE_START'); mod_end = js.index('  // COMM_CONTEXT_PURE_END')
pure = js[mod_start:mod_end]
for rel in ['BANNON_v150.html', 'index.html', 'public/index.html']:
    s = open(root/rel).read()
    if pure not in s: fails.append(f'{rel} missing identical comm-context block')
# live-run the pure logic in node
test = pure + r'''
function eq(a,b,msg){ if (JSON.stringify(a)!==JSON.stringify(b)) throw new Error(msg+' got '+JSON.stringify(a)+' want '+JSON.stringify(b)); }
function has(idx,i,msg){ if (idx.indexOf(i)<0) throw new Error(msg+' missing '+i+' in '+idx); }
function hasnt(idx,i,msg){ if (idx.indexOf(i)>=0) throw new Error(msg+' must not contain '+i+' in '+idx); }
var normal = activeCommIndices(detectCommContexts({matchType:'normal',p1Name:'BANNON',p2Name:'VIPER'},{}), false);
eq(normal, COMM_GENERIC, 'normal match = generic only');
var titleIdx = activeCommIndices(detectCommContexts({matchType:'normal'},{}), true);
COMM_TITLE.forEach(function(i){ has(titleIdx,i,'title match'); });
var cage = activeCommIndices(detectCommContexts({matchType:'steel_cage'},{}), false);
has(cage,7,'cage'); hasnt(cage,34,'cage'); hasnt(cage,19,'cage non-title');
var chamber = activeCommIndices(detectCommContexts({matchType2k26:'elimination_chamber'},{}), false);
has(chamber,34,'chamber'); hasnt(chamber,7,'chamber');
var iron = activeCommIndices(detectCommContexts({matchTypeName:'Iron Man'},{}), false);
has(iron,35,'iron man');
var triple = activeCommIndices(detectCommContexts({matchType:'triple_threat'},{}), false);
has(triple,32,'triple threat');
var mixed = activeCommIndices(detectCommContexts({matchType:'mixed_tag'},{}), false);
has(mixed,4,'mixed tag'); has(mixed,36,'mixed tag team momentum');
var nodq = activeCommIndices(detectCommContexts({matchType:'no_disqualification'},{}), false);
has(nodq,8,'no DQ');
var eight = activeCommIndices(detectCommContexts({participantCount:8},{}), false);
has(eight,5,'eight superstar');
var named = activeCommIndices(detectCommContexts({matchType:'tag_team',teams:['Fraxiom','Alpha Academy']},{}), false);
has(named,25,'fraxiom'); has(named,27,'alpha academy'); has(named,36,'tag momentum');
hasnt(named,26,'fatal influence absent');
var pair = activeCommIndices(detectCommContexts({participants:['Asuka','Kyrie Sane','Otis','Dominik Mysterio']},{}), false);
has(pair,28,'asuka kyrie'); has(pair,37,'otis dom');
var solo = activeCommIndices(detectCommContexts({p1Name:'Brock Lesnar',p2Name:'Kevin Nash'},{}), false);
has(solo,39,'brock'); has(solo,42,'nash'); hasnt(solo,36,'singles no team momentum');
var evt = activeCommIndices(detectCommContexts({matchType:'normal'},{invasion:true,tag_made:true}), false);
has(evt,47,'invasion event'); has(evt,16,'tag made event');
var roll = activeCommIndices(detectCommContexts({p1Name:'Seth Rollins',moveName:'Skywalker'},{}), false);
has(roll,11,'rollins skywalker');
var rollNoMove = activeCommIndices(detectCommContexts({p1Name:'Seth Rollins'},{}), false);
hasnt(rollNoMove,11,'rollins without skywalker');
[normal,titleIdx,cage,chamber,iron,triple,mixed,nodq,eight,named,pair,solo,evt,roll].forEach(function(idx){
  hasnt(idx,10,'quarantined unclear'); hasnt(idx,12,'quarantined unclear');
});
console.log('node context tests PASS');
'''
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
    f.write(test); tmp = f.name
r = subprocess.run(['node', tmp], capture_output=True, text=True)
print(r.stdout.strip() or r.stderr.strip())
if r.returncode != 0: fails.append('node context tests failed')
print('generic', generic); print('title-only', title)
print('specific contexts', len(specific), 'clips', sum(len(v) for v in specific.values()))
print('quarantined unclear', quarantined)
print('FAIL', fails) if fails else print('COMM LABEL GATE PASS: generic any, title title-only, specific context-only, unclear quarantined')
sys.exit(1 if fails else 0)
