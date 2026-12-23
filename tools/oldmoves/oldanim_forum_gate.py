import json,sys
r=json.load(open("assets/data/oldanim_forum_registry.json")); e=r["entries"]
checks=[r["count"]==len(e)>=140,all(x["source_url"].startswith("http") for x in e),
 all(x["new_variation_only"] and not x["replaces_current"] for x in e),
 all(x["port_source_game"] and x["removed"] for x in e),
 sum(1 for x in e if x["exact_motion_id"])>=2,
 all(x["exact_motion_id"] or "do not guess" in x["id_status"] for x in e),
 any("Stunner" in x["name"] for x in e),any("F-5" in x["name"] for x in e),
 any("SVR" in x["port_source_game"]+x["note"] for x in e)]
print(f"oldanim forum gate {sum(checks)}/{len(checks)} entries={len(e)}")
sys.exit(0 if all(checks) else 1)
# — Muse Cape (lane AF)
