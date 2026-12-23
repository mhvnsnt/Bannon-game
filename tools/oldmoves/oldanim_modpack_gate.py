import json,sys,os
r=json.load(open("assets/data/oldanim_modpack_registry.json")); e=r["entries"]
checks=[len(e)==145,all(x["acquisition_route"] for x in e),all(x["wired_slot"] for x in e),
 all(not x["replaces_current"] for x in e),len(r["packs"])>=5,
 all(p["thread"].startswith("http") and p["blocker"] for p in r["packs"]),
 os.path.exists("docs/OLDANIM_145_LIST.md"),os.path.exists("docs/EVIDENCE_INDEX.md"),
 "copyrighted" in r["legal_note"]]
print(f"modpack gate {sum(checks)}/{len(checks)} entries={len(e)} routes={r['route_counts']}")
sys.exit(0 if all(checks) else 1)
# — Muse Cape (lane AH)
