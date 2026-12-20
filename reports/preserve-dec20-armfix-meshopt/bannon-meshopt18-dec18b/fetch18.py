import subprocess,os,concurrent.futures
models=[("KIKO_TANAKA","kiko_tanaka/kiko_tanaka_attire02",26889304),("VAIN_ABEL","vain_abel/vain_abel_attire01",30311780),("BUFFALO_BILL","buffalo_bill/buffalo_bill_attire03",30775312),("PANTERA","pantera/pantera_attire03",32615156),("YUKIHYO","yukihyo/yukihyo_attire01",33125912),("KING_TYRANT","king_tyrant/king_tyrant_attire01",25398208),("STAR","star/star_attire01",26151176),("KRONOS","kronos/kronos_attire01",17455792),("THEORY","theory/theory_attire01_rigged",31377772),("KINPO","kinpo/kinpo_attire01",18384168),("DOC_FRANK","doc_frank/doc_frank_attire02",29431304),("KEVIN","kevin/kevin_attire01",23796696),("CORNERSTONE","cornerstone/cornerstone_attire01",29112760),("PURPLE_RAIN","purple_rain/purple_rain_attire01",17068212),("SCIMITAR","scimitar/scimitar_attire01",19132660),("SILVERTONGUE","silvertongue/silvertongue_attire01",25320732),("SKULL","skull/skull_attire01",22711712),("ZUI","zui/zui_attire01",31721680)]
def fetch(m):
    k,p,want=m; u=f"assets/characters/{p}.glb"; dest=f"src/{u}"
    if os.path.exists(dest) and os.path.getsize(dest)==want: return k,"cached"
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    with open(dest,"wb") as fh:
        r=subprocess.run(["gh","api","-H","Accept: application/vnd.github.raw",f"repos/mhvnsnt/Bannon/contents/{u}"],stdout=fh,stderr=subprocess.PIPE)
    return k,f"rc={r.returncode} size={os.path.getsize(dest)} want={want} {r.stderr.decode()[:120]}"
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    for res in ex.map(fetch,models): print(res,flush=True)
