#!/usr/bin/env python3
"""Lane R wire100 resume gate: held systems wired, honest denominators. — Muse Cape"""
import json,os,sys
root=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def load(p): return json.load(open(os.path.join(root,p)))
a=load("assets/data/wire100_resume.json"); z=load("assets/data/zoning_anim_wiring.json")
c=load("assets/data/controls_input_map.json"); w=load("assets/data/weapon_anim_wiring.json")
checks={}
checks["zoning_edges_15"]=len(z["edges"])==15
checks["zoning_all_wired"]=all(v["kind"].startswith("dedicated-held") for v in z["edges"].values())
checks["zoning_decoded_paths_exist"]=all(os.path.exists(os.path.join(root,v["clip"]["path"])) for v in z["edges"].values() if (v.get("clip") or {}).get("path"))
checks["weapon_edge_refs_laneO"]=z["edges"]["weapon_strike"]["clip"]["clip_hash"]==w["weapon_strike_wiring"]["15030"]["primary_clip"]["hash"]
checks["controls_positions"]=len(c["positions"])>=10 and "apex_lift_stick" in c["controls"] and len(c["controls"]["buttons"])==6
checks["systems_proofs_present"]=all(s["proof_present"] for s in a["systems"])
checks["hidden_counted"]=a["hidden_audit"]["hidden_paths"]>=100
checks["not_claiming_extraction_100"]=a["wiring_complete_extraction"] is False and a["denominators"]["bakedfile01_42"]==[0,42]
out={"pass":all(checks.values()),"checks":checks,"signed":"— Muse Cape (lane R)"}
print(json.dumps(out,indent=1)); sys.exit(0 if out["pass"] else 1)
