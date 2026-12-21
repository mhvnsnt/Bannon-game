#!/usr/bin/env python3
"""Gate for the full-inventory registry: counts, category separation, no dupes.
Run: python3 docs/evidence/full-inventory-dec21/validate_registry.py
Exit 0 = PASS. UNKNOWN is never PASS: any missing field fails loud."""
import json, pathlib, sys
HERE = pathlib.Path(__file__).parent
def load(n): return json.loads((HERE/n).read_text())
man, steam = load("manifest.json"), load("steam.json")
xb, repo, queue = load("xbox-and-physical.json"), load("repo-implied.json"), load("wiring-queue.json")
fails = []
def chk(cond, msg):
    if not cond: fails.append(msg)
chk(len(steam) == man["counts"]["steam_records"] == 91, f"steam count {len(steam)}")
chk(len(xb["xbox"]) == 6, "xbox count")
chk(len(xb["physical_mentioned"]) == 3, "physical count")
chk(len(repo) == 15, "repo-implied count")
titles = [r["title"] for r in steam]
chk(len(set(titles)) == len(titles), "duplicate steam titles")
for r in steam + xb["xbox"] + xb["physical_mentioned"] + repo:
    for f in ("title","category","bannon_need","held","missing","fetch_route","wiring_target"):
        chk(bool(r.get(f)), f"{r.get('title')}: missing {f}")
    chk("password" not in json.dumps(r).lower() or "no passwords" in json.dumps(r).lower(),
        f"{r['title']}: credential leak check")
# repo-implied must never claim verified ownership
for r in repo:
    chk(r["category"] == "repo_implied_not_ownership_proof", f"{r['title']} category")
# wiring queue sorted, real targets only
chk([q["priority"] for q in queue] == sorted(q["priority"] for q in queue), "queue order")
chk(all(q["wiring_target"] != "none" for q in queue), "queue target")
chk(len(man["browser_inventory_still_needed"]) == 5, "browser ask list")
if fails:
    print("FAIL"); [print(" -", f) for f in fails]; sys.exit(1)
print(f"PASS steam={len(steam)} xbox={len(xb['xbox'])} physical={len(xb['physical_mentioned'])} "
      f"repo_implied={len(repo)} wiring_queue={len(queue)}")
