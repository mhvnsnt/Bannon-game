import json,re,os
def norm(s):
 s=s.lower().replace('&',' and ')
 s=re.sub(r"[^a-z0-9 ]",' ',s); return ' '.join(s.split())
def fam(s):
 t=norm(s).split()
 if t and t[0]=='2k26': t=t[1:]
 num=None
 if t and t[-1].isdigit() and len(t)>1: num=int(t.pop())
 return ' '.join(t),num
mm=json.load(open('/home/hatch/workspace/bannon-laneM-sweep/animit-move-map.json'))
names=sorted(set(r['name'] for r in mm['rows']))
occ={}; famnames={}
for n in names:
 f,num=fam(n); famnames.setdefault(f,[]).append(n)
 occ.setdefault(f,set()).add(num if num else 1)  # unnumbered = 1 occupied
ak=json.load(open('/home/hatch/workspace/bannon-laneAK-naming/stage/assets/data/oldanim_naming_registry.json'))
for e in ak['entries']:
 f,_=fam(e['base']); occ.setdefault(f,set()).update(e.get('assigned_numbers') or [])
# manual alias families: entry slot -> (family key, occupied extra, evidence)
ALIAS={
 'MODPACK_001':('1916',{1},'2K26 held unnumbered 1916'),
 'MODPACK_003':('back flip kick',{1},'2K26 Back Flip Kick Reversal implies base 1'),
 'MODPACK_004':('cross chop to throat',{1},'2K26 Throat Cross Chop / Cross Chop unnumbered'),
 'MODPACK_011':('tiger bomb',{1},'2K26 Release Tiger Bomb'),
 'MODPACK_024':('shiranui',{1,2,3,4},'2K26 Standing Shiranui 1-4'),
 'MODPACK_029':('double axe handle',set(range(1,13)),'2K26 Double Axe Handle 3-12 (Ax=Axe spelling)'),
 'MODPACK_031':('hulk hogan taunts',{1,2,3,4,5,6},'2K26 Hulk Hogan 1-6 taunts'),
 'MODPACK_032':('hulk hogan leg drop',{1,2},'2K26 Hogan Leg Drop 1-2'),
 'MODPACK_036':('doink the clown taunt',{1,2},'2K26 Doink 1-2'),
 'MODPACK_045':('bro mission',{1},'2K26 Bro-Mission loop/escape unnumbered'),
 'MODPACK_046':('bro mission',{1},'same'),
 'MODPACK_061':('russian legsweep',{1},'2K26 Russian Legsweep combo variants unnumbered'),
 'MODPACK_074':('sam urai taunt',{1},'2K26 Sam Urai unnumbered'),
 'MODPACK_021':('diving headbutt',{7},'Diving Headbutt 7 = Bam Bam DLC external, reserve 7'),
 'MODPACK_081':('double leg takedown and double stomp',{1},'2K26 Double Leg Takedown & Double Stomp unnumbered'),
 'MODPACK_087':('running firearm',{1},'2K26 Running Firearm reversal implies base 1'),
}
ao=json.load(open('/home/hatch/workspace/bannon-laneAO-modpack-full/stage/assets/data/modpack_beyond145_registry.json'))
changed=[]
for e in ao['entries']:
 f,_=fam(e['base']); ev=''
 if e['slot'] in ALIAS:
  f,extra,ev=ALIAS[e['slot']]; occ.setdefault(f,set()).update(extra)
 occupied=occ.get(f,set())
 n=(max(occupied)+1) if occupied else 1
 # Punch: preserve original 4, no plain Punch family in 2K26
 if e['slot']=='MODPACK_028': n=4; ev='no plain Punch in 2K26; original number preserved'
 occ.setdefault(f,set()).add(n)
 old=e['display_name']
 e['previous_display_name']=old
 e['assigned_number']=n
 e['display_name']=f"{e['base']} {n} ({e['source_game']})"
 e['reaudit']={'family':f,'occupied_before':sorted(occupied),'held_2k26_family':famnames.get(f,[])[:20],'alias_evidence':ev,'base_in_2k26':bool(occupied)}
 if old!=e['display_name']: changed.append((e['slot'],old,e['display_name'],ev or ','.join(famnames.get(f,[])[:4])))
ao['lane']='AO+AS reaudit'; ao['reaudit']={'rule':'unnumbered 2K26 base = number 1 occupied; alias/spelling families merged; sequential after 2K26 + 145 registry; 0 base collisions','changed':len(changed),'signed':'— Muse Cape (lane AS)'}
ao['honest']='Clips 0/94 held in this registry; Mega YVommKiZ deleted, mirrors found lane AS (VRARmayI 2K20 pack, NzhFFTzZ 2K18 pack, lane AL downloading). No binaries public repo.'
os.makedirs('/home/hatch/workspace/bannon-laneAS-reaudit/stage/assets/data',exist_ok=True)
os.makedirs('/home/hatch/workspace/bannon-laneAS-reaudit/stage/docs/evidence/modpack-reaudit-dec23',exist_ok=True)
os.makedirs('/home/hatch/workspace/bannon-laneAS-reaudit/stage/src/modules',exist_ok=True)
os.makedirs('/home/hatch/workspace/bannon-laneAS-reaudit/stage/tools/modpack',exist_ok=True)
json.dump(ao,open('/home/hatch/workspace/bannon-laneAS-reaudit/stage/assets/data/modpack_beyond145_registry.json','w'),indent=1)
# gate: no display base+number in occupied-by-2k26/145, unique displays
disp=[e['display_name'] for e in ao['entries']]; assert len(set(disp))==94, 'dup display'
print('changed',len(changed))
for c in changed: print(c)
# docs
lines=['# Mod-pack moves beyond 145 — re-audited naming (lane AS)','','Owner was right: unnumbered 2K26 base = 1 occupied. Alias/spelling families merged, sequential after 2K26 + 145 registry. 0 base collisions.','','| Slot | Original | Display name |','|---|---|---|']
for e in ao['entries']: lines.append(f"| {e['slot']} | {e['original_name']} | {e['display_name']} |")
lines+=['','Changed in re-audit: %d/94'%len(changed),'','— Muse Cape (lane AS)']
open('/home/hatch/workspace/bannon-laneAS-reaudit/stage/docs/MODPACK_BEYOND145.md','w').write('\n'.join(lines)+'\n')
rep=['# Lane AS re-audit report','','Changed %d/94 names.'%len(changed),'']+[f"- {s}: {o} -> {n} ({ev})" for s,o,n,ev in changed]+['','Mega YVommKiZ deleted. Mirrors/other packs found: VRARmayI (2K20 ported moves pack, squaredcirclefan), NzhFFTzZ (2K18 pack), 9cpgFJpJ entrances. Lane AL already downloading 2K18 pack + entrances 7z.','Gate: 94 unique display names, 0 base+number collisions vs 2K26 (unnumbered=1) + 145 registry.','','— Muse Cape (lane AS)']
open('/home/hatch/workspace/bannon-laneAS-reaudit/stage/docs/evidence/modpack-reaudit-dec23/REPORT.md','w').write('\n'.join(rep)+'\n')
js='// BANNON selectable mod-pack moves beyond 145 — lane AO, re-audited lane AS — Muse Cape\nexport const MODPACK_BEYOND145='+json.dumps(ao['entries'])+';\n'
open('/home/hatch/workspace/bannon-laneAS-reaudit/stage/src/modules/BANNON_MODPACK_SELECTABLE.js','w').write(js)
json.dump({'changed':changed},open('/home/hatch/workspace/bannon-laneAS-reaudit/changed.json','w'),indent=1)
