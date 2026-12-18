import json,os,sys,subprocess,zipfile,importlib.util,multiprocessing as mp,glob,shutil,time
sp=importlib.util.spec_from_file_location('k','/home/user/bg/top-rope/tools/rig/k26_to_universal.py');K=importlib.util.module_from_spec(sp);sp.loader.exec_module(K)
ids=open('/home/user/work/rest_missing.txt').read().split()
CH=2000; OUT='/home/user/work/rest/out'; os.makedirs(OUT,exist_ok=True)
def conv(p):
    h=os.path.basename(p)[:16].upper()
    try:
        c=K.convert(K.load_raw(p)); d=os.path.dirname(p).replace('/raw','/conv')
        json.dump(c,open(f'{d}/{h}.json','w'),separators=(',',':')); return None
    except Exception as e: return (h,repr(e)[:100])
if __name__=='__main__':
    fails=[]
    for b in range(0,len(ids),CH):
        n=1+b//CH; zp=f'{OUT}/anim26_full_{n+14:02d}.zip'
        if os.path.exists(zp): continue
        t=time.time(); raw=f'/tmp/fr/raw{n}'; cv=f'/tmp/fr/conv{n}'
        os.makedirs(raw,exist_ok=True); os.makedirs(cv,exist_ok=True)
        lst='\n'.join(f'assets/moves/2k26/clips-animit/{i}.json' for i in ids[b:b+CH])
        subprocess.run(f"cd {raw} && xargs -P 64 -I{{}} sh -c 'curl -sf --retry 3 -o \"$(basename {{}})\" \"https://raw.githubusercontent.com/mhvnsnt/Bannon/main/{{}}\" || echo FAIL {{}}'",input=lst,text=True,shell=True)
        with mp.Pool(4) as pool: r=pool.map(conv,sorted(glob.glob(raw+'/*.json')),chunksize=20)
        f=[x for x in r if x]; fails+=f
        with zipfile.ZipFile(zp+'.tmp','w',zipfile.ZIP_DEFLATED) as z:
            for p in sorted(glob.glob(cv+'/*.json')): z.write(p,'anim26/'+os.path.basename(p))
        os.rename(zp+'.tmp',zp); shutil.rmtree(raw); shutil.rmtree(cv)
        print(n, len(ids[b:b+CH]),'ids', len(zipfile.ZipFile(zp).namelist()),'clips', len(f),'fails', round(os.path.getsize(zp)/1e6,1),'MB', round(time.time()-t),'s',flush=True)
    json.dump(fails,open(OUT+'/fails.json','w')); print('DONE',len(fails),'fails')
