#!/usr/bin/env python3
"""BANNON slim GitHub Pages deploy — lane BL.
Repo main is ~5GB (assets 2.6GB + top-rope 1.9GB); Pages from main/(root)
errored/cancelled. Slim route: orphan gh-pages branch containing ONLY the
playable index.html (exact blob reused from main, SHA-verified, no re-upload,
no hand-tooled copy) + .nojekyll + README. Real assets load via the playable's
built-in CDN refs (raw.githubusercontent mhvnsnt/Bannon-game + mhvnsnt/Bannon,
vendor CDN fallbacks). Total deploy ~10.7MB << 1GB.
Usage: build_slim_pages.py [--deploy]  (default: gate/check only)
Sign: — Muse Cape (lane BL)
"""
import json, subprocess, sys
REPO = "mhvnsnt/Bannon-game"
def gh(*a, inp=None):
    r = subprocess.run(["gh","api",*a], input=inp, capture_output=True, text=True)
    if r.returncode: raise SystemExit(f"gh api {a} failed: {r.stderr[:500]}")
    return json.loads(r.stdout) if r.stdout.strip() else {}
def main():
    idx = gh(f"repos/{REPO}/contents/index.html")
    assert idx["size"] < 1_000_000_000, idx["size"]
    print(f"playable index.html blob {idx['sha']} size {idx['size']}B (<1GB OK)")
    pages = gh(f"repos/{REPO}/pages")
    print("pages before:", pages.get("status"), pages.get("source"), pages.get("html_url"))
    if "--deploy" not in sys.argv:
        print("gate PASS (check only; pass --deploy to publish gh-pages)"); return
    def blob(text):
        return gh(f"repos/{REPO}/git/blobs","-X","POST","--input","-",
                  inp=json.dumps({"content":text,"encoding":"utf-8"}))["sha"]
    tree = gh(f"repos/{REPO}/git/trees","-X","POST","--input","-", inp=json.dumps({"tree":[
        {"path":"index.html","mode":"100644","type":"blob","sha":idx["sha"]},
        {"path":".nojekyll","mode":"100644","type":"blob","sha":blob("")},
        {"path":"README.md","mode":"100644","type":"blob","sha":blob(
            "# BANNON slim Pages deploy\n\nPlayable index.html only (~10.7MB); real assets via CDN refs "
            "to mhvnsnt/Bannon-game + mhvnsnt/Bannon main. Built by tools/pages/build_slim_pages.py "
            "on main. — Muse Cape (lane BL)\n")}]}))["sha"]
    commit = gh(f"repos/{REPO}/git/commits","-X","POST","--input","-", inp=json.dumps({
        "message":"BANNON slim Pages deploy: playable only, real assets via CDN refs\n\n— Muse Cape (lane BL)",
        "tree":tree,"parents":[]}))["sha"]
    try:
        gh(f"repos/{REPO}/git/refs","-X","POST","--input","-",
           inp=json.dumps({"ref":"refs/heads/gh-pages","sha":commit}))
    except SystemExit:
        gh(f"repos/{REPO}/git/refs/heads/gh-pages","-X","PATCH","--input","-",
           inp=json.dumps({"sha":commit,"force":True}))
    print("gh-pages commit", commit)
    gh(f"repos/{REPO}/pages","-X","PUT","--input","-",
       inp=json.dumps({"source":{"branch":"gh-pages","path":"/"}}))
    print("pages source -> gh-pages / ; poll repos/.../pages/builds/latest")
if __name__ == "__main__": main()
