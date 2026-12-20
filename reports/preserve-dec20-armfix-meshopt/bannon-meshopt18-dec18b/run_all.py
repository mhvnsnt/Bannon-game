#!/usr/bin/env python3
import subprocess,os,json,sys,hashlib
MODELS=[("KIKO_TANAKA","kiko_tanaka","kiko_tanaka_attire02",26889304),("VAIN_ABEL","vain_abel","vain_abel_attire01",30311780),("BUFFALO_BILL","buffalo_bill","buffalo_bill_attire03",30775312),("PANTERA","pantera","pantera_attire03",32615156),("YUKIHYO","yukihyo","yukihyo_attire01",33125912),("KING_TYRANT","king_tyrant","king_tyrant_attire01",25398208),("STAR","star","star_attire01",26151176),("KRONOS","kronos","kronos_attire01",17455792),("THEORY","theory","theory_attire01_rigged",31377772),("KINPO","kinpo","kinpo_attire01",18384168),("DOC_FRANK","doc_frank","doc_frank_attire02",29431304),("KEVIN","kevin","kevin_attire01",23796696),("CORNERSTONE","cornerstone","cornerstone_attire01",29112760),("PURPLE_RAIN","purple_rain","purple_rain_attire01",17068212),("SCIMITAR","scimitar","scimitar_attire01",19132660),("SILVERTONGUE","silvertongue","silvertongue_attire01",25320732),("SKULL","skull","skull_attire01",22711712),("ZUI","zui","zui_attire01",31721680)]
TPL='repo/assets/characters/bannon/bannon_2k26rig.glb'
TARGET_TRIS=60000; ERROR=0.01
def run(cmd):
    r=subprocess.run(cmd,capture_output=True,text=True)
    return r
results={}
if os.path.exists('results.json'): results=json.load(open('results.json'))
only=sys.argv[1:] or None
for key,slug,name,want in MODELS:
    if only and key not in only: continue
    src=f'src/assets/characters/{slug}/{name}.glb'
    if not os.path.exists(src) or os.path.getsize(src)!=want:
        print(key,'SRC INCOMPLETE',os.path.getsize(src) if os.path.exists(src) else None,want,flush=True); continue
    rec={'key':key,'slug':slug,'src':f'assets/characters/{slug}/{name}.glb','srcBytes':want,
         'out':f'assets/characters/{slug}/{name}_2k26rig.glb'}
    try:
        os.makedirs('decoded',exist_ok=True); os.makedirs('decimated',exist_ok=True)
        os.makedirs(f'out/assets/characters/{slug}',exist_ok=True)
        r=run(['node','decode_meshopt.mjs',src,f'decoded/{name}.glb']); assert r.returncode==0,r.stdout+r.stderr
        rec['decode']=json.loads(r.stdout.strip().splitlines()[-1])
        r=subprocess.run(['python3','decimate.py',f'decoded/{name}.glb',f'decimated/{name}.glb',str(TARGET_TRIS),str(ERROR)],capture_output=True,text=True,env={**os.environ,'FLAGS':'Permissive'})
        assert r.returncode==0,r.stdout+r.stderr
        rec['decimate']=json.loads(r.stdout.strip().splitlines()[-1])
        r=run(['python3','prealign.py',f'decimated/{name}.glb',f'decimated/{name}_aligned.glb'])
        assert r.returncode==0,r.stdout+r.stderr
        rec['prealign']=json.loads(r.stdout.strip().splitlines()[-1])
        outp=f'out/assets/characters/{slug}/{name}_2k26rig.glb'
        r=run(['python3','repo/tools/model_diag/reskin_universal.py',f'decimated/{name}_aligned.glb',TPL,outp])
        assert r.returncode==0,r.stdout+r.stderr
        rec['reskin']=json.loads(r.stdout.strip().splitlines()[-1])
        r=run(['node','repo/tools/harness/model_cleanliness_gate.cjs',outp])
        rec['gateRc']=r.returncode; rec['gate']=r.stdout.strip()
        rec['outBytes']=os.path.getsize(outp)
        rec['sha256']=hashlib.sha256(open(outp,'rb').read()).hexdigest()
        print(key,'verts',rec['decimate']['prims'][0]['inVerts'],'->',rec['reskin']['verts'],
              'tris',rec['decimate']['prims'][0]['outTris'],'err',round(rec['decimate']['prims'][0]['simplifyError'],5),
              'rot',rec['prealign']['rotated'],'gate',r.returncode,rec['gate'].splitlines()[0][:120],flush=True)
    except Exception as e:
        rec['error']=str(e)[-500:]; print(key,'FAIL',rec['error'],flush=True)
    results[key]=rec
    json.dump(results,open('results.json','w'),indent=1)
print('done',len(results))
