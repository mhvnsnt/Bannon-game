import os, sys, zlib, zipfile, re
root='/home/claude/bclips'
sent=set(l.strip() for l in open('/tmp/sent_paths.txt'))
R='assets/reference/wwe2k26/'
incl=[R+'bf03-jsfb/decoded', R+'bf01-jsfb', R+'create-moveset', R+'arenas', R+'entrances']
for c in ['Arena','Features','Gameplay','StateMachine','Props','Camera','LightShow','CAM','CAC','CAProp','MatchMake','CAS']:
    incl.append(R+'bf03-jsfb/raw/'+c)
incl += ['native','law','moveset-creator/app/data','moveset-creator/app/arena','assets/moves/urban-reign','assets/mdickie_extracted','assets/models/mdickie_bases']
singles=['assets/moves/urban-reign-named-moves.json','assets/moves/mdickie_buckle_moves.json','assets/moves/mdickie_ground_moves.json','assets/moves/mdickie_moves.json','assets/moves/mdickie_weapons.json']
singles += [R+'audience/'+f for f in os.listdir(root+'/'+R+'audience') if f.endswith('.json')]
singles += ['docs/'+f for f in os.listdir(root+'/docs') if os.path.isfile(root+'/docs/'+f)] + ['docs/handoffs/north-star-lane.md']
uire=re.compile(r'/(create|custom|moveset|CAA|Entrance|CAM|CAC|character|attribute|MatchSelectArena|MainMenu|cage|Ladder|submission|PinfallMinigame|tradingblows|MatchRating|Options|Settings|Camera|Light)[^/]*$',re.I)
files=[]
for d in incl:
    for dp,_,fs in os.walk(root+'/'+d):
        for f in fs: files.append(os.path.relpath(os.path.join(dp,f),root))
for dp,_,fs in os.walk(root+'/'+R+'bf03-jsfb/raw/UI'):
    for f in fs:
        p=os.path.relpath(os.path.join(dp,f),root)
        if uire.search('/'+p.split('/')[-1]): files.append(p)
files += [s for s in singles if os.path.exists(root+'/'+s)]
files=sorted(set(f for f in files if f not in sent and '/portraits/' not in f))
LIM=9_600_000
est=[]
for f in files:
    b=open(root+'/'+f,'rb').read()
    est.append((f,min(len(zlib.compress(b,9))+120+len(f)*2, len(b)+120+len(f)*2)))
big=[e for e in est if e[1]>LIM]
print('files',len(files),'est total',sum(e[1] for e in est),'too big',[(b[0],b[1]) for b in big])
out='/mnt/project-files/top-rope-broken-architect/assets/bundles/base2k'
os.makedirs(out,exist_ok=True)
groups=[];cur=[];s=0
for f,e in est:
    if e>LIM: continue
    if s+e>LIM and cur: groups.append(cur);cur=[];s=0
    cur.append(f);s+=e
if cur: groups.append(cur)
if len(sys.argv)>1 and sys.argv[1]=='go':
    for i,g in enumerate(groups,1):
        zp=f'{out}/base2k_{i:02d}.zip'
        with zipfile.ZipFile(zp,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
            for f in g: z.write(root+'/'+f,'bannon/'+f)
        print(zp,os.path.getsize(zp),len(g))
else: print('groups',len(groups))
