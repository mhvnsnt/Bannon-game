#!/usr/bin/env python3
"""T7->Bannon bone-map gate. Names/chains file-proven; playable stays honest FAIL
until rest-frame delta + per-frame cleanliness/contact/facing gate passes.
— Muse Cape (lane1)"""
import json, os, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bm = json.load(open(f"{R}/assets/data/tekken7/bone_map.json"))
skel = json.load(open(f"{R}/tools/retarget/skeleton_ref_26.json"))
reg = json.load(open(f"{R}/assets/data/tekken7/registry.json"))
fails = []
def c(n, ok, d=""):
    print(f"{'PASS' if ok else 'FAIL'} {n} {d}")
    if not ok: fails.append(n)
m23, w21 = bm["mannequin23_to_bannon"], bm["wh21_to_bannon"]
c("mannequin23_count", len(m23) == 23, str(len(m23)))
c("wh21_count", len(w21) == 21, str(len(w21)))
c("targets_exist_in_skeleton_ref_26", all(v in skel for v in list(m23.values()) + list(w21.values()) if v))
c("only_unmapped_is_scale_group", [k for k, v in m23.items() if v is None] == ["BODY_SCALE__group"] and all(w21.values()))
c("no_duplicate_targets_mannequin", len([v for v in m23.values() if v]) == len(set(v for v in m23.values() if v)))
c("no_duplicate_targets_wh21", len(set(w21.values())) == 21)
def ancestors(j):
    out, p = [], skel[j]["parent"]
    while p: out.append(p); p = skel[p]["parent"]
    return out
# WH21 parent chain: mapped parent must be an ancestor of mapped child in Bannon rig
bad = []
for child, par in bm["wh21_parents"].items():
    if par and w21[par] not in ancestors(w21[child]): bad.append((child, par))
c("wh21_parent_chains_preserved", not bad, str(bad))
# Left/right never cross
cross = [(k, v) for k, v in list(m23.items()) + list(w21.items()) if v and
         ((k.startswith(("L_", "Left")) and v.endswith("_R")) or (k.startswith(("R_", "Right")) and v.endswith("_L")))]
c("left_right_not_crossed", not cross, str(cross))
c("core_chain_present", all(x in w21.values() for x in
  ["J_Hips", "J_Spine1", "J_Chest", "J_Neck", "J_Head"]))
c("playable_not_faked", bm["playable_in_bannon"] is False and reg["playable_in_bannon"] is False,
  "per-frame retarget gate not yet run")
print("PLAYABLE: FAIL (honest) -", bm["playable_blocker"])
print("BONE-MAP GATE:", "FAIL " + ",".join(fails) if fails else "PASS (names/chains only)")
sys.exit(1 if fails else 0)
