#!/usr/bin/env python3
"""Lane AP Def Jam + Tekken selectable moves. Tekken7 held 2787 (king_clipmap),
bone-map proven; Def Jam FFNY Blazin names sourced, PS2 ISO held in owner repo
release, clips not yet decoded. Naming: Name (Source Game), no 2K26 collision
(source tag always). — Muse Cape (lane AP)"""
import json, collections, re, pathlib
root=pathlib.Path(__file__).resolve().parents[2]
king=json.load(open(root/'assets/data/tekken7/king_clipmap.json')) if (root/'assets/data/tekken7/king_clipmap.json').exists() else json.load(open('/home/hatch/workspace/bannon-laneAP-crossgame/king.json'))
def classify(m):
 s=(m['move']+' '+m['anim']).lower()
 if m['damage']==16384 or m['move'].startswith('Thr') or any(k in s for k in ['tukami','catch','altimate','throw']): return 'grapple_throw','grapple_front'
 if any(k in s for k in ['air','jump','flying','dive']): return 'dive_air','dive'
 if 0<m['damage']<1000: return 'strike','strike_heavy_front' if m['damage']>=25 else 'strike_light_front'
 if any(k in s for k in ['dw','down','ground']): return 'ground','downed_grapple'
 return 'movement_other','strike_light_front'
tek=[]
for i,m in enumerate(king['moves'],1):
 cat,contact=classify(m)
 tek.append(dict(slot=f"TEKKEN7_{i:04d}",display_name=f"{m['move']} (Tekken 7)",source_game="Tekken 7",
  category=cat,contact_family=contact,move_code=m['move'],anim=m['anim'],bank=m['bank'],clip=m['clip'],
  frames=m.get('frames'),damage=m.get('damage',0),active=m.get('active'),
  clip_held=m['bank']!='inline',selectable=True,previewer=True,
  retarget="bone_map.json mannequin23/WH21->Bannon J_166 proven; per-move gate owed except gated strike+throw pair",
  naming="source-game tag, file-given code only, no invented display name"))
# Def Jam Blazin' names from almar guides search extract + fighters list (cited)
blazin="187|2.13.61|Air Patrol|Air Pocket|Animal Instincts|Art of Pain|Back Attack|Backdrop|Balls to the Wall|Bombtrack|Break Beats|Call The Ambulance|Chiropractor|Claw Buster|Darkness Falls|Don't Come Back|Double or Nothing|Face Adjustment|Flatline|Game Over|Good 2 Go|Hang Hang|Never Scared|Old School Beat|Platinumberg|Pop Your Collar|Pushover|Repeat Offender|Rocksteady|Southern Hang|Spine Splitter|The Crack Attack|The Prequel|The World Is Mine|Throw Dem Bows|Times Up|Twist N' Slam|Twister|Underground|Upsy Daisy|Violator|West Threat|Westside Special".split('|')
dj=[dict(slot=f"DEFJAM_{i:03d}",display_name=f"{n} (Def Jam: Fight for NY)",source_game="Def Jam: Fight for NY",
 category="blazin_grapple_finisher",contact_family="grapple_front",clip_held=False,selectable=True,previewer=True,
 extraction="PS2 ISO held mhvnsnt/def-jam-fight-for-ny release defjam-ps2-iso-v1; decode anim banks from ISO, retarget to Bannon J_ rig, IK grips, contact, replay",
 naming="source-game tag") for i,n in enumerate(blazin,1)]
# Def Jam system categories (GameFAQs FAQ structure)
systems=[("Soft Strikes","strike","strike_light_front"),("Hard Strikes (L1 modifier)","strike","strike_heavy_front"),
 ("Front Grapples soft/hard","grapple","grapple_front"),("Back Grapples","grapple","grapple_back_hold"),
 ("Aerial Attacks","dive","dive"),("Environmental Attacks (hood/car door/cage)","environmental","barricade"),
 ("Submissions","submission","submission_standing"),("Double Team Moves","double_team","double_team"),
 ("Cinematic Beatdown (venue)","environmental","announce_table")]
for i,(n,c,cf) in enumerate(systems,1):
 dj.append(dict(slot=f"DEFJAM_SYS_{i:02d}",display_name=f"{n} (Def Jam: Fight for NY)",source_game="Def Jam: Fight for NY",
  category=c,contact_family=cf,clip_held=False,selectable=True,previewer=True,
  extraction="from held PS2 ISO anim banks; per-style (wrestling/streetfighting/martial arts etc) variants owed decode",
  naming="source-game tag"))
reg=dict(lane="AP",title="Def Jam + Tekken selectable moves",signed="— Muse Cape (lane AP)",
 counts=dict(tekken_total=len(tek),tekken_by_category=dict(collections.Counter(e['category'] for e in tek)),
  tekken_clip_held=sum(e['clip_held'] for e in tek),tekken_inline_not_held=sum(not e['clip_held'] for e in tek),
  defjam_blazin=len(blazin),defjam_systems=len(systems),defjam_clip_held=0),
 sources=["assets/data/tekken7/registry.json (2787, decode_errors 0)","assets/data/tekken7/bone_map.json",
  "https://almarsguides.com/retro/walkthroughs/gamecube/games/defjamfightforny/misc/lists/blazin-moves/",
  "https://gamefaqs.gamespot.com/xbox/920170-def-jam-fight-for-ny/faqs/32715",
  "mhvnsnt/def-jam-fight-for-ny HANDOFF.md ISO release defjam-ps2-iso-v1",
  "https://tekkenmods.com/mod/2429/ TKMovesets2 extractor"],
 honest="Tekken classification heuristic from file codes/damage marker, labelled; only strike+throw pair individually gated playable. Def Jam clips 0 decoded yet, ISO held. No stickman/envelope claimed as animation.",
 tekken=tek,defjam=dj)
out=root/'assets/data/defjam_tekken_registry.json'; out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(reg,indent=1)); print(reg['counts'])
