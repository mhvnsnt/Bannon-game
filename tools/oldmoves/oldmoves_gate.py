import json,sys
r=json.load(open("assets/data/oldmoves_stunners_registry.json")) if len(sys.argv)<2 else json.load(open(sys.argv[1]))
checks=[r["current_counts"]["stunner"]==16,r["current_counts"]["rock_bottom"]==4,len(r["old_variations"])>=10,all(v["clip_held"] is False for v in r["old_variations"]),len(set(v["bannon_slot"] for v in r["old_variations"]))==len(r["old_variations"]),"never replace" in r["rule"],len(r["sources"])>=2,len(r["missing_exact"])>=2]
print("PASS" if all(checks) else "FAIL",sum(checks),"/",len(checks));sys.exit(0 if all(checks) else 1)
