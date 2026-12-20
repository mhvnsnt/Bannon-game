import subprocess,os,concurrent.futures,time
exec(open('fetch18.py').read().split('def fetch')[0].split('import subprocess,os,concurrent.futures')[1])
def fetch(m):
    k,p,want=m; u=f"assets/characters/{p}.glb"; dest=f"src/{u}"
    for attempt in range(6):
        if os.path.exists(dest) and os.path.getsize(dest)==want: return k,"ok"
        os.makedirs(os.path.dirname(dest),exist_ok=True)
        with open(dest,"wb") as fh:
            r=subprocess.run(["gh","api","-H","Accept: application/vnd.github.raw",f"repos/mhvnsnt/Bannon/contents/{u}"],stdout=fh,stderr=subprocess.PIPE)
        if os.path.getsize(dest)==want: return k,f"ok attempt{attempt}"
        time.sleep(3)
    return k,f"FAIL size={os.path.getsize(dest)} want={want}"
with concurrent.futures.ThreadPoolExecutor(2) as ex:
    for res in ex.map(fetch,models): print(res,flush=True)
