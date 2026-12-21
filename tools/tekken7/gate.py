#!/usr/bin/env python3
"""Tekken7 wiring gate: registry/decode PASS, playable honestly FAIL until retarget proven."""
import json,os,sys
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
reg=json.load(open(f"{R}/assets/data/tekken7/registry.json")); inv=json.load(open(f"{R}/assets/data/tekken7/inventory.json"))
clip=json.load(open(f"{R}/assets/data/tekken7/king_clipmap.json")); mv=clip['moves']; fails=[]
def c(n,ok,d=""):
    print(f"{'PASS' if ok else 'FAIL'} {n} {d}")
    if not ok: fails.append(n)
c("moves_total",len(mv)==reg['counts']['moves_total']==2787)
c("decode_errors_zero",clip['decode_errors']==0)
c("decoded_rows",sum(1 for m in mv if m.get('fmt'))==2665)
c("inline_blocked_named",sum(1 for m in mv if m['bank']=='inline')==122)
c("damage_rows",sum(1 for m in mv if m['damage']>0)==552)
c("file_given_names",all(m.get('move') and m.get('anim') for m in mv))
c("inventory_banks",inv['game_reverse_engineering']['mothead']['rotsm_arc']==58)
c("decoder_present",os.path.exists(f"{R}/tools/tekken7/t7_anim64.py") and os.path.exists(f"{R}/tools/tekken7/t7_clipmap.py"))
c("playable_not_faked",reg['playable_in_bannon'] is False,"retarget/bone-map gate not yet passed - honest FAIL for playable")
print("PLAYABLE: FAIL (honest) -",reg['playable_blocker'])
sys.exit(1 if fails else 0)
