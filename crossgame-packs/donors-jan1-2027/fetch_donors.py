#!/usr/bin/env python3
"""Attach-ready donor pull for Top Rope (Muse Fringe, Jan 1 2027).
Clones pinned upstream tools and sparse-pulls held owner-repo subsets into
./donors-attach/, verifying HEAD SHAs from registry.json. Downloads only;
never builds/runs donor code. Usage: python3 fetch_donors.py [tool-substring ...]
"""
import json,os,subprocess,sys
reg=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"registry.json")))
out=os.path.join(os.getcwd(),"donors-attach"); os.makedirs(out,exist_ok=True)
want=[a.lower() for a in sys.argv[1:]]
for repo,meta in reg["upstream_tools_pinned"].items():
    if want and not any(w in repo.lower() for w in want): continue
    dest=os.path.join(out,repo.split("/")[1])
    if not os.path.exists(dest):
        subprocess.run(["git","clone","--filter=blob:none",f"https://github.com/{repo}.git",dest],check=True)
    head=subprocess.check_output(["git","-C",dest,"rev-parse","HEAD"],text=True).strip()
    print(repo,"HEAD",head[:10],"pinned",meta["head"][:10],"MATCH" if head==meta["head"] else "MOVED-UPSTREAM (re-pin before use)")
# Held owner subsets (private repo, owner auth): sparse, blob-filtered.
subsets=["urban-reign-recomp","tkmovesets","mkoasm","defjam-modding-tools","def-jam-vendetta-recomp","defjam-ffny-recomp","fmodel","cue4parse"]
dest=os.path.join(out,"game-reverse-engineering")
if not want or any(w in "owner-held" for w in want):
    if not os.path.exists(dest):
        subprocess.run(["git","clone","--filter=blob:none","--no-checkout","--depth","1","https://github.com/mhvnsnt/game-reverse-engineering.git",dest],check=True)
        subprocess.run(["git","-C",dest,"sparse-checkout","init","--cone"],check=True)
        subprocess.run(["git","-C",dest,"sparse-checkout","set"]+[f"decomp-recomp/{s}" for s in subsets],check=True)
        subprocess.run(["git","-C",dest,"checkout"],check=True)
    print("owner-held subsets:",", ".join(subsets))
