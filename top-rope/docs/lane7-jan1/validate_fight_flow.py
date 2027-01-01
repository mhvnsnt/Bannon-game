#!/usr/bin/env python3
"""Lane7 anti-randomness gate checker — Muse Fringe.
Usage: validate_fight_flow.py [pack_dir]
Checks spec integrity + simulates gate decisions (G1/G2/G6/G8).
Exit 0 = PASS. Savi: wire can_fire() equivalent in engine dispatch + CPU pick.
"""
import json,os,sys
D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(os.path.abspath(__file__))
g=json.load(open(os.path.join(D,"state_graph.json")))
states={s["id"] for s in g["states"]}; trans=g["transitions"]
fails=[]
for t in trans:
    if t["from"] not in states or t["to"] not in states: fails.append(f"bad transition {t}")
    if not t["guards"]: fails.append(f"unguarded transition {t['from']}->{t['to']}")
    if not t["source"]: fails.append(f"unsourced transition {t['from']}->{t['to']}")
for s in g["states"]:
    if not s["source"]: fails.append(f"unsourced state {s['id']}")
reachable={t["to"] for t in trans}|{"ENTRANCE"}
for s in states-reachable: fails.append(f"unreachable state {s}")
# every state must have an exit except FINISH
exits={t["from"] for t in trans}
for s in states-exits-{"FINISH"}: fails.append(f"dead-end state {s}")

LOCKED={"LIFT","DELIVER","SELL_STAND","DOWN_SELL","GETUP","PIN_ATTACKER","PIN_DEFENDER","SUB_ATTACKER","SUB_DEFENDER"}
VALID_TARGET={"STRIKE":{"IDLE","WALK","RUN","GROGGY","CORNER_LEAN","ROPE_LEAN","DOWN_FACEUP","DOWN_FACEDOWN","DOWN_SELL"},
 "GRAPPLE_FRONT":{"IDLE","WALK","GROGGY","CORNER_LEAN","ROPE_LEAN"},
 "GRAPPLE_BACK":{"IDLE","WALK","GROGGY"}}
def can_fire(attacker_state,action,opponent_state,paired_bound,range_ok,facing_ok,zone_ok):
    """G1 state, G2 opponent-state, G3 pairing, G4 range/facing, G5 zone, G6 phase lock."""
    if attacker_state in LOCKED: return False,"G6 phase lock"
    if not any(t["from"]==attacker_state and t["to"]==action for t in trans): return False,"G1 no transition"
    if action in VALID_TARGET and opponent_state not in VALID_TARGET[action]: return False,"G2 opponent state"
    if action in ("GRAPPLE_FRONT","GRAPPLE_BACK","LIFT","DELIVER") and not paired_bound: return False,"G3 pairing unbound"
    if not range_ok or not facing_ok: return False,"G4 range/facing"
    if not zone_ok: return False,"G5 zone"
    return True,"ok"

tests=[ # (atk,action,opp,paired,range,facing,zone,expect)
 ("IDLE","GRAPPLE_FRONT","IDLE",True,True,True,True,True),
 ("IDLE","GRAPPLE_FRONT","DOWN_FACEUP",True,True,True,True,False),   # grapple downed man = random
 ("DOWN_SELL","STRIKE","IDLE",True,True,True,True,False),            # move while down
 ("IDLE","STRIKE","PIN_DEFENDER",True,True,True,True,False),         # strike through pin
 ("IDLE","GRAPPLE_FRONT","IDLE",False,True,True,True,False),         # unpaired grapple
 ("IDLE","STRIKE","IDLE",True,False,True,True,False),                # out of range hit
 ("LIFT","STRIKE","IDLE",True,True,True,True,False),                 # interrupt own lift
 ("GROGGY","GRAPPLE_FRONT","IDLE",True,True,True,True,False),        # groggy man grapples
 ("RUN","STRIKE","IDLE",True,True,True,True,True),
 ("IDLE","BLOCK","STRIKE",True,True,True,True,True),
]
for atk,act,opp,p,r,f,z,exp in tests:
    ok,why=can_fire(atk,act,opp,p,r,f,z)
    print(f"{'PASS' if ok==exp else 'FAIL'} {atk}->{act} vs {opp}: fire={ok} ({why})")
    if ok!=exp: fails.append(f"gate test {atk}->{act} vs {opp}")
print(f"states={len(states)} transitions={len(trans)} gate_tests={len(tests)}")
print("RESULT:", "FAIL "+str(fails) if fails else "PASS all spec + gate checks")
sys.exit(1 if fails else 0)
